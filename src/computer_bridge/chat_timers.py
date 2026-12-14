"""Terminal presentation for the server's conversation timer commands and events."""

from datetime import datetime, timedelta, timezone

from .common import Json

_BEIJING = timezone(timedelta(hours=8))
_STATES = {"active": "运行中", "paused": "已暂停", "completed": "已结束"}
_DELIVERY = {"waiting": "等待订阅", "pending": "发送中", "delivered": "已送达", "failed": "投递失败"}
_CHANGES = {"edit": "修改", "pause": "暂停", "resume": "恢复", "delete": "销毁"}

HELP = """时间使用北京时间 YYYY-MM-DD HH:mm[:ss]
/timer at 日期 时间 正文
/timer every 30s [from 日期 时间] [until 日期 时间] 正文
间隔可用 s 秒、m 分、h 小时、d 天，最短 30 秒。省略首次时间则一个间隔后开始。
/timer show 编号 · /timer edit 编号 · /timer edit 编号 text 正文
/timer pause 编号 · /timer resume 编号 · /timer delete 编号（永久销毁）
/timer history · /timer approve 申请号 · /timer reject 申请号"""


def beijing(iso: str, *, precise: bool = False) -> str:
    instant = datetime.fromisoformat(iso).astimezone(_BEIJING)
    return instant.replace(tzinfo=None).isoformat(" ", timespec="milliseconds" if precise and instant.microsecond else "seconds")


def _period(seconds: int) -> str:
    for scale, unit in ((86400, "d"), (3600, "h"), (60, "m"), (1, "s")):
        if seconds % scale == 0:
            return f"{seconds // scale}{unit}"
    raise ValueError("无效间隔")


def edit_command(timer: Json) -> str:
    if timer["kind"] == "once":
        spec = "at " + beijing(timer["at"], precise=True)
    else:
        spec = "every " + _period(timer["interval_seconds"])
        if timer["first_at"]:
            spec += " from " + beijing(timer["first_at"], precise=True)
        if timer["until"]:
            spec += " until " + beijing(timer["until"], precise=True)
    return f"/timer edit {timer['timer_id']} {spec} -- {timer['text']}"


def _schedule(timer: Json) -> str:
    if timer["kind"] == "once":
        return "单次 · " + beijing(timer["at"])
    parts = ["每 " + _period(timer["interval_seconds"])]
    if timer["first_at"]:
        parts.append("首次 " + beijing(timer["first_at"]))
    if timer["until"]:
        parts.append("截止 " + beijing(timer["until"]))
    return " · ".join(parts)


def _summary(timer: Json) -> str:
    owner = "用户" if timer["owner"] == "user" else "模型"
    state = _STATES[timer["state"]]
    if timer.get("waiting"):
        state += " · 等待订阅"
    next_at = " · 下次 " + beijing(timer["next_at"]) if timer["next_at"] else ""
    return f"定时 #{timer['timer_id']} · {owner} · {state}{next_at}"


def format_proposal(proposal: Json) -> str:
    op, before, after = proposal["operation"], proposal["before"], proposal["after"]
    heading = f"模型申请{_CHANGES[op]}定时 #{proposal['timer_id']}"
    reason = "\n原因  " + proposal["reason"] if proposal["reason"] else ""
    original = _STATES[before["state"]] + " · " + _schedule(before) + "\n" + before["text"]
    change = {"pause": "暂停发送", "resume": "恢复发送", "delete": "永久销毁，不能恢复"}.get(op)
    if op == "edit":
        change = _schedule(after) + "\n" + after["text"]
    number = proposal["proposal_id"]
    return (f"{heading}{reason}\n当前  {original}\n变更后  {change}\n"
            f"/timer approve {number} 批准    /timer reject {number} 拒绝")


def entry_heading(entry: Json) -> str:
    state = _DELIVERY[entry["state"]]
    if entry.get("error"):
        state += " · " + entry["error"]
    return f"定时 #{entry['timer_id']} · {beijing(entry['scheduled_at'])} · {state}"


def timer_details(result: Json) -> str:
    if result["operation"] == "history":
        records = [entry_heading(event) + "\n" + event["text"] for event in reversed(result["timer_entries"])]
        if cursor := result.get("timer_before"):
            records.append(f"更早的记录  /timer history {cursor}")
        return "\n\n".join(records) or "暂无触发记录"
    timers = result["timers"] if "timers" in result else [result["timer"]]
    proposals = result.get("timer_proposals", []) if "timers" in result else [result.get("proposal")]
    lines = [format_proposal(p) for p in proposals if p]
    lines.extend(_summary(timer) + "\n" + _schedule(timer) + "\n" + timer["text"] for timer in timers)
    if not timers:
        lines.append("当前对话还没有定时消息")
    return "\n\n".join([*lines, HELP])


def timer_notice(result: Json) -> str:
    if result.get("rejected"):
        return "已拒绝定时变更"
    if result.get("deleted"):
        return f"定时 #{result['timer_id']} 已销毁"
    return _summary(result["timer"]) if "timer" in result else "定时设置已保存"
