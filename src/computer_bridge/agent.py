"""Outbound device connection; network tasks do not own command lifetime."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import signal
import sys
from pathlib import Path

from websockets.asyncio.client import ClientConnection, connect
from websockets.exceptions import WebSocketException

from .common import Error, Json, save, uid
from .network import failure_kind, proxy_for
from .network_events import NetworkEvents
from .release_retention import retry_deferred
from .service import Computer
from .transfers import transfer_auto_grant
from .wire import MAX_REQUEST_BYTES, Frames, Sender

log = logging.getLogger(__name__)


class Connection:
    def __init__(self, socket: ClientConnection, computer: Computer, tasks: set[asyncio.Task[None]],
                 ready: asyncio.Event | None = None):
        self.socket, self.computer, self.tasks = socket, computer, tasks
        self.answers: dict[str, asyncio.Future[bool]] = {}
        self.sender = Sender(socket.send)
        self.ready = ready if ready is not None else asyncio.Event()
        self.heartbeat: dict[str, asyncio.Future[None]] = {}
        self.network_probe = asyncio.Event()
        self.ingress_rebind = bool(socket.response and socket.response.headers.get("X-Bridge-Device-Rebind") == "1")
        self.upstream_paused = self.ingress_rebind

    async def send(self, value: Json) -> None:
        await self.sender.send(value)

    async def human_confirm(self, message: str, parent: str) -> bool:
        identity = uid("human")
        result: asyncio.Future[bool] = asyncio.get_running_loop().create_future()
        self.answers[identity] = result
        await self.send({"type": "human", "id": identity, "parent": parent, "message": message})
        try:
            return await result
        finally:
            self.answers.pop(identity, None)

    async def execute(self, value: Json) -> None:
        if self.computer.draining and not value["method"].startswith("bridge."):
            return  # The same request will arrive on the replacement connection before execution.
        try:

            async def confirm(message: str) -> bool:
                if value.get("confirmed") is True:
                    return True
                return await self.human_confirm(message, value["id"])

            async def perform() -> Json:
                return await self.computer.execute(value["method"], value["params"], confirm)

            async def received() -> None:
                if not self.sender.confirmed:
                    return
                try:
                    await self.sender.control({"type": "request_received", "id": value["id"],
                                               **({"request_id": value["request_id"]}
                                                  if value.get("request_id") else {})})
                except (OSError, WebSocketException):
                    # The durable task is already registered; its result survives this socket.
                    log.info("request acknowledgement interrupted request=%s", value.get("request_id"))

            if not value.get("request_id") and value["method"] != "bridge.ping":
                await received()
            if value["method"] == "bridge.ping":
                answer: Json = {"result": {}}
            elif value["method"] == "bridge.update":
                answer = {"result": self.computer.updates.start(value["params"])}
            elif value["method"] == "bridge.update.cancel":
                answer = {"result": self.computer.updates.cancel(value["params"]["id"])}
            elif value["method"] == "bridge.update.status":
                answer = {"result": {"jobs": self.computer.updates.states()}}
            elif value["method"] == "bridge.human_desktop":
                # An interactive, one-shot web request. Never enter the tool
                # dispatcher, durable request records or replay mechanism.
                if self.computer.draining:
                    raise Error("update_busy", "电脑正在切换版本，请稍后重试")

                async def progress(stage: str) -> None:
                    try:
                        await self.sender.control({"type": "desktop_progress", "id": value["id"], "stage": stage})
                    except (WebSocketException, OSError):
                        pass  # The child must still finish restoring the original desktop.

                answer = {"result": await self.computer.desktop_view.run(value["params"], progress)}
            else:
                with transfer_auto_grant(value["params"].get("_auto_tool_grant")):
                    if value["method"] == "bridge.recover":
                        answer = {"result": await self.computer.requests.recover(
                            value["params"].get("request_id"), value["params"].get("seconds", 0)
                        )}
                    elif value.get("request_id"):
                        answer = await self.computer.requests.execute(value, perform, received)
                    else:
                        answer = {"result": await perform()}
            response = {"type": "response", "id": value["id"], **answer}
            # Only the final desktop response is durable.
            if (value.get("request_id") and not value["method"].startswith("bridge.")
                    and "_cua_pending" not in answer.get("result", {})):
                response["receipt"] = {"request_id": value["request_id"], "state": "completed"}
        except Exception as exc:
            response = {
                "type": "response",
                "id": value["id"],
                "error": {"code": getattr(exc, "code", type(exc).__name__), "message": str(exc)},
            }
        try:
            await self.send(response)
        except (OSError, TimeoutError, WebSocketException):
            self.socket.transport.abort()
            log.info("response delivery interrupted request=%s; receipt retained", value.get("request_id"))

    def waiting(self, stage: str) -> None:
        save(self.computer.directory / "agent-status.json", {
            "pid": os.getpid(), "connected": False, "transport_connected": True,
            "waiting": stage, "version": self.computer.info()["version"],
        })

    async def run(self) -> None:
        if self.socket.response and self.socket.response.headers.get("X-Bridge-Anonymous-Wait") == "1":
            # No hello, device status or RPC handlers on the public waiting channel.
            # When devices open, the server closes this socket; serve() reconnects with
            # the existing credential, which is verified against the restored device.
            async for packet in self.socket:
                frame = json.loads(packet)
                if frame.get("type") == "bridge.failover.progress":
                    self.waiting(frame["progress"]["stage"])
            return

        async def announce() -> None:
            await self.send({"type": "hello", "info": self.computer.info()})
            await self.send({"type": "update_status", "jobs": self.computer.updates.states()})

        if not self.ingress_rebind:
            await announce()
        self.computer.terminals.send = self.send
        frames = Frames()
        changed = asyncio.Event()
        self.computer.power.changed = changed.set
        updates_changed = asyncio.Event()
        self.computer.updates.report = updates_changed.set

        async def report_updates() -> None:
            while True:
                await updates_changed.wait()
                updates_changed.clear()
                if not self.upstream_paused:
                    await self.send({"type": "update_status", "jobs": self.computer.updates.states()})

        async def report_power() -> None:
            while True:
                await changed.wait()
                changed.clear()
                if not self.upstream_paused:
                    await self.send({"type": "power_status", "status": self.computer.power.status()})

        async def monitor() -> None:
            try:
                if self.ingress_rebind:
                    await self.ready.wait()
                else:
                    await asyncio.wait_for(self.ready.wait(), 10)
                while True:
                    if not self.ingress_rebind and not self.sender.confirmed:
                        return
                    # A Windows interface notification advances the next heartbeat.
                    # Use the same acknowledgement and timeout as the periodic check.
                    try:
                        async with asyncio.timeout(15):
                            await self.network_probe.wait()
                    except TimeoutError:
                        pass
                    self.network_probe.clear()
                    if self.upstream_paused or not self.sender.confirmed:
                        continue
                    identity = str(asyncio.get_running_loop().time())
                    pending = asyncio.get_running_loop().create_future()
                    self.heartbeat[identity] = pending
                    try:
                        async with asyncio.timeout(10):
                            await self.sender.control({"type": "heartbeat", "id": identity})
                            await pending
                    finally:
                        self.heartbeat.pop(identity, None)
            except (OSError, TimeoutError, WebSocketException):
                log.warning("connection application_health_timeout device=%s",
                            self.computer.settings["device_id"])
                self.socket.transport.abort()

        monitoring = asyncio.create_task(monitor())
        reporting = asyncio.create_task(report_power())
        updating = asyncio.create_task(report_updates())
        try:
            async for raw in self.socket:
                text = raw.decode() if isinstance(raw, bytes) else raw
                try:
                    frame = json.loads(text)
                except (ValueError, TypeError) as exc:
                    raise ConnectionError("Invalid computer protocol JSON") from exc
                if not isinstance(frame, dict):
                    raise ConnectionError("Computer protocol message must be an object")
                if self.ingress_rebind and frame.get("type") == "bridge.failover.device-paused":
                    # Never reuse wire fragments, terminal state, or outstanding work
                    # with a different origin. A failed drain requires reconnection.
                    if self.answers or self.sender.acks or any(not task.done() for task in self.tasks):
                        raise ConnectionError("Device cutover received before remote requests finished")
                    self.upstream_paused = True
                    self.ready.clear()
                    self.waiting("waiting")
                    self.sender.confirmed = False
                    frames = Frames()
                    await self.computer.terminals.detached()
                    for pending in self.heartbeat.values():
                        if not pending.done():
                            pending.set_result(None)
                    continue
                if self.ingress_rebind and self.upstream_paused and frame.get("type") == "bridge.failover.progress":
                    self.waiting(frame["progress"]["stage"])
                    continue
                if self.ingress_rebind and frame.get("type") == "bridge.failover.device-ready":
                    if self.upstream_paused:
                        self.upstream_paused = False
                        self.computer.terminals.send = self.send
                        await announce()
                    continue
                if frame.get("type") == "heartbeat_ack":
                    pending = self.heartbeat.get(frame["id"])
                    if pending and not pending.done():
                        pending.set_result(None)
                    continue
                if frame.get("type") == "frame_ack":
                    self.sender.acknowledge(frame)
                    continue
                if frame.get("type") == "frame" and "sequence" in frame:
                    if frame["sequence"] % 8 == 7 or frame["last"]:
                        # Control acknowledgements must not wait behind a large outgoing response.
                        await self.socket.send(
                            json.dumps(
                                {"type": "frame_ack", "id": frame["id"], "sequence": frame["sequence"]}
                            )
                        )
                value = frames.receive(text)
                if value is None:
                    continue
                if value["type"] == "request":
                    task = asyncio.create_task(self.execute(value))
                    self.tasks.add(task)
                    task.add_done_callback(self.tasks.discard)
                elif value["type"] == "terminal_control":
                    try:
                        if self.computer.draining and value["action"] == "open":
                            raise RuntimeError("设备正在更新，暂时无法打开终端")
                        await self.computer.terminals.command(value)
                    except (OSError, ValueError, RuntimeError) as exc:
                        await self.send({"type": "terminal_event", "id": value.get("id"),
                                         "channel": value.get("channel"), "frame": {"type": "error", "message": str(exc)}})
                elif value["type"] == "human_response" and value["id"] in self.answers:
                    self.answers[value["id"]].set_result(value["accepted"])
                elif value["type"] == "receipt_ack":
                    self.computer.requests.acknowledge(value["request_id"])
                elif value["type"] == "hello_ack":
                    self.sender.confirmed = "transport_v2" in value.get("capabilities", [])
                    self.ready.set()
                    print(json.dumps({"connected": True, "device_id": self.computer.settings["device_id"],
                                      "name": self.computer.settings["name"]}), flush=True)
                    save(
                        self.computer.directory / "agent-status.json",
                        {
                            "pid": os.getpid(),
                            "connected": True,
                            "version": self.computer.info()["version"],
                            "install_id": os.environ.get("COMPUTER_BRIDGE_INSTALL_ID"),
                            "lock_mode": self.computer.power.status(),
                        },
                    )
        finally:
            save(
                self.computer.directory / "agent-status.json",
                {
                    "pid": os.getpid(),
                    "connected": False,
                    "version": self.computer.info()["version"],
                    "install_id": os.environ.get("COMPUTER_BRIDGE_INSTALL_ID"),
                },
            )
            self.computer.power.changed = lambda: None
            self.computer.updates.report = lambda: None
            await self.computer.terminals.detached()
            self.sender.close()
            monitoring.cancel()
            reporting.cancel()
            updating.cancel()
            await asyncio.gather(reporting, updating, monitoring, return_exceptions=True)
            for answer in self.answers.values():
                if not answer.done():
                    answer.set_result(False)


async def serve(config: Path) -> None:
    computer = Computer(config)
    computer.tool_approvals.start()
    settings = computer.settings
    endpoint = settings["server"].rstrip("/").replace("https://", "wss://").replace("http://", "ws://")
    endpoint += "/device/connect?id=" + settings["device_id"]
    tasks: set[asyncio.Task[None]] = set()
    retry = 1
    await computer.power.start()
    save(
        computer.directory / "power-handoff-status.json",
        {
            "pid": os.getpid(),
            "install_id": os.environ.get("COMPUTER_BRIDGE_INSTALL_ID"),
            "lock_mode": computer.power.status(),
        },
    )
    loop = asyncio.get_running_loop()
    network_changed = asyncio.Event()
    connection: Connection | None = None

    def network_event() -> None:
        if sys.platform == "win32" and connection is not None and connection.sender.confirmed:
            # Duplicate interface notifications share the pending round trip.
            if not connection.heartbeat:
                connection.network_probe.set()
            return
        network_changed.set()

    network = await asyncio.to_thread(NetworkEvents, lambda: loop.call_soon_threadsafe(network_event))
    current = asyncio.current_task()
    if sys.platform != "win32" and current:
        loop.add_signal_handler(signal.SIGTERM, current.cancel)
    release_cleanup = asyncio.create_task(retry_deferred(computer.directory))
    update_watch = asyncio.create_task(computer.updates.watch(computer, current.cancel)) if current else None

    async def resumed() -> None:
        waits = [asyncio.create_task(event.wait()) for event in (computer.power.resume, network_changed)]
        try:
            await asyncio.wait(waits, return_when=asyncio.FIRST_COMPLETED)
        finally:
            for waiting in waits:
                waiting.cancel()
            await asyncio.gather(*waits, return_exceptions=True)
        computer.power.resume.clear()
        network_changed.clear()

    async def connection_cycle() -> None:
        nonlocal retry, connection
        log.info("connection opening device=%s", settings["device_id"])
        network_settings = json.loads(config.read_text(encoding="utf-8"))
        async with connect(
            endpoint,
            additional_headers={"Authorization": "Bearer " + settings["device_key"],
                                "X-Bridge-Device-Rebind": "1"},
            max_size=MAX_REQUEST_BYTES,
            proxy=proxy_for(network_settings),
            open_timeout=30,
            ping_interval=30,
            ping_timeout=60,
        ) as socket:
            retry = 1
            log.info("connection established device=%s connection=%s", settings["device_id"], socket.id)
            connection = Connection(socket, computer, tasks)
            try:
                await connection.run()
            except asyncio.CancelledError:
                socket.transport.abort()
                raise
            finally:
                connection = None

    try:
        while True:
            try:
                running = asyncio.create_task(connection_cycle())
                wake = asyncio.create_task(resumed())
                try:
                    while True:
                        done, _ = await asyncio.wait({running, wake}, return_when=asyncio.FIRST_COMPLETED)
                        if running in done:
                            break
                        if connection is None or not connection.ready.is_set():
                            # Changes during opening are already reflected by this connection attempt.
                            # Finish its bounded handshake instead of repeatedly cancelling it.
                            wake = asyncio.create_task(resumed())
                            continue
                        log.info("connection refreshing after wake/network change device=%s",
                                 settings["device_id"])
                        running.cancel()
                        await asyncio.gather(running, return_exceptions=True)
                        retry = 1
                        break
                    if not running.cancelled():
                        await running
                finally:
                    for task in (running, wake):
                        task.cancel()
                    await asyncio.gather(running, wake, return_exceptions=True)
            except (OSError, TimeoutError, WebSocketException) as exc:
                log.warning(
                    "connection unavailable device=%s phase=%s error=%s retry_seconds=%s",
                    settings["device_id"],
                    failure_kind(exc),
                    type(exc).__name__,
                    retry,
                )
            try:
                await asyncio.wait_for(resumed(), retry)
                retry = 1
            except TimeoutError:
                pass
            retry = min(retry * 2, 30)
    except asyncio.CancelledError:
        pass
    finally:
        log.info("device stopping device=%s", settings["device_id"])
        release_cleanup.cancel()
        await asyncio.gather(release_cleanup, return_exceptions=True)
        if update_watch:
            update_watch.cancel()
            await asyncio.gather(update_watch, return_exceptions=True)
        await asyncio.to_thread(network.close)
        await computer.close()
        await computer.terminals.close()
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
