import {createRequire as bridgeCreateRequire} from "node:module"; const require=bridgeCreateRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __knownSymbol = (name6, symbol) => (symbol = Symbol[name6]) ? symbol : /* @__PURE__ */ Symbol.for("Symbol." + name6);
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __name = (target2, value) => __defProp(target2, "name", { value, configurable: true });
var __export = (target2, all) => {
  for (var name6 in all)
    __defProp(target2, name6, { get: all[name6], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __reExport = (target2, mod, secondTarget) => (__copyProps(target2, mod, "default"), secondTarget && __copyProps(secondTarget, mod, "default"));
var __decoratorStart = (base) => [, , , __create(base?.[__knownSymbol("metadata")] ?? null)];
var __decoratorStrings = ["class", "method", "getter", "setter", "accessor", "field", "value", "get", "set"];
var __expectFn = (fn) => fn !== void 0 && typeof fn !== "function" ? __typeError("Function expected") : fn;
var __decoratorContext = (kind, name6, done, metadata, fns) => ({ kind: __decoratorStrings[kind], name: name6, metadata, addInitializer: (fn) => done._ ? __typeError("Already initialized") : fns.push(__expectFn(fn || null)) });
var __decoratorMetadata = (array, target2) => __defNormalProp(target2, __knownSymbol("metadata"), array[3]);
var __runInitializers = (array, flags, self, value) => {
  for (var i = 0, fns = array[flags >> 1], n = fns && fns.length; i < n; i++) flags & 1 ? fns[i].call(self) : value = fns[i].call(self, value);
  return value;
};
var __decorateElement = (array, flags, name6, decorators, target2, extra) => {
  var fn, it, done, ctx2, access4, k = flags & 7, s = !!(flags & 8), p = !!(flags & 16);
  var j = k > 3 ? array.length + 1 : k ? s ? 1 : 2 : 0, key = __decoratorStrings[k + 5];
  var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
  var desc = k && (!p && !s && (target2 = target2.prototype), k < 5 && (k > 3 || !p) && __getOwnPropDesc(k < 4 ? target2 : { get [name6]() {
    return __privateGet(this, extra);
  }, set [name6](x) {
    return __privateSet(this, extra, x);
  } }, name6));
  k ? p && k < 4 && __name(extra, (k > 2 ? "set " : k > 1 ? "get " : "") + name6) : __name(target2, name6);
  for (var i = decorators.length - 1; i >= 0; i--) {
    ctx2 = __decoratorContext(k, name6, done = {}, array[3], extraInitializers);
    if (k) {
      ctx2.static = s, ctx2.private = p, access4 = ctx2.access = { has: p ? (x) => __privateIn(target2, x) : (x) => name6 in x };
      if (k ^ 3) access4.get = p ? (x) => (k ^ 1 ? __privateGet : __privateMethod)(x, target2, k ^ 4 ? extra : desc.get) : (x) => x[name6];
      if (k > 2) access4.set = p ? (x, y) => __privateSet(x, target2, y, k ^ 4 ? extra : desc.set) : (x, y) => x[name6] = y;
    }
    it = (0, decorators[i])(k ? k < 4 ? p ? extra : desc[key] : k > 4 ? void 0 : { get: desc.get, set: desc.set } : target2, ctx2), done._ = 1;
    if (k ^ 4 || it === void 0) __expectFn(it) && (k > 4 ? initializers.unshift(it) : k ? p ? extra = it : desc[key] = it : target2 = it);
    else if (typeof it !== "object" || it === null) __typeError("Object expected");
    else __expectFn(fn = it.get) && (desc.get = fn), __expectFn(fn = it.set) && (desc.set = fn), __expectFn(fn = it.init) && initializers.unshift(fn);
  }
  return k || __decoratorMetadata(array, target2), desc && __defProp(target2, name6, desc), p ? k ^ 4 ? extra : desc : target2;
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateIn = (member, obj) => Object(obj) !== obj ? __typeError('Cannot use the "in" operator on this value') : member.has(obj);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var __using = (stack, value, async) => {
  if (value != null) {
    if (typeof value !== "object" && typeof value !== "function") __typeError("Object expected");
    var dispose, inner;
    if (async) dispose = value[__knownSymbol("asyncDispose")];
    if (dispose === void 0) {
      dispose = value[__knownSymbol("dispose")];
      if (async) inner = dispose;
    }
    if (typeof dispose !== "function") __typeError("Object not disposable");
    if (inner) dispose = function() {
      try {
        inner.call(this);
      } catch (e) {
        return Promise.reject(e);
      }
    };
    stack.push([async, dispose, value]);
  } else if (async) {
    stack.push([async]);
  }
  return value;
};
var __callDispose = (stack, error, hasError) => {
  var E = typeof SuppressedError === "function" ? SuppressedError : function(e, s, m, _) {
    return _ = Error(m), _.name = "SuppressedError", _.error = e, _.suppressed = s, _;
  };
  var fail = (e) => error = hasError ? new E(e, error, "An error was suppressed during disposal") : (hasError = true, e);
  var next = (it) => {
    while (it = stack.pop()) {
      try {
        var result = it[1] && it[1].call(it[2]);
        if (it[0]) return Promise.resolve(result).then(next, (e) => (fail(e), next()));
      } catch (e) {
        fail(e);
      }
    }
    if (hasError) throw error;
  };
  return next();
};

// bridge-cordis:cordis
var cordis_exports = {};
__export(cordis_exports, {
  FiberState: () => FiberState
});
__reExport(cordis_exports, cordis_star);
import * as cordis_star from "@deepseek-ai/cordis";

// node_modules/@deepseek-ai/cordis/src/fiber.ts
import { defineProperty, isNullable } from "@deepseek-ai/cosmokit";
var kValidationError = /* @__PURE__ */ Symbol.for("ValidationError");
var ValidationError = class _ValidationError extends TypeError {
  /**
   * Build the aggregated message from schema issues.
   *
   * @param issues — the standard-schema issues, one message line each.
   */
  constructor(issues) {
    super(`invalid config:
` + issues.map((issue) => {
      if (issue.path?.length) {
        return `  - ${issue.message} (at ${_ValidationError.formatPath(issue.path)})`;
      } else {
        return `  - ${issue.message}`;
      }
    }).join("\n"));
    this.issues = issues;
  }
  issues;
  name = "ValidationError";
  /**
   * Test whether a value is a config `ValidationError`, including one from another copy of Cordis.
   *
   * @param error — the value to test.
   * @returns `true` if `error` carries the global validation-error brand.
   */
  static is(error) {
    return !!error?.[kValidationError];
  }
  /**
   * Convert an issue path to plain property keys.
   *
   * @param path — the standard-schema issue path; segments may be `{ key }` objects.
   * @returns the property keys, or an empty array when the issue has no path.
   */
  static normalizePath(path2 = []) {
    return path2.map((segment) => typeof segment === "object" ? segment.key : segment);
  }
  /**
   * Format an issue path as a dotted string.
   *
   * @param path — the standard-schema issue path.
   * @returns the keys joined with `.`.
   */
  static formatPath(path2) {
    return _ValidationError.normalizePath(path2).map(String).join(".");
  }
};
Object.defineProperty(ValidationError.prototype, kValidationError, {
  value: true
});
var FiberState = /* @__PURE__ */ ((FiberState2) => {
  FiberState2[FiberState2["PENDING"] = 0] = "PENDING";
  FiberState2[FiberState2["LOADING"] = 1] = "LOADING";
  FiberState2[FiberState2["ACTIVE"] = 2] = "ACTIVE";
  FiberState2[FiberState2["FAILED"] = 3] = "FAILED";
  FiberState2[FiberState2["DISPOSED"] = 4] = "DISPOSED";
  FiberState2[FiberState2["UNLOADING"] = 5] = "UNLOADING";
  return FiberState2;
})(FiberState || {});
var CordisError = class _CordisError extends Error {
  /**
   * @param code — the stable error code; also the default message.
   * @param message — optional human-readable override.
   */
  constructor(code, message) {
    super(message ?? _CordisError.Code[code]);
    this.code = code;
  }
  code;
};
((CordisError2) => {
  CordisError2.Code = {
    INACTIVE_EFFECT: "cannot create effect on inactive context"
  };
})(CordisError || (CordisError = {}));

// cua-host.ts
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";

// third_party/dsh-cua/packages/computer-use/cua-mcp/src/server.ts
import { randomUUID as randomUUID2 } from "node:crypto";

// third_party/dsh-tools/packages/util/brand/src/index.ts
function brandString(value) {
  return value;
}
function brandNumber(value) {
  return value;
}

// third_party/dsh-cua/packages/computer-use/cua/src/guidance.ts
var hoverSignature = "mouseMove(target: string | [number, number], options?: { relative?: boolean })";
var CUA_PROMPT_SECTION_NAME = "computer-use:dsh-cua";
var PLATFORM_INPUT_NOTES = "{platform-input-notes}";
var systemInputApproval = "System keyboard or mouse input is the most disruptive option (level 1). Pass useSystemInput: true only when less disruptive actions cannot complete the task. Omitting the option or passing false uses the provider default. When approval is enabled, the first explicit system input requests permission; otherwise it executes immediately. The approval question interrupts the user; approval or refusal lasts until this session closes or DSH restarts. Approval does not change later calls: pass true on each system operation. If the user dismisses the request, ask again only if they request it. Wait for an outstanding request to finish. Subagents cannot request system input.";
function disruptionGuidance(systemInput) {
  return `Computer Use actions have four levels of disruption:

1. **Level 1 \u2014 System input.** The action uses the system mouse or keyboard and can interrupt the user\u2019s own input. ${systemInput ? "You can request system input." : "System input is disabled by the user in Computer Use settings, so you cannot request it."}
2. **Level 2 \u2014 Foreground focus.** Activating the target app takes focus from the user\u2019s current window. This does not prompt for approval.
3. **Level 3 \u2014 Background window restore.** Restoring a minimized window changes the desktop layout without taking focus. Other windows may still cover it.
4. **Level 4 \u2014 No interruption.** The action runs in the background without restoring a window, taking focus, or using the system mouse or keyboard.

Use the least disruptive action that can complete the task. Start in the background. When a control in the current accessibility tree has the default action you need, prefer invoke(id) over click(id) or a coordinate click. invoke usually does not require activating the app. It never moves the pointer. If a minimized window must be visible, use window.show() to restore it in the background (level 3) and check its state. Use app.activate() only when the operation needs the foreground (level 2); explain the focus change first.`;
}
var defaultDisruptionGuidance = disruptionGuidance(false);
var COMMON_GUIDANCE = `Use cua to observe and operate native applications. Always use cua.getCapabilities() to confirm whether a specific API is available on the current platform; its reported capabilities take precedence over availability statements in these instructions. All methods are async. Actions report dispatch evidence, not verified completion. If sessionLocked is true or an operation reports SESSION_LOCKED, stop UI actions and ask the user to unlock the desktop session; null or unknown means verify a usable unlocked desktop session first. cua.getApp requests user consent; if access is denied or revoked, stop using that application until the user explicitly permits another request, and never bypass a refusal or switch tools to avoid it. Never replay uncertain input without a fresh observation.

${defaultDisruptionGuidance}

Call inspect(...values) to display selected observation results.

Signatures show resolved return values after await. ActionResult = { dispatched: boolean, foregroundChanged?: boolean | null }; foregroundChanged is omitted when not sampled and null when the sample is unavailable. JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }; numbers must be finite. App is the application object with readonly app.appHandle: string (opaque) and the methods listed below for app level. Window is the window object with readonly window.windowId: string and the methods listed below for window level. Window IDs are opaque provider-issued strings; preserve them verbatim.

CuaAppInfo = { id: string, displayName: string, identity: string | null, isRunning: boolean, pid?: number }. Pass id unchanged to cua.getApp. For entries sharing the same id, pass identity unchanged or String(pid), when available, to select the intended entry.

Supported modifier names depend on the platform and the operation; see the platform guidance.

Setup and discovery:
- cua.getCapabilities() -> { platform: string, permissions: { accessibility: boolean, screenRecording: boolean }, appLevelAccessibility: boolean, systemInput: boolean, keyboard: ('app' | 'window')[], sessionLocked: boolean | null, methods: string[], coordinateSpace: 'screenshot-pixels', browser: false } \u2014 inspect reported permissions, sessionLocked, methods, and keyboard scopes without requesting permissions.
- cua.listApps() -> CuaAppInfo[] \u2014 list running applications exposed by the provider.
- cua.findApps(query: string | null) -> CuaAppInfo[] \u2014 query is a partial-match search string for discoverable applications, including stopped apps. Discovery does not launch applications. Pass an empty string or null to list all discoverable apps without a match-count limit. Excessive matches for a nonempty query reject instead of truncating. Whitespace-only queries reject; strings are not trimmed. Response-size and operation-time limits still apply.
- cua.getState() -> { apps: CuaAppInfo[], browsers: [] } \u2014 return the running application list from listApps(), together with an empty browser list.
- cua.getApp(selector: string) -> App \u2014 select an application by a returned id or non-null identity, or by an exact name, bundle ID or absolute path where supported, and return without reading the accessibility tree or activating a window. If the application isn't running, launch() is implicitly called to start it in the background.
- app.getWindows() -> { windowId: string, appName: string, title: string, bounds: { x: number, y: number, width: number, height: number }, isOnScreen: boolean, onCurrentSpace: boolean | null }[] \u2014 enumerate windows with global native bounds; null onCurrentSpace means unknown Space membership.
- app.getWindow(windowId: string) -> Window \u2014 select a window by an ID from getWindows without reading the accessibility tree. Use IDs from the intended app; window validation follows platform rules.
- app.launch() -> ActionResult \u2014 use only when the task requires a new application instance. To work with the app selected by cua.getApp(), use the returned App directly, for example with app.getWindows().
- app.activate() -> ActionResult \u2014 request explicit foreground activation; use only when foreground access is required.
- app.show() -> { dispatched: boolean, windowId: string | null, foregroundChanged: boolean | null } \u2014 show an application window. Use the returned windowId to select it.
- window.show() -> { dispatched: boolean, windowId: string | null, foregroundChanged: boolean | null } \u2014 show the specified window.

## Accessibility tree
Available at app or window level depending on the platform.

Read getAccessibilityTree explicitly before using element ids. Selection and screenshots do not read or replace the current accessibility snapshot. Element ids are opaque strings from the latest successful tree; the object facade keeps one current snapshot per app across its repeated app and window objects, a new read replaces it, and a failed read invalidates the previous one. Repeated strings can appear for different elements, so do not reuse an old id blindly, and element operations do not fall back to pointer input or typing.
- getAccessibilityTree(options?: { includeMenus?: boolean, details?: boolean, showDiff?: boolean, maxElements?: number, maxDepth?: number }) -> string \u2014 set the node count or depth for one read. Omitted limits use the provider settings. includeMenus expands menu contents and details adds identifiers, native bounds, and complete action names.
- listActions(elementId: string) -> string[] \u2014 list the actions an element advertises.
- getActionSchema(action: string) -> JSON Schema \u2014 query the parameter schema for an action.
- invoke(elementId: string) -> ActionResult \u2014 invoke the element's default action; dispatched is false when it has none.
- performAction(elementId: string, action: string, argument?: JsonValue) -> ActionResult \u2014 perform an observed action with an optional direct JSON argument.
- setValue(elementId: string, value: JsonValue) -> ActionResult \u2014 write a control value.
- selectText(elementId: string, text: string, options?: { prefix?: string, suffix?: string, selectionType?: 'text' | 'cursor_before' | 'cursor_after' }) -> ActionResult \u2014 select one literal occurrence or place the cursor beside it, using adjacent context to disambiguate.

## Screenshots
Use an explicit window for screenshots.
- getScreenshot() -> Image \u2014 capture the selected window as a stored image with readonly attachmentId, path, width, and height. Pass selected screenshots to inspect(...values) to display them; read the window ID from window.windowId.

## Simulated mouse
Use an explicit window for pointer input. Before coordinate input, including relative coordinates, obtain a successful getAccessibilityTree observation covering that window or take its screenshot. Absolute pixel coordinates require a returned screenshot.
- ${hoverSignature} -> { dispatched: boolean, foregroundChanged?: boolean | null, hoverRoute: 'accessibility' | 'system-pointer' | 'window-message', systemPointerMoved: boolean } \u2014 request a mouse move to the target without pressing a button; inspect hoverRoute and systemPointerMoved, and expect no automatic pointer restoration.
- toggleMouse(mouseButton: 'left' | 'right' | 'middle', direction: 'down' | 'up') -> ActionResult \u2014 press or release the specified mouse button at the current pointer position without moving it. No coordinates are accepted. Send 'up' to release a held button immediately.
- click(target: string | [number, number], options?: { mouseButton?: 'left' | 'right' | 'middle', clickCount?: 1 | 2, modifiers?: Modifier[], holdMs?: number, relative?: boolean }) -> ActionResult \u2014 click an element id or point, or perform a left-button double-click; holdMs controls the press duration of each press.
- scroll(options: { x: number, y: number, deltaLinesX: number, deltaLinesY: number, relative?: boolean }) -> ActionResult \u2014 scroll at a point; deltas are integers from -10 to 10 with at least one nonzero, and positive values reveal content above or left.
- drag(from: [number, number], to: [number, number], options?: { mouseButton?: 'left' | 'right' | 'middle', modifiers?: Modifier[], relative?: boolean }) -> ActionResult \u2014 drag between two points of one window.

A string target is an element id; coordinate targets are [x, y] and are pixels in the latest returned screenshot by default. With relative: true they are integer thousandths of the window width and height from 0 to 999, based on the current accessibility observation or screenshot. Left clicks support one or two presses; right and middle clicks support one. On FOREGROUND_REQUIRED, check whether an accessibility action can complete the task in the background. If foreground input is necessary, explain why, call app.activate() and observe again. WINDOW_OBSCURED means another window or system interface covers the target point; do not repeat the same input, and follow an alternative that the error names. Read fresh state after actions, and treat WINDOW_CHANGED, STALE_SNAPSHOT, and SCREENSHOT_REQUIRED as requiring the stated fresh observation or capture before any retry.

## Simulated keyboard
Available at app or window level depending on the platform.
- typeText(text: string) -> ActionResult \u2014 type literal text at the app's current focus; line endings send Return and tabs send Tab.
- paste(text: string, options?: { format?: 'text' | 'html' }) -> ActionResult \u2014 deliver text or HTML through the app's Paste command, restoring prior clipboard contents unless another writer changes them; a Paste failure is surfaced without substituting typeText, and PASTE_NOT_CONSUMED means inspect before any retry.
- pressKey(key: string, modifiers?: Modifier[]) -> ActionResult \u2014 press and release one complete keystroke. For example pressKey('Tab', ['shift']) or pressKey('+'). Key names are platform-defined strings. Pass key and modifiers separately; do not pack them into a chord string.
- sendKeyEvent(key: string, direction: 'down' | 'up') -> ActionResult \u2014 send one key-down or key-up event; key accepts a single key name, including a modifier.

${PLATFORM_INPUT_NOTES}click, drag, and pressKey are convenience operations; sendKeyEvent, mouseMove, and toggleMouse are primitive operations. For complex action combinations, decompose convenience operations into sequences of primitive operations supported by the current platform.`;
function withHeldInputGuidance(guidance) {
  return guidance.replace("click, drag, and pressKey are convenience operations;", `Explicit downs from sendKeyEvent and toggleMouse remain held across programs and turns until an explicit up releases them through the same target. After a successful run_code or cua_run_code, a system reminder lists any remaining keys and mouse buttons, their targets and input modes. No reminder is added when none remain. Program failure, a received cancellation, connection closure, and disposal release owned inputs together in reverse dispatch order. After a DSH stop, the next CUA operation waits for any pending cleanup. A client pause between completed MCP calls is not observable by the server, so held input can remain pressed. pressKey, typeText, click, and complete drag release their own inputs within the operation.

click, drag, and pressKey are convenience operations;`);
}
function withSystemInputGuidance(guidance) {
  const methods = /* @__PURE__ */ new Set(["mouseMove", "toggleMouse", "click", "drag", "pressKey", "sendKeyEvent"]);
  const catalog2 = guidance.replace(/^- ([\w.]+)\(.*$/gm, (entry, method) => {
    if (!methods.has(method)) return entry;
    const end = entry.indexOf(") -> ");
    if (end < 0) throw new Error(`System input guidance is missing the result separator for ${method}`);
    const signature = entry.slice(0, end);
    const extended = signature.includes("options:") || signature.includes("options?:") ? signature.replace(" }", ", useSystemInput?: boolean }") : `${signature}, options?: { useSystemInput?: boolean }`;
    return extended + entry.slice(end);
  });
  if (catalog2.includes(defaultDisruptionGuidance)) {
    return catalog2.replace(defaultDisruptionGuidance, `${disruptionGuidance(true)}

${systemInputApproval}`);
  }
  return `${catalog2}

${systemInputApproval}`;
}

// third_party/dsh-cua/packages/computer-use/cua-mcp/src/server.ts
import { Server, specTypeSchemas } from "@modelcontextprotocol/server";

// third_party/dsh-tools/packages/util/values/src/partial-json.ts
var SIMPLE_ESCAPES = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "	"
};
var CONTENT_ESCAPE = /[\\\u0000-\u001f]/u;
function isWhitespace(c) {
  return c === " " || c === "\n" || c === "\r" || c === "	";
}
function isHex(c) {
  return c >= "0" && c <= "9" || c >= "a" && c <= "f" || c >= "A" && c <= "F";
}
var PartialArguments = class _PartialArguments {
  /** The view of a call with no arguments available. */
  static EMPTY = _PartialArguments.fromObject({});
  /**
   * View finished argument text without scanning it until a reader asks.
   * @param text - the complete argument JSON text.
   * @returns a sealed view.
   */
  static fromText(text3) {
    const view = new _PartialArguments();
    view.append(text3);
    view.sealed = true;
    return view;
  }
  /**
   * View an already parsed argument payload, such as a PTC dispatch object.
   * @param value - the parsed argument value.
   * @returns a sealed view; a non-object payload has no fields.
   */
  static fromObject(value) {
    const view = new _PartialArguments();
    view.object = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
    view.sealed = true;
    return view;
  }
  /**
   * The source: text so far or a parsed object, plus whether it can still grow.
   * These are the only enumerable fields, so two views over the same source
   * compare equal structurally however far each has been read.
   */
  chunks = [];
  object;
  sealed = false;
  // Scan progress, located fields, and remembered reads are caches over the source.
  #ends = [];
  #size = 0;
  #consumed = 0;
  #mode = "root";
  #escape = false;
  #keyStart = 0;
  #keyEscaped = false;
  #key = "";
  #current = null;
  #nestedEnds = [];
  #nestedInString = false;
  #invalidAt;
  #invalidValue = false;
  #entries = /* @__PURE__ */ new Map();
  #order = [];
  #reads = /* @__PURE__ */ new Map();
  /** Whether this view rejects further appends; does not scan text or register reads. */
  get isSealed() {
    return this.sealed;
  }
  /** Whether indexing or a content read found invalid JSON; unread value contents are not validated. */
  get invalid() {
    this.scan();
    return this.#mode === "invalid" || this.#invalidValue;
  }
  /**
   * Retain streamed argument text without scanning or comparing observed answers.
   * @param fragment - the text following every fragment appended before.
   */
  append(fragment) {
    if (this.sealed) throw new Error("PartialArguments: cannot append to a sealed view");
    if (fragment.length === 0) return;
    this.chunks.push(fragment);
    this.#size += fragment.length;
    this.#ends.push(this.#size);
  }
  /**
   * Reconcile a streamed prefix with authoritative complete text without joining the fragments.
   * @param text - the final argument text, which replaces missing or conflicting deltas.
   * @returns this view sealed with its caches retained when every character matches; otherwise a new sealed view.
   */
  settle(text3) {
    if (this.object !== void 0 || text3.length !== this.#size) return _PartialArguments.fromText(text3);
    let offset = 0;
    for (const chunk of this.chunks) {
      if (!text3.startsWith(chunk, offset)) return _PartialArguments.fromText(text3);
      offset += chunk.length;
    }
    this.chunks = text3.length === 0 ? [] : [text3];
    this.#ends = text3.length === 0 ? [] : [text3.length];
    this.sealed = true;
    return this;
  }
  /**
   * Compare observed answers and advance their publication baseline. Unread views remain unscanned.
   * @returns whether any observed answer changed since its first read or the preceding refresh.
   */
  refresh() {
    if (this.#reads.size === 0) return false;
    this.scan();
    let changed = false;
    let completions = false;
    for (const read of this.#reads.values()) {
      if (read.completion) {
        completions = true;
        continue;
      }
      changed = this.refreshRead(read) || changed;
    }
    if (completions) {
      for (const read of this.#reads.values()) if (read.completion) changed = this.refreshRead(read) || changed;
    }
    if (this.sealed) this.#reads.clear();
    return changed;
  }
  refreshRead(read) {
    const now = read.answer();
    if (Object.is(now, read.last)) return false;
    read.last = now;
    return true;
  }
  /**
   * Check whether no further fields can arrive.
   * @returns whether the outer object closed, indexing failed, or the view is sealed; unread values are not validated.
   */
  closed() {
    return this.remember("closed", "", () => this.closedNow());
  }
  /**
   * List discovered fields in first-appearance order.
   * @returns top-level keys seen so far, in first-appearance order.
   */
  keys() {
    return this.remember("keys", "", () => this.keysNow(), (keys) => keys.length);
  }
  /**
   * Check whether a top-level field has appeared.
   * @param key - argument name.
   * @returns whether the field has appeared (a string opened or another value began).
   */
  has(key) {
    return this.remember("has", key, () => this.hasNow(key));
  }
  /**
   * Check whether a field's closing delimiter has arrived, without validating its contents.
   * @param key - argument name.
   * @returns whether its delimiter arrived and no content reader has reported an error for this value.
   */
  complete(key) {
    return this.remember("complete", key, () => this.completeNow(key));
  }
  /**
   * Read string length without materializing its text.
   * @param key - argument name.
   * @param options - change granularity for a streaming string.
   * @returns decoded UTF-16 length of the string field so far; undefined when absent or not a string.
   */
  stringLength(key, options) {
    const step = Math.max(1, Math.floor(options?.step ?? 1));
    const offset = options?.offset ?? 0;
    return this.remember(
      `length:${step}:${offset}`,
      key,
      () => this.lengthNow(key),
      (length) => length === void 0 ? void 0 : Math.ceil((length + offset) / step)
    );
  }
  /**
   * Check a string against a decoded UTF-16 length limit without materializing it.
   * @param key - argument name.
   * @param maxLength - decoded UTF-16 limit, floored to at least zero.
   * @returns whether the string is longer than the limit; false when absent or not a string.
   */
  stringExceeds(key, maxLength) {
    const limit = Math.max(0, Math.floor(maxLength));
    return this.remember(
      `exceeds:${limit}`,
      key,
      () => (this.lengthNow(key, limit + 1) ?? 0) > limit
    );
  }
  /**
   * Read a decoded string, including a streaming prefix.
   * @param key - argument name.
   * @returns the string field's decoded text so far; undefined when absent or not a string.
   */
  text(key) {
    return this.remember("text", key, () => this.textNow(key));
  }
  /**
   * Read at most the first decoded UTF-16 units of a string.
   * @param key - argument name.
   * @param maxLength - maximum decoded UTF-16 length, floored to at least one.
   * @returns the bounded string prefix; undefined when absent or not a string.
   */
  textPrefix(key, maxLength) {
    const limit = Math.max(1, Math.floor(maxLength));
    return this.remember(
      `prefix:${limit}`,
      key,
      () => this.textPrefixNow(key, limit)
    );
  }
  /**
   * Read a completed non-string argument.
   * @param key - argument name.
   * @returns the parsed non-string value once it closed; undefined while open, absent, or a string.
   */
  value(key) {
    return this.remember("value", key, () => this.valueNow(key));
  }
  /** Answer a question and, on a streaming view, remember it for change detection. */
  remember(kind, key, read, comparison) {
    this.scan();
    const result = read();
    if (!this.sealed) {
      const id = `${kind}/${key}`;
      if (!this.#reads.has(id)) {
        this.#reads.set(id, {
          completion: kind === "complete",
          answer: comparison === void 0 ? read : () => comparison(read()),
          last: comparison === void 0 ? result : comparison(result)
        });
      }
    }
    return result;
  }
  closedNow() {
    return this.sealed || this.#mode === "closed" || this.#mode === "invalid";
  }
  keysNow() {
    return this.object === void 0 ? this.#order : Object.keys(this.object);
  }
  hasNow(key) {
    return this.object === void 0 ? this.#entries.has(key) : Object.hasOwn(this.object, key);
  }
  completeNow(key) {
    if (this.object !== void 0) return Object.hasOwn(this.object, key);
    const entry = this.#entries.get(key);
    return entry !== void 0 && entry.end >= 0 && (entry.kind === "string" ? entry.invalidAt === void 0 : !entry.invalid);
  }
  lengthNow(key, limit = Number.POSITIVE_INFINITY) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field.length : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    if (entry.text !== void 0 && entry.text.at === entry.end) return entry.text.length;
    const read = entry.length ??= { at: entry.start, length: 0, text: "" };
    this.readString(entry, read, limit, false);
    return read.length;
  }
  textNow(key) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    if (entry.text === void 0 && entry.end >= 0 && entry.needsDecoding && entry.invalidAt === void 0) {
      let text3;
      try {
        text3 = JSON.parse(`"${this.slice(entry.start, entry.end)}"`);
      } catch (_error) {
      }
      if (text3 !== void 0) entry.text = { at: entry.end, length: text3.length, text: text3 };
    }
    const read = entry.text ??= { at: entry.start, length: 0, text: "" };
    this.readString(entry, read, Number.POSITIVE_INFINITY, true);
    return read.text;
  }
  textPrefixNow(key, maxLength) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field.slice(0, maxLength) : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    const prefixes = entry.prefixes ??= /* @__PURE__ */ new Map();
    let read = prefixes.get(maxLength);
    if (read === void 0) {
      read = { at: entry.start, length: 0, text: "" };
      prefixes.set(maxLength, read);
    }
    this.readString(entry, read, maxLength, true);
    return read.text;
  }
  valueNow(key) {
    if (this.object !== void 0) {
      if (!Object.hasOwn(this.object, key)) return void 0;
      const field = this.object[key];
      return typeof field === "string" ? void 0 : field;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "value" || entry.end < 0 || entry.invalid) return void 0;
    if (entry.parsed === void 0) {
      try {
        entry.parsed = JSON.parse(this.slice(entry.start, entry.end));
      } catch (_error) {
        entry.invalid = true;
        this.#invalidValue = true;
      }
    }
    return entry.parsed;
  }
  chunkAt(at) {
    let low = 0;
    let high = this.#ends.length;
    while (low < high) {
      const mid = low + high >>> 1;
      if (this.#ends[mid] <= at) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  /** Materialize only a requested range, never the cumulative source. */
  slice(start2, end) {
    if (start2 >= end) return "";
    const first = this.chunkAt(start2);
    const last = this.chunkAt(end - 1);
    const base = first === 0 ? 0 : this.#ends[first - 1];
    if (first === last) return this.chunks[first].slice(start2 - base, end - base);
    const parts = [this.chunks[first].slice(start2 - base)];
    for (let i = first + 1; i < last; i++) parts.push(this.chunks[i]);
    parts.push(this.chunks[last].slice(0, end - this.#ends[last - 1]));
    return parts.join("");
  }
  readString(entry, read, limit, materialize) {
    const end = Math.min(
      entry.end < 0 ? this.#consumed : entry.end,
      entry.invalidAt ?? Number.POSITIVE_INFINITY,
      this.#invalidAt ?? Number.POSITIVE_INFINITY
    );
    if (!entry.needsDecoding) {
      const length = Math.min(end - read.at, limit - read.length);
      if (length <= 0) return;
      if (materialize) read.text += this.slice(read.at, read.at + length);
      read.at += length;
      read.length += length;
      return;
    }
    let chunkIndex = this.chunkAt(read.at);
    while (read.at < end && read.length < limit) {
      const base = chunkIndex === 0 ? 0 : this.#ends[chunkIndex - 1];
      const chunk = this.chunks[chunkIndex];
      const remaining = chunk.slice(read.at - base, Math.min(chunk.length, end - base));
      const boundary = remaining.search(CONTENT_ESCAPE);
      const length = Math.min(boundary < 0 ? remaining.length : boundary, limit - read.length);
      if (length > 0) {
        if (materialize) read.text += remaining.slice(0, length);
        read.at += length;
        read.length += length;
        if (read.at === base + chunk.length) chunkIndex++;
        continue;
      }
      const type = remaining.length > 1 ? remaining[1] : read.at + 1 < end ? this.chunks[chunkIndex + 1][0] : void 0;
      let decoded;
      let width = 2;
      if (remaining[0] === "\\" && type === void 0 && entry.end < 0) return;
      if (remaining[0] === "\\" && type === "u") {
        const hex = this.slice(read.at + 2, Math.min(end, read.at + 6));
        let valid = true;
        for (let i = 0; i < hex.length; i++) if (!isHex(hex[i])) valid = false;
        if (valid) {
          if (hex.length < 4 && entry.end < 0) return;
          if (hex.length === 4) decoded = String.fromCharCode(Number.parseInt(hex, 16));
        }
        width = 6;
      } else if (remaining[0] === "\\" && type !== void 0) {
        decoded = SIMPLE_ESCAPES[type];
      }
      if (decoded === void 0) {
        entry.invalidAt = read.at;
        this.#invalidValue = true;
        return;
      }
      if (materialize) read.text += decoded;
      read.length++;
      read.at += width;
      while (chunkIndex < this.chunks.length && read.at >= this.#ends[chunkIndex]) chunkIndex++;
    }
  }
  /** Locate new field ranges without decoding or parsing their contents. */
  scan() {
    if (this.object !== void 0 || this.#consumed === this.#size) return;
    for (let i = this.chunkAt(this.#consumed); i < this.chunks.length && this.#invalidAt === void 0; i++) {
      const pending = this.chunks[i];
      const base = i === 0 ? 0 : this.#ends[i - 1];
      for (let index = this.#consumed - base; index < pending.length && this.#mode !== "invalid"; index++) {
        if (this.#mode === "string" || this.#mode === "nested" && this.#nestedInString) {
          const end = this.stringBoundary(pending, index);
          this.#consumed += end - index;
          index = end;
          if (index === pending.length) break;
        }
        this.step(pending[index], this.#consumed);
        this.#consumed++;
      }
    }
  }
  /** Only raw quotes and their preceding backslash runs can terminate a string. */
  stringBoundary(fragment, start2) {
    let at = start2;
    while (true) {
      const quote2 = fragment.indexOf('"', at);
      const end = quote2 < 0 ? fragment.length : quote2;
      if (this.#mode === "string") {
        const entry = this.#current;
        if (!entry.needsDecoding && CONTENT_ESCAPE.test(fragment.slice(at, end))) entry.needsDecoding = true;
      }
      let slashStart = end;
      while (slashStart > at && fragment[slashStart - 1] === "\\") slashStart--;
      const escaped = (end - slashStart) % 2 === 1 !== (slashStart === at && this.#escape);
      this.#escape = quote2 < 0 && escaped;
      if (quote2 < 0 || !escaped) return end;
      at = quote2 + 1;
    }
  }
  step(c, at) {
    switch (this.#mode) {
      case "root":
        if (isWhitespace(c)) return;
        if (c === "{") {
          this.#mode = "key-or-end";
          return;
        }
        this.fail();
        return;
      case "key-or-end":
        if (isWhitespace(c)) return;
        if (c === "}") {
          this.#mode = "closed";
          return;
        }
        if (c === '"') {
          this.beginKey(at);
          return;
        }
        this.fail();
        return;
      case "key-only":
        if (isWhitespace(c)) return;
        if (c === '"') {
          this.beginKey(at);
          return;
        }
        this.fail();
        return;
      case "key":
        this.stepKey(c, at);
        return;
      case "colon":
        if (isWhitespace(c)) return;
        if (c === ":") {
          this.#mode = "value";
          return;
        }
        this.fail();
        return;
      case "value":
        this.beginValue(c, at);
        return;
      case "string": {
        const entry = this.#current;
        entry.end = at;
        this.#current = null;
        this.#mode = "comma-or-end";
        return;
      }
      case "scalar":
        this.stepScalar(c, at);
        return;
      case "nested":
        this.stepNested(c, at);
        return;
      case "comma-or-end":
        if (isWhitespace(c)) return;
        if (c === ",") {
          this.#mode = "key-only";
          return;
        }
        if (c === "}") {
          this.#mode = "closed";
          return;
        }
        this.fail();
        return;
      case "closed":
        if (isWhitespace(c)) return;
        this.fail();
        return;
      /* v8 ignore next 2 -- scan() stops stepping once the view is invalid. */
      case "invalid":
        return;
      /* v8 ignore next 2 -- Every scanner mode has a handler above. */
      default:
        assertNever(this.#mode);
    }
  }
  fail() {
    this.#invalidAt = this.#consumed;
    this.#mode = "invalid";
    this.#current = null;
  }
  beginKey(at) {
    this.#mode = "key";
    this.#keyStart = at + 1;
    this.#keyEscaped = false;
    this.#escape = false;
  }
  stepKey(c, at) {
    if (c < " ") {
      this.fail();
      return;
    }
    if (this.#escape) {
      this.#escape = false;
      return;
    }
    if (c === "\\") {
      this.#escape = true;
      this.#keyEscaped = true;
      return;
    }
    if (c !== '"') return;
    const raw = this.slice(this.#keyStart, at);
    if (this.#keyEscaped) {
      try {
        this.#key = JSON.parse(`"${raw}"`);
      } catch (_error) {
        this.fail();
        return;
      }
    } else {
      this.#key = raw;
    }
    this.#mode = "colon";
  }
  open(entry) {
    if (!this.#entries.has(this.#key)) this.#order.push(this.#key);
    this.#entries.set(this.#key, entry);
    this.#current = entry;
  }
  beginValue(c, at) {
    if (isWhitespace(c)) return;
    if (c === '"') {
      this.open({
        kind: "string",
        start: at + 1,
        end: -1,
        needsDecoding: false,
        invalidAt: void 0,
        length: void 0,
        text: void 0,
        prefixes: void 0
      });
      this.#escape = false;
      this.#mode = "string";
      return;
    }
    if (c === "}" || c === "," || c === ":" || c === "]") {
      this.fail();
      return;
    }
    this.open({ kind: "value", start: at, end: -1, parsed: void 0, invalid: false });
    if (c === "{" || c === "[") {
      this.#mode = "nested";
      this.#nestedEnds = [c === "{" ? "}" : "]"];
      this.#nestedInString = false;
      this.#escape = false;
      return;
    }
    this.#mode = "scalar";
  }
  stepScalar(c, at) {
    if (c !== "," && c !== "}" && !isWhitespace(c)) return;
    this.closeValue(at);
    this.#mode = c === "," ? "key-only" : c === "}" ? "closed" : "comma-or-end";
  }
  stepNested(c, at) {
    if (this.#nestedInString) {
      this.#nestedInString = false;
      return;
    }
    if (c === '"') {
      this.#nestedInString = true;
      return;
    }
    if (c === "{" || c === "[") {
      this.#nestedEnds.push(c === "{" ? "}" : "]");
      return;
    }
    if (c === "}" || c === "]") {
      if (this.#nestedEnds.pop() !== c) {
        this.fail();
        return;
      }
      if (this.#nestedEnds.length === 0) {
        this.closeValue(at + 1);
        this.#mode = "comma-or-end";
      }
    }
  }
  closeValue(end) {
    const entry = this.#current;
    entry.end = end;
    this.#current = null;
  }
};

// third_party/dsh-tools/packages/util/values/src/index.ts
function assertNever(value, context) {
  const rendered = JSON.stringify(value) ?? String(value);
  throw new Error(`unreachable variant${context ? ` in ${context}` : ""}: ${rendered}`);
}
function hasIntrinsicConstructor(prototype, name6) {
  const descriptor2 = Object.getOwnPropertyDescriptor(prototype, "constructor");
  const constructor = descriptor2?.value;
  if (typeof constructor !== "function") return false;
  try {
    return constructor.name === name6 && constructor.prototype === prototype && Function.prototype.toString.call(constructor) === Function.prototype.toString.call(name6 === "Array" ? Array : Object);
  } catch {
    return false;
  }
}
function isIntrinsicObjectPrototype(value) {
  return value === Object.prototype || Object.getPrototypeOf(value) === null && hasIntrinsicConstructor(value, "Object");
}
function hasPlainArrayPrototype(value) {
  const prototype = Object.getPrototypeOf(value);
  if (prototype === Array.prototype) return true;
  if (!Array.isArray(prototype) || !hasIntrinsicConstructor(prototype, "Array")) return false;
  const objectPrototype = Object.getPrototypeOf(prototype);
  return typeof objectPrototype === "object" && objectPrototype !== null && isIntrinsicObjectPrototype(objectPrototype);
}
function hasPlainObjectPrototype(value) {
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || typeof prototype === "object" && isIntrinsicObjectPrototype(prototype);
}
function enumerableStringKeys(value) {
  const keys = Reflect.ownKeys(value);
  if (keys.some((key) => typeof key !== "string" || !Object.prototype.propertyIsEnumerable.call(value, key))) return void 0;
  return keys;
}
function walkJsonValue(value, detach) {
  const ancestors = /* @__PURE__ */ new Set();
  let root;
  let parent;
  const assign = (item) => {
    if (parent === void 0) {
      if (detach) root = item;
    } else if (parent.kind === "array") {
      if (parent.target !== void 0) parent.target[parent.key] = item;
    } else if (parent.target !== void 0) {
      Object.defineProperty(parent.target, parent.key, {
        value: item,
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
  };
  const frames = [];
  let current = value;
  for (; ; ) {
    if (current === null) {
      assign(null);
    } else if (typeof current === "boolean" || typeof current === "string") {
      assign(current);
    } else if (typeof current === "number") {
      if (!Number.isFinite(current) || Object.is(current, -0)) return void 0;
      assign(current);
    } else {
      if (typeof current !== "object") return void 0;
      if (ancestors.has(current)) return void 0;
      if (Array.isArray(current)) {
        if (!hasPlainArrayPrototype(current)) return void 0;
        const length = current.length;
        if (Reflect.ownKeys(current).length !== length + 1) return void 0;
        const target2 = detach ? [] : void 0;
        if (target2 !== void 0) assign(target2);
        let indices;
        if (!Number.isInteger(length)) {
          indices = [];
          for (let index = length - 1; index >= 0; index--) indices.push(index);
        }
        frames.push({ kind: "array", source: current, length: indices?.length ?? length, index: 0, key: 0, indices, target: target2 });
      } else {
        if (!hasPlainObjectPrototype(current)) return void 0;
        const keys = enumerableStringKeys(current);
        if (keys === void 0) return void 0;
        const target2 = detach ? {} : void 0;
        if (target2 !== void 0) assign(target2);
        frames.push({ kind: "object", source: current, keys, index: 0, key: "", target: target2 });
      }
      ancestors.add(current);
    }
    for (; ; ) {
      const frame = frames.at(-1);
      if (frame === void 0) return detach ? root : true;
      const length = frame.kind === "array" ? frame.length : frame.keys.length;
      if (frame.index >= length) {
        ancestors.delete(frame.source);
        frames.pop();
        continue;
      }
      const index = frame.index++;
      parent = frame;
      if (frame.kind === "array") {
        const key = frame.indices === void 0 ? index : frame.indices[frame.indices.length - index - 1];
        if (key === void 0) return void 0;
        if (!Object.prototype.hasOwnProperty.call(frame.source, key)) return void 0;
        frame.key = key;
        current = frame.source[key];
      } else {
        const key = frame.keys[index];
        if (key === void 0) return void 0;
        frame.key = key;
        current = frame.source[key];
      }
      break;
    }
  }
}
function snapshotJsonValue(value) {
  return walkJsonValue(value, true);
}
function isJsonValue(value) {
  return walkJsonValue(value, false) === true;
}
function deepFreeze(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  const pending = [{ kind: "visit", node: value }];
  while (pending.length > 0) {
    const task = pending.pop();
    if (task === void 0) continue;
    if (task.kind === "property") {
      pending.push({ kind: "visit", node: task.source[task.key] });
      continue;
    }
    const node = task.node;
    if (node === null || typeof node !== "object") continue;
    if (node instanceof AbortSignal) continue;
    if (seen.has(node)) continue;
    seen.add(node);
    Object.freeze(node);
    const keys = Object.keys(node);
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) continue;
      pending.push({ kind: "property", source: node, key });
    }
  }
  return value;
}

// third_party/dsh-tools/packages/util/error/src/index.ts
var HarnessError = class extends Error {
  /** Stable machine-routable failure class (e.g. `RATE_LIMIT`); route on this, never by parsing `message`. */
  code;
  constructor(message, code, options) {
    super(message, options);
    this.code = code;
    this.name = new.target.name;
  }
};
function errorMessage(error) {
  try {
    if (error instanceof Error) return error.message;
    if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
      return error.message;
    }
    return renderValue(error);
  } catch {
    return "<unprintable thrown value>";
  }
}
function renderValue(value) {
  if (typeof value !== "object" || value === null) return String(value);
  let json;
  try {
    json = JSON.stringify(value);
  } catch (_unrepresentable) {
  }
  return typeof json === "string" ? json : "<unrepresentable thrown value>";
}

// third_party/dsh-tools/packages/llm/llm/src/error.ts
var LLM_FAILURE_CODES = {
  ABORTED: {},
  ACCOUNT_QUOTA: {},
  ACCOUNT_SIGN_IN_REQUIRED: {},
  ACCOUNT_TOKEN_INVALID: {},
  AUTH: {},
  CLIENT_UPGRADE_REQUIRED: {},
  CONTENT_REFUSED: {},
  CONTEXT_WINDOW_EXCEEDED: {},
  DISCOVERY_FAILED: {},
  DISCOVERY_UNSUPPORTED: {},
  DUPLICATE_ADAPTER: {},
  DUPLICATE_DIRECTORY: {},
  DUPLICATE_DISCOVERY: {},
  EMPTY_RESPONSE: { retryChoice: true },
  FILES_API: {},
  IMAGE_OFFLOAD_REQUIRED: {},
  INVALID_ADAPTER: {},
  INVALID_CATALOG: {},
  INVALID_CONFIG: {},
  INVALID_CREDENTIAL: {},
  INVALID_DIRECTORY: {},
  INVALID_DISCOVERY: {},
  INVALID_MODEL_CONTEXT: {},
  INVALID_MODEL_INFO: {},
  INVALID_MODEL_MAX_TOKENS: {},
  INVALID_MODEL_REASONING: {},
  INVALID_PREPARED_CALL: {},
  INVALID_REPLAY_STATE: {},
  INVALID_REQUEST: {},
  INVALID_RESPONSE: {},
  // Completed tool-call arguments are invalid JSON or not an object. The attempt fails before
  // any tool runs; a new request samples fresh output. Protocol violations stay MALFORMED_RESPONSE.
  INVALID_TOOL_ARGUMENTS: { retryChoice: true },
  MALFORMED_RESPONSE: { retryChoice: true },
  MISSING_CREDENTIAL: {},
  MODEL_SWITCH_COMPACTION_FAILED: {},
  MODEL_UNSUPPORTED: {},
  NO_ADAPTER: {},
  NO_CREDENTIAL_STORE: {},
  NO_DISCOVERY: {},
  PI_AI_ERROR: {},
  QUOTA: { retryChoice: true },
  RATE_LIMIT: { retryChoice: true },
  REGISTRATION_DISPOSED: {},
  REQUEST_EXTENSION: {},
  REQUEST_HEADERS: {},
  SERVER: { retryChoice: true },
  STREAM_CLOSED: { retryChoice: true },
  TIMEOUT: { retryChoice: true },
  TRANSPORT: { retryChoice: true },
  UNKNOWN: {},
  UNKNOWN_MODEL: {},
  UNSTORABLE_PROVIDER_ID: {},
  UNSUPPORTED_CONTENT: {},
  UNSUPPORTED_OPTION: {},
  UNSUPPORTED_REASONING_EFFORT: {}
};
var RETRY_CODE_CHOICES = Object.freeze(
  Object.keys(LLM_FAILURE_CODES).filter((code) => "retryChoice" in LLM_FAILURE_CODES[code])
);
var STRUCTURED_CONTEXT_OVERFLOW = new RegExp(
  String.raw`(?:^|[^a-z0-9])context[\s_-](?:length|window)[\s_-]` + String.raw`(?:exceed(?:ed|s)?|overflow(?:ed)?|limit[\s_-]exceeded)(?:$|[^a-z0-9])`,
  "i"
);
var TOO_LARGE_FOR_CONTEXT = new RegExp(
  String.raw`\b(?:request|prompt|input|messages?)\s+(?:is\s+|are\s+)?` + String.raw`too\s+(?:large|long)\s+for\s+(?:(?:this|the)\s+)?` + String.raw`(?:model(?:'s)?\s+)?context(?:\s+window)?\b`,
  "i"
);
var EXCEEDS_MODEL_CONTEXT = new RegExp(
  String.raw`\b(?:input|prompt|request|messages?)\b.{0,40}` + String.raw`\b(?:exceed(?:s|ed)?|overflows?|is\s+larger\s+than)\b.{0,40}` + String.raw`\b(?:the\s+)?(?:model(?:'s)?\s+)?context(?:\s+(?:length|window))?\b`,
  "i"
);

// third_party/dsh-cua/packages/llm/llm/src/content.ts
function resolveImageAttachmentAccess(attachments, mapHostPath, ref) {
  const hostPath = attachments.imageHostPath(ref);
  if (hostPath === void 0) return void 0;
  const readonlyPath = mapHostPath(hostPath);
  return readonlyPath === void 0 ? void 0 : { readonlyPath };
}

// third_party/dsh-tools/packages/util/crypto/src/index.ts
function randomUUID() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, (byte, index) => {
    const pinned = index === 6 ? byte & 15 | 64 : index === 8 ? byte & 63 | 128 : byte;
    return pinned.toString(16).padStart(2, "0");
  }).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// third_party/dsh-tools/packages/llm/llm/src/message.ts
function createMessage(input2) {
  return deepFreeze(structuredClone({
    ...input2,
    id: brandString(randomUUID())
  }));
}
function createUserMessage(input2) {
  return createMessage({
    ...input2,
    role: "user"
  });
}
function createToolResultMessage(input2) {
  return createMessage({
    role: "tool",
    source: { kind: "tool", callId: input2.callId },
    toolCallId: input2.callId,
    content: input2.content,
    isError: input2.isError
  });
}
function extractTextContent(content, options) {
  let texts = content.filter((block) => block.type === "text").map((block) => block.text);
  if (options?.trim === true) texts = texts.map((text3) => text3.trim()).filter(Boolean);
  return texts.join(options?.separator ?? "");
}

// third_party/dsh-tools/packages/core/scope/src/store.ts
var NamedEntries = class {
  constructor(duplicateError) {
    this.duplicateError = duplicateError;
  }
  duplicateError;
  data = /* @__PURE__ */ new Map();
  /**
   * Insert one unique name.
   * @param name - name unique within this table.
   * @param value - borrowed value to retain.
   * @returns an idempotent undo that removes only this insertion.
   */
  insert(name6, value) {
    const data = this.data;
    if (data.has(name6)) throw this.duplicateError(name6);
    data.set(name6, value);
    let active2 = true;
    return () => {
      if (!active2) return;
      active2 = false;
      data.delete(name6);
      if (data.size === 0 && this.data === data) this.data = /* @__PURE__ */ new Map();
    };
  }
  /**
   * Read one named value.
   * @param name - name to resolve.
   * @returns the retained value, or `undefined` when absent.
   */
  get(name6) {
    return this.data.get(name6);
  }
  /**
   * Test one name for membership.
   * @param name - name to test.
   * @returns whether the table contains that name.
   */
  has(name6) {
    return this.data.has(name6);
  }
  /**
   * Iterate live names in insertion order.
   * @returns the native live key iterator.
   */
  keys() {
    return this.data.keys();
  }
  /**
   * Iterate live entries in insertion order.
   * @returns the native live entry iterator.
   */
  entries() {
    return this.data.entries();
  }
  /**
   * Iterate live values in insertion order.
   * @returns the native live value iterator.
   */
  values() {
    return this.data.values();
  }
  /**
   * Test whether this table has no entries.
   * @returns whether the table is empty.
   */
  isEmpty() {
    return this.data.size === 0;
  }
};
var AnonymousEntries = class {
  data = /* @__PURE__ */ new Map();
  /**
   * Append one independently owned value.
   * @param value - borrowed value to retain.
   * @returns an idempotent undo for this exact append.
   */
  append(value) {
    const data = this.data;
    const key = /* @__PURE__ */ Symbol();
    data.set(key, value);
    let active2 = true;
    return () => {
      if (!active2) return;
      active2 = false;
      data.delete(key);
      if (data.size === 0 && this.data === data) this.data = /* @__PURE__ */ new Map();
    };
  }
  /**
   * Iterate live values in insertion order.
   * @returns the native live value iterator.
   */
  values() {
    return this.data.values();
  }
  /**
   * Test whether this table has no entries.
   * @returns whether the table is empty.
   */
  isEmpty() {
    return this.data.size === 0;
  }
};
var ScopedLayers = class {
  constructor(createLayer, onChange) {
    this.createLayer = createLayer;
    this.onChange = onChange;
    this.global = createLayer(void 0);
  }
  createLayer;
  onChange;
  /** The eagerly constructed context-global layer. */
  global;
  scoped = /* @__PURE__ */ new Map();
  /**
   * Read an existing exact-scope overlay. Deliberately chain-blind: callers
   * addressing one scope's OWN contributions (its restrictions, its guards)
   * must not silently pick up an ancestor's — use {@link chainLayers} where
   * inheritance is the point.
   * @param scope - exact scope key; `undefined` denotes no overlay.
   * @returns the existing scoped layer, or `undefined` without creating one.
   */
  peek(scope2) {
    if (scope2 === void 0) return void 0;
    return this.scoped.get(scope2);
  }
  /**
   * Existing overlays along the scope's parent chain ({@link scopeChainOf}),
   * farthest ancestor first and the exact scope last, so a caller layering
   * them in order gives the nearest scope the final word.
   * @param scope - viewing scope, or `undefined` for no overlays.
   * @returns the existing layers, nearest last; absent overlays are skipped.
   */
  chainLayers(scope2) {
    const layers = [];
    for (const key of scopeChainOf(scope2).reverse()) {
      const layer = this.scoped.get(key);
      if (layer !== void 0) layers.push(layer);
    }
    return layers;
  }
  /**
   * Materialize global named entries followed by scope-chain shadows,
   * farthest ancestor first, so the nearest scope's entry wins a name.
   * @param scope - viewing scope, or `undefined` for the global view.
   * @param pick - select the named table from a layer.
   * @returns an insertion-ordered effective map.
   */
  merge(scope2, pick) {
    const merged = new Map(pick(this.global).entries());
    for (const layer of this.chainLayers(scope2)) {
      for (const [name6, value] of pick(layer).entries()) merged.set(name6, value);
    }
    return merged;
  }
  /**
   * Attach one synchronous layer mutation to its registration context.
   * @param ctx - context that determines both scope visibility and effect ownership.
   * @param action - atomic mutation returning its synchronous undo.
   * @param options - Cordis effect label and optional change notification.
   * @returns the exact disposer returned by `ctx.effect()`.
   */
  effect(ctx2, action, options) {
    const scope2 = scopeOf(ctx2);
    const notify = options.notify ?? true;
    const dispose = ctx2.effect(function* () {
      let layer;
      let created = false;
      if (scope2 === void 0) {
        layer = this.global;
      } else {
        const existing = this.scoped.get(scope2);
        if (existing === void 0) {
          layer = this.createLayer(scope2);
          this.scoped.set(scope2, layer);
          created = true;
        } else {
          layer = existing;
        }
      }
      let undo;
      try {
        undo = action(layer);
      } catch (error) {
        if (scope2 !== void 0 && created && layer.isEmpty()) this.scoped.delete(scope2);
        throw error;
      }
      yield () => {
        undo();
        if (scope2 !== void 0 && layer.isEmpty()) this.scoped.delete(scope2);
        if (notify) this.onChange();
      };
      if (notify) this.onChange();
    }.bind(this), options.label);
    return dispose;
  }
};

// third_party/dsh-tools/packages/core/scope/src/index.ts
var kScope = /* @__PURE__ */ Symbol("dsh.scope");
var carrierKeys = /* @__PURE__ */ new WeakMap();
var scopeParents = /* @__PURE__ */ new WeakMap();
function linkScopeParent(key, parent) {
  for (let cursor = parent; cursor !== void 0; cursor = scopeParents.get(cursor)) {
    if (cursor === key) throw new Error("dsh-scope: scope parent link would form a cycle");
  }
  scopeParents.set(key, parent);
}
function bindScopeParent(key, parent) {
  if (scopeParents.has(key)) {
    throw new Error("dsh-scope: scope key is already bound to a parent; re-linking requires the binding returned by the original bind");
  }
  linkScopeParent(key, parent);
  return {
    rebind(next) {
      linkScopeParent(key, next);
    }
  };
}
function scopeChainOf(key) {
  const chain = [];
  for (let cursor = key; cursor !== void 0; cursor = scopeParents.get(cursor)) chain.push(cursor);
  return chain;
}
async function quiesceFiber(fiber) {
  await Promise.resolve(fiber.dispose());
  while (fiber.inertia !== void 0) await fiber.inertia;
}
function scope() {
}
function createScope(ctx2, key, options) {
  if (options?.parent !== void 0) bindScopeParent(key, options.parent);
  const fiber = ctx2.plugin(scope);
  const scoped = fiber.ctx.extend({ [kScope]: key });
  let disposing;
  return {
    ctx: scoped,
    rawDispose: fiber.dispose,
    dispose: () => disposing ??= quiesceFiber(fiber)
  };
}
function scopeOf(ctx2) {
  return ctx2[kScope];
}
function scopeTarget(base, key) {
  const baseFilter = base[cordis_exports.Context.filter];
  const carrier = {
    [cordis_exports.Context.filter](ctx2) {
      if (baseFilter !== void 0 && !baseFilter.call(base, ctx2)) return false;
      const tag = scopeOf(ctx2);
      if (tag === void 0) return true;
      for (let cursor = key; cursor !== void 0; cursor = scopeParents.get(cursor)) {
        if (cursor === tag) return true;
      }
      return false;
    }
  };
  carrierKeys.set(carrier, key);
  return carrier;
}

// third_party/dsh-tools/packages/typert/protocol/src/index.ts
var TYPERT_REMOTE_SEGMENT_PATTERN = /^[A-Za-z0-9_$.-]+$/;
function isTypertRemoteSegment(value) {
  return value !== "." && value !== ".." && TYPERT_REMOTE_SEGMENT_PATTERN.test(value);
}
var REMOTE_METHOD_DESCRIPTOR = "@deepseek-ai/dsh-typert-protocol/remote-methods";
function bindTypertRemote(service, serviceKey, options = {}) {
  validateName("service key", serviceKey);
  const namespace = options.namespace ?? serviceKey;
  validateName("namespace", namespace);
  const ctx2 = Reflect.get(service, "ctx");
  if (cordis_exports.Context.is(ctx2)) provideInvocationAccessor(ctx2);
  return Object.freeze({ service, serviceKey, namespace });
}
var TypertRemoteService = class extends cordis_exports.Service {
  /** Visible binding consumed by the Gateway's source-mode discovery. */
  typertRemote;
  /**
   * Register the Service and bind the same key to Typert Gateway.
   * @param ctx - owning Cordis Context.
   * @param serviceKey - exact Cordis service key and default wire namespace.
   * @param options - optional wire namespace.
   */
  constructor(ctx2, serviceKey, options = {}) {
    super(ctx2, serviceKey);
    this.typertRemote = bindTypertRemote(this, this.name, options);
  }
};
function provideInvocationAccessor(ctx2) {
  if (Object.hasOwn(ctx2[cordis_exports.Context.root].reflect.props, "invocation")) return;
  ctx2[cordis_exports.Context.root].accessor("invocation", { get: () => void 0 });
}
function Remote(methodExportOrOptions, context) {
  if (typeof methodExportOrOptions === "string") {
    validateName("Remote export name", methodExportOrOptions);
    return remoteDecorator({ kind: "direct" }, { exportName: methodExportOrOptions });
  }
  if (typeof methodExportOrOptions === "object") {
    return remoteDecorator({ kind: "direct" }, markerOptions(
      methodExportOrOptions,
      REMOTE_OPTION_KEYS,
      'Remote options require name, mode: "stream", or resources'
    ));
  }
  if (context === void 0) throw new TypeError("typert-protocol: Remote decorator context is missing");
  addMarkerInitializer(context, { kind: "direct" });
}
var REMOTE_OPTION_KEYS = /* @__PURE__ */ new Set(["name", "mode", "resources"]);
function markerOptions(options, accepted, requirement) {
  const keys = Reflect.ownKeys(options);
  if (keys.length === 0 || keys.some((key) => typeof key !== "string" || !accepted.has(key)) || Object.hasOwn(options, "mode") && options.mode !== "stream") {
    throw new TypeError(`typert-protocol: ${requirement}`);
  }
  const { mode, name: name6, resources } = options;
  if (name6 !== void 0) validateName("Remote export name", name6);
  return {
    ...mode === void 0 ? {} : { mode },
    ...name6 === void 0 ? {} : { exportName: name6 },
    ...resources === void 0 ? {} : { resources: resourceReaders(resources) }
  };
}
function resourceReaders(resources) {
  const readers = {};
  for (const [kind, reader] of Object.entries(resources)) {
    if (typeof reader !== "function") {
      throw new TypeError(`typert-protocol: Remote resource reader "${kind}" must be a function`);
    }
    readers[kind] = reader;
  }
  if (Object.keys(readers).length === 0) throw new TypeError("typert-protocol: Remote resources require at least one reader");
  return Object.freeze(readers);
}
function remoteDecorator(invocation, options = {}) {
  return function(_method, context) {
    addMarkerInitializer(context, invocation, options);
  };
}
function readRemoteMethodDescriptor(prototype) {
  const property = Object.getOwnPropertyDescriptor(prototype, REMOTE_METHOD_DESCRIPTOR);
  if (property === void 0) return void 0;
  const descriptor2 = property.value;
  if (descriptor2 === null || typeof descriptor2 !== "object") {
    throw new TypeError("typert-protocol: Remote method descriptor must be an object");
  }
  const version = Reflect.get(descriptor2, "version");
  if (version !== 1) {
    throw new TypeError(`typert-protocol: unsupported Remote method descriptor version ${String(version)}`);
  }
  const methods = Reflect.get(descriptor2, "methods");
  if (!Array.isArray(methods)) {
    throw new TypeError("typert-protocol: Remote method descriptor methods must be an array");
  }
  return descriptor2;
}
function addMarkerInitializer(context, invocation, options = {}) {
  if (context.private || context.static || typeof context.name !== "string") {
    throw new TypeError("typert-protocol: Remote decorators require a public instance method with a string name");
  }
  const method = context.name;
  context.addInitializer(function() {
    const prototype = Object.getPrototypeOf(this);
    if (prototype === null) {
      throw new TypeError(`typert-protocol: cannot mark Remote method "${method}" on an object without a prototype`);
    }
    mark(prototype, method, invocation, options);
  });
}
function mark(prototype, method, invocation, { mode, exportName, resources }) {
  const descriptor2 = readRemoteMethodDescriptor(prototype);
  const marker = Object.freeze({
    method,
    ...exportName === void 0 || exportName === method ? {} : { exportName },
    ...mode === void 0 ? {} : { mode },
    invocation: Object.freeze(invocation),
    ...resources === void 0 ? {} : { resources }
  });
  const current = descriptor2?.methods.find((candidate) => candidate.method === method);
  if (current !== void 0) {
    if (current.exportName === marker.exportName && current.mode === marker.mode && current.resources === marker.resources && sameInvocation(current.invocation, invocation)) return;
    throw new Error(`typert-protocol: Remote method "${method}" has conflicting invocation markers`);
  }
  Object.defineProperty(prototype, REMOTE_METHOD_DESCRIPTOR, {
    configurable: true,
    value: Object.freeze({
      version: 1,
      methods: Object.freeze([...descriptor2?.methods ?? [], marker])
    })
  });
}
function sameInvocation(left, right) {
  if (left.kind === "direct") return right.kind === "direct";
  if (right.kind === "direct") return false;
  return left.context === right.context;
}
function validateName(subject, value) {
  if (!isTypertRemoteSegment(value)) {
    throw new TypeError(`typert-protocol: ${subject} must contain only RPC endpoint segment characters`);
  }
}

// third_party/dsh-cua/packages/interaction/user-questions/src/index.ts
import z2 from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/interaction/user-questions/src/projection.ts
import { z } from "zod";

// third_party/dsh-cua/packages/core/session/src/types.ts
function SessionLogOffset(value) {
  if (!Number.isSafeInteger(value) || value < 0 || Object.is(value, -0)) {
    throw new TypeError(`SessionLogOffset must be a non-negative safe integer, got ${String(value)}`);
  }
  return brandNumber(value);
}

// third_party/dsh-cua/packages/core/session/src/repair.ts
var TOOL_OUTCOME_UNKNOWN = "TOOL_OUTCOME_UNKNOWN";

// third_party/dsh-cua/packages/interaction/user-questions/src/projection.ts
var ASK_USER_QUESTION_TOOL = "ask_user_question";
var TIMED_WAIT_PARAMETER = "timeout";
var toolOptionSchema = z.object({
  label: z.string(),
  description: z.string().optional()
}).loose();
var toolQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  header: z.string().optional(),
  options: z.array(toolOptionSchema).optional(),
  multi_select: z.boolean().optional()
}).loose();
var toolArgumentsSchema = z.object({
  questions: z.array(toolQuestionSchema).min(1)
}).loose();
var optionSchema = z.object({
  label: z.string(),
  description: z.string().optional()
}).strict().transform((option) => ({
  label: option.label,
  ...option.description === void 0 ? {} : { description: option.description }
}));
var questionSchema = z.object({
  id: z.string(),
  question: z.string(),
  detail: z.string().optional(),
  header: z.string().optional(),
  options: z.array(optionSchema).optional(),
  multiSelect: z.boolean().optional()
}).strict().transform((question) => ({
  id: question.id,
  question: question.question,
  ...question.detail === void 0 ? {} : { detail: question.detail },
  ...question.header === void 0 ? {} : { header: question.header },
  ...question.options === void 0 ? {} : { options: question.options },
  ...question.multiSelect === void 0 ? {} : { multiSelect: question.multiSelect }
}));
var pendingQuestionsSchema = z.array(z.object({
  callId: z.string().min(1).transform(brandString),
  questions: z.array(questionSchema).min(1),
  state: z.enum(["open", "continued"])
}).strict()).superRefine((active2, context) => {
  if (new Set(active2.map((question) => question.callId)).size !== active2.length) {
    context.addIssue({ code: "custom", message: "callIds must be unique" });
  }
});
var answerSchema = z.object({
  id: z.string(),
  selected: z.array(z.string()),
  custom: z.string().optional()
}).strict().transform((answer) => ({
  id: answer.id,
  selected: answer.selected,
  ...answer.custom === void 0 ? {} : { custom: answer.custom }
}));
var settledQuestionsSchema = z.array(z.object({
  callId: z.string().min(1).transform(brandString),
  answers: z.array(answerSchema)
}).strict());
var projectionViewSchema = z.object({
  active: pendingQuestionsSchema,
  settled: settledQuestionsSchema
}).strict();
var answerBatchSchema = z.object({ answers: z.array(answerSchema) }).loose();
var emptyView = { active: [], settled: [] };
var initialFold = { timed: false, questions: emptyView };
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isTimedAskUserQuestionSchema(tool) {
  if (tool.name !== ASK_USER_QUESTION_TOOL) return false;
  const properties = tool.parameters["properties"];
  return isRecord(properties) && TIMED_WAIT_PARAMETER in properties;
}
function questionsOf(argumentsText) {
  let parsed;
  try {
    parsed = JSON.parse(argumentsText);
  } catch (error) {
    void error;
    return null;
  }
  const result = toolArgumentsSchema.safeParse(parsed);
  if (!result.success) return null;
  return result.data.questions.map((question) => ({
    id: question.id,
    question: question.question,
    ...question.header === void 0 ? {} : { header: question.header },
    ...question.options === void 0 ? {} : {
      options: question.options.map((option) => ({
        label: option.label,
        ...option.description === void 0 ? {} : { description: option.description }
      }))
    },
    ...question.multi_select === void 0 ? {} : { multiSelect: question.multi_select }
  }));
}
function isPendingResult(content) {
  const text3 = content.find((block) => block.type === "text");
  if (text3 === void 0) return false;
  try {
    const parsed = JSON.parse(text3.text);
    return typeof parsed === "object" && parsed !== null && parsed.pending === true;
  } catch (error) {
    void error;
    return false;
  }
}
function answerBatchOf(content) {
  const text3 = content.find((block) => block.type === "text");
  if (text3 === void 0) return null;
  let parsed;
  try {
    parsed = JSON.parse(text3.text);
  } catch (error) {
    void error;
    return null;
  }
  const result = answerBatchSchema.safeParse(parsed);
  return result.success ? result.data.answers : null;
}
function settleQuestion(view, callId, answers) {
  const question = view.active.find((item) => item.callId === callId);
  if (question === void 0) return view;
  return {
    active: view.active.filter((item) => item.callId !== callId),
    settled: [...view.settled, { callId: question.callId, answers }]
  };
}
function applyUserQuestionEvent(fold, event) {
  const view = fold.questions;
  switch (event.type) {
    case "request/header": {
      const tools = event.data.header.tools;
      const timed = Array.isArray(tools) && tools.some((tool) => isRecord(tool) && typeof tool.name === "string" && isRecord(tool.parameters) && isTimedAskUserQuestionSchema({ name: tool.name, parameters: tool.parameters }));
      return timed === fold.timed ? fold : { ...fold, timed };
    }
    case "tool/call": {
      if (!fold.timed || event.data.name !== ASK_USER_QUESTION_TOOL) return fold;
      const questions = questionsOf(event.data.arguments);
      if (questions === null) return fold;
      const callId = event.data.callId;
      return {
        ...fold,
        questions: {
          ...view,
          active: [...view.active.filter((question) => question.callId !== callId), { callId, questions, state: "open" }]
        }
      };
    }
    case "tool/result": {
      const callId = event.data.message.toolCallId;
      if (!view.active.some((question) => question.callId === callId)) return fold;
      if (isPendingResult(event.data.message.content) || event.data.error?.code === TOOL_OUTCOME_UNKNOWN) {
        return {
          ...fold,
          questions: {
            ...view,
            active: view.active.map((question) => question.callId === callId ? { ...question, state: "continued" } : question)
          }
        };
      }
      const answers = event.data.error === void 0 && event.data.message.isError !== true ? answerBatchOf(event.data.message.content) : null;
      return {
        ...fold,
        questions: answers === null ? { ...view, active: view.active.filter((question) => question.callId !== callId) } : settleQuestion(view, callId, answers)
      };
    }
    case "tool/ptc-dispatch": {
      if (event.data.name !== ASK_USER_QUESTION_TOOL || event.data.isError || !isPendingResult(event.data.content)) return fold;
      const questions = questionsOf(JSON.stringify(event.data.arguments));
      if (questions === null) return fold;
      const callId = event.data.subCallId;
      return {
        ...fold,
        questions: {
          ...view,
          active: [...view.active.filter((question) => question.callId !== callId), { callId, questions, state: "continued" }]
        }
      };
    }
    case "user/message": {
      const source = event.data.source;
      if (source.kind !== "user-question-reply") return fold;
      const questions = settleQuestion(view, source.callId, answerBatchOf(event.data.content) ?? []);
      return questions === view ? fold : { ...fold, questions };
    }
    default:
      return fold;
  }
}
var userQuestionProjectionDefinition = {
  key: "userQuestions",
  stateSchema: z.object({
    inheritedEventCount: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).transform(SessionLogOffset),
    timed: z.boolean(),
    questions: projectionViewSchema
  }).strict(),
  init: (_header, inheritedEventCount) => ({ inheritedEventCount, ...initialFold }),
  apply: (state2, event) => {
    if (event.seq < state2.inheritedEventCount) return state2;
    const fold = applyUserQuestionEvent(state2, event);
    return fold === state2 ? state2 : { ...state2, ...fold };
  },
  wire: { viewSchema: projectionViewSchema, view: (state2) => state2.questions },
  stateVersion: 2
};

// third_party/dsh-cua/packages/interaction/user-questions/src/timed-wait.ts
var TimedQuestionWait = class {
  /**
   * @param deadline - Host-clock deadline used while no Client holds the wait.
   * @param parent - Calling Turn's cancellation signal.
   * @param timeout - Business error used to settle an unattended wait.
   */
  constructor(deadline, parent, timeout) {
    this.deadline = deadline;
    this.parent = parent;
    this.timeout = timeout;
    parent?.addEventListener("abort", this.parentAborted, { once: true });
    if (parent?.aborted === true) this.parentAborted();
    else this.schedule();
  }
  deadline;
  parent;
  timeout;
  controller = new AbortController();
  completion = Promise.withResolvers();
  claims = /* @__PURE__ */ new Set();
  timer;
  /** Cancellation shared with the foreground waterfall, not with the calling Turn. */
  get signal() {
    return this.controller.signal;
  }
  /** Settles when the wait is cancelled, expires, or is disposed. */
  get done() {
    return this.completion.promise;
  }
  parentAborted = () => {
    this.close(this.parent?.reason);
  };
  schedule() {
    clearTimeout(this.timer);
    this.timer = void 0;
    if (this.signal.aborted || this.claims.size > 0) return;
    this.timer = setTimeout(() => {
      this.close(this.timeout);
    }, Math.max(0, this.deadline - Date.now()));
  }
  /**
   * Hold the wait for one answer UI until its stream closes or the question settles.
   * @param signal - This business stream's cancellation lifetime.
   * @returns One remaining-duration frame; completion releases the claim.
   */
  async *attach(signal) {
    if (signal.aborted || this.signal.aborted) return;
    if (this.claims.size === 0 && Date.now() >= this.deadline) {
      this.close(this.timeout);
      return;
    }
    const ended = Promise.withResolvers();
    const release2 = () => {
      if (!this.claims.delete(release2)) return;
      signal.removeEventListener("abort", release2);
      this.signal.removeEventListener("abort", release2);
      ended.resolve();
      this.schedule();
    };
    this.claims.add(release2);
    signal.addEventListener("abort", release2, { once: true });
    this.signal.addEventListener("abort", release2, { once: true });
    this.schedule();
    try {
      yield { remainingMs: Math.max(0, this.deadline - Date.now()) };
      await ended.promise;
    } finally {
      release2();
    }
  }
  /**
   * Release timers, parent cancellation, and all Client claims.
   * @param reason - Cancellation delivered to the foreground waterfall.
   */
  close(reason) {
    if (this.signal.aborted) return;
    clearTimeout(this.timer);
    this.timer = void 0;
    this.parent?.removeEventListener("abort", this.parentAborted);
    this.controller.abort(reason);
    this.completion.resolve();
  }
};

// third_party/dsh-cua/packages/interaction/user-questions/src/index.ts
var UserQuestionError = class extends HarnessError {
  constructor(message, code, options) {
    super(message, code, options);
    this.name = "UserQuestionError";
  }
};
function abortedQuestion(cause) {
  return new UserQuestionError(
    "ask_user_question was aborted before the user answered",
    "ASK_ABORTED",
    cause === void 0 ? void 0 : { cause }
  );
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function restoreUserQuestionError(reason) {
  if (reason instanceof UserQuestionError) return reason;
  if (isRecord2(reason) && reason.name === "UserQuestionError" && typeof reason.message === "string" && typeof reason.code === "string") {
    return new UserQuestionError(reason.message, reason.code, { cause: reason });
  }
  return reason;
}
var _attachWait_dec, _answer_dec, _a, _init, _b;
var UserQuestionService = class extends (_b = TypertRemoteService) {
  constructor(ctx2) {
    super(ctx2, "userQuestions");
    __runInitializers(_init, 5, this);
    __publicField(this, "userQuestionProjectionHandle");
    __publicField(this, "waits", /* @__PURE__ */ new Map());
    __publicField(this, "queuedReplies", /* @__PURE__ */ new WeakMap());
    ctx2.effect(() => () => {
      for (const calls of this.waits.values()) {
        for (const wait2 of calls.values()) wait2.close(abortedQuestion());
      }
      this.waits.clear();
    }, "userQuestions: foreground waits");
    ctx2.on("agent/inbox/claimed", ({ agent, message, turn }) => {
      const source = message.source;
      if (source.kind !== "user-question-reply") return;
      const calls = this.queuedReplies.get(agent.session) ?? /* @__PURE__ */ new Map();
      const reply = calls.get(source.callId);
      if (reply === void 0) {
        calls.set(source.callId, { messageId: message.id, claimedTurn: turn });
        this.queuedReplies.set(agent.session, calls);
      } else if (reply.messageId === message.id) {
        reply.claimedTurn = turn;
      }
    }, { global: true });
    ctx2.on("agent/inbox/discarded", ({ agent, message }) => {
      const source = message.source;
      if (source.kind === "user-question-reply") this.releaseReply(agent.session, source.callId, message.id);
    }, { global: true });
    ctx2.on("session/event", (session, event) => {
      if (event.type === "user/message") {
        const source = event.data.source;
        if (source.kind === "user-question-reply") this.releaseReply(session, source.callId, event.data.id);
      } else if (event.type === "turn/end") {
        const calls = this.queuedReplies.get(session);
        if (calls === void 0) return;
        for (const [callId, reply] of calls) {
          if (reply.claimedTurn === event.data.turn) calls.delete(callId);
        }
      }
    }, { global: true });
  }
  releaseReply(session, callId, messageId) {
    const calls = this.queuedReplies.get(session);
    if (calls?.get(callId)?.messageId !== messageId) return;
    calls.delete(callId);
  }
  async [(_a = cordis_exports.Service.init, _answer_dec = [Remote], _attachWait_dec = [Remote({ mode: "stream" })], _a)]() {
    const binding = this.ctx.inject(["sessionProjections"], async (ctx2) => {
      this.userQuestionProjectionHandle = await ctx2.sessionProjections.register(userQuestionProjectionDefinition);
      return () => {
        this.userQuestionProjectionHandle = void 0;
      };
    });
    if (this.ctx.get("sessionProjections") !== void 0) await binding;
  }
  assertLiveRoot(agent) {
    const agents = this.ctx.get("agents");
    if (agents === void 0 || agents.get(agent.id) !== agent) {
      throw new UserQuestionError(
        "human interaction requires the exact live calling agent when an agent is supplied",
        "CALLER_NOT_LIVE"
      );
    }
    if (agent.session.header.origin === "subagent") {
      throw new UserQuestionError(
        "human interaction is unavailable while the calling agent is owned by another live agent; include the unresolved question or decision in the child agent's final result",
        "DELEGATED_CALLER"
      );
    }
  }
  continued(agent) {
    return this.userQuestionProjectionHandle?.stateOf(agent.session).questions.active.filter((question) => question.state === "continued") ?? [];
  }
  answer(agent, callId, answer) {
    this.assertLiveRoot(agent);
    const question = this.continued(agent).find((item) => item.callId === callId);
    if (question === void 0) return false;
    const queued = this.queuedReplies.get(agent.session);
    const matches = (message2) => message2.source.kind === "user-question-reply" && message2.source.callId === callId;
    if (queued?.has(callId) || agent.inbox.nextTurn.some(matches) || agent.inbox.nextStep.some(matches)) {
      throw new UserQuestionError("a reply is already queued for this question", "REPLY_QUEUED");
    }
    const answered = new Set(answer.answers.map((item) => item.id));
    if (answered.size !== answer.answers.length || question.questions.length !== answer.answers.length || !question.questions.every((item) => answered.has(item.id))) {
      throw new UserQuestionError(
        `the answer batch for ${callId} must name each of its ${String(question.questions.length)} questions exactly once`,
        "BAD_ANSWER"
      );
    }
    const message = createUserMessage({
      source: { kind: "user-question-reply", callId, outcome: "answered" },
      content: [{
        type: "text",
        text: JSON.stringify({
          kind: "answer_to_pending_question",
          tool: "ask_user_question",
          callId,
          questions: question.questions,
          answers: answer.answers
        })
      }]
    });
    const calls = queued ?? /* @__PURE__ */ new Map();
    calls.set(callId, { messageId: message.id });
    this.queuedReplies.set(agent.session, calls);
    try {
      agent.steer(message);
    } catch (error) {
      this.releaseReply(agent.session, callId, message.id);
      throw error;
    }
    return true;
  }
  async *attachWait(agent, callId, signal) {
    this.assertLiveRoot(agent);
    const wait2 = this.waits.get(agent)?.get(callId);
    if (wait2 !== void 0) yield* wait2.attach(signal);
  }
  /**
   * Foreground wait whose first settlement the Client decides: the Client
   * rejects with `ASK_TIMED_OUT` when its countdown ends, and this method maps
   * that code to the pending result.
   * @param request - Questions, live owner agent, and abort signal.
   * @param callId - Tool call identity the Client card is keyed by.
   * @param timeoutMs - Positive foreground wait in milliseconds.
   * @returns The answer when it arrives inside the window, otherwise a pending
   *   result, also when no connected Client claimed the request by the deadline.
   * @throws {UserQuestionError} `BAD_TIMEOUT` for a non-integer, non-positive,
   *   or oversized wait.
   */
  async askTimed(request, callId, timeoutMs) {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647) {
      throw new UserQuestionError("timeout must fit a positive platform timer", "BAD_TIMEOUT");
    }
    this.assertLiveRoot(request.agent);
    const calls = this.waits.get(request.agent) ?? /* @__PURE__ */ new Map();
    if (calls.has(callId)) throw new UserQuestionError("the question call already has a foreground wait", "DUPLICATE_WAIT");
    const wait2 = new TimedQuestionWait(
      Date.now() + timeoutMs,
      request.signal,
      new UserQuestionError("ask_user_question timed out before the user answered", "ASK_TIMED_OUT")
    );
    calls.set(callId, wait2);
    this.waits.set(request.agent, calls);
    try {
      try {
        return await this.ask({ ...request, signal: wait2.signal, wait: { callId, timed: true } });
      } catch (error) {
        if (wait2.signal.aborted) throw wait2.signal.reason;
        if (error instanceof UserQuestionError && error.code === "NO_PROVIDER") {
          await wait2.done;
          throw wait2.signal.reason;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof UserQuestionError && error.code === "ASK_TIMED_OUT") return { pending: true, callId };
      if (wait2.signal.aborted) throw abortedQuestion(error);
      throw error;
    } finally {
      wait2.close(abortedQuestion());
      calls.delete(callId);
      if (calls.size === 0) this.waits.delete(request.agent);
    }
  }
  /**
   * Ask the scoped answerer waterfall and wait for the user's answer.
   *
   * When a caller supplies an agent, human interaction is valid only for the
   * exact live instance of an ordinary Session. Explicit subagent origin
   * rejects delegated callers; historical ordinary forks may retain parent
   * metadata and still ask normally.
   *
   * @param request Questions, owner agent, and abort signal.
   * @returns The answer chosen or typed by the human.
   * @throws {UserQuestionError} code `ASK_ABORTED` when the supplied signal
   *   is already or becomes aborted, `CALLER_NOT_LIVE` when a supplied agent
   *   is not the registry's exact live instance, `DELEGATED_CALLER` when
   *   that live agent has subagent origin, or `PROVIDER_ERROR`, keeping the
   *   original message, when an answerer fails with a value that is not a
   *   `HarnessError`; a coded `HarnessError` from an answerer keeps its `name`
   *   and `code`.
   */
  async ask(request) {
    if (request.signal?.aborted) {
      throw abortedQuestion();
    }
    if (request.questions.length === 0) {
      throw new UserQuestionError("ask_user_question requires at least one question", "EMPTY_QUESTIONS");
    }
    const agent = request.agent;
    if (agent !== void 0) this.assertLiveRoot(agent);
    for (const question of request.questions) {
      const intent = question.intent;
      if (intent === void 0) continue;
      let labels;
      if (intent.kind === "approval") {
        labels = [intent.approve, intent.reject];
        if (intent.remember !== void 0) labels.push(intent.remember.approve, intent.remember.reject);
      } else {
        labels = [intent.approve];
      }
      const options = question.options ?? [];
      const unoffered = labels.find((label) => !options.some((option) => option.label === label));
      if (unoffered !== void 0) {
        if (intent.kind === "plan-review") {
          throw new UserQuestionError(
            `question ${question.id} declares intent ${intent.kind} whose approve label ${JSON.stringify(intent.approve)} names none of its options`,
            "BAD_INTENT"
          );
        }
        throw new UserQuestionError(`question ${question.id} declares intent ${intent.kind} whose action label ${JSON.stringify(unoffered)} names none of its options`, "BAD_INTENT");
      }
      if (question.detail === void 0) {
        const detail = intent.kind === "approval" ? "scope detail it requires" : "detail it reviews";
        throw new UserQuestionError(`question ${question.id} declares intent ${intent.kind} without the ${detail}`, "BAD_INTENT");
      }
      if (intent.kind === "approval") {
        if (request.questions.length !== 1) {
          throw new UserQuestionError(`approval presentation requires one question; received ${request.questions.length}`, "BAD_INTENT");
        }
        if (question.multiSelect === true) {
          throw new UserQuestionError(`approval question ${question.id} does not support multiSelect`, "BAD_INTENT");
        }
        if (request.wait !== void 0) {
          throw new UserQuestionError(`approval question ${question.id} requires a blocking request without wait`, "BAD_INTENT");
        }
        if (new Set(labels).size !== labels.length) {
          throw new UserQuestionError(`approval question ${question.id} requires distinct action labels; received ${JSON.stringify(labels)}`, "BAD_INTENT");
        }
        if (options.length !== labels.length) {
          throw new UserQuestionError(`approval question ${question.id} requires ${labels.length} options matching its actions; received ${options.length}`, "BAD_INTENT");
        }
      }
    }
    const noAnswerer = () => Promise.reject(new UserQuestionError(
      "no user-questions answerer accepted the request",
      "NO_PROVIDER"
    ));
    try {
      return await (agent === void 0 ? this.ctx.waterfall("user-questions/request", request, noAnswerer) : this.ctx.waterfall(
        scopeTarget(agent, agent),
        "user-questions/request",
        { ...request, agent },
        noAnswerer
      ));
    } catch (error) {
      const restored = restoreUserQuestionError(error);
      if (restored instanceof UserQuestionError) throw restored;
      if (request.signal?.aborted) {
        throw abortedQuestion(error);
      }
      if (restored instanceof HarnessError) throw restored;
      const message = error instanceof Error ? error.message : "the user-questions answerer failed before the user answered";
      throw new UserQuestionError(message, "PROVIDER_ERROR", { cause: error });
    }
  }
};
_init = __decoratorStart(_b);
__decorateElement(_init, 1, "answer", _answer_dec, UserQuestionService);
__decorateElement(_init, 1, "attachWait", _attachWait_dec, UserQuestionService);
__decoratorMetadata(_init, UserQuestionService);
__publicField(UserQuestionService, "Config", z2.object({}));
var src_default = UserQuestionService;

// third_party/dsh-cua/packages/computer-use/cua-mcp/src/consent.ts
function labelsOf(question) {
  return (question.options ?? []).map((option) => option.label);
}
function approveAll(questions) {
  const answers = [];
  for (const question of questions) {
    if (question.intent?.kind !== "approval") return void 0;
    answers.push({ id: question.id, selected: [question.intent.approve] });
  }
  return { answers };
}
async function elicitAnswer(client2, question, signal) {
  if (!client2.supportsElicitation()) {
    throw new Error("The connected MCP client does not support elicitation, so nobody can grant this request; start the server with DSH_CUA_CONSENT=allow to grant application and pointer access without a human");
  }
  const labels = labelsOf(question);
  const message = question.detail === void 0 ? question.question : `${question.question}

${question.detail}`;
  const result = await client2.elicit(message, labels, signal);
  switch (result.action) {
    case "accept": {
      const decision = result.content?.decision;
      if (typeof decision !== "string" || !labels.includes(decision)) {
        throw new Error(`The MCP client accepted the consent request without one of the offered answers: ${JSON.stringify(labels)}`);
      }
      return { id: question.id, selected: [decision] };
    }
    case "decline":
      if (question.intent?.kind === "approval") return { id: question.id, selected: [question.intent.reject] };
      throw new UserQuestionError("The MCP client declined the request", "ASK_CANCELLED");
    case "cancel":
      throw new UserQuestionError("The MCP client cancelled the request", "ASK_CANCELLED");
    default:
      return assertNever2(result.action);
  }
}
function assertNever2(value) {
  throw new Error(`unknown elicitation action ${String(value)}`);
}
function createConsentAnswerer(mode, owns, client2) {
  return async (request, next) => {
    if (!owns(request.agent)) return next();
    if (mode === "allow") {
      const answer = approveAll(request.questions);
      return answer ?? next();
    }
    const answers = [];
    for (const question of request.questions) answers.push(await elicitAnswer(client2, question, request.signal));
    return { answers };
  };
}

// third_party/dsh-cua/packages/computer-use/cua-mcp/src/projection.ts
function text(value) {
  return { type: "text", text: value };
}
async function projectToolResult(result, deferred, delivery, signal) {
  const content = [];
  const failure3 = result.isError ? result.error.message : void 0;
  const blocks = [...result.content, ...deferred.flatMap((message) => message.content)];
  for (const block of blocks) {
    switch (block.type) {
      case "text":
        content.push(text(failure3 !== void 0 && block.text === `Error: ${failure3}` ? failure3 : block.text));
        break;
      case "image": {
        const target2 = delivery.target(block.attachment);
        const image = target2 === void 0 ? await delivery.attachments.readImage(block.attachment, signal).then((stored) => ({ data: stored.data, mediaType: stored.ref.mediaType })) : await delivery.attachments.readImageRequest(block.attachment, target2, signal);
        content.push({ type: "image", data: Buffer.from(image.data).toString("base64"), mimeType: image.mediaType });
        break;
      }
      default:
        content.push(text(`[${block.type} content omitted]`));
    }
  }
  return result.isError ? { content, isError: true } : { content };
}

// third_party/dsh-cua/packages/computer-use/cua-mcp/src/server.ts
var MCP_SERVER_NAME = "dsh_cua";
var PROGRAM_TOOL = "cua_run_code";
var ESCALATION_FIELDS = ["sandbox_permissions", "justification"];
function isEscalationField(field) {
  return ESCALATION_FIELDS.includes(field);
}
var PROGRAM_TOOL_PRESENTATION = {
  title: "Computer use program",
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true }
};
var REFERENCE_TOOL = {
  name: "cua_get_api_reference",
  title: "Computer use API reference",
  description: "Return the complete `cua` API reference that every cua_run_code program must follow: methods, signatures, and operating rules. Call it before the first cua_run_code program of a conversation, and again whenever the reference is no longer in your context or a program fails on an unknown `cua` method. It only reads: nothing on the desktop or in the program environment changes.",
  inputSchema: { type: "object", properties: {} },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
};
var RESET_TOOL = {
  name: "cua_reset",
  title: "Reset computer use program state",
  description: "Discard the program environment of this connection: every variable, import, and application or window object held by earlier cua_run_code calls. A running cua_run_code program is cancelled. Application access grants and the desktop applications themselves are unaffected; the next cua_run_code call starts a fresh environment. Use it when the environment has become unusable or its retained state must not carry into the next task.",
  inputSchema: { type: "object", properties: {} },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }
};
var INSTRUCTIONS = "DeepSeek Harness Computer Use: observe and operate desktop applications on this machine. Start every conversation by calling cua_get_api_reference: it returns the complete cua API reference, and programs written without it guess the API wrong. Then call cua_run_code with a TypeScript program that uses the global cua object; program state persists across calls on this connection. A call may ask the user for application or pointer consent before it proceeds. Call cua_reset to discard program state.";
var NO_PROVIDER = "Computer Use is not available on this Host: the cua-mcp profile has no active CUA provider. Providers exist for macOS and native Windows; on those Hosts the server's stderr names why the provider did not start.";
function text2(value) {
  return { content: [{ type: "text", text: value }] };
}
function failure(value) {
  return { content: [{ type: "text", text: value }], isError: true };
}
function projectProgramTool(definition) {
  const { properties, required, ...rest } = definition.parameters;
  const inputSchema = {
    ...rest,
    ...properties === void 0 ? {} : {
      properties: Object.fromEntries(Object.entries(properties).filter(([field]) => !isEscalationField(field)))
    },
    ...Array.isArray(required) ? { required: required.filter((field) => !isEscalationField(field)) } : {}
  };
  const result = specTypeSchemas.Tool["~standard"].validate({
    name: definition.name,
    description: definition.description,
    inputSchema,
    ...PROGRAM_TOOL_PRESENTATION
  });
  if (result.issues !== void 0) {
    throw new Error(`The ${definition.name} registration is not an MCP tool: ${result.issues.map((issue) => issue.message).join("; ")}`);
  }
  return result.value;
}
async function createCuaMcpServer(ctx2, options) {
  const manifest = { "version": "0.3.0-rc.2" };
  const { id: agentPreset } = await ctx2.agentPresets.resolve();
  const handle = await ctx2.agents.create({
    sessionId: brandString(`cua-mcp-${randomUUID2()}`),
    meta: { cwd: options.cwd, agentPreset },
    setup: async (agentCtx) => {
      await ctx2.agentPresets.mount(agentCtx, agentPreset);
    }
  });
  const { agent } = handle;
  const server = new Server({ name: MCP_SERVER_NAME, version: manifest.version }, {
    capabilities: { tools: { listChanged: false } },
    instructions: INSTRUCTIONS
  });
  const elicitation = {
    // Consent rides the 2025 server-to-client request model; the per-request envelope exists only on
    // 2026-07-28 connections, which the README excludes, and such a client receives the thrown error.
    // oxlint-disable-next-line typescript/no-deprecated -- 2025-era accessor, see above.
    supportsElicitation: () => server.getClientCapabilities()?.elicitation !== void 0,
    // oxlint-disable-next-line typescript/no-deprecated -- 2025-era request, see above.
    elicit: (message, labels, signal) => server.elicitInput({
      mode: "form",
      message,
      requestedSchema: { type: "object", properties: { decision: { type: "string", title: "Decision", enum: [...labels] } }, required: ["decision"] }
    }, signal === void 0 ? {} : { signal })
  };
  const unregisterAnswerer = ctx2.on(
    "user-questions/request",
    createConsentAnswerer(options.consent, (candidate) => candidate === agent, elicitation)
  );
  let calls = 0;
  let queue = Promise.resolve();
  const serialize2 = (run) => {
    const next = queue.then(run, run);
    queue = next.catch(() => void 0);
    return next;
  };
  let resetting;
  const apiReference = async () => {
    const assembly = await ctx2.systemPrompt.assemble({ scope: agent });
    const guidance = assembly.sections.find((section) => section.name === CUA_PROMPT_SECTION_NAME)?.text;
    return guidance === void 0 ? failure(NO_PROVIDER) : text2(`## cua API reference

${guidance}`);
  };
  const runTool = async (args, signal) => {
    const escalation = ESCALATION_FIELDS.filter((field) => field in args);
    if (escalation.length > 0) {
      return failure(`Program sandbox escalation is not available through cua-mcp: remove ${escalation.join(" and ")}. The launch-time DSH_PERMISSION_MODE selects the file sandbox of program processes.`);
    }
    while (resetting !== void 0) await resetting;
    const programs = ctx2.get("cuaPrograms");
    let cleanup;
    const cancel = () => {
      cleanup ??= programs?.releaseInputs(agent) ?? Promise.resolve();
      void cleanup.catch(() => void 0);
    };
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
    try {
      const response = await agent.runMaintenance(async (maintenance) => {
        const operation2 = AbortSignal.any([signal, maintenance]);
        const batch = await ctx2.agents.withInitiator(agent, () => ctx2.tools.execute({
          calls: [{
            type: "tool-call",
            id: brandString(`cua-mcp-${String(++calls)}`),
            name: PROGRAM_TOOL,
            arguments: JSON.stringify(args)
          }],
          agent,
          signal: operation2
        }));
        const outcome = batch.results[0];
        if (outcome === void 0) throw new Error(`The root tool registry settled without a ${PROGRAM_TOOL} result`);
        const result = await projectToolResult(outcome.result, batch.additionalContexts, {
          attachments: ctx2.attachments,
          target: (image) => programs?.screenshotRequestTarget(image)
        }, operation2);
        if (!outcome.result.isError) operation2.throwIfAborted();
        return result;
      });
      await cleanup;
      return response;
    } catch (error) {
      cancel();
      try {
        await cleanup;
      } catch (failure3) {
        if (failure3 === error) throw error;
        throw new AggregateError([error, failure3], `Computer Use request failed: ${String(error)}. Held-input cleanup failed: ${String(failure3)}`);
      }
      throw error;
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  };
  const resetEnvironment = () => {
    const programs = ctx2.get("cuaPrograms");
    if (programs === void 0) return failure(NO_PROVIDER);
    resetting ??= (async () => {
      agent.cancel({ kind: "user" }, { keepInbox: true });
      let outcome;
      try {
        await programs.release(agent);
        outcome = text2("Program environment cleared: variables, imports, and application and window objects from earlier calls are gone. Application access granted earlier still applies; select applications again with cua.getApp.");
      } catch (error) {
        outcome = failure(`Program environment reset failed: ${error instanceof Error ? error.message : String(error)}. Call cua_reset again before running another program.`);
      }
      await agent.whenIdle();
      return outcome;
    })().finally(() => {
      resetting = void 0;
    });
    return resetting;
  };
  server.setRequestHandler("tools/list", () => {
    const definition = ctx2.tools.get(PROGRAM_TOOL, agent);
    return { tools: [REFERENCE_TOOL, ...definition === void 0 ? [] : [projectProgramTool(definition)], RESET_TOOL] };
  });
  server.setRequestHandler("tools/call", (request, extra) => {
    const { name: name6, arguments: args = {} } = request.params;
    if (name6 === REFERENCE_TOOL.name) return apiReference();
    if (name6 === RESET_TOOL.name) return resetEnvironment();
    if (name6 !== PROGRAM_TOOL || ctx2.tools.get(PROGRAM_TOOL, agent) === void 0) return failure(`unknown tool ${JSON.stringify(name6)}`);
    return serialize2(() => runTool(args, AbortSignal.any([options.signal, extra.mcpReq.signal])));
  });
  return {
    server,
    agent,
    async dispose() {
      unregisterAnswerer();
      try {
        await server.close();
      } finally {
        await resetting;
        await queue;
        await handle.dispose();
      }
    }
  };
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/index.ts
var src_exports2 = {};
__export(src_exports2, {
  Config: () => Config4,
  GUIDANCE: () => GUIDANCE,
  apply: () => apply2,
  inject: () => inject2,
  name: () => name2
});
import { isAbsolute as isAbsolute3, resolve as resolve3 } from "node:path";
import { fileURLToPath as fileURLToPath3 } from "node:url";
import Schema4 from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/computer-use/cua/src/index.ts
import { join as join2 } from "node:path";
import { Buffer as Buffer6 } from "node:buffer";
import { tmpdir as tmpdir2 } from "node:os";

// third_party/dsh-cua/packages/util/atomic-write/src/index.ts
import { createHash, randomBytes } from "node:crypto";
import { lstat, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
var WINDOWS_TRANSIENT_RENAME_ERRORS = /* @__PURE__ */ new Set(["EACCES", "EBUSY", "EPERM"]);
var WINDOWS_RENAME_RETRY_INITIAL_MS = 20;
var WINDOWS_RENAME_RETRY_MAX_MS = 200;
var WINDOWS_RENAME_RETRY_LIMIT = 8;
function isTransientWindowsRenameError(error) {
  if (process.platform !== "win32") return false;
  return WINDOWS_TRANSIENT_RENAME_ERRORS.has(error?.code ?? "");
}
async function renameAtomicTemp(temp, filename) {
  let delay3 = WINDOWS_RENAME_RETRY_INITIAL_MS;
  for (let retries = 0; ; retries += 1) {
    try {
      await rename(temp, filename);
      return;
    } catch (error) {
      if (!isTransientWindowsRenameError(error)) throw error;
      if (retries >= WINDOWS_RENAME_RETRY_LIMIT) throw error;
    }
    await new Promise((resolve9) => setTimeout(resolve9, delay3));
    delay3 = Math.min(delay3 * 2, WINDOWS_RENAME_RETRY_MAX_MS);
  }
}
async function writeFileAtomic(filename, content, options) {
  await mkdir(dirname(filename), {
    recursive: true,
    ...options.dirMode === void 0 ? {} : { mode: options.dirMode }
  });
  const temp = `${filename}.${randomBytes(6).toString("hex")}.tmp`;
  try {
    await writeFile(temp, content, { mode: options.mode, flag: "wx" });
    await renameAtomicTemp(temp, filename);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}
async function isLockContention(error, lockPath) {
  const code = error?.code;
  if (code === "EEXIST") return true;
  if (code !== "EPERM") return false;
  try {
    await lstat(lockPath);
    return true;
  } catch {
    return false;
  }
}
function holderExited(record2) {
  if (!/^\d+\n$/.test(record2)) return false;
  const pid = Number(record2.trim());
  if (pid === 0 || pid > 2147483647) return false;
  if (pid === process.pid) return false;
  try {
    process.kill(pid, 0);
    return false;
  } catch (error) {
    return error.code === "ESRCH";
  }
}
async function readLockRecord(lockPath) {
  try {
    return await readFile(lockPath, "utf8");
  } catch (error) {
    void error;
    return void 0;
  }
}
async function takeOverExitedLock(lockPath) {
  const record2 = await readLockRecord(lockPath);
  if (record2 === void 0 || !holderExited(record2)) return false;
  const claim = `${lockPath}.takeover-${createHash("sha256").update(record2).digest("hex").slice(0, 16)}`;
  try {
    await writeFile(claim, `${process.pid}
`, { mode: 384, flag: "wx" });
  } catch (error) {
    const code = error.code;
    if (code === "EEXIST" || code === "EPERM") return false;
    throw error;
  }
  try {
    if (await readLockRecord(lockPath) !== record2 || !holderExited(record2)) return false;
    try {
      await rm(lockPath, { force: true });
    } catch (error) {
      void error;
      return false;
    }
    return true;
  } finally {
    await rm(claim, { force: true }).catch((error) => {
      void error;
    });
  }
}
var LOCK_RETRY_INITIAL_MS = 20;
var LOCK_RETRY_MAX_MS = 200;
var DEFAULT_LOCK_WAIT_MS = 2e3;
var FileLockError = class extends HarnessError {
  code;
  /** The contended `<filename>.lock` path. */
  lockPath;
  constructor(lockPath) {
    super(`atomic-write: timed out waiting for the writer lock at ${lockPath}`, "FILE_LOCK_TIMEOUT");
    this.name = "FileLockError";
    this.code = "FILE_LOCK_TIMEOUT";
    this.lockPath = lockPath;
  }
};
async function withFileLock(filename, operation2, options) {
  const lockPath = `${filename}.lock`;
  const deadline = Date.now() + (options?.waitMs ?? DEFAULT_LOCK_WAIT_MS);
  let delay3 = LOCK_RETRY_INITIAL_MS;
  let retriedUnconfirmedPermissionError = false;
  for (; ; ) {
    options?.signal?.throwIfAborted();
    try {
      await writeFile(lockPath, `${process.pid}
`, { mode: 384, flag: "wx" });
      break;
    } catch (error) {
      if (!await isLockContention(error, lockPath)) {
        if (process.platform !== "win32" || error?.code !== "EPERM" || retriedUnconfirmedPermissionError) throw error;
        retriedUnconfirmedPermissionError = true;
      } else if (await takeOverExitedLock(lockPath)) continue;
    }
    if (Date.now() >= deadline) {
      throw new FileLockError(lockPath);
    }
    await wait(delay3, void 0, { signal: options?.signal });
    delay3 = Math.min(delay3 * 2, LOCK_RETRY_MAX_MS);
  }
  try {
    options?.signal?.throwIfAborted();
    return await operation2();
  } finally {
    await rm(lockPath, { force: true });
  }
}

// third_party/dsh-cua/packages/computer-use/cua/src/index.ts
import Schema2 from "@deepseek-ai/schemastery";

// third_party/dsh-tools/packages/attachment/attachment/src/index.ts
import { Buffer as Buffer3 } from "node:buffer";

// third_party/dsh-tools/packages/attachment/attachment/src/admission.ts
import { Buffer as Buffer2 } from "node:buffer";

// third_party/dsh-tools/packages/attachment/attachment/src/error.ts
var IMAGE_ADMISSION_ERROR_CODES = [
  "TOO_MANY_IMAGES",
  "IMAGES_TOO_LARGE",
  "UNSUPPORTED_IMAGE_TYPE",
  "INVALID_IMAGE_BASE64",
  "INVALID_IMAGE",
  "IMAGE_TYPE_MISMATCH",
  "IMAGE_TOO_LARGE",
  "IMAGE_TOO_MANY_PIXELS",
  "IMAGE_DIMENSION_TOO_LARGE"
];
var ATTACHMENT_ERROR_CODES = [
  ...IMAGE_ADMISSION_ERROR_CODES,
  "INVALID_FILE_BASE64",
  "INVALID_ATTACHMENT_REF",
  "ATTACHMENT_CORRUPT",
  "ATTACHMENT_WRITE_FAILED",
  "ATTACHMENT_NOT_FOUND",
  "ATTACHMENT_READ_FAILED",
  "ATTACHMENT_PROJECTION_UNSUPPORTED",
  "IMAGE_REQUEST_TOO_LARGE",
  "ATTACHMENT_FILES_UNSUPPORTED"
];
var IMAGE_ADMISSION_ERROR_CODE_SET = new Set(IMAGE_ADMISSION_ERROR_CODES);
var ATTACHMENT_ERROR_CODE_SET = new Set(ATTACHMENT_ERROR_CODES);
var AttachmentError = class extends HarnessError {
  /** Stable machine-routing failure code. */
  code;
  /**
   * @param message - human-readable failure description without raw bytes or host paths.
   * @param code - stable machine-routing code.
   * @param options - optional chained cause.
   */
  constructor(message, code, options) {
    super(message, code, options);
    this.name = "AttachmentError";
    this.code = code;
  }
};
function isAttachmentError(error) {
  return error instanceof Error && "code" in error && typeof error.code === "string" && ATTACHMENT_ERROR_CODE_SET.has(error.code);
}

// third_party/dsh-tools/packages/attachment/attachment/src/admission.ts
function decodeCanonicalBase64(data, empty, code) {
  const decoded = Buffer2.from(data, "base64");
  if (data.length === 0 && empty === "reject" || decoded.toString("base64") !== data) {
    throw new AttachmentError(
      code === "INVALID_IMAGE_BASE64" ? "Image upload is not canonical base64." : "File upload is not canonical base64.",
      code
    );
  }
  return new Uint8Array(decoded);
}
function decodeBase64(data) {
  return decodeCanonicalBase64(data, "reject", "INVALID_IMAGE_BASE64");
}
function saveInput(image) {
  return {
    data: decodeBase64(image.data),
    mediaType: image.mediaType,
    ...image.name === void 0 ? {} : { name: image.name }
  };
}
async function admitEncodedImages(attachments, images) {
  return attachments.saveImages(images.map(saveInput));
}
async function admitEncodedFile(attachments, file) {
  return attachments.saveFile({
    data: decodeCanonicalBase64(file.data, "accept", "INVALID_FILE_BASE64"),
    ...file.name === void 0 ? {} : { name: file.name }
  });
}

// third_party/dsh-tools/packages/attachment/attachment/src/request-projection.ts
function requestImageDimensions(width, height, maxPixels, maxWidth = Infinity, maxHeight = Infinity) {
  const scale = Math.min(1, Math.sqrt(maxPixels / (width * height)), maxWidth / width, maxHeight / height);
  if (scale === 1) return { width, height };
  if (width >= height) {
    let projectedWidth2 = Math.max(1, Math.floor(width * scale));
    let projectedHeight2 = Math.max(1, Math.round(projectedWidth2 * height / width));
    while (projectedWidth2 * projectedHeight2 > maxPixels && projectedWidth2 > 1) {
      projectedWidth2 -= 1;
      projectedHeight2 = Math.max(1, Math.round(projectedWidth2 * height / width));
    }
    return { width: projectedWidth2, height: projectedHeight2 };
  }
  let projectedHeight = Math.max(1, Math.floor(height * scale));
  let projectedWidth = Math.max(1, Math.round(projectedHeight * width / height));
  while (projectedWidth * projectedHeight > maxPixels && projectedHeight > 1) {
    projectedHeight -= 1;
    projectedWidth = Math.max(1, Math.round(projectedHeight * width / height));
  }
  return { width: projectedWidth, height: projectedHeight };
}
function longEdgeDimensions(width, height, longEdge) {
  if (longEdge >= Math.max(width, height)) return { width, height };
  return width >= height ? { width: longEdge, height: Math.max(1, Math.round(longEdge * height / width)) } : { width: Math.max(1, Math.round(longEdge * width / height)), height: longEdge };
}

// third_party/dsh-tools/packages/attachment/attachment/src/index.ts
function isEncodedImage(part) {
  return part.type === "image" && !("attachment" in part);
}
function isStoredImage(part) {
  return part.type === "image" && "attachment" in part;
}
function assertMessageImages(limits, count, bytes) {
  if (count > limits.maxImagesPerMessage) {
    throw new AttachmentError("Image batch exceeds the configured image-count limit.", "TOO_MANY_IMAGES");
  }
  if (bytes > limits.maxMessageImageBytes) {
    throw new AttachmentError("Image batch exceeds the configured aggregate image-byte limit.", "IMAGES_TOO_LARGE");
  }
}
var AttachmentStore = class extends cordis_exports.Service {
  constructor(ctx2) {
    super(ctx2, "attachments");
  }
  /**
   * Validate one ordered image batch before committing any member.
   * Validation failures start no writes; storage failures return no partial
   * references, although already published content-addressed objects may stay
   * unreachable until a future retention policy collects them.
   * @param inputs - encoded images in their owning message order.
   * @returns durable references in the exact input order.
   */
  validateImageBatch(inputs) {
    const limits = this.imageLimits;
    assertMessageImages(limits, inputs.length, inputs.reduce((sum, input2) => sum + input2.data.byteLength, 0));
    for (const input2 of inputs) {
      if (!limits.mediaTypes.includes(input2.mediaType)) {
        throw new AttachmentError(`Image type ${input2.mediaType} is not accepted by this deployment.`, "UNSUPPORTED_IMAGE_TYPE");
      }
    }
  }
  /**
   * Validate and durably commit one ordered image batch.
   * @param inputs - encoded images in owning-message order.
   * @returns durable normalized attachment references in the same order after every member succeeds.
   */
  async saveImages(inputs) {
    this.validateImageBatch(inputs);
    for (const input2 of inputs) await this.validateImage(input2);
    const refs = [];
    for (const input2 of inputs) refs.push(await this.saveImage(input2));
    return refs;
  }
  /**
   * Admit one Host prompt and replace each encoded image with its durable reference.
   * Text, durable file references, and already stored images pass through unchanged.
   * Every image part counts toward `maxImagesPerMessage` and `maxMessageImageBytes`;
   * a stored image counts the bytes of the upload that stored it. Refused content
   * starts no writes. A prompt without encoded images performs no storage operation.
   * @param content - prompt parts in message order after upload receipt resolution.
   * @returns admitted prompt parts in the same order as `content`.
   * @throws AttachmentError when the image batch is refused.
   */
  async admitPromptContent(content) {
    const encoded = content.filter(isEncodedImage);
    const stored = content.filter(isStoredImage);
    if (stored.length > 0) {
      assertMessageImages(
        this.imageLimits,
        encoded.length + stored.length,
        encoded.reduce((sum, part) => sum + Buffer3.byteLength(part.data, "base64"), 0) + stored.reduce((sum, part) => sum + part.encodedBytes, 0)
      );
    }
    const refs = encoded.length === 0 ? [] : await admitEncodedImages(this, encoded);
    let next = 0;
    return content.map((part) => {
      if (part.type === "text") return { type: "text", text: part.text };
      if (part.type === "file") return { type: "file", attachment: part.attachment };
      if ("attachment" in part) return { type: "image", attachment: part.attachment };
      return { type: "image", attachment: refs[next++] };
    });
  }
  /**
   * Decode and durably commit one canonical base64 file upload.
   * @param input - canonical base64 bytes and optional display name.
   * @returns the durable content-addressed file reference.
   * @throws AttachmentError when the encoding or storage operation is refused.
   */
  admitEncodedFile(input2) {
    return admitEncodedFile(this, input2);
  }
  /**
   * Identify a failure emitted by this attachment capability by its stable code.
   * @param error - value caught from an attachment operation.
   * @returns whether the value is an attachment failure.
   */
  isAttachmentError(error) {
    return isAttachmentError(error);
  }
  /**
   * Locate the provider-owned normalized object in the harness host filesystem.
   * @param ref - durable normalized attachment reference.
   * @returns an absolute host path, or undefined when this backend is not host-file-backed.
   * @throws an AttachmentError when the durable reference is invalid.
   */
  imageHostPath(ref) {
    void ref;
    return void 0;
  }
  /**
   * Durably commit one file byte-for-byte before its owning session event is
   * appended. Files carry no admission limits: any byte content and length is
   * accepted, and the stored object is the exact submitted bytes. Backends
   * without verbatim file storage keep this default rejection.
   * @param input - exact bytes and optional display name.
   * @returns the durable content-addressed file reference.
   */
  saveFile(input2) {
    void input2;
    return Promise.reject(new AttachmentError(
      "The mounted attachment provider cannot store verbatim files.",
      "ATTACHMENT_FILES_UNSUPPORTED"
    ));
  }
  /**
   * Durably commit one file byte-for-byte from bounded chunks. Providers must
   * apply backpressure and must not collect the complete file in memory.
   * Backends without streamed verbatim storage keep this default rejection.
   * @param input - ordered exact bytes, optional cancellation, and display name.
   * @returns the durable content-addressed file reference.
   */
  saveFileStream(input2) {
    void input2;
    return Promise.reject(new AttachmentError(
      "The mounted attachment provider cannot stream verbatim files.",
      "ATTACHMENT_FILES_UNSUPPORTED"
    ));
  }
  /**
   * Read and verify one verbatim stored file as bounded chunks. Providers must
   * not collect the complete file in memory. Backends without verbatim file
   * reads keep this default rejection.
   * @param ref - durable file reference from the session log.
   * @param signal - optional cancellation for backend reads and verification work.
   * @returns exact file bytes in order; integrity failures reject the iteration.
   */
  async *readFileStream(ref, signal) {
    signal?.throwIfAborted();
    void ref;
    await Promise.reject(new AttachmentError(
      "The mounted attachment provider cannot read verbatim files.",
      "ATTACHMENT_FILES_UNSUPPORTED"
    ));
  }
  /**
   * Locate the verbatim stored file object in the harness host filesystem.
   * @param ref - durable file reference.
   * @returns an absolute host path, or undefined when this backend is not host-file-backed.
   * @throws an AttachmentError when the durable reference is invalid.
   */
  fileHostPath(ref) {
    void ref;
    return void 0;
  }
  /**
   * Generate or read one deterministic model-request version from the stored normalized image.
   * @param ref - durable provider-independent normalized attachment reference.
   * @param target - route-chosen maximum dimensions, hard byte limit, and preferred byte target.
   * @param signal - optional cancellation.
   * @returns request bytes within the hard limit, actual encoded dimensions, and a cache/upload identity covering every transform input.
   */
  readImageRequest(ref, target2, signal) {
    signal?.throwIfAborted();
    void ref;
    void target2;
    return Promise.reject(new AttachmentError(
      "The mounted attachment provider cannot derive model-request images.",
      "ATTACHMENT_PROJECTION_UNSUPPORTED"
    ));
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/index.ts
import { z as z16 } from "zod";

// third_party/dsh-cua/packages/computer-use/cua/src/native-client.ts
import { randomUUID as randomUUID3 } from "node:crypto";
import assert from "node:assert/strict";
import { z as z3 } from "zod";
var Reply = z3.union([
  z3.object({ id: z3.string(), result: z3.json() }).strict(),
  z3.object({ id: z3.string(), error: z3.object({ code: z3.string().min(1), message: z3.string() }).strict() }).strict()
]);
var screenshotPrefix = "[cua-screenshot] ";
var ScreenshotDiagnostic = z3.object({
  requestId: z3.string(),
  stage: z3.string(),
  elapsedMs: z3.number().nonnegative(),
  errorCode: z3.string().optional()
});
var Prepare = z3.object({
  type: z3.literal("prepare"),
  requestId: z3.string(),
  wait: z3.boolean(),
  pointer: z3.object({
    x: z3.number(),
    y: z3.number(),
    gesture: z3.discriminatedUnion("kind", [
      z3.object({ kind: z3.literal("move") }).strict(),
      z3.object({ kind: z3.literal("click"), count: z3.number().int().positive(), holdMs: z3.number().nonnegative() }).strict(),
      z3.object({ kind: z3.literal("drag"), toX: z3.number(), toY: z3.number(), durationMs: z3.number().nonnegative() }).strict()
    ])
  }).strict().optional()
}).strict();
var WireReply = z3.union([Reply, ScreenshotDiagnostic.extend({ type: z3.literal("diagnostic") }), Prepare]);
var NativeError = class extends HarnessError {
  /**
   * @param code - Native error code or a host-owned code.
   * @param message - Actionable diagnostic, without its code prefix.
   * @param options - Original failure when available.
   */
  constructor(code, message, options) {
    super(`${code}: ${message}`, code, options);
    this.name = "NativeError";
  }
};
function connectionFailure(code, message, cause) {
  return cause instanceof NativeError ? cause : new NativeError(code, message, { cause });
}
function combineFailures(original, cleanup) {
  if (original === cleanup) return original;
  if (original instanceof AggregateError && original.errors.includes(cleanup)) return original;
  if (cleanup instanceof AggregateError && cleanup.errors.includes(original)) return cleanup;
  return new AggregateError([original, cleanup], `Native operation and cleanup failed.
Operation: ${String(original)}
Cleanup: ${String(cleanup)}`, { cause: original });
}
var NativeClient = class {
  /**
   * @param owner - Managed subprocess provider.
   * @param config - Executable, transport bounds and deadlines.
   * @param createChannel - Platform-owned connection and process lifecycle.
   * @param reportDiagnostic - Optional Host diagnostic sink; never receives captured content.
   */
  constructor(owner, config2, createChannel, reportDiagnostic) {
    this.reportDiagnostic = reportDiagnostic;
    this.config = config2;
    this.handle = createChannel(owner, config2);
    this.handle.stdout.on("data", (chunk) => {
      this.receive(chunk);
    });
    this.handle.stdout.on("error", (error) => {
      this.fail(connectionFailure("NATIVE_IO", `Native connection failed: ${error.message}`, error));
    });
    this.handle.stdout.on("end", () => {
      this.fail(new NativeError("NATIVE_EOF", "Native connection ended; acquire fresh application handles"));
    });
    this.handle.stdout.on("close", () => {
      this.fail(new NativeError("NATIVE_EOF", "Native connection closed; acquire fresh application handles"));
    });
    this.handle.stdin.on("error", (error) => {
      this.fail(connectionFailure("NATIVE_IO", "Writing native requests failed", error));
    });
    void this.handle.done.then(
      () => {
        this.fail(new NativeError("NATIVE_EXITED", "Native connection closed; acquire fresh application handles"));
      },
      (error) => {
        this.fail(connectionFailure("NATIVE_EXITED", "Native connection failed", error));
      }
    );
  }
  reportDiagnostic;
  handle;
  config;
  chunks = [];
  bufferedBytes = 0;
  failure;
  disposal;
  finishedDisposal = false;
  transportClosed;
  cleanups = /* @__PURE__ */ new Set();
  failureListeners = /* @__PURE__ */ new Set();
  diagnostics = [];
  diagnosticBytes = 0;
  discardedDiagnostics = false;
  active;
  /**
   * Send one operation after any active native cleanup acknowledges completion.
   * Native refusals preserve this connection; transport failures invalidate its handles.
   * @param method - Helper operation name.
   * @param params - JSON operation parameters.
   * @param signal - Cancellation stops this request; the connection survives when native cleanup acknowledges it.
   * @param callId - Logged tool invocation ID, when this request belongs to a tool execution.
   * @param observePrepare - Optional observer of the `prepare` frame of this request. The helper sends that frame only
   *   to a request that passes an observer.
   * @returns The validated helper result, after failure cleanup when needed.
   */
  async request(method, params, signal, callId, observePrepare) {
    while (!signal.aborted && this.active?.kind === "cleanup") await this.active.outcome;
    if (signal.aborted) throw new NativeError("NATIVE_CANCELLED", "Operation was cancelled before dispatch");
    if (this.disposed) {
      await this.dispose();
      throw new NativeError("NATIVE_CLOSED", "Helper is closed; acquire fresh application handles", { cause: this.failure });
    }
    return this.send("request", method, params, signal, callId, observePrepare);
  }
  async send(kind, method, params, signal, callId, observePrepare) {
    this.throwIfFailed();
    if (this.active) throw new NativeError("NATIVE_BUSY", "Await native operations sequentially");
    const id = callId ?? randomUUID3();
    const capture = method === "screenshot";
    this.diagnostics = [];
    this.diagnosticBytes = 0;
    this.discardedDiagnostics = false;
    const started = performance.now();
    let interruption;
    let cancellationTimer;
    const frame = `${JSON.stringify({ id, method, params, ...observePrepare ? { prepare: true } : {} })}
`;
    if (Buffer.byteLength(frame) > this.config.maxRequestBytes) {
      const error = new NativeError("NATIVE_REQUEST_LIMIT", "Request exceeded the configured byte limit before dispatch");
      if (kind === "cleanup") this.fail(error);
      throw error;
    }
    const outcome = Promise.withResolvers();
    const interrupt = (error) => {
      if (interruption || this.active?.id !== id) return;
      if (kind === "cleanup") {
        this.fail(error);
        return;
      }
      interruption = error;
      cancellationTimer = setTimeout(() => {
        this.fail(new NativeError("NATIVE_CLEANUP", "Native operation did not acknowledge cancellation and may have taken effect. Acquire fresh application handles and inspect the desktop before repeating input", { cause: error }));
      }, this.config.graceMs);
      this.control({ type: "cancel", id }, "cancellation");
    };
    const abort = () => {
      interrupt(new NativeError("NATIVE_CANCELLED", "Operation cancelled; inspect fresh state before retrying input"));
    };
    this.active = {
      kind,
      id,
      outcome: outcome.promise,
      resolve: outcome.resolve,
      reject: outcome.reject,
      ...kind === "request" ? { cancel: abort } : {},
      ...observePrepare ? { observePrepare } : {}
    };
    signal.addEventListener("abort", abort, { once: true });
    const timeoutMs = capture ? Math.min(this.config.timeoutMs, this.config.screenshotTimeoutMs) : this.config.timeoutMs;
    const timer = setTimeout(() => {
      interrupt(new NativeError("NATIVE_TIMEOUT", `Operation exceeded ${timeoutMs}ms`));
    }, timeoutMs);
    let diagnostics = "";
    try {
      try {
        try {
          this.handle.stdin.write(frame, (error) => {
            if (error) this.fail(connectionFailure("NATIVE_IO", "Writing a helper request failed", error));
          });
          if (capture) this.diagnostic(screenshotPrefix + JSON.stringify({ requestId: id, stage: "host.dispatch", elapsedMs: 0 }));
        } catch (error) {
          this.fail(connectionFailure("NATIVE_IO", "Writing a helper request failed", error));
        }
        const result = await outcome.promise;
        this.throwIfFailed();
        if (interruption) throw interruption;
        if (capture) this.diagnostic(screenshotPrefix + JSON.stringify({
          requestId: id,
          stage: "host.reply",
          elapsedMs: performance.now() - started
        }));
        return result;
      } finally {
        clearTimeout(timer);
        clearTimeout(cancellationTimer);
        signal.removeEventListener("abort", abort);
        if (capture) diagnostics = this.screenshotDiagnostics();
      }
    } catch (error) {
      const failure3 = interruption && !this.failure ? interruption : error;
      if (capture && diagnostics) failure3.message += `
Screenshot diagnostics:
${diagnostics}`;
      if (kind === "cleanup") {
        this.fail(connectionFailure("NATIVE_CLEANUP", "Native resource cleanup failed; acquire fresh application handles", failure3));
        return await this.rejectAfterCleanup(failure3, this.waitForTransportClose());
      }
      if (this.disposed) return await this.rejectAfterCleanup(failure3, this.dispose());
      throw failure3;
    } finally {
      if (capture) {
        if (diagnostics) this.diagnostic(diagnostics);
        this.diagnostic(screenshotPrefix + JSON.stringify({
          requestId: id,
          stage: "host.settled",
          elapsedMs: performance.now() - started
        }));
      }
    }
  }
  /**
   * Dispatch cleanup after any active request acknowledges completion or cancellation.
   * Available during graceful disposal. A refusal or timeout invalidates the connection; cleanup
   * awaits its closure before rejecting. Distinct operation and close failures are aggregated.
   * @param method - Host-only helper cleanup operation.
   * @param params - Resources owned by the enclosing execution.
   * @returns The native cleanup acknowledgement, bounded by the connection's request deadline.
   */
  async requestCleanup(method, params) {
    try {
      while (this.active) await this.active.outcome.catch(() => void 0);
      return await this.send("cleanup", method, params, new AbortController().signal);
    } catch (error) {
      this.fail(connectionFailure("NATIVE_CLEANUP", "Native resource cleanup failed; acquire fresh application handles", error));
      return this.rejectAfterCleanup(error, this.waitForTransportClose());
    }
  }
  /** Await owned cleanup while retaining the operation's original failure. */
  async rejectAfterCleanup(original, cleanup) {
    try {
      await cleanup;
    } catch (error) {
      throw combineFailures(original, error);
    }
    throw original;
  }
  /**
   * Register resource cleanup before graceful connection closure.
   * @param cleanup Stops resource admission and releases native state through requestCleanup.
   * canRequest is false after forced closure; then perform local cleanup only. A true value
   * does not guarantee that the transport survives the callback. Never call request or dispose here.
   * @returns Removal after the resource's normal cleanup settles; an admitted callback remains awaited.
   * @throws NativeError when the connection has failed or disposal has begun.
   */
  registerCleanup(cleanup) {
    if (this.disposed) throw new NativeError("NATIVE_CLOSED", "Cannot register cleanup on a closing helper", { cause: this.failure });
    this.cleanups.add(cleanup);
    return () => {
      this.cleanups.delete(cleanup);
    };
  }
  screenshotDiagnostics() {
    const records = [...this.diagnostics];
    if (this.discardedDiagnostics) records.unshift("[Earlier screenshot diagnostic records were discarded from the bounded diagnostic buffer.]");
    return records.join("\n");
  }
  retainDiagnostic(value) {
    if (value.requestId !== this.active?.id) return;
    const line = screenshotPrefix + JSON.stringify(ScreenshotDiagnostic.parse(value));
    this.diagnostics.push(line);
    this.diagnosticBytes += Buffer.byteLength(line);
    while (this.diagnosticBytes > 8192) {
      const discarded = this.diagnostics.shift();
      assert(discarded !== void 0, "Diagnostic bytes must belong to retained records");
      this.diagnosticBytes -= Buffer.byteLength(discarded);
      this.discardedDiagnostics = true;
    }
  }
  diagnostic(message) {
    try {
      this.reportDiagnostic?.(message);
    } catch (error) {
      void error;
    }
  }
  /** Whether this connection rejects new operations because it failed or is closing. */
  get disposed() {
    return this.failure !== void 0 || this.disposal !== void 0;
  }
  /** Whether disposal has settled, including registered resource cleanup and any close failure. */
  get cleanupSettled() {
    return this.finishedDisposal;
  }
  /**
   * Observe this connection entering a failed or invalidated state.
   * @param listener - Called once when the connection fails or is invalidated.
   * @returns Disposer removing the listener.
   */
  onFailed(listener) {
    this.failureListeners.add(listener);
    return () => {
      this.failureListeners.delete(listener);
    };
  }
  /** Invalidate this Agent's handles and close its connection; await dispose for native cleanup. */
  invalidate() {
    this.fail(new NativeError("NATIVE_DISPOSED", "Helper disposed"));
  }
  /** Stop new operations, settle registered resources, and await connection closure even when cleanup fails. */
  dispose() {
    return this.disposal ??= Promise.resolve().then(async () => {
      this.active?.cancel?.();
      const results = await Promise.allSettled([...this.cleanups].map((cleanup) => Promise.resolve().then(() => cleanup(this.failure === void 0))));
      this.cleanups.clear();
      const errors = /* @__PURE__ */ new Set();
      for (const result of results) if (result.status === "rejected") errors.add(result.reason);
      try {
        this.invalidate();
        await this.waitForTransportClose();
      } catch (error) {
        errors.add(error);
      }
      if (errors.size > 0) throw [...errors].reduce(combineFailures);
    }).finally(() => {
      this.finishedDisposal = true;
    });
  }
  /** Join transport closure without invoking resource callbacks or waiting on their disposal. */
  waitForTransportClose() {
    return this.transportClosed ??= Promise.resolve().then(() => this.handle.waitForClose()).finally(() => {
      this.handle.stdout.destroy();
      this.handle.stdin.destroy();
    });
  }
  /** Reject execution after an asynchronous transport callback invalidates the connection. */
  throwIfFailed() {
    if (this.failure !== void 0) throw this.failure;
  }
  fail(error) {
    if (this.failure) return;
    this.failure = error;
    this.chunks.length = 0;
    this.bufferedBytes = 0;
    this.active?.reject(error);
    this.active = void 0;
    this.handle.close();
    const listeners = [...this.failureListeners];
    this.failureListeners.clear();
    for (const listener of listeners) {
      try {
        listener();
      } catch (error2) {
        this.diagnostic(`Native failure listener failed: ${String(error2)}`);
      }
    }
  }
  receive(chunk) {
    let offset = 0;
    while (offset < chunk.length && !this.failure) {
      const newline = chunk.indexOf(10, offset);
      const end = newline < 0 ? chunk.length : newline + 1;
      const piece = chunk.subarray(offset, end);
      if (this.bufferedBytes + piece.length > this.config.maxResponseBytes) {
        this.fail(new NativeError("NATIVE_RESPONSE_LIMIT", "Helper response exceeded the configured byte limit"));
        return;
      }
      this.chunks.push(piece);
      this.bufferedBytes += piece.length;
      if (newline >= 0) this.receiveFrame();
      offset = end;
    }
  }
  /** Write a control frame for the active request; a failed write invalidates the connection. */
  control(frame, action) {
    try {
      this.handle.stdin.write(`${JSON.stringify(frame)}
`, (failure3) => {
        if (failure3) this.fail(connectionFailure("NATIVE_IO", `Sending native ${action} failed`, failure3));
      });
    } catch (failure3) {
      this.fail(connectionFailure("NATIVE_IO", `Sending native ${action} failed`, failure3));
    }
  }
  /**
   * Hand a `prepare` frame to the observer of its request. When the helper waits, tell it to dispatch once the observer
   * settles, unless the request has settled by then.
   */
  prepare(frame) {
    const active2 = this.active;
    if (!active2?.observePrepare || frame.requestId !== active2.id) {
      throw new NativeError("NATIVE_PROTOCOL", "Helper prepare frame has no matching request");
    }
    const observed = active2.observePrepare(frame.pointer ? { pointer: frame.pointer } : {});
    if (!frame.wait) return;
    void observed.then(() => {
      if (this.active === active2) this.control({ type: "dispatch", id: active2.id }, "dispatch");
    });
  }
  receiveFrame() {
    try {
      const frame = Buffer.concat(this.chunks, this.bufferedBytes);
      const line = new TextDecoder("utf-8", { fatal: true }).decode(frame.subarray(0, frame.length - 1));
      const reply = WireReply.parse(JSON.parse(line));
      this.chunks.length = 0;
      this.bufferedBytes = 0;
      if ("type" in reply) {
        if (reply.type === "diagnostic") this.retainDiagnostic(reply);
        else this.prepare(reply);
        return;
      }
      const active2 = this.active;
      if (!active2 || reply.id !== active2.id) throw new Error("Helper reply has no matching request");
      this.active = void 0;
      if ("error" in reply) {
        const error = new NativeError(reply.error.code, reply.error.message);
        if (active2.kind === "cleanup" || reply.error.code === "NATIVE_RESPONSE_LIMIT") this.fail(error);
        active2.reject(error);
      } else active2.resolve(reply.result);
    } catch (error) {
      this.fail(new NativeError("NATIVE_PROTOCOL", "Helper returned an invalid response; acquire fresh application handles", { cause: error }));
    }
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/locales.ts
var en = {
  question: "Allow agent to control this application via computer use?",
  detail: "Once allowed, the agent can view and operate this app. You can manage app permissions anytime in plugin settings.",
  sessionDetail: "Once allowed, the agent can view and operate this app for this session.",
  approve: "Allow for this session"
};
var zh = {
  question: "\u5141\u8BB8\u667A\u80FD\u4F53\u81EA\u52A8\u64CD\u4F5C\u6B64\u5E94\u7528\u5417\uFF1F",
  detail: "\u5141\u8BB8\u540E\uFF0C\u667A\u80FD\u4F53\u5C06\u80FD\u591F\u67E5\u770B\u5E76\u64CD\u4F5C\u6B64\u5E94\u7528\u3002\u4F60\u53EF\u968F\u65F6\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u7BA1\u7406\u5E94\u7528\u6743\u9650\u3002",
  sessionDetail: "\u5141\u8BB8\u540E\uFF0C\u667A\u80FD\u4F53\u5C06\u80FD\u5728\u672C\u4F1A\u8BDD\u5185\u67E5\u770B\u5E76\u64CD\u4F5C\u6B64\u5E94\u7528\u3002",
  approve: "\u672C\u4F1A\u8BDD\u5141\u8BB8"
};
var ja = {
  question: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C Computer Use \u3067\u3053\u306E\u30A2\u30D7\u30EA\u3092\u64CD\u4F5C\u3059\u308B\u3053\u3068\u3092\u8A31\u53EF\u3057\u307E\u3059\u304B\uFF1F",
  detail: "\u8A31\u53EF\u3059\u308B\u3068\u3001\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u3053\u306E\u30A2\u30D7\u30EA\u306E\u5185\u5BB9\u3092\u78BA\u8A8D\u3057\u3066\u64CD\u4F5C\u3067\u304D\u307E\u3059\u3002\u30A2\u30D7\u30EA\u306E\u6A29\u9650\u306F\u30D7\u30E9\u30B0\u30A4\u30F3\u8A2D\u5B9A\u304B\u3089\u3044\u3064\u3067\u3082\u7BA1\u7406\u3067\u304D\u307E\u3059\u3002",
  sessionDetail: "\u8A31\u53EF\u3059\u308B\u3068\u3001\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306F\u3053\u306E\u30BB\u30C3\u30B7\u30E7\u30F3\u4E2D\u306B\u3053\u306E\u30A2\u30D7\u30EA\u306E\u5185\u5BB9\u3092\u78BA\u8A8D\u3057\u3066\u64CD\u4F5C\u3067\u304D\u307E\u3059\u3002",
  approve: "\u3053\u306E\u30BB\u30C3\u30B7\u30E7\u30F3\u3067\u8A31\u53EF"
};
var es = {
  question: "\xBFPermitir que el agente controle esta aplicaci\xF3n mediante Computer Use?",
  detail: "Si lo permites, el agente podr\xE1 ver y controlar esta aplicaci\xF3n. Puedes gestionar los permisos de las aplicaciones en cualquier momento en la configuraci\xF3n del complemento.",
  sessionDetail: "Si lo permites, el agente podr\xE1 ver y controlar esta aplicaci\xF3n durante esta sesi\xF3n.",
  approve: "Permitir durante esta sesi\xF3n"
};
var fr = {
  question: "Autoriser l\u2019agent \xE0 contr\xF4ler cette application via Computer Use ?",
  detail: "Une fois autoris\xE9, l\u2019agent peut consulter et utiliser cette application. Vous pouvez g\xE9rer les autorisations des applications \xE0 tout moment dans les param\xE8tres du plugin.",
  sessionDetail: "Une fois autoris\xE9, l\u2019agent peut consulter et utiliser cette application pendant cette session.",
  approve: "Autoriser pour cette session"
};
var de = {
  question: "Darf der Agent diese Anwendung \xFCber Computer Use steuern?",
  detail: "Nach der Freigabe kann der Agent diese App einsehen und bedienen. Sie k\xF6nnen App-Berechtigungen jederzeit in den Plugin-Einstellungen verwalten.",
  sessionDetail: "Nach der Freigabe kann der Agent diese App f\xFCr diese Sitzung einsehen und bedienen.",
  approve: "F\xFCr diese Sitzung zulassen"
};
var ru = {
  question: "\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0430\u0433\u0435\u043D\u0442\u0443 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u044D\u0442\u0438\u043C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435\u043C \u0447\u0435\u0440\u0435\u0437 Computer Use?",
  detail: "\u041F\u043E\u0441\u043B\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0430\u0433\u0435\u043D\u0442 \u0441\u043C\u043E\u0436\u0435\u0442 \u043F\u0440\u043E\u0441\u043C\u0430\u0442\u0440\u0438\u0432\u0430\u0442\u044C \u044D\u0442\u043E \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0438 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0438\u043C. \u0423\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u044F\u043C\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u043C\u043E\u0436\u043D\u043E \u0432 \u043B\u044E\u0431\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u043B\u0430\u0433\u0438\u043D\u0430.",
  sessionDetail: "\u041F\u043E\u0441\u043B\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0430\u0433\u0435\u043D\u0442 \u0441\u043C\u043E\u0436\u0435\u0442 \u043F\u0440\u043E\u0441\u043C\u0430\u0442\u0440\u0438\u0432\u0430\u0442\u044C \u044D\u0442\u043E \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0438 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0438\u043C \u0432 \u044D\u0442\u043E\u043C \u0441\u0435\u0430\u043D\u0441\u0435.",
  approve: "\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0434\u043B\u044F \u044D\u0442\u043E\u0433\u043E \u0441\u0435\u0430\u043D\u0441\u0430"
};
var pt = {
  question: "Permitir que o agente controle este aplicativo via Computer Use?",
  detail: "Depois de permitido, o agente poder\xE1 visualizar e operar este aplicativo. Voc\xEA pode gerenciar as permiss\xF5es de aplicativos a qualquer momento nas configura\xE7\xF5es do plugin.",
  sessionDetail: "Depois de permitido, o agente poder\xE1 visualizar e operar este aplicativo nesta sess\xE3o.",
  approve: "Permitir nesta sess\xE3o"
};
var applicationAccessDisplay = {
  question: {
    en: en.question,
    zh: zh.question,
    ja: ja.question,
    es: es.question,
    fr: fr.question,
    de: de.question,
    ru: ru.question,
    pt: pt.question
  },
  detail: { en: en.detail, zh: zh.detail, ja: ja.detail, es: es.detail, fr: fr.detail, de: de.detail, ru: ru.detail, pt: pt.detail }
};
var sessionApplicationAccessDisplay = {
  ...applicationAccessDisplay,
  detail: {
    en: en.sessionDetail,
    zh: zh.sessionDetail,
    ja: ja.sessionDetail,
    es: es.sessionDetail,
    fr: fr.sessionDetail,
    de: de.sessionDetail,
    ru: ru.sessionDetail,
    pt: pt.sessionDetail
  },
  approve: {
    en: en.approve,
    zh: zh.approve,
    ja: ja.approve,
    es: es.approve,
    fr: fr.approve,
    de: de.approve,
    ru: ru.approve,
    pt: pt.approve
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/system-input-locales.ts
var systemInputControlPrompt = {
  question: {
    en: "Allow the agent to directly control your keyboard and mouse?",
    zh: "\u5141\u8BB8\u667A\u80FD\u4F53\u76F4\u63A5\u63A7\u5236\u4F60\u7684\u952E\u76D8\u548C\u9F20\u6807\u5417\uFF1F",
    ja: "\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u306B\u30AD\u30FC\u30DC\u30FC\u30C9\u3068\u30DE\u30A6\u30B9\u306E\u76F4\u63A5\u64CD\u4F5C\u3092\u8A31\u53EF\u3057\u307E\u3059\u304B\uFF1F",
    es: "\xBFPermitir que el agente controle directamente tu teclado y rat\xF3n?",
    fr: "Autoriser l\u2019agent \xE0 contr\xF4ler directement votre clavier et votre souris ?",
    de: "Darf der Agent Ihre Tastatur und Maus direkt steuern?",
    ru: "\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0430\u0433\u0435\u043D\u0442\u0443 \u043D\u0430\u043F\u0440\u044F\u043C\u0443\u044E \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0442\u044C \u0432\u0430\u0448\u0435\u0439 \u043A\u043B\u0430\u0432\u0438\u0430\u0442\u0443\u0440\u043E\u0439 \u0438 \u043C\u044B\u0448\u044C\u044E?",
    pt: "Permitir que o agente controle diretamente seu teclado e mouse?"
  },
  detail: {
    en: "Once allowed, the agent can send keystrokes and move or click the mouse, which may interrupt what you are doing. This permission applies only to this session and expires when you close the session or restart DeepSeek Harness.",
    zh: "\u5141\u8BB8\u540E\uFF0C\u667A\u80FD\u4F53\u53EF\u76F4\u63A5\u8F93\u5165\u6309\u952E\u3001\u79FB\u52A8\u548C\u70B9\u51FB\u9F20\u6807\uFF0C\u53EF\u80FD\u4F1A\u6253\u65AD\u4F60\u5F53\u524D\u7684\u64CD\u4F5C\u3002\u6388\u6743\u4EC5\u5728\u5F53\u524D\u4F1A\u8BDD\u5185\u6709\u6548\uFF0C\u5173\u95ED\u4F1A\u8BDD\u6216\u91CD\u542F DeepSeek Harness \u540E\u81EA\u52A8\u5931\u6548\u3002",
    ja: "\u8A31\u53EF\u3059\u308B\u3068\u3001\u30A8\u30FC\u30B8\u30A7\u30F3\u30C8\u304C\u30AD\u30FC\u5165\u529B\u3084\u30DE\u30A6\u30B9\u306E\u79FB\u52D5\u30FB\u30AF\u30EA\u30C3\u30AF\u3092\u76F4\u63A5\u884C\u3048\u308B\u3088\u3046\u306B\u306A\u308A\u3001\u4F5C\u696D\u304C\u4E2D\u65AD\u3055\u308C\u308B\u5834\u5408\u304C\u3042\u308A\u307E\u3059\u3002\u3053\u306E\u8A31\u53EF\u306F\u73FE\u5728\u306E\u30BB\u30C3\u30B7\u30E7\u30F3\u4E2D\u306E\u307F\u6709\u52B9\u3067\u3001\u30BB\u30C3\u30B7\u30E7\u30F3\u3092\u9589\u3058\u308B\u304B DeepSeek Harness \u3092\u518D\u8D77\u52D5\u3059\u308B\u3068\u81EA\u52D5\u7684\u306B\u5931\u52B9\u3057\u307E\u3059\u3002",
    es: "Si lo permites, el agente podr\xE1 pulsar teclas y mover o hacer clic con el rat\xF3n, lo que puede interrumpir tu actividad actual. Este permiso solo es v\xE1lido en esta sesi\xF3n y caduca al cerrarla o reiniciar DeepSeek Harness.",
    fr: "Une fois autoris\xE9, l\u2019agent peut saisir des touches, d\xE9placer la souris et cliquer, ce qui peut interrompre votre activit\xE9 en cours. Cette autorisation ne s\u2019applique qu\u2019\xE0 cette session et expire lorsque vous la fermez ou red\xE9marrez DeepSeek Harness.",
    de: "Nach der Freigabe kann der Agent Tasten dr\xFCcken sowie die Maus bewegen und klicken, was Ihre laufende Arbeit unterbrechen kann. Diese Erlaubnis gilt nur f\xFCr diese Sitzung und endet beim Schlie\xDFen der Sitzung oder Neustart von DeepSeek Harness.",
    ru: "\u041F\u043E\u0441\u043B\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0430\u0433\u0435\u043D\u0442 \u0441\u043C\u043E\u0436\u0435\u0442 \u043D\u0430\u0436\u0438\u043C\u0430\u0442\u044C \u043A\u043B\u0430\u0432\u0438\u0448\u0438, \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0430\u0442\u044C \u043A\u0443\u0440\u0441\u043E\u0440 \u0438 \u043A\u043B\u0438\u043A\u0430\u0442\u044C \u043C\u044B\u0448\u044C\u044E, \u0447\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u043F\u0440\u0435\u0440\u0432\u0430\u0442\u044C \u0432\u0430\u0448\u0438 \u0442\u0435\u043A\u0443\u0449\u0438\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F. \u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u044D\u0442\u043E\u043C \u0441\u0435\u0430\u043D\u0441\u0435 \u0438 \u0441\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043F\u0440\u0438 \u0435\u0433\u043E \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u0438 \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u043A\u0435 DeepSeek Harness.",
    pt: "Depois de permitido, o agente poder\xE1 digitar teclas e mover ou clicar com o mouse, o que pode interromper o que voc\xEA est\xE1 fazendo. Esta permiss\xE3o vale apenas para esta sess\xE3o e expira ao encerr\xE1-la ou reiniciar o DeepSeek Harness."
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/system-input.ts
var SystemInputControl = class {
  constructor(ctx2, requireApproval) {
    this.ctx = ctx2;
    this.requireApproval = requireApproval;
  }
  ctx;
  requireApproval;
  decisions = /* @__PURE__ */ new WeakMap();
  /**
   * Select the per-call route and any approval required before dispatch.
   * @param agent Agent owning the live Session.
   * @param requested Whether the caller explicitly requested system input.
   * @returns Native pointer mode and an optional preparation that must succeed before input.
   */
  resolve(agent, requested) {
    if (!requested) return { useSystemInput: false };
    if (agent.session.header.origin === "subagent") {
      throw new NativeError("SYSTEM_INPUT_UNAVAILABLE", "Delegated tasks cannot control the system keyboard or mouse. Use a window-directed action or report the required system input to the main task.");
    }
    if (!this.requireApproval || this.decisions.get(agent) === true) return { useSystemInput: true };
    return { useSystemInput: true, prepare: (signal) => this.approve(agent, signal) };
  }
  async approve(agent, signal) {
    signal.throwIfAborted();
    const decision = this.decisions.get(agent);
    if (decision === "asking") throw new NativeError("SYSTEM_INPUT_PENDING", "Wait for the outstanding system input request");
    let granted = decision;
    if (granted === void 0) {
      const questions = this.ctx.get("userQuestions");
      if (!questions) throw new NativeError("SYSTEM_INPUT_APPROVAL_UNAVAILABLE", "No human answerer is available for system input");
      const id = "cua-system-input";
      const display = { ...systemInputControlPrompt, approve: sessionApplicationAccessDisplay.approve };
      const approve = display.approve.en;
      const reject = "Deny";
      this.decisions.set(agent, "asking");
      try {
        const result = await questions.ask({ agent, signal, questions: [{
          id,
          question: display.question.en,
          detail: display.detail.en,
          options: [{ label: approve }, { label: reject }],
          intent: { kind: "approval", approve, reject, display }
        }] });
        signal.throwIfAborted();
        const [answer] = result.answers;
        granted = result.answers.length === 1 && answer?.id === id && !answer.custom?.trim() && answer.selected.length === 1 && answer.selected[0] === approve;
        this.decisions.set(agent, granted);
      } catch (error) {
        this.decisions.delete(agent);
        if (error instanceof UserQuestionError && error.code === "ASK_CANCELLED") {
          throw new NativeError("SYSTEM_INPUT_APPROVAL_CANCELLED", "The system input request was dismissed. Continue without system input unless the user asks to reconsider", { cause: error });
        }
        throw error;
      }
    }
    if (!granted) throw new NativeError("SYSTEM_INPUT_DENIED", "The user declined system input for this session. No input was sent. Use non-system actions.");
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/skill.ts
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
var DESCRIPTION = "Rules for acting on or reading the user\u2019s apps (mail, calendar, chat, browser, file manager, system settings) and accounts, by cua, shell, scripts or app APIs, and for deleting or replacing files the user already had: not disturbing the user, when to ask, what only the user may do, what needs confirmation, privacy, checking and reporting. Load before the first such step, even a read-only one; not needed for work on a code project. Load again after your context has been summarized.";
function registerComputerUseSkill(ctx2) {
  ctx2.skills.register({
    name: "computer-use",
    description: DESCRIPTION,
    source: "runtime",
    provider: "dsh-cua",
    content: readFileSync(fileURLToPath(new URL("../assets/computer-use.md", import.meta.url)), "utf8").trimEnd()
  });
}

// third_party/dsh-cua/packages/core/agent/src/dispatch.ts
function agentCarrier(agent) {
  return scopeTarget(agent, agent);
}
function agentEvents(ctx2, agent, carrier = agentCarrier(agent)) {
  const fused = (payload) => (
    // The dispatcher owns the subject injection; callers pass PayloadRest, so
    // the fused record is exactly the declared payload. The spread comes
    // first, so a structurally acceptable payload that happens to carry an
    // `agent` field can never override the injected subject.
    { ...payload, agent }
  );
  return {
    emit(name6, payload) {
      const args = [carrier, name6, fused(payload)];
      const callbacks = ctx2.events.dispatch("emit", args);
      for (const callback of callbacks) {
        try {
          const returned = callback(...args);
          void Promise.resolve(returned).catch((error) => {
            ctx2.logger.warn(`agent event "${name6}" listener rejected: ${String(error)}`);
          });
        } catch (error) {
          ctx2.logger.warn(`agent event "${name6}" listener threw: ${String(error)}`);
        }
      }
    },
    async serial(name6, payload) {
      const serial = ctx2.serial;
      return await serial(carrier, name6, fused(payload));
    },
    waterfall(name6, payload, ...rest) {
      const waterfall = ctx2.waterfall;
      return waterfall(carrier, name6, fused(payload), ...rest);
    }
  };
}
function emitAgentEvent(ctx2, agent, name6, payload) {
  agentEvents(ctx2, agent).emit(name6, payload);
}

// third_party/dsh-tools/packages/core/tools/src/index.ts
import z4 from "@deepseek-ai/schemastery";

// third_party/dsh-tools/packages/core/tools/src/registry.ts
var ToolBatchExecutionError = class extends Error {
  constructor(cause, partial) {
    super("Tool batch execution failed", { cause });
    this.partial = partial;
    this.name = "ToolBatchExecutionError";
  }
  partial;
};
var ToolRegistryUnavailableError = class extends HarnessError {
  constructor() {
    super("The selected tool registry is unavailable. Load a native or PTC tool registry in this composition before running the agent.", "TOOL_REGISTRY_UNAVAILABLE");
    this.name = "ToolRegistryUnavailableError";
  }
};

// third_party/dsh-tools/packages/core/tools/src/json-schema.ts
var JsonSchemaError = class extends HarnessError {
  /** Individual schema violations in walk order. */
  violations;
  constructor(violations) {
    super(`unsupported JSON schema: ${violations.join("; ")}`, "UNSUPPORTED_SCHEMA");
    this.name = "JsonSchemaError";
    this.violations = violations;
  }
};
var CONSTRAINT_KEYWORDS = /* @__PURE__ */ new Set([
  "type",
  "oneOf",
  "properties",
  "required",
  "additionalProperties",
  "items",
  "enum",
  "const"
]);
var ANNOTATION_KEYWORDS = /* @__PURE__ */ new Set(["description", "title", "default", "examples"]);
var SCHEMA_TYPES = ["object", "array", "string", "number", "integer", "boolean", "null"];
function hasIntrinsicConstructor2(prototype, name6) {
  const descriptor2 = Object.getOwnPropertyDescriptor(prototype, "constructor");
  const constructor = descriptor2?.value;
  if (typeof constructor !== "function") return false;
  try {
    return constructor.name === name6 && constructor.prototype === prototype && Function.prototype.toString.call(constructor) === `function ${name6}() { [native code] }`;
  } catch {
    return false;
  }
}
function isIntrinsicObjectPrototype2(value) {
  return Object.getPrototypeOf(value) === null && hasIntrinsicConstructor2(value, "Object");
}
function isPlainJsonRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === null || typeof prototype === "object" && isIntrinsicObjectPrototype2(prototype);
  } catch {
    return false;
  }
}
function hasPlainArrayPrototype2(value) {
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(prototype) || !hasIntrinsicConstructor2(prototype, "Array")) return false;
  const objectPrototype = Object.getPrototypeOf(prototype);
  return typeof objectPrototype === "object" && objectPrototype !== null && isIntrinsicObjectPrototype2(objectPrototype);
}
function hasOnlyEnumerableStringKeys(value) {
  try {
    return Reflect.ownKeys(value).every((key) => typeof key === "string" && Object.prototype.propertyIsEnumerable.call(value, key));
  } catch {
    return false;
  }
}
function isJsonSchemaRecord(value) {
  return isPlainJsonRecord(value) && hasOnlyEnumerableStringKeys(value);
}
function isPlainJsonArray(value) {
  if (!Array.isArray(value)) return false;
  try {
    if (!hasPlainArrayPrototype2(value) || Reflect.ownKeys(value).length !== value.length + 1) return false;
    for (let index = 0; index < value.length; index++) {
      if (!Object.hasOwn(value, index)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
function isJsonNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && !Object.is(value, -0);
}
function scalarMatches(type, value) {
  switch (type) {
    case "string":
      return typeof value === "string";
    case "number":
      return isJsonNumber(value);
    case "integer":
      return isJsonNumber(value) && Number.isInteger(value);
    case "boolean":
      return typeof value === "boolean";
    case "null":
      return value === null;
    /* v8 ignore next -- JsonSchemaScalarType is closed; this retains compile-time exhaustiveness. */
    default:
      return assertNever(type, "JsonSchemaType");
  }
}
var ONE_OF_SIBLING_KEYWORDS = ["properties", "required", "additionalProperties", "items", "enum", "const"];
function checkObjectSchemaTail(node, path2, properties, violations) {
  const hasRequired = Object.hasOwn(node, "required");
  const required = hasRequired ? node.required : void 0;
  if (hasRequired) {
    if (!isPlainJsonArray(required) || required.some((entry) => typeof entry !== "string")) {
      violations.push(`${path2}.required must be an array of strings`);
    } else {
      const declared = isJsonSchemaRecord(properties) ? properties : {};
      for (const key of required) {
        if (!Object.hasOwn(declared, key)) violations.push(`${path2}.required names "${key}" which is not in properties`);
      }
    }
  }
  if (Object.hasOwn(node, "additionalProperties") && typeof node.additionalProperties !== "boolean") {
    violations.push(`${path2}.additionalProperties must be a boolean`);
  }
}
function checkSchemaNode(root, rootPath, violations, seen) {
  const tasks = [{ kind: "enter", node: root, path: rootPath }];
  for (let task = tasks.pop(); task !== void 0; task = tasks.pop()) {
    if (task.kind === "leave") {
      seen.delete(task.node);
      continue;
    }
    if (task.kind === "one-of-tail") {
      for (const key of ONE_OF_SIBLING_KEYWORDS) {
        if (Object.hasOwn(task.node, key)) violations.push(`${task.path}.${key} is not supported beside oneOf`);
      }
      continue;
    }
    if (task.kind === "object-tail") {
      checkObjectSchemaTail(task.node, task.path, task.properties, violations);
      continue;
    }
    const { node, path: path2 } = task;
    if (!isJsonSchemaRecord(node)) {
      violations.push(`${path2} must be a schema object`);
      continue;
    }
    if (seen.has(node)) {
      violations.push(`${path2} is circular`);
      continue;
    }
    seen.add(node);
    tasks.push({ kind: "leave", node });
    for (const key of Object.keys(node)) {
      if (CONSTRAINT_KEYWORDS.has(key)) continue;
      if (ANNOTATION_KEYWORDS.has(key)) {
        try {
          if (!isJsonValue(node[key])) violations.push(`${path2}.${key} annotation must be lossless JSON data`);
        } catch {
          violations.push(`${path2}.${key} annotation must be lossless JSON data`);
        }
        continue;
      }
      violations.push(`${path2}.${key} is not a supported keyword (subset: type/oneOf/properties/required/additionalProperties/items/enum/const + annotations)`);
    }
    if (Object.hasOwn(node, "description") && typeof node.description !== "string") {
      violations.push(`${path2}.description must be a string`);
    }
    if (Object.hasOwn(node, "title") && typeof node.title !== "string") {
      violations.push(`${path2}.title must be a string`);
    }
    const hasType = Object.hasOwn(node, "type");
    const hasOneOf = Object.hasOwn(node, "oneOf");
    if (hasType && hasOneOf) {
      violations.push(`${path2} cannot declare both type and oneOf`);
      continue;
    }
    if (!hasType && !hasOneOf) {
      for (const key of ONE_OF_SIBLING_KEYWORDS) {
        if (Object.hasOwn(node, key)) violations.push(`${path2}.${key} requires type or oneOf`);
      }
      continue;
    }
    if (hasOneOf) {
      const oneOf = node.oneOf;
      tasks.push({ kind: "one-of-tail", node, path: path2 });
      if (!isPlainJsonArray(oneOf) || oneOf.length < 2) {
        violations.push(`${path2}.oneOf must be an array of at least two schemas`);
      } else {
        for (let index = oneOf.length - 1; index >= 0; index--) {
          tasks.push({ kind: "enter", node: oneOf[index], path: `${path2}.oneOf[${index}]` });
        }
      }
      continue;
    }
    const type = node.type;
    if (typeof type !== "string" || !SCHEMA_TYPES.includes(type)) {
      violations.push(Array.isArray(type) ? `${path2}.type must be a single type string (type arrays are not supported)` : `${path2}.type must be one of ${SCHEMA_TYPES.join("/")}`);
      continue;
    }
    const schemaType = type;
    const allowedFor = {
      properties: ["object"],
      required: ["object"],
      additionalProperties: ["object"],
      items: ["array"],
      enum: ["string", "number", "integer", "boolean", "null"],
      const: ["string", "number", "integer", "boolean", "null"]
    };
    for (const [key, types] of Object.entries(allowedFor)) {
      if (Object.hasOwn(node, key) && !types.includes(schemaType)) {
        violations.push(`${path2}.${key} is not supported on type "${schemaType}"`);
      }
    }
    switch (schemaType) {
      case "object": {
        const properties = Object.hasOwn(node, "properties") ? node.properties : void 0;
        tasks.push({ kind: "object-tail", node, path: path2, properties });
        if (Object.hasOwn(node, "properties")) {
          if (!isJsonSchemaRecord(properties)) {
            violations.push(`${path2}.properties must be an object of schemas`);
          } else {
            const entries = Object.entries(properties);
            for (let index = entries.length - 1; index >= 0; index--) {
              const entry = entries[index];
              if (entry === void 0) continue;
              tasks.push({ kind: "enter", node: entry[1], path: `${path2}.properties.${entry[0]}` });
            }
          }
        }
        break;
      }
      case "array": {
        if (Object.hasOwn(node, "items")) tasks.push({ kind: "enter", node: node.items, path: `${path2}.items` });
        break;
      }
      case "string":
      case "number":
      case "integer":
      case "boolean":
      case "null": {
        const hasEnum = Object.hasOwn(node, "enum");
        const allowed = hasEnum ? node.enum : void 0;
        const enumValid = isPlainJsonArray(allowed) && allowed.length > 0 && allowed.every((entry) => scalarMatches(schemaType, entry));
        if (hasEnum && !enumValid) {
          violations.push(`${path2}.enum must be a non-empty array of ${schemaType} values`);
        }
        const hasConst = Object.hasOwn(node, "const");
        const declaredConst = hasConst ? node.const : void 0;
        const constValid = scalarMatches(schemaType, declaredConst);
        if (hasConst) {
          if (!constValid) {
            violations.push(`${path2}.const must be a ${schemaType} value`);
          } else if (enumValid && !allowed.includes(declaredConst)) {
            violations.push(`${path2}.const must be one of ${path2}.enum when both are declared`);
          }
        }
        break;
      }
      /* v8 ignore next -- schemaType was narrowed from the closed SCHEMA_TYPES table above. */
      default:
        assertNever(schemaType, "JsonSchemaType");
    }
  }
}
function assertSupportedJsonSchema(schema) {
  const violations = [];
  checkSchemaNode(schema, "schema", violations, /* @__PURE__ */ new Set());
  if (violations.length > 0) throw new JsonSchemaError(violations);
}
function safelyIsJsonValue(value) {
  try {
    return isJsonValue(value);
  } catch {
    return false;
  }
}
function diagnosticPath(path2) {
  return path2 === "" ? "arguments" : path2;
}
function propertyPath(path2, key) {
  return path2 === "" ? key : `${path2}.${key}`;
}
function losslessValueViolation(path2) {
  return [`"${diagnosticPath(path2)}" must be a lossless JSON value`];
}
function appendViolations(target2, source) {
  for (const violation of source) target2.push(violation);
}
function valueFrame(node, value, path2) {
  return {
    node,
    value,
    path: path2,
    catches: false,
    phase: "start",
    children: [],
    childIndex: 0,
    violations: [],
    tailViolations: [],
    matches: 0
  };
}
function checkScalarValue(node, value, path2) {
  const allowed = Object.hasOwn(node, "enum") ? node.enum : void 0;
  if (allowed !== void 0 && !allowed.includes(value)) {
    return [`"${diagnosticPath(path2)}" must be one of ${JSON.stringify(allowed)}`];
  }
  if (Object.hasOwn(node, "const") && value !== node.const) {
    return [`"${diagnosticPath(path2)}" must be ${JSON.stringify(node.const)}`];
  }
  return [];
}
function checkValue(schema, value, path2) {
  const frames = [valueFrame(schema, value, path2)];
  let rootResult;
  const receive = (result) => {
    const parent = frames.at(-1);
    if (parent === void 0) {
      rootResult = result;
      return;
    }
    if (parent.kind === "oneOf") {
      if (result.length === 0) parent.matches++;
    } else {
      appendViolations(parent.violations, result);
    }
  };
  const finish = (result) => {
    frames.pop();
    receive(result);
  };
  while (frames.length > 0) {
    const frame = frames.at(-1);
    if (frame === void 0) break;
    try {
      if (frame.phase === "children") {
        if (frame.childIndex < frame.children.length) {
          const child = frame.children[frame.childIndex];
          if (child === void 0) throw new Error("missing schema-value child frame");
          frame.childIndex++;
          frames.push(valueFrame(child.node, child.value, child.path));
          continue;
        }
        if (frame.kind === "oneOf") {
          finish(frame.matches === 1 ? [] : [`"${diagnosticPath(frame.path)}" must match exactly one oneOf branch (matched ${frame.matches})`]);
          continue;
        }
        appendViolations(frame.violations, frame.tailViolations);
        if (frame.violations.length > 0) {
          finish(frame.violations);
        } else if (frame.kind === "object") {
          finish(safelyIsJsonValue(frame.value) ? [] : [`"${diagnosticPath(frame.path)}" must be a lossless JSON object`]);
        } else {
          finish(safelyIsJsonValue(frame.value) ? [] : [`"${diagnosticPath(frame.path)}" must be a dense lossless JSON array`]);
        }
        continue;
      }
      const nodeType = Object.hasOwn(frame.node, "type") ? frame.node.type : void 0;
      frame.catches = !(nodeType !== void 0 && !SCHEMA_TYPES.includes(nodeType));
      const oneOf = Object.hasOwn(frame.node, "oneOf") ? frame.node.oneOf : void 0;
      if (oneOf !== void 0) {
        frame.kind = "oneOf";
        frame.children = Array.from(oneOf, (branch) => ({ node: branch, value: frame.value, path: frame.path }));
        frame.childIndex = 0;
        frame.matches = 0;
        frame.phase = "children";
        continue;
      }
      if (nodeType === void 0) {
        finish(safelyIsJsonValue(frame.value) ? [] : losslessValueViolation(frame.path));
        continue;
      }
      switch (nodeType) {
        case "object": {
          if (!isPlainJsonRecord(frame.value)) {
            finish([`"${diagnosticPath(frame.path)}" must be an object`]);
            break;
          }
          const properties = Object.hasOwn(frame.node, "properties") ? frame.node.properties ?? {} : {};
          const violations = [];
          const required = Object.hasOwn(frame.node, "required") ? frame.node.required ?? [] : [];
          for (const key of required) {
            if (!Object.hasOwn(frame.value, key) || frame.value[key] === void 0) {
              violations.push(`missing required property "${propertyPath(frame.path, key)}"`);
            }
          }
          const children = [];
          for (const [key, child] of Object.entries(properties)) {
            if (!Object.hasOwn(frame.value, key) || frame.value[key] === void 0) continue;
            children.push({ node: child, value: frame.value[key], path: propertyPath(frame.path, key) });
          }
          const tailViolations = [];
          if (Object.hasOwn(frame.node, "additionalProperties") && frame.node.additionalProperties === false) {
            for (const key of Object.keys(frame.value)) {
              if (!Object.hasOwn(properties, key)) {
                tailViolations.push(`"${propertyPath(frame.path, key)}" is not a declared property (additionalProperties: false)`);
              }
            }
          }
          frame.kind = "object";
          frame.children = children;
          frame.childIndex = 0;
          frame.violations = violations;
          frame.tailViolations = tailViolations;
          frame.phase = "children";
          break;
        }
        case "array": {
          if (!Array.isArray(frame.value)) {
            finish([`"${diagnosticPath(frame.path)}" must be an array`]);
            break;
          }
          const items = Object.hasOwn(frame.node, "items") ? frame.node.items : void 0;
          const children = items === void 0 ? [] : frame.value.flatMap((entry, index) => [{ node: items, value: entry, path: `${frame.path}[${index}]` }]);
          frame.kind = "array";
          frame.children = children;
          frame.childIndex = 0;
          frame.violations = [];
          frame.phase = "children";
          break;
        }
        case "string":
          finish(typeof frame.value === "string" ? checkScalarValue(frame.node, frame.value, frame.path) : [`"${diagnosticPath(frame.path)}" must be a string`]);
          break;
        case "number":
          finish(typeof frame.value !== "number" ? [`"${diagnosticPath(frame.path)}" must be a number`] : !isJsonNumber(frame.value) ? [`"${diagnosticPath(frame.path)}" must be a finite JSON number`] : checkScalarValue(frame.node, frame.value, frame.path));
          break;
        case "integer":
          finish(!isJsonNumber(frame.value) || !Number.isInteger(frame.value) ? [`"${diagnosticPath(frame.path)}" must be an integer`] : checkScalarValue(frame.node, frame.value, frame.path));
          break;
        case "boolean":
          finish(typeof frame.value === "boolean" ? checkScalarValue(frame.node, frame.value, frame.path) : [`"${diagnosticPath(frame.path)}" must be a boolean`]);
          break;
        case "null":
          finish(frame.value === null ? checkScalarValue(frame.node, frame.value, frame.path) : [`"${diagnosticPath(frame.path)}" must be null`]);
          break;
        default:
          finish(assertNever(nodeType, "JsonSchemaType"));
      }
    } catch (error) {
      let failed = frames.pop();
      while (failed !== void 0 && !failed.catches) failed = frames.pop();
      if (failed === void 0) throw error;
      receive(losslessValueViolation(failed.path));
    }
  }
  return rootResult ?? losslessValueViolation(path2);
}
function validateJsonSchemaValue(schema, value, path2 = "value") {
  return checkValue(schema, value, path2);
}

// third_party/dsh-tools/packages/core/tools/src/schema.ts
var ANNOTATION_KEYS = ["description", "title", "default", "examples"];
function authorError(message) {
  throw new JsonSchemaError([message]);
}
function copyAnnotations(source, target2) {
  if (Object.hasOwn(source, "description")) target2.description = source.description;
  if (Object.hasOwn(source, "title")) target2.title = source.title;
  if (Object.hasOwn(source, "default")) target2.default = source.default;
  if (Object.hasOwn(source, "examples")) target2.examples = source.examples;
}
function assertAuthorKeys(source, path2, allowed) {
  for (const key of Object.keys(source)) {
    if (!allowed.includes(key)) authorError(`${path2}.${key} is not supported by the value schema DSL`);
  }
}
function assignCompiledNode(destination, node) {
  switch (destination.kind) {
    case "root":
      destination.holder.value = node;
      break;
    case "property":
      Object.defineProperty(destination.target, destination.key, {
        value: node,
        enumerable: true,
        configurable: true,
        writable: true
      });
      break;
    case "item":
      destination.target.items = node;
      break;
    case "one-of":
      destination.target[destination.index] = node;
      break;
  }
}
function assignCompiledPropertyMap(destination, compiled) {
  if (destination.kind === "root") {
    destination.holder.value = compiled;
  } else {
    destination.target.properties = compiled.properties;
  }
}
function runSchemaCompiler(initial) {
  const seen = /* @__PURE__ */ new Set();
  const tasks = [initial];
  for (let task = tasks.pop(); task !== void 0; task = tasks.pop()) {
    if (task.kind === "leave") {
      seen.delete(task.input);
      continue;
    }
    if (task.kind === "property-map-tail") {
      if (task.required.length > 0) {
        task.compiled.required = task.required;
        if (task.destination.kind === "object") task.destination.target.required = task.required;
      }
      continue;
    }
    if (task.kind === "property") {
      if (!isJsonSchemaRecord(task.property)) authorError(`${task.path} must be a value schema object`);
      if (Object.hasOwn(task.property, "required") && task.property.required !== true) {
        authorError(`${task.path}.required must be true when present`);
      }
      if (Object.hasOwn(task.property, "required") && task.property.required === true) task.required.push(task.key);
      tasks.push({
        kind: "value",
        input: task.property,
        path: task.path,
        allowRequired: true,
        destination: { kind: "property", target: task.properties, key: task.key }
      });
      continue;
    }
    if (task.kind === "property-map") {
      if (!isJsonSchemaRecord(task.input)) authorError(`${task.path} must be an object of value schemas`);
      if (seen.has(task.input)) authorError(`${task.path} is circular`);
      seen.add(task.input);
      const compiled = { properties: {} };
      const required = [];
      assignCompiledPropertyMap(task.destination, compiled);
      tasks.push({ kind: "leave", input: task.input });
      tasks.push({ kind: "property-map-tail", compiled, required, destination: task.destination });
      const entries = Object.entries(task.input);
      for (let index = entries.length - 1; index >= 0; index--) {
        const entry = entries[index];
        if (entry === void 0) continue;
        tasks.push({
          kind: "property",
          property: entry[1],
          path: `${task.path}.${entry[0]}`,
          key: entry[0],
          properties: compiled.properties,
          required
        });
      }
      continue;
    }
    const { input: input2, path: path2 } = task;
    if (!isJsonSchemaRecord(input2)) authorError(`${path2} must be a value schema object`);
    if (seen.has(input2)) authorError(`${path2} is circular`);
    seen.add(input2);
    const authorKeys = [...ANNOTATION_KEYS, ...task.allowRequired ? ["required"] : []];
    const node = {};
    assignCompiledNode(task.destination, node);
    tasks.push({ kind: "leave", input: input2 });
    if (Object.hasOwn(input2, "oneOf")) {
      assertAuthorKeys(input2, path2, [...authorKeys, "oneOf", "type"]);
      if (Object.hasOwn(input2, "type")) authorError(`${path2} cannot declare both type and oneOf`);
      if (!isPlainJsonArray(input2.oneOf)) authorError(`${path2}.oneOf must be an array of at least two value schemas`);
      const branches = [];
      node.oneOf = branches;
      copyAnnotations(input2, node);
      for (let index = input2.oneOf.length - 1; index >= 0; index--) {
        tasks.push({
          kind: "value",
          input: input2.oneOf[index],
          path: `${path2}.oneOf[${index}]`,
          allowRequired: false,
          destination: { kind: "one-of", target: branches, index }
        });
      }
      continue;
    }
    const inputType = Object.hasOwn(input2, "type") ? input2.type : void 0;
    switch (inputType) {
      case "json":
        assertAuthorKeys(input2, path2, [...authorKeys, "type"]);
        copyAnnotations(input2, node);
        break;
      case "object":
        assertAuthorKeys(input2, path2, [...authorKeys, "type", "properties", "additionalProperties"]);
        if (!Object.hasOwn(input2, "additionalProperties") || typeof input2.additionalProperties !== "boolean") {
          authorError(`${path2}.additionalProperties must be explicitly true or false`);
        }
        node.type = "object";
        copyAnnotations(input2, node);
        node.additionalProperties = input2.additionalProperties;
        if (Object.hasOwn(input2, "properties")) {
          tasks.push({
            kind: "property-map",
            input: input2.properties,
            path: `${path2}.properties`,
            destination: { kind: "object", target: node }
          });
        }
        break;
      case "array":
        assertAuthorKeys(input2, path2, [...authorKeys, "type", "items"]);
        node.type = "array";
        copyAnnotations(input2, node);
        if (Object.hasOwn(input2, "items")) {
          tasks.push({
            kind: "value",
            input: input2.items,
            path: `${path2}.items`,
            allowRequired: false,
            destination: { kind: "item", target: node }
          });
        }
        break;
      case "string":
      case "number":
      case "integer":
      case "boolean":
      case "null":
        assertAuthorKeys(input2, path2, [...authorKeys, "type", "enum", "const"]);
        node.type = inputType;
        copyAnnotations(input2, node);
        if (Object.hasOwn(input2, "enum")) {
          if (!isPlainJsonArray(input2.enum)) authorError(`${path2}.enum must be a non-empty array of scalar values`);
          node.enum = Array.from(input2.enum, (entry) => entry);
        }
        if (Object.hasOwn(input2, "const")) node.const = input2.const;
        break;
      default:
        authorError(`${path2}.type must be string/number/integer/boolean/null/array/object/json, or use oneOf`);
    }
  }
}
function compilePropertyMap(input2, path2) {
  const holder = {};
  runSchemaCompiler({ kind: "property-map", input: input2, path: path2, destination: { kind: "root", holder } });
  return holder.value ?? authorError(`${path2} did not compile`);
}
function compileValueSchema(input2, path2) {
  const holder = {};
  runSchemaCompiler({ kind: "value", input: input2, path: path2, allowRequired: false, destination: { kind: "root", holder } });
  return holder.value ?? authorError(`${path2} did not compile`);
}
function valueSchemaSpecToJsonSchema(spec) {
  const schema = compileValueSchema(spec, "schema");
  assertSupportedJsonSchema(schema);
  return schema;
}
function parameterSchemaSpecToJsonSchema(spec) {
  const compiled = compilePropertyMap(spec, "parameters");
  const schema = {
    type: "object",
    properties: compiled.properties,
    ...compiled.required === void 0 ? {} : { required: compiled.required }
  };
  assertSupportedJsonSchema(schema);
  return schema;
}
var ToolArgsError = class extends HarnessError {
  /** Individual violations in schema-walk order. */
  violations;
  constructor(violations) {
    super(`invalid arguments: ${violations.join("; ")}`, "INVALID_ARGS");
    this.name = "ToolArgsError";
    this.violations = violations;
  }
};
function defineTool(options) {
  const userExecute = options.execute;
  const userFinalizeContent = options.finalizeContent;
  const userProjectContent = options.projectContent;
  const userRender = options.output.render;
  const userPresentationMeta = options.output.presentationMeta;
  const userPresentCall = options.presentCall;
  const userPresentResult = options.presentResult;
  const userIsConcurrencySafe = options.isConcurrencySafe;
  if (options.timeoutMs !== void 0 && (!Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0)) {
    throw new Error(`defineTool(${options.name}): timeoutMs must be a positive finite number`);
  }
  const parameters = parameterSchemaSpecToJsonSchema(options.parameters);
  const outputSchema = valueSchemaSpecToJsonSchema(options.output.schema);
  const validate = (args) => validateJsonSchemaValue(parameters, args, "");
  const tool = {
    name: options.name,
    description: options.description,
    parameters,
    output: {
      schema: outputSchema,
      render(args, value) {
        return userRender(args, value);
      },
      ...userPresentationMeta !== void 0 ? {
        presentationMeta(args, value) {
          return userPresentationMeta(args, value);
        }
      } : {}
    },
    ...options.deferLoading === true ? { deferLoading: options.deferLoading } : {},
    ...options.timeoutMs !== void 0 ? { timeoutMs: options.timeoutMs } : {},
    ...options.guidance !== void 0 ? { guidance: options.guidance } : {},
    ...options.host !== void 0 ? { host: options.host } : {},
    async execute(args, exec) {
      const violations = validate(args);
      if (violations.length > 0) throw new ToolArgsError(violations);
      return userExecute(args, exec);
    }
  };
  if (userProjectContent) {
    tool.projectContent = (exec, result) => userProjectContent(exec, result);
  }
  if (userFinalizeContent) {
    tool.finalizeContent = (exec, result) => userFinalizeContent(exec, result);
  }
  if (userPresentCall) {
    tool.presentCall = (args) => {
      if (validate(args).length > 0) return void 0;
      return userPresentCall(args);
    };
  }
  if (userPresentResult) {
    tool.presentResult = (args, result) => {
      if (validate(args).length > 0) return void 0;
      return userPresentResult(args, result);
    };
  }
  if (userIsConcurrencySafe) {
    tool.isConcurrencySafe = (args) => {
      if (validate(args).length > 0) return false;
      return userIsConcurrencySafe(args);
    };
  }
  return tool;
}
function projectToolSchema(definition, detachParameters) {
  const { name: name6, description, parameters, deferLoading } = definition;
  const detached = detachParameters ? snapshotJsonValue(parameters) : parameters;
  if (detached === void 0) throw new Error(`tool "${name6}" parameters must be lossless JSON before schema projection`);
  return { name: name6, description, parameters: detached, ...deferLoading === true ? { deferLoading } : {} };
}

// third_party/dsh-tools/packages/core/tools/src/error-codes.ts
var APPROVAL_ERROR_NAME = "ApprovalError";
var APPROVAL_REJECTED = "APPROVAL_REJECTED";
var APPROVAL_CANCELLED = "APPROVAL_CANCELLED";
var APPROVAL_UNAVAILABLE = "APPROVAL_UNAVAILABLE";
var TOOL_CONTEXT_UNAVAILABLE = "TOOL_CONTEXT_UNAVAILABLE";
var HOST_UNSUPPORTED = "HOST_UNSUPPORTED";

// third_party/dsh-tools/packages/core/tools/src/contracts.ts
var RUN_CODE_NAME = "run_code";
var ToolCompositionError = class extends HarnessError {
  /**
   * @param message - names the ambiguous tool or the inclusion cycle.
   */
  constructor(message) {
    super(message, "INVALID_TOOL_COMPOSITION");
    this.name = "ToolCompositionError";
  }
};
var HostUnsupportedError = class extends HarnessError {
  /**
   * @param toolName - called tool.
   * @param host - host the call targets.
   */
  constructor(toolName, host2) {
    super(`tool "${toolName}" runs only on the local host, but this call targets host "${host2}"; switch back to the local host or use a tool that supports execution hosts`, HOST_UNSUPPORTED);
    this.toolName = toolName;
    this.host = host2;
    this.name = "HostUnsupportedError";
  }
  toolName;
  host;
};
var TOOL_ABORTED = "ABORTED";
var TOOL_ABORTED_BEFORE_DISPATCH = "ABORTED_BEFORE_DISPATCH";
var ToolNotFoundError = class extends HarnessError {
  /**
   * @param toolName - the name the caller asked for.
   * @param callable - the entries the caller can call directly, which the message
   *   lists; given when the name is a tool the caller can reach only from those
   *   entries, such as a program binding, and omitted otherwise. An empty list
   *   adds nothing to the message.
   */
  constructor(toolName, callable = []) {
    super(
      callable.length === 0 ? `unknown tool "${toolName}"` : `unknown tool "${toolName}"; tools you can call directly: ${callable.join(", ")}`,
      "UNKNOWN_TOOL"
    );
    this.name = "ToolNotFoundError";
  }
};
var ToolContextUnavailableError = class extends HarnessError {
  /**
   * @param message - names the tool and the missing context.
   * @param options - standard `cause` chaining.
   */
  constructor(message, options) {
    super(message, TOOL_CONTEXT_UNAVAILABLE, options);
    this.name = "ToolContextUnavailableError";
  }
};
var ToolOutputError = class extends HarnessError {
  /** Schema/value violations in validation order. */
  violations;
  constructor(toolName, violations) {
    super(`tool "${toolName}" returned invalid output: ${violations.join("; ")}`, "INVALID_TOOL_OUTPUT");
    this.name = "ToolOutputError";
    this.violations = violations;
  }
};

// third_party/dsh-tools/packages/core/tools/src/entries.ts
var AmbiguousCandidate = class {
  /** @param definitions - the conflicting definitions in the order the place offers them. */
  constructor(definitions) {
    this.definitions = definitions;
  }
  definitions;
};
function mergeToolCandidate(existing, definition) {
  if (existing === void 0 || existing === definition) return definition;
  const definitions = existing instanceof AmbiguousCandidate ? existing.definitions : [existing];
  return definitions.includes(definition) ? existing : new AmbiguousCandidate([...definitions, definition]);
}
function assertToolDefinition(definition) {
  const name6 = definition.name;
  const output = definition.output;
  if (output === void 0 || typeof output !== "object" || typeof output.render !== "function" || output.presentationMeta !== void 0 && typeof output.presentationMeta !== "function") {
    throw new TypeError(`tool "${name6}" must declare output { schema, render, presentationMeta? }`);
  }
  assertSupportedJsonSchema(output.schema);
  const timeoutMs = definition.timeoutMs;
  if (timeoutMs !== void 0 && (!Number.isFinite(timeoutMs) || timeoutMs <= 0)) {
    throw new TypeError(`tool "${name6}" timeoutMs must be a positive finite number`);
  }
  if (name6 === RUN_CODE_NAME) {
    throw new Error(`tool name "${RUN_CODE_NAME}" is reserved for the PTC program entry and cannot be registered or shadowed`);
  }
}
function collectToolCandidates(own, sources, scope2) {
  const candidates = /* @__PURE__ */ new Map();
  const add = (definition) => {
    candidates.set(definition.name, mergeToolCandidate(candidates.get(definition.name), definition));
  };
  for (const definition of own) add(definition);
  for (const source of sources) {
    for (const definition of source.getAll(scope2)) add(definition);
  }
  return candidates;
}
function findToolCandidate(own, sources, name6, scope2) {
  let found = own;
  for (const source of sources) {
    const definition = source.get(name6, scope2);
    if (definition !== void 0) found = mergeToolCandidate(found, definition);
  }
  return found;
}
function resolveToolCandidate(name6, candidate) {
  if (candidate instanceof AmbiguousCandidate) throw ambiguousTool(name6, candidate);
  return candidate;
}
function resolveToolCandidates(candidates) {
  const definitions = [];
  for (const [name6, candidate] of candidates) {
    if (candidate instanceof AmbiguousCandidate) throw ambiguousTool(name6, candidate);
    definitions.push(candidate);
  }
  return definitions;
}
function listToolCandidates(candidates) {
  return [...candidates.values()].flatMap((candidate) => candidate instanceof AmbiguousCandidate ? candidate.definitions : [candidate]);
}
function resolveToolList(definitions) {
  return resolveToolCandidates(collectToolCandidates(definitions, [], void 0));
}
function ambiguousTool(name6, candidate) {
  const described = candidate.definitions.map((definition) => JSON.stringify(summaryLine(definition.description))).join(", ");
  return new ToolCompositionError(`tool "${name6}" has several definitions in the scope that decides it (described as ${described}); register or include one definition per name`);
}
function summaryLine(description) {
  const line = description.split("\n", 1).join("");
  return line.length > 80 ? `${line.slice(0, 79)}\u2026` : line;
}
var ToolEntries = class {
  /** @param owner - registry label used in duplicate and cycle diagnostics. */
  constructor(owner) {
    this.owner = owner;
  }
  owner;
  own = new NamedEntries((name6) => new Error(`tool "${name6}" is already registered in ${this.owner}`));
  sources = new AnonymousEntries();
  resolving = false;
  /**
   * Add one definition.
   * @param tool - validated definition with a name unique among this registry's registrations.
   * @returns the idempotent disposer for this registration.
   * @throws Error when the name is already registered here or reserved.
   * @throws ToolCompositionError when an inclusion already offers another definition with the name.
   */
  register(tool) {
    assertToolDefinition(tool);
    return this.composed(this.own.insert(tool.name, tool), () => [tool.name]);
  }
  /**
   * Include another registry's entries.
   * @param registry - live source.
   * @returns the idempotent disposer for this inclusion.
   * @throws ToolCompositionError when this registry then offers two definitions under one of the source's names or
   * the source cycles.
   */
  include(registry) {
    return this.composed(this.sources.append(registry), () => registry.getAll().map((definition) => definition.name));
  }
  /** Resolve the names one contribution offers in the unscoped view, undoing it before rethrowing. */
  composed(undo, names) {
    try {
      this.resolve(() => {
        for (const name6 of new Set(names())) {
          resolveToolCandidate(name6, findToolCandidate(this.own.get(name6), this.sources.values(), name6, void 0));
        }
      });
    } catch (error) {
      undo();
      throw error;
    }
    return undo;
  }
  /**
   * Resolve one name.
   * @param name - tool name.
   * @param scope - viewing scope passed to included registries.
   * @returns the definition, or undefined.
   * @throws ToolCompositionError on conflicting candidates or an inclusion cycle.
   */
  get(name6, scope2) {
    return resolveToolCandidate(name6, this.resolve(() => findToolCandidate(this.own.get(name6), this.sources.values(), name6, scope2)));
  }
  /**
   * List every definition. A name with several definitions lists each of them;
   * `get()` and {@link resolveAll} report the conflict.
   * @param scope - viewing scope passed to included registries.
   * @returns definitions in registration order, then inclusion order.
   * @throws ToolCompositionError on an inclusion cycle.
   */
  getAll(scope2) {
    return listToolCandidates(this.candidates(scope2));
  }
  /**
   * List one definition per name.
   * @param scope - viewing scope passed to included registries.
   * @returns definitions in registration order, then inclusion order.
   * @throws ToolCompositionError on conflicting candidates or an inclusion cycle.
   */
  resolveAll(scope2) {
    return resolveToolCandidates(this.candidates(scope2));
  }
  candidates(scope2) {
    return this.resolve(() => collectToolCandidates([...this.own.values()], this.sources.values(), scope2));
  }
  resolve(read) {
    if (this.resolving) throw new ToolCompositionError(`tool registry inclusion cycle reaches ${this.owner}`);
    this.resolving = true;
    try {
      return read();
    } finally {
      this.resolving = false;
    }
  }
};

// third_party/dsh-tools/packages/core/tools/src/batch.ts
var DEFAULT_MAX_PARALLEL_TOOL_CALLS = 10;
async function executeToolBatch(input2, pipeline2) {
  const { calls: toolCalls, signal, agent, toolStep, maxParallelToolCalls } = input2;
  if (maxParallelToolCalls !== void 0 && (!Number.isInteger(maxParallelToolCalls) || maxParallelToolCalls < 1)) {
    throw new RangeError("maxParallelToolCalls must be a positive integer");
  }
  const settlement = new BatchSettlement(input2);
  try {
    const planned = toolCalls.map((block) => ({
      block,
      exec: {
        callId: block.id,
        name: block.name,
        arguments: parseArguments(block.arguments),
        ...agent === void 0 ? {} : { agent },
        ...toolStep === void 0 ? {} : { toolStep },
        signal
      }
    }));
    let next = 0;
    let concluded = false;
    while (next < planned.length) {
      const first = planned[next];
      const mode = pipeline2.executionMode(first.exec).kind;
      const group = mode === "parallel" ? planned.slice(next) : [first];
      const outcome = await runGroup(
        pipeline2,
        settlement,
        maxParallelToolCalls ?? DEFAULT_MAX_PARALLEL_TOOL_CALLS,
        group,
        mode,
        signal
      );
      next += outcome.consumed;
      concluded ||= outcome.concluded;
      if (outcome.aborted) {
        for (const call of planned.slice(next)) settlement.skip(call.block);
        return settlement.result(concluded);
      }
    }
    return settlement.result(concluded);
  } catch (error) {
    throw new ToolBatchExecutionError(error, settlement.result());
  }
}
function parseArguments(raw) {
  try {
    return raw ? JSON.parse(raw) : {};
  } catch (_error) {
    return raw;
  }
}
async function runGroup(pipeline2, settlement, maxParallelToolCalls, group, mode, signal) {
  const slots = group.map(() => void 0);
  const callSeqs = group.map(() => void 0);
  let nextToStart = 0;
  let committed = 0;
  let started = 0;
  let aborted = signal.aborted;
  let concluded = false;
  let schedulerFailure;
  const throwSchedulerFailure = () => {
    if (schedulerFailure !== void 0) throw schedulerFailure.error;
  };
  const commitReady = async () => {
    while (committed < group.length) {
      const slot = slots[committed];
      if (slot === void 0) break;
      const call = group[committed];
      const result = await pipeline2.complete(slot.exec, slot);
      settlement.commit(call.block, result, callSeqs[committed]);
      concluded ||= result.concludesTurn === true;
      committed++;
    }
  };
  const inFlight = /* @__PURE__ */ new Map();
  const startCall = async (index) => {
    const call = group[index];
    callSeqs[index] = settlement.start(call.block);
    started++;
    const prepared = await pipeline2.prepare(call.exec);
    throwSchedulerFailure();
    switch (prepared.kind) {
      case "dispatch": {
        const promise = pipeline2.dispatch(prepared.exec).then(
          (outcome) => {
            slots[index] = { ...outcome, exec: prepared.exec };
            return index;
          },
          (error) => {
            schedulerFailure ??= { error };
            return index;
          }
        );
        inFlight.set(index, promise);
        break;
      }
      case "post-result":
      case "final-result":
        slots[index] = prepared;
        break;
      /* v8 ignore next -- closed-union exhaustiveness guard */
      default:
        assertNever(prepared, "tool-call scheduler prepare result");
    }
  };
  const fillPool = async () => {
    while (!aborted && nextToStart < group.length && inFlight.size < maxParallelToolCalls) {
      const nextCall = group[nextToStart];
      if (nextToStart > 0 && mode === "parallel" && pipeline2.executionMode(nextCall.exec).kind !== "parallel") break;
      await startCall(nextToStart);
      nextToStart++;
      throwSchedulerFailure();
      await commitReady();
      throwSchedulerFailure();
      if (signal.aborted) aborted = true;
    }
  };
  try {
    await fillPool();
    while (inFlight.size > 0) {
      const settledIndex = await Promise.race(inFlight.values());
      inFlight.delete(settledIndex);
      throwSchedulerFailure();
      await commitReady();
      throwSchedulerFailure();
      if (signal.aborted) aborted = true;
      await fillPool();
    }
  } catch (error) {
    schedulerFailure ??= { error };
    await Promise.allSettled(inFlight.values());
    throw schedulerFailure.error;
  }
  if (aborted) {
    for (const call of group.slice(started)) settlement.skip(call.block);
    return { consumed: group.length, aborted: true, concluded };
  }
  if (committed !== started) throw new Error("tool-call scheduler: uncommitted settled calls");
  return { consumed: started, aborted: false, concluded };
}
var BatchSettlement = class {
  constructor(input2) {
    this.input = input2;
  }
  input;
  results = [];
  contexts = [];
  start(block) {
    if (this.input.log === void 0) return void 0;
    const { agent, log: { turn, step } } = this.input;
    return agent.session.append("tool/call", {
      turn,
      step,
      callId: block.id,
      name: block.name,
      arguments: block.arguments
    }).seq;
  }
  commit(block, result, callSeq) {
    if (this.input.log !== void 0) {
      const { agent, log: { turn, step } } = this.input;
      agent.session.append("tool/result", {
        turn,
        step,
        message: createToolResultMessage({ callId: block.id, content: result.content, isError: result.isError }),
        ...result.error?.info ? { error: result.error.info } : {},
        ...result.meta !== void 0 ? { meta: result.meta } : {}
      }, {
        surfaceOp: "append",
        // oxlint-disable-next-line typescript/no-non-null-assertion -- start records a call seq whenever this batch logs results
        sourceEventSeqs: [callSeq]
      });
    }
    this.results.push({ callId: block.id, result });
    this.contexts.push(...result.additionalContexts ?? []);
  }
  skip(block) {
    this.commit(block, {
      content: [{ type: "text", text: "Error: tool call aborted before dispatch" }],
      isError: true,
      error: {
        message: "tool call aborted before dispatch",
        info: { name: "AbortError", code: TOOL_ABORTED_BEFORE_DISPATCH }
      }
    }, this.start(block));
  }
  result(concluded = this.results.some(({ result }) => result.concludesTurn === true)) {
    return { results: this.results, additionalContexts: this.contexts, concluded };
  }
};

// third_party/dsh-tools/packages/core/tools/src/native-registry.ts
var NativeToolRegistry = class {
  entries;
  /** @param label - registry name used in duplicate and cycle diagnostics. */
  constructor(label = "a native tool registry") {
    this.entries = new ToolEntries(label);
  }
  register(tool) {
    return this.entries.register(tool);
  }
  include(registry) {
    return this.entries.include(registry);
  }
  get(name6, scope2) {
    return this.entries.get(name6, scope2);
  }
  getAll(scope2) {
    return this.entries.getAll(scope2);
  }
};

// third_party/dsh-tools/packages/core/tools/src/pipeline.ts
var ToolExecutionPipeline = class {
  /**
   * @param ctx - registry context owning policy events and approval lookup.
   * @param source - registry lookup and refusals for every call this pipeline runs.
   */
  constructor(ctx2, source) {
    this.ctx = ctx2;
    this.source = source;
    this.tools = ctx2.tools;
  }
  ctx;
  source;
  tools;
  resolveExecution(exec) {
    return this.source.get(exec.name, exec.agent, exec.toolStep);
  }
  /**
   * Run one source lookup or refusal for a call being prepared or dispatched.
   * A composition failure, such as two definitions that appear under the
   * call's name during a step, is logged once with its message, and the call
   * fails with a message the model can act on.
   * @param call - name, call id, and Agent of the call the lookup serves.
   * @param lookup - source lookup or refusal.
   * @returns the lookup result.
   * @throws ToolCompositionError with the model-facing message when the lookup meets a composition failure.
   */
  lookup(call, lookup) {
    try {
      return lookup();
    } catch (error) {
      if (!(error instanceof ToolCompositionError)) throw error;
      const caller = call.agent === void 0 ? "" : ` from Agent ${call.agent.id}`;
      this.ctx.logger.warn(`tool "${call.name}" (call ${call.callId}${caller}) cannot run: ${error.message}`);
      throw new ToolCompositionError(`tool "${call.name}" cannot run because it is misconfigured in this environment; do not retry it; use another tool or tell the user`);
    }
  }
  /**
   * The definition prepare captured for one call, while the source still offers exactly it; checked as dispatch starts.
   * @throws ToolNotFoundError when prepare captured none or the source now resolves another definition or none.
   * @throws ToolCompositionError when the lookup meets a composition failure.
   */
  capturedDefinition(exec) {
    const definition = this.dispatchedDefinition(exec);
    if (this.lookup(exec, () => this.resolveExecution(exec)) !== definition) throw new ToolNotFoundError(exec.name);
    return definition;
  }
  /**
   * The definition whose output contract a dispatched call's result follows. A
   * call that started keeps it even if its source withdraws the tool meanwhile.
   * @throws ToolNotFoundError when prepare captured no definition.
   */
  dispatchedDefinition(exec) {
    const definition = exec.definition;
    if (definition === void 0) throw new ToolNotFoundError(exec.name);
    return definition;
  }
  /** Context deferred by a running tool body, keyed by its scheduler-owned execution. */
  deferredContexts = /* @__PURE__ */ new WeakMap();
  /** Executions whose tool body declared the current turn complete. */
  concludingExecutions = /* @__PURE__ */ new WeakSet();
  /** Original caller cancellation, kept outside the wrapper-mutable execution object. */
  cancellationStates = /* @__PURE__ */ new WeakMap();
  /** Definition-owned final content transform snapshotted before policy begins. */
  contentFinalizers = /* @__PURE__ */ new WeakMap();
  /** Execution-prepared content installed before post-execute policy. */
  contentProjectors = /* @__PURE__ */ new WeakMap();
  /**
   * Classify a pending call through the caller's visible tool definition. Only
   * an exact `true` is parallel; unknown, hidden, undeclared, invalid, or
   * throwing classifiers are exclusive, and so is a call whose lookup throws,
   * which preparation then fails alone.
   * @param exec - call name, parsed arguments, and optional agent scope.
   * @returns the fail-closed scheduling mode.
   */
  executionMode(exec) {
    try {
      const tool = this.resolveExecution(exec);
      if (!tool?.isConcurrencySafe) return { kind: "exclusive" };
      const concurrencySafe = tool.isConcurrencySafe(exec.arguments);
      return concurrencySafe === true ? { kind: "parallel" } : { kind: "exclusive" };
    } catch {
      return { kind: "exclusive" };
    }
  }
  createExecution(exec) {
    const deferredContexts = [];
    const token = createExecutionToken();
    const callId = exec.callId;
    const rootCallId = exec.rootCallId ?? callId;
    const name6 = exec.name;
    const agent = exec.agent;
    const parent = exec.parent;
    const signal = exec.signal;
    let visible;
    let refusal;
    try {
      const call = { name: name6, callId, ...agent !== void 0 ? { agent } : {} };
      visible = this.lookup(call, () => this.source.get(name6, agent, exec.toolStep));
      const rejection = this.lookup(call, () => this.source.reject?.(exec));
      if (rejection !== void 0) refusal = { error: rejection };
    } catch (error) {
      refusal = { error };
    }
    if (refusal !== void 0) visible = void 0;
    let capturedFinalizer = visible?.finalizeContent?.bind(visible);
    const capturedProjector = visible?.projectContent?.bind(visible);
    let args;
    try {
      const detached = snapshotJsonValue(exec.arguments);
      if (detached === void 0) {
        throw new TypeError("tool execution arguments must be losslessly JSON-serializable");
      }
      args = { value: deepFreeze(detached) };
    } catch (error) {
      args = { error };
    }
    let host2;
    if (visible !== void 0 && "value" in args) {
      try {
        host2 = this.resolveCallHost({
          callId,
          rootCallId,
          name: name6,
          signal,
          arguments: args.value,
          ...agent !== void 0 ? { agent } : {},
          ...exec.toolStep !== void 0 ? { toolStep: exec.toolStep } : {},
          ...parent !== void 0 ? { parent } : {}
        }, visible);
      } catch (error) {
        refusal = { error };
        visible = void 0;
        capturedFinalizer = void 0;
      }
    }
    const concludingExecutions = this.concludingExecutions;
    const base = {
      token,
      callId,
      rootCallId,
      name: name6,
      signal,
      ...agent !== void 0 ? { agent } : {},
      ...exec.toolStep !== void 0 ? { toolStep: exec.toolStep } : {},
      ...visible !== void 0 ? { definition: visible } : {},
      ...parent !== void 0 ? { parent } : {},
      ...exec.schema !== void 0 ? { schema: exec.schema } : {},
      ...host2 !== void 0 ? { host: host2 } : {},
      deferContext(context) {
        deferredContexts.push(context);
      },
      concludeTurn() {
        concludingExecutions.add(this);
      }
    };
    if ("error" in args) {
      const execution2 = { ...base, arguments: void 0 };
      this.contentFinalizers.set(execution2, capturedFinalizer);
      return { kind: "final-result", exec: execution2, result: toolErrorResult(args.error) };
    }
    const execution = { ...base, arguments: args.value };
    this.deferredContexts.set(execution, deferredContexts);
    this.contentFinalizers.set(execution, capturedFinalizer);
    this.cancellationStates.set(execution, {
      callerSignal: signal,
      bodyInvoked: false
    });
    if (refusal !== void 0) {
      const result = signal.aborted ? toolAbortedBeforeDispatchResult() : toolErrorResult(refusal.error);
      return { kind: "final-result", exec: execution, result };
    }
    this.contentProjectors.set(execution, capturedProjector);
    return { kind: "ready", exec: execution };
  }
  /**
   * The target one call runs on: none for an `'explicit'` or `'independent'`
   * tool; otherwise a program call inherits the target its enclosing execution
   * was prepared with, and a root call asks its definition. The definition must
   * support it.
   * @param exec - the call with its snapshotted arguments.
   * @param definition - the definition the call resolved.
   * @returns the target, or undefined for the local host.
   * @throws HostUnsupportedError when the definition does not support the host.
   */
  resolveCallHost(exec, definition) {
    if (definition.host === "explicit" || definition.host === "independent") return void 0;
    const host2 = exec.parent === void 0 ? definition.resolveHost?.(exec.arguments, exec) : exec.parent.host;
    if (host2 !== void 0 && definition.host !== "bound") {
      throw new HostUnsupportedError(definition.name, host2.id);
    }
    return host2;
  }
  /**
   * Snapshot input, assign its correlation token, settle a call the source
   * refuses, and run ordered pre-execute policy and guards for the others.
   * A refused call reaches no policy, approval, guard, or execution wrapper.
   * Cancellation skips a body that has not started and takes precedence over
   * a refusal.
   * @param input - the caller-supplied execution input.
   * @returns the prepared execution plus the next scheduler stage.
   */
  async prepare(input2) {
    const created = this.createExecution(input2);
    if (created.kind !== "ready") return created;
    const exec = created.exec;
    if (this.callerCancelled(exec)) {
      return { kind: "final-result", exec, result: toolAbortedBeforeDispatchResult() };
    }
    try {
      const carrier = scopeTarget(this.tools, exec.agent);
      const gate = await this.ctx.waterfall(
        carrier,
        "tools/pre-execute",
        exec,
        () => Promise.resolve({ kind: "allow" })
      );
      const askResolution = gate.kind === "ask" ? await this.serviceAsk(exec, gate) : { decision: gate, approvalCancelled: false };
      const { decision } = askResolution;
      if (this.callerCancelled(exec) && askResolution.approvalCancelled) {
        return { kind: "post-result", exec, result: toolAbortedBeforeDispatchResult() };
      }
      if (decision.kind === "cancel") {
        return { kind: "post-result", exec, result: toolAbortedBeforeDispatchResult() };
      }
      const denial = decision.kind === "allow" ? this.tools.checkGuards(exec) : decision;
      if (denial !== void 0) {
        const { reason: denialReason, info: denialInfo } = denial;
        return {
          kind: "post-result",
          exec,
          result: this.materializeFinalResult({
            content: [{ type: "text", text: `Error: ${denialReason}` }],
            isError: true,
            error: { message: denialReason, ...denialInfo === void 0 ? {} : { info: denialInfo } }
          })
        };
      }
      if (this.callerCancelled(exec)) {
        return { kind: "post-result", exec, result: toolAbortedBeforeDispatchResult() };
      }
      return { kind: "dispatch", exec };
    } catch (error) {
      return { kind: "final-result", exec, result: toolErrorResult(error) };
    }
  }
  /** Whether the original caller signal is currently aborted. */
  callerCancelled(exec) {
    const state2 = this.cancellationStates.get(exec);
    if (state2 === void 0) throw new Error("tool registry scheduler invariant violated: missing cancellation state");
    return state2.callerSignal.aborted;
  }
  /** Canonical cancellation outcome selected by whether the tool body started. */
  cancellationResult(exec, prior) {
    const state2 = this.cancellationStates.get(exec);
    if (state2 === void 0) throw new Error("tool registry scheduler invariant violated: missing cancellation state");
    return state2.bodyInvoked ? toolAbortedResult(prior) : toolAbortedBeforeDispatchResult(prior);
  }
  /**
   * Dispatch the registered body with the original caller signal fused back
   * into any around-wrapper replacement. Cancellation never abandons the body:
   * a started promise reaches quiescence before its outcome becomes `ABORTED`.
   * After cancellation, a thrown signal reason or an `Error` named
   * `AbortError` without `HarnessError` identity keeps its message, or the
   * canonical abort message for a messageless reason object, and gains the
   * `ABORTED` identity, whichever operation inside the body aborted; a
   * thrown `HarnessError` and any other failure stay unchanged.
   */
  async dispatchToolBody(exec) {
    const state2 = this.cancellationStates.get(exec);
    if (state2 === void 0) throw new Error("tool registry scheduler invariant violated: missing cancellation state");
    const wrapperSignal = exec.signal;
    const fused = fuseToolSignals(state2.callerSignal, wrapperSignal);
    const signal = fused.signal;
    if (isAborted(signal)) {
      fused.dispose();
      return toolAbortedBeforeDispatchResult();
    }
    exec.signal = signal;
    try {
      const tool = this.capturedDefinition(exec);
      state2.bodyInvoked = true;
      const returned = await tool.execute(exec.arguments, exec);
      const result = this.createSuccessResult(exec, tool, returned);
      return isAborted(signal) ? toolAbortedResult(result) : result;
    } catch (error) {
      return isAborted(signal) && isUnclassifiedCancellation(error, signal) ? cancellationErrorResult(error, true) : toolErrorResult(error);
    } finally {
      fused.dispose();
      exec.signal = wrapperSignal;
    }
  }
  /**
   * Run around-dispatch and the tool body. Tool and unknown-tool failures still
   * receive post-execute; pipeline failures are already final. Started bodies
   * drain on cancellation before a successful outcome becomes `ABORTED`. After
   * caller cancellation, a wrapper that throws the caller signal's reason or an
   * `Error` named `AbortError` without `HarnessError` identity keeps its message,
   * or the canonical abort message for a messageless reason object, and gains
   * `ABORTED`, or `ABORTED_BEFORE_DISPATCH` when the body never started; a
   * wrapper's `HarnessError` and other failures stay unchanged.
   * @param exec - the execution returned by this pipeline's prepare stage.
   * @returns whether the result still needs post-execute.
   */
  async dispatch(exec) {
    try {
      const mutableExec = exec;
      const carrier = scopeTarget(this.tools, exec.agent);
      const result = await this.ctx.waterfall(
        carrier,
        "tools/execute",
        mutableExec,
        () => this.dispatchToolBody(mutableExec)
      );
      const normalized = this.normalizeDispatchResult(exec, result);
      const deferredContexts = this.deferredContexts.get(exec);
      if (deferredContexts === void 0) throw new Error("tool registry scheduler invariant violated: unprepared execution");
      const resultWithDeferredContexts = deferredContexts.length === 0 ? normalized : this.markCanonical(exec, {
        ...normalized,
        additionalContexts: [
          ...deferredContexts,
          ...normalized.additionalContexts ?? []
        ]
      });
      return {
        kind: "post-result",
        result: this.callerCancelled(exec) && !resultWithDeferredContexts.isError ? this.cancellationResult(exec, resultWithDeferredContexts) : resultWithDeferredContexts
      };
    } catch (error) {
      return { kind: "final-result", result: this.wrapperFailureResult(exec, error) };
    }
  }
  /** Classify a failure thrown around dispatch; see {@link dispatch}. */
  wrapperFailureResult(exec, error) {
    const state2 = this.cancellationStates.get(exec);
    if (state2 === void 0) throw new Error("tool registry scheduler invariant violated: missing cancellation state");
    if (!isAborted(state2.callerSignal) || !isUnclassifiedCancellation(error, state2.callerSignal)) return toolErrorResult(error);
    return cancellationErrorResult(error, state2.bodyInvoked);
  }
  /**
   * Run post-execute when required, apply definition-owned content finalization,
   * and publish the lossless, frozen result. Policy and finalization failures
   * become error results. Cancellation replaces a successful outcome before
   * final materialization; tool-owned errors remain intact.
   * @param exec - the execution returned by this pipeline's prepare stage.
   * @param outcome - the preparation or dispatch result awaiting completion.
   * @returns the same materialized result delivered to final observers.
   */
  async complete(exec, outcome) {
    switch (outcome.kind) {
      case "final-result":
        return this.finish(exec, outcome.result);
      case "post-result":
        break;
      /* v8 ignore next -- closed-union exhaustiveness guard */
      default:
        return assertNever(outcome, "scheduled tool outcome");
    }
    const { result } = outcome;
    try {
      const project = this.contentProjectors.get(exec);
      this.contentProjectors.delete(exec);
      const content = project?.(exec, result);
      const projected = content === void 0 ? result : this.markCanonical(exec, this.materializeFinalResult({ ...result, content }));
      const postResult = await this.postExecute(exec, projected);
      return this.finish(
        exec,
        this.callerCancelled(exec) && !postResult.isError ? this.cancellationResult(exec, postResult) : postResult
      );
    } catch (error) {
      return this.finish(exec, toolErrorResult(error));
    }
  }
  /**
   * Materialize the candidate, apply definition-owned content finalization,
   * then materialize and notify the authoritative result.
   * @param exec - the prepared execution.
   * @param result - final result.
   * @returns the materialized final result.
   * @internal
   */
  finish(exec, result) {
    let materializedResult;
    try {
      materializedResult = this.materializeFinalResult(result);
    } catch (error) {
      materializedResult = this.materializeFinalResult(toolErrorResult(error));
    }
    let finalResult;
    try {
      finalResult = this.materializeFinalResult(this.applyFinalContent(exec, materializedResult));
    } catch (error) {
      finalResult = this.materializeFinalResult(toolErrorResult(error));
    }
    this.notifyResult(exec, finalResult);
    return finalResult;
  }
  /** Apply the snapshotted tool-owned content transform without exposing other result fields. */
  applyFinalContent(exec, result) {
    const finalizeContent = this.contentFinalizers.get(exec);
    if (finalizeContent === void 0) return result;
    const content = finalizeContent(exec, result);
    return content === void 0 ? result : { ...result, content };
  }
  /** Notify observers without exposing a mutation or error channel into the outcome. */
  notifyResult(exec, result) {
    Object.freeze(exec);
    const { name: toolName, callId } = exec;
    const reportFailure = (error) => {
      this.ctx.logger.warn(`tool "${toolName}" (${callId}): tools/result observer failed: ${errorMessage(error)}`);
    };
    const callbacks = this.ctx.events.dispatch("emit", [
      scopeTarget(this.tools, exec.agent),
      "tools/result",
      exec,
      result
    ]);
    for (const callback of callbacks) {
      try {
        const returned = callback(exec, result);
        void Promise.resolve(returned).catch(reportFailure);
      } catch (error) {
        reportFailure(error);
      }
    }
  }
  /**
   * Resolve an `ask` decision to allow/deny through the approval seam. The
   * seam is consumed opportunistically with `ctx.get('approval')` — a
   * deployment that composes no ApprovalService keeps the historical degrade
   * to deny, and an unmount mid-session degrades the same way on the next ask.
   * An agent-less execution also degrades: without an agent there is no
   * session to audit to and no UI to route to. Otherwise the outcome maps
   * one-to-one — `allowed-once` proceeds; the three non-grants deny with
   * distinct reasons so the model can tell a human "no" from an absent
   * approval channel. Every denial carries `ApprovalError` with
   * `APPROVAL_REJECTED`, `APPROVAL_CANCELLED`, or `APPROVAL_UNAVAILABLE`.
   */
  async serviceAsk(exec, ask) {
    const approval = this.ctx.get("approval");
    if (approval === void 0) {
      return {
        decision: approvalDenial(ask.reason ?? `tool "${exec.name}" requires approval (not yet supported)`, APPROVAL_UNAVAILABLE),
        approvalCancelled: false
      };
    }
    if (exec.agent === void 0) {
      return {
        decision: approvalDenial(`tool "${exec.name}" requires approval, but the call has no agent to route it through`, APPROVAL_UNAVAILABLE),
        approvalCancelled: false
      };
    }
    const outcome = await approval.request({
      agent: exec.agent,
      toolName: exec.name,
      callId: exec.callId,
      ...ask.reason !== void 0 ? { reason: ask.reason } : {},
      ...ask.displayReason !== void 0 ? { displayReason: ask.displayReason } : {},
      signal: exec.signal
    });
    switch (outcome) {
      case "allowed-once":
        return { decision: { kind: "allow" }, approvalCancelled: false };
      case "rejected":
        return {
          decision: approvalDenial(`the user rejected tool "${exec.name}"`, APPROVAL_REJECTED),
          approvalCancelled: false
        };
      case "cancelled":
        return {
          decision: approvalDenial(`approval for tool "${exec.name}" was cancelled`, APPROVAL_CANCELLED),
          approvalCancelled: true
        };
      case "unavailable":
        return {
          decision: approvalDenial(`tool "${exec.name}" requires approval, but no approval channel is available`, APPROVAL_UNAVAILABLE),
          approvalCancelled: false
        };
      default:
        return assertNever(outcome, "ApprovalOutcome");
    }
  }
  /**
   * Run the `tools/post-execute` waterfall over a dispatched `result` and apply
   * its {@link PostToolDecision}: `accept` keeps the call successful (replacing
   * `content` when given), `block` turns it into an `isError` whose content is
   * the corrective `feedback`. Either decision may attach `additionalContexts`,
   * which are ferried on the returned result for the loop's active-batch FIFO.
   * Context deferred by the tool body survives an accepted result but is
   * discarded when the outer call is blocked; a block exposes only context the
   * blocking decision explicitly supplied.
   * Runs inside `execute`'s outer try/catch (a throwing listener → isError).
   */
  async postExecute(exec, result) {
    const decision = await this.ctx.waterfall(
      scopeTarget(this.tools, exec.agent),
      "tools/post-execute",
      exec,
      result,
      () => Promise.resolve({ kind: "accept" })
    );
    const decisionContexts = decision.additionalContexts ?? [];
    if (decision.kind === "block") {
      const message = failureMessageFromContent(decision.feedback);
      return this.markCanonical(exec, {
        content: decision.feedback,
        isError: true,
        error: { message, ...decision.info === void 0 ? {} : { info: decision.info } },
        ...decisionContexts.length > 0 ? { additionalContexts: decisionContexts } : {}
      });
    }
    if (Object.hasOwn(decision, "content") && Object.hasOwn(decision, "value")) {
      throw new TypeError("tools/post-execute accept decision cannot replace both value and content");
    }
    const additionalContexts = [
      ...result.additionalContexts ?? [],
      ...decisionContexts
    ];
    if (Object.hasOwn(decision, "value")) {
      if (result.isError) {
        throw new TypeError("tools/post-execute cannot replace the value of a failed result");
      }
      const replaced = this.createSuccessResult(exec, this.dispatchedDefinition(exec), decision.value);
      return this.markCanonical(exec, {
        ...replaced,
        ...additionalContexts.length > 0 ? { additionalContexts } : {}
      });
    }
    return this.markCanonical(exec, {
      ...result,
      ...decision.content !== void 0 ? { content: decision.content } : {},
      ...additionalContexts.length > 0 ? { additionalContexts } : {}
    });
  }
  /** Registry-normalized results and the exact dispatch that validated each value. */
  canonicalResults = /* @__PURE__ */ new WeakMap();
  /** Mark one registry-normalized result as canonical only for its owning dispatch. */
  markCanonical(exec, result) {
    this.canonicalResults.set(result, exec.token);
    return result;
  }
  /** Snapshot, validate, render, and optionally project one successful body value. */
  createSuccessResult(exec, tool, candidate) {
    const detached = snapshotToolValue(tool.name, candidate);
    const violations = validateJsonSchemaValue(tool.output.schema, detached, "value");
    if (violations.length > 0) throw new ToolOutputError(tool.name, violations);
    const value = deepFreeze(detached);
    let rendered;
    try {
      rendered = tool.output.render(exec.arguments, value);
    } catch (error) {
      throw projectionError(tool.name, "render", error);
    }
    const content = snapshotProjection(tool.name, "render", rendered);
    let meta;
    if (tool.output.presentationMeta !== void 0) {
      let projected;
      try {
        projected = tool.output.presentationMeta(exec.arguments, value);
      } catch (error) {
        throw projectionError(tool.name, "presentationMeta", error);
      }
      meta = snapshotProjection(tool.name, "presentationMeta", projected);
    }
    const concludesTurn = this.concludingExecutions.has(exec);
    return this.markCanonical(exec, this.materializeFinalResult({
      isError: false,
      value,
      content,
      ...meta !== void 0 ? { meta } : {},
      ...concludesTurn ? { concludesTurn: true } : {}
    }));
  }
  /** Normalize an around-dispatch wrapper's authored result through the owning output contract. */
  normalizeDispatchResult(exec, result) {
    if (this.canonicalResults.get(result) === exec.token) return result;
    if (result.isError) {
      return this.markCanonical(exec, {
        isError: true,
        error: result.error,
        content: result.content,
        ...result.meta !== void 0 ? { meta: result.meta } : {},
        ...result.additionalContexts !== void 0 ? { additionalContexts: result.additionalContexts } : {}
      });
    }
    const normalized = this.createSuccessResult(exec, this.dispatchedDefinition(exec), result.value);
    return this.markCanonical(exec, {
      ...normalized,
      ...result.additionalContexts !== void 0 ? { additionalContexts: result.additionalContexts } : {}
    });
  }
  /** Materialize the authoritative commit outcome once, immediately before `tools/result`. */
  materializeFinalResult(result) {
    const presentation = {
      content: result.content,
      ...result.meta !== void 0 ? { meta: result.meta } : {},
      ...result.additionalContexts !== void 0 ? { additionalContexts: result.additionalContexts } : {}
    };
    if (result.isError) {
      return materializePresentation({ isError: true, error: result.error, ...presentation });
    }
    const detached = materializePresentation({
      isError: false,
      ...presentation,
      ...result.concludesTurn === true ? { concludesTurn: true } : {}
    });
    return deepFreeze({ ...detached, value: result.value });
  }
};
function projectionError(toolName, projector, error) {
  return new ToolOutputError(toolName, [`output.${projector} failed: ${errorMessage(error)}`]);
}
function snapshotProjection(toolName, projector, candidate) {
  try {
    const detached = snapshotJsonValue(candidate);
    if (detached === void 0) {
      throw new ToolOutputError(toolName, [`output.${projector} returned non-lossless JSON`]);
    }
    return detached;
  } catch (error) {
    if (error instanceof ToolOutputError) throw error;
    throw projectionError(toolName, projector, error);
  }
}
function snapshotToolValue(toolName, candidate) {
  try {
    const detached = snapshotJsonValue(candidate);
    if (detached === void 0) throw new ToolOutputError(toolName, ["value is not lossless JSON"]);
    return detached;
  } catch (error) {
    if (error instanceof ToolOutputError) throw error;
    throw new ToolOutputError(toolName, [`value snapshot failed: ${errorMessage(error)}`]);
  }
}
function failureMessageFromContent(content) {
  const text3 = content.map((block) => block.type === "text" ? block.text : `[${block.type} content]`).join("\n");
  return text3.length > 0 ? text3 : "tool result blocked by post-execute policy";
}
function materializePresentation(candidate) {
  const detached = snapshotJsonValue(candidate);
  if (detached === void 0) {
    throw new TypeError("tool result must be losslessly JSON-serializable");
  }
  return deepFreeze(detached);
}
function errorInfo(error) {
  try {
    return error instanceof HarnessError ? { name: error.name, code: error.code } : void 0;
  } catch {
    return void 0;
  }
}
function approvalDenial(reason, code) {
  return { kind: "deny", reason, info: { name: APPROVAL_ERROR_NAME, code } };
}
function isUnclassifiedCancellation(error, signal) {
  if (errorInfo(error) !== void 0) return false;
  try {
    return error === signal.reason || error instanceof Error && error.name === "AbortError";
  } catch {
    return false;
  }
}
function cancellationErrorResult(error, bodyInvoked) {
  if (isMessagelessObject(error)) return bodyInvoked ? toolAbortedResult() : toolAbortedBeforeDispatchResult();
  return toolErrorResult(error, { name: "AbortError", code: bodyInvoked ? TOOL_ABORTED : TOOL_ABORTED_BEFORE_DISPATCH });
}
function isMessagelessObject(error) {
  try {
    return typeof error === "object" && error !== null && !(error instanceof Error) && !("message" in error && typeof error.message === "string");
  } catch {
    return false;
  }
}
function createExecutionToken() {
  return /* @__PURE__ */ Symbol("dsh.tool.execution");
}
function toolErrorResult(error, info = errorInfo(error)) {
  const message = errorMessage(error);
  return {
    content: [{ type: "text", text: `Error: ${message}` }],
    isError: true,
    error: { message, ...info ? { info } : {} }
  };
}
function isAborted(signal) {
  return signal.aborted;
}
function fuseToolSignals(caller, wrapper) {
  if (caller === wrapper) return { signal: caller, dispose() {
  } };
  const controller = new AbortController();
  let listening = false;
  const dispose = () => {
    if (!listening) return;
    listening = false;
    caller.removeEventListener("abort", abortFromCaller);
    wrapper.removeEventListener("abort", abortFromWrapper);
  };
  const abortFrom = (source) => {
    const reason = source.reason;
    controller.abort(reason);
    dispose();
  };
  const abortFromCaller = () => {
    abortFrom(caller);
  };
  const abortFromWrapper = () => {
    abortFrom(wrapper);
  };
  if (wrapper.aborted) abortFromWrapper();
  else if (caller.aborted) abortFromCaller();
  else {
    listening = true;
    caller.addEventListener("abort", abortFromCaller, { once: true });
    wrapper.addEventListener("abort", abortFromWrapper, { once: true });
  }
  return { signal: controller.signal, dispose };
}
function toolAbortedResult(prior) {
  const additionalContexts = prior?.additionalContexts ?? [];
  return {
    content: [{ type: "text", text: "Error: tool call aborted" }],
    isError: true,
    error: {
      message: "tool call aborted",
      info: { name: "AbortError", code: TOOL_ABORTED }
    },
    ...additionalContexts.length > 0 ? { additionalContexts } : {}
  };
}
function toolAbortedBeforeDispatchResult(prior) {
  const additionalContexts = prior?.additionalContexts ?? [];
  return {
    content: [{ type: "text", text: "Error: tool call aborted before dispatch" }],
    isError: true,
    error: {
      message: "tool call aborted before dispatch",
      info: { name: "AbortError", code: TOOL_ABORTED_BEFORE_DISPATCH }
    },
    ...additionalContexts.length > 0 ? { additionalContexts } : {}
  };
}

// third_party/dsh-tools/packages/core/tools/src/index.ts
var ToolLayer = class {
  tools;
  includes = new AnonymousEntries();
  restrictions = new AnonymousEntries();
  constructor(scope2) {
    this.tools = new NamedEntries((name6) => new Error(scope2 === void 0 ? `tool "${name6}" is already registered (for a per-agent variant, register through that agent's \`agent.ctx\` instead)` : `tool "${name6}" is already registered in this scope`));
  }
  /** Whether every contribution table in this layer is empty. */
  isEmpty() {
    return this.tools.isEmpty() && this.includes.isEmpty() && this.restrictions.isEmpty();
  }
  /** Whether every compiled restriction in this layer admits an inherited tool name. */
  admits(name6) {
    for (const filter of this.restrictions.values()) {
      if (filter.allow !== void 0 && !filter.allow.has(name6) || filter.deny !== void 0 && filter.deny.has(name6)) return false;
    }
    return true;
  }
  /** Registrations, then included entries, as the viewing scope resolves them. */
  candidates(scope2) {
    return collectToolCandidates(this.tools.values(), this.includes.values(), scope2);
  }
  /** The registration or included entry with one name, as the viewing scope resolves it. */
  candidate(name6, scope2) {
    return findToolCandidate(this.tools.get(name6), this.includes.values(), name6, scope2);
  }
  /** Every name this layer can offer: registrations plus each inclusion's unscoped entries. */
  names() {
    return [...this.tools.keys(), ...[...this.includes.values()].flatMap((source) => source.getAll().map((tool) => tool.name))];
  }
};
var GuardLayer = class {
  guards = new AnonymousEntries();
  isEmpty() {
    return this.guards.isEmpty();
  }
};
var ToolsService = class extends cordis_exports.Service {
  static inject = ["systemPrompt"];
  static Config = z4.object({
    mode: z4.never().description("Removed. Mount a native or PTC root tool registry instead."),
    maxParallelSubCalls: z4.never().description("Moved to the PTC tool registry configuration.")
  });
  /** Emit `tools/change` from this service's own context, which outlives a caller that unloads. */
  notifyChange = () => {
    this.ctx.emit("tools/change");
  };
  layers = new ScopedLayers((scope2) => new ToolLayer(scope2), this.notifyChange);
  /** Root selections by scope key; ended scopes release theirs, while an unloaded selection stays recorded. */
  roots = /* @__PURE__ */ new WeakMap();
  /** The `roots` key of the unscoped selection, which serves every scope without its own. */
  unscoped = {};
  /** Host registries by scope key, keyed like `roots`. */
  hosts = /* @__PURE__ */ new WeakMap();
  guards = new ScopedLayers(() => new GuardLayer(), () => {
  });
  viewing = false;
  /** Whether `ctx.tools` is calling into a root, which must not read `ctx.tools`. */
  callingRoot = false;
  /** Roots that already include the registrations, which serve every scope that selects them. */
  includedRoots = /* @__PURE__ */ new WeakSet();
  /** Registered tools with guidance by section name; their registrations render the shared section. */
  guidanceTools = /* @__PURE__ */ new Map();
  /** The registrations each scope sees, which every selected root includes. */
  registrations = {
    get: (name6, scope2) => this.registered(name6, scope2),
    getAll: (scope2) => listToolCandidates(this.visible(scope2))
  };
  constructor(ctx2) {
    super(ctx2, "tools");
    ctx2.systemPrompt.tools(({ scope: scope2, toolStep }) => {
      const declared = toolStep !== void 0 && toolStep.agent === scope2 ? toolStep.declarations : this.getAll(scope2);
      return {
        schemas: declared.map((definition) => projectToolSchema(definition, false)),
        knownNames: [.../* @__PURE__ */ new Set([...declared.map((definition) => definition.name), ...this.names(scope2).known])]
      };
    });
  }
  /**
   * Register in the calling scope. The tool reaches the root the scope
   * selects and the roots its descendant scopes select: a native root offers
   * it as an entry, a PTC root binds it in programs. Nearer scopes shadow
   * farther ones; duplicates within one scope, a name an inclusion in the
   * scope already offers, and the reserved `run_code` name fail. A tool's
   * `guidance` registers its system prompt section in the same effect; the
   * section renders while the viewing scope's registrations resolve the tool.
   * @param tool - tool schema, execution, and optional finalization, presentation, or guidance.
   * @returns the exact disposer that unregisters the tool and its guidance.
   * @throws ToolCompositionError when the scope's inclusions already offer another definition with the name.
   */
  register(tool) {
    assertToolDefinition(tool);
    this.read(() => {
      const offered = findToolCandidate(void 0, this.ownLayer()?.includes.values() ?? [], tool.name, void 0);
      if (offered !== void 0) resolveToolCandidate(tool.name, mergeToolCandidate(offered, tool));
    });
    const guidance = tool.guidance;
    if (guidance === void 0) {
      return this.layers.effect(this.ctx, (layer) => layer.tools.insert(tool.name, tool), { label: "tools.register()" });
    }
    const section = guidance.section ?? `tool:${tool.name}`;
    return this.ctx.effect(function* () {
      yield this.layers.effect(this.ctx, (layer) => layer.tools.insert(tool.name, tool), { label: "tools.register()" });
      const tools = this.guidanceTools.get(section) ?? [];
      this.guidanceTools.set(section, tools);
      tools.push(tool);
      yield () => {
        tools.splice(tools.indexOf(tool), 1);
        if (tools.length === 0) this.guidanceTools.delete(section);
      };
      yield this.ctx.systemPrompt.section({
        name: section,
        order: this.ctx.systemPrompt.getSectionOrder(guidance.order),
        interpolate: false,
        ...guidance.retirement === void 0 ? {} : { retirement: guidance.retirement },
        text: (context) => this.guidanceText(tools, guidance, context)
      });
    }.bind(this), "tools.register()");
  }
  /**
   * Render a guidance section for the viewing scope.
   * @param tools - the tools that share the section.
   * @param guidance - guidance of the registration the system prompt renders.
   * @param context - the assembly context, whose scope views the tools.
   * @returns the section text, or empty text when the scope's registrations resolve none of the tools.
   * @throws ToolCompositionError when the deciding scope offers several definitions under one of the names.
   */
  guidanceText(tools, guidance, context) {
    const available = new Set(tools.filter((tool) => this.registered(tool.name, context.scope) === tool).map((tool) => tool.name));
    if (available.size === 0) return "";
    return typeof guidance.text === "string" ? guidance.text : guidance.text([...available].sort());
  }
  /**
   * Include another registry's entries in the calling scope; they reach roots
   * as registrations do. Each query reads the source for the viewing scope.
   * Descendant scopes inherit the entries, so their restrictions apply; the
   * including scope's own restrictions do not.
   * @param registry - source that keeps ownership of its definitions.
   * @returns the exact disposer that removes this inclusion.
   * @throws ToolCompositionError when the scope already offers another definition under one of the source's names,
   * when the source itself offers several definitions under one of them, or when the source includes this service.
   */
  include(registry) {
    this.read(() => {
      const layer = this.ownLayer();
      const sources = [...layer?.includes.values() ?? [], registry];
      for (const name6 of new Set(registry.getAll().map((definition) => definition.name))) {
        resolveToolCandidate(name6, findToolCandidate(layer?.tools.get(name6), sources, name6, void 0));
      }
    });
    return this.layers.effect(this.ctx, (layer) => layer.includes.append(registry), { label: "tools.include()" });
  }
  /**
   * The calling scope's existing layer; the global layer for an unscoped context.
   * Conflicts are checked against every name a contribution can offer, before it
   * publishes, so a conflicting plugin fails at load. Later changes inside an
   * included registry fail the queries that reach them.
   */
  ownLayer() {
    const scope2 = scopeOf(this.ctx);
    return scope2 === void 0 ? this.layers.global : this.layers.peek(scope2);
  }
  /**
   * Run one read of contributions, rejecting a read that re-enters through an inclusion.
   * @param read - lookup over this service's layers and their inclusions.
   * @returns the lookup result.
   * @throws ToolCompositionError when an included registry reads this service again.
   */
  read(read) {
    if (this.viewing) throw inclusionCycle();
    this.viewing = true;
    try {
      return read();
    } finally {
      this.viewing = false;
    }
  }
  /**
   * Restrict inherited tools for the calling scope. Restrictions intersect;
   * the scope's own registrations and inclusions stay visible. `allow` names
   * must be ones an inherited registration or inclusion can offer; an
   * inclusion contributes its unscoped entries, so a tool a provider adds to
   * Agents later can be allowed in advance. `deny` accepts any name, so a
   * scope can deny a tool before anything offers it.
   * @param filter - inherited-tool mask: `allow` (keep only) and/or `deny` (remove).
   * @returns the exact disposer that lifts this restriction.
   * @throws Error when the context is unscoped, the filter is empty, a name is `run_code`, or an `allow` name is not inherited.
   */
  restrict(filter) {
    const scope2 = scopeOf(this.ctx);
    if (scope2 === void 0) {
      throw new Error("tools.restrict() requires a scoped context (agent.ctx): a context-global restriction would mask every agent \u2014 deny the tool for the intended agent instead");
    }
    const allow = filter.allow;
    const deny = filter.deny;
    if (allow === void 0 && deny === void 0) {
      throw new Error("tools.restrict({}) is a no-op: pass `allow` and/or `deny` (an empty filter is almost always a materialized-empty-config bug)");
    }
    const compiled = {
      ...allow !== void 0 ? { allow: new Set(allow) } : {},
      ...deny !== void 0 ? { deny: new Set(deny) } : {}
    };
    if ([...allow ?? [], ...deny ?? []].includes(RUN_CODE_NAME)) {
      throw new Error(`tools.restrict() cannot name reserved PTC program entry "${RUN_CODE_NAME}"; restrict the tools programs call instead`);
    }
    const known = this.names(scope2).restrictable;
    const unknown = (allow ?? []).filter((name6) => !known.has(name6));
    if (unknown.length > 0) {
      throw new Error(`tools.restrict() names unknown inherited tool${unknown.length > 1 ? "s" : ""} ${unknown.map((n) => `"${n}"`).join(", ")}; known inherited tools: ${[...known].sort().join(", ") || "(none)"}`);
    }
    return this.layers.effect(this.ctx, (layer) => layer.restrictions.append(compiled), { label: "tools.restrict()" });
  }
  /**
   * Resolve the deciding candidates a scope sees. Restrictions across the scope
   * chain intersect over inherited tools; the viewing scope's own contributions
   * remain exempt. The nearest place offering a name decides it.
   * @param scope - the viewing scope, or undefined for the unscoped view.
   * @returns visible candidates by name.
   */
  visible(scope2) {
    return this.read(() => {
      const layers = this.layers.chainLayers(scope2);
      const own = this.layers.peek(scope2);
      const inherited = this.layers.global.candidates(scope2);
      for (const layer of layers) {
        if (layer === own) continue;
        for (const [name6, candidate] of layer.candidates(scope2)) inherited.set(name6, candidate);
      }
      const visible = /* @__PURE__ */ new Map();
      for (const [name6, candidate] of inherited) {
        if (layers.every((layer) => layer.admits(name6))) visible.set(name6, candidate);
      }
      for (const [name6, candidate] of own?.candidates(scope2) ?? []) visible.set(name6, candidate);
      return visible;
    });
  }
  /**
   * Collect the names a scope's contributions can offer before restrictions,
   * including every entry its inclusions offer to any Agent.
   * @param scope - the viewing scope, or undefined for the unscoped view.
   * @returns known and restrictable names.
   */
  names(scope2) {
    return this.read(() => {
      const layers = this.layers.chainLayers(scope2);
      const own = this.layers.peek(scope2);
      const inheritedLayers = [this.layers.global, ...layers.filter((layer) => layer !== own)];
      const restrictable = new Set(inheritedLayers.flatMap((layer) => layer.names()));
      return { restrictable, known: /* @__PURE__ */ new Set([...restrictable, ...own?.names() ?? []]) };
    });
  }
  /**
   * Resolve one registration as a scope sees it: nearer contributions shadow
   * farther ones, and a restricted inherited tool reads as absent.
   * @param name - the tool name as registered or included.
   * @param scope - the viewing scope (the agent); omitted selects the unscoped view.
   * @returns the registration the scope resolves, or undefined when none is visible.
   * @throws ToolCompositionError when the deciding scope offers several definitions.
   */
  registered(name6, scope2) {
    return resolveToolCandidate(name6, this.read(() => {
      const layers = this.layers.chainLayers(scope2);
      const own = this.layers.peek(scope2);
      const owned = own?.candidate(name6, scope2);
      if (owned !== void 0) return owned;
      if (!layers.every((layer) => layer.admits(name6))) return void 0;
      for (const layer of layers.toReversed()) {
        if (layer === own) continue;
        const inherited = layer.candidate(name6, scope2);
        if (inherited !== void 0) return inherited;
      }
      return this.layers.global.candidate(name6, scope2);
    }));
  }
  /**
   * Resolve one entry of the root a scope selects: a native root resolves the
   * scope's registrations, a PTC root only its program entry.
   * @param name - entry name.
   * @param scope - the viewing scope (the agent); omitted reads the root the unscoped context selects.
   * @returns the root's entry, or undefined when the root has none with that name.
   * @throws ToolRegistryUnavailableError when the scope's selected root is missing or unloaded.
   * @throws ToolCompositionError when the deciding scope offers several definitions, or when the root
   * or an included registry reads `ctx.tools`.
   */
  get(name6, scope2) {
    return this.callRoot(() => this.selectRoot(scope2).get(name6, scope2));
  }
  /**
   * List the entries of the root a scope selects, which its model steps
   * declare: a native root lists the scope's registrations after shadowing and
   * restrictions, a PTC root only its program entry.
   * @param scope - the viewing scope (the agent); omitted reads the root the unscoped context selects.
   * @returns the root's entries.
   * @throws ToolRegistryUnavailableError when the scope's selected root is missing or unloaded.
   * @throws ToolCompositionError when a visible name has several definitions in its deciding scope, or
   * when the root or an included registry reads `ctx.tools`.
   */
  getAll(scope2) {
    return this.callRoot(() => resolveToolList(this.selectRoot(scope2).getAll(scope2)));
  }
  /**
   * Run one call into a root registry. A root receives the registrations from
   * `setRoot()`, so a root that reads `ctx.tools` during the call would read
   * itself; that read fails instead of recursing. A read that arrives while the
   * registrations are being read comes from an included registry and fails as
   * an inclusion cycle.
   * @param call - lookup or inclusion on a root registry.
   * @returns the call's result.
   * @throws ToolCompositionError when the root or an included registry reads `ctx.tools` during the call.
   */
  callRoot(call) {
    if (this.viewing) throw inclusionCycle();
    if (this.callingRoot) {
      throw new ToolCompositionError("a root tool registry must not include or read ctx.tools; ctx.tools.setRoot() gives the root the registrations each scope sees");
    }
    this.callingRoot = true;
    try {
      return call();
    } finally {
      this.callingRoot = false;
    }
  }
  /**
   * Select the root registry for the calling scope; an unscoped call selects
   * the root for every scope without its own. Agents use the nearest selected root. The
   * root includes the registrations each viewing scope sees, and keeps them
   * after unloading so accepted batches settle their calls; selecting the
   * same registry again does not include them twice. A root must not include
   * or read `ctx.tools`: such a read fails with `ToolCompositionError` when
   * the root is selected or, for a root that reads it later, in the lookup or
   * batch that reaches it. Register tools through `ctx.tools`: a tool
   * registered directly in a root skips the scope's conflict check, so another
   * definition registered under its name through `ctx.tools` is accepted and
   * the next `ctx.tools.getAll()` throws. Selecting or unloading a root emits
   * `tools/change`; every observer runs, and an observer that throws fails the
   * selection, which restores the scope's earlier selection, or none, and
   * emits `tools/change` again.
   * @param registry - initialized root owned by the contributing plugin.
   * @returns the effect disposer. Unloading leaves the selection unavailable until it is replaced.
   * @throws Error when the calling scope already has a live root.
   * @throws ToolCompositionError when the root's own entries conflict with the registrations, or when the root reads `ctx.tools`.
   * @throws an `AggregateError` whose `errors` holds the observer failures when a `tools/change` observer fails the selection.
   */
  setRoot(registry) {
    const scope2 = scopeOf(this.ctx);
    const key = scope2 ?? this.unscoped;
    const existing = this.roots.get(key);
    if (existing?.registry !== void 0) throw new Error("Only one root tool registry may be installed in each scope");
    const record2 = { registry };
    const select = (selection) => {
      if (selection === void 0) this.roots.delete(key);
      else this.roots.set(key, selection);
    };
    return this.ctx.effect(function* () {
      const undo = this.callRoot(() => {
        const removeInclusion = this.includedRoots.has(registry) ? void 0 : registry.include(this.registrations);
        try {
          resolveToolList(registry.getAll(scope2));
        } catch (error) {
          removeInclusion?.();
          throw error;
        }
        return removeInclusion;
      });
      select(record2);
      let committed = false;
      yield () => {
        if (committed) record2.registry = void 0;
        else {
          select(existing);
          undo?.();
        }
        this.notifyChange();
      };
      this.notifyChange();
      committed = true;
      this.includedRoots.add(registry);
    }.bind(this), "tools.setRoot()");
  }
  /**
   * Resolve the nearest root selected along the scope chain, ending with the unscoped selection.
   * @param scope - Agent or preset scope; omitted reads only the unscoped selection.
   * @returns the selected root; throws when it is missing or unloaded.
   */
  selectBaseRoot(scope2) {
    const record2 = [...scopeChainOf(scope2), this.unscoped].map((key) => this.roots.get(key)).find((found) => found !== void 0);
    if (record2?.registry === void 0) throw new ToolRegistryUnavailableError();
    return record2.registry;
  }
  /**
   * The registry that answers a scope's lookups: the nearest host
   * registry, which reads the scope's root, else the root itself.
   * @param scope - Agent or preset scope; omitted reads only the unscoped selections.
   * @throws ToolRegistryUnavailableError when the scope's root is missing or unloaded.
   */
  selectRoot(scope2) {
    const root = this.selectBaseRoot(scope2);
    return [...scopeChainOf(scope2), this.unscoped].map((key) => this.hosts.get(key)).find((found) => found !== void 0) ?? root;
  }
  /**
   * Select the execution host registry for the calling scope and the scopes
   * below it without their own. `ctx.tools` includes the root each viewing
   * scope selects in it, resolved at every query, so it stays above any root
   * the scope selects, including one that loads later or reloads; lookups,
   * declarations, and calls then go through it. It offers the root's entries
   * on execution hosts, such as copies with `resolveHost` whose
   * `origin` names the root's definition, and must not read `ctx.tools`.
   * Selecting or removing it emits `tools/change`.
   * @param registry - the execution host registry; its `include()` receives, once, a view of the root each scope selects.
   * @returns the effect disposer that removes the registry and its inclusion.
   * @throws Error when the calling scope already has a host registry.
   * @throws ToolCompositionError when the registry reads `ctx.tools` or offers conflicting entries for the calling scope's root.
   */
  setHosts(registry) {
    const scope2 = scopeOf(this.ctx);
    const key = scope2 ?? this.unscoped;
    if (this.hosts.has(key)) throw new Error("Only one tool host registry may be set in each scope");
    return this.ctx.effect(function* () {
      const removeInclusion = this.callRoot(() => registry.include({
        get: (name6, viewer) => this.selectBaseRoot(viewer).get(name6, viewer),
        getAll: (viewer) => this.selectBaseRoot(viewer).getAll(viewer)
      }));
      this.hosts.set(key, registry);
      yield () => {
        this.hosts.delete(key);
        removeInclusion();
        this.notifyChange();
      };
      const record2 = [...scopeChainOf(scope2), this.unscoped].map((found) => this.roots.get(found)).find((found) => found !== void 0);
      if (record2?.registry !== void 0) this.callRoot(() => resolveToolList(registry.getAll(scope2)));
      this.notifyChange();
    }.bind(this), "tools.setHosts()");
  }
  /**
   * Execute a complete batch of calls to the entries of the root the Agent
   * selects, or the unscoped context's root for a standalone call. Each call runs the entry the root
   * resolves for the Agent; with a model step, only the exact entry the step
   * declared, and any other call fails as `UNKNOWN_TOOL`. A call naming a
   * tool the Agent can reach only from the root's entries, such as a program
   * binding, fails as `UNKNOWN_TOOL` before `tools/pre-execute`, approval,
   * guards, and execution wrappers, and its message names the entries the
   * Agent can call directly. An accepted batch settles through the root it
   * started with even if that root unloads. With log, root call/result events are committed to
   * the Agent's Session; without log, they are omitted. One outcome is
   * returned per input call in input order, including skipped calls on abort,
   * and the batch never settles while started work is still running.
   * Internal failures reject with ToolBatchExecutionError after draining,
   * preserving committed outcomes and context; callers must stop dependent
   * work and repair missing log results.
   * @param input - original calls, cancellation, optional concurrency override, Agent, model step, and logging step.
   * @returns settled results, deferred context, and whether a success concludes the turn.
   * @throws ToolRegistryUnavailableError when the Agent's selected root is missing or unloaded.
   */
  async execute(input2) {
    const root = this.selectRoot(input2.agent);
    const pipeline2 = new ToolExecutionPipeline(this.ctx, {
      get: (name6, scope2, toolStep) => {
        const entry = this.callRoot(() => root.get(name6, scope2));
        return entry !== void 0 && (toolStep?.declares(entry) ?? true) ? entry : void 0;
      },
      reject: (exec) => {
        if (this.callRoot(() => root.get(exec.name, exec.agent)) !== void 0) return void 0;
        if (this.registered(exec.name, exec.agent) === void 0) return void 0;
        const callable = exec.toolStep === void 0 ? this.callRoot(() => root.getAll(exec.agent)) : exec.toolStep.declarations.filter((entry) => this.callRoot(() => root.get(entry.name, exec.agent)) === entry);
        return new ToolNotFoundError(exec.name, [...new Set(callable.map((entry) => entry.name))]);
      }
    });
    return executeToolBatch(input2, pipeline2);
  }
  /**
   * Register a monotonic denial in the calling scope.
   * @param guard - evaluated after extensible pre-execute policy by the shared pipeline.
   * @returns the effect disposer that removes this guard.
   */
  guard(guard) {
    return this.guards.effect(this.ctx, (layer) => layer.guards.append(guard), { label: "tools.guard()" });
  }
  /**
   * Check global and inherited guards after pre-execute policy and approval resolve.
   * @param exec - invocation whose guards are checked before dispatch.
   * @returns the first denial with its optional structured identity, or undefined when no guard denies.
   */
  checkGuards(exec) {
    for (const layer of [this.guards.global, ...this.guards.chainLayers(exec.agent)]) {
      for (const guard of layer.guards.values()) {
        const denial = guard(exec);
        if (denial !== void 0) return typeof denial === "string" ? { reason: denial } : denial;
      }
    }
    return void 0;
  }
};
var src_default2 = ToolsService;
function inclusionCycle() {
  return new ToolCompositionError("tool registry inclusion cycle reaches ctx.tools");
}

// third_party/dsh-cua/packages/computer-use/cua/src/held-inputs.ts
import { z as z5 } from "zod";
var target = { appHandle: z5.string(), mode: z5.enum(["application", "window", "system"]) };
var heldInputs = z5.array(z5.discriminatedUnion("kind", [
  z5.object({ ...target, kind: z5.literal("key"), key: z5.string(), windowId: z5.string().optional() }),
  z5.object({ ...target, kind: z5.literal("mouse"), button: z5.enum(["left", "right", "middle"]), windowId: z5.string() })
]));
function renderInputs(inputs, state2) {
  const rows = inputs.map((input2) => input2.kind === "key" ? `- Key ${JSON.stringify(input2.key)}, appHandle ${JSON.stringify(input2.appHandle)}${input2.windowId === void 0 ? "" : `, windowId ${JSON.stringify(input2.windowId)}`} (${input2.mode} input).` : `- Mouse ${input2.button}, appHandle ${JSON.stringify(input2.appHandle)}, windowId ${JSON.stringify(input2.windowId)} (${input2.mode} input).`);
  const title = state2 === "held" ? "CUA inputs are still held:" : "CUA inputs were released during cleanup:";
  return [
    "<system-reminder>",
    title,
    ...rows,
    state2 === "held" ? "They remain pressed across programs and turns. To release them, call sendKeyEvent or toggleMouse on the same target with direction 'up' and the same input options as the down." : "These inputs are no longer held.",
    "</system-reminder>"
  ].join("\n");
}
var InputOwner = class {
  constructor(failed, released) {
    this.failed = failed;
    this.released = released;
  }
  failed;
  released;
  controller = new AbortController();
  client;
  removeCleanup;
  notifySessionOnRelease = false;
  closing;
  track(client2, inTurn) {
    this.controller.signal.throwIfAborted();
    this.notifySessionOnRelease ||= inTurn;
    if (this.client) return;
    this.removeCleanup = client2.registerCleanup(async (canRequest) => {
      await this.close(canRequest);
    });
    this.client = client2;
  }
  async reminder(inTurn) {
    if (this.closing || !this.client) return;
    const inputs = heldInputs.parse(await this.client.request("getHeldInputs", {}, this.controller.signal));
    if (inputs.length === 0) {
      this.removeCleanup?.();
      this.removeCleanup = void 0;
      this.client = void 0;
      return;
    }
    this.notifySessionOnRelease ||= inTurn;
    return renderInputs(inputs, "held");
  }
  close(canRequest = true) {
    this.controller.abort();
    return this.closing ??= Promise.resolve().then(async () => {
      try {
        if (!this.client) return [];
        if (!canRequest) throw new NativeError("INPUT_CLEANUP_UNCONFIRMED", "Native connection closed before held-input cleanup was confirmed. Inspect the desktop manually before starting a new task");
        const released = heldInputs.parse(await this.client.requestCleanup("releaseHeldInputs", {}));
        if (this.notifySessionOnRelease) this.released(released);
        return released;
      } catch (error) {
        this.failed(error);
        throw error;
      } finally {
        this.removeCleanup?.();
        this.removeCleanup = void 0;
      }
    });
  }
  async settled() {
    try {
      await this.closing;
    } catch (_cleanupFailed) {
    }
  }
};
var CuaHeldInputs = class {
  /** @param ctx - Provider scope owning input observers and program middleware. */
  constructor(ctx2) {
    this.ctx = ctx2;
  }
  ctx;
  owners = /* @__PURE__ */ new WeakMap();
  // Post-execute policy may fail after a newer owner has acquired input for the same Agent.
  programOwners = /* @__PURE__ */ new WeakMap();
  failures = /* @__PURE__ */ new WeakMap();
  turnSignals = /* @__PURE__ */ new Map();
  /**
   * Wait for cleanup and obtain an owner for a new operation.
   * @param agent - Agent issuing a CUA operation.
   * @returns Ownership and cancellation shared by its held inputs.
   */
  async ready(agent) {
    const previous = this.owners.get(agent);
    if (previous?.closing) await previous.settled();
    if (this.failures.has(agent)) throw new NativeError(
      "INPUT_CLEANUP_UNCONFIRMED",
      "CUA cleanup was not confirmed. All CUA operations are disabled for this task; inspect the desktop manually before starting a new task",
      { cause: this.failures.get(agent) }
    );
    const current = this.owners.get(agent);
    if (current && !current.closing) return current;
    const owner = new InputOwner((error) => {
      this.failures.set(agent, error);
      this.ctx.logger.error("CUA cleanup was not confirmed; all CUA operations are disabled for task %s: %s", agent.id, error);
      emitAgentEvent(this.ctx, agent, "agent/error", { turn: this.ctx.agents.turnBoundaryOf(agent.session).lastTurn, step: 0, error });
    }, (inputs) => {
      try {
        for (const message of [...agent.inbox.nextStep, ...agent.inbox.nextTurn]) {
          if (message.source.kind === "cua-held-inputs") agent.inbox.remove(message.id);
        }
        if (inputs.length === 0) return;
        agent.inject(createUserMessage({
          content: [{ type: "text", text: renderInputs(inputs, "released") }],
          source: { kind: "cua-inputs-released", form: "notice", summary: "CUA inputs released" }
        }));
      } catch (error) {
        this.ctx.logger.error("CUA inputs were released but their notice could not be recorded for task %s: %s", agent.id, error);
        emitAgentEvent(this.ctx, agent, "agent/error", {
          turn: this.ctx.agents.turnBoundaryOf(agent.session).lastTurn,
          step: 0,
          error: new NativeError("INPUT_NOTICE_FAILED", "CUA inputs were released, but their notice could not be recorded", { cause: error })
        });
      }
    });
    this.owners.set(agent, owner);
    return owner;
  }
  /**
   * Stop owned dispatch and release held input with an independent bounded native request.
   * @param agent - Agent whose input must be released.
   * @returns Completion after native acknowledgement, or rejection if cleanup is unconfirmed.
   */
  async release(agent) {
    await this.owners.get(agent)?.close();
  }
  stop(owner) {
    if (!owner) return;
    void owner.close().catch(() => void 0);
  }
  /**
   * Observe program outcomes and cancellation while retaining native cleanup dependencies.
   * @returns Exact disposers retained until programs and native connections have drained.
   */
  *install() {
    const ctx2 = this.ctx;
    yield ctx2.on("tools/execute", async (execution, next) => {
      if (!execution.agent || execution.name !== RUN_CODE_NAME && execution.name !== "cua_run_code") return next();
      const agent = execution.agent;
      const signal = execution.signal;
      const abort = () => {
        this.stop(this.owners.get(agent));
      };
      signal.addEventListener("abort", abort, { once: true });
      const releaseAfter = async (message) => {
        signal.removeEventListener("abort", abort);
        try {
          await this.release(agent);
        } catch (error) {
          throw new NativeError(
            "INPUT_CLEANUP_UNCONFIRMED",
            `${message}. Held-input cleanup failed: ${String(error)}`,
            { cause: error }
          );
        }
      };
      try {
        let result;
        try {
          result = await next();
        } catch (error) {
          await releaseAfter(`Program failed: ${String(error)}`);
          throw error;
        }
        if (result.isError || signal.aborted) {
          await releaseAfter(result.isError ? result.error.message : "Program cancelled");
        } else {
          const owner = this.owners.get(agent);
          let text3;
          if (execution.parent === void 0) {
            const inTurn = ctx2.agents.turnBoundaryOf(agent.session).openTurnStartSeq !== null;
            text3 = await owner?.reminder(inTurn).catch(async (error) => {
              await releaseAfter(signal.aborted ? "Program cancelled" : `Held-input query failed: ${String(error)}`);
              throw error;
            });
            if (signal.aborted) {
              await releaseAfter("Program cancelled");
              return result;
            }
          }
          if (owner) this.programOwners.set(execution, owner);
          if (text3 && !owner?.closing) return { ...result, additionalContexts: [
            ...result.additionalContexts ?? [],
            createUserMessage({
              content: [{ type: "text", text: text3 }],
              source: { kind: "cua-held-inputs", form: "notice", summary: "CUA inputs remain held" }
            })
          ] };
        }
        return result;
      } finally {
        signal.removeEventListener("abort", abort);
        await this.owners.get(agent)?.settled();
      }
    });
    yield ctx2.on("tools/result", (execution, result) => {
      const owner = this.programOwners.get(execution);
      this.programOwners.delete(execution);
      if (result.isError) this.stop(owner);
    });
    yield ctx2.on("agent/pre-step", (event, next) => {
      const previous = this.turnSignals.get(event.agent);
      if (previous?.signal !== event.signal) {
        previous?.remove();
        const abort = () => {
          this.stop(this.owners.get(event.agent));
        };
        event.signal.addEventListener("abort", abort, { once: true });
        this.turnSignals.set(event.agent, { signal: event.signal, remove: () => {
          event.signal.removeEventListener("abort", abort);
        } });
      }
      return next();
    });
    yield ctx2.on("agent/inbox/inserted", ({ agent, message }) => {
      if (message.source.kind === "cua-held-inputs" && this.owners.get(agent)?.closing) agent.inbox.remove(message.id);
    }, { prepend: true });
    yield ctx2.on("session/event", (session, event) => {
      if (event.type !== "turn/end") return;
      const agent = ctx2.agents.get(session.id);
      if (agent?.session !== session) return;
      this.turnSignals.get(agent)?.remove();
      this.turnSignals.delete(agent);
      if (event.data.reason.kind === "aborted" || event.data.reason.kind === "error") this.stop(this.owners.get(agent));
    });
    yield () => {
      for (const value of this.turnSignals.values()) value.remove();
      this.turnSignals.clear();
    };
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/permission-store.ts
import { createHash as createHash2 } from "node:crypto";
import { realpath } from "node:fs/promises";
import { join } from "node:path";

// third_party/dsh-cua/packages/storage/storage-domain/src/index.ts
var src_exports = {};
__export(src_exports, {
  Config: () => Config,
  DomainError: () => DomainError,
  DomainFacility: () => DomainFacility,
  apply: () => apply,
  defineDomain: () => defineDomain,
  descriptorOf: () => descriptorOf,
  domainTable: () => domainTable,
  inject: () => inject,
  name: () => name
});
import z6 from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/storage/storage/src/error.ts
var StorageError = class extends Error {
  /**
   * @param code - Stable discriminant for the failure class.
   * @param message - Human-readable diagnostic detail.
   * @param options - Standard error options (`cause`).
   */
  constructor(code, message, options) {
    super(message, options);
    this.code = code;
  }
  code;
  name = "StorageError";
};

// third_party/dsh-cua/packages/storage/storage/src/registry.ts
var BackendRegistry = class {
  backends = /* @__PURE__ */ new Map();
  /**
   * Register a named backend. Registration is an effect: the returned
   * disposer removes the name. Disposal does NOT close the backend — the
   * owning plugin closes it after unregistering.
   * @param name - Backend name, e.g. `json` or `sqlite`.
   * @param backend - The backend instance.
   * @returns the disposer that unregisters the name.
   */
  register(name6, backend) {
    if (this.backends.has(name6)) {
      throw new StorageError("duplicate-backend", `storage backend '${name6}' is already registered`);
    }
    this.backends.set(name6, backend);
    return () => {
      if (this.backends.get(name6) === backend) {
        this.backends.delete(name6);
      }
    };
  }
  /**
   * Resolve a backend by name.
   * @param name - Registered backend name.
   * @returns the backend.
   */
  get(name6) {
    const backend = this.backends.get(name6);
    if (!backend) {
      throw new StorageError(
        "backend-not-found",
        `storage backend '${name6}' is not registered (registered: ${[...this.backends.keys()].join(", ") || "none"})`
      );
    }
    return backend;
  }
  /**
   * Registered backend names, for diagnostics.
   * @returns a snapshot array of names.
   */
  names() {
    return [...this.backends.keys()];
  }
};

// third_party/dsh-cua/packages/storage/storage/src/backend.ts
var UNIT_NAME_RE = /^[a-z][a-z0-9_]*$/;

// third_party/dsh-cua/packages/storage/storage/src/index.ts
function storageBackendServiceKey(name6) {
  return `storage.backend.${name6}`;
}
var Storage = class extends cordis_exports.Service {
  /** Named backend table; multiple backends stay mounted side by side. */
  backend = new BackendRegistry();
  forms = /* @__PURE__ */ new Map();
  constructor(ctx2) {
    super(ctx2, "storage");
  }
  /**
   * Mount a data-form facility on the hub. Mounting is an effect: the
   * returned disposer unmounts the form.
   * @param form - Form key declared in {@link StorageForms}.
   * @param facility - The facility instance to expose.
   * @returns the disposer that unmounts the form.
   */
  mount(form, facility) {
    if (this.forms.has(form)) {
      throw new StorageError("duplicate-mount", `storage form '${String(form)}' is already mounted`);
    }
    this.forms.set(form, facility);
    return () => {
      if (this.forms.get(form) === facility) {
        this.forms.delete(form);
      }
    };
  }
  /**
   * Resolve a mounted data form.
   * @param form - Form key declared in {@link StorageForms}.
   * @returns the mounted facility.
   */
  form(form) {
    if (!this.forms.has(form)) {
      throw new StorageError("form-not-mounted", `storage form '${String(form)}' is not mounted`);
    }
    return this.forms.get(form);
  }
  /** Domain data form; present once the domain layer plugin is loaded. */
  get domain() {
    return this.form("domain");
  }
};
var src_default3 = Storage;

// third_party/dsh-cua/packages/storage/storage-domain/src/error.ts
var DomainError = class extends Error {
  /**
   * @param code - Stable discriminant for the failure class.
   * @param message - Human-readable diagnostic detail.
   * @param options - Standard error options plus the `invalid-record` location.
   */
  constructor(code, message, options) {
    super(message, options);
    this.code = code;
    if (options?.detail) this.detail = options.detail;
  }
  code;
  name = "DomainError";
  /** Present exactly when `code` is `invalid-record`. */
  detail;
};

// third_party/dsh-cua/packages/storage/storage-domain/src/spec.ts
function domainTable(schema) {
  return { valueSchema: schema };
}
function defineDomain(spec) {
  if (!UNIT_NAME_RE.test(spec.name)) {
    throw new Error(`domain name '${spec.name}' must match ${UNIT_NAME_RE}`);
  }
  if (!Number.isInteger(spec.version) || spec.version < 0) {
    throw new Error(`domain '${spec.name}' version must be a non-negative integer, got ${spec.version}`);
  }
  for (const compat of spec.compatibleVersions ?? []) {
    if (!Number.isInteger(compat) || compat < 0 || compat >= spec.version) {
      throw new Error(
        `domain '${spec.name}' compatibleVersions entries must be non-negative integers below version ${spec.version}, got ${compat}`
      );
    }
  }
  if (spec.layout !== void 0) {
    const layout = spec.layout;
    if (layout !== "single" && layout !== "per-record") {
      throw new Error(`domain '${spec.name}' layout must be 'single' or 'per-record', got ${layout}`);
    }
  }
  if (spec.invalidRecords !== void 0) {
    const policy = spec.invalidRecords;
    if (policy !== "backup-and-skip") {
      throw new Error(`domain '${spec.name}' invalidRecords must be 'backup-and-skip' when present, got ${policy}`);
    }
  }
  for (const table of Object.keys(spec.tables)) {
    if (!UNIT_NAME_RE.test(table)) {
      throw new Error(`domain '${spec.name}' table name '${table}' must match ${UNIT_NAME_RE}`);
    }
  }
  if (spec.global !== void 0 && spec.global.schema.safeParse(null).success) {
    throw new Error(
      `domain '${spec.name}' global schema must not accept null: null is the medium's "never written" sentinel, so a stored null could not round-trip`
    );
  }
  return spec;
}
function descriptorOf(spec) {
  return {
    name: spec.name,
    version: spec.version,
    tables: Object.keys(spec.tables),
    hasGlobal: spec.global !== void 0,
    ...spec.layout === void 0 ? {} : { layout: spec.layout },
    ...spec.compatibleVersions === void 0 ? {} : { compatibleVersions: spec.compatibleVersions }
  };
}

// third_party/dsh-cua/packages/storage/storage-domain/src/domain.ts
var noop = () => {
};
var DomainImpl = class {
  /**
   * @param ctx - Context that carries `domain/changed` emissions.
   * @param spec - The domain declaration.
   * @param unit - The opened backend unit; this instance owns its lifecycle.
   * @param records - Validated records from the unit's `loadAll`, one entry
   * per declared table (empty maps included) — the facility builds it from
   * the spec, so the entry set IS the table set.
   * @param globalValue - Validated stored global, or the spec's `initial`
   * when the medium held none; `undefined` when the spec declares no global.
   * @param onClosed - Facility hook run once after teardown completes; frees
   * the domain name for a later open.
   */
  constructor(ctx2, spec, unit, records, globalValue, onClosed) {
    this.ctx = ctx2;
    this.unit = unit;
    this.onClosed = onClosed;
    this.name = spec.name;
    const host2 = {
      domainName: spec.name,
      unit,
      enqueue: (job) => this.enqueue(job),
      assertReadable: () => {
        this.assertReadable();
      },
      emitChanged: (change) => {
        this.emitChanged(change);
      }
    };
    for (const [table, tableRecords] of records) {
      this.tables.set(table, new KvTableImpl(host2, table, tableRecords));
    }
    if (spec.global !== void 0) {
      this.globalValue = globalValue;
      this.globalHandle = {
        get: () => {
          this.assertReadable();
          return this.globalValue;
        },
        set: (value) => this.enqueue(async () => {
          await this.unit.setGlobal(value);
          this.globalValue = value;
          this.emitChanged({ domain: this.name, table: "", key: "", operation: "put", value });
        })
      };
    }
  }
  ctx;
  unit;
  onClosed;
  /** Domain name from the spec. */
  name;
  tables = /* @__PURE__ */ new Map();
  globalValue;
  globalHandle;
  /** Tail of the write chain; every link settles (rejections are observed by the caller's slice). */
  chain = Promise.resolve();
  /** Set when close begins: new writes reject while already-queued writes drain. */
  disposing = false;
  /** Set when the unit reports `unknown-state`: reads and writes reject with it. */
  failure;
  /** Set when close finishes (chain drained, unit closed): reads reject from here on. */
  closed = false;
  disposal;
  /** Global singleton handle; accessing it on a spec that declares no global is a caller bug and throws. */
  get global() {
    if (this.globalHandle === void 0) {
      throw new Error(`domain '${this.name}' declares no global`);
    }
    return this.globalHandle;
  }
  /**
   * Resolve one declared table handle; an undeclared name is a caller bug
   * and throws.
   * @param name - Declared table name.
   * @returns the stable table handle.
   */
  table(name6) {
    const table = this.tables.get(name6);
    if (table === void 0) {
      throw new Error(`domain '${this.name}' declares no table '${name6}'`);
    }
    return table;
  }
  /**
   * Close this domain: reject new writes immediately, drain already-queued
   * writes (their events still emit), close the unit, then free the name via
   * the facility hook. Idempotent — repeated calls share one teardown.
   * @returns resolution after the unit is released.
   */
  close() {
    this.disposal ??= this.runClose();
    return this.disposal;
  }
  async runClose() {
    this.disposing = true;
    await this.chain;
    await this.unit.close();
    this.closed = true;
    this.onClosed();
  }
  /**
   * Dispatch one post-durability change notification, containing observer
   * failures: the write is already committed (medium and memory both hold
   * the new state), so a throwing listener must not retroactively reject it.
   */
  emitChanged(change) {
    try {
      this.ctx.emit("domain/changed", change);
    } catch (error) {
      const members = error instanceof AggregateError ? ` [${error.errors.map(String).join("; ")}]` : "";
      this.ctx.logger.warn(`domain '${this.name}': domain/changed listener failed: ${String(error)}${members}`);
    }
  }
  enqueue(job) {
    if (this.disposing) {
      return Promise.reject(new DomainError("closed", `domain '${this.name}' is closed`));
    }
    const run = async () => {
      if (this.failure !== void 0) throw this.failure;
      try {
        return await job();
      } catch (error) {
        if (error instanceof StorageError && error.code === "unknown-state") this.failure = error;
        throw error;
      }
    };
    const result = this.chain.then(run);
    this.chain = result.then(noop, noop);
    return result;
  }
  assertReadable() {
    if (this.closed) {
      throw new DomainError("closed", `domain '${this.name}' is closed`);
    }
    if (this.failure !== void 0) throw this.failure;
  }
};
var KvTableImpl = class {
  constructor(host2, tableName, records) {
    this.host = host2;
    this.tableName = tableName;
    this.records = records;
  }
  host;
  tableName;
  records;
  get(key) {
    this.host.assertReadable();
    return this.records.get(key);
  }
  entries() {
    this.host.assertReadable();
    return [...this.records.entries()][Symbol.iterator]();
  }
  keys() {
    this.host.assertReadable();
    return [...this.records.keys()][Symbol.iterator]();
  }
  get size() {
    this.host.assertReadable();
    return this.records.size;
  }
  put(key, value) {
    return this.host.enqueue(async () => {
      await this.host.unit.putRecord(this.tableName, key, value);
      this.records.set(key, value);
      this.emitPut(key, value);
    });
  }
  delete(key) {
    return this.host.enqueue(async () => {
      if (!this.records.has(key)) return false;
      await this.host.unit.deleteRecord(this.tableName, key);
      this.records.delete(key);
      this.emitDeleted(key);
      return true;
    });
  }
  deleteMany(keys) {
    return this.host.enqueue(async () => {
      const present = [...new Set(keys)].filter((key) => this.records.has(key));
      if (present.length === 0) return 0;
      await this.host.unit.deleteRecords(this.tableName, present);
      for (const key of present) this.records.delete(key);
      for (const key of present) this.emitDeleted(key);
      return present.length;
    });
  }
  update(key, fn) {
    return this.host.enqueue(async () => {
      if (!this.records.has(key)) {
        throw new DomainError(
          "missing-key",
          `domain '${this.host.domainName}' table '${this.tableName}' has no record '${key}' to update`
        );
      }
      const next = fn(this.records.get(key));
      await this.host.unit.putRecord(this.tableName, key, next);
      this.records.set(key, next);
      this.emitPut(key, next);
      return next;
    });
  }
  emitPut(key, value) {
    this.host.emitChanged({
      domain: this.host.domainName,
      table: this.tableName,
      key,
      operation: "put",
      value
    });
  }
  emitDeleted(key) {
    this.host.emitChanged({
      domain: this.host.domainName,
      table: this.tableName,
      key,
      operation: "deleted"
    });
  }
};

// third_party/dsh-cua/packages/storage/storage-domain/src/index.ts
var name = "storage-domain";
var inject = ["storage"];
var Config = z6.object({
  backend: z6.string().required(),
  routes: z6.dict(z6.string()).default({})
});
var DomainFacility = class {
  /**
   * @param ctx - Context of the domain plugin; open-domain effects and change
   * events attach here.
   * @param config - Validated plugin config.
   */
  constructor(ctx2, config2) {
    this.ctx = ctx2;
    this.config = config2;
  }
  ctx;
  config;
  domains = /* @__PURE__ */ new Map();
  /** Names reserved by an in-flight or completed open, so concurrent opens of one name fail loud. */
  reserved = /* @__PURE__ */ new Set();
  /**
   * Open one declared domain. Steps, each failing the whole call: reject a
   * name that is already open (`already-open`); resolve the backend route
   * (`backend-not-found` passes through from the hub); require its `kv` facet
   * (`facet-unsupported`); open the unit projected from the spec (backend
   * `version-mismatch`/`malformed-medium` pass through); load and validate
   * every stored record against the spec's zod schemas (`invalid-record`
   * with the offending table and key — unless the spec declares
   * `invalidRecords: 'backup-and-skip'` and the unit can move documents aside, in
   * which case the failing record is backed up, logged, and skipped);
   * construct the domain.
   *
   * Lifecycle: the CALLER owns the returned handle and closes it via
   * `Domain.close()` (typically as its own `ctx.effect` disposer) — the
   * facility does not tie the domain to any consumer fiber. Domains still
   * open when the facility unmounts are closed by the plugin disposer.
   * @param spec - The domain declaration, typically from `defineDomain`.
   * @returns the opened domain handle, typed by the spec.
   */
  async open(spec) {
    if (this.reserved.has(spec.name)) {
      throw new DomainError("already-open", `domain '${spec.name}' is already open`);
    }
    this.reserved.add(spec.name);
    try {
      const backendName = this.config.routes?.[spec.name] ?? this.config.backend;
      const backend = this.ctx.storage.backend.get(backendName);
      if (!backend.kv) {
        throw new DomainError(
          "facet-unsupported",
          `backend '${backendName}' routed for domain '${spec.name}' has no kv facet`
        );
      }
      const unit = await backend.kv.open(descriptorOf(spec));
      try {
        const snapshot2 = await unit.loadAll();
        const tables = /* @__PURE__ */ new Map();
        for (const [table, tableSpec] of Object.entries(spec.tables)) {
          const records = /* @__PURE__ */ new Map();
          for (const [key, raw] of Object.entries(snapshot2.tables[table] ?? {})) {
            let parsed;
            try {
              parsed = parseRecord(spec.name, table, key, () => tableSpec.valueSchema.parse(raw));
            } catch (error) {
              if (spec.invalidRecords !== "backup-and-skip" || unit.backupRecord === void 0) throw error;
              const moved = await unit.backupRecord(table, key);
              this.ctx.logger.error(
                `domain '${spec.name}': stored record '${key}' in table '${table}' failed schema validation; moved to '${moved}' and treated as absent. Cause: ${String(error.cause)}`
              );
              continue;
            }
            records.set(key, parsed);
          }
          tables.set(table, records);
        }
        const globalSpec = spec.global;
        const globalValue = globalSpec === void 0 ? void 0 : snapshot2.global === null ? globalSpec.initial : parseRecord(spec.name, "", "", () => globalSpec.schema.parse(snapshot2.global));
        const domain = new DomainImpl(this.ctx, spec, unit, tables, globalValue, () => {
          this.domains.delete(spec.name);
          this.reserved.delete(spec.name);
        });
        this.domains.set(spec.name, domain);
        return domain;
      } catch (error) {
        await unit.close();
        throw error;
      }
    } catch (error) {
      this.reserved.delete(spec.name);
      throw error;
    }
  }
  /**
   * Look up an open domain by name, untyped. Diagnostic surface; typed
   * consumers hold the handle returned by {@link open}.
   * @param name - Domain name.
   * @returns the open domain runtime, or `undefined` when not open.
   */
  get(name6) {
    return this.domains.get(name6);
  }
  /**
   * Close every domain still open on this facility. The unmount path for
   * consumers that never called `Domain.close()` themselves; closing is
   * idempotent, so double-closing an already-closed domain is harmless.
   * @returns resolution after every unit is released.
   */
  async closeAll() {
    await Promise.all([...this.domains.values()].map((domain) => domain.close()));
  }
};
function parseRecord(domain, table, key, parse5) {
  try {
    return parse5();
  } catch (error) {
    const slot = table === "" ? "global" : `record '${key}' in table '${table}'`;
    throw new DomainError(
      "invalid-record",
      `domain '${domain}': stored ${slot} does not match its schema`,
      { detail: { table, key }, cause: error }
    );
  }
}
function apply(ctx2, config2) {
  const backendServices = [.../* @__PURE__ */ new Set([
    config2.backend,
    ...Object.values(config2.routes ?? {})
  ])].map(storageBackendServiceKey);
  const fiber = ctx2.inject(backendServices, (domainCtx) => {
    const facility = new DomainFacility(domainCtx, config2);
    domainCtx.effect(() => {
      const unmount = domainCtx.storage.mount("domain", facility);
      return async () => {
        await facility.closeAll();
        unmount();
      };
    });
    domainCtx.provide("storageDomain", facility);
  });
  return Promise.resolve(fiber).then(() => {
  });
}

// third_party/dsh-cua/packages/computer-use/cua/src/permission-store.ts
import { z as z8 } from "zod";

// third_party/dsh-cua/packages/computer-use/cua/src/application-identity.ts
import { z as z7 } from "zod";
var ApplicationAttributes = z7.record(z7.string().min(1), z7.array(z7.string().min(1)));
function applicationAttributes(...identities) {
  const sets = /* @__PURE__ */ new Map();
  for (const identity2 of identities) {
    for (const [key, values] of Object.entries(identity2.attributes ?? {})) {
      const set = sets.get(key) ?? /* @__PURE__ */ new Set();
      for (const value of values) set.add(value);
      sets.set(key, set);
    }
    const ids = sets.get("cua.id") ?? /* @__PURE__ */ new Set();
    ids.add(identity2.id);
    sets.set("cua.id", ids);
  }
  return Object.fromEntries([...sets].map(([key, values]) => [key, [...values]]));
}
function matchingApplications(applications, identity2) {
  const matched = /* @__PURE__ */ new Map();
  let attributes = applicationAttributes(identity2);
  let added;
  do {
    added = false;
    for (const [key, app2] of Object.entries(applications)) {
      const id = key;
      if (matched.has(id)) continue;
      const candidate = applicationAttributes({ id, attributes: app2.attributes });
      if (!Object.entries(candidate).some(([name6, values]) => values.some((value) => attributes[name6]?.includes(value)))) continue;
      matched.set(id, app2);
      attributes = applicationAttributes({ id: identity2.id, attributes }, { id, attributes: app2.attributes });
      added = true;
    }
  } while (added);
  return [...matched];
}

// third_party/dsh-cua/packages/computer-use/cua/src/permission-store.ts
var identity = z8.object({
  id: z8.string().regex(/^[a-f0-9]{64}$/).transform((value) => value),
  name: z8.string(),
  executablePath: z8.string().min(1).optional(),
  iconPath: z8.string().min(1).optional()
});
var sessionDecision = z8.object({
  identity,
  decision: z8.enum(["allow", "deny", "ask"]),
  revision: z8.number().int().nonnegative()
});
var application = z8.object({
  attributes: ApplicationAttributes.optional(),
  revoked: z8.number().int().nonnegative(),
  always: identity.optional(),
  alwaysDeny: identity.optional(),
  sessions: z8.record(z8.string(), sessionDecision)
});
var state = z8.object({
  migrated: z8.boolean(),
  applications: z8.record(z8.string().regex(/^[a-f0-9]{64}$/), application)
}).superRefine((value, context) => {
  for (const [id, app2] of Object.entries(value.applications)) {
    if (app2.always !== void 0 && app2.always.id !== id || app2.alwaysDeny !== void 0 && app2.alwaysDeny.id !== id || Object.values(app2.sessions).some((session) => session.identity.id !== id)) {
      context.addIssue({ code: "custom", message: "Application identity does not match its stored key" });
    }
    if (app2.always !== void 0 && app2.alwaysDeny !== void 0) {
      context.addIssue({ code: "custom", message: "Application cannot be both always allowed and always denied" });
    }
  }
});
var CuaPermissionStore = class {
  /**
   * @param ctx Provider context with optional profile and domain storage services.
   * @param legacy Grants imported on the first access to this profile's store.
   * @param waitMs Existing operation budget, also bounding profile-lock contention.
   */
  constructor(ctx2, legacy, waitMs) {
    this.ctx = ctx2;
    this.legacy = legacy;
    this.waitMs = waitMs;
    this.directory = ctx2.get("profileContext")?.dir;
    this.memory = this.importLegacy();
  }
  ctx;
  legacy;
  waitMs;
  directory;
  memory;
  pending = /* @__PURE__ */ new Set();
  tail = Promise.resolve();
  /** Whether this composition can retain application and session grants across restarts. */
  get persistent() {
    return this.directory !== void 0 && this.ctx.get("storageDomain") !== void 0;
  }
  /**
   * Serialize a read, write, or authorized dispatch against all other users of this profile.
   * @param signal Cancellation while waiting; admitted operations own their cancellation.
   * @param operation Work using fresh state. Native dispatch uses its separate application lease.
   * @returns The operation's result after its domain handle has closed.
   */
  withState(signal, operation2) {
    const pending = this.operate(signal, operation2);
    this.pending.add(pending);
    void pending.finally(() => {
      this.pending.delete(pending);
    }).catch(() => {
    });
    return pending;
  }
  /**
   * Coordinate native dispatch and persistent-denial revocation without blocking other applications.
   * @param id Validated native application identity.
   * @param signal Cancellation while waiting for admission.
   * @param operation Authorized dispatch or persistent-denial commit, after checking fresh state separately.
   * @returns Result after releasing the application lease.
   */
  withApplication(id, signal, operation2) {
    const pending = (async () => {
      signal.throwIfAborted();
      if (this.directory === void 0) return operation2();
      const directory = await realpath(this.directory);
      return withFileLock(join(directory, `cua-application-${id}`), operation2, { signal, waitMs: this.waitMs });
    })();
    this.pending.add(pending);
    void pending.finally(() => {
      this.pending.delete(pending);
    }).catch(() => {
    });
    return pending;
  }
  /** Join accepted operations before withdrawing this provider. */
  async drain() {
    await Promise.allSettled(this.pending);
  }
  async operate(signal, operation2) {
    if (this.directory === void 0) {
      const run = async () => {
        signal.throwIfAborted();
        return operation2({ state: this.memory, save: (next) => {
          this.memory = next;
          return Promise.resolve();
        } });
      };
      const pending = this.tail.then(run);
      this.tail = pending.then(() => {
      }, () => {
      });
      return pending;
    }
    const storage = this.ctx.get("storageDomain");
    if (storage === void 0) throw new Error("Profile application permissions require storageDomain");
    const directory = await realpath(this.directory);
    const name6 = `cua_permissions_${createHash2("sha256").update(directory).digest("hex")}`;
    const spec = defineDomain({ name: name6, version: 1, tables: {}, global: {
      schema: state,
      initial: { migrated: false, applications: {} }
    } });
    return withFileLock(join(directory, "cua-permissions"), async () => {
      const domain = await storage.open(spec);
      try {
        if (!domain.global.get().migrated) await domain.global.set(this.importLegacy());
        return await operation2({ state: domain.global.get(), save: (next) => domain.global.set(next) });
      } finally {
        await domain.close();
      }
    }, { signal, waitMs: this.waitMs });
  }
  importLegacy() {
    return { migrated: true, applications: Object.fromEntries(this.legacy.map((grant) => [grant.id, {
      revoked: 0,
      always: grant,
      sessions: {}
    }])) };
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/configuration.ts
var SCOPED_REPL_BY_DEFAULT = true;
function resolvePersistentExecution(programFormat = "function-body") {
  switch (programFormat) {
    case "script":
      return { executionMode: "vm-script", scriptPersistence: true, replScoped: false };
    case "function-body":
    case "repl":
      return { executionMode: "persistent-in-memory", scriptPersistence: false, replScoped: SCOPED_REPL_BY_DEFAULT };
    case "scoped-repl":
      return { executionMode: "persistent-in-memory", scriptPersistence: false, replScoped: true };
    /* v8 ignore next -- The runtime supplies the closed, typed program-format union. */
    default:
      return assertNever(programFormat);
  }
}

// third_party/dsh-cua/packages/computer-use/cua/src/application-access.ts
import { isDeepStrictEqual } from "node:util";
import { z as z9 } from "zod";
var ApplicationAuthorizationResult = z9.object({
  id: z9.string().regex(/^[a-f0-9]{64}$/).transform((value) => value),
  name: z9.string(),
  executablePath: z9.string().min(1).optional(),
  iconPath: z9.string().min(1).optional(),
  attributes: ApplicationAttributes.refine((attributes) => !Object.hasOwn(attributes, "cua.id"), "cua.id is assigned by the Host").optional()
});
var ApplicationAccess = class {
  /** @param ctx Host context owning this provider. @param options Live saved grants and profile persistence. */
  constructor(ctx2, options) {
    this.ctx = ctx2;
    this.options = options;
    ctx2.effect(() => () => this.dispose(), "cua-application-access.dispose");
  }
  ctx;
  options;
  clients = /* @__PURE__ */ new Map();
  active = /* @__PURE__ */ new Set();
  selections = /* @__PURE__ */ new Map();
  lifetime = new AbortController();
  handleListeners = /* @__PURE__ */ new Set();
  disposal;
  /**
   * Cancel consent waits and join owned operations.
   * @returns Completion after consent waits and active operations settle.
   */
  dispose() {
    return this.disposal ??= (async () => {
      this.lifetime.abort();
      await Promise.allSettled([this.options.store.drain(), ...[...this.active].map((operation2) => operation2.done.promise)]);
      for (const state2 of this.clients.values()) state2.offFailed();
      this.clients.clear();
    })();
  }
  /**
   * Project application decisions without requesting native permissions.
   * @returns Current saved grants and refused applications for the permission page.
   */
  async status() {
    return this.options.store.withState(this.lifetime.signal, ({ state: state2 }) => {
      const allowedApps = [], blockedApps = [];
      const seen = /* @__PURE__ */ new Set();
      for (const key of Object.keys(state2.applications)) {
        const id = key;
        if (seen.has(id)) continue;
        const group = matchingApplications(state2.applications, { id });
        for (const [member] of group) seen.add(member);
        const alwaysDenied = group.find(([, app2]) => app2.alwaysDeny)?.[1].alwaysDeny;
        if (alwaysDenied) blockedApps.push(alwaysDenied);
        else {
          const saved = group.find(([, app2]) => app2.always)?.[1].always;
          if (saved) allowedApps.push(saved);
          else {
            const denied = group.flatMap(([, app2]) => Object.values(app2.sessions)).find((session) => session.decision === "deny");
            if (denied) blockedApps.push(denied.identity);
          }
        }
      }
      return { allowedApps, blockedApps, persistentAvailable: this.options.store.persistent };
    });
  }
  /**
   * Read the native icon lookup target of one application from the decision a Session holds for it.
   * @param sessionId Session whose decision to read.
   * @param id Application the decision is stored by.
   * @returns Icon target, or else executable path; undefined without a decision or when it recorded neither.
   */
  sessionIconTarget(sessionId, id) {
    id = ApplicationAuthorizationResult.shape.id.parse(id);
    return this.options.store.withState(this.lifetime.signal, ({ state: state2 }) => {
      const identity2 = state2.applications[id]?.sessions[sessionId]?.identity;
      return identity2?.iconPath ?? identity2?.executablePath;
    });
  }
  /**
   * Observe changes to live native application handles on this Host.
   * @param listener Called after a handle is selected, forgotten, or invalidated.
   * @returns Disposer removing the listener.
   */
  onHandlesChanged(listener) {
    this.handleListeners.add(listener);
    return () => {
      this.handleListeners.delete(listener);
    };
  }
  /**
   * Read active application handles and their native icon targets grouped by the Agent that selected them.
   * @returns A snapshot keyed by Agent for each open native client. Each held application maps to its icon
   *   path, its executable path, or undefined when neither is available.
   */
  activeApplications() {
    const appsByAgent = /* @__PURE__ */ new Map();
    for (const [client2, { agent, handles }] of this.clients) {
      if (client2.disposed) continue;
      const apps = /* @__PURE__ */ new Map();
      for (const selection of handles.values()) {
        if (!selection.lifetime.signal.aborted) {
          apps.set(selection.identity.id, selection.identity.iconPath ?? selection.identity.executablePath);
        }
      }
      appsByAgent.set(agent, apps);
    }
    return appsByAgent;
  }
  /**
   * Remove saved always-allow decisions so future sessions ask again without interrupting active sessions.
   * @param id Application identity shown in the permission page.
   * @returns Completion after the saved decision is removed.
   */
  async revoke(id) {
    this.lifetime.signal.throwIfAborted();
    id = ApplicationAuthorizationResult.shape.id.parse(id);
    await this.options.store.withState(this.lifetime.signal, async (transaction) => {
      const applications = { ...transaction.state.applications };
      let changed = false;
      for (const [member, app2] of matchingApplications(applications, { id })) {
        if (app2.always === void 0) continue;
        if (!this.options.store.persistent) {
          throw new NativeError("APP_PERMISSION_NOT_PERSISTENT", "Application permissions cannot be saved in this composition");
        }
        changed = true;
        const { always: _always, ...rest } = app2;
        applications[member] = rest;
      }
      if (changed) await transaction.save({ ...transaction.state, applications });
    });
  }
  /** Clear persistent denials and session refusals without granting access or restoring old handles.
   * @param id Application selected by the human.
   * @returns Completion after the new asking policy is durable.
   */
  async retryApproval(id) {
    id = ApplicationAuthorizationResult.shape.id.parse(id);
    await this.options.store.withState(this.lifetime.signal, async (transaction) => {
      const applications = { ...transaction.state.applications };
      let changed = false;
      for (const [member, app2] of matchingApplications(applications, { id })) {
        const hasSessionDeny = Object.values(app2.sessions).some((session) => session.decision === "deny");
        if (app2.alwaysDeny === void 0 && !hasSessionDeny) continue;
        if (app2.alwaysDeny !== void 0 && !this.options.store.persistent) {
          throw new NativeError("APP_PERMISSION_NOT_PERSISTENT", "Application permissions cannot be saved in this composition");
        }
        changed = true;
        const { alwaysDeny: _alwaysDeny, ...rest } = app2;
        const sessions = hasSessionDeny ? Object.fromEntries(Object.entries(app2.sessions).map(([sessionId, session]) => {
          if (session.decision !== "deny") return [sessionId, session];
          return [sessionId, { ...session, decision: "ask", revision: session.revision + 1 }];
        })) : app2.sessions;
        applications[member] = { ...rest, sessions };
      }
      if (changed) await transaction.save({ ...transaction.state, applications });
    });
  }
  /**
   * Obtain consent for a freshly selected native handle. Free text never grants access.
   * @param agent Live agent requesting the application; a delegated agent shares its root Session's decision.
   * @param client Helper that issued the handle.
   * @param handle Helper handle for a running instance or an approved pending launch.
   * @param identity Native application identity and presentation.
   * @param signal Calling tool lifetime.
   * @param icon Native application icon for the permission card; never saved as an identity.
   * @param legacyPersistable Older helpers return false to exclude saved grants for this selection.
   * @returns Completion after consent. Concurrent selections under a saved grant reuse one session revision.
   * Refusals reject before launch, AX, screenshots, or input.
   */
  async select(agent, client2, handle, identity2, signal, icon, legacyPersistable) {
    const allowSavedGrants = legacyPersistable !== false;
    const observation = identity2;
    const sessionId = this.consentSession(agent);
    identity2 = { ...identity2 };
    const selection = () => this.withOperation(agent, client2, identity2, signal, async (signal2, op) => {
      signal2.throwIfAborted();
      const existing = client2.disposed ? void 0 : this.clients.get(client2)?.handles.get(handle);
      if (existing) {
        identity2.id = existing.identity.id;
        const permitted = await this.options.store.withState(signal2, async (transaction) => {
          const app2 = transaction.state.applications[identity2.id];
          if (!this.permitted(existing, app2)) return false;
          await this.save(transaction, identity2.id, app2, observation);
          return true;
        });
        if (permitted) return;
        this.invalidate(identity2.id, agent);
        throw new NativeError("APP_ACCESS_REVOKED", "Application access changed; acquire a fresh application handle after consent");
      }
      const requireOpenClient = () => {
        if (client2.disposed) throw new NativeError("NATIVE_CLOSED", "Helper is closed; acquire fresh application handles");
      };
      const grantSession = async (transaction, app2, remember) => {
        const revision = (app2.sessions[sessionId]?.revision ?? 0) + 1;
        const { attributes: _attributes2, ...grant2 } = identity2;
        await this.save(transaction, identity2.id, {
          ...app2,
          ...remember ? { always: grant2 } : {},
          sessions: { ...app2.sessions, [sessionId]: { identity: grant2, decision: "allow", revision } }
        }, observation);
        return { revoked: app2.revoked, revision };
      };
      const observed = await this.options.store.withState(signal2, async (transaction) => {
        signal2.throwIfAborted();
        const matches = matchingApplications(transaction.state.applications, observation);
        const resolved = matches.find(([, app3]) => app3.alwaysDeny) ?? matches.find(([, app3]) => allowSavedGrants && app3.always) ?? matches.find(([, app3]) => app3.sessions[sessionId]?.decision === "deny") ?? matches.find(([, app3]) => app3.sessions[sessionId]?.decision === "allow") ?? matches[0];
        if (resolved) identity2.id = resolved[0];
        const app2 = resolved?.[1] ?? this.empty();
        if (app2.alwaysDeny !== void 0) {
          const merged = applicationAttributes(
            observation,
            ...matches.map(([id, permission]) => ({ id, attributes: permission.attributes }))
          );
          return { syncDeny: matches.some(([, permission]) => !isDeepStrictEqual(permission.attributes, merged) || permission.always !== void 0 || Object.values(permission.sessions).some((session) => session.decision === "allow")) };
        }
        const saved = allowSavedGrants && app2.always !== void 0;
        const decision = app2.sessions[sessionId];
        if (!saved && decision?.decision === "deny") throw this.denied(identity2);
        if (!saved && decision?.decision !== "allow") {
          return {
            revision: decision?.revision,
            revoked: new Map(matches.map(([member, permission]) => [member, permission.revoked]))
          };
        }
        requireOpenClient();
        if (decision?.decision === "allow") {
          await this.save(transaction, identity2.id, app2, observation);
          return { authorized: { revoked: app2.revoked, revision: decision.revision } };
        }
        return { authorized: await grantSession(transaction, app2, true) };
      });
      if (observed.syncDeny !== void 0) {
        if (observed.syncDeny) await this.denyAlways(identity2, observation, signal2, op, false);
        throw this.deniedAlways(identity2);
      }
      let authorized;
      if (observed.authorized !== void 0) {
        authorized = observed.authorized;
      } else {
        requireOpenClient();
        const questions = this.ctx.get("userQuestions");
        if (!questions) throw new NativeError("APP_APPROVAL_UNAVAILABLE", "No human answerer is available for application access");
        const options = [{ label: "Allow for this session" }, { label: "Deny" }];
        const offerRemember = allowSavedGrants && this.options.store.persistent;
        if (offerRemember) options.push({ label: "Always allow" }, { label: "Always deny" });
        const display = offerRemember ? applicationAccessDisplay : sessionApplicationAccessDisplay;
        let result;
        try {
          result = await questions.ask({ agent, signal: signal2, questions: [{
            id: "cua-app-access",
            question: `Allow computer use to launch if needed, read, capture, and control ${identity2.name}?`,
            detail: display.detail.en,
            options,
            intent: {
              kind: "approval",
              approve: "Allow for this session",
              reject: "Deny",
              ...offerRemember ? { remember: { approve: "Always allow", reject: "Always deny" } } : {},
              subject: { name: identity2.name, ...icon === void 0 ? {} : { icon } },
              display
            }
          }] });
        } catch (error) {
          if (error instanceof UserQuestionError && error.code === "ASK_CANCELLED") {
            throw this.denied(identity2);
          }
          if (error instanceof UserQuestionError && error.code === "DELEGATED_CALLER") {
            throw new NativeError("APP_APPROVAL_UNAVAILABLE", `Application approval is unavailable in delegated tasks; use send_message to ask the root agent to approve ${identity2.name} for this session, then retry`);
          }
          throw error;
        }
        signal2.throwIfAborted();
        const answer = result.answers.find((answer2) => answer2.id === "cua-app-access");
        const chosen = answer && !answer.custom?.trim() && answer.selected.length === 1 ? answer.selected[0] : void 0;
        let scope2;
        if (chosen === "Allow for this session") scope2 = "session";
        else if (chosen === "Always allow" && offerRemember && this.options.store.persistent) scope2 = "persistent";
        else if (chosen === "Always deny" && offerRemember && this.options.store.persistent) {
          await this.denyAlways(identity2, observation, signal2, op);
          throw this.deniedAlways(identity2);
        } else {
          throw this.denied(identity2);
        }
        requireOpenClient();
        authorized = await this.options.store.withState(signal2, (transaction) => {
          signal2.throwIfAborted();
          const matches = matchingApplications(transaction.state.applications, { ...observation, id: identity2.id });
          const app2 = transaction.state.applications[identity2.id] ?? this.empty();
          if (matches.some(([member, permission]) => permission.alwaysDeny !== void 0 || permission.revoked !== (observed.revoked.get(member) ?? 0)) || app2.sessions[sessionId]?.revision !== observed.revision) {
            throw new NativeError("APP_ACCESS_REVOKED", "Application consent changed while awaiting approval; select the application again");
          }
          if (scope2 === "persistent" && !this.options.store.persistent) throw this.denied(identity2);
          return grantSession(transaction, app2, scope2 === "persistent");
        });
      }
      signal2.throwIfAborted();
      requireOpenClient();
      let state2 = this.clients.get(client2);
      if (state2 === void 0) {
        state2 = {
          agent,
          handles: /* @__PURE__ */ new Map(),
          offFailed: client2.onFailed(() => {
            this.notifyHandlesChanged();
          })
        };
        this.clients.set(client2, state2);
      }
      const { attributes: _attributes, ...grant } = identity2;
      let replaced = false;
      for (const [previous, previousState] of this.clients) if (previousState.agent === agent && previous !== client2) {
        for (const selected of previousState.handles.values()) selected.lifetime.abort();
        previousState.offFailed();
        this.clients.delete(previous);
        replaced = true;
      }
      if (replaced) this.notifyHandlesChanged();
      state2.handles.set(handle, {
        identity: grant,
        sessionId,
        revoked: authorized.revoked,
        revision: authorized.revision,
        lifetime: new AbortController()
      });
      this.notifyHandlesChanged();
    });
    await this.selectInOrder(agent, observation, selection);
  }
  /**
   * Enforce live consent at the operation that dispatches native work.
   * @param client Helper owning the application handle.
   * @param handle Selected application.
   * @param signal Calling tool lifetime.
   * @param dispatch One native operation, with revocation cancellation.
   * @param prepare Optional interactive preparation outside the application lock. Dispatch rechecks access after it settles.
   * @returns The native result, with no implicit retry after consent or cancellation.
   */
  async run(client2, handle, signal, dispatch, prepare) {
    const { agent, selected, lifetime: lifetime2, requireAccess } = this.authorizedHandle(client2, handle, signal);
    if (prepare) {
      await requireAccess();
      await prepare(lifetime2);
      lifetime2.throwIfAborted();
    }
    return this.options.store.withApplication(selected.identity.id, lifetime2, async () => {
      await requireAccess();
      return this.withOperation(agent, client2, selected.identity, lifetime2, dispatch);
    });
  }
  /**
   * Read helper-owned metadata without queuing behind desktop input. Consent is checked again before delivery.
   * @param client Helper that holds the cached data.
   * @param handle Selected application.
   * @param signal Calling step lifetime.
   * @param read Read-only cache query, cancelled on local revocation.
   * @returns The result while the original grant remains valid.
   */
  async readCached(client2, handle, signal, read) {
    const { agent, selected, lifetime: lifetime2, requireAccess } = this.authorizedHandle(client2, handle, signal);
    return this.withOperation(agent, client2, selected.identity, lifetime2, async (authorized) => {
      await requireAccess();
      const result = await read(authorized);
      await requireAccess();
      return result;
    });
  }
  /**
   * Read the consented application behind a selected handle without checking saved access.
   * @param client Helper that issued the handle.
   * @param handle Selected application.
   * @returns The application identity and native presentation for the selected handle, or undefined for an unselected handle.
   */
  selectedApplication(client2, handle) {
    return this.clients.get(client2)?.handles.get(handle)?.identity;
  }
  authorizedHandle(client2, handle, signal) {
    const state2 = this.clients.get(client2);
    const selected = state2?.handles.get(handle);
    if (!state2 || !selected) throw new NativeError("APP_ACCESS_REQUIRED", "Select the application with getApp and obtain user consent before reading or controlling it");
    if (selected.lifetime.signal.aborted) throw new NativeError("APP_ACCESS_REVOKED", "Application access was revoked; stop using this application");
    const lifetime2 = AbortSignal.any([signal, this.lifetime.signal, selected.lifetime.signal]);
    const requireAccess = async () => {
      const permitted = await this.options.store.withState(lifetime2, ({ state: permissions }) => this.permitted(selected, permissions.applications[selected.identity.id]));
      if (!permitted) {
        this.invalidate(selected.identity.id, state2.agent);
        throw new NativeError("APP_ACCESS_REVOKED", "Application access was revoked; stop using this application");
      }
      if (client2.disposed) throw new NativeError("NATIVE_CLOSED", "Helper is closed; acquire fresh application handles");
    };
    return { agent: state2.agent, selected, lifetime: lifetime2, requireAccess };
  }
  /**
   * Resolve the Session whose application decision governs this Agent. A
   * delegated Agent uses its live subagent tree root; ordinary, forked, and
   * side Sessions keep their own. Without the subagents service or an active
   * runtime owner, the Agent's own Session applies.
   * @param agent Agent requesting the application.
   * @returns the Session identity whose decision applies.
   */
  consentSession(agent) {
    const subagents = this.ctx.get("subagents");
    if (subagents === void 0) return agent.id;
    try {
      return subagents.rootOf(agent).session.id;
    } catch (error) {
      if (error instanceof HarnessError && error.code === "UNAUTHORIZED") return agent.id;
      throw error;
    }
  }
  async selectInOrder(agent, identity2, select) {
    const selections = this.selections.get(agent.id) ?? /* @__PURE__ */ new Map();
    this.selections.set(agent.id, selections);
    const matches = matchingApplications(Object.fromEntries(selections), identity2);
    const id = matches[0]?.[0] ?? identity2.id;
    const attributes = applicationAttributes(identity2, ...matches.map(([id2, pending2]) => ({ id: id2, attributes: pending2.attributes })));
    const operation2 = Promise.allSettled(matches.map(([, pending2]) => pending2.done)).then(select);
    const pending = { attributes, done: operation2 };
    selections.set(id, pending);
    try {
      await operation2;
    } finally {
      if (selections.get(id) === pending) selections.delete(id);
      if (selections.size === 0) this.selections.delete(agent.id);
    }
  }
  async withOperation(agent, client2, identity2, signal, dispatch) {
    const operation2 = { agent, client: client2, identity: identity2, controller: new AbortController(), done: Promise.withResolvers() };
    this.active.add(operation2);
    const lifetime2 = AbortSignal.any([signal, this.lifetime.signal, operation2.controller.signal]);
    try {
      lifetime2.throwIfAborted();
      const result = await dispatch(lifetime2, operation2);
      lifetime2.throwIfAborted();
      return result;
    } catch (error) {
      if (operation2.controller.signal.aborted) throw operation2.controller.signal.reason;
      throw error;
    } finally {
      this.active.delete(operation2);
      operation2.done.resolve();
    }
  }
  /**
   * Release the disposed agent's handles while retaining its session decisions.
   * @param agent Disposed agent whose selected handles are released.
   */
  forget(agent) {
    let removed = false;
    for (const [client2, state2] of this.clients) if (state2.agent === agent) {
      state2.offFailed();
      this.clients.delete(client2);
      removed = true;
    }
    if (removed) this.notifyHandlesChanged();
  }
  permitted(selection, app2) {
    if (app2 === void 0 || app2.alwaysDeny !== void 0) return false;
    const session = app2.sessions[selection.sessionId];
    return !selection.lifetime.signal.aborted && app2.revoked === selection.revoked && session?.decision === "allow" && session.revision === selection.revision;
  }
  denied(identity2) {
    return new NativeError("APP_ACCESS_DENIED", `User denied access to "${identity2.name}". Do not use another tool to bypass this decision.`);
  }
  deniedAlways(identity2) {
    return new NativeError(
      "APP_ACCESS_DENIED",
      `User denied this and all future access to "${identity2.name}". Do not use another tool to bypass this decision.`
    );
  }
  async denyAlways(identity2, observation, signal, currentOperation, recordSelf = true) {
    const clients = /* @__PURE__ */ new Set();
    const operations = /* @__PURE__ */ new Set();
    const members = /* @__PURE__ */ new Set([identity2.id]);
    let complete = false;
    while (!complete) {
      await this.options.store.withState(signal, ({ state: state2 }) => {
        for (const [member] of matchingApplications(state2.applications, { ...observation, id: identity2.id })) members.add(member);
      });
      for (const member of members) this.abortMember(member, clients, operations, void 0, currentOperation, true);
      complete = await this.withApplications([...members].sort(), signal, () => this.options.store.withState(signal, async (transaction) => {
        signal.throwIfAborted();
        if (recordSelf && !this.options.store.persistent) throw this.denied(identity2);
        const applications = { ...transaction.state.applications };
        const matches = matchingApplications(applications, { ...observation, id: identity2.id });
        if (matches.some(([member]) => !members.has(member))) return false;
        let matchedSelf = false;
        for (const [member, permission] of matches) {
          if (member === identity2.id) matchedSelf = true;
          const hasAllow = permission.always !== void 0 || Object.values(permission.sessions).some((session) => session.decision === "allow");
          if (!recordSelf && !hasAllow) continue;
          const { always: _always, ...rest } = permission;
          applications[member] = {
            ...rest,
            revoked: permission.revoked + 1,
            sessions: Object.fromEntries(Object.entries(permission.sessions).map(([sessionId, session]) => [
              sessionId,
              session.decision === "allow" ? { ...session, decision: "ask", revision: session.revision + 1 } : session
            ]))
          };
        }
        if (recordSelf) {
          const { attributes: _attributes, ...grant } = identity2;
          const base = applications[identity2.id] ?? this.empty();
          applications[identity2.id] = {
            ...base,
            revoked: matchedSelf ? base.revoked : base.revoked + 1,
            alwaysDeny: grant
          };
        }
        const updatedMatches = matchingApplications(applications, { ...observation, id: identity2.id });
        const attributes = applicationAttributes(
          observation,
          ...updatedMatches.map(([id, permission]) => ({ id, attributes: permission.attributes }))
        );
        for (const [member, permission] of updatedMatches) applications[member] = { ...permission, attributes };
        await transaction.save({ ...transaction.state, applications });
        return true;
      }));
    }
    const results = await Promise.allSettled([
      ...[...clients].map((client2) => client2.dispose()),
      ...[...operations].map((operation2) => operation2.done.promise)
    ]);
    for (const result of results) if (result.status === "rejected") {
      this.ctx.logger.error("dsh-cua helper cleanup failed after persistent denial: %s", result.reason);
    }
  }
  abortMember(id, clients, operations, agent, exclude, permanent = false) {
    for (const [client2, state2] of this.clients) for (const selection of state2.handles.values()) if (selection.identity.id === id && (agent === void 0 || state2.agent.id === agent.id)) {
      selection.lifetime.abort(new NativeError("APP_ACCESS_REVOKED", "Application access was revoked; stop using this application"));
      clients.add(client2);
    }
    for (const operation2 of this.active) if (operation2 !== exclude && operation2.identity.id === id && (agent === void 0 || operation2.agent.id === agent.id)) {
      operation2.controller.abort(permanent ? this.deniedAlways(operation2.identity) : this.denied(operation2.identity));
      operations.add(operation2);
      clients.add(operation2.client);
    }
    if (clients.size > 0) this.notifyHandlesChanged();
  }
  invalidate(id, agent) {
    const clients = /* @__PURE__ */ new Set();
    this.abortMember(id, clients, /* @__PURE__ */ new Set(), agent);
    for (const client2 of clients) client2.invalidate();
  }
  notifyHandlesChanged() {
    for (const listener of [...this.handleListeners]) {
      try {
        listener();
      } catch (error) {
        this.ctx.logger.warn("dsh-cua handle listener failed: %s", error);
      }
    }
  }
  withApplications(ids, signal, operation2) {
    const [id, ...rest] = ids;
    return id === void 0 ? operation2() : this.options.store.withApplication(id, signal, () => this.withApplications(rest, signal, operation2));
  }
  empty() {
    return { revoked: 0, sessions: {} };
  }
  save(transaction, id, app2, observation) {
    const applications = { ...transaction.state.applications, [id]: app2 };
    const matches = matchingApplications(applications, { ...observation, id });
    const attributes = applicationAttributes(observation, ...matches.map(([id2, app3]) => ({ id: id2, attributes: app3.attributes })));
    for (const [member, permission] of matches) applications[member] = { ...permission, attributes };
    return isDeepStrictEqual(transaction.state.applications, applications) ? Promise.resolve() : transaction.save({ ...transaction.state, applications });
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/access.ts
import { z as z11 } from "zod";

// third_party/dsh-cua/packages/computer-use/cua/src/protocol.ts
import { Buffer as Buffer4 } from "node:buffer";
import { z as z10 } from "zod";
var windowId = z10.string().min(1);
var pixelDimension = z10.number().int().positive().max(2 ** 32 - 1);
var point = z10.number().nonnegative();
var relativePoint = z10.number().int().min(0).max(999);
var traversalLimit = z10.number().min(1).multipleOf(1);
var nativeTraversalLimits = z10.object({
  maxElements: z10.number().int().min(1).max(1e4),
  maxDepth: z10.number().int().min(1).max(100)
}).strict();
var app = { appHandle: z10.string().min(1) };
var pointer = {
  mouseButton: z10.enum(["left", "right", "middle"]).optional(),
  modifiers: z10.array(z10.enum(["command", "control", "ctrl", "option", "alt", "shift", "win", "fn"])).optional()
};
var click = {
  ...pointer,
  clickCount: z10.union([z10.literal(1), z10.literal(2)]).optional(),
  holdMs: z10.number().int().nonnegative().optional().describe("Milliseconds between each mouse press and release; omitted for an ordinary click.")
};
var window = { ...app, windowId };
var jsonValue = z10.json();
var elementId = z10.string().min(1).describe("Opaque string defined by the platform provider, valid for at least the lifetime of one snapshot.");
var snapshot = { ...app, windowId: windowId.optional(), snapshotId: z10.string().min(1), elementId };
var coordinate = { ...window, snapshotId: z10.string().min(1).optional(), x: point, y: point };
var absoluteCoordinate = { ...coordinate, relative: z10.literal(false).optional().describe("Omitted or false uses pixels in the latest screenshot returned by this tool.") };
var relativeCoordinate = { ...coordinate, relative: z10.literal(true).describe("Use integer thousandths of the window width and height, from 0 to 999."), x: relativePoint, y: relativePoint };
var bounds = z10.object({
  x: z10.number(),
  y: z10.number(),
  width: z10.number().nonnegative(),
  height: z10.number().nonnegative()
});
var operation = (method, params) => z10.object({
  method: z10.literal(method),
  params: z10.object(params).strict()
}).strict();
var imageBase64 = z10.string().min(1).refine((value) => Buffer4.from(value, "base64").toString("base64") === value, {
  message: "Expected canonical base64 image data"
});
var MouseMoveTargets = [
  z10.object(snapshot).strict(),
  z10.object(absoluteCoordinate).strict(),
  z10.object(relativeCoordinate).strict()
];
var dragTargets = [
  z10.object({
    ...window,
    ...pointer,
    snapshotId: z10.string().min(1).optional(),
    relative: z10.literal(false).optional(),
    fromX: point,
    fromY: point,
    toX: point,
    toY: point
  }).strict(),
  z10.object({
    ...window,
    ...pointer,
    snapshotId: z10.string().min(1).optional(),
    relative: relativeCoordinate.relative,
    fromX: relativePoint,
    fromY: relativePoint,
    toX: relativePoint,
    toY: relativePoint
  }).strict()
];
var systemInputOption = {
  useSystemInput: z10.boolean().optional().describe("True sends system keyboard or mouse input and presses any requested keyboard modifiers. Omitted or false uses the provider default.")
};
var toggle = z10.object({ ...window, mouseButton: pointer.mouseButton.unwrap(), direction: z10.enum(["down", "up"]) }).strict();
function requestSchema(input2) {
  return z10.discriminatedUnion("method", [
    operation("getCapabilities", {}),
    operation("listApps", {}),
    operation("findApps", { query: z10.string().nullable() }),
    operation("getApp", { selector: z10.string().min(1) }),
    operation("launchApp", app),
    operation("activate", app),
    operation("show", { ...app, windowId: windowId.optional() }),
    operation("listWindows", app),
    operation("getState", {
      ...app,
      windowId: windowId.optional(),
      includeMenus: z10.boolean().optional().describe("Expand menu contents; omitted or false shows menu-bar entries only."),
      details: z10.boolean().optional().describe("Include identifiers, global native bounds and complete action names."),
      showDiff: z10.boolean().optional().describe("Request changes since the previous comparable tree. Omit or pass false to request the full tree."),
      maxElements: traversalLimit.optional().describe("Maximum nodes to visit on this read. Omission uses the provider setting."),
      maxDepth: traversalLimit.optional().describe("Maximum depth to traverse on this read. Omission uses the provider setting.")
    }),
    operation("listActions", snapshot),
    operation("getActionSchema", { action: z10.string().min(1) }),
    operation("performAction", { ...snapshot, action: z10.string().min(1), argument: jsonValue.optional() }),
    operation("invoke", snapshot),
    z10.object({ method: z10.literal("toggleMouse"), params: toggle.extend(input2) }).strict(),
    z10.object({ method: z10.literal("mouseMove"), params: z10.union(MouseMoveTargets.map((target2) => target2.extend(input2))) }).strict(),
    z10.object({ method: z10.literal("click"), params: z10.union([
      z10.object({ ...snapshot, ...click, ...input2 }).strict(),
      z10.object({ ...absoluteCoordinate, ...click, ...input2 }).strict(),
      z10.object({ ...relativeCoordinate, ...click, ...input2 }).strict()
    ]) }).strict(),
    operation("setValue", { ...snapshot, value: jsonValue }),
    operation("selectText", {
      ...snapshot,
      text: z10.string().min(1),
      prefix: z10.string().optional(),
      suffix: z10.string().optional(),
      selectionType: z10.enum(["text", "cursor_before", "cursor_after"]).optional()
    }),
    operation("typeText", { ...app, windowId: windowId.optional(), text: z10.string() }),
    operation("paste", { ...app, windowId: windowId.optional(), text: z10.string(), format: z10.enum(["text", "html"]).optional() }),
    operation("pressKey", { ...app, ...input2, windowId: windowId.optional(), key: z10.string().min(1), modifiers: z10.array(z10.string()).optional() }),
    operation("sendKeyEvent", { ...app, ...input2, windowId: windowId.optional(), key: z10.string().min(1), direction: z10.enum(["down", "up"]) }),
    z10.object({ method: z10.literal("scroll"), params: z10.union([
      z10.object({
        ...absoluteCoordinate,
        deltaLinesX: z10.number().int().min(-10).max(10),
        deltaLinesY: z10.number().int().min(-10).max(10)
      }).strict(),
      z10.object({
        ...relativeCoordinate,
        deltaLinesX: z10.number().int().min(-10).max(10),
        deltaLinesY: z10.number().int().min(-10).max(10)
      }).strict()
    ]) }).strict(),
    z10.object({ method: z10.literal("drag"), params: z10.union(dragTargets.map((target2) => target2.extend(input2))) }).strict(),
    operation("screenshot", window)
  ]);
}
var Request = requestSchema({});
var SystemInputRequest = requestSchema(systemInputOption);
var NativeResourceParameters = {
  getState: nativeTraversalLimits,
  drag: z10.object({ durationMs: z10.number().int().min(1).max(5e3), steps: z10.number().int().min(1).max(240) }).strict(),
  paste: z10.object({
    maxClipboardBytes: z10.number().int().min(1024),
    pasteReadTimeoutMs: z10.number().int().min(1).max(2 ** 31 - 1),
    ...nativeTraversalLimits.shape
  }).strict(),
  findApps: z10.object({ maxAppMatches: z10.number().int().min(1).max(1e3) }).strict()
};
var NativeOnlyOperations = [
  operation("permissionStatus", {}),
  operation("applicationIcons", { paths: z10.array(z10.string().min(1)) }),
  operation("requestPermission", { permission: z10.enum(["accessibility", "screenRecording"]) }),
  operation("openPermissionSettings", { permission: z10.enum(["accessibility", "screenRecording"]) }),
  operation("getHeldInputs", {}),
  operation("releaseHeldInputs", {})
];
var AppResult = z10.object({
  appHandle: z10.string().min(1).transform((value) => value),
  name: z10.string(),
  bundleId: z10.string().optional(),
  running: z10.boolean()
});
var processId = z10.number().int().positive().max(2 ** 31 - 1);
var appProcess = z10.discriminatedUnion("isRunning", [
  z10.object({ isRunning: z10.literal(true), pid: processId.optional() }),
  z10.object({ isRunning: z10.literal(false) })
]);
var appIdentity = z10.string().min(1).nullable();
var NativeAppsResult = z10.array(z10.intersection(z10.union([
  appProcess,
  z10.object({ isRunning: z10.literal(true).default(true), pid: processId })
]), z10.object({
  id: z10.string().min(1).optional(),
  identity: appIdentity,
  name: z10.string(),
  bundleId: z10.string().optional()
})));
var AppsResult = z10.array(z10.intersection(appProcess, z10.object({
  id: z10.string().min(1),
  identity: appIdentity,
  displayName: z10.string()
})));
var WindowsResult = z10.array(z10.object({
  windowId,
  appName: z10.string(),
  title: z10.string(),
  bounds,
  isOnScreen: z10.boolean(),
  onCurrentSpace: z10.boolean().nullable()
}));
var StateResult = z10.object({
  appHandle: z10.string().min(1).transform((value) => value),
  windowId: windowId.nullable(),
  focusedWindowId: windowId.nullable().optional(),
  snapshotId: z10.string().min(1).transform((value) => value),
  tree: z10.string(),
  windows: WindowsResult,
  truncated: z10.boolean(),
  hasUnreadableElements: z10.boolean().optional()
});
var ActionNamesResult = z10.array(z10.string());
var ActionSchemaResult = z10.object({
  type: z10.literal("object"),
  properties: z10.object({ argument: z10.record(z10.string(), jsonValue) }).strict(),
  required: z10.union([z10.tuple([]), z10.tuple([z10.literal("argument")])]),
  additionalProperties: z10.literal(false)
}).strict().transform((schema) => schema);
var NativeScreenshotResult = z10.object({
  mimeType: z10.literal("image/png"),
  data: imageBase64,
  pixelWidth: pixelDimension,
  pixelHeight: pixelDimension,
  windowId,
  bounds: bounds.extend({ width: z10.number().positive(), height: z10.number().positive() }),
  coordinateSpace: z10.enum(["window-points", "window-pixels"])
});
var ScreenshotResult = NativeScreenshotResult.extend({
  mimeType: z10.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  coordinateSpace: z10.literal("screenshot-pixels")
});
var CapabilitiesResult = z10.object({
  platform: z10.string(),
  permissions: z10.object({ accessibility: z10.boolean(), screenRecording: z10.boolean() }),
  /** Whether the provider supports application-level accessibility observations. */
  appLevelAccessibility: z10.boolean(),
  /** Whether mouseMove, toggleMouse, click, drag, pressKey, and sendKeyEvent accept explicit system input. */
  systemInput: z10.boolean().default(false),
  /** Scopes that support keyboard input. */
  keyboard: z10.array(z10.enum(["app", "window"])),
  sessionLocked: z10.boolean().nullable(),
  methods: z10.array(z10.string()),
  coordinateSpace: z10.literal("screenshot-pixels"),
  browser: z10.literal(false)
});
var ActionResult = z10.object({
  /** True when the provider successfully executed the operation; false when no applicable operation was found. */
  dispatched: z10.boolean(),
  /** Sampled foreground change; omitted when the provider does not sample this action, null when a requested sample was unavailable. */
  foregroundChanged: z10.boolean().nullable().optional()
});
var HoverResult = ActionResult.extend({
  hoverRoute: z10.enum(["accessibility", "system-pointer", "window-message"]),
  systemPointerMoved: z10.boolean()
});
var ShowResult = ActionResult.extend({ windowId: windowId.nullable(), foregroundChanged: z10.boolean().nullable() });
var ApplicationIcon = z10.string().max(65536).regex(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/);

// third_party/dsh-cua/packages/computer-use/cua/src/session-apps.ts
var SESSION_APP_ACTIVE_MS = 6e4;
var EMPTY_TRACKED_APPS = [];
var EMPTY_SESSION_APPS = [];
function recordAppAccess(current, event, operatorSessionId, time, iconTarget) {
  const known = current.findIndex((entry) => entry.appId === event.appId);
  const existing = known === -1 ? void 0 : current[known];
  const row = {
    appId: event.appId,
    appName: event.appName,
    lastUsedAt: time,
    recentOperations: { ...existing?.recentOperations, [operatorSessionId]: time },
    iconTarget
  };
  if (existing === void 0) return [...current, row];
  return current.map((entry, index) => index === known ? row : entry);
}
function pruneSessionAppOperations(current, keep) {
  let changed = false;
  const next = [];
  for (const entry of current) {
    const kept = {};
    let entryChanged = false;
    for (const [operatorKey, operatedAt] of Object.entries(entry.recentOperations)) {
      if (keep(operatorKey, entry.appId)) kept[operatorKey] = operatedAt;
      else entryChanged = true;
    }
    if (entryChanged) {
      changed = true;
      next.push({ ...entry, recentOperations: kept });
    } else {
      next.push(entry);
    }
  }
  return changed ? next : current;
}
function projectSessionApps(current, holders, isSessionRunning, now) {
  if (current.length === 0) return { apps: EMPTY_SESSION_APPS, nextExpiryAt: void 0 };
  let nextExpiryAt;
  const apps = current.map((entry) => {
    let status = "inactive";
    let latestActiveAt;
    for (const [operatorId, applications] of holders) {
      if (!applications.has(entry.appId)) continue;
      status = "done";
      const operatedAt = entry.recentOperations[operatorId];
      if (operatedAt !== void 0 && now - operatedAt < SESSION_APP_ACTIVE_MS && isSessionRunning(operatorId) && (latestActiveAt === void 0 || operatedAt > latestActiveAt)) latestActiveAt = operatedAt;
    }
    if (latestActiveAt !== void 0) {
      status = "running";
      const expiry = latestActiveAt + SESSION_APP_ACTIVE_MS;
      if (nextExpiryAt === void 0 || expiry < nextExpiryAt) nextExpiryAt = expiry;
    }
    return {
      appId: entry.appId,
      appName: entry.appName,
      lastUsedAt: entry.lastUsedAt,
      status
    };
  });
  return { apps, nextExpiryAt };
}
function sameSessionApps(left, right) {
  if (left.length !== right.length) return false;
  return left.every((a, index) => {
    const b = right[index];
    return a.appId === b.appId && a.appName === b.appName && a.lastUsedAt === b.lastUsedAt && a.status === b.status;
  });
}

// third_party/dsh-cua/packages/computer-use/cua/src/access.ts
var EMPTY_HOLDERS = /* @__PURE__ */ new Map();
var permissionProcess = z11.object({ path: z11.string().optional(), name: z11.string().optional() });
var macPermissionProcess = permissionProcess.extend({ pid: z11.number().int().positive() });
var systemPermissions = z11.discriminatedUnion("platform", [z11.object({
  platform: z11.literal("darwin"),
  accessibility: z11.boolean(),
  screenRecording: z11.boolean(),
  helper: macPermissionProcess,
  parent: macPermissionProcess,
  launchApplication: z11.object({ name: z11.string().min(1), path: z11.string().min(1), icon: ApplicationIcon.optional() }).optional()
}), z11.object({
  platform: z11.literal("windows"),
  sessionLocked: z11.boolean().nullable(),
  captureAvailable: z11.boolean(),
  elevated: z11.boolean(),
  helper: permissionProcess
})]);
var _retryApproval_dec, _sessionApps_dec, _sessionAppIcon_dec, _revoke_dec, _openSettings_dec, _requestPermission_dec, _applicationIcons_dec, _systemStatus_dec, _applications_dec, _enablePersistentPtc_dec, _ptcConfiguration_dec, _animationsAvailable_dec, _previewAvailable_dec, _setSystemInputBlocked_dec, _systemInputConfiguration_dec, _a2, _init2;
var CuaAccess = class extends (_a2 = TypertRemoteService, _systemInputConfiguration_dec = [Remote], _setSystemInputBlocked_dec = [Remote], _previewAvailable_dec = [Remote], _animationsAvailable_dec = [Remote], _ptcConfiguration_dec = [Remote], _enablePersistentPtc_dec = [Remote], _applications_dec = [Remote], _systemStatus_dec = [Remote], _applicationIcons_dec = [Remote], _requestPermission_dec = [Remote], _openSettings_dec = [Remote], _revoke_dec = [Remote], _sessionAppIcon_dec = [Remote], _sessionApps_dec = [Remote({ mode: "stream" })], _retryApproval_dec = [Remote], _a2) {
  /**
   * @param ctx Provider context.
   * @param policy Application decision owner.
   * @param control Serialized native permission dispatch.
   * @param permissionParameters Provider-owned native parameters for the selected action and Client language.
   * @param systemInputBlocked Current profile setting when the provider supports explicit system input.
   * @param systemInputEntry Entry owning the applied input policy.
   */
  constructor(ctx2, policy, control, permissionParameters, systemInputBlocked, systemInputEntry) {
    super(ctx2, "cuaAccess");
    this.policy = policy;
    this.control = control;
    this.permissionParameters = permissionParameters;
    this.systemInputBlocked = systemInputBlocked;
    this.systemInputEntry = systemInputEntry;
    __runInitializers(_init2, 5, this);
    __publicField(this, "lifetime", new AbortController());
    __publicField(this, "trackedApps", /* @__PURE__ */ new Map());
    __publicField(this, "publishedApps", /* @__PURE__ */ new Map());
    __publicField(this, "appViewers", /* @__PURE__ */ new Map());
    __publicField(this, "appStatusTimer");
    ctx2.on("cua/operation-submit", ({ sessionId, method, target: target2 }) => {
      if (target2 === void 0 || target2.windowId === void 0 && method !== "launchApp") return;
      const agent = ctx2.agents.get(sessionId);
      if (agent === void 0) return;
      const now = Date.now();
      const appsByAgent = policy.activeApplications();
      const iconTarget = appsByAgent.get(agent)?.get(target2.appId);
      for (const ownerId of this.panelSessions(agent)) {
        const current = this.trackedApps.get(ownerId) ?? EMPTY_TRACKED_APPS;
        this.trackedApps.set(ownerId, recordAppAccess(current, target2, sessionId, now, iconTarget));
      }
      this.reconcileAllApps(appsByAgent, now);
    });
    ctx2.on("session/event", (_session, event) => {
      if ((event.type === "turn/start" || event.type === "turn/end") && this.trackedApps.size > 0) {
        this.reconcileAllApps();
      }
    });
    ctx2.effect(() => policy.onHandlesChanged(() => {
      if (this.trackedApps.size > 0) this.reconcileAllApps();
    }), "cua-access.handles");
    ctx2.on("agent/disposed", ({ agent }) => {
      const hadOwn = this.trackedApps.delete(agent.id);
      this.publishedApps.delete(agent.id);
      if (hadOwn) this.notifyAppViewers(agent.id);
      const appsByAgent = policy.activeApplications();
      if (hadOwn || appsByAgent.has(agent)) this.reconcileAllApps(appsByAgent);
    });
    ctx2.effect(() => () => {
      this.lifetime.abort();
      clearTimeout(this.appStatusTimer);
      this.appStatusTimer = void 0;
      this.trackedApps.clear();
      this.publishedApps.clear();
    }, "cua-access.apps");
  }
  policy;
  control;
  permissionParameters;
  systemInputBlocked;
  systemInputEntry;
  panelSessions(agent) {
    const rootId = this.policy.consentSession(agent);
    return rootId === agent.id ? [agent.id] : [agent.id, rootId];
  }
  isOperatorRunning(sessionId) {
    const agents = this.ctx.get("agents");
    if (agents === void 0) return false;
    const agent = agents.get(sessionId);
    return agent !== void 0 && agents.turnBoundaryOf(agent.session).openTurnStartSeq !== null;
  }
  reconcileAllApps(appsByAgent = this.policy.activeApplications(), now = Date.now()) {
    clearTimeout(this.appStatusTimer);
    this.appStatusTimer = void 0;
    if (this.trackedApps.size === 0) return;
    const panels = /* @__PURE__ */ new Map();
    for (const [agent, apps] of appsByAgent) {
      for (const panelId of this.panelSessions(agent)) {
        if (!this.trackedApps.has(panelId)) continue;
        let holders = panels.get(panelId);
        if (holders === void 0) {
          holders = /* @__PURE__ */ new Map();
          panels.set(panelId, holders);
        }
        holders.set(agent.id, apps);
      }
    }
    const isRunning = (sessionId) => this.isOperatorRunning(sessionId);
    let earliest;
    for (const [sessionId, current] of this.trackedApps) {
      const holders = panels.get(sessionId) ?? EMPTY_HOLDERS;
      const tracked = pruneSessionAppOperations(current, (operatorId, appId) => holders.get(operatorId)?.has(appId) === true);
      if (tracked !== current) this.trackedApps.set(sessionId, tracked);
      const { apps, nextExpiryAt } = projectSessionApps(tracked, holders, isRunning, now);
      if (nextExpiryAt !== void 0 && (earliest === void 0 || nextExpiryAt < earliest)) earliest = nextExpiryAt;
      const previous = this.publishedApps.get(sessionId) ?? EMPTY_SESSION_APPS;
      if (sameSessionApps(previous, apps)) continue;
      this.publishedApps.set(sessionId, apps);
      this.notifyAppViewers(sessionId);
    }
    if (earliest !== void 0 && !this.lifetime.signal.aborted) {
      this.appStatusTimer = setTimeout(() => {
        this.reconcileAllApps();
      }, Math.max(0, earliest - now));
    }
  }
  notifyAppViewers(sessionId) {
    const group = this.appViewers.get(sessionId);
    if (group === void 0) return;
    for (const viewer of group) {
      viewer.dirty = true;
      viewer.wake?.();
    }
  }
  systemInputConfiguration() {
    const entry = this.systemInputEntry;
    return {
      blocked: this.systemInputBlocked?.() ?? null,
      writable: this.systemInputBlocked !== void 0 && entry !== void 0 && this.ctx.get("configEditor")?.entries().includes(entry) === true
    };
  }
  async setSystemInputBlocked(blocked) {
    const editor = this.ctx.get("configEditor");
    const entry = this.systemInputEntry;
    if (this.systemInputBlocked === void 0 || !editor || !entry) throw new Error("System input has no editable provider entry");
    await editor.edit(entry, (current) => ({ ...current, blockSystemInput: blocked }));
  }
  previewAvailable() {
    return this.ctx.get("cuaPreviewPreference")?.available() ?? false;
  }
  animationsAvailable() {
    return this.ctx.get("cuaAnimationPreference")?.available() ?? false;
  }
  ptcConfiguration() {
    const runtime = this.ctx.get("ptcRuntime");
    return {
      persistent: runtime?.retainsState === true,
      writable: this.ctx.get("configEditor")?.entries().some((entry) => entry.options.id === "ptc-runtime") ?? false
    };
  }
  async enablePersistentPtc() {
    if (this.ptcConfiguration().persistent) return;
    const editor = this.ctx.get("configEditor");
    const entry = editor?.entries().find((entry2) => entry2.options.id === "ptc-runtime");
    if (editor === void 0 || entry === void 0) throw new Error("PTC runtime has no editable profile entry");
    await editor.edit(entry, (current) => ({ ...current, ...resolvePersistentExecution(this.ctx.get("ptcRuntime")?.programFormat) }));
  }
  applications() {
    return this.policy.status();
  }
  async systemStatus() {
    return systemPermissions.parse(await this.control("permissionStatus", {}));
  }
  async applicationIcons() {
    const state2 = await this.policy.status();
    const paths = [...new Set([...state2.allowedApps, ...state2.blockedApps].flatMap((app2) => app2.iconPath !== void 0 ? [app2.iconPath] : app2.executablePath === void 0 ? [] : [app2.executablePath]))];
    return paths.length === 0 ? {} : z11.record(z11.string(), ApplicationIcon).parse(await this.control("applicationIcons", { paths }));
  }
  async requestPermission(permission, locale) {
    return systemPermissions.parse(await this.control(
      "requestPermission",
      this.permissionParameters("requestPermission", permission, locale)
    ));
  }
  async openSettings(permission, locale) {
    z11.object({ opened: z11.literal(true) }).parse(await this.control(
      "openPermissionSettings",
      this.permissionParameters("openPermissionSettings", permission, locale)
    ));
  }
  revoke(id) {
    return this.policy.revoke(id);
  }
  async sessionAppIcon(sessionId, id) {
    const app2 = this.trackedApps.get(sessionId)?.find((entry) => entry.appId === id);
    const target2 = app2 === void 0 ? await this.policy.sessionIconTarget(sessionId, id) : app2.iconTarget;
    if (target2 === void 0) return null;
    const icons = z11.record(z11.string(), ApplicationIcon).parse(await this.control("applicationIcons", { paths: [target2] }));
    return icons[target2] ?? null;
  }
  async *sessionApps(sessionId, signal) {
    const lifetime2 = AbortSignal.any([signal, this.lifetime.signal]);
    if (lifetime2.aborted) return;
    const viewer = { dirty: true };
    const wake = () => {
      viewer.wake?.();
    };
    let group = this.appViewers.get(sessionId);
    if (group === void 0) {
      group = /* @__PURE__ */ new Set();
      this.appViewers.set(sessionId, group);
    }
    group.add(viewer);
    lifetime2.addEventListener("abort", wake, { once: true });
    try {
      while (!lifetime2.aborted) {
        if (viewer.dirty) {
          viewer.dirty = false;
          yield this.publishedApps.get(sessionId) ?? EMPTY_SESSION_APPS;
        } else {
          await new Promise((resolve9) => {
            viewer.wake = resolve9;
          });
          viewer.wake = void 0;
        }
      }
    } finally {
      lifetime2.removeEventListener("abort", wake);
      group.delete(viewer);
      if (group.size === 0) this.appViewers.delete(sessionId);
    }
  }
  async retryApproval(id) {
    await this.policy.retryApproval(id);
  }
};
_init2 = __decoratorStart(_a2);
__decorateElement(_init2, 1, "systemInputConfiguration", _systemInputConfiguration_dec, CuaAccess);
__decorateElement(_init2, 1, "setSystemInputBlocked", _setSystemInputBlocked_dec, CuaAccess);
__decorateElement(_init2, 1, "previewAvailable", _previewAvailable_dec, CuaAccess);
__decorateElement(_init2, 1, "animationsAvailable", _animationsAvailable_dec, CuaAccess);
__decorateElement(_init2, 1, "ptcConfiguration", _ptcConfiguration_dec, CuaAccess);
__decorateElement(_init2, 1, "enablePersistentPtc", _enablePersistentPtc_dec, CuaAccess);
__decorateElement(_init2, 1, "applications", _applications_dec, CuaAccess);
__decorateElement(_init2, 1, "systemStatus", _systemStatus_dec, CuaAccess);
__decorateElement(_init2, 1, "applicationIcons", _applicationIcons_dec, CuaAccess);
__decorateElement(_init2, 1, "requestPermission", _requestPermission_dec, CuaAccess);
__decorateElement(_init2, 1, "openSettings", _openSettings_dec, CuaAccess);
__decorateElement(_init2, 1, "revoke", _revoke_dec, CuaAccess);
__decorateElement(_init2, 1, "sessionAppIcon", _sessionAppIcon_dec, CuaAccess);
__decorateElement(_init2, 1, "sessionApps", _sessionApps_dec, CuaAccess);
__decorateElement(_init2, 1, "retryApproval", _retryApproval_dec, CuaAccess);
__decoratorMetadata(_init2, CuaAccess);
function installCuaAccess(ctx2, options) {
  const policy = new ApplicationAccess(ctx2, options);
  const lifetime2 = new AbortController();
  let client2;
  let tail = Promise.resolve();
  const control = (method, params) => {
    lifetime2.signal.throwIfAborted();
    const perform2 = async () => {
      lifetime2.signal.throwIfAborted();
      if (client2?.disposed) {
        const previous = client2;
        try {
          await previous.dispose();
        } finally {
          client2 = void 0;
        }
      }
      lifetime2.signal.throwIfAborted();
      if (!client2 || client2.disposed) client2 = new NativeClient(ctx2, options.native, options.createChannel);
      const current = client2;
      return current.request(method, params, lifetime2.signal).finally(() => {
        if (current.cleanupSettled) client2 = void 0;
      });
    };
    const operation2 = tail.then(perform2, perform2);
    tail = operation2;
    return operation2;
  };
  const dispose = ctx2.effect(() => async () => {
    lifetime2.abort();
    await Promise.allSettled([policy.dispose(), tail]);
    await client2?.dispose();
  }, "cua-access.dispose");
  new CuaAccess(ctx2, policy, control, options.permissionParameters, options.systemInputBlocked, options.systemInputEntry);
  return {
    select: policy.select.bind(policy),
    run: policy.run.bind(policy),
    readCached: policy.readCached.bind(policy),
    selectedApplication: policy.selectedApplication.bind(policy),
    forget: policy.forget.bind(policy),
    dispose
  };
}

// third_party/dsh-cua/packages/computer-use/cua/src/config.ts
import Schema from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime/src/image.ts
var PtcImage = class {
  /** Absolute attachment file path readable in the execution world. */
  path;
  /** Stored image selected when the program inspects this value. */
  attachment;
  /**
   * Describe one immutable image file in the execution world.
   * @param path - Absolute path to the stored image.
   * @param attachment - Reference to the immutable stored image.
   */
  constructor(path2, attachment) {
    this.path = path2;
    this.attachment = attachment;
    Object.freeze(this);
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime/src/inspectable-value.ts
var PtcInspectableValue = class {
  /** The JSON object or array delivered unchanged to the program. */
  value;
  /** Text shown by a direct inspection of the unchanged value; empty text emits nothing. */
  text;
  /**
   * Associate an object or array with its host-authored inspection text.
   * @param value - Lossless JSON data retained for programmatic access.
   * @param text - Text to display instead of generic object formatting.
   */
  constructor(value, text3) {
    this.value = value;
    this.text = text3;
    Object.freeze(this);
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime/src/index.ts
var RESERVED_BINDING_GLOBALS = /* @__PURE__ */ new Set(["console", "inspect", "Image"]);
var RESERVED_ERROR_MEMBERS = /* @__PURE__ */ new Set(["name", "message", "stack"]);
var RESERVED_BINDING_WORDS = /* @__PURE__ */ new Set([
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "null",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
  "let",
  "static",
  "implements",
  "interface",
  "package",
  "private",
  "protected",
  "public",
  "arguments",
  "eval"
]);
var PtcRuntimeError = class extends HarnessError {
  code;
  constructor(message, code, options) {
    super(message, code, options);
    this.name = "PtcRuntimeError";
    this.code = code;
  }
};
var PtcRuntime = class extends cordis_exports.Service {
  /** Source evaluation form, independent of whether the provider retains state for an owner. */
  get programFormat() {
    return "function-body";
  }
  /** Whether this provider retains program memory across runs for the same stateOwner. */
  get retainsState() {
    return false;
  }
  /**
   * Emit state loss with this provider's identity, including when called through a Cordis service proxy.
   * @param owner - Exact state owner of the closed environment.
   */
  reportStateLoss = (owner) => {
    this.ctx.emit("ptc-runtime/state-lost", { runtime: this, owner });
  };
  /**
   * Release an owner's retained environment and await its execution resources.
   * Stateless providers have no retained resources to release.
   * @param owner - The exact object supplied as the request's state owner.
   * @returns Completion after all owned execution resources have been released.
   * @throws When managed resource cleanup fails.
   */
  release(owner) {
    void owner;
    return Promise.resolve();
  }
  /**
   * Register source evaluated once when each execution environment is created.
   * Registration must precede the first run admission; only one initializer may
   * be registered. Current bindings are installed before initialization. Its
   * completion is discarded; logs, timeout, cancellation and output bounds share
   * the first run. Initialization failure discards the environment without
   * executing the user program or rolling back external effects.
   * @param program - Initialization source in the provider's language and format.
   * @returns An idempotent async disposer that stops admission, cancels and drains
   * admitted runs, and releases environments. Failed cleanup blocks execution
   * until the disposer succeeds on retry. The caller owns this disposer.
   * @throws When unsupported, registered twice, registered after admission, or invalid.
   */
  registerEnvironmentInitializer(program2) {
    void program2;
    throw new Error("PTC runtime: environment initialization is unsupported");
  }
  /** Provider-owned program usage guidance for consumers to present alongside the source language. */
  get executionInstructions() {
    return "";
  }
  /** Deployment file-policy mode, or undefined for a provider without confinement support. */
  get sandboxMode() {
    return void 0;
  }
  /** Configured numeric elapsed-time defaults and cap, or undefined when per-call overrides are unsupported. */
  get timeout() {
    return void 0;
  }
  constructor(ctx2) {
    super(ctx2, "ptcRuntime");
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/launch.ts
import { dirname as dirname2, isAbsolute, resolve } from "node:path";
import { fileURLToPath as fileURLToPath2, pathToFileURL } from "node:url";
function resolveLaunch(config2) {
  const launch = config2 ?? { kind: "pkg" in process ? "embedded" : "node-script", executable: process.execPath };
  if (launch.executable.length === 0) throw new Error("ptc-runtime-node: launch.executable must be non-empty");
  if (launch.kind === "node-script" && launch.bootstrapPath !== void 0 && !isAbsolute(launch.bootstrapPath)) {
    throw new Error("ptc-runtime-node: launch.bootstrapPath must be absolute");
  }
  return launch;
}
function bootstrapArgs(fs2, config2, maxMessageBytes) {
  switch (config2.kind) {
    case "embedded":
      return [String(maxMessageBytes)];
    case "node-script":
      return ["--experimental-vm-modules", ...scriptBootstrapArgs(fs2, config2.bootstrapPath, maxMessageBytes)];
    /* v8 ignore next -- Callers supply the resolved, closed LaunchConfig union. */
    default:
      return assertNever(config2);
  }
}
function scriptBootstrapArgs(fs2, bootstrapPath, maxMessageBytes) {
  if (bootstrapPath !== void 0) return [bootstrapPath, String(maxMessageBytes)];
  const mapped = (path2) => {
    const result = fs2.processPathFromHostPath(path2);
    if (result === void 0) throw new Error(`PTC runtime bootstrap is unavailable in the subprocess execution world: ${path2}`);
    return result;
  };
  if (!new URL(import.meta.url).pathname.endsWith(".ts")) {
    return [mapped(fileURLToPath2(new URL("./cua-process.mjs", import.meta.url))), String(maxMessageBytes)];
  }
  const entry = mapped(fileURLToPath2(new URL("./process.ts", import.meta.url)));
  const subprocess = dirname2(fileURLToPath2(import.meta.resolve("@deepseek-ai/dsh-subprocess/package.json")));
  const helper = mapped(resolve(subprocess, "src/control.ts"));
  const source = `const {openInheritedControlChannel}=await import(${JSON.stringify(pathToFileURL(helper).href)});const {runNodeMain}=await import(${JSON.stringify(pathToFileURL(entry).href)});await runNodeMain(openInheritedControlChannel(),${maxMessageBytes},process);`;
  return ["--input-type=module", "--eval", source];
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/config.ts
import z12 from "@deepseek-ai/schemastery";

// third_party/dsh-tools/packages/util/timeout/src/index.ts
var MAX_TIMER_DELAY_MS = 2147483647;
function clampTimeout(requested, def, max, name6 = "timeoutMs") {
  if (requested !== void 0 && (!Number.isFinite(requested) || requested <= 0)) {
    throw new Error(`${name6} must be a positive finite number`);
  }
  return Math.min(requested ?? def, max);
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/config.ts
var NodeConfig = z12.object({
  executionMode: z12.union([z12.const("per-call"), z12.const("persistent-in-memory"), z12.const("vm-script")]).default("persistent-in-memory"),
  scriptPersistence: z12.boolean().default(false),
  replScoped: z12.boolean(),
  disableNodeApi: z12.boolean().default(false),
  timeoutMs: z12.number().default(12e4),
  maxTimeoutMs: z12.number().default(6e5),
  maxOutputBytes: z12.number().default(67108864),
  maxOldGenerationSizeMb: z12.number().default(512),
  maxMessageBytes: z12.number().default(134217728),
  maxPendingCalls: z12.number().default(128),
  stopGraceMs: z12.number().default(3e3),
  graceMs: z12.number().default(3e3),
  launch: z12.union([
    z12.object({ kind: z12.const("node-script").required(), executable: z12.string().required(), bootstrapPath: z12.string() }),
    z12.object({ kind: z12.const("embedded").required(), executable: z12.string().required() })
  ])
});
function resolveReplScoped(config2) {
  return config2.replScoped ?? (config2.executionMode === "persistent-in-memory" && resolvePersistentExecution().replScoped);
}
function validateConfig(config2) {
  if (config2.scriptPersistence && config2.executionMode !== "vm-script") throw new Error("ptc-runtime-node: scriptPersistence requires executionMode: vm-script");
  if (config2.replScoped && config2.executionMode !== "persistent-in-memory") throw new Error("ptc-runtime-node: replScoped requires executionMode: persistent-in-memory");
  if (config2.disableNodeApi && config2.executionMode === "per-call") throw (
    /* plain-error: plugin load-time config validation matching sibling checks. */
    new Error("ptc-runtime-node: disableNodeApi is not supported with executionMode: per-call")
  );
  for (const [key, value] of Object.entries(config2)) {
    if (typeof value === "number" && (!Number.isFinite(value) || value <= 0)) throw new Error(`ptc-runtime-node: ${key} must be positive and finite`);
  }
  for (const key of ["timeoutMs", "maxTimeoutMs", "graceMs", "stopGraceMs"]) {
    if (config2[key] > MAX_TIMER_DELAY_MS) throw new Error(`ptc-runtime-node: ${key} exceeds the supported timer range`);
  }
  if (!Number.isSafeInteger(config2.maxOutputBytes) || config2.maxOutputBytes < 4) throw new Error("ptc-runtime-node: maxOutputBytes must be an integer of at least 4");
  if (!Number.isSafeInteger(config2.maxMessageBytes)) throw new Error("ptc-runtime-node: maxMessageBytes must be an integer");
  if (!Number.isSafeInteger(config2.maxPendingCalls)) throw new Error("ptc-runtime-node: maxPendingCalls must be an integer");
  if (!Number.isSafeInteger(config2.maxOldGenerationSizeMb)) throw new Error("ptc-runtime-node: maxOldGenerationSizeMb must be an integer");
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/execution.ts
import { stripTypeScriptTypes } from "node:module";
import { isAbsolute as isAbsolute2 } from "node:path";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/json-wire.ts
var intrinsicFunctionToString = Reflect.get(Function.prototype, "toString");
var intrinsicReflectApply = Reflect.get(Reflect, "apply");
var IntrinsicError = Error;
var IntrinsicSet = Set;
var intrinsicArrayIsArray = Array.isArray;
var intrinsicArrayPrototype = Array.prototype;
var intrinsicNumberIsFinite = Number.isFinite;
var intrinsicNumberIsSafeInteger = Number.isSafeInteger;
var intrinsicObjectCreate = Object.create;
var intrinsicObjectDefineProperty = Object.defineProperty;
var intrinsicObjectGetOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var intrinsicObjectGetPrototypeOf = Object.getPrototypeOf;
var intrinsicObjectHasOwn = Object.hasOwn;
var intrinsicObjectIs = Object.is;
var intrinsicObjectKeys = Object.keys;
var intrinsicObjectPrototype = Object.prototype;
var intrinsicObjectPropertyIsEnumerable = Reflect.get(intrinsicObjectPrototype, "propertyIsEnumerable");
var intrinsicReflectOwnKeys = Reflect.ownKeys;
var intrinsicSetAdd = Reflect.get(Set.prototype, "add");
var intrinsicSetDelete = Reflect.get(Set.prototype, "delete");
var intrinsicSetHas = Reflect.get(Set.prototype, "has");
function dataDescriptor(value) {
  const descriptor2 = intrinsicObjectCreate(null);
  descriptor2.value = value;
  return descriptor2;
}
function defineEnumerableDataProperty(target2, key, value) {
  const descriptor2 = dataDescriptor(value);
  descriptor2.enumerable = true;
  descriptor2.configurable = true;
  descriptor2.writable = true;
  intrinsicObjectDefineProperty(target2, key, descriptor2);
}
function append(target2, value) {
  defineEnumerableDataProperty(target2, target2.length, value);
}
function takeLast(target2) {
  if (target2.length === 0) return void 0;
  const index = target2.length - 1;
  const value = target2[index];
  intrinsicObjectDefineProperty(target2, "length", dataDescriptor(index));
  return value;
}
function setHas(target2, value) {
  return intrinsicReflectApply(intrinsicSetHas, target2, [value]);
}
function setAdd(target2, value) {
  intrinsicReflectApply(intrinsicSetAdd, target2, [value]);
}
function setDelete(target2, value) {
  intrinsicReflectApply(intrinsicSetDelete, target2, [value]);
}
function hasIntrinsicConstructor3(prototype, name6) {
  const descriptor2 = intrinsicObjectGetOwnPropertyDescriptor(prototype, "constructor");
  const constructor = descriptor2?.value;
  if (typeof constructor !== "function") return false;
  try {
    return constructor.name === name6 && constructor.prototype === prototype && intrinsicReflectApply(intrinsicFunctionToString, constructor, []) === `function ${name6}() { [native code] }`;
  } catch {
    return false;
  }
}
function isForeignIntrinsicObjectPrototype(value) {
  return intrinsicObjectGetPrototypeOf(value) === null && hasIntrinsicConstructor3(value, "Object");
}
function hasPlainArrayPrototype3(value) {
  const prototype = intrinsicObjectGetPrototypeOf(value);
  if (prototype === intrinsicArrayPrototype) return true;
  if (!intrinsicArrayIsArray(prototype) || !hasIntrinsicConstructor3(prototype, "Array")) return false;
  const objectPrototype = intrinsicObjectGetPrototypeOf(prototype);
  return typeof objectPrototype === "object" && objectPrototype !== null && isForeignIntrinsicObjectPrototype(objectPrototype);
}
function hasPlainObjectPrototype2(value) {
  const prototype = intrinsicObjectGetPrototypeOf(value);
  return prototype === null || prototype === intrinsicObjectPrototype || typeof prototype === "object" && isForeignIntrinsicObjectPrototype(prototype);
}
function enumerableStringKeys2(value) {
  const keys = intrinsicReflectOwnKeys(value);
  for (let index = 0; index < keys.length; index++) {
    const key = keys[index];
    if (typeof key !== "string" || !intrinsicReflectApply(intrinsicObjectPropertyIsEnumerable, value, [key])) return void 0;
  }
  return keys;
}
function snapshotPtcJsonValue(value, isImage) {
  const active2 = new IntrinsicSet();
  let root;
  const assign = (destination, item) => {
    if (destination.kind === "root") {
      root = item;
    } else if (destination.kind === "array") {
      defineEnumerableDataProperty(destination.target, destination.index, item);
    } else {
      defineEnumerableDataProperty(destination.target, destination.key, item);
    }
  };
  const tasks = [{ kind: "visit", value, destination: { kind: "root" } }];
  for (let task = takeLast(tasks); task !== void 0; task = takeLast(tasks)) {
    if (task.kind === "leave") {
      setDelete(active2, task.source);
      continue;
    }
    if (task.kind === "array-item") {
      if (!intrinsicObjectHasOwn(task.source, task.index)) return void 0;
      append(tasks, {
        kind: "visit",
        value: task.source[task.index],
        destination: { kind: "array", target: task.target, index: task.index }
      });
      continue;
    }
    if (task.kind === "object-property") {
      append(tasks, {
        kind: "visit",
        value: task.source[task.key],
        destination: { kind: "object", target: task.target, key: task.key }
      });
      continue;
    }
    const candidate = task.value;
    if (candidate === null) {
      assign(task.destination, null);
      continue;
    }
    if (typeof candidate === "boolean" || typeof candidate === "string") {
      assign(task.destination, candidate);
      continue;
    }
    if (typeof candidate === "number") {
      if (!intrinsicNumberIsFinite(candidate) || intrinsicObjectIs(candidate, -0)) return void 0;
      assign(task.destination, candidate);
      continue;
    }
    if (typeof candidate !== "object") return void 0;
    if (isImage?.(candidate)) {
      assign(task.destination, candidate);
      continue;
    }
    if (setHas(active2, candidate)) return void 0;
    if (intrinsicArrayIsArray(candidate)) {
      if (!hasPlainArrayPrototype3(candidate)) return void 0;
      const length = candidate.length;
      if (intrinsicReflectOwnKeys(candidate).length !== length + 1) return void 0;
      const target3 = [];
      assign(task.destination, target3);
      setAdd(active2, candidate);
      append(tasks, { kind: "leave", source: candidate });
      for (let index = length - 1; index >= 0; index--) {
        append(tasks, { kind: "array-item", source: candidate, index, target: target3 });
      }
      continue;
    }
    if (!hasPlainObjectPrototype2(candidate)) return void 0;
    const keys = enumerableStringKeys2(candidate);
    if (keys === void 0) return void 0;
    const target2 = {};
    assign(task.destination, target2);
    setAdd(active2, candidate);
    append(tasks, { kind: "leave", source: candidate });
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) return void 0;
      append(tasks, { kind: "object-property", source: candidate, key, target: target2 });
    }
  }
  return root;
}
function encodePtcJsonWire(value, image) {
  const wire = [];
  const pending = [value];
  for (let current = takeLast(pending); current !== void 0; current = takeLast(pending)) {
    const imageToken = current !== null && typeof current === "object" ? image?.(current) : void 0;
    if (imageToken !== void 0) {
      append(wire, imageToken);
      continue;
    }
    if (current === null || typeof current === "boolean" || typeof current === "number" || typeof current === "string") {
      append(wire, current);
      continue;
    }
    if (intrinsicArrayIsArray(current)) {
      append(wire, { kind: "array", length: current.length });
      for (let index = current.length - 1; index >= 0; index--) {
        const item = current[index];
        if (item === void 0) throw new IntrinsicError("cannot encode a sparse JSON array");
        append(pending, item);
      }
      continue;
    }
    const keys = intrinsicObjectKeys(current);
    append(wire, { kind: "object", keys });
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) throw new IntrinsicError("cannot encode a missing JSON object key");
      const item = current[key];
      if (item === void 0) throw new IntrinsicError("cannot encode an undefined JSON object property");
      append(pending, item);
    }
  }
  return wire;
}
function isDenseArray(value) {
  if (!hasPlainArrayPrototype3(value) || intrinsicReflectOwnKeys(value).length !== value.length + 1) return false;
  for (let index = 0; index < value.length; index++) {
    if (!intrinsicObjectHasOwn(value, index)) return false;
  }
  return true;
}
function keysContain(keys, expected) {
  for (let index = 0; index < keys.length; index++) {
    if (keys[index] === expected) return true;
  }
  return false;
}
function parseWireToken(value) {
  if (intrinsicArrayIsArray(value) || !hasPlainObjectPrototype2(value)) return void 0;
  const keys = enumerableStringKeys2(value);
  if (keys === void 0) return void 0;
  const token = value;
  if (token.kind === "array") {
    if (keys.length !== 2 || !keysContain(keys, "kind") || !keysContain(keys, "length")) return void 0;
    const length = token.length;
    return typeof length === "number" && intrinsicNumberIsSafeInteger(length) && length >= 0 ? { kind: "array", length } : void 0;
  }
  if (token.kind === "object") {
    if (keys.length !== 2 || !keysContain(keys, "kind") || !keysContain(keys, "keys")) return void 0;
    const objectKeys = token.keys;
    if (!intrinsicArrayIsArray(objectKeys) || !isDenseArray(objectKeys)) return void 0;
    const unique = new IntrinsicSet();
    const normalizedKeys = [];
    const objectKeyValues = objectKeys;
    for (let index = 0; index < objectKeyValues.length; index++) {
      const key = objectKeyValues[index];
      if (typeof key !== "string" || setHas(unique, key)) return void 0;
      setAdd(unique, key);
      append(normalizedKeys, key);
    }
    return { kind: "object", keys: normalizedKeys };
  }
  if (token.kind === "image") {
    if (keys.length !== 6 || !keysContain(keys, "kind") || !keysContain(keys, "id") || !keysContain(keys, "path") || !keysContain(keys, "attachmentId") || !keysContain(keys, "width") || !keysContain(keys, "height")) return void 0;
    if (typeof token.id !== "string" || token.id.length === 0 || typeof token.attachmentId !== "string" || token.attachmentId.length === 0 || typeof token.path !== "string" || token.path.length === 0 || typeof token.width !== "number" || !intrinsicNumberIsSafeInteger(token.width) || token.width <= 0 || typeof token.height !== "number" || !intrinsicNumberIsSafeInteger(token.height) || token.height <= 0) return void 0;
    return { kind: "image", id: token.id, attachmentId: token.attachmentId, path: token.path, width: token.width, height: token.height };
  }
  return void 0;
}
function decodePtcJsonWire(input2, image) {
  try {
    if (!intrinsicArrayIsArray(input2) || !isDenseArray(input2) || input2.length === 0) return void 0;
    const wire = input2;
    const frames = [];
    let root;
    let rootAssigned = false;
    const attach = (value) => {
      const parent = frames[frames.length - 1];
      if (!parent) {
        if (rootAssigned) return false;
        root = value;
        rootAssigned = true;
        return true;
      }
      if (parent.index >= (parent.kind === "array" ? parent.length : parent.keys.length)) return false;
      if (parent.kind === "array") {
        append(parent.target, value);
      } else {
        const key = parent.keys[parent.index];
        if (key === void 0) return false;
        defineEnumerableDataProperty(parent.target, key, value);
      }
      parent.index += 1;
      return true;
    };
    for (let tokenIndex = 0; tokenIndex < wire.length; tokenIndex++) {
      const token = wire[tokenIndex];
      let value;
      let frame;
      if (token === null || typeof token === "boolean" || typeof token === "string") {
        value = token;
      } else if (typeof token === "number") {
        if (!intrinsicNumberIsFinite(token) || intrinsicObjectIs(token, -0)) return void 0;
        value = token;
      } else {
        if (typeof token !== "object") return void 0;
        const marker = parseWireToken(token);
        if (!marker) return void 0;
        const remainingTokens = wire.length - tokenIndex - 1;
        if (marker.kind === "array") {
          if (marker.length > remainingTokens) return void 0;
          const target2 = [];
          value = target2;
          if (marker.length > 0) frame = { kind: "array", target: target2, length: marker.length, index: 0 };
        } else if (marker.kind === "object") {
          if (marker.keys.length > remainingTokens) return void 0;
          const target2 = {};
          value = target2;
          if (marker.keys.length > 0) frame = { kind: "object", target: target2, keys: marker.keys, index: 0 };
        } else {
          if (image === void 0) return void 0;
          value = image(marker);
        }
      }
      if (!attach(value)) return void 0;
      if (frame) append(frames, frame);
      while (frames.length > 0) {
        const current = frames[frames.length - 1];
        if (current === void 0) break;
        if (current.index < (current.kind === "array" ? current.length : current.keys.length)) break;
        takeLast(frames);
      }
    }
    return frames.length === 0 ? root : void 0;
  } catch {
    return void 0;
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/scoped-repl.ts
import { getLineInfo, parse } from "acorn";
var RESERVED_PREFIX = "__$binding_";
var BINDING_VALUES = `${RESERVED_PREFIX}vals`;
var BINDING_GETTERS = `${RESERVED_PREFIX}getters`;

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/bindings.ts
var IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
function validateBindings(request, programFormat) {
  const bindings3 = /* @__PURE__ */ new Map();
  for (const namespace of request.bindings) {
    if (!IDENTIFIER.test(namespace.global) || RESERVED_BINDING_WORDS.has(namespace.global) || programFormat === "scoped-repl" && namespace.global.includes(RESERVED_PREFIX)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: binding global ${JSON.stringify(namespace.global)} is not a usable identifier`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    if (RESERVED_BINDING_GLOBALS.has(namespace.global)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: reserved binding global ${JSON.stringify(namespace.global)}`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    if (bindings3.has(namespace.global)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: duplicate binding global ${JSON.stringify(namespace.global)}`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    bindings3.set(namespace.global, namespace);
  }
  const errorClassNames = /* @__PURE__ */ new Set();
  for (const namespace of request.bindings) {
    const descriptor2 = namespace.errorClass;
    if (!descriptor2) continue;
    if (!IDENTIFIER.test(descriptor2.name) || RESERVED_BINDING_WORDS.has(descriptor2.name) || programFormat === "scoped-repl" && descriptor2.name.includes(RESERVED_PREFIX)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: binding error class ${JSON.stringify(descriptor2.name)} is not a usable identifier`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    if (RESERVED_BINDING_GLOBALS.has(descriptor2.name)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: reserved binding global ${JSON.stringify(descriptor2.name)}`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    if (bindings3.has(descriptor2.name) || errorClassNames.has(descriptor2.name)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: duplicate injected global ${JSON.stringify(descriptor2.name)}`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    const member = descriptor2.memberNameProperty;
    if (member.length === 0 || RESERVED_ERROR_MEMBERS.has(member)) {
      throw new PtcRuntimeError(`dsh-ptc-runtime-node: binding error member property ${JSON.stringify(descriptor2.memberNameProperty)} is not usable`, "PTC_RUNTIME_INVALID_ARGUMENT");
    }
    errorClassNames.add(descriptor2.name);
  }
  return bindings3;
}
async function invokeBinding(binding, args, signal, image) {
  if (!binding) throw new Error("binding is unavailable in this evaluation; reacquire the current tool");
  const resolved = await binding(args, signal);
  const inspection = resolved instanceof PtcInspectableValue ? resolved.text : void 0;
  const value = snapshotPtcJsonValue(
    resolved instanceof PtcInspectableValue ? resolved.value : resolved,
    (value2) => image !== void 0 && value2 instanceof PtcImage
  );
  if (value === void 0) throw new Error("binding resolution must be lossless JSON");
  return {
    value: encodePtcJsonWire(value, (candidate) => candidate instanceof PtcImage ? image?.(candidate) : void 0),
    ...inspection === void 0 ? {} : { inspection }
  };
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/worker.ts
import { randomUUID as randomUUID4 } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";

// third_party/dsh-tools/packages/sandbox/sandbox/src/locales.ts
var en2 = {
  escalation: (mode, justification) => `Allow this operation with ${mode} permissions: ${justification}`,
  escalationIn: (mode, host2, directory, justification) => `Allow this operation on ${host2} in ${directory} with ${mode} permissions: ${justification}`
};
var zh2 = {
  escalation: (mode, justification) => `\u5141\u8BB8\u672C\u6B21\u64CD\u4F5C\u4F7F\u7528 ${mode} \u6743\u9650\uFF1A${justification}`,
  escalationIn: (mode, host2, directory, justification) => `\u5141\u8BB8\u672C\u6B21\u64CD\u4F5C\u5728 ${host2} \u7684 ${directory} \u4E2D\u4F7F\u7528 ${mode} \u6743\u9650\uFF1A${justification}`
};
var ja2 = {
  escalation: (mode, justification) => `${mode} \u6A29\u9650\u3067\u3053\u306E\u64CD\u4F5C\u3092\u8A31\u53EF\u3057\u307E\u3059\uFF1A${justification}`,
  escalationIn: (mode, host2, directory, justification) => `${mode} \u6A29\u9650\u3067 ${host2} \u306E ${directory} \u306B\u304A\u3051\u308B\u3053\u306E\u64CD\u4F5C\u3092\u8A31\u53EF\u3057\u307E\u3059\uFF1A${justification}`
};
var es2 = {
  escalation: (mode, justification) => `Permitir esta operaci\xF3n con permisos ${mode}: ${justification}`,
  escalationIn: (mode, host2, directory, justification) => `Permitir esta operaci\xF3n en ${host2} dentro de ${directory} con permisos ${mode}: ${justification}`
};
var fr2 = {
  escalation: (mode, justification) => `Autoriser cette op\xE9ration avec les permissions ${mode} : ${justification}`,
  escalationIn: (mode, host2, directory, justification) => `Autoriser cette op\xE9ration sur ${host2} dans ${directory} avec les permissions ${mode} : ${justification}`
};
var de2 = {
  escalation: (mode, justification) => `Diesen Vorgang mit ${mode}-Berechtigungen zulassen: ${justification}`,
  escalationIn: (mode, host2, directory, justification) => `Diesen Vorgang auf ${host2} in ${directory} mit ${mode}-Berechtigungen zulassen: ${justification}`
};
var ru2 = {
  escalation: (mode, justification) => `\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u044D\u0442\u0443 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u044E \u0441 \u043F\u0440\u0430\u0432\u0430\u043C\u0438 ${mode}: ${justification}`,
  escalationIn: (mode, host2, directory, justification) => `\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u044D\u0442\u0443 \u043E\u043F\u0435\u0440\u0430\u0446\u0438\u044E \u043D\u0430 ${host2} \u0432 ${directory} \u0441 \u043F\u0440\u0430\u0432\u0430\u043C\u0438 ${mode}: ${justification}`
};
var pt2 = {
  escalation: (mode, justification) => `Permitir esta opera\xE7\xE3o com permiss\xF5es ${mode}: ${justification}`,
  escalationIn: (mode, host2, directory, justification) => `Permitir esta opera\xE7\xE3o em ${host2} dentro de ${directory} com permiss\xF5es ${mode}: ${justification}`
};
function escalationDisplayReason(mode, justification, host2) {
  const text3 = (locale) => host2 === void 0 ? locale.escalation(mode, justification) : locale.escalationIn(mode, host2.name, host2.directory, justification);
  return { en: text3(en2), zh: text3(zh2), ja: text3(ja2), es: text3(es2), fr: text3(fr2), de: text3(de2), ru: text3(ru2), pt: text3(pt2) };
}

// third_party/dsh-tools/packages/sandbox/sandbox/src/escalation.ts
var SandboxEscalationError = class extends HarnessError {
  code;
  /**
   * @param message - the model-facing explanation and the safe next step.
   * @param code - the failure class consumers route on.
   */
  constructor(message, code) {
    super(message, code);
    this.name = "SandboxEscalationError";
    this.code = code;
  }
};
var WIDER_MODES = {
  "read-only": ["workspace-write", "danger-full-access"],
  "workspace-write": ["danger-full-access"]
};
var ESCALATION_TARGETS = ["workspace-write", "danger-full-access"];
function validateEscalationArgs(sandboxPermissions, justification) {
  if (sandboxPermissions !== void 0 && justification === void 0) {
    throw new SandboxEscalationError("invalid escalation: sandbox_permissions requires a justification", "SANDBOX_ESCALATION_INVALID_ARGUMENT");
  }
  if (justification !== void 0 && sandboxPermissions === void 0) {
    throw new SandboxEscalationError("invalid escalation: justification is only valid together with sandbox_permissions", "SANDBOX_ESCALATION_INVALID_ARGUMENT");
  }
  if (justification !== void 0 && justification.trim().length === 0) {
    throw new SandboxEscalationError("invalid justification: expected a non-empty sentence", "SANDBOX_ESCALATION_INVALID_ARGUMENT");
  }
}
async function approveEscalation(request, approval) {
  const { requestedMode: mode, effectiveMode, justification, subject, host: host2 } = request;
  if (mode === effectiveMode || (WIDER_MODES[mode] ?? []).includes(effectiveMode)) return effectiveMode;
  if (!(WIDER_MODES[effectiveMode] ?? []).includes(mode)) {
    throw new SandboxEscalationError(
      `unsupported sandbox escalation from "${effectiveMode}" to "${mode}"`,
      "SANDBOX_ESCALATION_INVALID_ARGUMENT"
    );
  }
  if (approval.approver === void 0) {
    throw new SandboxEscalationError(
      `sandbox escalation to "${mode}" requires approval, but no approval service is composed`,
      "SANDBOX_ESCALATION_UNAVAILABLE"
    );
  }
  if (approval.agent === void 0) {
    throw new SandboxEscalationError(
      `sandbox escalation to "${mode}" requires approval, but the call has no agent to route it through`,
      "SANDBOX_ESCALATION_UNAVAILABLE"
    );
  }
  const outcome = await approval.approver.request({
    agent: approval.agent,
    toolName: approval.toolName,
    callId: approval.callId,
    reason: host2 === void 0 ? `escalate sandbox to ${mode}: ${justification}` : `escalate sandbox to ${mode} on ${host2.name} in ${host2.directory}: ${justification}`,
    displayReason: escalationDisplayReason(mode, justification, host2),
    ...approval.signal ? { signal: approval.signal } : {}
  });
  switch (outcome) {
    // The schema enum already pinned `mode` to the closed target vocabulary;
    // the check above proved it is strictly wider.
    case "allowed-once":
      return mode;
    case "rejected":
      throw new SandboxEscalationError(
        `the user rejected escalating this ${subject} to "${mode}"; it stays denied, so stop and explain instead of working around it`,
        "SANDBOX_ESCALATION_REJECTED"
      );
    case "cancelled":
      approval.signal?.throwIfAborted();
      throw new SandboxEscalationError(`approval for escalating to "${mode}" was cancelled`, "SANDBOX_ESCALATION_CANCELLED");
    case "unavailable":
      throw new SandboxEscalationError(
        `sandbox escalation to "${mode}" requires approval, but no approval channel is available`,
        "SANDBOX_ESCALATION_UNAVAILABLE"
      );
    default:
      return assertNever(outcome, "EscalationOutcome");
  }
}

// third_party/dsh-tools/packages/sandbox/sandbox/src/roots.ts
import { realpathSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { relative } from "node:path";
var SandboxInvalidRootError = class extends HarnessError {
  /**
   * @param path - the rejected path, as the caller spelled it.
   * @param detail - why the path cannot be enforced.
   * @param subject - the role of the path in the policy, as the message names it.
   */
  constructor(path2, detail, subject = "additional writable directory") {
    super(`Invalid ${subject} ${JSON.stringify(path2)}: ${detail}`, "SANDBOX_INVALID_ROOT");
    this.name = "SandboxInvalidRootError";
  }
};
function additionalRoot(path2) {
  let physical;
  let directory;
  try {
    physical = realpathSync.native(path2);
    directory = statSync(physical).isDirectory();
  } catch (error) {
    throw new SandboxInvalidRootError(path2, `cannot read the directory: ${String(error)}`);
  }
  if (!directory) throw new SandboxInvalidRootError(path2, "expected an existing directory");
  if (relative(path2, physical) !== "") {
    throw new SandboxInvalidRootError(path2, `use the physical directory path ${JSON.stringify(physical)}; symlinked grants are not supported`);
  }
  return physical;
}
function canonicalPath(path2) {
  try {
    return realpathSync.native(path2);
  } catch {
    return path2;
  }
}
function workspaceWritableRoots(policy) {
  if (policy.mode !== "workspace-write") return [];
  const additional = (policy.additionalWritableRoots ?? []).map(additionalRoot);
  return [.../* @__PURE__ */ new Set([canonicalPath(policy.workspaceRoot), ...additional])];
}
function writableRoots(policy) {
  if (policy.mode !== "workspace-write") return [];
  return [.../* @__PURE__ */ new Set([...workspaceWritableRoots(policy), canonicalPath("/tmp"), canonicalPath(tmpdir())])];
}

// third_party/dsh-tools/packages/sandbox/sandbox/src/diagnostics.ts
import { accessSync, constants, statSync as statSync2 } from "node:fs";
var EXECUTABLE_SPAWN_CODES = /* @__PURE__ */ new Set(["EACCES", "ENOENT"]);
function isUsableWorkdir(path2) {
  try {
    if (!statSync2(path2).isDirectory()) return false;
    accessSync(path2, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}
function isRunnerSpawnFailure(error, runnerProgram, workdir) {
  if (runnerProgram === void 0 || !isUsableWorkdir(workdir)) return false;
  if (typeof error !== "object" || error === null) return false;
  const { code, path: path2, syscall } = error;
  if (typeof code !== "string" || !EXECUTABLE_SPAWN_CODES.has(code)) return false;
  if (typeof syscall !== "string") return false;
  const exactSyscall = `spawn ${runnerProgram}`;
  if (path2 === void 0) return syscall === exactSyscall;
  if (typeof path2 !== "string" || path2.length === 0 || path2 !== runnerProgram) return false;
  return syscall === "spawn" || syscall === exactSyscall;
}
function classifyRunnerFailure(exitCode, stderr, rules) {
  if (exitCode === null || exitCode === 0) return void 0;
  const lines = stderr.split(/\r?\n/);
  for (const rule of rules) {
    if (rule.allowedExitCodes !== void 0 && !rule.allowedExitCodes.includes(exitCode)) continue;
    const informationalLines = new Set((rule.informationalLines ?? []).map((line) => line.toLowerCase()));
    const fatalSignatures = rule.fatalSignatures.filter((signature) => signature.trim().length > 0).map((signature) => signature.toLowerCase());
    for (const line of lines) {
      const lowered = line.toLowerCase();
      if (informationalLines.has(lowered)) continue;
      if (fatalSignatures.some((signature) => lowered.includes(signature))) return { detail: line };
    }
  }
  return void 0;
}

// third_party/dsh-tools/packages/sandbox/sandbox/src/index.ts
var SANDBOX_UNAVAILABLE = "SANDBOX_UNAVAILABLE";
var SandboxUnavailableError = class extends HarnessError {
  constructor(mode, detail) {
    super(
      `sandbox mode "${mode}" is requested but no sandbox backend is usable on this host; refusing to run the command unconfined. Install bubblewrap or run a Landlock-enforcing kernel (Linux), ensure sandbox-exec is usable (macOS), or ensure the ACL restricted-token runner can start (Windows) \u2014 otherwise switch the consumer to danger-full-access.` + (detail === void 0 ? "" : ` Runner failure: ${detail}`),
      SANDBOX_UNAVAILABLE
    );
    this.name = "SandboxUnavailableError";
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/rpc.ts
import { Buffer as Buffer5 } from "node:buffer";
import { createBirpc } from "birpc";
var stringify = JSON.stringify;
var parse2 = JSON.parse;
var messageOf = (error) => error instanceof Error ? error.message : String(error);
function createProcessRpc(stream, maxMessageBytes, functions, eventNames, failure3) {
  const fail = (error, kind) => {
    if (rpc.$closed) return;
    rpc.$close();
    failure3(error, kind);
  };
  let receive;
  const rpc = createBirpc(functions, {
    timeout: -1,
    eventNames,
    on: (listener) => {
      receive = listener;
    },
    off: () => {
      receive = void 0;
      stream.destroy();
    },
    // JSON drops Error fields; the peer receives only the diagnostic.
    serialize: (message) => `${stringify(message.e === void 0 ? message : { ...message, e: { message: messageOf(message.e) } })}
`,
    post: (line) => {
      if (rpc.$closed) return;
      if (stream.writableLength + Buffer5.byteLength(line) > maxMessageBytes) fail(new Error(`control output exceeds ${maxMessageBytes} queued bytes`), "protocol");
      else stream.write(line);
    },
    deserialize: (line) => {
      const message = parse2(line);
      if (message.e) message.e = new Error(String(message.e.message));
      return message;
    },
    // Only own methods are callable, and none runs once the endpoint closes,
    // including calls that arrived in the same chunk as the closing message.
    resolver: (name6, fn) => Object.hasOwn(functions, name6) ? (...args) => rpc.$closed ? void 0 : fn.apply(functions, args) : void 0
  });
  let parts = [];
  let size = 0;
  const buffer = (part) => {
    if (size === 0 && part.length > 0 && part[0] !== 123) throw new Error("control message is not a JSON object; the Node bootstrap may be from another release");
    size += part.length;
    if (size > maxMessageBytes) throw new Error(`RPC message exceeds ${maxMessageBytes} bytes`);
    parts.push(part);
  };
  stream.on("data", (chunk) => {
    try {
      let start2 = 0;
      for (let end = chunk.indexOf(10); end !== -1; end = chunk.indexOf(10, start2)) {
        buffer(chunk.subarray(start2, end));
        const line = Buffer5.concat(parts, size).toString("utf8");
        parts = [];
        size = 0;
        start2 = end + 1;
        void Promise.resolve(receive?.(line)).catch((error) => {
          fail(error, "protocol");
        });
      }
      buffer(chunk.subarray(start2));
    } catch (error) {
      fail(error, "protocol");
    }
  });
  stream.on("end", () => {
    if (size === 0) fail(new Error("control channel ended before the program settled"), "closed");
    else fail(new Error("incomplete RPC message"), "protocol");
  });
  stream.on("error", (error) => {
    fail(error, "io");
  });
  stream.on("close", () => {
    fail(new Error("control channel closed"), "closed");
  });
  return rpc;
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/environment.ts
var STARTUP_ENVIRONMENT_NAMES = /* @__PURE__ */ new Set(["PATH", "PATHEXT", "SYSTEMROOT", "WINDIR", "TEMP", "TMP"]);
var RUNTIME_WARNINGS = /* @__PURE__ */ new Set([
  "vm.USE_MAIN_CONTEXT_DEFAULT_LOADER is an experimental feature and might change at any time",
  "stripTypeScriptTypes is an experimental feature and might change at any time"
]);
function withoutRuntimeWarning(emitWarning) {
  return function(warning, ...rest) {
    const message = typeof warning === "string" ? warning : warning instanceof Error ? warning.message : void 0;
    if (message !== void 0 && RUNTIME_WARNINGS.has(message)) return;
    Reflect.apply(emitWarning, this, [warning, ...rest]);
  };
}
function quietRuntimeCall(call) {
  const emitWarning = process.emitWarning;
  process.emitWarning = withoutRuntimeWarning(emitWarning);
  try {
    return call();
  } finally {
    process.emitWarning = emitWarning;
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/output-json.ts
var intrinsicReflectApply2 = Reflect.apply;
var intrinsicArrayIsArray2 = Array.isArray;
var IntrinsicBuffer = Buffer;
var intrinsicBufferByteLength = Reflect.get(Buffer, "byteLength");
var intrinsicObjectCreate2 = Object.create;
var intrinsicObjectDefineProperty2 = Object.defineProperty;
var intrinsicObjectKeys2 = Object.keys;
var intrinsicString = String;
var intrinsicStringCharCodeAt = Reflect.get(String.prototype, "charCodeAt");
var intrinsicStringCodePointAt = Reflect.get(String.prototype, "codePointAt");
var intrinsicStringSlice = Reflect.get(String.prototype, "slice");
function dataDescriptor2(value) {
  const descriptor2 = intrinsicObjectCreate2(null);
  descriptor2.value = value;
  return descriptor2;
}
function defineEnumerableDataProperty2(target2, key, value) {
  const descriptor2 = dataDescriptor2(value);
  descriptor2.enumerable = true;
  descriptor2.configurable = true;
  descriptor2.writable = true;
  intrinsicObjectDefineProperty2(target2, key, descriptor2);
}
function byteLength(text3) {
  return intrinsicReflectApply2(intrinsicBufferByteLength, IntrinsicBuffer, [text3, "utf8"]);
}
function append2(target2, value) {
  defineEnumerableDataProperty2(target2, target2.length, value);
}
function takeLast2(target2) {
  if (target2.length === 0) return void 0;
  const index = target2.length - 1;
  const value = target2[index];
  intrinsicObjectDefineProperty2(target2, "length", dataDescriptor2(index));
  return value;
}
function characterAt(text3, index) {
  const codePoint = intrinsicReflectApply2(intrinsicStringCodePointAt, text3, [index]);
  const width = codePoint > 65535 ? 2 : 1;
  return intrinsicReflectApply2(intrinsicStringSlice, text3, [index, index + width]);
}
function serializedCharacterBytes(character) {
  if (character.length === 2) return 4;
  if (character === '"' || character === "\\") return 2;
  const code = intrinsicReflectApply2(intrinsicStringCharCodeAt, character, [0]);
  if (code >= 55296 && code <= 57343) return 6;
  if (code < 32) return code === 8 || code === 9 || code === 10 || code === 12 || code === 13 ? 2 : 6;
  return byteLength(character);
}
function jsonStringBytesUpTo(text3, maxBytes) {
  if (maxBytes < 2) return void 0;
  let bytes = 2;
  for (let index = 0; index < text3.length; ) {
    const character = characterAt(text3, index);
    bytes += serializedCharacterBytes(character);
    if (bytes > maxBytes) return void 0;
    index += character.length;
  }
  return bytes;
}
function jsonValueBytesUpTo(value, maxBytes) {
  let bytes = 0;
  const add = (cost) => {
    bytes += cost;
    return bytes <= maxBytes;
  };
  const tasks = [{ kind: "value", value }];
  for (let task = takeLast2(tasks); task !== void 0; task = takeLast2(tasks)) {
    if (task.kind === "value") {
      const current = task.value;
      if (current === null) {
        if (!add(4)) return void 0;
      } else if (typeof current === "string") {
        const stringBytes = jsonStringBytesUpTo(current, maxBytes - bytes);
        if (stringBytes === void 0) return void 0;
        bytes += stringBytes;
      } else if (typeof current === "number") {
        if (!add(byteLength(intrinsicString(current)))) return void 0;
      } else if (typeof current === "boolean") {
        if (!add(current ? 4 : 5)) return void 0;
      } else if (intrinsicArrayIsArray2(current)) {
        if (!add(2)) return void 0;
        if (current.length > 0) append2(tasks, { kind: "array", value: current, index: 0 });
      } else {
        if (!add(2)) return void 0;
        const keys = intrinsicObjectKeys2(current);
        if (keys.length > 0) append2(tasks, { kind: "object", value: current, keys, index: 0 });
      }
      continue;
    }
    if (task.index > 0 && !add(1)) return void 0;
    if (task.kind === "array") {
      const item2 = task.value[task.index];
      if (item2 === void 0) return void 0;
      if (task.index + 1 < task.value.length) append2(tasks, { ...task, index: task.index + 1 });
      append2(tasks, { kind: "value", value: item2 });
      continue;
    }
    const key = task.keys[task.index];
    if (key === void 0) return void 0;
    const keyBytes = jsonStringBytesUpTo(key, maxBytes - bytes);
    if (keyBytes === void 0) return void 0;
    if (!add(keyBytes + 1)) return void 0;
    const item = task.value[key];
    if (item === void 0) return void 0;
    if (task.index + 1 < task.keys.length) append2(tasks, { ...task, index: task.index + 1 });
    append2(tasks, { kind: "value", value: item });
  }
  return bytes;
}
function truncateJsonStringBytes(text3, maxBytes) {
  if (maxBytes < 2) return "";
  let bytes = 2;
  let end = 0;
  for (let index = 0; index < text3.length; ) {
    const character = characterAt(text3, index);
    const cost = serializedCharacterBytes(character);
    if (bytes + cost > maxBytes) break;
    bytes += cost;
    end += character.length;
    index += character.length;
  }
  return end === text3.length ? text3 : intrinsicReflectApply2(intrinsicStringSlice, text3, [0, end]);
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/output-ledger.ts
function entryBytes(entry, available) {
  return entry.type === "text" ? jsonStringBytesUpTo(entry.text, available) : jsonValueBytesUpTo({ ...entry, attachment: { ...entry.attachment } }, available);
}
var OutputLedger = class _OutputLedger {
  constructor(maxBytes) {
    this.maxBytes = maxBytes;
  }
  maxBytes;
  bytes = 2;
  // JSON serialization of the empty output array: []
  entries = 0;
  truncated = false;
  /** Admit one ordered text or image entry against the combined output budget. */
  admit(entry, sink) {
    if (this.truncated) return false;
    const separatorBytes = this.entries > 0 ? 1 : 0;
    const remaining = this.maxBytes - this.bytes - separatorBytes;
    const bytes = entryBytes(entry, remaining);
    if (bytes === void 0) {
      this.truncated = true;
      if (entry.type === "text") {
        const prefix = truncateJsonStringBytes(entry.text, remaining);
        if (prefix.length > 0) sink.push({ type: "text", text: prefix });
      }
      return false;
    }
    this.bytes += bytes + separatorBytes;
    this.entries += 1;
    sink.push(entry);
    return true;
  }
  /** Finalize a successful absent-or-JSON completion against the combined cap. */
  success(output, value) {
    const valueBytes = value === void 0 ? 0 : jsonValueBytesUpTo(value, this.maxBytes - 2);
    if (valueBytes === void 0) return this.failure(output, { kind: "output-limit", message: `completion value exceeded ${this.maxBytes} bytes` });
    return { ...this.retain(output, valueBytes), ...value !== void 0 ? { value } : {} };
  }
  /** Prioritize the terminal diagnostic without changing its failure kind. */
  failure(output, error) {
    const message = truncateJsonStringBytes(error.message, this.maxBytes - 2);
    if (message !== error.message) this.truncated = true;
    return { ...this.retain(output, Buffer.byteLength(JSON.stringify(message))), error: { ...error, message } };
  }
  /** Keep an ordered prefix after reserving bytes for the completion or diagnostic. */
  retain(output, terminalBytes) {
    const retained = [];
    const ledger = new _OutputLedger(this.maxBytes - terminalBytes);
    for (const entry of output) {
      if (!ledger.admit(entry, retained)) break;
    }
    this.truncated ||= ledger.truncated;
    return { output: retained, ...this.truncated ? { outputTruncated: true } : {} };
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/output-stream.ts
function drainOutput(stream, graceMs) {
  if (stream === void 0 || stream.readableEnded) return Promise.resolve(true);
  if (stream.destroyed) return Promise.resolve(false);
  return new Promise((resolve9) => {
    const finish = (complete) => {
      clearTimeout(timer);
      stream.off("end", onEnd);
      stream.off("close", onClose);
      stream.off("error", onError);
      resolve9(complete);
    };
    const onEnd = () => {
      finish(true);
    };
    const onClose = () => {
      finish(false);
    };
    const onError = () => {
      finish(false);
    };
    const timer = setTimeout(() => {
      finish(false);
    }, graceMs);
    stream.once("end", onEnd);
    stream.once("close", onClose);
    stream.once("error", onError);
  });
}
async function terminateProcess(handle, graceMs) {
  try {
    handle.terminate();
    handle.stdout?.resume();
    handle.stderr?.resume();
    await Promise.all([handle.done.catch(() => {
    }), handle.waitForExit()]);
    const drained = await Promise.all([drainOutput(handle.stdout, graceMs), drainOutput(handle.stderr, graceMs)]);
    return !drained.includes(false);
  } finally {
    handle.stdout?.destroy();
    handle.stderr?.destroy();
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/protocol.ts
var PROGRAM_PROTOCOL_VERSION = 6;
var record = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function readProgramResult(result) {
  if (!record(result) || result.outputTruncated !== void 0 && typeof result.outputTruncated !== "boolean") throw new Error("invalid program result");
  const truncation = result.outputTruncated ? { outputTruncated: true } : {};
  if (result.error !== void 0) {
    const error = result.error;
    if (!record(error) || typeof error.message !== "string" || error.kind !== "exception" && error.kind !== "invalid-output" && error.kind !== "output-limit") {
      throw new Error("invalid terminal error");
    }
    return { ...truncation, error: { kind: error.kind, message: error.message } };
  }
  if (result.value === void 0) return truncation;
  const value = decodePtcJsonWire(result.value);
  return value === void 0 ? { ...truncation, error: { kind: "invalid-output", message: "program completion must be lossless JSON" } } : { ...truncation, value };
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/worker.ts
var messageOf2 = (error) => error instanceof Error ? error.message : String(error);
var ProgramWorker = class {
  /**
   * Own one process under a fixed file policy.
   * @param ctx - Provider execution services.
   * @param config - Validated resource limits and launch selection.
   * @param policy - Authority retained for the lifetime of this process.
   * @param processes - Session policy invalidation and cleanup coordination.
   * @param mode - Evaluator syntax and TypeScript erasure.
   * @param stateLost - Report invalidation to the retained owner. Temporary processes have no owner.
   * @param pendingInitialization - Type-erased setup source, or undefined when no initialization is required.
   */
  constructor(ctx2, config2, policy, processes, mode, stateLost, pendingInitialization) {
    this.ctx = ctx2;
    this.config = config2;
    this.policy = policy;
    this.mode = mode;
    this.stateLost = stateLost;
    this.pendingInitialization = pendingInitialization;
    this.unregister = processes.register(policy, () => this.dispose());
  }
  ctx;
  config;
  policy;
  mode;
  stateLost;
  pendingInitialization;
  unregister;
  confined;
  handle;
  channel;
  active;
  /** Admission remains reserved until the result includes completed process cleanup. */
  running = false;
  cleanupPending = false;
  ready = false;
  stderr = "";
  controlFailure;
  termination;
  starting;
  exitOutcome;
  images = /* @__PURE__ */ new Map();
  controller = new AbortController();
  closed = false;
  /** Whether termination succeeded and this process no longer needs cleanup retries. */
  get cleanupComplete() {
    return this.closed && !this.cleanupPending;
  }
  get retainsState() {
    return this.stateLost !== void 0;
  }
  /** Reject reuse until the previous evaluation and required cleanup settle. */
  assertIdle() {
    if (this.running) throw new PtcRuntimeError("persistent PTC does not accept concurrent runs for one state owner", "PTC_RUNTIME_CONFLICT");
    if (this.cleanupPending) throw new PtcRuntimeError("persistent PTC environment cleanup is incomplete; release the owner before running another program", "PTC_RUNTIME_UNAVAILABLE");
  }
  /**
   * Evaluate a program, retaining this process only for an enabled state owner.
   * @param spec - Resolved program inputs and cancellation.
   * @param bindings - Current host binding implementations.
   * @returns Output after any required process cleanup.
   */
  async run(spec, bindings3) {
    this.running = true;
    const sandbox = { mode: this.policy.mode, denied: false };
    try {
      const result = await this.evaluate(spec, bindings3);
      if (this.confined !== void 0) {
        sandbox.enforcement = this.confined.enforcement;
        sandbox.denied ||= result.error?.kind !== "sandbox-unavailable" && this.confined.denialSignatures.some((signature) => result.error?.message.toLowerCase().includes(signature.toLowerCase()));
      }
      return { ...result, sandbox };
    } finally {
      this.running = false;
    }
  }
  message(message) {
    return this.retainsState ? `${message}; retained variables were cleared` : message;
  }
  async evaluate(spec, bindings3) {
    const ledger = new OutputLedger(this.config.maxOutputBytes);
    if (this.exitOutcome !== void 0) {
      const failure3 = spec.signal?.aborted ? { kind: "abort", message: this.message("execution canceled") } : { kind: "worker-exit", message: this.message(this.exitMessage(this.exitOutcome)) };
      try {
        await this.terminate();
      } catch (error) {
        return ledger.failure([], { kind: "worker-exit", message: `managed process cleanup failed: ${messageOf2(error)}` });
      }
      return ledger.failure([], failure3);
    }
    this.stderr = "";
    const output = [];
    const result = Promise.withResolvers();
    const timer = spec.timeoutMs === null ? void 0 : setTimeout(() => {
      const phase = evaluation.completion !== void 0 ? "during execution" : "before code started";
      const message = `execution timed out ${phase} (${spec.timeoutMs}ms)`;
      evaluation.finish({ kind: "timeout", message }, void 0, evaluation.completion === void 0);
    }, spec.timeoutMs);
    const onAbort = () => {
      evaluation.finish({ kind: "abort", message: this.retainsState ? "execution canceled" : messageOf2(spec.signal?.reason) }, void 0, evaluation.completion === void 0);
    };
    const evaluation = {
      settled: false,
      controller: new AbortController(),
      completion: void 0,
      data: {
        code: "",
        programFormat: this.mode.format,
        retainsState: this.retainsState,
        ...this.pendingInitialization === void 0 ? {} : { initialization: this.pendingInitialization },
        maxOutputBytes: this.config.maxOutputBytes,
        discardCompletion: spec.discardCompletion === true,
        ...this.config.disableNodeApi ? { disableNodeApi: true } : {},
        namespaces: [...bindings3.values()].map((binding) => ({
          global: binding.global,
          names: Object.keys(binding.functions),
          ...binding.errorClass ? { errorClass: binding.errorClass } : {}
        }))
      },
      spec,
      bindings: bindings3,
      pending: 0,
      pendingBytes: 0,
      invoke: AsyncLocalStorage.bind((binding, args, signal) => invokeBinding(binding, args, signal, (image) => this.registerImage(image))),
      truncateOutput: () => {
        ledger.truncated = true;
        const channel = this.channel;
        if (evaluation.settled || this.closed || !channel || channel.$closed) return;
        void channel.discardOutput().catch((error) => {
          if (this.active !== evaluation || evaluation.settled || this.closed || channel.$closed) return;
          this.fail("protocol", `failed to send output-discard notification: ${messageOf2(error)}`);
        });
      },
      admit: (entry) => {
        if (ledger.truncated) return;
        if (!ledger.admit(entry, output)) evaluation.truncateOutput();
      },
      finish: (error, value, discard = false) => {
        if (evaluation.settled) return;
        evaluation.settled = true;
        clearTimeout(timer);
        spec.signal?.removeEventListener("abort", onAbort);
        evaluation.controller.abort(error?.message ?? "evaluation settled");
        const initializationIncomplete = this.pendingInitialization !== void 0;
        if (initializationIncomplete && error?.kind === "exception") error = { ...error, message: this.message(error.message) };
        const cleanup = async () => {
          const interrupted = error?.kind === "timeout" || error?.kind === "abort";
          let preserved = this.retainsState && !initializationIncomplete && !discard;
          if (preserved && interrupted) preserved = await this.interruptEvaluation(evaluation);
          let drained = true;
          if (!preserved) drained = await this.terminate();
          if (interrupted && this.retainsState && error) {
            error = { ...error, message: `${error.message}; retained variables were ${preserved ? "preserved" : "cleared"}` };
          }
          const completed = error ? ledger.failure(output, error) : ledger.success(output, value);
          return drained ? completed : ledger.failure(output, { kind: "worker-exit", message: "managed process exited but its output did not drain cleanly" });
        };
        void cleanup().then((completed) => {
          this.active = void 0;
          result.resolve(completed);
        }, (failure3) => {
          this.active = void 0;
          result.resolve(ledger.failure(output, { kind: "worker-exit", message: `managed process cleanup failed: ${messageOf2(failure3)}` }));
        });
      }
    };
    this.active = evaluation;
    spec.signal?.addEventListener("abort", onAbort, { once: true });
    if (spec.signal?.aborted) onAbort();
    else {
      try {
        evaluation.data.code = this.mode.stripTypes(spec.program);
      } catch (error) {
        evaluation.finish({ kind: "exception", message: messageOf2(error) }, void 0, !this.ready);
        return await result.promise;
      }
      if (this.ready) this.dispatch(evaluation);
      else {
        this.starting = this.start(spec.cwd);
        void this.starting.catch((error) => {
          this.fail(error instanceof SandboxUnavailableError || this.confined !== void 0 && isRunnerSpawnFailure(error, this.confined.argv[0], spec.cwd) ? "sandbox-unavailable" : "worker-exit", messageOf2(error));
        });
      }
    }
    return await result.promise;
  }
  /** True confirms evaluation settlement with the process still available for reuse. */
  async interruptEvaluation(evaluation) {
    const completion = evaluation.completion;
    if (!this.channel || this.channel.$closed || this.closed || !completion) return false;
    const deadline = Promise.withResolvers();
    const timer = setTimeout(() => {
      deadline.reject(new Error(`execution did not settle within ${this.config.stopGraceMs}ms`));
    }, this.config.stopGraceMs);
    const abort = () => {
      deadline.reject(new Error("environment disposed during interruption"));
    };
    this.controller.signal.addEventListener("abort", abort, { once: true });
    try {
      await Promise.race([this.channel.revoke().then(() => completion), deadline.promise]);
      this.controller.signal.throwIfAborted();
      return true;
    } catch (_error) {
      return false;
    } finally {
      clearTimeout(timer);
      this.controller.signal.removeEventListener("abort", abort);
    }
  }
  /** Cancel active work and await managed process termination and output drainage. */
  async dispose() {
    this.active?.finish({ kind: "abort", message: "PTC environment disposed" }, void 0, true);
    await this.terminate();
  }
  /** Terminate the process; resolve to whether its output pipes drained cleanly. */
  terminate() {
    if (this.termination) return this.termination;
    const notify = !this.closed && this.ready && this.pendingInitialization === void 0 ? this.stateLost : void 0;
    this.closed = true;
    this.images.clear();
    this.cleanupPending = true;
    this.controller.abort();
    this.channel?.$close();
    this.termination = (async () => {
      await this.starting?.catch((_error) => {
      });
      const handle = this.handle;
      return handle === void 0 || await terminateProcess(handle, this.config.graceMs);
    })().then((drained) => {
      this.unregister?.();
      this.cleanupPending = false;
      if (!drained) this.ctx.logger.warn("Node process exited but its output did not drain cleanly");
      return drained;
    }, (error) => {
      this.termination = void 0;
      throw error;
    });
    notify?.();
    return this.termination;
  }
  fail(kind, message) {
    if (this.active) this.active.finish({ kind, message: this.message(message) }, void 0, true);
    else {
      if (!this.closed) this.ctx.logger.warn(message);
      void this.dispose().catch((error) => {
        this.ctx.logger.warn(messageOf2(error));
      });
    }
  }
  dispatch(evaluation) {
    const completion = this.channel?.run(evaluation.spec.cwd, evaluation.data).then(readProgramResult);
    evaluation.completion = completion;
    void completion?.then(({ error, value, outputTruncated }) => {
      if (evaluation.settled) return;
      if (this.pendingInitialization !== void 0 && error === void 0) {
        this.fail("protocol", "environment initialization completed without Host acceptance");
        return;
      }
      if (outputTruncated) evaluation.truncateOutput();
      setImmediate(() => {
        evaluation.finish(error, value);
      });
    }).catch((error) => {
      if (this.active === evaluation && !evaluation.settled && !this.channel?.$closed) this.fail("protocol", messageOf2(error));
    });
  }
  withControlFailure(message) {
    return this.controlFailure === void 0 ? message : `${message}; control channel failed: ${this.controlFailure}`;
  }
  exitMessage(outcome) {
    return this.withControlFailure(`Node process exited (${String(outcome.exitCode)}, signal ${String(outcome.signal)})${this.stderr ? `: ${this.stderr}` : ""}`);
  }
  registerImage(image) {
    const id = randomUUID4();
    this.images.set(id, image.attachment);
    return { kind: "image", id, attachmentId: image.attachment.attachmentId, path: image.path, width: image.attachment.width, height: image.attachment.height };
  }
  async start(cwd) {
    const executable = await this.ctx.subprocess.resolveExecutable(this.config.launch.executable, void 0, this.controller.signal);
    if (this.closed) return;
    const packaged = this.config.launch.kind === "embedded";
    const heapFlag = `--max-old-space-size=${this.config.maxOldGenerationSizeMb}`;
    const argv = [
      executable,
      ...packaged ? [] : [heapFlag],
      ...bootstrapArgs(this.ctx.fs, this.config.launch, this.config.maxMessageBytes)
    ];
    const policy = this.policy;
    this.confined = policy.mode === "danger-full-access" ? void 0 : await this.ctx.sandbox.confine(argv, { ...policy, mode: policy.mode }, this.controller.signal);
    if (this.closed) return;
    const env = Object.fromEntries(Object.keys(process.env).filter((key) => !STARTUP_ENVIRONMENT_NAMES.has(key.toUpperCase()) && key.toUpperCase() !== "ELECTRON_RUN_AS_NODE").map((key) => [key, void 0]));
    if (packaged) {
      env.DSH_PTC_RUNTIME_NODE = "1";
      env.NODE_OPTIONS = `${heapFlag} --experimental-vm-modules`;
    }
    const handle = this.ctx.subprocess.spawn({ argv: this.confined?.argv ?? argv, cwd, env, stdio: { stdin: "ignore", stdout: "pipe", stderr: "pipe", control: "pipe" }, graceMs: this.config.graceMs });
    this.handle = handle;
    if (!handle.control || !handle.stdout || !handle.stderr) throw new Error("subprocess provider did not supply the requested control and output pipes");
    for (const stream of [handle.stdout, handle.stderr]) {
      stream.setEncoding("utf8");
      stream.on("data", (text3) => {
        if (stream === handle.stderr) this.stderr = (this.stderr + text3).slice(-this.config.maxOutputBytes);
        this.active?.admit({ type: "text", text: text3 });
      });
      stream.on("error", (error) => {
        this.fail("worker-exit", error.message);
      });
    }
    const refuse = (message) => {
      this.fail("protocol", message);
      throw new Error(message);
    };
    this.channel = createProcessRpc(handle.control, this.config.maxMessageBytes, {
      ready: (version) => {
        if (version !== PROGRAM_PROTOCOL_VERSION) {
          this.fail("protocol", "bootstrap protocol mismatch; upgrade launch.bootstrapPath with the host");
          return;
        }
        if (this.ready || !this.active) {
          this.fail("protocol", "duplicate program readiness");
          return;
        }
        this.ready = true;
        this.dispatch(this.active);
      },
      initialized: () => {
        const evaluation = this.active;
        if (!this.ready || !evaluation || this.pendingInitialization === void 0) {
          return refuse("unexpected environment initialization acknowledgement");
        }
        if (evaluation.settled || evaluation.spec.signal?.aborted) {
          throw new Error("PTC evaluation ended before initialization completed");
        }
        this.pendingInitialization = void 0;
        return Promise.resolve();
      },
      log: (text3) => {
        if (!this.ready || !this.active || typeof text3 !== "string") {
          this.fail("protocol", "invalid program log");
          return;
        }
        if (!this.active.settled) this.active.admit({ type: "text", text: text3 });
      },
      image: (id) => {
        const image = typeof id === "string" ? this.images.get(id) : void 0;
        if (!this.ready || !this.active || image === void 0) {
          this.fail("protocol", "invalid program image");
          return;
        }
        if (!this.active.settled) this.active.admit({ type: "image", attachment: image });
      },
      outputLimit: () => {
        if (!this.ready || !this.active) {
          this.fail("protocol", "idle PTC output limit");
          return;
        }
        this.active.truncateOutput();
      },
      invoke: async (global, name6, wire) => {
        const evaluation = this.active;
        if (!this.ready || !evaluation) return refuse("binding call arrived without an active PTC evaluation");
        if (evaluation.settled) throw new Error("PTC evaluation ended before the binding completed");
        const functions = evaluation.bindings.get(global)?.functions;
        const fn = functions !== void 0 && Object.hasOwn(functions, name6) ? functions[name6] : void 0;
        if (!this.mode.retainsState && typeof fn !== "function") return refuse("program requested an undeclared binding");
        const args = decodePtcJsonWire(wire);
        if (args === void 0) return refuse("binding arguments must be lossless JSON");
        const bytes = Buffer.byteLength(JSON.stringify(wire));
        if (evaluation.pending >= this.config.maxPendingCalls || evaluation.pendingBytes + bytes > this.config.maxMessageBytes) {
          return refuse("pending binding calls exceed configured limits");
        }
        evaluation.pending += 1;
        evaluation.pendingBytes += bytes;
        let value;
        try {
          value = await evaluation.invoke(fn, args, evaluation.controller.signal);
        } catch (error) {
          if (evaluation.settled) throw new Error("PTC evaluation ended before the binding completed");
          throw error;
        } finally {
          evaluation.pending -= 1;
          evaluation.pendingBytes -= bytes;
        }
        if (evaluation.settled) throw new Error("PTC evaluation ended before the binding completed");
        return value;
      }
    }, ["revoke", "discardOutput"], (error, kind) => {
      if (kind === "protocol") this.fail("protocol", error.message);
      else {
        if (kind === "io") this.controlFailure = error.message;
        setImmediate(() => {
          if (!this.closed && this.exitOutcome === void 0) handle.terminate();
        });
      }
    });
    void handle.done.then(async (outcome) => {
      this.exitOutcome = outcome;
      await Promise.all([drainOutput(handle.stdout, this.config.graceMs), drainOutput(handle.stderr, this.config.graceMs)]);
      setImmediate(() => {
        if (!this.closed) this.fail(this.confined !== void 0 && classifyRunnerFailure(outcome.exitCode, this.stderr, this.confined.runnerFailureRules) !== void 0 ? "sandbox-unavailable" : "worker-exit", this.exitMessage(outcome));
      });
    }, (error) => {
      this.fail(this.confined !== void 0 && isRunnerSpawnFailure(error, this.confined.argv[0], cwd) ? "sandbox-unavailable" : "worker-exit", this.withControlFailure(messageOf2(error)));
    });
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/execution.ts
function createExecution(ctx2, config2, processes, stateLost) {
  return new NodeExecution(ctx2, config2, processes, resolveMode(config2), stateLost);
}
var NodeExecution = class {
  /**
   * Own process instances and optional owner lookup for one provider.
   * @param ctx - Provider lifecycle and execution services.
   * @param config - Validated limits and selected executable.
   * @param processes - Provider-owned policy invalidation and cleanup.
   * @param mode - Program syntax and TypeScript erasure.
   * @param stateLost - Report an invalidated retained environment to its consumer.
   */
  constructor(ctx2, config2, processes, mode, stateLost) {
    this.ctx = ctx2;
    this.config = config2;
    this.processes = processes;
    this.mode = mode;
    this.stateLost = stateLost;
  }
  ctx;
  config;
  processes;
  mode;
  stateLost;
  owners = /* @__PURE__ */ new WeakMap();
  workers = /* @__PURE__ */ new Set();
  /** Stop every owned process, retaining failed cleanup for a later retry. */
  async dispose() {
    const results = await Promise.allSettled([...this.workers].map(async (worker) => {
      await worker.dispose();
      this.workers.delete(worker);
    }));
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
  }
  /**
   * Resolve the common file policy, directory and deadline defaults.
   * @param request - Program, bindings, owner, directory and elapsed budget.
   * @returns Resolved inputs with the selected file policy.
   */
  resolve(request) {
    const sandboxPolicy = request.sandboxPolicy ?? this.ctx.sandboxPolicy.resolve();
    const cwd = request.cwd ?? sandboxPolicy.workspaceRoot;
    if (!isAbsolute2(cwd)) throw new PtcRuntimeError(`${this.mode.retainsState ? "persistent PTC" : "ptc-runtime-node"}: cwd must be absolute`, "PTC_RUNTIME_INVALID_ARGUMENT");
    return { ...request, sandboxPolicy, cwd, timeoutMs: request.timeoutMs === null ? null : clampTimeout(request.timeoutMs, this.config.timeoutMs, this.config.maxTimeoutMs, this.mode.retainsState ? "persistent PTC timeoutMs" : "ptc-runtime-node: timeoutMs") };
  }
  /**
   * Evaluate in a temporary process or reuse an enabled state owner's process.
   * @param spec - Resolved request; concurrent calls for one owner are rejected.
   * @param initialization - Type-erased source for new environments, or undefined when none is registered.
   * @returns Captured logs, JSON completion, or a structured execution failure.
   */
  async run(spec, initialization) {
    if (spec.sandboxPolicy === void 0) throw new PtcRuntimeError("ptc-runtime-node: run requires a resolved sandbox policy", "PTC_RUNTIME_INVALID_ARGUMENT");
    if (!isAbsolute2(spec.cwd) || spec.timeoutMs !== null && (!Number.isFinite(spec.timeoutMs) || spec.timeoutMs <= 0 || spec.timeoutMs > this.config.maxTimeoutMs)) throw new PtcRuntimeError("ptc-runtime-node: run requires resolved cwd and timeout", "PTC_RUNTIME_INVALID_ARGUMENT");
    const bindings3 = validateBindings(spec, this.mode.format);
    const owner = this.mode.retainsState ? spec.stateOwner : void 0;
    let worker = owner === void 0 ? void 0 : this.owners.get(owner);
    worker?.assertIdle();
    if (worker && !worker.closed) {
      if (worker.policy.sessionId !== spec.sandboxPolicy.sessionId) {
        throw new PtcRuntimeError("persistent PTC: release the retained environment before reusing it from another Session", "PTC_RUNTIME_CONFLICT");
      }
      if (worker.policy.mode !== spec.sandboxPolicy.mode || worker.policy.workspaceRoot !== spec.sandboxPolicy.workspaceRoot) {
        await worker.dispose();
      }
    }
    if (!worker || worker.closed) {
      if (worker) this.workers.delete(worker);
      worker = new ProgramWorker(this.ctx, this.config, {
        ...spec.sandboxPolicy,
        ...spec.sandboxPolicy.additionalWritableRoots === void 0 ? {} : { additionalWritableRoots: [...spec.sandboxPolicy.additionalWritableRoots] }
      }, this.processes, this.mode, owner === void 0 ? void 0 : () => {
        this.stateLost(owner);
      }, initialization);
      this.workers.add(worker);
      if (owner !== void 0) this.owners.set(owner, worker);
    }
    try {
      return await worker.run(spec, bindings3);
    } finally {
      if (worker.cleanupComplete) this.workers.delete(worker);
    }
  }
  /**
   * Release retained state and await its process cleanup.
   * @param owner - Exact object supplied to run.
   * @returns Completion after the owned process and output streams stop.
   */
  async release(owner) {
    const worker = this.owners.get(owner);
    if (!worker) return;
    await worker.dispose();
    if (this.owners.get(owner) === worker) this.owners.delete(owner);
    this.workers.delete(worker);
  }
};
function stripTypeScript(source) {
  return quietRuntimeCall(() => stripTypeScriptTypes(source));
}
var STRIP_PREFIX = "async function __dsh_program__() {\n";
var STRIP_SUFFIX = "\n}";
var RETAINED_STATE_INSTRUCTIONS = "Timeout and cancellation results say whether retained variables were preserved or cleared. Restart, sandbox changes, or process failure clears them. Recreate missing variables and resources; conversation history does not restore state. Earlier mutations and tool effects are not rolled back. Approved sandbox escalations use a fresh environment and discard its variables afterward. Do not redeclare existing let, const, or class names; reuse mutable bindings or choose new names. Await tools and cleanup before the program ends; unfinished tools reject. After completion, timeout, or cancellation, new tool calls are rejected and captured output is discarded; background work may still change state. Await child-process completion before the program ends; raw output belongs to the active evaluation.";
function scopedReplMode(outputInstructions, disableNodeApi) {
  const environmentGuidance = disableNodeApi ? "Module loading (import, require, and module), WebAssembly, Web/network APIs (including fetch), and Node APIs (including process and Buffer) are unavailable." : "Use await import(...) for modules; require and module are unavailable. Relative import specifiers resolve from the working directory of this environment's first program, while process.cwd() and relative file paths follow each program's working directory. Direct filesystem access follows the environment's launch-time sandbox policy; process.env starts empty.";
  return {
    format: "scoped-repl",
    retainsState: true,
    executionInstructions: "The program contains TypeScript REPL statements; only erasable syntax is accepted, with no enum or namespaces. Type annotations are advisory. Top-level declarations and await are supported; top-level return is not supported. " + outputInstructions + " The program runs in strict mode: assigning an undeclared name throws, so use globalThis for intentional globals; eval and new Function are unavailable. Variables, functions, and imported modules remain in memory for this Agent across calls. Each call runs one program in its own top-level scope. Its top-level let, const, var, class, and function declarations, and the names it received from earlier programs, are copied into the top-level scope of later programs: later programs receive copies of these variables, not references to them, so an object they hold is still shared. In one program, either use a copied name or declare it again; do not declare a name and also use its copied value. Assigning to a copied name, even one declared with const, changes only this program's copy, which later programs receive. Do not declare var inside blocks; a block-level var changes which value later programs copy. Functions and still-running code from earlier programs keep the values they captured, and assignments they make later are not copied; keep shared mutable state in objects. If a program fails before a declaration of an existing name finishes, later programs keep that name's earlier value. " + environmentGuidance + " Timeout and cancellation results say whether retained variables were preserved or cleared. Restart, sandbox changes, or process failure clears them. Recreate missing variables and resources; conversation history does not restore state. Earlier mutations and tool effects are not rolled back. Approved sandbox escalations use a fresh environment and discard its variables afterward. Await tools and cleanup before the program ends; unfinished tools reject. After completion, timeout, or cancellation, new tool calls are rejected and captured output is discarded; background work may still change state. Await child-process completion before the program ends; raw output belongs to the active evaluation.",
    stripTypes: stripTypeScript
  };
}
function resolveMode(config2) {
  const outputInstructions = "Use inspect(...values) to display output. Do not use console. Use the raw form of a template literal only for short text whose backslashes must stay exactly as written, such as a regular expression; write other text, in particular file contents and commands, as ordinary strings. Write file contents as an array of quoted strings, one line each, joined with newlines; never as one template literal.";
  const disableNodeApi = config2.disableNodeApi;
  switch (config2.executionMode) {
    case "per-call":
      return {
        format: "function-body",
        retainsState: false,
        executionInstructions: "The program is the body of an async TypeScript function; only erasable syntax is accepted, with no enum or namespaces. Type annotations are advisory. Top-level await and return are supported. " + outputInstructions + " Each call runs in a fresh Node process. Node APIs are available through await import(...). Relative paths use the supplied working directory; process.env starts empty. Direct filesystem access follows this execution's sandbox policy.",
        stripTypes(program2) {
          const stripped = stripTypeScript(STRIP_PREFIX + program2 + STRIP_SUFFIX);
          return stripped.slice(STRIP_PREFIX.length, stripped.length - STRIP_SUFFIX.length);
        }
      };
    case "persistent-in-memory": {
      if (config2.replScoped) return scopedReplMode(outputInstructions, disableNodeApi);
      const environmentGuidance = disableNodeApi ? "Module loading (import, require, and module), Web/network APIs (including fetch), and Node APIs (including process and Buffer) are unavailable. " : "Use await import(...) for modules. Direct filesystem access follows the environment's launch-time sandbox policy; process.env starts empty. ";
      return {
        format: "repl",
        retainsState: true,
        executionInstructions: "The program contains TypeScript REPL statements; only erasable syntax is accepted, with no enum or namespaces. Type annotations are advisory. Top-level declarations and await are supported; top-level return is not supported. " + outputInstructions + " Variables, functions, and imported modules remain in memory for this Agent across calls. " + environmentGuidance + RETAINED_STATE_INSTRUCTIONS,
        stripTypes: stripTypeScript
      };
    }
    case "vm-script": {
      let lifetime2 = "Each call runs in a fresh Node process.";
      if (config2.scriptPersistence) {
        lifetime2 = "Variables, functions, and imported modules remain in memory for this Agent across calls.";
      } else if (disableNodeApi) {
        lifetime2 = "Each call runs in a fresh JavaScript environment.";
      }
      let environmentGuidance;
      if (disableNodeApi) {
        environmentGuidance = "Module loading (import, require, and module), eval, new Function, WebAssembly, Web/network APIs (including fetch), and Node APIs (including process and Buffer) are unavailable.";
      } else {
        const sandboxScope = config2.scriptPersistence ? "Direct filesystem access follows the environment's launch-time sandbox policy; process.env starts empty." : "Direct filesystem access follows this execution's sandbox policy; process.env starts empty.";
        environmentGuidance = "Use await import(...) for modules. Relative paths use the supplied working directory. " + sandboxScope;
      }
      const asynchronousFailure = "Await asynchronous work: uncaught async errors fail the call.";
      const recovery = config2.scriptPersistence ? " " + RETAINED_STATE_INSTRUCTIONS + " If a native top-level let, const, or class initializer throws, its name may remain permanently uninitialized; use a new name or restart the environment." : "";
      return {
        format: "script",
        retainsState: config2.scriptPersistence,
        executionInstructions: "The program contains TypeScript script statements; only erasable syntax is accepted, with no enum or namespaces. Type annotations are advisory. Top-level declarations and await are supported; top-level return is not supported. " + outputInstructions + " The final expression is awaited if it is a Promise. " + lifetime2 + " " + environmentGuidance + " " + asynchronousFailure + " Values from bindings and imports can belong to another realm; use Array.isArray for arrays and the supplied binding error classes for failures, because instanceof Array or Error may be false." + recovery,
        stripTypes: stripTypeScript
      };
    }
    /* v8 ignore next -- Loader validates the closed execution-mode union before selection. */
    default:
      return assertNever(config2.executionMode);
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/policy-processes.ts
var PolicyProcesses = class {
  /**
   * Begin cleanup on policy changes, even when no subsequent program runs.
   * @param ctx - Node provider lifecycle and Session services.
   */
  constructor(ctx2) {
    this.ctx = ctx2;
    ctx2.on("session/event", (session, event) => {
      if (event.type !== "sandbox/mode") return;
      for (const process2 of this.processes) {
        if (process2.sessionId !== session.id || process2.mode === event.data.mode) continue;
        process2.invalidated = true;
        void this.release(process2).catch((error) => {
          ctx2.logger.warn(error);
        });
      }
    }, { global: true });
    ctx2.effect(() => async () => {
      await this.settle([...this.processes]);
    }, "Node PTC policy cleanup");
  }
  ctx;
  processes = /* @__PURE__ */ new Set();
  /**
   * Track an admitted call or retained process until its owner confirms cleanup.
   * @param policy - Resolved process policy, including an optional Session identity.
   * @param release - Idempotent cancellation and awaited cleanup.
   * @returns Removal after successful process cleanup.
   */
  register(policy, release2) {
    if (policy.sessionId === void 0) return () => {
    };
    const session = this.ctx.get("sessions")?.get(policy.sessionId);
    const process2 = {
      sessionId: policy.sessionId,
      mode: session === void 0 ? policy.mode : this.ctx.sandboxPolicy.resolve({ session }).mode,
      release: release2,
      invalidated: false
    };
    this.processes.add(process2);
    return () => {
      this.processes.delete(process2);
    };
  }
  /**
   * Wait for invalidated processes before admitting another program.
   * @param sessionId - Session carried by the resolved policy.
   * @returns Completion after prior cleanup; a failure rejects and remains retryable.
   */
  async wait(sessionId) {
    await this.settle([...this.processes].filter((process2) => process2.sessionId === sessionId && process2.invalidated));
  }
  release(process2) {
    if (process2.cleanup !== void 0) return process2.cleanup;
    process2.cleanup = process2.release().then(() => {
      this.processes.delete(process2);
    }, (error) => {
      delete process2.cleanup;
      throw error;
    });
    return process2.cleanup;
  }
  async settle(processes) {
    const results = await Promise.allSettled(processes.map((process2) => this.release(process2)));
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/index.ts
var NodePtcRuntime = class extends PtcRuntime {
  static inject = ["fs", "subprocess", "sandbox", "sandboxPolicy"];
  static Config = NodeConfig;
  language = "typescript";
  isolation = "process";
  execution;
  processes;
  get programFormat() {
    return this.execution.mode.format;
  }
  get retainsState() {
    return this.execution.mode.retainsState;
  }
  get executionInstructions() {
    return this.execution.mode.executionInstructions;
  }
  config;
  live = /* @__PURE__ */ new Set();
  disposed = false;
  admitted = false;
  initializer;
  constructor(ctx2, config2) {
    super(ctx2);
    this.config = { ...config2, replScoped: resolveReplScoped(config2), launch: resolveLaunch(config2.launch) };
    validateConfig(this.config);
    this.processes = new PolicyProcesses(ctx2);
    this.execution = createExecution(ctx2, this.config, this.processes, this.reportStateLoss);
    ctx2.effect(() => async () => {
      this.disposed = true;
      await this.drain("runtime disposed");
    }, "Node ptc-runtime cleanup");
  }
  async drain(reason) {
    const active2 = [...this.live];
    for (const run of active2) run.controller.abort(reason);
    const results = await Promise.allSettled([this.execution.dispose(), ...active2.map((run) => run.finished)]);
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
  }
  registerEnvironmentInitializer(program2) {
    if (this.disposed) throw new Error("ptc-runtime-node: initialization registration after disposal");
    if (this.config.executionMode !== "persistent-in-memory") {
      throw new Error("ptc-runtime-node: initialization requires persistent-in-memory execution");
    }
    if (this.initializer !== void 0) throw new Error("ptc-runtime-node: environment initializer is already registered");
    if (this.admitted) throw new Error("ptc-runtime-node: register initialization before the first run");
    const registration = {
      program: this.execution.mode.stripTypes(program2),
      removing: false
    };
    this.initializer = registration;
    return () => {
      if (this.initializer !== registration) return Promise.resolve();
      registration.removing = true;
      if (registration.cleanup !== void 0) return registration.cleanup;
      const completion = Promise.withResolvers();
      registration.cleanup = completion.promise;
      void this.drain("environment initializer removed").then(() => {
        this.initializer = void 0;
        completion.resolve();
      }, (error) => {
        delete registration.cleanup;
        completion.reject(error);
      });
      return completion.promise;
    };
  }
  get sandboxMode() {
    return this.ctx.sandboxPolicy.defaultMode;
  }
  release(owner) {
    return this.execution.release(owner);
  }
  get timeout() {
    return { defaultMs: Math.min(this.config.timeoutMs, this.config.maxTimeoutMs), maxMs: this.config.maxTimeoutMs };
  }
  /**
   * Resolve directory, deadline and file policy for the selected execution mode.
   * @param request - Program, bindings, cwd/deadline, and resolved authority.
   * @returns Complete execution inputs with a capped numeric budget or an explicit null deadline.
   * @throws When an execution choice is invalid or the provider is disposed.
   */
  resolve(request) {
    if (this.disposed) {
      const source = this.retainsState ? "persistent PTC" : "ptc-runtime-node";
      throw new PtcRuntimeError(`${source}: resolve after disposal`, "PTC_RUNTIME_UNAVAILABLE");
    }
    return this.execution.resolve(request);
  }
  /**
   * Run a resolved program under the configured execution mode.
   * Session mode changes cancel admitted calls before process launch as well as active programs.
   * @param spec - Inputs returned by resolve for the configured mode.
   * @returns Logs, JSON completion or failure; retained processes remain until release or invalidation.
   */
  async run(spec) {
    if (this.disposed) throw new PtcRuntimeError("ptc-runtime-node: run after disposal", "PTC_RUNTIME_UNAVAILABLE");
    if (this.initializer?.removing) {
      throw new PtcRuntimeError("ptc-runtime-node: environment initialization cleanup is incomplete", "PTC_RUNTIME_UNAVAILABLE");
    }
    this.admitted = true;
    const initialization = this.initializer?.program;
    const controller = new AbortController();
    const completion = Promise.withResolvers();
    const unregister = spec.sandboxPolicy === void 0 ? void 0 : this.processes.register(spec.sandboxPolicy, async () => {
      controller.abort(new Error("sandbox mode changed"));
      await completion.promise;
    });
    const live = { controller, finished: completion.promise };
    this.live.add(live);
    try {
      await this.processes.wait(spec.sandboxPolicy?.sessionId);
      if (this.disposed) throw new PtcRuntimeError(`${this.retainsState ? "persistent PTC" : "ptc-runtime-node"}: run after disposal`, "PTC_RUNTIME_UNAVAILABLE");
      const signal = spec.signal === void 0 ? controller.signal : AbortSignal.any([spec.signal, controller.signal]);
      return await this.execution.run({ ...spec, signal }, initialization);
    } finally {
      unregister?.();
      this.live.delete(live);
      completion.resolve();
    }
  }
};
var src_default4 = NodePtcRuntime;

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/ptc.ts
import { AsyncLocalStorage as AsyncLocalStorage2 } from "node:async_hooks";
import { isDeepStrictEqual as isDeepStrictEqual2 } from "node:util";

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/errors.ts
var ToolCallLimitExceededError = class extends Error {
  /**
   * Describe the rejected call and how to correct the program.
   * @param limit - Timeout-derived maximum tool-call attempts for one program.
   * @param callNumber - One-based attempt rejected without invoking the tool.
   * @param callsPerMinute - Attempts granted per minute of program timeout.
   * @param toolName - Program tool name.
   */
  constructor(limit, callNumber, callsPerMinute, toolName) {
    super(`${toolName} exceeded its limit of ${limit} tool calls (${callsPerMinute} per minute of its timeout); call ${callNumber} was not dispatched. The ${toolName} program may contain an infinite loop. Check loop termination or split the work into smaller ${toolName} calls.`);
    this.name = "ToolCallLimitExceededError";
  }
};
var CodeRunFailedError = class extends HarnessError {
  code;
  constructor(message, code = "CODE_RUN_FAILED", options) {
    super(message, code, options);
    this.name = "CodeRunFailedError";
    this.code = code;
  }
};
var CodeResetFailedError = class extends HarnessError {
  constructor(message) {
    super(message, "CODE_RESET_FAILED");
    this.name = "CodeResetFailedError";
  }
};

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/ptc-calls.ts
var WorkspaceRootChanged = class extends CodeRunFailedError {
};
var PtcCalls = class {
  calls = /* @__PURE__ */ new Map();
  resets = /* @__PURE__ */ new Map();
  disposed = false;
  /**
   * Observe policy changes for the owning registry.
   * @param ctx - Registry lifecycle and Session events.
   */
  constructor(ctx2) {
    ctx2.on("session/event", (session, event) => {
      if (event.type !== "sandbox/mode" && event.type !== "workspace-root/change") return;
      for (const call of this.calls.get(session.id) ?? []) {
        if (call.policy === void 0) continue;
        if (event.type === "sandbox/mode") {
          if (call.policy.mode !== event.data.mode) call.controller.abort(new Error("sandbox mode changed"));
        } else if (call.policy.workspaceRoot !== event.data.cwd) {
          call.workspace.abort(new WorkspaceRootChanged(
            `The workspace root changed to ${JSON.stringify(event.data.cwd)}. The current program was stopped.`
          ));
        }
      }
    }, { global: true });
    ctx2.effect(() => async () => {
      this.disposed = true;
      const calls = [...this.calls.values()].flatMap((calls2) => [...calls2]);
      for (const call of calls) call.controller.abort(new Error("PTC tool registry disposed"));
      await Promise.allSettled([...calls.map((call) => call.done), ...[...this.resets.values()].map((reset) => reset.done)]);
    }, "PTC calls");
  }
  /**
   * Await canceled predecessors before resolving authority and admitting a call.
   * @param sessionId - Calling Session.
   * @param signal - Caller cancellation.
   * @param policy - Current standing file policy, if supported, read after preceding cleanup.
   * @param run - Receives the program signal, standing policy, and a tool signal that remains live across a workspace switch.
   * @returns The call result.
   */
  async run(sessionId, signal, policy, run) {
    for (; ; ) {
      const reset = this.resets.get(sessionId);
      if (reset !== void 0) {
        try {
          await reset.done;
        } catch (error) {
          throw new CodeRunFailedError(`Program environment unavailable: ${errorMessage(error)}. Ask the host to reset it before running more code.`);
        }
        continue;
      }
      const pending = [...this.calls.get(sessionId) ?? []].filter((call2) => call2.signal.aborted);
      if (pending.length === 0) break;
      await Promise.all(pending.map((call2) => call2.done));
    }
    signal.throwIfAborted();
    if (this.disposed) throw new CodeRunFailedError("PTC tool registry disposed", "CODE_RUN_UNAVAILABLE");
    const controller = new AbortController();
    const workspace = new AbortController();
    const done = Promise.withResolvers();
    const toolSignal = AbortSignal.any([signal, controller.signal]);
    const currentSignal = AbortSignal.any([toolSignal, workspace.signal]);
    const call = { policy: policy(), controller, workspace, signal: currentSignal, done: done.promise };
    let calls = this.calls.get(sessionId);
    if (calls === void 0) this.calls.set(sessionId, calls = /* @__PURE__ */ new Set());
    calls.add(call);
    try {
      return await run(currentSignal, call.policy, toolSignal);
    } finally {
      calls.delete(call);
      if (calls.size === 0) this.calls.delete(sessionId);
      done.resolve(void 0);
    }
  }
  /**
   * Check whether a Session currently has an admitted or running call.
   * @param sessionId - Session to inspect.
   * @returns `true` when at least one call for `sessionId` is active.
   */
  isActive(sessionId) {
    return (this.calls.get(sessionId)?.size ?? 0) > 0;
  }
  /**
   * Cancel calls and release their environment independently of program cooperation.
   * A failed release blocks new calls until a later reset succeeds.
   * @param sessionId - Calling Session.
   * @param release - Host operation that terminates and cleans the owned environment.
   * @returns Completion after release and all canceled calls settle; concurrent resets share it.
   */
  reset(sessionId, release2) {
    if (this.disposed) return Promise.reject(new Error("PTC tool registry disposed"));
    const previous = this.resets.get(sessionId);
    if (previous !== void 0 && !previous.settled) return previous.done;
    const done = Promise.withResolvers();
    const reset = { done: done.promise, settled: false };
    this.resets.set(sessionId, reset);
    const calls = [...this.calls.get(sessionId) ?? []];
    for (const call of calls) call.controller.abort(new Error("PTC environment reset"));
    void Promise.allSettled([Promise.resolve().then(release2), ...calls.map((call) => call.done)]).then((results) => {
      const failure3 = results.find((result) => result.status === "rejected");
      if (failure3 !== void 0) throw failure3.reason;
    }).then(() => {
      reset.settled = true;
      this.resets.delete(sessionId);
      done.resolve(void 0);
    }, (error) => {
      reset.settled = true;
      done.reject(error);
    });
    return reset.done;
  }
};

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/program-images.ts
function substituteProgramImages(value, images, image) {
  const refs = new Map(images.map((block) => [String(block.attachment.attachmentId), block.attachment]));
  const substituted = /* @__PURE__ */ new Set();
  const unreadable = /* @__PURE__ */ new Set();
  const result = mapImageEntries(value, (attachmentId) => {
    const ref = refs.get(attachmentId);
    if (ref === void 0) return void 0;
    const programImage = image(ref);
    if (programImage === void 0) unreadable.add(attachmentId);
    else substituted.add(attachmentId);
    return programImage;
  });
  return unreadable.size === 0 && substituted.size === refs.size ? result : void 0;
}
function mapImageEntries(value, replace) {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    const items = value.map((item) => mapImageEntries(item, replace));
    return items.some((item, index) => item !== value[index]) ? items : value;
  }
  const attachment = value.attachment;
  if (value.type === "image" && attachment !== null && typeof attachment === "object" && !Array.isArray(attachment) && typeof attachment.attachmentId === "string") {
    const replaced = replace(attachment.attachmentId);
    if (replaced !== void 0) return replaced;
  }
  const entries = Object.entries(value);
  const mapped = entries.map(([key, item]) => [key, mapImageEntries(item, replace)]);
  return mapped.some(([, item], index) => item !== entries[index]?.[1]) ? Object.fromEntries(mapped) : value;
}

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/ptc.ts
function runCodeFlavor(language, outputInstruction, execution = {
  programDescription: "the program to execute",
  codeDescription: `The ${language} program to execute, following this tool's execution instructions.`
}) {
  return {
    description: `Execute a ${language} program against the available tools. Takes two required arguments: \`code\`, ${execution.programDescription}, and \`description\`, a short summary of what the program does. Call tools as \`await tools.name(args)\` per the declarations in the system prompt. ` + outputInstruction,
    codeDescription: execution.codeDescription
  };
}
var TYPESCRIPT_OUTPUT_INSTRUCTION = "Show selected text and images with inspect(...values).";
var TYPESCRIPT_FLAVOR = runCodeFlavor("TypeScript", TYPESCRIPT_OUTPUT_INSTRUCTION);
var TYPESCRIPT_FUNCTION_FLAVOR = runCodeFlavor("TypeScript", TYPESCRIPT_OUTPUT_INSTRUCTION, {
  programDescription: "the BODY of an async function (erasable syntax only; top-level `await` and `return` work)",
  codeDescription: "The program: the body of an async TypeScript function."
});
function requirePtcRuntime(ctx2) {
  const runtime = ctx2.get("ptcRuntime");
  if (runtime === void 0) {
    throw new ToolContextUnavailableError('dsh-tools: mode "ptc" requires a PTC runtime \u2014 load a ctx.ptcRuntime implementation (e.g. @deepseek-ai/dsh-ptc-runtime-node) or load @deepseek-ai/dsh-tool-registry-native');
  }
  return requireRuntimeLanguage(runtime);
}
function requireRuntimeLanguage(runtime) {
  if (runtime.language !== "typescript") {
    throw new ToolContextUnavailableError(`dsh-tools: unsupported PTC runtime language ${JSON.stringify(runtime.language)}; use a TypeScript provider (language: "typescript")`);
  }
  return runtime;
}
var RUN_CODE_DESCRIPTION_PARAM_DESCRIPTION = 'Clear, concise description of what this program does in active voice, 5-10 words (shown in the UI). Examples: "Count TODO markers across packages"; "Read failing test and its fixture"; "Rename config key in every cordis.yml".';
var RUN_CODE_CONTROLS = {
  timeoutMs: { type: "number", description: "Positive elapsed-time budget in milliseconds, capped by the deployment maximum." },
  sandbox_permissions: { type: "string", enum: [...ESCALATION_TARGETS], description: "Wider sandbox mode for this complete program execution; requires justification and approval." },
  justification: { type: "string", description: "Reason this complete program needs wider access, shown to the user for approval. Use the language of the user\u2019s current request." }
};
function controlParameters(runtime) {
  return {
    ...runtime.timeout === void 0 ? {} : {
      timeoutMs: {
        ...RUN_CODE_CONTROLS.timeoutMs,
        description: `Positive elapsed-time budget in milliseconds, including nested tool and approval waits. Default ${runtime.timeout.defaultMs}; capped at ${runtime.timeout.maxMs}. Zero does not disable the deadline.`
      }
    },
    ...runtime.sandboxMode === void 0 ? {} : {
      sandbox_permissions: RUN_CODE_CONTROLS.sandbox_permissions,
      justification: RUN_CODE_CONTROLS.justification
    }
  };
}
function escalationGuidance(mode) {
  return mode === void 0 ? "" : " A sandbox escalation approves this complete program for one execution only. Nested tools retain their own policies and approvals. Request wider access only after evidence of a denial. Earlier effects may already have completed: inspect them before explicitly retrying. Programs are never replayed automatically.";
}
function resolveFlavor(runtime) {
  return runtime.programFormat === "function-body" ? TYPESCRIPT_FUNCTION_FLAVOR : TYPESCRIPT_FLAVOR;
}
function jsonNormalizeArgs(value) {
  let snapshot2;
  try {
    snapshot2 = snapshotJsonValue(value);
  } catch (error) {
    throw new Error(`tool arguments must be lossless JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (snapshot2 === void 0) {
    throw new Error("tool arguments must be lossless JSON (call the tool with an arguments object, e.g. `{}`)");
  }
  const logged = snapshotJsonValue(snapshot2);
  if (logged === void 0) {
    throw new Error("tool arguments could not be detached for durable logging");
  }
  return { dispatched: snapshot2, logged };
}
function isCancellation(error, signal) {
  return signal.aborted && (error === signal.reason || error instanceof Error && error.name === "AbortError");
}
function renderRunOutput(value, guidance, output = value.logs.map((text3) => ({ type: "text", text: text3 })), toolName) {
  const content = [];
  const appendText = (text3) => {
    if (text3.length > 0) content.push({ type: "text", text: text3 });
  };
  const remaining = [];
  for (const block of output) {
    if (block.type === "text") remaining.push(block.text);
    else {
      appendText(remaining.join(""));
      remaining.length = 0;
      content.push(block);
    }
  }
  appendText(remaining.join(""));
  const details = [];
  if (value.outputTruncated) details.push("Program completed. Output was truncated; read current state for missing information without repeating completed actions.");
  if (value.sandbox?.enforcement === "partial") details.push("File sandbox enforcement is partial on this host.");
  if (value.sandbox?.denied) details.push(`The ${value.sandbox.mode} file sandbox denied an operation.${guidance}`);
  appendText(details.filter((text3) => text3.length > 0).join("\n"));
  return content.length > 0 ? content : [{ type: "text", text: `(${toolName} completed with no output)` }];
}
async function resolveWorkingDirectory(ctx2, exec) {
  if (exec.agent === void 0) return void 0;
  const directories = ctx2.get("workingDirectory");
  if (directories === void 0) throw new ToolContextUnavailableError("dsh-tools: run_code with an Agent requires workingDirectory");
  return directories.ensure(exec.agent, exec.signal);
}
var retainedPrograms = /* @__PURE__ */ Symbol("PTC retained programs");
function retainedProgram(agent, name6, initiallyPending) {
  let programs = agent[retainedPrograms];
  if (programs === void 0) {
    programs = /* @__PURE__ */ new Map();
    agent[retainedPrograms] = programs;
  }
  const existing = programs.get(name6);
  if (existing !== void 0) return existing;
  const state2 = { runtimes: /* @__PURE__ */ new WeakSet(), pending: initiallyPending };
  programs.set(name6, state2);
  agent.ctx.on("ptc-runtime/state-lost", ({ runtime, owner }) => {
    if (owner === agent && state2.runtimes.has(runtime)) state2.pending = true;
  });
  agent.ctx.on("session/event", (session, event) => {
    if (session !== agent.session || event.type !== "user/message" || event.data.id !== state2.proposed) return;
    state2.pending = false;
    delete state2.proposed;
  });
  return state2;
}
function stateResetMessage(agent, name6) {
  const text3 = `This session has a fresh persistent PTC environment for \`${name6}\`. Recreate variables and object handles before using them. Check files and completed external actions before repeating work.` + (agent.session.header.isSeeded ? " The parent session has its own environment." : "");
  return createUserMessage({
    content: [{ type: "text", text: `<system-reminder>
${text3}
</system-reminder>` }],
    source: { kind: "ptc-mode" }
  });
}
function resolveSandboxPolicy(ctx2, exec) {
  const policy = ctx2.get("sandboxPolicy");
  if (policy === void 0) throw new ToolContextUnavailableError("dsh-tools: confined PTC runtime requires sandboxPolicy");
  return policy.resolve(exec.agent === void 0 ? {} : { session: exec.agent.session });
}
function createRunCodeTransport(ctx2, executor, config2, calls, entry) {
  const { maxSubCallsPerMinute, maxParallelSubCalls: maxParallel } = config2;
  const toolName = entry.name;
  const getRuntime = entry.runtime;
  const tools = ctx2.tools;
  const logger = ctx2.logger;
  const dispatchScope = new AsyncLocalStorage2();
  async function shapeDispatchLog(dispatch) {
    try {
      return await ctx2.waterfall(
        scopeTarget(tools, dispatch.agent),
        "tools/ptc-dispatch-log",
        dispatch,
        () => Promise.resolve(dispatch.content)
      );
    } catch (error) {
      logger.warn(`tools: ptc-dispatch-log listener failed for ${dispatch.name}: ${errorMessage(error)}; logging the original settled content`);
      return dispatch.content;
    }
  }
  const inspections = /* @__PURE__ */ new WeakMap();
  const readableImage = (ref) => {
    const attachments = ctx2.get("attachments");
    const fs2 = ctx2.get("fs");
    const access4 = attachments === void 0 || fs2 === void 0 ? void 0 : resolveImageAttachmentAccess(attachments, (path2) => fs2.processPathFromHostPath(path2), ref);
    return access4 === void 0 ? void 0 : new PtcImage(access4.readonlyPath, ref);
  };
  const programImage = (ref) => {
    const image = readableImage(ref);
    if (image === void 0) throw new Error("Image storage must expose a readable path in the program filesystem");
    return image;
  };
  ctx2.on("agent/pre-step", async ({ agent }, next) => {
    const decision = await next();
    if (decision.kind !== "enter") return decision;
    const state2 = agent[retainedPrograms]?.get(toolName);
    await state2?.releasing;
    const pending = state2?.pending ?? agent.session.firstLiveSeq > 0;
    if (!pending || !entry.visible(agent) || !getRuntime().retainsState) return decision;
    const message = stateResetMessage(agent, toolName);
    retainedProgram(agent, toolName, true).proposed = message.id;
    return { ...decision, messages: [...decision.messages, message] };
  });
  const definition = defineTool({
    name: toolName,
    ...entry.host === void 0 ? {} : { host: entry.host },
    // Getters below project the current program format; argument validation uses this static spec.
    description: TYPESCRIPT_FLAVOR.description,
    parameters: {
      code: { type: "string", required: true, description: TYPESCRIPT_FLAVOR.codeDescription },
      description: {
        type: "string",
        required: true,
        description: RUN_CODE_DESCRIPTION_PARAM_DESCRIPTION
      },
      ...RUN_CODE_CONTROLS
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          logs: { type: "array", required: true, items: { type: "string" } },
          outputTruncated: { type: "boolean" },
          sandbox: {
            type: "object",
            additionalProperties: false,
            properties: {
              mode: { type: "string", required: true, enum: ["read-only", "workspace-write", "danger-full-access"] },
              denied: { type: "boolean", required: true },
              enforcement: { type: "string", enum: ["full", "partial"] }
            }
          }
        }
      },
      render: (_args, value) => renderRunOutput(
        value,
        escalationGuidance(entry.sandboxMode()),
        void 0,
        toolName
      )
    },
    async execute(args, exec) {
      if (args.description.trim().length === 0) {
        throw new ToolArgsError(["invalid description: expected a non-empty string"]);
      }
      const runtime = getRuntime();
      const run = async (callSignal, standingPolicy, toolSignal) => {
        if (runtime.sandboxMode === void 0 && (args.sandbox_permissions !== void 0 || args.justification !== void 0)) {
          throw new ToolArgsError(["sandbox_permissions and justification are not available for this PTC runtime"]);
        }
        validateEscalationArgs(args.sandbox_permissions, args.justification);
        if (args.timeoutMs !== void 0 && runtime.timeout === void 0) {
          throw new ToolArgsError(["timeoutMs is not available for this PTC runtime"]);
        }
        if (args.timeoutMs !== void 0 && (!Number.isFinite(args.timeoutMs) || args.timeoutMs <= 0)) {
          throw new ToolArgsError(["invalid timeoutMs: expected a positive finite number"]);
        }
        let policy2 = standingPolicy;
        if (args.sandbox_permissions !== void 0 && args.justification !== void 0) {
          const confined = standingPolicy;
          const approvedMode = await approveEscalation({
            requestedMode: args.sandbox_permissions,
            justification: args.justification,
            effectiveMode: confined.mode,
            subject: "program"
          }, {
            approver: ctx2.get("approval"),
            agent: exec.agent,
            callId: exec.callId,
            toolName,
            signal: callSignal
          });
          policy2 = { ...confined, mode: approvedMode };
        }
        const cwd = await resolveWorkingDirectory(ctx2, { ...exec, signal: callSignal });
        callSignal.throwIfAborted();
        const runController = new AbortController();
        let workspaceSwitch;
        const onOuterAbort = () => {
          if (callSignal.reason instanceof WorkspaceRootChanged) workspaceSwitch = dispatchScope.getStore();
          runController.abort(callSignal.reason);
        };
        callSignal.addEventListener("abort", onOuterAbort, { once: true });
        let toolCallAttempts = 0;
        let maxSubCalls;
        const pendingQueue = [];
        const inFlight = /* @__PURE__ */ new Set();
        const logWork = /* @__PURE__ */ new Set();
        const commitQueue = [];
        let exclusiveActive = false;
        let driving = false;
        let driverRun = Promise.resolve();
        let wake;
        const wakeup = () => {
          const release2 = wake;
          wake = void 0;
          release2?.();
        };
        const drive = () => {
          if (driving) return driverRun;
          driving = true;
          driverRun = (async () => {
            try {
              for (; ; ) {
                const signal = new Promise((resolve9) => {
                  wake = resolve9;
                });
                const commitHead = commitQueue[0];
                if (commitHead !== void 0 && commitHead.settled) {
                  commitQueue.shift();
                  await commitHead.commit();
                  if (commitHead.mode === "exclusive") exclusiveActive = false;
                  continue;
                }
                const head = pendingQueue[0];
                if (head !== void 0) {
                  if (runController.signal.aborted) {
                    pendingQueue.shift();
                    head.abandon();
                    continue;
                  }
                  const mode = head.classify();
                  const capacity = !exclusiveActive && (mode === "exclusive" ? inFlight.size === 0 : inFlight.size < maxParallel);
                  if (capacity) {
                    if (mode === "exclusive") exclusiveActive = true;
                    head.mode = mode;
                    pendingQueue.shift();
                    commitQueue.push(head);
                    await head.start();
                    const flight = head.flight.finally(() => {
                      inFlight.delete(flight);
                      wakeup();
                    });
                    inFlight.add(flight);
                    continue;
                  }
                }
                if (pendingQueue.length === 0 && commitQueue.length === 0 && inFlight.size === 0) return;
                await signal;
              }
            } finally {
              driving = false;
              wake = void 0;
            }
          })();
          return driverRun;
        };
        const drainDispatches = async () => {
          await drive();
          while (logWork.size > 0) await Promise.allSettled([...logWork]);
        };
        const runOver = () => runController.signal.aborted;
        const runBinding = (schema) => async (rawArgs) => {
          const { name: name6 } = schema;
          const usesProgramImage = name6 === "read_image" || name6 === "cua";
          if (runOver()) {
            throw new Error(`${toolName} run is over (${String(runController.signal.reason)}); ${name6} not dispatched`);
          }
          const n = ++toolCallAttempts;
          if (n > maxSubCalls) {
            const error = new ToolCallLimitExceededError(maxSubCalls, n, maxSubCallsPerMinute, toolName);
            runController.abort(error);
            throw error;
          }
          const normalized = jsonNormalizeArgs(rawArgs);
          const subCallId = brandString(`${String(exec.callId)}:ptc:${n}`);
          const controller = new AbortController();
          const stopDispatch = () => {
            if (workspaceSwitch !== controller) controller.abort(runController.signal.reason);
          };
          runController.signal.addEventListener("abort", stopDispatch, { once: true });
          const input2 = {
            callId: subCallId,
            rootCallId: exec.rootCallId,
            name: name6,
            schema,
            arguments: normalized.dispatched,
            ...exec.agent ? { agent: exec.agent } : {},
            ...exec.toolStep !== void 0 ? { toolStep: exec.toolStep } : {},
            // The token keeps correlation; the target travels with it so the child inherits the parent's host and directory.
            parent: { token: exec.token, host: exec.host },
            signal: AbortSignal.any([toolSignal, controller.signal])
          };
          const outcome = await new Promise((resolve9, reject) => {
            let parked;
            const settle = (result, imageRemoved, programValue) => {
              resolve9(result.isError ? { isError: true, message: result.error.message } : { isError: false, value: programValue ?? result.value, content: result.content, imageRemoved });
              const agent = exec.agent;
              if (agent === void 0) return;
              const task = (async () => {
                const logged = await shapeDispatchLog({
                  exec,
                  agent,
                  subCallId,
                  name: name6,
                  isError: result.isError,
                  // The registry deep-froze this projection at result
                  // finalization; append snapshots the final copy again, so
                  // the log stays detached.
                  content: result.content
                });
                agent.session.append("tool/ptc-dispatch", {
                  rootCallId: exec.rootCallId,
                  parentCallId: exec.callId,
                  subCallId,
                  name: name6,
                  // The SIBLING parse of the dispatched value: byte-identical JSON,
                  // but a separate object — a tool mutating its args cannot desync
                  // this record from what it actually received.
                  arguments: normalized.logged,
                  isError: result.isError,
                  ...result.error?.info === void 0 ? {} : { error: result.error.info },
                  content: logged,
                  ...result.meta === void 0 ? {} : { meta: result.meta }
                });
              })().finally(() => {
                logWork.delete(task);
              });
              logWork.add(task);
            };
            pendingQueue.push({
              flight: Promise.resolve(),
              settled: false,
              // Re-read per driver pass against the same agent view the SDK
              // declared; fail-closed exclusive when undeclared/invalid.
              classify: () => executor.executionMode(input2).kind,
              abandon: () => {
                reject(new Error(`${toolName} run is over (${String(runController.signal.reason)}); ${name6} tool call abandoned`));
              },
              async start() {
                exec.agent?.session.append("tool/ptc-dispatch-start", {
                  rootCallId: exec.rootCallId,
                  parentCallId: exec.callId,
                  subCallId,
                  name: name6,
                  arguments: normalized.logged
                });
                const prepared = await executor.prepare(input2);
                if (prepared.kind === "dispatch") {
                  this.flight = dispatchScope.run(controller, () => executor.dispatch(prepared.exec)).then((dispatchOutcome) => {
                    parked = { kind: dispatchOutcome.kind, exec: prepared.exec, result: dispatchOutcome.result };
                    this.settled = true;
                  });
                  return;
                }
                parked = { kind: prepared.kind, exec: prepared.exec, result: prepared.result };
                this.settled = true;
              },
              async commit() {
                if (parked === void 0) return;
                const result = await executor.complete(parked.exec, parked);
                const images = result.content.filter((block) => block.type === "image");
                let programValue;
                if (!usesProgramImage && !result.isError && images.length > 0) {
                  try {
                    programValue = substituteProgramImages(result.value, images, readableImage);
                  } catch (error) {
                    logger.warn(`tools: ${name6} result images stay in model context: ${errorMessage(error)}`);
                  }
                }
                const unboundImages = !usesProgramImage && !result.isError && images.length > 0 && programValue === void 0;
                if (workspaceSwitch === controller || unboundImages) {
                  exec.deferContext(createUserMessage({
                    content: result.content,
                    source: { kind: "ptc-mode" }
                  }));
                }
                for (const context of result.additionalContexts ?? []) {
                  exec.deferContext(context);
                }
                if (result.concludesTurn) exec.concludeTurn();
                settle(result, parked.result.content.some((block) => block.type === "image") && images.length === 0, programValue);
                while (logWork.size > maxParallel) await Promise.race(logWork);
              }
            });
            wakeup();
            void drive();
          }).finally(() => {
            runController.signal.removeEventListener("abort", stopDispatch);
          });
          if (runOver()) {
            throw new Error(`${toolName} run is over (${String(runController.signal.reason)}); ${name6} result discarded`);
          }
          if (outcome.isError) throw new Error(outcome.message);
          if (usesProgramImage) {
            const images = outcome.content.filter((block) => block.type === "image");
            const first = images[0];
            if (first !== void 0 && images.length === 1) return programImage(first.attachment);
            if (outcome.imageRemoved) {
              throw new Error("Image output was removed by a tool output policy.\n" + extractTextContent(outcome.content, { separator: "\n" }));
            }
            if (name6 === "read_image" || images.length > 1) throw new Error("Image-producing tools must return exactly one image");
          }
          if (outcome.value !== null && typeof outcome.value === "object" && outcome.content.every((block) => block.type === "text")) {
            return new PtcInspectableValue(outcome.value, outcome.content.map((block) => block.text).join("\n"));
          }
          return outcome.value;
        };
        const binding = (schema) => {
          const execute = runBinding(schema);
          return (rawArgs, signal) => {
            if (signal === void 0) return execute(rawArgs);
            const onAbort = () => {
              runController.abort(signal.reason);
            };
            signal.addEventListener("abort", onAbort, { once: true });
            return execute(rawArgs).finally(() => {
              signal.removeEventListener("abort", onAbort);
            });
          };
        };
        const functions = /* @__PURE__ */ Object.create(null);
        const schemas = entry.bindings(exec).map((definition2) => projectToolSchema(definition2, true));
        for (const schema of schemas) {
          Object.defineProperty(functions, schema.name, { enumerable: true, value: binding(deepFreeze(schema)) });
        }
        let stateOwner;
        try {
          let result;
          try {
            stateOwner = policy2?.mode === standingPolicy?.mode ? exec.agent : void 0;
            if (stateOwner !== void 0) {
              const agent = stateOwner;
              const state2 = retainedProgram(agent, toolName, false);
              let provider = runtime;
              for (; ; ) {
                const original = provider[cordis_exports.symbols.original];
                if (original === void 0) break;
                provider = original;
              }
              if (!state2.runtimes.has(provider)) {
                agent.ctx.effect(() => () => runtime.release(agent), "PTC retained environment");
                agent.ctx.on("session/event", (session, event) => {
                  if (session !== agent.session || event.type !== "workspace-root/change" || calls.isActive(session.id)) return;
                  const releasing = calls.reset(session.id, () => runtime.release(agent)).catch(() => void 0).finally(() => {
                    if (state2.releasing === releasing) delete state2.releasing;
                  });
                  state2.releasing = releasing;
                });
                state2.runtimes.add(provider);
              }
            }
            const spec = runtime.resolve({
              program: args.code,
              discardCompletion: true,
              ...stateOwner === void 0 ? {} : { stateOwner },
              bindings: [{
                global: "tools",
                functions,
                errorClass: { name: "ToolCallError", memberNameProperty: "toolName" }
              }],
              signal: runController.signal,
              ...cwd !== void 0 ? { cwd } : {},
              ...policy2 !== void 0 ? { sandboxPolicy: policy2 } : {},
              ...args.timeoutMs !== void 0 ? { timeoutMs: args.timeoutMs } : {}
            });
            maxSubCalls = spec.timeoutMs === null ? Infinity : Math.floor(spec.timeoutMs / 6e4 * maxSubCallsPerMinute);
            result = await runtime.run(spec);
          } catch (error) {
            if (error instanceof HarnessError || isCancellation(error, callSignal)) throw error;
            throw new CodeRunFailedError(`code run failed: ${errorMessage(error)}`, "CODE_RUN_FAILED", { cause: error });
          } finally {
            runController.abort(`${toolName} settled`);
            await drainDispatches();
            if (stateOwner !== void 0 && callSignal.reason instanceof WorkspaceRootChanged) {
              await runtime.release(stateOwner);
            }
          }
          const logs = result.output.flatMap((block) => block.type === "text" ? [block.text] : []);
          const hasImages = result.output.some((block) => block.type === "image");
          if (result.error) {
            const limitError = runController.signal.reason instanceof ToolCallLimitExceededError ? runController.signal.reason : void 0;
            let failure3;
            if (result.error.kind === "abort" && exec.signal.aborted && limitError === void 0) {
              const message = (runtime.retainsState ? `tool call aborted: ${result.error.message}` : "tool call aborted") + (result.outputTruncated ? "\nOutput was truncated." : "");
              failure3 = new HarnessError(message, TOOL_ABORTED);
              failure3.name = "AbortError";
            } else {
              const logsText = logs.length > 0 && !hasImages ? `
Captured output:
${logs.join("")}` : "";
              const sandboxText = result.sandbox === void 0 ? "" : `${logsText.endsWith("\n") ? "" : "\n"}File sandbox: ${result.sandbox.mode}${result.sandbox.enforcement === void 0 ? "" : `; enforcement: ${result.sandbox.enforcement}`}${result.sandbox.denied ? "; operation denied" : ""}.`;
              const detail = callSignal.reason instanceof WorkspaceRootChanged && result.error.kind === "abort" ? callSignal.reason.message : result.error.message;
              const failureText = limitError === void 0 || limitError.message === detail ? detail : `${limitError.message}
${detail}`;
              const truncation = result.outputTruncated ? "\nOutput was truncated." : "";
              failure3 = new CodeRunFailedError(`code run failed (${result.error.kind}): ${failureText}${logsText}${sandboxText}${result.sandbox?.denied ? escalationGuidance(runtime.sandboxMode) : ""}${truncation}`);
            }
            if (hasImages) inspections.set(exec, {
              failure: {
                error: { message: failure3.message, info: { name: failure3.name, code: failure3.code } },
                content: [{ type: "text", text: `Error: ${failure3.message}` }]
              },
              output: result.output
            });
            throw failure3;
          }
          const value = {
            logs,
            ...result.outputTruncated ? { outputTruncated: true } : {},
            ...result.sandbox === void 0 ? {} : { sandbox: result.sandbox }
          };
          if (hasImages) inspections.set(exec, { value, output: result.output });
          return value;
        } finally {
          callSignal.removeEventListener("abort", onOuterAbort);
        }
      };
      const policy = () => runtime.sandboxMode === void 0 ? void 0 : resolveSandboxPolicy(ctx2, exec);
      return exec.agent === void 0 || runtime.sandboxMode === void 0 && !runtime.retainsState ? run(exec.signal, policy(), exec.signal) : calls.run(exec.agent.session.id, exec.signal, policy, run);
    },
    projectContent(exec, result) {
      const selected = inspections.get(exec);
      inspections.delete(exec);
      if (selected === void 0) return void 0;
      if (result.isError) {
        if (!isDeepStrictEqual2(selected.failure, { error: result.error, content: result.content })) return void 0;
        return [...result.content, ...renderRunOutput({ logs: [] }, "", selected.output, toolName)];
      }
      if (selected.value === void 0 || !isDeepStrictEqual2(selected.value, result.value)) return void 0;
      return renderRunOutput(
        selected.value,
        escalationGuidance(entry.sandboxMode()),
        selected.output,
        toolName
      );
    },
    // The model-authored description is the call's always-visible UI label
    // (the bash `description` precedent); the program itself rides rawInput.
    presentCall: (args) => ({
      card: "generic",
      title: args.description,
      kind: "execute",
      rawInput: args.code
    })
    // Deliberately no presentResult: the generic card fallback keeps this
    // title and reads durable result content without duplicating a large raw
    // result into the host view payload.
  });
  Object.defineProperty(definition, "description", {
    enumerable: true,
    get: () => {
      const runtime = getRuntime();
      const instructions = runtime.executionInstructions;
      return (entry.description ?? resolveFlavor(runtime).description) + (instructions ? ` ${instructions}` : "") + " Each program starts in the Session's current directory. Running programs keep their initial directory." + escalationGuidance(runtime.sandboxMode);
    }
  });
  Object.defineProperty(definition, "parameters", {
    enumerable: true,
    // Recompile through the same spec→schema projection defineTool used, so
    // the emitted schema always matches the validated specification.
    get: () => {
      const runtime = getRuntime();
      return parameterSchemaSpecToJsonSchema({
        code: { type: "string", required: true, description: resolveFlavor(runtime).codeDescription },
        description: { type: "string", required: true, description: RUN_CODE_DESCRIPTION_PARAM_DESCRIPTION },
        ...controlParameters(runtime)
      });
    }
  });
  return definition;
}

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/ts-types.ts
var IDENTIFIER2 = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
function renderKey(name6) {
  return IDENTIFIER2.test(name6) ? name6 : JSON.stringify(name6);
}
function pad(indent) {
  return "  ".repeat(indent);
}
function docLines(description, indent) {
  if (typeof description !== "string" || description.length === 0) return [];
  const collapsed = description.replace(/\s+/g, " ").trim();
  return [`${pad(indent)}/** ${collapsed.replaceAll("*/", String.raw`*\/`)} */`];
}
function renderScalar(value) {
  return JSON.stringify(value);
}
function renderConstrainedScalar(node, type) {
  const broad = type === "integer" ? "number" : type;
  if (Object.hasOwn(node, "const")) return renderScalar(node.const);
  if (Object.hasOwn(node, "enum")) {
    return node.enum.map(renderScalar).join(" | ");
  }
  return broad;
}
function typeDocumentFrom(parts) {
  return {
    parts,
    containsUnionOrIntersection: parts.some((part) => typeof part === "string" ? part.includes("|") || part.includes("&") : part.containsUnionOrIntersection)
  };
}
function typeDocument(...parts) {
  return typeDocumentFrom(parts);
}
function flattenTypeDocument(document) {
  const chunks = [];
  const tasks = [document];
  for (let task = tasks.pop(); task !== void 0; task = tasks.pop()) {
    if (typeof task === "string") {
      chunks.push(task);
      continue;
    }
    for (let index = task.parts.length - 1; index >= 0; index--) {
      const part = task.parts[index];
      if (part !== void 0) tasks.push(part);
    }
  }
  return chunks.join("");
}
function schemaRenderFrame(node, indent) {
  return { node, indent, phase: "start", children: [], childIndex: 0, childDocuments: [], entries: [] };
}
function renderSupportedSchema(schema, indent) {
  const frames = [schemaRenderFrame(schema, indent)];
  let rootDocument;
  const finish = (document) => {
    frames.pop();
    const parent = frames.at(-1);
    if (parent === void 0) rootDocument = document;
    else parent.childDocuments.push(document);
  };
  while (frames.length > 0) {
    const frame = frames.at(-1);
    if (frame === void 0) break;
    if (frame.phase === "children") {
      if (frame.childIndex < frame.children.length) {
        const child = frame.children[frame.childIndex];
        if (child === void 0) throw new Error("missing schema render child");
        frame.childIndex++;
        frames.push(schemaRenderFrame(child.node, child.indent));
        continue;
      }
      if (frame.kind === "oneOf") {
        const parts2 = [];
        for (let index = 0; index < frame.childDocuments.length; index++) {
          if (index > 0) parts2.push(" | ");
          const child = frame.childDocuments[index];
          if (child !== void 0) parts2.push(child);
        }
        finish(typeDocumentFrom(parts2));
        continue;
      }
      if (frame.kind === "array") {
        const child = frame.childDocuments[0];
        if (child === void 0) throw new Error("missing array item type");
        finish(child.containsUnionOrIntersection ? typeDocument("(", child, ")[]") : typeDocument(child, "[]"));
        continue;
      }
      const required = new Set(frame.node.required);
      const parts = ["{"];
      for (let index = 0; index < frame.entries.length; index++) {
        const entry = frame.entries[index];
        const child = frame.childDocuments[index];
        if (entry === void 0 || child === void 0) throw new Error("missing object property type");
        const [name6, prop] = entry;
        for (const line of docLines(prop.description, frame.indent + 1)) parts.push("\n", line);
        parts.push("\n", `${pad(frame.indent + 1)}${renderKey(name6)}${required.has(name6) ? "" : "?"}: `, child, ";");
      }
      parts.push("\n", `${pad(frame.indent)}}`);
      const declared = typeDocumentFrom(parts);
      finish(frame.node.additionalProperties === false ? declared : typeDocument(declared, " & Record<string, JsonValue>"));
      continue;
    }
    const node = frame.node;
    if (node.oneOf !== void 0) {
      frame.kind = "oneOf";
      frame.children = Array.from(node.oneOf, (child) => ({ node: child, indent: frame.indent }));
      frame.childIndex = 0;
      frame.childDocuments = [];
      frame.phase = "children";
      continue;
    }
    if (node.type === void 0) {
      finish(typeDocument("JsonValue"));
      continue;
    }
    switch (node.type) {
      case "string":
      case "number":
      case "integer":
      case "boolean":
      case "null":
        finish(typeDocument(renderConstrainedScalar(node, node.type)));
        break;
      case "array":
        if (node.items === void 0) {
          finish(typeDocument("JsonValue[]"));
        } else {
          frame.kind = "array";
          frame.children = [{ node: node.items, indent: frame.indent }];
          frame.childIndex = 0;
          frame.childDocuments = [];
          frame.phase = "children";
        }
        break;
      case "object": {
        const open3 = node.additionalProperties !== false;
        const entries = Object.entries(node.properties ?? {});
        if (entries.length === 0) {
          finish(typeDocument(open3 ? "Record<string, JsonValue>" : "Record<string, never>"));
        } else {
          frame.kind = "object";
          frame.entries = entries;
          frame.children = entries.map(([, child]) => ({ node: child, indent: frame.indent + 1 }));
          frame.childIndex = 0;
          frame.childDocuments = [];
          frame.phase = "children";
        }
        break;
      }
      /* v8 ignore next -- assertSupportedJsonSchema narrowed this closed type union. */
      default:
        finish(typeDocument("unknown"));
    }
  }
  return rootDocument ?? typeDocument("unknown");
}
function jsonSchemaToTs(schema, indent = 0) {
  try {
    assertSupportedJsonSchema(schema);
    return flattenTypeDocument(renderSupportedSchema(schema, indent));
  } catch {
    return "unknown";
  }
}
function renderSdkInstructions(programFormat) {
  const programDescription2 = programFormat === "function-body" ? "the body of an async TypeScript function (erasable syntax only \u2014 no `enum` or namespaces; type annotations are advisory, the code runs type-stripped)" : "the program to execute";
  return `## Writing code for run_code

\`run_code\` takes two required arguments: \`code\`, ${programDescription2}, and \`description\`, a short summary of what the program does. The declarations below are SDK bindings for this program. A declaration does not make its name a directly callable tool; only names supplied as separate tool schemas may be called directly.`;
}
function renderSdkProgramInstructions() {
  return `Inside the program:

- Call tools as \`await tools.name(args)\` \u2014 quoted access for exotic names: \`tools["my-tool"](args)\`. Every call resolves to its declared value, which may be an Image. Tool arguments must be lossless JSON.
- A FAILED tool call rejects with \`ToolCallError\`, whose \`toolName\` identifies the failed tool and whose \`message\` is human-readable \u2014 \`try/catch\` it to handle and continue.
- Independent read-only calls MAY overlap under \`Promise.all\` (safe calls run concurrently; mutating calls run alone, in submission order). Sequence dependent work with \`await\`.
- Show selected values and images with \`inspect(...values)\`; every other intermediate result stays out of the conversation, so extract just what you need.
- Inspecting a tool result directly shows the text that tool call returns; for example, \`inspect(await tools.read({ file_path: 'README.md' }))\` prints its line-numbered content.

Program-only SDK bindings:`;
}
function acceptsExampleString(schema, value) {
  return schema?.type === "string" && (schema.const === void 0 || schema.const === value) && (schema.enum === void 0 || schema.enum.includes(value));
}
function renderBashExample(schemas) {
  const bash = schemas.find((schema) => schema.name === "bash");
  if (bash === void 0) return "";
  const parameters = bash.parameters;
  if (parameters.type !== "object") return "";
  const required = parameters.required ?? [];
  if (required.some((name6) => name6 !== "command" && name6 !== "description")) return "";
  if (!acceptsExampleString(parameters.properties?.command, "pwd")) return "";
  const needsDescription = required.includes("description");
  if (needsDescription && !acceptsExampleString(parameters.properties?.description, "Show current directory")) return "";
  const description = needsDescription ? "description: 'Show current directory', " : "";
  const program2 = `inspect(await tools.bash({ ${description}command: 'pwd' }))`;
  return ` When no separate \`bash\` schema is supplied, invoke a declared \`bash\` binding inside \`run_code\`:

\`run_code({ code: "${program2}", description: "Show current directory" })\``;
}
function renderToolsSdk(schemas, programFormat = "function-body") {
  const sorted = [...schemas].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  const argsMembers = [];
  const outputMembers = [];
  for (const schema of sorted) {
    argsMembers.push(...docLines(schema.description, 1));
    argsMembers.push(`${pad(1)}${renderKey(schema.name)}: ${jsonSchemaToTs(schema.parameters, 1)};`);
    const output = schema.name === "read_image" ? "Image" : `${schema.name === "cua" ? "Image | " : ""}${jsonSchemaToTs(schema.output, 1)}`;
    outputMembers.push(`${pad(1)}${renderKey(schema.name)}: ${output};`);
  }
  const argsMap = `interface ToolArgsMap {${argsMembers.length > 0 ? `
${argsMembers.join("\n")}
` : ""}}`;
  const outputMap = `interface ToolOutputMap {${outputMembers.length > 0 ? `
${outputMembers.join("\n")}
` : ""}}`;
  const declaration = [
    "declare class Image { private constructor(); readonly attachmentId: string; readonly path: string; readonly width: number; readonly height: number; }",
    "declare function inspect(...values: unknown[]): void;",
    argsMap,
    outputMap,
    "type ToolName = keyof ToolOutputMap",
    ["declare class ToolCallError extends Error {", '  readonly name: "ToolCallError";', "  readonly toolName: ToolName;", "}"].join("\n"),
    ["declare const tools: {", "  [K in ToolName]: (args: ToolArgsMap[K]) => Promise<ToolOutputMap[K]>;", "}"].join("\n")
  ].join("\n\n");
  const jsonValue2 = "type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }";
  const instructions = renderSdkInstructions(programFormat);
  const programInstructions = renderSdkProgramInstructions();
  return `${instructions}${renderBashExample(sorted)}

${programInstructions}

\`\`\`ts
${jsonValue2}

${declaration}
\`\`\``;
}

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/config.ts
import z13 from "@deepseek-ai/schemastery";
var Config2 = z13.object({
  maxSubCallsPerMinute: z13.natural().min(1).default(1024),
  maxParallelSubCalls: z13.natural().min(1).default(10)
});

// third_party/dsh-cua/packages/core/tool-registry-ptc/src/index.ts
var PTC_ONLY_INSTRUCTION = `\`${RUN_CODE_NAME}\` is the only tool you can call directly \u2014 a tool call naming any other tool fails. Reach every tool the SDK declares below from inside the program.`;
var offersBinding = /* @__PURE__ */ Symbol("PTC SDK binding lookup");
var PtcToolRegistry = class {
  /**
   * @param ctx - owning context: policy events, runtime and working-directory lookup, and program cleanup on disposal.
   * @param options - entry name, optional description and fixed runtime, and program call limits.
   * @throws Error when the limits are invalid.
   * @throws ToolContextUnavailableError when a fixed runtime is not TypeScript.
   */
  constructor(ctx2, options) {
    this.ctx = ctx2;
    this.options = options;
    const runtime = options.runtime === void 0 ? void 0 : requireRuntimeLanguage(options.runtime);
    const config2 = Config2(options.config ?? {});
    const name6 = options.name;
    this.bindingEntries = new ToolEntries(`PTC registry "${name6}"`);
    this.calls = new PtcCalls(ctx2);
    this.pipeline = new ToolExecutionPipeline(ctx2, {
      get: (called, scope2, toolStep) => this.binding(called, scope2, toolStep)
    });
    this.entry = createRunCodeTransport(ctx2, this.pipeline, config2, this.calls, {
      name: name6,
      ...options.description === void 0 ? {} : { description: options.description },
      ...options.host === void 0 ? {} : { host: options.host },
      runtime: runtime === void 0 ? () => requirePtcRuntime(ctx2) : () => runtime,
      sandboxMode: () => (runtime ?? ctx2.get("ptcRuntime"))?.sandboxMode,
      bindings: (exec) => this.bindings(exec.agent, exec.toolStep),
      visible: (agent) => ctx2.tools.getAll(agent).some((root) => root === this.entry || root[offersBinding]?.(this.entry, agent) === true)
    });
    this.entry[offersBinding] = (definition, agent) => this.bindingEntries.get(definition.name, agent) === definition;
  }
  ctx;
  options;
  /** Program call allowance and concurrency, shared by root and included registries. */
  static Config = Config2;
  bindingEntries;
  stepBindings = /* @__PURE__ */ new WeakMap();
  pipeline;
  calls;
  entry;
  /**
   * Add one program binding.
   * @param tool - definition programs call as `tools.<name>`.
   * @returns the disposer that removes this binding.
   */
  register(tool) {
    return this.bindingEntries.register(tool);
  }
  /**
   * Bind another registry's entries in programs. As a root, the registry
   * receives the registrations its scope sees from `ctx.tools.setRoot()`.
   * @param registry - live source of bindings.
   * @returns the disposer that removes this inclusion.
   */
  include(registry) {
    return this.bindingEntries.include(registry);
  }
  get(name6) {
    return name6 === this.entry.name ? this.entry : void 0;
  }
  getAll() {
    return [this.entry];
  }
  /**
   * List the bindings programs receive. With a model step, the first query
   * pins the step's bindings, so its declarations and program calls agree.
   * @param scope - viewing scope without a model step.
   * @param toolStep - model step whose Agent views the bindings.
   * @returns binding definitions in registration order, then inclusion order.
   * @throws ToolCompositionError when a binding name has several definitions or an inclusion cycles.
   */
  bindings(scope2, toolStep) {
    return toolStep === void 0 ? this.bindingEntries.resolveAll(scope2) : [...this.declaredBindings(toolStep).values()];
  }
  /**
   * Test whether a model step declares this registry's program entry, or an
   * entry an execution host registry derived from it.
   * @param toolStep - assembled step, or undefined outside a model step.
   * @returns whether prompt guidance for this entry applies.
   */
  declaredBy(toolStep) {
    return toolStep?.declarations.some((declared) => derivesFrom(declared, this.entry)) === true;
  }
  /**
   * Render TypeScript declarations for the bindings a step's programs call.
   * @param toolStep - model step that declares this registry's entry.
   * @returns the SDK section text.
   * @throws ToolContextUnavailableError when no TypeScript runtime is available.
   */
  renderSdk(toolStep) {
    const runtime = this.options.runtime ?? requirePtcRuntime(this.ctx);
    return renderToolsSdk(this.bindings(toolStep.agent, toolStep).map((definition) => ({
      ...projectToolSchema(definition, false),
      output: definition.output.schema
    })), runtime.programFormat);
  }
  /**
   * Clear one Agent's retained environment without executing program code.
   * @param agent - Exact owner supplied to program executions.
   * @returns After process and nested-call cleanup.
   * @throws Error if no supported runtime is available, without changing admission.
   * @throws CodeResetFailedError if the runtime does not retain state, without changing admission;
   * or if cleanup fails, blocking programs until a reset retry succeeds.
   */
  async reset(agent) {
    const runtime = this.options.runtime ?? requirePtcRuntime(this.ctx);
    if (!runtime.retainsState) throw new CodeResetFailedError("The PTC runtime does not retain an environment");
    try {
      await this.calls.reset(agent.session.id, () => runtime.release(agent));
    } catch (error) {
      throw new CodeResetFailedError(`Program environment reset failed: ${errorMessage(error)}. State may not be cleared; retry the host reset before running more code.`);
    }
  }
  /**
   * Select this registry as the root of the scope it was constructed in. It
   * binds every tool registered for the scope's Agents and declares them in
   * the system prompt of each step that declares its entry. The registry keeps
   * those registrations after the root unloads, so accepted batches settle
   * their programs' calls.
   * @returns the disposer that removes the root selection and its prompt sections.
   * @throws Error when the scope already has a live root, before any contribution.
   */
  mountRoot() {
    const { ctx: ctx2 } = this;
    const registry = this;
    return ctx2.effect(function* () {
      yield ctx2.tools.setRoot(registry);
      yield ctx2.systemPrompt.section({
        name: "tools:ptc-only",
        order: ctx2.systemPrompt.getSectionOrder("PTC_ONLY"),
        interpolate: false,
        text: ({ toolStep }) => registry.declaredBy(toolStep) ? PTC_ONLY_INSTRUCTION : ""
      });
      yield ctx2.systemPrompt.section({
        name: "tools:sdk",
        order: ctx2.systemPrompt.getSectionOrder("TOOLS_SDK"),
        interpolate: false,
        text: ({ toolStep }) => toolStep !== void 0 && registry.declaredBy(toolStep) ? registry.renderSdk(toolStep) : ""
      });
    }, "ptc-tool-registry.root");
  }
  binding(name6, scope2, toolStep) {
    const current = this.bindingEntries.get(name6, scope2);
    if (current === void 0 || toolStep === void 0) return current;
    return this.declaredBindings(toolStep).get(name6) === current ? current : void 0;
  }
  declaredBindings(toolStep) {
    let declared = this.stepBindings.get(toolStep);
    if (declared === void 0) {
      declared = new Map(this.bindingEntries.resolveAll(toolStep.agent).map((definition) => [definition.name, definition]));
      this.stepBindings.set(toolStep, declared);
    }
    return declared;
  }
};
function derivesFrom(entry, definition) {
  for (let current = entry; current !== void 0; current = current.origin) {
    if (current === definition) return true;
  }
  return false;
}

// third_party/dsh-cua/packages/computer-use/cua/src/config.ts
var runtimeFields = {
  ...src_default4.Config.dict,
  executionMode: Schema.never().hidden(),
  scriptPersistence: Schema.never().hidden(),
  disableNodeApi: Schema.never().hidden()
};
var CuaStandaloneRunCodeConfig = Schema.object({
  runtime: Schema.object(runtimeFields).default({}),
  executor: PtcToolRegistry.Config.default({})
});
var CuaScreenshotTargetConfig = Schema.object({
  longEdge: Schema.number().step(1).min(1).max(16384).required(),
  maxBytes: Schema.number().step(1).min(1024).required()
});
var CuaConfigFields = {
  blockSystemInput: Schema.boolean(),
  requireSystemInputApproval: Schema.boolean().default(true),
  agentPreset: Schema.union([Schema.string().min(1), Schema.const(false)]).default("ptc"),
  offerSkill: Schema.boolean().default(false),
  standaloneRunCode: CuaStandaloneRunCodeConfig.default({}),
  screenshotTarget: Schema.union([CuaScreenshotTargetConfig, Schema.const(void 0)]),
  allowedApps: Schema.array(Schema.object({
    id: Schema.string().pattern(/^[a-f0-9]{64}$/).required(),
    name: Schema.string().required(),
    executablePath: Schema.string().min(1),
    iconPath: Schema.string().min(1)
  })).default([]),
  helperPath: Schema.string(),
  buildTimeoutMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(3e5),
  timeoutMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(3e4),
  connectTimeoutMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(5e3),
  screenshotTimeoutMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(5e3),
  axTimeoutMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(3e3),
  maxAppMatches: Schema.number().step(1).min(1).max(1e3).default(20),
  maxClipboardBytes: Schema.number().step(1).min(1024).default(32 * 1024 * 1024),
  pasteReadTimeoutMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(1e3),
  maxRequestBytes: Schema.number().step(1).min(1024).default(1024 * 1024),
  dragDurationMs: Schema.number().step(1).min(1).max(5e3).default(400),
  maxClickHoldMs: Schema.number().step(1).min(0).max(2 ** 31 - 1).default(5e3),
  dragSteps: Schema.number().step(1).min(1).max(240).default(20),
  maxResponseBytes: Schema.number().step(1).min(1024).default(32 * 1024 * 1024),
  textEventIntervalMs: Schema.number().min(0).max(1e3).default(0.25),
  graceMs: Schema.number().step(1).min(1).max(2 ** 31 - 1).default(3e3),
  maxElements: Schema.number().step(1).min(1).max(1e4).default(2e3),
  maxDepth: Schema.number().step(1).min(1).max(100).default(25)
};

// third_party/dsh-cua/packages/computer-use/cua/src/tool-registration.ts
var programDescription = "Run a TypeScript program to observe and operate desktop applications. The global cua object is ready to use; retain application and window objects across calls. Call other session tools directly outside cua_run_code. Use inspect(...values) to display selected text and images.";
function fixedScreenshotTarget(configured, image) {
  return {
    ...longEdgeDimensions(image.width, image.height, configured.longEdge),
    maxImageBytes: configured.maxBytes,
    imageTargetBytes: configured.maxBytes
  };
}
function installCuaTools(ctx2, config2, tool, guidance, programGuidance, releaseInputs) {
  const ptcBridgeUrl = JSON.stringify(new URL("../lib/bridge.js", import.meta.url).href);
  const programBridgeUrl = JSON.stringify(new URL("./cua-bridge.mjs", import.meta.url).href);
  const prompt = { retirement: "The CUA instructions no longer apply.", name: CUA_PROMPT_SECTION_NAME, order: ctx2.systemPrompt.getSectionOrder("TOOL_COMPUTER_USE") };
  const rawPrompt = { ...prompt, text: () => {
    const runtime = ctx2.get("ptcRuntime");
    if (runtime === void 0) return guidance;
    return `${guidance}

${runtime.retainsState ? "In persistent PTC, use the host-provided bridge initialization once and retain the returned objects; cua comes from that bridge and is not a preinstalled global." : "If using per-call PTC, include the bridge initialization at the start of every program before using cua; variables and objects do not persist between calls."}

${runtime.retainsState ? "Persistent" : "Per-call"} PTC initialization:

\`\`\`ts
var { connectCua } = await import(${ptcBridgeUrl});
var cua = connectCua(() => tools.cua);
\`\`\``;
  } };
  const register = (scope2, source, instructions) => {
    const removeTool = source instanceof PtcToolRegistry ? scope2.tools.include(source) : scope2.tools.register(source);
    let removePrompt;
    try {
      removePrompt = scope2.systemPrompt.section(instructions);
    } catch (error) {
      removeTool();
      throw error;
    }
    return () => {
      try {
        removePrompt();
      } finally {
        removeTool();
      }
    };
  };
  if (config2.agentPreset === false) return register(ctx2, tool, rawPrompt);
  return ctx2.inject(["tools", "agents", "systemPrompt"], (base) => {
    const scopes = /* @__PURE__ */ new Map();
    let program2;
    let programs;
    let closing = false;
    const modeOf = (agent) => base.get("agentPresets")?.composedPreset(agent.ctx) === config2.agentPreset ? "raw" : "program";
    const sync = (agent) => {
      const mode = modeOf(agent);
      const source = mode === "raw" ? tool : program2;
      let entry = scopes.get(agent);
      if (entry?.current?.source === source) return;
      if (entry?.current !== void 0) {
        entry.current.remove();
        delete entry.current;
      }
      if (source === void 0) return;
      if (entry === void 0) {
        const scope2 = createScope(agent.ctx, agent);
        entry = { scope: scope2 };
        scopes.set(agent, entry);
        scope2.ctx.effect(() => () => {
          scopes.delete(agent);
        }, "cua.agent-tools");
      }
      const remove = register(
        entry.scope.ctx,
        source,
        mode === "raw" ? rawPrompt : { ...prompt, text: programGuidance }
      );
      entry.current = { source, remove };
    };
    const syncAll = () => {
      for (const agent of base.agents.list()) sync(agent);
    };
    const resync = (agent) => {
      try {
        sync(agent);
      } catch (error) {
        base.logger.warn(`CUA tool scope update failed: ${String(error)}`);
      }
    };
    const resyncAll = () => {
      for (const agent of base.agents.list()) resync(agent);
    };
    base.effect(function* () {
      yield async () => {
        await Promise.all([...scopes.values()].map(({ scope: scope2 }) => scope2.dispose()));
      };
      const runtimeCtx = base.isolate("ptcRuntime");
      const runtime = runtimeCtx.plugin(src_default4, {
        ...config2.standaloneRunCode.runtime,
        executionMode: "persistent-in-memory",
        scriptPersistence: false
      });
      yield runtime.dispose;
      const initializer = runtimeCtx.plugin({
        name: "cua-program-initializer",
        inject: ["ptcRuntime"],
        apply(owner) {
          owner.effect(function* () {
            yield owner.ptcRuntime.registerEnvironmentInitializer(
              `globalThis.cua = (await import(${programBridgeUrl})).connectCua(() => tools.cua);`
            );
            const child = owner.plugin({
              name: "cua-program-tools",
              inject: ["ptcRuntime", "tools", "workingDirectory"],
              apply(consumer) {
                const registry = new PtcToolRegistry(consumer, {
                  name: "cua_run_code",
                  description: programDescription,
                  runtime: consumer.ptcRuntime,
                  config: config2.standaloneRunCode.executor
                });
                consumer.effect(() => registry.register(tool), "cua.program-binding");
                consumer.provide("cuaPrograms", {
                  release: async (agent) => {
                    try {
                      await consumer.ptcRuntime.release(agent);
                    } catch (error) {
                      try {
                        await releaseInputs(agent);
                      } catch (cleanup) {
                        throw new AggregateError([error, cleanup], `Environment release failed: ${String(error)}. Held-input cleanup failed: ${String(cleanup)}`);
                      }
                      throw error;
                    }
                    await releaseInputs(agent);
                  },
                  releaseInputs,
                  screenshotRequestTarget: (image) => config2.screenshotTarget === void 0 ? void 0 : fixedScreenshotTarget(config2.screenshotTarget, image)
                });
                consumer.effect(function* () {
                  yield () => {
                    if (program2 !== registry) return;
                    program2 = void 0;
                    syncAll();
                  };
                  program2 = registry;
                  syncAll();
                }, "cua.program-publication");
              }
            });
            programs = child;
            yield () => {
              programs = void 0;
            };
            yield child.dispose;
          }, "cua.environment-initializer");
        }
      });
      yield initializer.dispose;
      yield base.on("agent/created", async ({ agent }) => {
        if (closing) return;
        if (modeOf(agent) === "program") {
          if (runtime.uid !== null) await runtime.await();
          await initializer.await();
          await programs?.await();
          if (closing) return;
          if (modeOf(agent) === "program" && program2 === void 0) {
            throw new Error("CUA program tool is unavailable; restore its private runtime and workingDirectory services, or reload the provider");
          }
        }
        sync(agent);
      });
      yield base.on("agent-preset/selected", (id) => {
        const agent = base.agents.get(id);
        if (agent !== void 0) resync(agent);
      });
      yield base.inject(["agentPresets"], (registry) => {
        registry.effect(() => () => {
          if (!closing) resyncAll();
        }, "cua.preset-registry");
        resyncAll();
      }).dispose;
      yield () => {
        closing = true;
        program2 = void 0;
        for (const entry of scopes.values()) {
          entry.current?.remove();
          delete entry.current;
        }
      };
      syncAll();
    }, "cua.program-runtime");
  }).dispose;
}

// third_party/dsh-cua/packages/computer-use/cua/src/coordinates.ts
import { z as z14 } from "zod";
var CuaCoordinates = class {
  applications = /* @__PURE__ */ new Map();
  /**
   * Invalidate screenshot mappings when a window closes or changes size.
   * @param appHandle - native application selection.
   * @param windows - freshly observed windows.
   * @param windowId - selected window for a scoped observation; omission means a complete application inventory.
   */
  observe(appHandle, windows, windowId2) {
    const previous = this.applications.get(appHandle);
    const current = new Map(windowId2 === void 0 ? [] : previous);
    if (windowId2 !== void 0 && !windows.some((window2) => window2.windowId === windowId2)) current.delete(windowId2);
    for (const window2 of windows) {
      const { width, height } = window2.bounds;
      const old = previous?.get(window2.windowId);
      current.set(window2.windowId, old?.width === width && old.height === height ? old : { width, height });
    }
    this.applications.set(appHandle, current);
  }
  /**
   * Bind the exact image delivered to the model to its native window size.
   * @param appHandle - native application selection.
   * @param windowId - selected native window.
   * @param bounds - capture-time window size in the provider’s native units.
   * @param image - encoded model-request image dimensions.
   */
  screenshot(appHandle, windowId2, bounds2, image) {
    let frames = this.applications.get(appHandle);
    if (!frames) {
      frames = /* @__PURE__ */ new Map();
      this.applications.set(appHandle, frames);
    }
    frames.set(windowId2, { width: bounds2.width, height: bounds2.height, image: { width: image.width, height: image.height } });
  }
  /**
   * Convert admitted coordinate arguments once, before native dispatch.
   * @param request - model request already checked by the operation schema.
   * @returns native parameters with Host-only coordinate options removed.
   */
  parameters(request) {
    const params = request.params;
    const native = z14.record(z14.string(), z14.json()).parse(params);
    if (!("x" in params) && !("fromX" in params)) return native;
    const frame = this.applications.get(params.appHandle)?.get(params.windowId);
    if (!frame || frame.width <= 0 || frame.height <= 0) throw new NativeError("STALE_SNAPSHOT", "Read fresh window state before coordinate input");
    const relative3 = params.relative === true;
    if (!relative3 && !frame.image) throw new NativeError("SCREENSHOT_REQUIRED", "Take a fresh screenshot before using absolute pixel coordinates");
    const convert = (value, axis) => {
      const pixels = frame.image?.[axis] ?? frame[axis];
      if (relative3) return Math.min(value / 1e3 * frame[axis], Math.max(0, frame[axis] - 1));
      if (value >= pixels) throw new NativeError("INVALID_ARGUMENT", "Coordinate is outside the latest screenshot");
      return value * frame[axis] / pixels;
    };
    delete native.relative;
    if ("x" in params) {
      native.x = convert(params.x, "width");
      native.y = convert(params.y, "height");
    } else {
      native.fromX = convert(params.fromX, "width");
      native.fromY = convert(params.fromY, "height");
      native.toX = convert(params.toX, "width");
      native.toY = convert(params.toY, "height");
    }
    return native;
  }
};

// third_party/dsh-cua/packages/computer-use/cua/src/native-observation.ts
import { z as z15 } from "zod";
var NativeWindows = WindowsResult.element.extend({ cacheOnly: z15.literal(true).optional() }).array();
var NativeState = StateResult.extend({ windows: NativeWindows });
function observeNativeWindows(request, result, coordinates) {
  const appHandle = request.params.appHandle;
  function observe(windows, selected) {
    coordinates.observe(appHandle, windows, selected);
    return windows.flatMap(({ cacheOnly, ...window2 }) => !cacheOnly || window2.windowId === selected ? [window2] : []);
  }
  if (request.method === "listWindows") return observe(NativeWindows.parse(result));
  const state2 = NativeState.parse(result);
  if (state2.appHandle !== appHandle || state2.windowId !== (request.params.windowId ?? null)) {
    throw new NativeError("NATIVE_PROTOCOL", "Native observation belongs to another application or window");
  }
  return { ...state2, windows: observe(state2.windows, request.params.windowId) };
}

// third_party/dsh-cua/packages/computer-use/cua/src/index.ts
var CuaConfig = Schema2.object(CuaConfigFields);
function executionAgent(execution) {
  if (!execution.agent) throw new ToolContextUnavailableError("dsh-cua requires an agent-owned execution");
  return execution.agent;
}
function requestViolation(issue, base = []) {
  const path2 = [...base, ...issue.path];
  const field = path2.length > 0 ? path2.map(String).join(".") : "arguments";
  if (issue.code !== "invalid_union" || issue.errors.length === 0) return `${field}: ${issue.message}`;
  const forms = issue.errors.map((form) => `(${form.map((nested) => requestViolation(nested, path2)).join("; ")})`);
  return `${field}: matches none of the accepted forms: ${forms.join(" or ")}`;
}
function parseRequest(schema, args) {
  const parsed = schema.safeParse(args);
  if (!parsed.success) throw new ToolArgsError(parsed.error.issues.map((issue) => requestViolation(issue)));
  return parsed.data;
}
function keyboardInput(method, params) {
  if ((method === "typeText" || method === "paste") && "text" in params) return { type: "text", text: params.text };
  if (method === "pressKey" && "key" in params) {
    return { type: "key", key: params.key, modifiers: ("modifiers" in params ? params.modifiers : void 0) ?? [] };
  }
  if (method === "sendKeyEvent" && "key" in params && "direction" in params) {
    return { type: "key", key: params.key, modifiers: [], direction: params.direction };
  }
  return void 0;
}
function callerCancelled(error) {
  const cancelled = new Error(error.message, { cause: error });
  cancelled.name = "AbortError";
  return cancelled;
}
var nativeDiscoveryRows = z16.array(z16.record(z16.string(), z16.json()));
var ReportedWindow = z16.object({ windowId: z16.string().min(1).nullish() }).catchall(z16.json());
var routedInputMethods = /* @__PURE__ */ new Set(["mouseMove", "toggleMouse", "click", "drag", "pressKey", "sendKeyEvent"]);
function renderResult(args, value) {
  if (args.method !== "screenshot") return [{ type: "text", text: JSON.stringify(value) }];
  const { data: _data, mimeType: _mimeType, attachment, ...metadata } = value;
  return [{ type: "text", text: JSON.stringify(metadata) }, { type: "image", attachment }];
}
async function screenshotStore(ctx2, execution, configured) {
  const attachments = ctx2.get("attachments");
  if (!attachments) throw new ToolContextUnavailableError("CUA screenshots require an attachment store");
  if (configured !== void 0) {
    return { attachments, target: (image) => fixedScreenshotTarget(configured, image) };
  }
  const agent = execution.agent;
  const routed = agent.session.requestHeader()?.config;
  const provider = routed?.provider ?? agent.options.provider;
  const model = routed?.model ?? agent.options.model;
  const llm = ctx2.get("llm");
  if (provider === void 0 || model === void 0 || llm === void 0) {
    throw new ToolContextUnavailableError("CUA screenshot model route could not be resolved");
  }
  const info = await llm.resolveModelInfo(provider, model, execution.signal);
  execution.signal.throwIfAborted();
  if (!info.inputModalities?.includes("image")) {
    throw new NativeError("MODEL_DOES_NOT_SUPPORT_IMAGES", `CUA screenshots require model "${model}" to declare image input`);
  }
  return { attachments, target: (image) => llm.imageRequestTarget(provider, model, image) };
}
function installCua(ctx2, config2, backend) {
  const { helperPath } = backend;
  const preference = ctx2.get("cuaInputPreference");
  const blocked = () => config2.blockSystemInput ?? preference?.blocked.get() ?? true;
  const native = {
    helperPath,
    cwd: process.cwd(),
    timeoutMs: config2.timeoutMs,
    axTimeoutMs: config2.axTimeoutMs,
    connectTimeoutMs: config2.connectTimeoutMs,
    screenshotTimeoutMs: config2.screenshotTimeoutMs,
    maxRequestBytes: config2.maxRequestBytes,
    maxResponseBytes: config2.maxResponseBytes,
    graceMs: config2.graceMs,
    textEventIntervalMs: config2.textEventIntervalMs,
    maxClickHoldMs: config2.maxClickHoldMs
  };
  const access4 = installCuaAccess(ctx2, {
    systemInputBlocked: backend.capabilities.systemInput ? blocked : void 0,
    systemInputEntry: config2.blockSystemInput === void 0 ? preference?.entry ?? ctx2.fiber.entry : preference ? void 0 : ctx2.fiber.entry,
    native,
    createChannel: backend.createChannel,
    permissionParameters: backend.permissionParameters,
    store: new CuaPermissionStore(ctx2, config2.allowedApps.map((grant) => ({ ...grant, id: grant.id })), config2.timeoutMs)
  });
  ctx2.effect(function* () {
    yield ctx2.computerUse.register(brandString("dsh-cua"));
    yield async () => {
      try {
        await access4.dispose();
      } finally {
        try {
          await backend.disposeNative?.();
        } catch (error) {
          ctx2.logger.error(new AggregateError([error], "dsh-cua helper cleanup failed"));
        }
      }
    };
    if (preference && config2.blockSystemInput === void 0 && backend.capabilities.systemInput) {
      const runtime = ctx2.plugin((scope2, inputBlocked) => {
        installCuaRuntime(scope2, config2, backend, native, access4, !inputBlocked);
      }, blocked());
      yield runtime.dispose;
      yield preference.onChange(() => {
        void runtime.update(blocked(), true);
      });
    } else {
      yield installCuaRuntime(ctx2, config2, backend, native, access4, backend.capabilities.systemInput === true && !blocked());
    }
  }, "dsh-cua.provider");
  if (config2.offerSkill) ctx2.inject(["skills"], registerComputerUseSkill);
  return native;
}
function installCuaRuntime(ctx2, config2, backend, native, access4, systemInput) {
  const heldInputs2 = backend.heldInputState ? new CuaHeldInputs(ctx2) : void 0;
  const systemInputControl = systemInput ? new SystemInputControl(ctx2, config2.requireSystemInputApproval) : void 0;
  const requestSchema2 = systemInput ? SystemInputRequest : Request;
  const formatGuidance = (text3) => {
    const inputGuidance = heldInputs2 ? withHeldInputGuidance(text3) : text3;
    const instructions = systemInput ? withSystemInputGuidance(inputGuidance) : inputGuidance;
    return `${instructions}

Accessibility tree defaults: maxElements=${config2.maxElements}, maxDepth=${config2.maxDepth}.

Maximum click holdMs: ${config2.maxClickHoldMs} ms.`;
  };
  const guidance = formatGuidance(backend.getGuidance("raw", systemInput));
  const programGuidance = formatGuidance(backend.getGuidance("standalone", systemInput));
  const clients = /* @__PURE__ */ new Map();
  const lifetime2 = new AbortController();
  const pending = /* @__PURE__ */ new Map();
  const ownerCleanups = /* @__PURE__ */ new Map();
  const closedOwners = /* @__PURE__ */ new WeakSet();
  function retire(agent, client2) {
    if (clients.get(agent)?.nativeClient !== client2) return;
    clients.delete(agent);
    access4.forget(agent);
  }
  function ownerFor(agent) {
    if (closedOwners.has(agent) || ctx2.agents.get(agent.id) !== agent) throw new ToolContextUnavailableError("dsh-cua agent has been disposed");
    const existing = ownerCleanups.get(agent);
    if (existing) return existing;
    const controller = new AbortController();
    let closing;
    const close = () => {
      closedOwners.add(agent);
      controller.abort();
      return closing ??= Promise.resolve().then(async () => {
        try {
          await clients.get(agent)?.nativeClient.dispose();
        } finally {
          await Promise.allSettled([...pending].filter(([, owner2]) => owner2 === agent).map(([task]) => task));
          clients.delete(agent);
          access4.forget(agent);
          ownerCleanups.delete(agent);
        }
      });
    };
    const release2 = agent.ctx.effect(() => close, "dsh-cua.agent");
    const owner = { close, release: release2, signal: controller.signal };
    ownerCleanups.set(agent, owner);
    return owner;
  }
  return ctx2.effect(function* () {
    if (heldInputs2) yield* heldInputs2.install();
    yield async () => {
      lifetime2.abort();
      await Promise.allSettled(pending.keys());
      const owners = [...ownerCleanups.values()];
      const results = await Promise.allSettled(owners.map((owner) => owner.close()));
      const releases = await Promise.allSettled(owners.map((owner) => owner.release()));
      const errors = [];
      for (const result of [...results, ...releases]) if (result.status === "rejected") errors.push(result.reason);
      if (errors.length > 0) ctx2.logger.error(new AggregateError(errors, "dsh-cua helper cleanup failed"));
    };
    const submit = async (execution, method, params, nativeParams, signal, useSystemInput) => {
      signal.throwIfAborted();
      const client2 = execution.nativeClient;
      const sessionId = execution.agent.id;
      const application2 = "appHandle" in params ? access4.selectedApplication(client2, params.appHandle) : void 0;
      const windowId2 = "windowId" in params ? params.windowId : void 0;
      const finished = Promise.withResolvers();
      let reported = {};
      const submitted = {
        sessionId,
        method,
        finished: finished.promise,
        ...application2 && { target: { appId: application2.id, appName: application2.name, ...windowId2 !== void 0 && { windowId: windowId2 } } },
        ...useSystemInput !== void 0 && { useSystemInput }
      };
      try {
        ctx2.emit("cua/operation-submit", submitted);
      } catch (error) {
        ctx2.logger.warn("cua/operation-submit listener failed: %s", error);
      }
      const observePrepare = async ({ pointer: pointer2 }) => {
        const input2 = pointer2 ? { type: "pointer", ...pointer2 } : keyboardInput(method, params);
        try {
          await ctx2.parallel("cua/operation-prepare", { sessionId, method, ...windowId2 !== void 0 && { windowId: windowId2 }, ...input2 && { input: input2 } });
        } catch (error) {
          ctx2.logger.warn("cua/operation-prepare listener failed: %s", error);
        }
      };
      const observed = ctx2.events.dispatch("parallel", ["cua/operation-prepare"]).length ? observePrepare : void 0;
      try {
        const result = await client2.request(method, nativeParams, signal, execution.callId, observed);
        if (method !== "activate" && method !== "show") return result;
        const reply = ReportedWindow.safeParse(result);
        if (!reply.success) return result;
        const { windowId: windowId3, ...action } = reply.data;
        if (windowId3) reported = { windowId: windowId3 };
        return method === "activate" ? action : result;
      } finally {
        finished.resolve(reported);
      }
    };
    const callNative = async (request, execution, useSystemInput, followsPress = false) => {
      const { method, params: parsedParams } = request;
      const params = execution.coordinates.parameters(request);
      const agent = execution.agent;
      const signal = execution.signal;
      signal.throwIfAborted();
      const client2 = execution.nativeClient;
      if (method !== "mouseMove" && !useSystemInput) delete params.useSystemInput;
      else if (useSystemInput !== void 0) params.useSystemInput = useSystemInput;
      if (heldInputs2 && (method === "sendKeyEvent" || method === "toggleMouse") && params.direction === "down") {
        const owner = await heldInputs2.ready(agent);
        owner.track(client2, ctx2.agents.turnBoundaryOf(agent.session).openTurnStartSeq !== null);
      }
      const nativeParams = method === "findApps" ? { ...params, maxAppMatches: config2.maxAppMatches } : method === "paste" ? {
        ...params,
        maxClipboardBytes: config2.maxClipboardBytes,
        pasteReadTimeoutMs: config2.pasteReadTimeoutMs,
        maxElements: config2.maxElements,
        maxDepth: config2.maxDepth
      } : method === "getState" ? { maxElements: config2.maxElements, maxDepth: config2.maxDepth, ...params } : method === "drag" ? { ...params, durationMs: config2.dragDurationMs, steps: config2.dragSteps } : params;
      const inputRoute = routedInputMethods.has(method) && !followsPress ? useSystemInput === true : void 0;
      const requestNative = () => submit(execution, method, parsedParams, nativeParams, signal, inputRoute);
      const confirmRead = (request.method === "getState" || request.method === "screenshot") && request.params.windowId ? backend.windowRead?.({
        agent,
        client: client2,
        access: access4,
        appHandle: request.params.appHandle,
        windowId: request.params.windowId
      }) : void 0;
      if (method === "screenshot") {
        const { attachments, target: target2 } = await screenshotStore(ctx2, execution, config2.screenshotTarget);
        const reply = await requestNative();
        const screenshot = NativeScreenshotResult.parse(reply);
        if (screenshot.windowId !== parsedParams.windowId) throw new NativeError("NATIVE_PROTOCOL", "Native screenshot belongs to another window");
        signal.throwIfAborted();
        const stage = async (name6, operation2) => {
          try {
            return await operation2();
          } catch (error) {
            signal.throwIfAborted();
            const code = attachments.isAttachmentError(error) ? error.code : "SCREENSHOT_IMAGE_FAILED";
            const summary = error instanceof Error ? error.message.slice(0, 300) : "Image processing failed";
            const cause = error instanceof Error && error.cause instanceof Error ? ` Cause: ${error.cause.message.slice(0, 300)}` : "";
            throw new NativeError(code, `Screenshot ${name6} failed for window ${screenshot.windowId} (${screenshot.pixelWidth}x${screenshot.pixelHeight}, ${screenshot.data.length} encoded bytes): ${summary}${cause} No screenshot was delivered; capture fresh state before using image coordinates.`, { cause: error });
          }
        };
        const refs = await stage("image admission", () => admitEncodedImages(attachments, [{ data: screenshot.data, mediaType: screenshot.mimeType }]));
        signal.throwIfAborted();
        let attachment = refs[0];
        const original = attachment.originalDimensions ?? attachment;
        if (original.width !== screenshot.pixelWidth || original.height !== screenshot.pixelHeight) {
          throw new NativeError("NATIVE_PROTOCOL", "Native screenshot dimensions disagree with its decoded image");
        }
        const image = await stage("model image preparation", () => attachments.readImageRequest(attachment, target2(attachment), signal));
        signal.throwIfAborted();
        if (image.width !== attachment.width || image.height !== attachment.height) {
          attachment = await stage("image storage", () => attachments.saveImage({ data: image.data, mediaType: image.mediaType }));
          signal.throwIfAborted();
        }
        execution.coordinates.screenshot(parsedParams.appHandle, screenshot.windowId, screenshot.bounds, image);
        confirmRead?.(reply);
        return {
          ...screenshot,
          mimeType: image.mediaType,
          data: Buffer6.from(image.data).toString("base64"),
          pixelWidth: image.width,
          pixelHeight: image.height,
          coordinateSpace: "screenshot-pixels",
          attachment
        };
      }
      const result = method === "paste" ? await withFileLock(join2(tmpdir2(), "dsh-cua-system-clipboard"), requestNative, { waitMs: config2.timeoutMs, signal }) : await requestNative();
      if (method === "getApp") {
        const prepared = AppResult.parse(result);
        const { authorization: { persistable: legacyPersistable, ...identity2 }, applicationIcon } = z16.object({
          authorization: ApplicationAuthorizationResult.extend({ persistable: z16.boolean().optional() }),
          applicationIcon: ApplicationIcon.optional()
        }).parse(result);
        await access4.select(agent, client2, prepared.appHandle, identity2, signal, applicationIcon, legacyPersistable);
        signal.throwIfAborted();
        const selected = prepared.running ? prepared : AppResult.parse(await access4.run(
          client2,
          prepared.appHandle,
          signal,
          (signal2) => submit(execution, "launchApp", { appHandle: prepared.appHandle }, { appHandle: prepared.appHandle }, signal2)
        ));
        if (selected.appHandle !== prepared.appHandle) throw new NativeError("NATIVE_PROTOCOL", "Launched application has another handle");
        return selected;
      }
      signal.throwIfAborted();
      if ((method === "listApps" || method === "findApps") && !backend.acceptsPidSelector) {
        return nativeDiscoveryRows.parse(result).map(({ pid: _pid, ...record2 }) => record2);
      }
      if (method === "getCapabilities") {
        const runtime = z16.record(z16.string(), z16.json()).parse(result);
        const capabilities = backend.capabilities;
        return {
          ...runtime,
          platform: capabilities.platform,
          systemInput,
          methods: [...capabilities.methods],
          appLevelAccessibility: capabilities.appLevelAccessibility,
          keyboard: [...capabilities.keyboard],
          browser: capabilities.browser,
          coordinateSpace: capabilities.coordinateSpace
        };
      }
      if (request.method === "getState" || request.method === "listWindows") {
        const observation = observeNativeWindows(request, result, execution.coordinates);
        confirmRead?.(result);
        return observation;
      }
      return result;
    };
    const tool = {
      name: "cua",
      description: "Inspect desktop access, select an application and window, read accessibility state, capture screenshots or dispatch input. Use appHandle from getApp; verify actions by reading fresh state.",
      parameters: { ...z16.record(z16.string(), z16.json()).parse(z16.toJSONSchema(requestSchema2)), type: "object" },
      output: { schema: {}, render: renderResult },
      async execute(args, execution) {
        const request = parseRequest(requestSchema2, args);
        const agent = executionAgent(execution);
        execution.signal.throwIfAborted();
        lifetime2.signal.throwIfAborted();
        const owner = ownerFor(agent);
        const inputOwner = await heldInputs2?.ready(agent);
        const signal = AbortSignal.any([
          execution.signal,
          lifetime2.signal,
          owner.signal,
          ...inputOwner ? [inputOwner.controller.signal] : []
        ]);
        signal.throwIfAborted();
        const operation2 = (async () => {
          const previous = clients.get(agent)?.nativeClient;
          if (previous?.disposed) {
            try {
              await previous.dispose();
            } catch (error) {
              retire(agent, previous);
              throw error;
            }
            if (!("appHandle" in request.params)) retire(agent, previous);
          }
          signal.throwIfAborted();
          let connection = clients.get(agent);
          if ("appHandle" in request.params && !connection) {
            throw new NativeError("APP_ACCESS_REQUIRED", "Select the application with getApp before reading or controlling it");
          }
          if (!connection) {
            connection = {
              nativeClient: new NativeClient(ctx2, native, backend.createChannel, (message) => {
                ctx2.logger.debug(message);
              }),
              coordinates: new CuaCoordinates()
            };
            clients.set(agent, connection);
          }
          const { nativeClient, coordinates } = connection;
          const followsPress = !!heldInputs2 && request.method === "toggleMouse" && request.params.direction === "up";
          const route = followsPress ? void 0 : systemInputControl?.resolve(agent, "useSystemInput" in request.params && request.params.useSystemInput === true);
          if (route?.prepare) coordinates.parameters(request);
          const dispatch = async (signal2) => {
            const scoped = { ...execution, agent, signal: signal2, nativeClient, coordinates };
            const result2 = await callNative(request, scoped, route?.useSystemInput, followsPress);
            signal2.throwIfAborted();
            return result2;
          };
          const result = "appHandle" in request.params ? access4.run(nativeClient, request.params.appHandle, signal, dispatch, route?.prepare) : dispatch(signal);
          return result.finally(() => {
            if (nativeClient.cleanupSettled) retire(agent, nativeClient);
          });
        })();
        pending.set(operation2, agent);
        try {
          return await operation2;
        } catch (error) {
          if (execution.signal.aborted && error instanceof NativeError && error.code === "NATIVE_CANCELLED") throw callerCancelled(error);
          throw error;
        } finally {
          pending.delete(operation2);
        }
      }
    };
    yield installCuaTools(ctx2, config2, tool, guidance, programGuidance, (agent) => heldInputs2?.release(agent) ?? Promise.resolve());
  }, "dsh-cua.runtime");
}
var Config3 = Schema2.object({
  enabled: Schema2.boolean().default(false).volatile(),
  blockSystemInput: Schema2.boolean().default(true).volatile(),
  blockPreview: Schema2.boolean().default(false).volatile(),
  blockAnimations: Schema2.boolean().default(false).volatile()
});

// third_party/dsh-cua/packages/computer-use/cua-macos/src/permission-guide.ts
import { z as z17 } from "zod";
var PermissionSettingsParameters = z17.object({ settingsMessage: z17.string().min(1) });
var PermissionGuideParameters = PermissionSettingsParameters.extend({
  instruction: z17.string().min(1),
  backLabel: z17.string().min(1),
  finderLabel: z17.string().min(1),
  unavailableMessage: z17.string().min(1),
  pollIntervalMs: z17.number().int().min(100).max(2 ** 31 - 1)
});
var en3 = {
  instruction: "Drag {application} to the list in System Settings to allow {permission}",
  backLabel: "Back",
  finderLabel: "Show in Finder",
  unavailableMessage: "Application unavailable. Enable Computer Use again and retry.",
  settingsMessage: "Open System Settings > Privacy & Security > {permission} manually.",
  accessibility: "Accessibility",
  screenRecording: "Screen Recording"
};
var zh3 = {
  instruction: "\u5C06 {application} \u62D6\u5165\u7CFB\u7EDF\u8BBE\u7F6E\u4E2D\u7684\u5217\u8868\u4EE5\u5141\u8BB8{permission}",
  backLabel: "\u8FD4\u56DE",
  finderLabel: "\u5728 Finder \u4E2D\u663E\u793A",
  unavailableMessage: "\u627E\u4E0D\u5230\u6B64\u5E94\u7528\u3002\u8BF7\u91CD\u65B0\u542F\u7528\u201C\u81EA\u52A8\u7535\u8111\u64CD\u4F5C\u201D\u63D2\u4EF6\u540E\u91CD\u8BD5",
  settingsMessage: "\u8BF7\u624B\u52A8\u6253\u5F00\u7CFB\u7EDF\u8BBE\u7F6E > \u9690\u79C1\u4E0E\u5B89\u5168\u6027 > {permission}",
  accessibility: "\u8F85\u52A9\u529F\u80FD",
  screenRecording: "\u5C4F\u5E55\u5F55\u5236"
};
var ja3 = {
  instruction: "{permission}\u3092\u8A31\u53EF\u3059\u308B\u306B\u306F\u3001{application}\u3092\u30B7\u30B9\u30C6\u30E0\u8A2D\u5B9A\u306E\u4E00\u89A7\u306B\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u304F\u3060\u3055\u3044",
  backLabel: "\u623B\u308B",
  finderLabel: "Finder \u3067\u8868\u793A",
  unavailableMessage: "\u30A2\u30D7\u30EA\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3002Computer Use \u3092\u518D\u5EA6\u6709\u52B9\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
  settingsMessage: "\u30B7\u30B9\u30C6\u30E0\u8A2D\u5B9A > \u30D7\u30E9\u30A4\u30D0\u30B7\u30FC\u3068\u30BB\u30AD\u30E5\u30EA\u30C6\u30A3 > {permission} \u3092\u958B\u3044\u3066\u304F\u3060\u3055\u3044\u3002",
  accessibility: "\u30A2\u30AF\u30BB\u30B7\u30D3\u30EA\u30C6\u30A3",
  screenRecording: "\u753B\u9762\u53CE\u9332"
};
var es3 = {
  instruction: "Arrastra {application} a la lista de Configuraci\xF3n del sistema para permitir {permission}",
  backLabel: "Volver",
  finderLabel: "Mostrar en Finder",
  unavailableMessage: "Aplicaci\xF3n no disponible. Vuelve a activar Computer Use e int\xE9ntalo de nuevo.",
  settingsMessage: "Abre Configuraci\xF3n del sistema > Privacidad y seguridad > {permission}.",
  accessibility: "Accesibilidad",
  screenRecording: "Grabaci\xF3n de pantalla"
};
var fr3 = {
  instruction: "Glissez {application} dans la liste des R\xE9glages Syst\xE8me pour autoriser {permission}",
  backLabel: "Retour",
  finderLabel: "Afficher dans le Finder",
  unavailableMessage: "Application introuvable. R\xE9activez Computer Use et r\xE9essayez.",
  settingsMessage: "Ouvrez R\xE9glages Syst\xE8me > Confidentialit\xE9 et s\xE9curit\xE9 > {permission}.",
  accessibility: "Accessibilit\xE9",
  screenRecording: "Enregistrement d'\xE9cran"
};
var de3 = {
  instruction: "Ziehe {application} in die Liste in den Systemeinstellungen, um {permission} zu erlauben",
  backLabel: "Zur\xFCck",
  finderLabel: "Im Finder anzeigen",
  unavailableMessage: "Anwendung nicht verf\xFCgbar. Aktiviere Computer Use erneut.",
  settingsMessage: "\xD6ffne Systemeinstellungen > Datenschutz & Sicherheit > {permission}.",
  accessibility: "Barrierefreiheit",
  screenRecording: "Bildschirmaufzeichnung"
};
var ru3 = {
  instruction: "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 {application} \u0432 \u0441\u043F\u0438\u0441\u043E\u043A \u0432 \u0421\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0445 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445, \u0447\u0442\u043E\u0431\u044B \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C {permission}",
  backLabel: "\u041D\u0430\u0437\u0430\u0434",
  finderLabel: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432 Finder",
  unavailableMessage: "\u041F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E. \u0421\u043D\u043E\u0432\u0430 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 Computer Use \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043F\u043E\u043F\u044B\u0442\u043A\u0443.",
  settingsMessage: "\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0421\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 > \u041A\u043E\u043D\u0444\u0438\u0434\u0435\u043D\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0438 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u044C > {permission}.",
  accessibility: "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0441\u0442\u044C",
  screenRecording: "\u0417\u0430\u043F\u0438\u0441\u044C \u044D\u043A\u0440\u0430\u043D\u0430"
};
var pt3 = {
  instruction: "Arraste {application} para a lista nos Ajustes do Sistema para permitir {permission}",
  backLabel: "Voltar",
  finderLabel: "Mostrar no Finder",
  unavailableMessage: "Aplicativo indispon\xEDvel. Ative Computer Use novamente e tente de novo.",
  settingsMessage: "Abra Ajustes do Sistema > Privacidade e Seguran\xE7a > {permission}.",
  accessibility: "Acessibilidade",
  screenRecording: "Grava\xE7\xE3o de tela"
};
var dictionaries = new Map(Object.entries({ en: en3, zh: zh3, ja: ja3, es: es3, fr: fr3, de: de3, ru: ru3, pt: pt3 }));
function createPermissionParameters(pollIntervalMs) {
  return (method, permission, locale) => {
    const language = locale.toLowerCase().replace(/-.*/, "");
    const text3 = dictionaries.get(language) ?? en3;
    const settingsMessage = text3.settingsMessage.replace("{permission}", text3[permission]);
    if (method === "openPermissionSettings") return { permission, settingsMessage };
    return {
      permission,
      settingsMessage,
      pollIntervalMs,
      instruction: text3.instruction.replace("{permission}", text3[permission]),
      backLabel: text3.backLabel,
      finderLabel: text3.finderLabel,
      unavailableMessage: text3.unavailableMessage
    };
  };
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/native-build.ts
import { constants as constants2 } from "node:fs";
import { access, readFile as readFile3 } from "node:fs/promises";
import { join as join4 } from "node:path";

// third_party/dsh-cua/packages/computer-use/cua/src/native-build.ts
import { mkdir as mkdir2, readFile as readFile2 } from "node:fs/promises";
import { dirname as dirname3, join as join3, resolve as resolve2 } from "node:path";
async function sourceNativePackage(packageRoot, directory) {
  const root = resolve2(packageRoot, "../../..");
  if (join3(root, directory) !== packageRoot) return false;
  try {
    const manifest = JSON.parse(await readFile2(join3(root, "package.json"), "utf8"));
    return typeof manifest === "object" && manifest !== null && "name" in manifest && manifest.name === "@deepseek-ai/dsh-root";
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
async function buildNativeExecutable(spec) {
  spec.signal.throwIfAborted();
  await mkdir2(dirname3(spec.lockPath), { recursive: true });
  const signal = AbortSignal.any([spec.signal, AbortSignal.timeout(spec.timeoutMs)]);
  return withFileLock(spec.lockPath, async () => {
    await compileNative(spec, signal);
    return spec.resolveExecutable();
  }, { waitMs: spec.timeoutMs, signal });
}
async function compileNative(spec, signal) {
  const handle = spec.subprocess.spawn({
    argv: spec.argv,
    cwd: spec.packageRoot,
    signal,
    graceMs: spec.graceMs,
    stdio: { stdin: "ignore", stdout: { maxBytes: 65536 }, stderr: { maxBytes: 65536 } }
  });
  let outcome;
  try {
    outcome = await handle.done;
  } finally {
    try {
      handle.terminate();
    } finally {
      if (!await handle.waitForExit()) throw new Error("Computer use preparation did not release its managed process range");
    }
  }
  signal.throwIfAborted();
  if (outcome.exitCode !== 0 || outcome.signal !== null) {
    const diagnostics = `${handle.collected.stdout?.readFrom(0).text ?? ""}${handle.collected.stderr?.readFrom(0).text ?? ""}`;
    throw new Error(`Computer Use native preparation failed (${String(outcome.exitCode)}, ${String(outcome.signal)}): ${diagnostics}`);
  }
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/native-build.ts
import { z as z18 } from "zod";
var NativeApplication = z18.object({ bundle: z18.string().regex(/^[a-f0-9]{64}$/) }).strict();
function nativeHostArchitecture(platform, architecture) {
  if (platform !== "darwin" || architecture !== "arm64" && architecture !== "x64") throw new Error("The macOS Computer Use provider requires macOS on Apple silicon or Intel");
  return architecture;
}
async function nativeExecutablePath(directory, variant) {
  const receipt = NativeApplication.parse(JSON.parse(await readFile3(join4(directory, "current.json"), "utf8")));
  const application2 = variant === "dev" ? "DSH Computer Use Dev.app" : "DSH Computer Use.app";
  const executable = join4(directory, receipt.bundle, application2, "Contents", "MacOS", "dsh-cua-native");
  await access(executable, constants2.X_OK);
  return executable;
}
async function isSourcePackage(packageRoot) {
  return sourceNativePackage(packageRoot, "packages/computer-use/cua-macos");
}
async function buildNativeExecutable2(spec) {
  const nativeRoot = join4(spec.packageRoot, "native");
  const directory = join4(nativeRoot, ".build", "prepared", spec.architecture);
  const signing = spec.sourceSigning;
  const signingArgs = typeof signing === "string" ? ["--identity", "-"] : ["--identity", signing.identity, "--keychain", signing.keychain];
  return buildNativeExecutable({
    ...spec,
    lockPath: join4(nativeRoot, ".build", "application-build"),
    argv: [
      "/usr/bin/xcrun",
      "python3",
      join4(nativeRoot, "build_app.py"),
      "--scratch-path",
      join4(nativeRoot, ".build", `runtime-${spec.architecture}`),
      "--output-directory",
      directory,
      "--arch",
      spec.architecture === "x64" ? "x86_64" : "arm64",
      "--variant",
      "dev",
      ...signingArgs
    ],
    resolveExecutable: () => nativeExecutablePath(directory, "dev")
  });
}
async function prepareNativeExecutable(spec) {
  if (await isSourcePackage(spec.packageRoot)) return buildNativeExecutable2(spec);
  const directory = join4(spec.packageRoot.replace(/([\\/])app\.asar(?=[\\/])/u, "$1app.asar.unpacked"), "native", "bin", `darwin-${spec.architecture}`);
  let executable;
  try {
    executable = await nativeExecutablePath(directory, "release");
  } catch (error) {
    if (error.code !== "ENOENT" || error.path !== join4(directory, "current.json")) throw error;
    throw new Error(`Computer use helper application is missing from ${directory}; this installation does not include the signed helper`, { cause: error });
  }
  spec.signal.throwIfAborted();
  return executable;
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/shared-native.ts
import { createHash as createHash3 } from "node:crypto";
import { lstat as lstat2, mkdir as mkdir3, readFile as readFile4, realpath as realpath2 } from "node:fs/promises";
import { Socket } from "node:net";
import { userInfo } from "node:os";
import { join as join5 } from "node:path";
import { PassThrough, Writable } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { z as z19 } from "zod";
var Ready = z19.object({
  type: z19.literal("ready"),
  protocol: z19.literal(1),
  runtimeKey: z19.string(),
  pid: z19.number().int().positive(),
  instanceId: z19.string().min(1)
}).strict();
var Refusal = z19.object({ type: z19.literal("error"), code: z19.string().min(1), message: z19.string() }).strict();
var handshakeByteLimit = 8192;
function transportError(code, message, cause) {
  return Object.assign(new Error(message, { cause }), { code });
}
function asError(error) {
  return error instanceof Error ? error : transportError("NATIVE_CONNECT", "Native connection failed", error);
}
async function untilAbort(operation2, signal) {
  const cancelled = Promise.withResolvers();
  const abort = () => {
    cancelled.reject(signal.reason);
  };
  if (signal.aborted) abort();
  else signal.addEventListener("abort", abort, { once: true });
  try {
    return await Promise.race([operation2, cancelled.promise]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}
var SharedNativeChannel = class {
  constructor(owner, config2, activity) {
    this.owner = owner;
    this.config = config2;
    this.activity = activity;
    this.stdin = new Writable({
      write: (chunk, encoding, callback) => {
        void this.ready.promise.then((socket) => {
          if (this.closing) callback(transportError("NATIVE_CLOSED", "Native connection is closing"));
          else {
            try {
              socket.write(chunk, encoding, callback);
            } catch (error) {
              callback(asError(error));
            }
          }
        }, callback);
      },
      final: (callback) => {
        this.close();
        callback();
      },
      destroy: (error, callback) => {
        this.close();
        callback(error);
      }
    });
    this.stdin.on("error", () => {
    });
    this.stdout.on("error", () => {
    });
    void this.ready.promise.catch(() => {
    });
    void this.closed.promise.catch(() => {
    });
    this.startupTimer = setTimeout(() => {
      this.startup.abort(transportError("NATIVE_CONNECT_TIMEOUT", `Native connection exceeded ${config2.connectTimeoutMs}ms`));
    }, config2.connectTimeoutMs);
    this.done = this.run();
    void this.done.catch(() => {
    });
  }
  owner;
  config;
  activity;
  stdin;
  stdout = new PassThrough();
  done;
  ready = Promise.withResolvers();
  closed = Promise.withResolvers();
  startup = new AbortController();
  startupTimer;
  launcher;
  launcherExit;
  launcherFinished = false;
  socket;
  socketClosed;
  connected = false;
  closing = false;
  cleanupTimer;
  cleanupFailure;
  close() {
    if (this.closing) return;
    this.closing = true;
    clearTimeout(this.startupTimer);
    if (!this.connected) {
      this.startup.abort(transportError("NATIVE_CLOSED", "Native connection closed before it became ready"));
      this.socket?.destroy();
      if (!this.launcherFinished) this.launcher?.terminate();
    } else {
      this.socket?.end();
      this.cleanupTimer = setTimeout(() => {
        this.cleanupFailure = transportError("NATIVE_CLEANUP", `Native connection did not finish cleanup within ${this.config.graceMs}ms`);
        this.socket?.destroy(this.cleanupFailure);
      }, this.config.graceMs);
    }
  }
  waitForClose() {
    return this.closed.promise;
  }
  async run() {
    let failure3;
    try {
      const socket = await this.connect(await this.prepare());
      this.startup.signal.throwIfAborted();
      clearTimeout(this.startupTimer);
      this.connected = true;
      this.ready.resolve(socket);
      await this.socketClosed;
    } catch (error) {
      failure3 = asError(this.startup.signal.aborted ? this.startup.signal.reason : error);
      this.ready.reject(failure3);
      if (!this.closing) this.stdout.destroy(failure3);
    } finally {
      clearTimeout(this.startupTimer);
      clearTimeout(this.cleanupTimer);
      this.closing = true;
      this.socket?.destroy();
      try {
        await this.cleanup();
      } catch (error) {
        this.cleanupFailure ??= asError(error);
      }
      this.stdin.destroy();
      if (this.cleanupFailure) {
        this.stdout.destroy(this.cleanupFailure);
        this.closed.reject(this.cleanupFailure);
      } else {
        this.stdout.end();
        this.closed.resolve();
      }
    }
    if (this.cleanupFailure) throw this.cleanupFailure;
    if (failure3) throw failure3;
  }
  async prepare() {
    const helperPath = await realpath2(this.config.helperPath);
    const runtimeKey = createHash3("sha256").update(await readFile4(helperPath, { signal: this.startup.signal })).digest("hex");
    const uid = userInfo().uid;
    const directory = `/tmp/dsh-cua-${uid}`;
    try {
      await mkdir3(directory, { mode: 448 });
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
    }
    const stat4 = await lstat2(directory);
    if (!stat4.isDirectory() || stat4.uid !== uid || (stat4.mode & 511) !== 448) {
      throw transportError("NATIVE_RUNTIME_DIRECTORY", "Native runtime directory must be a real, owner-only directory owned by the current user");
    }
    return { helperPath, runtimeKey, directory };
  }
  async ensureShared({ helperPath, runtimeKey, directory }) {
    this.startup.signal.throwIfAborted();
    this.launcherFinished = false;
    this.launcher = this.owner.subprocess.spawn({
      argv: [
        helperPath,
        "--ensure-shared",
        "--runtime-key",
        runtimeKey,
        "--runtime-directory",
        directory,
        "--startup-timeout-ms",
        String(this.config.connectTimeoutMs)
      ],
      cwd: this.config.cwd,
      graceMs: this.config.graceMs,
      signal: this.startup.signal,
      stdio: { stdin: "ignore", stdout: { maxBytes: 8192 }, stderr: { maxBytes: 8192 } }
    });
    this.launcherExit = Promise.allSettled([this.launcher.done, this.launcher.waitForExit()]);
    const [outcome, range] = await untilAbort(this.launcherExit, this.startup.signal);
    this.launcherFinished = true;
    if (range.status === "rejected") throw range.reason;
    if (!range.value) throw transportError("NATIVE_CLEANUP", "Native launcher process range did not close");
    if (outcome.status === "rejected") throw outcome.reason;
    if (outcome.value.exitCode !== 0 || outcome.value.signal !== null) {
      const stdout = this.launcher.collected.stdout?.readFrom(0).text ?? "";
      let response;
      try {
        response = JSON.parse(stdout);
      } catch (_error) {
      }
      const refusal = Refusal.safeParse(response);
      if (refusal.success) throw transportError(refusal.data.code, refusal.data.message);
      const stderr = this.launcher.collected.stderr?.readFrom(0).text ?? "";
      throw transportError("NATIVE_STARTUP", `Native launcher failed (exit ${outcome.value.exitCode}, signal ${outcome.value.signal})${stderr ? `: ${stderr}` : ""}`);
    }
  }
  async connect(location) {
    for (; ; ) {
      await this.ensureShared(location);
      const socket = await this.connectOnce(join5(location.directory, `${location.runtimeKey}.sock`), location.runtimeKey);
      if (socket) return socket;
      await delay(25, void 0, { signal: this.startup.signal });
    }
  }
  async connectOnce(path2, runtimeKey) {
    this.startup.signal.throwIfAborted();
    const socket = new Socket();
    this.socket = socket;
    const handshake = Promise.withResolvers();
    const ended = Promise.withResolvers();
    this.socketClosed = ended.promise;
    void ended.promise.catch(() => {
    });
    let peerEnded = false;
    let socketError;
    let bytes = Buffer.alloc(0);
    const admission = { status: "pending" };
    const abort = () => {
      socket.destroy(asError(this.startup.signal.reason));
    };
    this.startup.signal.addEventListener("abort", abort, { once: true });
    socket.on("error", (error) => {
      socketError = error;
      handshake.reject(error);
    });
    socket.on("end", () => {
      peerEnded = true;
    });
    socket.on("close", () => {
      this.startup.signal.removeEventListener("abort", abort);
      const error = socketError ?? (peerEnded ? void 0 : transportError("NATIVE_EOF", "Native socket closed without cleanup acknowledgement"));
      handshake.reject(error ?? transportError("NATIVE_EOF", "Native socket ended before its handshake"));
      if (error) ended.reject(error);
      else ended.resolve();
    });
    socket.once("connect", () => {
      const {
        maxRequestBytes,
        maxResponseBytes,
        axTimeoutMs,
        textEventIntervalMs,
        maxClickHoldMs,
        screenshotTimeoutMs,
        timeoutMs,
        graceMs
      } = this.config;
      socket.write(JSON.stringify({
        type: "hello",
        protocol: 1,
        runtimeKey,
        config: {
          maxRequestBytes,
          maxResponseBytes,
          axTimeoutMs,
          textEventIntervalMs,
          maxClickHoldMs,
          screenshotTimeoutMs,
          timeoutMs,
          graceMs,
          recentActivityWindowMs: this.activity.recentActivityWindowMs,
          inputGap: this.activity.inputGap,
          activityReadKey: this.activity.activityReadKey
        }
      }) + "\n");
    });
    const receive = (chunk) => {
      const newline = chunk.indexOf(10);
      const length = newline < 0 ? chunk.length : newline + 1;
      if (bytes.length + length > handshakeByteLimit) {
        admission.status = "refused";
        socket.destroy(transportError("NATIVE_PROTOCOL", "Native handshake exceeded its byte limit"));
        return;
      }
      bytes = Buffer.concat([bytes, chunk.subarray(0, length)]);
      if (newline < 0) return;
      try {
        const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, -1)));
        const refusal = Refusal.safeParse(value);
        if (refusal.success) {
          admission.status = "refused";
          socket.destroy(transportError(refusal.data.code, refusal.data.message));
          return;
        }
        const ready = Ready.parse(value);
        if (ready.runtimeKey !== runtimeKey) throw transportError("NATIVE_PROTOCOL", "Native handshake returned a different runtime identity");
        admission.status = "accepted";
        socket.removeListener("data", receive);
        this.startup.signal.removeEventListener("abort", abort);
        if (chunk.length > length) this.stdout.write(chunk.subarray(length));
        socket.pipe(this.stdout, { end: false });
        handshake.resolve();
      } catch (error) {
        admission.status = "refused";
        socket.destroy(transportError("NATIVE_PROTOCOL", "Native helper refused or returned an invalid handshake", error));
      }
    };
    socket.on("data", receive);
    socket.connect(path2);
    try {
      await untilAbort(handshake.promise, this.startup.signal);
      return socket;
    } catch (error) {
      socket.destroy();
      await ended.promise.catch(() => {
      });
      if (admission.status === "pending" && error instanceof Error && "code" in error && ["ENOENT", "ECONNREFUSED", "ECONNRESET", "NATIVE_EOF"].includes(String(error.code))) return void 0;
      throw error;
    } finally {
      if (admission.status !== "accepted") socket.removeListener("data", receive);
    }
  }
  async cleanup() {
    if (!this.launcherFinished) this.launcher?.terminate();
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(transportError("NATIVE_CLEANUP", `Native startup cleanup exceeded ${this.config.graceMs}ms`));
    }, this.config.graceMs);
    try {
      const [, launcher] = await untilAbort(Promise.allSettled([
        Promise.resolve(this.socketClosed),
        Promise.resolve(this.launcherExit)
      ]), controller.signal);
      if (launcher.status === "fulfilled" && launcher.value) {
        const range = launcher.value[1];
        if (range.status === "rejected") throw range.reason;
        if (!range.value) throw transportError("NATIVE_CLEANUP", "Native launcher process range did not close");
      }
    } finally {
      clearTimeout(timer);
    }
  }
};
function createSharedNativeChannel(owner, config2, activity) {
  return new SharedNativeChannel(owner, config2, activity);
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/companions.ts
import { z as z20 } from "zod";
var Ready2 = z20.object({ ready: z20.literal(true) }).strict();
function createCompanionLauncher(owner, config2, createChannel, logger) {
  let disposed = false;
  const connections = /* @__PURE__ */ new Set();
  return {
    async startCompanion(kind, socket, signal) {
      signal.throwIfAborted();
      if (disposed) throw new NativeError("NATIVE_CLOSED", "The macOS companion launcher is closing.");
      const client2 = new NativeClient(owner, config2, createChannel);
      let closing;
      const release2 = () => {
        closing ??= client2.dispose().catch((error) => {
          logger.warn(error);
        }).finally(() => {
          connections.delete(release2);
          signal.removeEventListener("abort", aborted);
        });
        return closing;
      };
      const aborted = () => {
        void release2();
      };
      connections.add(release2);
      signal.addEventListener("abort", aborted, { once: true });
      try {
        Ready2.parse(await client2.request("startCompanion", { kind, socket }, signal));
      } catch (error) {
        await release2();
        throw error;
      }
    },
    async dispose() {
      disposed = true;
      await Promise.all(Array.from(connections, (close) => close()));
    }
  };
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/recent-activity.ts
import { AsyncLocalStorage as AsyncLocalStorage3 } from "node:async_hooks";
import { randomUUID as randomUUID5 } from "node:crypto";
import { z as z21 } from "zod";
var Rows = z21.array(z21.object({
  appHandle: z21.string().min(1).transform((handle) => handle),
  windowId: z21.string().regex(/^[1-9][0-9]{0,9}$/),
  source: z21.enum(["agent", "external-input"])
}).strict());
var noop2 = () => {
};
var AppOperation = z21.object({ params: z21.object({ appHandle: z21.string() }) });
var windowList = new Intl.ListFormat("en", { type: "conjunction" });
function activityText(rows) {
  const windows = { "external-input": /* @__PURE__ */ new Set(), agent: /* @__PURE__ */ new Set() };
  for (const { source, windowId: windowId2 } of rows) windows[source].add(windowId2);
  const lines = [];
  for (const source of ["external-input", "agent"]) {
    const ids = [...windows[source]].sort((a, b) => Number(a) - Number(b));
    if (!ids.length) continue;
    const actor = source === "agent" ? "Another agent" : "A user or an automated program";
    const noun = ids.length === 1 ? "window" : "windows";
    lines.push(`${actor} interacted with ${noun} ${windowList.format(ids)}.`);
  }
  const body = windows["external-input"].size + windows.agent.size === 1 ? `${lines[0]} Check its current state before acting on an earlier observation.` : [...lines, "Recheck any listed window before relying on an earlier observation."].join("\n");
  return `<system-reminder>
${body}
</system-reminder>`;
}
function watchWindowActivity(ctx2, config2) {
  const calls = new AsyncLocalStorage3();
  const owners = /* @__PURE__ */ new WeakMap();
  const lifetime2 = new AbortController();
  ctx2.effect(() => () => {
    lifetime2.abort();
  });
  ctx2.on("tools/execute", (exec, next) => {
    const { agent, definition } = exec;
    if (exec.name !== "cua" || !agent || !definition) return next();
    const existing = owners.get(agent);
    if (existing && !existing.used && AppOperation.safeParse(exec.arguments).success) existing.used = true;
    const { callId, rootCallId, token, name: name6 } = exec;
    const verify = async (appHandle, signal) => {
      const args = { method: "listWindows", params: { appHandle } };
      await definition.execute(args, {
        arguments: args,
        agent,
        name: name6,
        callId,
        rootCallId,
        token,
        signal,
        deferContext: noop2,
        concludeTurn: noop2
      });
    };
    return calls.run({ agent, verify }, next);
  });
  const createChannel = (owner, native) => {
    const call = calls.getStore();
    if (!call) return createSharedNativeChannel(owner, native, config2);
    const readKey = randomUUID5();
    const closed = new AbortController();
    const { recentActivityWindowMs, inputGap } = config2;
    const channel = createSharedNativeChannel(owner, native, { recentActivityWindowMs, inputGap, activityReadKey: readKey });
    let reader;
    const entry = {
      signal: closed.signal,
      verify: call.verify,
      staged: [],
      used: false,
      take: (signal) => {
        reader ??= new NativeClient(owner, native, (host2, bounds2) => createSharedNativeChannel(
          host2,
          bounds2,
          { recentActivityWindowMs: "off", inputGap }
        ));
        return reader.request("takeWindowActivity", { readKey }, signal);
      }
    };
    owners.set(call.agent, entry);
    const close = () => {
      closed.abort();
      if (owners.get(call.agent) === entry) owners.delete(call.agent);
    };
    const done = (async () => {
      try {
        await channel.done;
      } finally {
        close();
        await reader?.dispose();
      }
    })();
    return {
      stdin: channel.stdin,
      stdout: channel.stdout,
      done,
      close() {
        close();
        channel.close();
      },
      async waitForClose() {
        try {
          await channel.waitForClose();
        } finally {
          await reader?.dispose();
        }
      }
    };
  };
  ctx2.on("agent/pre-step", async ({ agent, signal }, next) => {
    const decision = await next();
    const owner = owners.get(agent);
    if (decision.kind === "reject" || !owner?.used || signal.aborted) return decision;
    const connection = AbortSignal.any([owner.signal, lifetime2.signal]);
    const active2 = AbortSignal.any([signal, connection]);
    const cancelled = () => active2.aborted;
    try {
      const result = owner.read ? await owner.read.client.request("takeWindowActivity", {}, connection) : await owner.take(connection);
      owner.staged.push(...Rows.parse(result));
    } catch (error) {
      if (!connection.aborted) ctx2.logger.warn("Could not collect window activity: %s", error);
    }
    if (cancelled() || !owner.staged.length) return decision;
    const allowed = /* @__PURE__ */ new Set();
    for (const handle of new Set(owner.staged.map((row) => row.appHandle))) {
      try {
        if (owner.read) await owner.read.access.readCached(owner.read.client, handle, active2, () => Promise.resolve());
        else await owner.verify(handle, active2);
        allowed.add(handle);
      } catch (error) {
        if (cancelled()) break;
        ctx2.logger.warn("Could not verify window activity: %s", error);
      }
    }
    if (cancelled()) return decision;
    const rows = owner.staged.splice(0).filter((row) => allowed.has(row.appHandle));
    if (!rows.length) return decision;
    const notice = createUserMessage({
      source: { kind: "cua-activity", form: "notice", summary: "Computer use activity update" },
      content: [{ type: "text", text: activityText(rows) }]
    });
    return { ...decision, messages: [...decision.messages, notice] };
  }, { prepend: true });
  return { createChannel, windowRead(read) {
    const owner = owners.get(read.agent);
    if (owner) {
      owner.read = read;
      owner.used = true;
    }
    return noop2;
  } };
}

// third_party/dsh-cua/packages/computer-use/cua-macos/src/ax-limits.ts
var AX_TRAVERSAL_MAX = { maxElements: 1e5, maxDepth: 512 };

// third_party/dsh-cua/packages/computer-use/cua-macos/src/input-gap.ts
import Schema3 from "@deepseek-ai/schemastery";
function inputGapSchema(quietForMs, maxWaitMs, events) {
  const milliseconds = () => Schema3.number().step(1).min(1).max(2 ** 31 - 1);
  return Schema3.object({
    quietForMs: milliseconds().default(quietForMs),
    maxWaitMs: milliseconds().default(maxWaitMs),
    events: Schema3.union([Schema3.const("keyboard"), Schema3.const("all")]).default(events)
  }).default({});
}
var InputGapConfig = Schema3.object({
  show: inputGapSchema(500, 2e3, "keyboard"),
  activate: inputGapSchema(1e3, 4e3, "keyboard"),
  useSystemInput: inputGapSchema(500, 1e3, "all")
}).default({});

// third_party/dsh-cua/packages/computer-use/cua-macos/src/guidance.ts
var PLATFORM_GUIDANCE = "macOS: accessibility tree operations are available at app or window level. Simulated keyboard input is available at app level. Simulated mouse input is available at window level. pressKey, click, and drag accept command, control (or ctrl), option (or alt), shift, and fn. pressKey also accepts cmd for command. For pointer input on a sheet, select its window ID with app.getWindow(id). For menu items outside a window, use app.invoke(id). findApps searches /Applications, /System/Applications, and ~/Applications. Use the Computer Use permission page to grant the helper application Accessibility and Screen Recording permissions in System Settings. Native window and AX bounds use macOS points, while delivered screenshots carry their own pixel dimensions. show() restores a window on its own Space without taking focus; app.activate() may switch Spaces. Stage Manager can present reduced window geometry; explain any required foreground step before calling app.activate() or performing an advertised AXRaise action.";
function operationGuidance(treeAdvice2, systemInput) {
  const mouseGuidance = "Prefer selectText for a supported text range and ordinary window-directed drag for a draggable control. If the effect is unclear, inspect the window before choosing another action.";
  const catalog2 = COMMON_GUIDANCE.replace(
    /^CuaAppInfo = .*$/m,
    "$& On macOS, identity comes from the canonical application bundle path. For installations sharing an id, pass their non-null identity unchanged to cua.getApp. To select a specific running instance, pass String(pid); instances of the same installation can share both id and identity. Running records include a pid; stopped records omit it."
  ).replace("## Simulated mouse\n", `## Simulated mouse
${systemInput ? "Leave useSystemInput unset for ordinary operations, even after approval. " : ""}${mouseGuidance}

`).replace(PLATFORM_INPUT_NOTES, "");
  const methodDetails2 = /* @__PURE__ */ new Map([
    ["app.activate", "dispatched is false when the app was already in front."],
    ["app.show", "If a window is already visible, no action is taken. Otherwise restore a window or ask the app to reopen one; the resulting window ID may be new."],
    ["window.show", "If the selected window was closed, call app.show() and use the returned windowId. Use app.activate() to keep the app in front."],
    ["cua.listApps", "Each row represents one running process."],
    ["cua.findApps", "Each row represents an installation."],
    ["sendKeyEvent", "For example W down, D down, D up, W up. A repeated 'down' for an ordinary held key sends one repeat without adding another hold."],
    ["getAccessibilityTree", `Pass showDiff: true for a numbered tree, then apply edits in order: ~ updates a row, + inserts one, > moves its subtree. The position suffix ^P means first child of P (^root for the first root); >S means after sibling S. Unanchored + rows continue an insertion by indentation (first child or next sibling). Remove the listed IDs last. Use current actionable IDs for input. Omit showDiff or pass false for a full tree. macOS accepts maxElements up to 100000 and maxDepth up to 512. If the tree is truncated, select a narrower window or raise the reported limit on the next read. ${treeAdvice2} Use element ids from the file only while that observation is current.`],
    ["mouseMove", "By default macOS uses accessibility hover and returns HOVER_UNAVAILABLE without moving the pointer if hover is not supported at the target."],
    ["toggleMouse", "Press over the selected foreground window. By default the window receives the events, even a release outside it, and the system button stays up."],
    ["click", "By default, win.click(target) sends mouse events to the selected window without moving the system pointer. The window can be in the background. Some apps ignore background clicks. win.click(id) targets the center of the element\u2019s full bounds. If that point falls outside the window, use win.click([x, y]) on a visible part of the control."]
  ]);
  const systemDetails = systemInput ? /* @__PURE__ */ new Map([
    ["sendKeyEvent", "System down requires the selected foreground app; use the same useSystemInput value for explicit key up."],
    ["mouseMove", "Physical movement requires an unobscured foreground target. Explain any necessary activation and observe the target again."],
    ["toggleMouse", "Pass useSystemInput: true on each down to hold multiple system buttons in the same window. Up uses the route and window saved for that button. Physical moves can then drag, including your own mouse movements."],
    ["pressKey", "System input requires the selected foreground application and sends modifiers and the main key through the system keyboard queue, then releases them in reverse order."],
    ["drag", "Omitting useSystemInput or passing false directs the drag to the window without asking for mouse control. System input requires an unobscured foreground target, presses the requested keyboard modifiers, and releases the mouse button before those modifiers, including on cancellation."],
    ["click", "With useSystemInput: true, the app must be in front and the click point unobscured. The system pointer moves to that point. Requested modifier keys are held for the click and released even on cancellation."]
  ]) : void 0;
  return `${PLATFORM_GUIDANCE}

${catalog2.replace(/^- ([\w.]+)\(.*$/gm, (entry, method) => {
    const detail = methodDetails2.get(method);
    return [entry, detail, systemDetails?.get(method)].filter(Boolean).join(" ");
  })}`;
}
var treeAdvice = {
  raw: "In persistent PTC, capture a large tree with const tree = await win.getAccessibilityTree(). Filter its lines in memory, or save it with await tools.write({ file_path: path, content: tree }) to a new workspace file. Search its contents with tools.grep({ path, pattern }) and use tools.read around a matching line. Use inspect to display the matches you need.",
  standalone: "Capture a large tree with const tree = await win.getAccessibilityTree(). Filter its lines in memory and use inspect to display the matches you need. If needed, save it to a new workspace file with node:fs/promises and use the session\u2019s file tools to search it."
};
var activityGuidance = "After you read or act on a window, a notice identifies the first subsequent interaction by another agent or external input during its watch interval. Check the window before using an earlier observation.";
function macosGuidance(kind, activityEnabled, systemInput = false, inputGap = InputGapConfig({})) {
  function requirement(action, gap) {
    const input2 = gap.events === "keyboard" ? "keyboard" : "desktop";
    return `- ${action} requires ${gap.quietForMs} ms without ${input2} input and waits up to ${gap.maxWaitMs} ms.`;
  }
  const waiting = [
    "Before dispatch, macOS checks for a quiet interval. If input is recent, it checks again at the interval shown below and once at the deadline.",
    "",
    requirement("`show()`", inputGap.show),
    requirement("`activate()`", inputGap.activate)
  ];
  if (systemInput) waiting.push(`${requirement("An action using `useSystemInput: true`", inputGap.useSystemInput)} Explicit releases skip this check.`);
  waiting.push("", "USER_ACTIVE means the helper exhausted the wait budget and the action was not dispatched. Continue with background work if possible, or wait for the user before retrying.");
  const paragraphs = [operationGuidance(treeAdvice[kind], systemInput), waiting.join("\n")];
  if (activityEnabled) paragraphs.push(activityGuidance);
  return paragraphs.join("\n\n");
}
var GUIDANCE = macosGuidance("raw", true);
var PROGRAM_GUIDANCE = macosGuidance("standalone", true);

// third_party/dsh-cua/packages/computer-use/cua-macos/src/index.ts
var CAPABILITIES = {
  platform: "macos",
  systemInput: true,
  methods: [
    "activate",
    "click",
    "drag",
    "findApps",
    "getActionSchema",
    "getApp",
    "getCapabilities",
    "getState",
    "invoke",
    "launchApp",
    "listActions",
    "listApps",
    "listWindows",
    "mouseMove",
    "paste",
    "performAction",
    "pressKey",
    "screenshot",
    "scroll",
    "selectText",
    "sendKeyEvent",
    "setValue",
    "show",
    "toggleMouse",
    "typeText"
  ],
  appLevelAccessibility: true,
  keyboard: ["app"],
  browser: false,
  coordinateSpace: "screenshot-pixels"
};
var name2 = "cua-macos";
var inject2 = ["computerUse", "tools", "systemPrompt", "subprocess", "agents"];
var Config4 = Schema4.object({
  ...CuaConfigFields,
  recentActivityWindowMs: Schema4.union([Schema4.const("off"), Schema4.number().step(1).min(1).max(2 ** 31 - 1)]).default(3e4),
  inputGap: InputGapConfig,
  maxElements: CuaConfigFields.maxElements.max(AX_TRAVERSAL_MAX.maxElements).default(5e3),
  maxDepth: CuaConfigFields.maxDepth.max(AX_TRAVERSAL_MAX.maxDepth).default(50),
  permissionPollIntervalMs: Schema4.number().step(1).min(100).max(2 ** 31 - 1).default(1e3),
  sourceSigning: Schema4.union([
    Schema4.const("ad-hoc"),
    Schema4.object({
      identity: Schema4.string().pattern(/^[^-\s]/).required(),
      keychain: Schema4.string().pattern(/^\/.+/).required()
    })
  ]).default("ad-hoc")
});
async function apply2(ctx2, config2) {
  const createChannel = (owner, native2) => createSharedNativeChannel(owner, native2, config2);
  const backend = {
    ...config2.recentActivityWindowMs === "off" ? { createChannel } : watchWindowActivity(ctx2, config2),
    heldInputState: true,
    getGuidance: (kind, systemInput) => macosGuidance(kind, config2.recentActivityWindowMs !== "off", systemInput, config2.inputGap),
    capabilities: CAPABILITIES,
    acceptsPidSelector: true,
    permissionParameters: createPermissionParameters(config2.permissionPollIntervalMs)
  };
  let helperPath = config2.helperPath;
  if (helperPath !== void 0) {
    if (!isAbsolute3(helperPath)) throw new Error("macOS CUA helperPath must be absolute");
  } else {
    const architecture = nativeHostArchitecture(process.platform, process.arch);
    const controller = new AbortController();
    const prepared = prepareNativeExecutable({
      packageRoot: resolve3(fileURLToPath3(new URL("..", import.meta.url))),
      architecture,
      sourceSigning: config2.sourceSigning,
      subprocess: ctx2.subprocess,
      timeoutMs: config2.buildTimeoutMs,
      graceMs: config2.graceMs,
      signal: controller.signal
    });
    ctx2.effect(() => async () => {
      controller.abort();
      await prepared.catch(() => {
      });
    }, "cua-macos.native-preparation");
    helperPath = await prepared;
    controller.signal.throwIfAborted();
  }
  const native = installCua(ctx2, config2, { helperPath, ...backend });
  const companions = createCompanionLauncher(ctx2, native, createChannel, ctx2.logger);
  ctx2.provide("cuaCompanionLauncher", companions);
  ctx2.effect(() => () => companions.dispose(), "cua-macos.companions");
}

// third_party/dsh-cua/packages/computer-use/cua-windows/src/index.ts
var src_exports3 = {};
__export(src_exports3, {
  Config: () => Config5,
  apply: () => apply3,
  inject: () => inject3,
  name: () => name3
});
import { isAbsolute as isAbsolute4, resolve as resolve4 } from "node:path";
import { fileURLToPath as fileURLToPath4 } from "node:url";
import Schema6 from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/computer-use/cua-windows/src/native-build.ts
import { constants as constants3 } from "node:fs";
import { access as access2, chmod } from "node:fs/promises";
import { join as join6 } from "node:path";
function nativeHostArchitecture2(platform, architecture) {
  if (platform !== "win32" || architecture !== "arm64" && architecture !== "x64")
    throw new Error("The Windows Computer Use provider requires Windows on x64 or ARM64");
  return architecture;
}
function nativeExecutablePath2(packageRoot, architecture) {
  const root = packageRoot.replace(/([\\/])app\.asar(?=[\\/])/u, "$1app.asar.unpacked");
  return join6(root, "native", "bin", `win-${architecture}`, "dsh-cua-windows.exe");
}
async function checkedExecutable(executable, signal) {
  await access2(executable, constants3.R_OK);
  signal.throwIfAborted();
  return executable;
}
async function buildNativeExecutable3(spec) {
  const nativeRoot = join6(spec.packageRoot, "native");
  const runtime = `win-${spec.architecture}`;
  const directory = join6(nativeRoot, "bin", runtime);
  return buildNativeExecutable({
    ...spec,
    lockPath: join6(nativeRoot, ".build", "compiler"),
    argv: [
      "dotnet",
      "publish",
      join6(nativeRoot, "entry", "CuaWindows.csproj"),
      "--configuration",
      "Release",
      "--runtime",
      runtime,
      "--self-contained",
      "true",
      "--output",
      directory,
      "-p:EnableWindowsTargeting=true"
    ],
    resolveExecutable: async () => {
      const executable = await checkedExecutable(join6(directory, "dsh-cua-windows.exe"), spec.signal);
      await chmod(executable, 493);
      spec.signal.throwIfAborted();
      return executable;
    }
  });
}
async function prepareNativeExecutable2(spec) {
  spec.signal.throwIfAborted();
  if (await sourceNativePackage(spec.packageRoot, "packages/computer-use/cua-windows")) return buildNativeExecutable3(spec);
  return checkedExecutable(nativeExecutablePath2(spec.packageRoot, spec.architecture), spec.signal);
}

// third_party/dsh-cua/packages/computer-use/cua-windows/src/native-runtime.ts
import { createHash as createHash4, randomUUID as randomUUID6 } from "node:crypto";
import { closeSync, createReadStream, fstatSync, openSync, readSync } from "node:fs";
import { addAbortListener } from "node:events";
import { realpath as realpath3 } from "node:fs/promises";
import { dirname as dirname4, join as join7 } from "node:path";
import { PassThrough as PassThrough2, Writable as Writable2 } from "node:stream";
import assert3 from "node:assert/strict";
import { z as z22 } from "zod";

// third_party/dsh-cua/packages/computer-use/cua-windows/src/native-transport.ts
import { Socket as Socket2 } from "node:net";
import { Duplex } from "node:stream";
import assert2 from "node:assert/strict";
function connectWindowsPipe(subprocess, config2, endpoint, runtimeKey, transport) {
  if (transport === "pipe") {
    const stream2 = new Socket2();
    const connected = new Promise((resolve9, reject) => {
      stream2.once("connect", resolve9);
      stream2.once("error", reject);
    });
    void connected.catch(() => {
    });
    stream2.connect(endpoint);
    return { stream: stream2, connected, dispose: async () => {
    } };
  }
  const handle = subprocess.spawn({
    argv: [
      config2.helperPath,
      "--bridge",
      "--runtime-key",
      runtimeKey,
      "--connect-timeout-ms",
      String(config2.connectTimeoutMs),
      "--grace-ms",
      String(config2.graceMs)
    ],
    cwd: config2.cwd,
    graceMs: config2.graceMs,
    stdio: { stdin: "pipe", stdout: "pipe", stderr: { maxBytes: 65536 } }
  });
  assert2(handle.stdin && handle.stdout, "The Windows bridge requires standard input and output");
  const stream = Duplex.from({ readable: handle.stdout, writable: handle.stdin });
  stream.once("end", () => {
    stream.end();
  });
  void handle.done.then((outcome) => {
    if (outcome.exitCode !== 0 || outcome.signal !== null)
      stream.destroy(new NativeError("NATIVE_EXITED", `Windows bridge failed: ${handle.collected.stderr?.readFrom(0).text ?? String(outcome.exitCode)}`));
  }, (error) => {
    stream.destroy(error instanceof Error ? error : new Error(String(error)));
  });
  return {
    stream,
    connected: Promise.resolve(),
    async dispose() {
      handle.stdin?.end();
      const timer = setTimeout(() => {
        handle.terminate();
      }, config2.graceMs);
      try {
        const outcome = await handle.done;
        if (!await handle.waitForExit()) throw new NativeError("NATIVE_CLEANUP", "Windows bridge process did not exit");
        if (outcome.exitCode !== 0 || outcome.signal !== null)
          throw new NativeError("NATIVE_CLEANUP", `Windows bridge exited unsuccessfully (${String(outcome.exitCode)}, ${String(outcome.signal)})`);
      } finally {
        clearTimeout(timer);
      }
    }
  };
}

// third_party/dsh-cua/packages/computer-use/cua-windows/src/native-runtime.ts
var Ready3 = z22.object({
  type: z22.literal("ready"),
  protocol: z22.literal(1),
  runtimeKey: z22.string().min(1),
  instanceId: z22.string().min(1)
});
var Started = Ready3.extend({ endpoint: z22.string().min(1), launcherId: z22.string().min(1) });
var closedFrame = Buffer.from('{"type":"closed"}\n');
function failure2(error) {
  return error instanceof Error ? error : new Error(String(error));
}
var windowsLogAttached = /* @__PURE__ */ Symbol("windows-native-log-attached");
function readWindowsLogTail(logPath) {
  const file = openSync(logPath, "r");
  try {
    const size = fstatSync(file).size;
    const start2 = Math.max(0, size - 64 * 1024);
    const buffer = Buffer.alloc(size - start2);
    let length = 0;
    while (length < buffer.length) {
      const count = readSync(file, buffer, length, buffer.length - length, start2 + length);
      if (count === 0) break;
      length += count;
    }
    let offset = 0;
    if (start2 > 0) while (offset < length && (buffer.readUInt8(offset) & 192) === 128) offset++;
    const contents = buffer.subarray(offset, length).toString("utf8");
    return start2 > 0 ? `[Earlier log content omitted; showing the tail.]
${contents}` : contents;
  } finally {
    closeSync(file);
  }
}
function withWindowsLog(error, logPath) {
  const original = failure2(error);
  const cause = original instanceof NativeError ? original : new NativeError("NATIVE_IO", original.message, { cause: original });
  if (Object.hasOwn(cause, windowsLogAttached)) return cause;
  let diagnostics;
  try {
    diagnostics = readWindowsLogTail(logPath);
  } catch (logError) {
    diagnostics = `Could not read the exception log: ${failure2(logError).message}`;
  }
  cause.message += `
Windows CUA exception log (${logPath}):
${diagnostics}`;
  Object.defineProperty(cause, windowsLogAttached, { value: true });
  return cause;
}
async function interruptible(operation2, signal) {
  var _stack = [];
  try {
    const cancelled = Promise.withResolvers();
    const _listener = __using(_stack, addAbortListener(signal, () => {
      cancelled.reject(signal.reason);
    }));
    return await Promise.race([operation2, cancelled.promise]);
  } catch (_) {
    var _error = _, _hasError = true;
  } finally {
    __callDispose(_stack, _error, _hasError);
  }
}
function firstFrame(stream, signal) {
  signal.throwIfAborted();
  return new Promise((resolve9, reject) => {
    let bytes = Buffer.alloc(0);
    const clean = () => {
      stream.off("data", data).off("error", rejectFrame).off("end", ended).off("close", ended);
      signal.removeEventListener("abort", aborted);
    };
    const rejectFrame = (error) => {
      clean();
      reject(error);
    };
    const ended = () => {
      rejectFrame(new NativeError("NATIVE_EOF", "Helper ended before native readiness"));
    };
    const aborted = () => {
      rejectFrame(failure2(signal.reason));
    };
    const data = (chunk) => {
      const newline = chunk.indexOf(10);
      const size = newline < 0 ? chunk.length : newline + 1;
      if (bytes.length + size > 8192) {
        rejectFrame(new NativeError("NATIVE_PROTOCOL", "Native readiness exceeded its byte limit"));
        return;
      }
      bytes = Buffer.concat([bytes, chunk.subarray(0, size)]);
      if (newline < 0) return;
      stream.pause();
      clean();
      try {
        resolve9({ value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, -1))), rest: chunk.subarray(size) });
      } catch (error) {
        reject(new NativeError("NATIVE_PROTOCOL", "Invalid native readiness frame", { cause: error }));
      }
    };
    stream.on("data", data).on("error", rejectFrame).on("end", ended).on("close", ended);
    signal.addEventListener("abort", aborted, { once: true });
  });
}
var WindowsHelper = class {
  constructor(owner, config2, transport) {
    this.owner = owner;
    this.config = config2;
    this.transport = transport;
    this.logPath = join7(dirname4(config2.helperPath), "dsh-cua-windows.log");
    this.ready = this.readiness.promise;
    void this.ready.catch(() => {
    });
    this.done = this.run();
    void this.done.catch(() => {
    });
  }
  owner;
  config;
  transport;
  logPath;
  ready;
  done;
  sockets = /* @__PURE__ */ new Set();
  readiness = Promise.withResolvers();
  startup = new AbortController();
  handle;
  phase = "starting";
  stopTimer;
  error;
  get ended() {
    return this.phase === "closing" || this.phase === "closed";
  }
  async stop() {
    if (!this.ended) {
      this.phase = "closing";
      this.startup.abort(new NativeError("NATIVE_CLOSED", "Computer Use is shutting down"));
      this.handle?.stdin?.end();
      this.stopTimer = setTimeout(() => {
        this.handle?.terminate();
      }, this.config.graceMs);
    }
    await this.done;
  }
  async run() {
    const startupTimer = setTimeout(() => {
      this.startup.abort(new NativeError("NATIVE_CONNECT_TIMEOUT", "Windows helper did not become ready before connectTimeoutMs; check helper diagnostics and Windows application-control policy"));
    }, this.config.connectTimeoutMs);
    try {
      const helperPath = await realpath3(this.config.helperPath);
      this.logPath = join7(dirname4(helperPath), "dsh-cua-windows.log");
      const digest3 = createHash4("sha256");
      for await (const chunk of createReadStream(helperPath, { signal: this.startup.signal })) digest3.update(chunk);
      const runtimeKey = digest3.digest("hex");
      const instanceId = randomUUID6().replaceAll("-", "");
      this.startup.signal.throwIfAborted();
      const handle = this.owner.subprocess.spawn({
        argv: [
          helperPath,
          "--serve",
          "--instance-id",
          instanceId,
          "--runtime-key",
          runtimeKey,
          "--connect-timeout-ms",
          String(this.config.connectTimeoutMs),
          "--grace-ms",
          String(this.config.graceMs),
          // The service ends with the last process holding its lifetime Job: this process on Windows,
          // and the connector under WSL, where this process cannot hold Windows handles.
          ...this.transport === "pipe" ? ["--host-pid", String(process.pid)] : []
        ],
        cwd: this.config.cwd,
        graceMs: this.config.graceMs,
        stdio: { stdin: "pipe", stdout: "pipe", stderr: { maxBytes: 65536 } }
      });
      this.handle = handle;
      assert3(handle.stdin && handle.stdout, "The helper requested piped control and readiness streams");
      handle.stdout.on("error", (error) => {
        this.error ??= error;
        this.startup.abort(error);
      });
      const exit = handle.done.then((outcome2) => {
        const diagnostic = handle.collected.stderr?.readFrom(0).text.trim() || "no diagnostic output";
        throw new NativeError(
          "NATIVE_EXITED",
          `Windows helper exited before readiness (${String(outcome2.exitCode)}): ${diagnostic}. Check Windows application-control policy and helper signing.`
        );
      });
      let frame;
      try {
        frame = await Promise.race([firstFrame(handle.stdout, this.startup.signal), exit]);
      } catch (error) {
        if (error instanceof NativeError && error.code === "NATIVE_EOF") await interruptible(exit, this.startup.signal);
        throw error;
      }
      const ready = Started.parse(frame.value);
      if (ready.runtimeKey !== runtimeKey || ready.launcherId !== instanceId || frame.rest.length !== 0)
        throw new NativeError("NATIVE_PROTOCOL", "Windows helper readiness has another identity or unexpected output");
      this.startup.signal.throwIfAborted();
      handle.stdout.on("data", () => {
        this.error ??= new NativeError("NATIVE_PROTOCOL", "Windows helper wrote unsolicited readiness data");
        void this.stop().catch((error) => {
          this.error ??= failure2(error);
        });
      });
      handle.stdout.resume();
      clearTimeout(startupTimer);
      this.phase = "ready";
      this.readiness.resolve(ready);
      const outcome = await handle.done;
      if (!this.ended) this.error ??= new NativeError(
        "NATIVE_EXITED",
        `Windows helper stopped (${String(outcome.exitCode)}, ${String(outcome.signal)}); select applications again`
      );
    } catch (error) {
      this.error ??= failure2(error);
    } finally {
      clearTimeout(startupTimer);
      this.phase = "closing";
      const error = this.error ? withWindowsLog(this.error, this.logPath) : new NativeError("NATIVE_CLOSED", "Windows helper closed; select applications again");
      for (const socket of this.sockets) socket.destroy(error);
      const handle = this.handle;
      try {
        if (handle) {
          handle.stdin?.end();
          const timer = setTimeout(() => {
            handle.terminate();
          }, this.config.graceMs);
          try {
            await handle.done;
            if (!await handle.waitForExit()) throw new NativeError("NATIVE_CLEANUP", "Windows helper process range did not exit");
          } finally {
            clearTimeout(timer);
          }
        }
      } catch (cleanupError) {
        throw withWindowsLog(cleanupError, this.logPath);
      } finally {
        clearTimeout(this.stopTimer);
        this.phase = "closed";
        this.readiness.reject(error);
      }
    }
  }
};
var WindowsChannel = class {
  logPath;
  stdout = new PassThrough2();
  stdin;
  done;
  startup = new AbortController();
  readiness = Promise.withResolvers();
  closed = Promise.withResolvers();
  socket;
  closing = false;
  closeTimer;
  constructor(helper, config2, pollIntervalMs, owner, transport) {
    this.logPath = join7(dirname4(config2.helperPath), "dsh-cua-windows.log");
    this.stdin = new Writable2({
      write: (chunk, _encoding, callback) => {
        void this.readiness.promise.then((socket) => {
          if (this.closing) {
            callback(new NativeError("NATIVE_CLOSED", "Native connection is closing"));
            return;
          }
          try {
            socket.write(chunk, (error) => {
              callback(error ? withWindowsLog(error, this.logPath) : error);
            });
          } catch (error) {
            callback(withWindowsLog(error, this.logPath));
          }
        }, callback);
      },
      final: (callback) => {
        this.close();
        callback();
      },
      destroy: (error, callback) => {
        this.close();
        callback(error);
      }
    });
    for (const stream of [this.stdin, this.stdout]) stream.on("error", () => {
    });
    void this.readiness.promise.catch(() => {
    });
    void this.closed.promise.catch(() => {
    });
    this.done = this.run(helper, config2, pollIntervalMs, owner, transport);
    void this.done.catch(() => {
    });
  }
  close() {
    if (this.closing) return;
    this.closing = true;
    this.startup.abort(new NativeError("NATIVE_CLOSED", "Native connection closed before readiness"));
    if (this.socket && !this.socket.destroyed) this.socket.write('{"type":"close"}\n');
  }
  waitForClose() {
    return this.closed.promise;
  }
  async run(helperPromise, config2, pollIntervalMs, owner, transport) {
    let helper;
    let connection;
    let closed;
    let caught;
    let admitted = false;
    const observation = { acknowledged: false };
    const timer = setTimeout(() => {
      this.startup.abort(new NativeError("NATIVE_CONNECT_TIMEOUT", "Windows native connection exceeded connectTimeoutMs; check helper diagnostics and Windows application-control policy"));
    }, config2.connectTimeoutMs);
    try {
      helper = await interruptible(helperPromise, this.startup.signal);
      const ready = await interruptible(helper.ready, this.startup.signal);
      this.logPath = helper.logPath;
      this.startup.signal.throwIfAborted();
      connection = connectWindowsPipe(owner.subprocess, config2, ready.endpoint, ready.runtimeKey, transport);
      const socket = connection.stream;
      this.socket = socket;
      helper.sockets.add(socket);
      let socketError;
      closed = new Promise((resolve9, reject) => {
        socket.on("error", (error) => {
          socketError = error;
        });
        socket.on("close", () => {
          if (socketError) reject(socketError);
          else if (!observation.acknowledged) reject(new NativeError("NATIVE_EOF", "Windows pipe closed without cleanup acknowledgement"));
          else resolve9();
        });
      });
      void closed.catch(() => {
      });
      const abort = () => {
        socket.destroy(failure2(this.startup.signal.reason));
      };
      this.startup.signal.addEventListener("abort", abort, { once: true });
      try {
        const frame = firstFrame(socket, this.startup.signal);
        void frame.catch(() => {
        });
        await connection.connected;
        this.startup.signal.throwIfAborted();
        {
          const {
            maxRequestBytes,
            maxResponseBytes,
            axTimeoutMs,
            textEventIntervalMs,
            screenshotTimeoutMs,
            timeoutMs,
            graceMs,
            maxClickHoldMs,
            maxDiffNotifications,
            recentActivityWindowMs,
            activityReadKey,
            inputGap
          } = config2;
          socket.write(JSON.stringify({
            type: "hello",
            protocol: 1,
            runtimeKey: ready.runtimeKey,
            config: {
              maxRequestBytes,
              maxResponseBytes,
              axTimeoutMs,
              textEventIntervalMs,
              screenshotTimeoutMs,
              timeoutMs,
              graceMs,
              pollIntervalMs,
              maxClickHoldMs,
              maxDiffNotifications,
              recentActivityWindowMs,
              activityReadKey,
              inputGap
            }
          }) + "\n");
        }
        const response = await frame;
        const accepted = Ready3.parse(response.value);
        if (accepted.runtimeKey !== ready.runtimeKey || accepted.instanceId !== ready.instanceId)
          throw new NativeError("NATIVE_PROTOCOL", "Windows pipe belongs to another helper instance");
        this.startup.signal.throwIfAborted();
        admitted = true;
        this.startup.signal.removeEventListener("abort", abort);
        clearTimeout(timer);
        const close = () => {
          this.closeTimer ??= setTimeout(() => {
            socket.destroy(new NativeError("NATIVE_CLEANUP", "Windows pipe did not acknowledge cleanup"));
          }, config2.graceMs);
        };
        this.startup.signal.addEventListener("abort", close, { once: true });
        let prefix = Buffer.alloc(0);
        const receive = (chunk) => {
          let offset = 0;
          while (offset < chunk.length) {
            const newline = chunk.indexOf(10, offset);
            const end = newline < 0 ? chunk.length : newline + 1;
            const piece = chunk.subarray(offset, end);
            if (prefix !== void 0) prefix = prefix.length + piece.length <= closedFrame.length ? Buffer.concat([prefix, piece]) : void 0;
            if (newline >= 0) {
              if (prefix?.equals(closedFrame)) {
                if (!this.closing) {
                  socket.destroy(new NativeError("NATIVE_PROTOCOL", "Unexpected Windows cleanup acknowledgement"));
                  return;
                }
                observation.acknowledged = true;
              }
              prefix = Buffer.alloc(0);
            }
            offset = end;
          }
          if (!this.closing) this.stdout.write(chunk);
        };
        socket.on("data", receive);
        if (response.rest.length !== 0) receive(response.rest);
        socket.resume();
        this.readiness.resolve(socket);
        try {
          await closed;
        } finally {
          this.startup.signal.removeEventListener("abort", close);
        }
      } finally {
        this.startup.signal.removeEventListener("abort", abort);
      }
    } catch (error) {
      if (helper) this.logPath = helper.logPath;
      const cause = failure2(error);
      if (!this.closing || admitted) caught = withWindowsLog(cause, this.logPath);
      this.readiness.reject(caught ?? cause);
    } finally {
      if (helper) this.logPath = helper.logPath;
      clearTimeout(timer);
      clearTimeout(this.closeTimer);
      this.closing = true;
      this.socket?.destroy();
      if (closed) {
        try {
          await closed;
        } catch (error) {
          if (admitted) caught ??= withWindowsLog(error, this.logPath);
        }
      }
      if (this.socket) helper?.sockets.delete(this.socket);
      let cleanupError;
      try {
        await connection?.dispose();
      } catch (error) {
        cleanupError = withWindowsLog(error, this.logPath);
        caught ??= cleanupError;
      }
      if (admitted && !observation.acknowledged) {
        cleanupError = withWindowsLog(new NativeError("NATIVE_CLEANUP", "Windows pipe ended without native cleanup acknowledgement"), this.logPath);
      }
      this.stdin.destroy();
      if (caught) this.stdout.destroy(caught);
      else this.stdout.end();
      if (cleanupError) this.closed.reject(cleanupError);
      else this.closed.resolve();
    }
    if (caught) throw caught;
  }
};
var WindowsNativeRuntime = class {
  /**
   * @param owner Managed subprocess provider.
   * @param pollIntervalMs Clipboard and application-readiness polling interval.
   * @param transport Resolved native Windows or WSL connection method.
   */
  constructor(owner, pollIntervalMs, transport = "pipe") {
    this.owner = owner;
    this.pollIntervalMs = pollIntervalMs;
    this.transport = transport;
  }
  owner;
  pollIntervalMs;
  transport;
  helper;
  disposal;
  channels = /* @__PURE__ */ new Set();
  /**
   * Connect one Agent without transferring process ownership to that Agent.
   * @param config Executable identity and per-connection limits.
   * @returns The byte stream used by the shared native request client.
   */
  connect(config2) {
    if (this.disposal) throw new NativeError("NATIVE_CLOSED", "Windows Computer Use is disposed");
    const acquire = async () => {
      if (this.helper?.ended) await this.helper.done;
      if (this.disposal) throw new NativeError("NATIVE_CLOSED", "Windows Computer Use is disposed");
      if (!this.helper || this.helper.ended) this.helper = new WindowsHelper(this.owner, config2, this.transport);
      return this.helper;
    };
    const channel = new WindowsChannel(acquire(), config2, this.pollIntervalMs, this.owner, this.transport);
    this.channels.add(channel);
    void channel.done.then(() => this.channels.delete(channel), () => this.channels.delete(channel));
    return channel;
  }
  /** Close Agent pipes and join this Host's connector; other Hosts retain their service leases. */
  dispose() {
    return this.disposal ??= (async () => {
      for (const channel of this.channels) channel.close();
      const channels = await Promise.allSettled([...this.channels].map((channel) => channel.waitForClose()));
      let processError;
      try {
        await this.helper?.stop();
      } catch (error) {
        processError = error;
      }
      const errors = [];
      for (const result of channels) {
        if (result.status === "rejected") errors.push(result.reason);
      }
      if (processError !== void 0) errors.push(processError);
      if (errors.length) throw new AggregateError(errors, "Windows Computer Use cleanup failed");
    })();
  }
};

// third_party/dsh-cua/packages/computer-use/cua-windows/src/input-gap.ts
import Schema5 from "@deepseek-ai/schemastery";
function inputGapSchema2(quietForMs, maxWaitMs, events) {
  const milliseconds = () => Schema5.number().step(1).min(1).max(2 ** 31 - 1);
  return Schema5.object({
    quietForMs: milliseconds().default(quietForMs),
    maxWaitMs: milliseconds().default(maxWaitMs),
    events: Schema5.union([Schema5.const("keyboard"), Schema5.const("all")]).default(events)
  }).default({});
}
var InputGapConfig2 = Schema5.object({
  show: Schema5.union([Schema5.const("off"), inputGapSchema2(500, 2e3, "keyboard")]).default("off"),
  activate: inputGapSchema2(1e3, 4e3, "keyboard"),
  useSystemInput: inputGapSchema2(500, 1e3, "all")
}).default({});

// third_party/dsh-cua/packages/computer-use/cua-windows/src/guidance.ts
var PLATFORM_GUIDANCE2 = "Windows: accessibility tree operations are available only at window level. Simulated mouse and keyboard input are available at window level. Supported modifiers: ctrl, alt, shift, win. control is an alias for ctrl.";
var methodDetails = /* @__PURE__ */ new Map([
  ["cua.listApps", "Windows aggregates applications from eligible visible top-level windows in the current Windows session."],
  ["cua.getApp", "Pass an exact id from listApps or findApps, or an existing absolute .exe path. After consent, applications with isRunning: false are launched. Application windows may take a few seconds to appear after launch and may belong to a different application ID. Refresh getWindows after a short wait; use listApps or findApps to locate and select the owning application when needed, then choose its window."],
  ["cua.findApps", "Windows searches installed applications listed in StartApps. This list may be incomplete; if an application is not found, ask the user for its location. An absolute .exe path can also be queried directly."],
  ["app.launch", "A single-instance application may only activate its existing instance. The launched instance may be associated with a different application ID."],
  ["getAccessibilityTree", 'Set the node count or depth for one read. Windows accepts maxElements from 1 to 10000 and maxDepth from 1 to 100. Omitted limits use the provider settings; maxDepth=1 includes only the window root. If the tree is truncated, select a narrower window or increase the relevant limit. includeMenus expands menu contents. Element IDs are UI Automation RuntimeIds formatted as slash-separated integer strings, such as "12/345/6". Pass the complete string unchanged as elementId. Each element lists all its supported patterns, not action names. Disabled is an observed state, not a prohibition on attempting an operation.'],
  ["listActions", 'Actions use case-sensitive Pattern.Action names, such as "Invoke.Invoke", "Toggle.Toggle", and "ExpandCollapse.Expand". Each pattern has a known set of native UI Automation operations. One pattern can expose multiple actions. Use a known operation of an advertised pattern directly; call listActions when you need to confirm the exposed operations. Query methods are not exposed through performAction.'],
  ["invoke", "The provider chooses default action for well-known patterns. A failed operation is not retried through another pattern or simulated input."],
  ["typeText", "Type literal text at the app's current focus. Sends text one UTF-16 code unit at a time; surrogate pairs and multi-code-point characters or sequences may not be supported, and target programs may not respond to line breaks or other control characters."],
  ["paste", "Write text or HTML to the system clipboard, overwriting the existing contents without restoring them, and send Ctrl+V to the target window as the paste convention."],
  ["performAction", 'Use the exact Pattern.Action name. Omit argument or pass null for a parameter-free operation. Pass a single parameter as its direct JSON value; pass multiple parameters as an object using their native names. Enum values use their exact names as strings. Examples: await win.performAction(id, "Value.SetValue", "hello"); await win.performAction(id, "Window.SetWindowVisualState", "Normal"); await win.performAction(id, "Transform.Resize", { width: 800, height: 600 }).']
]);
var backgroundInputNotes = `Windows posts background keyboard and mouse input via PostMessage. Known limits:
- Simulated keyboard does not support UWP applications because AttachThreadInput is unavailable.
- Modifier and multi-key combinations can be unreliable because of PostMessage limits.
- Simulated mouse does not support UI frameworks with EnableMouseInPointer enabled, including UWP, WPF, and WinUI; Chromium-based applications are known to work.`;
var systemInputNotes = `With useSystemInput: true, Windows posts system input via SendInput. Known limits:
- Input may not be received when the user changes focus mid-operation.
- Raw-input enabled games do not process SendInput.`;
var catalog = `${PLATFORM_GUIDANCE2}

${COMMON_GUIDANCE.replace(
  /^CuaAppInfo = .*$/m,
  "$& Windows application IDs are opaque selectors. Copy the returned id unchanged; do not construct an ID from an application name or executable. An executable hosting multiple applications requires a specific returned id. Windows records have identity: null."
).replace(/^- ([\w.]+)\(.*$/gm, (entry, method) => {
  const detail = methodDetails.get(method);
  if (!detail) return entry;
  if (method === "getAccessibilityTree" || method === "typeText" || method === "paste") return `${entry.replace(/ — .*$/, "")} \u2014 ${detail}`;
  return `${entry} ${detail}`;
})}`;
function windowsGuidance(systemInput, inputGap = InputGapConfig2({}), activityEnabled = true) {
  const notes = systemInput ? `${backgroundInputNotes}
${systemInputNotes}` : backgroundInputNotes;
  function requirement(action, gap) {
    const input2 = gap.events === "keyboard" ? "keyboard" : "desktop";
    return `- ${action} requires ${gap.quietForMs} ms without ${input2} input and waits up to ${gap.maxWaitMs} ms.`;
  }
  const waiting = [
    "Before dispatch, Windows checks for a quiet interval. If input is recent, it checks again at the interval shown below and once at the deadline.",
    ""
  ];
  if (inputGap.show === "off") waiting.push("- `show()` does not wait for an input gap.");
  else waiting.push(requirement("`show()`", inputGap.show));
  waiting.push(
    requirement("`activate()`", inputGap.activate),
    requirement("A Windows `typeText()`, `paste()` or `scroll()` call", inputGap.useSystemInput)
  );
  if (systemInput) waiting.push(`${requirement("An action using `useSystemInput: true`", inputGap.useSystemInput)} Explicit releases skip this check.`);
  waiting.push(
    "",
    "Application launch uses the activate() policy because Windows may bring the application to the foreground.",
    "USER_ACTIVE means the helper exhausted the wait budget and the action was not dispatched. Continue with background work if possible, or wait for the user before retrying."
  );
  const paragraphs = [catalog.replace(PLATFORM_INPUT_NOTES, `${notes}

`), waiting.join("\n")];
  if (activityEnabled) paragraphs.push("After you read or act on a window, a notice identifies the first subsequent interaction by another agent or external input during its watch interval. Check the window before using an earlier observation.");
  return paragraphs.join("\n\n");
}
var GUIDANCE2 = windowsGuidance(false);

// third_party/dsh-cua/packages/computer-use/cua-windows/src/recent-activity.ts
import { AsyncLocalStorage as AsyncLocalStorage4 } from "node:async_hooks";
import { randomUUID as randomUUID7 } from "node:crypto";
import { z as z23 } from "zod";
var Rows2 = z23.array(z23.object({
  appHandle: z23.string().min(1).transform((handle) => handle),
  windowId: z23.string().regex(/^[1-9][0-9]{0,9}$/),
  source: z23.enum(["agent", "external-input"])
}).strict());
var noop3 = () => {
};
var AppOperation2 = z23.object({ params: z23.object({ appHandle: z23.string() }) });
var windowList2 = new Intl.ListFormat("en", { type: "conjunction" });
function activityText2(rows) {
  const windows = { "external-input": /* @__PURE__ */ new Set(), agent: /* @__PURE__ */ new Set() };
  for (const { source, windowId: windowId2 } of rows) windows[source].add(windowId2);
  const lines = [];
  for (const source of ["external-input", "agent"]) {
    const ids = [...windows[source]].sort((a, b) => Number(a) - Number(b));
    if (!ids.length) continue;
    const actor = source === "agent" ? "Another agent" : "A user or an automated program";
    const noun = ids.length === 1 ? "window" : "windows";
    lines.push(`${actor} interacted with ${noun} ${windowList2.format(ids)}.`);
  }
  const body = windows["external-input"].size + windows.agent.size === 1 ? `${lines[0]} Check its current state before acting on an earlier observation.` : [...lines, "Recheck any listed window before relying on an earlier observation."].join("\n");
  return `<system-reminder>
${body}
</system-reminder>`;
}
function watchWindowActivity2(ctx2, config2, runtime) {
  const calls = new AsyncLocalStorage4();
  const owners = /* @__PURE__ */ new WeakMap();
  const lifetime2 = new AbortController();
  ctx2.effect(() => () => {
    lifetime2.abort();
  });
  ctx2.on("tools/execute", (exec, next) => {
    const { agent, definition } = exec;
    if (exec.name !== "cua" || !agent || !definition) return next();
    const existing = owners.get(agent);
    if (existing && !existing.used && AppOperation2.safeParse(exec.arguments).success) existing.used = true;
    const { callId, rootCallId, token, name: name6 } = exec;
    const verify = async (appHandle, signal) => {
      const args = { method: "listWindows", params: { appHandle } };
      await definition.execute(args, {
        arguments: args,
        agent,
        name: name6,
        callId,
        rootCallId,
        token,
        signal,
        deferContext: noop3,
        concludeTurn: noop3
      });
    };
    return calls.run({ agent, verify }, next);
  });
  const createChannel = (owner, native) => {
    const call = calls.getStore();
    const { recentActivityWindowMs, inputGap, maxDiffNotifications } = config2;
    const bounds2 = { ...native, inputGap, recentActivityWindowMs, maxDiffNotifications };
    if (!call) return runtime.connect(bounds2);
    const readKey = randomUUID7();
    const closed = new AbortController();
    const channel = runtime.connect({ ...bounds2, activityReadKey: readKey });
    let reader;
    const entry = {
      signal: closed.signal,
      verify: call.verify,
      staged: [],
      used: false,
      take: (signal) => {
        reader ??= new NativeClient(owner, native, (_host, bounds3) => runtime.connect({ ...bounds3, recentActivityWindowMs: "off", inputGap }));
        return reader.request("takeWindowActivity", { readKey }, signal);
      }
    };
    owners.set(call.agent, entry);
    const close = () => {
      closed.abort();
      if (owners.get(call.agent) === entry) owners.delete(call.agent);
    };
    const done = (async () => {
      try {
        await channel.done;
      } finally {
        close();
        await reader?.dispose();
      }
    })();
    return {
      stdin: channel.stdin,
      stdout: channel.stdout,
      done,
      close() {
        close();
        channel.close();
      },
      async waitForClose() {
        try {
          await channel.waitForClose();
        } finally {
          await reader?.dispose();
        }
      }
    };
  };
  ctx2.on("agent/pre-step", async ({ agent, signal }, next) => {
    const decision = await next();
    const owner = owners.get(agent);
    if (decision.kind === "reject" || !owner?.used || signal.aborted) return decision;
    const connection = AbortSignal.any([owner.signal, lifetime2.signal]);
    const active2 = AbortSignal.any([signal, connection]);
    const cancelled = () => active2.aborted;
    try {
      const result = owner.read ? await owner.read.client.request("takeWindowActivity", {}, connection) : await owner.take(connection);
      owner.staged.push(...Rows2.parse(result));
    } catch (error) {
      if (!connection.aborted) ctx2.logger.warn("Could not collect window activity: %s", error);
    }
    if (cancelled() || !owner.staged.length) return decision;
    const allowed = /* @__PURE__ */ new Set();
    for (const handle of new Set(owner.staged.map((row) => row.appHandle))) {
      try {
        if (owner.read) await owner.read.access.readCached(owner.read.client, handle, active2, () => Promise.resolve());
        else await owner.verify(handle, active2);
        allowed.add(handle);
      } catch (error) {
        if (cancelled()) break;
        ctx2.logger.warn("Could not verify window activity: %s", error);
      }
    }
    if (cancelled()) return decision;
    const rows = owner.staged.splice(0).filter((row) => allowed.has(row.appHandle));
    if (!rows.length) return decision;
    const notice = createUserMessage({
      source: { kind: "cua-activity", form: "notice", summary: "Computer use activity update" },
      content: [{ type: "text", text: activityText2(rows) }]
    });
    return { ...decision, messages: [...decision.messages, notice] };
  }, { prepend: true });
  return { createChannel, windowRead(read) {
    const owner = owners.get(read.agent);
    if (owner) {
      owner.read = read;
      owner.used = true;
    }
    return noop3;
  } };
}

// third_party/dsh-cua/packages/computer-use/cua-windows/src/windows-host.ts
import { createHash as createHash5 } from "node:crypto";
import { chmod as chmod2, mkdir as mkdir4, readFile as readFile5 } from "node:fs/promises";
import { join as join8, win32 } from "node:path";

// third_party/dsh-cua/packages/util/native-command/src/host-environment.ts
import { release } from "node:os";
function isWsl(facts = {}) {
  if ((facts.platform ?? process.platform) !== "linux") return false;
  const env = facts.env ?? process.env;
  return Boolean(env.WSL_DISTRO_NAME || env.WSL_INTEROP) || (facts.osRelease ?? release()).toLowerCase().includes("microsoft");
}

// third_party/dsh-cua/packages/util/native-command/src/file-applications-windows.ts
var WINDOWS_ASSOCIATIONS = String.raw`
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

public static class DshFileAssociations {
  [ComImport, Guid("973810ae-9599-4b88-9e4d-6ee98c9552da"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IEnumHandlers {
    [PreserveSig] int Next(uint count, out IHandler handler, out uint fetched);
  }
  [ComImport, Guid("f04061ac-1659-4a3f-a954-775aa57fc083"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IHandler {
    void GetName([MarshalAs(UnmanagedType.LPWStr)] out string name);
    void GetUIName([MarshalAs(UnmanagedType.LPWStr)] out string name);
    void GetIconLocation([MarshalAs(UnmanagedType.LPWStr)] out string path, out int index);
    [PreserveSig] int IsRecommended();
    void MakeDefault([MarshalAs(UnmanagedType.LPWStr)] string description);
    void Invoke(IDataObject data);
    void CreateInvoker(IDataObject data, [MarshalAs(UnmanagedType.Interface)] out object invoker);
  }
  [ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IShellItem {
    void BindToHandler(IntPtr context, ref Guid handler, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IDataObject data);
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHAssocEnumHandlers(string extension, uint filter, out IEnumHandlers handlers);
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHCreateItemFromParsingName(string path, IntPtr context, ref Guid iid, out IShellItem item);
  [DllImport("shlwapi.dll", CharSet = CharSet.Unicode)]
  static extern int AssocQueryString(uint flags, uint kind, string association, string extra, StringBuilder output, ref uint size);
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
  static extern int SHDefExtractIcon(string path, int index, uint flags, out IntPtr large, out IntPtr small, uint size);
  [DllImport("user32.dll")]
  static extern bool DestroyIcon(IntPtr icon);
  [DllImport("shlwapi.dll", CharSet = CharSet.Unicode)]
  static extern int SHLoadIndirectString(string source, StringBuilder output, uint size, IntPtr reserved);

  [DllImport("shlwapi.dll", PreserveSig = false)]
  static extern void SHCreateThreadRef(IntPtr count, out IntPtr reference);
  [DllImport("shlwapi.dll", PreserveSig = false)]
  static extern void SHSetThreadRef(IntPtr reference);
  [DllImport("shell32.dll")]
  static extern void SHSetInstanceExplorer(IntPtr reference);
  [StructLayout(LayoutKind.Sequential)]
  struct Message {
    public IntPtr window;
    public uint message;
    public UIntPtr wParam;
    public IntPtr lParam;
    public uint time;
    public int x, y;
    public uint reserved;
  }
  [DllImport("user32.dll", SetLastError = true)]
  static extern UIntPtr SetTimer(IntPtr window, UIntPtr id, uint milliseconds, IntPtr callback);
  [DllImport("user32.dll")]
  static extern bool KillTimer(IntPtr window, UIntPtr id);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  static extern int GetMessage(out Message message, IntPtr window, uint min, uint max);
  [DllImport("user32.dll")]
  static extern bool TranslateMessage(ref Message message);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  static extern IntPtr DispatchMessage(ref Message message);

  // Shell handlers may return before their asynchronous launch work releases the host.
  // The shared Shell reference, rather than an arbitrary delay, owns that lifetime.
  static void WithShellLifetime(Action action) {
    IntPtr count = Marshal.AllocHGlobal(sizeof(int));
    IntPtr reference = IntPtr.Zero;
    try {
      Marshal.WriteInt32(count, 0);
      SHCreateThreadRef(count, out reference);
      SHSetThreadRef(reference);
      SHSetInstanceExplorer(reference);
      int owned = Marshal.ReadInt32(count);
      try { action(); }
      finally {
        if (Marshal.ReadInt32(count) > owned) {
          // USER_TIMER_MINIMUM wakes the STA to inspect the reference count while dispatching COM work.
          UIntPtr timer = SetTimer(IntPtr.Zero, UIntPtr.Zero, 10, IntPtr.Zero);
          if (timer == UIntPtr.Zero) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
          try {
            while (Marshal.ReadInt32(count) > owned) {
              Message message;
              if (GetMessage(out message, IntPtr.Zero, 0, 0) <= 0) throw new InvalidOperationException("Shell handoff message loop ended");
              TranslateMessage(ref message);
              DispatchMessage(ref message);
            }
          } finally { KillTimer(IntPtr.Zero, timer); }
        }
      }
    } finally {
      SHSetInstanceExplorer(IntPtr.Zero);
      SHSetThreadRef(IntPtr.Zero);
      int remaining = reference == IntPtr.Zero ? 0 : Marshal.Release(reference);
      // An interrupted drain leaves its counter owned by the terminating helper process.
      if (remaining == 0) Marshal.FreeHGlobal(count);
    }
  }

  public sealed class Application {
    public string id;
    public string name;
    public string icon;
    public bool @default;
  }
  static string Associated(string extension, uint kind) {
    uint size = 0;
    AssocQueryString(0, kind, extension, null, null, ref size);
    if (size == 0) return null;
    var text = new StringBuilder((int)size);
    return AssocQueryString(0, kind, extension, null, text, ref size) == 0 ? text.ToString() : null;
  }
  // Resolve a packaged application's indirect icon reference, for example
  // @{Microsoft.WindowsNotepad_...?ms-resource://.../NotepadAppList.png}, to
  // the resource file the Shell would draw; an unresolved reference is null.
  static string ResolveIndirectIcon(string source) {
    var output = new StringBuilder(1024);
    return SHLoadIndirectString(source, output, (uint)output.Capacity, IntPtr.Zero) == 0 ? output.ToString() : null;
  }
  // Read one icon source into a 32px PNG: an image file directly, otherwise the
  // resource the Shell extracts at the given index. A missing resource is null.
  static string PngFromIconSource(string source, int index) {
    IntPtr large = IntPtr.Zero, small = IntPtr.Zero;
    try {
      if (Path.GetExtension(source).Equals(".png", StringComparison.OrdinalIgnoreCase)) {
        using (var original = Image.FromFile(source))
        using (var resized = new Bitmap(original, new Size(32, 32)))
        using (var stream = new MemoryStream()) {
          resized.Save(stream, ImageFormat.Png);
          return "data:image/png;base64," + Convert.ToBase64String(stream.ToArray());
        }
      }
      if (SHDefExtractIcon(source, index, 0, out large, out small, 32) != 0 || large == IntPtr.Zero) return null;
      using (var image = Icon.FromHandle(large))
      using (var bitmap = image.ToBitmap())
      using (var stream = new MemoryStream()) {
        bitmap.Save(stream, ImageFormat.Png);
        return "data:image/png;base64," + Convert.ToBase64String(stream.ToArray());
      }
    } catch (Exception) {
      // Missing icon resources do not make the application unusable.
      return null;
    } finally {
      if (large != IntPtr.Zero) DestroyIcon(large);
      if (small != IntPtr.Zero) DestroyIcon(small);
    }
  }
  // Best-effort fallback: some handlers return their executable path from GetName, but a
  // packaged handler's name may be an AUMID or family name, which extracts no icon.
  static string IconData(IHandler handler, string id) {
    string source = null; int index = 0;
    try { handler.GetIconLocation(out source, out index); } catch (Exception) {
      // A handler without a drawable icon location falls back to its name.
    }
    if (!String.IsNullOrEmpty(source)) {
      source = Environment.ExpandEnvironmentVariables(source);
      if (source.StartsWith("@{", StringComparison.Ordinal) && source.EndsWith("}", StringComparison.Ordinal)) {
        var resolved = ResolveIndirectIcon(source);
        if (!String.IsNullOrEmpty(resolved)) source = resolved;
      }
      var icon = PngFromIconSource(source, index);
      if (icon != null) return icon;
    }
    return String.IsNullOrEmpty(id) || String.Equals(id, source, StringComparison.OrdinalIgnoreCase)
      ? null
      : PngFromIconSource(id, 0);
  }
  static void Visit(string path, Action<IHandler> visit) {
    var extension = Path.GetExtension(path);
    if (extension.Length == 0) return;
    IEnumHandlers handlers;
    SHAssocEnumHandlers(extension, 0, out handlers);
    try {
      while (true) {
        IHandler handler; uint fetched;
        int result = handlers.Next(1, out handler, out fetched);
        Marshal.ThrowExceptionForHR(result);
        if (result != 0 || fetched == 0) break;
        try { visit(handler); } finally { Marshal.FinalReleaseComObject(handler); }
      }
    } finally { Marshal.FinalReleaseComObject(handlers); }
  }
  public static Application[] List(string path) {
    var extension = Path.GetExtension(path);
    var executable = extension.Length == 0 ? null : Associated(extension, 2);
    var appId = extension.Length == 0 ? null : Associated(extension, 21);
    var apps = new List<Application>();
    var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    Visit(path, delegate(IHandler handler) {
      string id, name;
      handler.GetName(out id); handler.GetUIName(out name);
      if (!seen.Add(id)) return;
      apps.Add(new Application { id = id, name = name, icon = IconData(handler, id),
        @default = String.Equals(id, executable, StringComparison.OrdinalIgnoreCase) || String.Equals(id, appId, StringComparison.OrdinalIgnoreCase) });
    });
    return apps.ToArray();
  }
  public static void Open(string path, string application) {
    WithShellLifetime(delegate { OpenRegistered(path, application); });
  }
  static void OpenRegistered(string path, string application) {
    bool opened = false;
    Visit(path, delegate(IHandler handler) {
      string id; handler.GetName(out id);
      if (opened || !String.Equals(id, application, StringComparison.OrdinalIgnoreCase)) return;
      var iid = typeof(IShellItem).GUID;
      IShellItem item;
      SHCreateItemFromParsingName(path, IntPtr.Zero, ref iid, out item);
      IDataObject data = null;
      try {
        var bhid = new Guid("b8c0bd9f-ed24-455c-83e6-d5390c4fe8c4");
        var dataIid = typeof(IDataObject).GUID;
        item.BindToHandler(IntPtr.Zero, ref bhid, ref dataIid, out data);
        handler.Invoke(data);
        opened = true;
      } finally {
        if (data != null) Marshal.FinalReleaseComObject(data);
        Marshal.FinalReleaseComObject(item);
      }
    });
    if (!opened) throw new InvalidOperationException("Application is not registered for this file");
  }
}`;

// third_party/dsh-cua/packages/computer-use/cua-windows/src/windows-host.ts
import { z as z24 } from "zod";
function windowsHost(facts = {}) {
  if ((facts.platform ?? process.platform) === "win32") return "windows";
  if (isWsl(facts)) return "wsl";
  throw new NativeError("UNSUPPORTED", "Windows Computer Use requires native Windows or WSL; ordinary Linux is unsupported");
}
async function command(spec, argv) {
  spec.signal.throwIfAborted();
  const signal = AbortSignal.any([spec.signal, AbortSignal.timeout(spec.timeoutMs)]);
  const handle = spec.subprocess.spawn({
    argv,
    cwd: process.cwd(),
    signal,
    graceMs: spec.graceMs,
    stdio: { stdin: "ignore", stdout: { maxBytes: 8192 }, stderr: { maxBytes: 8192 } }
  });
  try {
    const outcome = await handle.done;
    signal.throwIfAborted();
    if (outcome.exitCode !== 0 || outcome.signal !== null)
      throw new NativeError("WSL_INTEROP", `Windows interoperation failed: ${handle.collected.stderr?.readFrom(0).text ?? outcome.exitCode}`);
    return handle.collected.stdout?.readFrom(0).text.trim() ?? "";
  } finally {
    handle.terminate();
    if (!await handle.waitForExit()) throw new NativeError("NATIVE_CLEANUP", "Windows preparation process did not exit");
  }
}
async function prepareWsl(spec) {
  const script = "[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false); @{ architecture = [Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant(); cache = [IO.Path]::Combine([Environment]::GetFolderPath('LocalApplicationData'), 'DeepSeekHarness', 'cua') } | ConvertTo-Json -Compress";
  try {
    const output = await command(spec, [spec.powershellPath, "-NoProfile", "-NonInteractive", "-Command", script]);
    const result = z24.object({ architecture: z24.enum(["x64", "arm64"]), cache: z24.string().refine((value) => win32.isAbsolute(value)) }).strict().parse(JSON.parse(output));
    const cacheDirectory = await command(spec, ["wslpath", "-u", result.cache]);
    if (!cacheDirectory.startsWith("/")) throw new NativeError("WSL_INTEROP", "wslpath did not return an absolute cache directory");
    return { architecture: result.architecture, cacheDirectory };
  } catch (error) {
    spec.signal.throwIfAborted();
    throw new NativeError("WSL_INTEROP", "WSL cannot prepare Windows Computer Use; check Windows interoperation and windowsPowerShellPath", { cause: error });
  }
}
async function retainWslHelper(helperPath, cacheDirectory, signal) {
  const bytes = await readFile5(helperPath, { signal });
  const digest3 = createHash5("sha256").update(bytes).digest("hex");
  const directory = join8(cacheDirectory, digest3);
  const retained = join8(directory, "dsh-cua-windows.exe");
  await mkdir4(directory, { recursive: true });
  let existing;
  try {
    existing = await readFile5(retained, { signal });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  signal.throwIfAborted();
  if (existing && !existing.equals(bytes)) throw new NativeError("NATIVE_STARTUP", "The cached Windows helper does not match its executable digest");
  if (!existing) await writeFileAtomic(retained, bytes, { mode: 493 });
  await chmod2(retained, 493);
  signal.throwIfAborted();
  return retained;
}

// third_party/dsh-cua/packages/computer-use/cua-windows/src/index.ts
var CAPABILITIES2 = {
  platform: "windows",
  methods: [
    "getCapabilities",
    "listApps",
    "findApps",
    "getApp",
    "launchApp",
    "activate",
    "show",
    "listWindows",
    "getState",
    "listActions",
    "getActionSchema",
    "performAction",
    "invoke",
    "mouseMove",
    "toggleMouse",
    "click",
    "setValue",
    "selectText",
    "typeText",
    "paste",
    "pressKey",
    "sendKeyEvent",
    "scroll",
    "drag",
    "screenshot"
  ],
  appLevelAccessibility: false,
  systemInput: true,
  keyboard: ["window"],
  browser: false,
  coordinateSpace: "screenshot-pixels"
};
var name3 = "cua-windows";
var inject3 = ["computerUse", "tools", "systemPrompt", "subprocess", "agents"];
var Config5 = Schema6.object({
  ...CuaConfigFields,
  inputGap: InputGapConfig2,
  timeoutMs: CuaConfigFields.timeoutMs.default(6e4),
  connectTimeoutMs: CuaConfigFields.connectTimeoutMs.default(6e5),
  screenshotTimeoutMs: CuaConfigFields.screenshotTimeoutMs.default(6e4),
  axTimeoutMs: CuaConfigFields.axTimeoutMs.default(6e4),
  // Currently unused on Windows: paste does not wait for clipboard consumption.
  pasteReadTimeoutMs: CuaConfigFields.pasteReadTimeoutMs.default(6e4),
  graceMs: CuaConfigFields.graceMs.default(6e4),
  recentActivityWindowMs: Schema6.union([Schema6.const("off"), Schema6.number().step(1).min(1).max(2 ** 31 - 1)]).default(3e4),
  windowsPowerShellPath: Schema6.string().min(1).default("powershell.exe"),
  pollIntervalMs: Schema6.number().step(1).min(1).max(2 ** 31 - 1).default(25),
  maxDiffNotifications: Schema6.number().step(1).min(1).max(2 ** 31 - 1),
  textEventIntervalMs: CuaConfigFields.textEventIntervalMs.default(0),
  maxRequestBytes: CuaConfigFields.maxRequestBytes.max(2 ** 31 - 1),
  maxResponseBytes: CuaConfigFields.maxResponseBytes.max(2 ** 31 - 1),
  maxClipboardBytes: CuaConfigFields.maxClipboardBytes.max(2 ** 31 - 1)
});
async function apply3(ctx2, config2) {
  const host2 = windowsHost();
  if (config2.helperPath !== void 0 && !isAbsolute4(config2.helperPath)) throw new Error("Windows CUA helperPath must be absolute");
  const controller = new AbortController();
  const prepare = async () => {
    const wsl = host2 === "wsl" ? await prepareWsl({
      subprocess: ctx2.subprocess,
      signal: controller.signal,
      timeoutMs: config2.timeoutMs,
      graceMs: config2.graceMs,
      powershellPath: config2.windowsPowerShellPath
    }) : void 0;
    let helperPath2 = config2.helperPath;
    if (helperPath2 === void 0) {
      const architecture = wsl?.architecture ?? nativeHostArchitecture2(process.platform, process.arch);
      helperPath2 = await prepareNativeExecutable2({
        packageRoot: resolve4(fileURLToPath4(new URL("..", import.meta.url))),
        architecture,
        subprocess: ctx2.subprocess,
        timeoutMs: config2.buildTimeoutMs,
        graceMs: config2.graceMs,
        signal: controller.signal
      });
    }
    return wsl ? retainWslHelper(helperPath2, wsl.cacheDirectory, controller.signal) : helperPath2;
  };
  const prepared = prepare();
  ctx2.effect(() => async () => {
    controller.abort();
    await prepared.catch(() => {
    });
  }, "cua-windows.native-preparation");
  const helperPath = await prepared;
  controller.signal.throwIfAborted();
  const runtime = new WindowsNativeRuntime(ctx2, config2.pollIntervalMs, host2 === "wsl" ? "stdio" : "pipe");
  installCua(ctx2, config2, {
    helperPath,
    ...config2.recentActivityWindowMs === "off" ? { createChannel: (_owner, native) => runtime.connect({
      ...native,
      inputGap: config2.inputGap,
      recentActivityWindowMs: "off",
      maxDiffNotifications: config2.maxDiffNotifications
    }) } : watchWindowActivity2(ctx2, config2, runtime),
    getGuidance: (_kind, systemInput) => windowsGuidance(systemInput, config2.inputGap, config2.recentActivityWindowMs !== "off"),
    capabilities: CAPABILITIES2,
    disposeNative: () => runtime.dispose(),
    heldInputState: true,
    permissionParameters: (_method, permission) => ({ permission })
  });
}

// third_party/dsh-cua/packages/computer-use/computer-use/src/index.ts
var ComputerUseRegistry = class extends cordis_exports.Service {
  registration;
  constructor(ctx2) {
    super(ctx2, "computerUse");
  }
  /** Name of the registered provider, including while its resources are closing. */
  get providerName() {
    return this.registration;
  }
  /**
   * Reserve the sole provider slot until the contribution is disposed.
   * A second registration fails even when it repeats the current name. Providers
   * must stop their tools and await owned work before releasing this registration.
   * @param name - provider-owned name used in registration diagnostics.
   * @returns the effect disposer for this exact registration.
   */
  register(name6) {
    if (this.registration !== void 0) {
      throw new Error(`computer use provider "${this.registration}" is already registered`);
    }
    return this.ctx.effect(() => {
      this.registration = name6;
      return () => {
        this.registration = void 0;
      };
    }, "computerUse.register()");
  }
};
var src_default5 = ComputerUseRegistry;

// third_party/dsh-tools/packages/core/tool-registry-native/src/index.ts
var src_exports4 = {};
__export(src_exports4, {
  NativeToolRegistry: () => NativeToolRegistry,
  apply: () => apply4,
  inject: () => inject4,
  name: () => name4
});
var name4 = "native-tool-registry";
var inject4 = ["tools"];
function apply4(ctx2) {
  ctx2.tools.setRoot(new NativeToolRegistry());
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/index.ts
import { join as join13 } from "node:path";
import z25 from "@deepseek-ai/schemastery";

// third_party/dsh-tools/packages/util/home-paths/src/index.ts
import { homedir } from "node:os";
import { basename, dirname as dirname5, join as join9, resolve as resolve5 } from "node:path";
var DSH_HOME_DIR_NAME = ".dsh";
var DEFAULT_DSH_HOME_DISPLAY = `~/${DSH_HOME_DIR_NAME}`;
var DSH_HOME_ENV = "DSH_HOME";
var AGENTS_HOME_DIR_NAME = ".agents";
var DEFAULT_AGENTS_HOME_DISPLAY = `~/${AGENTS_HOME_DIR_NAME}`;
function defaultDshHome() {
  return join9(homedir(), DSH_HOME_DIR_NAME);
}
function expandHomePath(path2) {
  if (path2 === "~") return homedir();
  if (path2.startsWith("~/") || path2.startsWith("~\\")) return join9(homedir(), path2.slice(2));
  return path2;
}
function resolveRoot(configured, env, envName, fallback) {
  const fromEnv = env[envName];
  const selected = configured ?? (fromEnv !== void 0 && fromEnv.trim().length > 0 ? fromEnv : fallback());
  return resolve5(expandHomePath(selected));
}
function resolveDshHome(configured, env = process.env) {
  return resolveRoot(configured, env, DSH_HOME_ENV, defaultDshHome);
}
function dshCachePath(optionsOrSegment = {}, ...segments) {
  if (typeof optionsOrSegment === "string") return dshPath("cache", optionsOrSegment, ...segments);
  return dshPath({ category: "cache", dshHome: optionsOrSegment.dshHome }, ...segments);
}
function dshPath(location, ...segments) {
  const { category, dshHome } = typeof location === "string" ? { category: location, dshHome: void 0 } : location;
  return join9(resolveDshHome(dshHome), category, ...segments);
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/compression-limiter.ts
function compressionFailure(reason) {
  return reason instanceof Error ? reason : new Error("Image compression task rejected with a non-Error value.", { cause: reason });
}
var CompressionLimiter = class {
  /**
   * @param concurrency - positive maximum number of active tasks.
   */
  constructor(concurrency) {
    this.concurrency = concurrency;
  }
  concurrency;
  active = 0;
  waiting = [];
  /**
   * Run one task after an instance slot becomes available.
   * @param task - compression operation occupying one slot until settlement.
   * @returns the task result.
   */
  run(task) {
    return new Promise((resolve9, reject) => {
      const start2 = () => {
        this.active += 1;
        const release2 = () => {
          this.active -= 1;
          this.waiting.shift()?.();
        };
        void Promise.resolve().then(task).then(
          (value) => {
            release2();
            resolve9(value);
          },
          (error) => {
            release2();
            reject(compressionFailure(error));
          }
        );
      };
      if (this.active < this.concurrency) start2();
      else this.waiting.push(start2);
    });
  }
};

// third_party/dsh-tools/packages/attachment/attachment-local/src/store.ts
import { createHash as createHash6, randomUUID as randomUUID8 } from "node:crypto";
import { constants as constants4, createReadStream as createReadStream2 } from "node:fs";
import { chmod as chmod3, link, mkdir as mkdir5, open, readFile as readFile6, unlink } from "node:fs/promises";
import { dirname as dirname6, join as join10, parse as parse3, resolve as resolve6 } from "node:path";

// third_party/dsh-tools/packages/attachment/attachment-local/src/encoding.ts
var IMAGE_ENCODING_QUALITIES = [85, 75, 60];
var WEBP_ENCODING_EFFORT = 0;
async function encode(pipeline2, mediaType, quality) {
  const encoded = mediaType === "image/webp" ? pipeline2.webp({ quality, effort: WEBP_ENCODING_EFFORT }) : pipeline2.jpeg({ quality });
  const { data, info } = await encoded.toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), mediaType, width: info.width, height: info.height };
}
function encodingLadder(prepared, hasAlpha) {
  const mediaType = hasAlpha ? "image/webp" : "image/jpeg";
  return IMAGE_ENCODING_QUALITIES.map((quality) => (() => encode(prepared.clone(), mediaType, quality)));
}
async function encodeFirstWithinLimit(attempts, imageTargetBytes) {
  const [first, ...remaining] = attempts;
  if (first === void 0) throw new Error("image encoding requires at least one candidate");
  let smallest = await first();
  if (smallest.data.byteLength <= imageTargetBytes) return smallest;
  for (const attempt of remaining) {
    const candidate = await attempt();
    if (candidate.data.byteLength <= imageTargetBytes) return candidate;
    if (candidate.data.byteLength < smallest.data.byteLength) {
      smallest = candidate;
    }
  }
  return { smallest };
}
function isExhaustedEncoding(result) {
  return "smallest" in result;
}

// third_party/dsh-tools/packages/util/lazy-require/src/index.ts
import { createRequire } from "node:module";
function createLazyRequire(specifier, parentURL) {
  const require2 = createRequire(parentURL);
  let loaded = false;
  let value;
  return () => {
    if (!loaded) {
      value = require2(specifier);
      loaded = true;
    }
    return value;
  };
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/sharp.ts
var requireSharp = createLazyRequire("sharp", import.meta.url);

// third_party/dsh-tools/packages/attachment/attachment-local/src/image.ts
function encodedAlphaIsCompatible(sourceHasAlpha, output) {
  return sourceHasAlpha === void 0 || output.hasAlpha === sourceHasAlpha || sourceHasAlpha && !output.hasAlpha && output.mediaType === "image/webp";
}
var MEDIA_TYPES = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif"
};
function carriesRetainedMetadata(metadata) {
  return metadata.exif !== void 0 || metadata.xmp !== void 0 || metadata.iptc !== void 0 || metadata.icc !== void 0 || metadata.hasProfile || metadata.tifftagPhotoshop !== void 0 || metadata.comments !== void 0 || metadata.orientation !== void 0;
}
async function imageMetadata(image) {
  const metadata = await image.metadata();
  const mediaType = MEDIA_TYPES[metadata.format];
  if (mediaType === void 0) {
    throw new AttachmentError("Unsupported or malformed image data.", "INVALID_IMAGE");
  }
  const transposed = metadata.orientation !== void 0 && metadata.orientation >= 5;
  return {
    mediaType,
    width: transposed ? metadata.height : metadata.width,
    height: transposed ? metadata.width : metadata.height,
    animated: (metadata.pages ?? 1) > 1,
    carriesMetadata: carriesRetainedMetadata(metadata),
    depth: metadata.depth,
    space: metadata.space,
    hasAlpha: metadata.hasAlpha
  };
}
async function probeImage(data) {
  const sharp = requireSharp();
  try {
    return await imageMetadata(sharp(data, { failOn: "error", limitInputPixels: false }));
  } catch (error) {
    if (error instanceof AttachmentError) throw error;
    throw new AttachmentError("Unsupported or malformed image data.", "INVALID_IMAGE", { cause: error });
  }
}
async function detectImage(data, limits) {
  const sharp = requireSharp();
  try {
    const image = sharp(data, { failOn: "error", limitInputPixels: false });
    const detected = await imageMetadata(image);
    if (limits?.maxPixels !== void 0 && detected.width * detected.height > limits.maxPixels) {
      throw new AttachmentError("Image exceeds the configured decoded-pixel limit.", "IMAGE_TOO_MANY_PIXELS");
    }
    if (limits?.maxDimension !== void 0 && Math.max(detected.width, detected.height) > limits.maxDimension) {
      throw new AttachmentError("Image exceeds the configured per-side pixel limit.", "IMAGE_DIMENSION_TOO_LARGE");
    }
    await image.raw().toBuffer();
    return detected;
  } catch (error) {
    if (error instanceof AttachmentError) throw error;
    throw new AttachmentError("Unsupported or malformed image data.", "INVALID_IMAGE", { cause: error });
  }
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/normalization.ts
function canPassThroughNormalization(detected, bytes, policy) {
  return detected.mediaType !== "image/gif" && !detected.animated && !detected.carriesMetadata && detected.depth === "uchar" && detected.space === "srgb" && bytes <= policy.maxBytes && detected.width * detected.height <= policy.maxPixels && Math.max(detected.width, detected.height) <= policy.maxDimension;
}
async function verifyNormalizedImage(image, expectedAlpha) {
  const detected = await detectImage(image.data);
  if (detected.mediaType !== image.mediaType || detected.width !== image.width || detected.height !== image.height || detected.animated || detected.carriesMetadata || detected.depth !== "uchar" || detected.space !== "srgb" || !encodedAlphaIsCompatible(expectedAlpha, detected)) {
    throw new AttachmentError(
      "Image normalization did not produce a single-frame 8-bit sRGB image with matching metadata.",
      "ATTACHMENT_WRITE_FAILED"
    );
  }
  return image;
}
function preparedPipeline(sharp, data, width, height) {
  return sharp(data, { failOn: "error", limitInputPixels: false }).rotate().toColourspace("srgb").resize({ width, height, fit: "inside", withoutEnlargement: true });
}
function initialDimensions(detected, policy) {
  const budgeted = requestImageDimensions(detected.width, detected.height, policy.maxPixels);
  const longEdge = Math.max(budgeted.width, budgeted.height);
  if (longEdge <= policy.maxDimension) return budgeted;
  const scale = policy.maxDimension / longEdge;
  return {
    width: Math.max(1, Math.floor(budgeted.width * scale)),
    height: Math.max(1, Math.floor(budgeted.height * scale))
  };
}
async function normalizeImage(data, detected, policy) {
  if (canPassThroughNormalization(detected, data.byteLength, policy)) {
    return { data, mediaType: detected.mediaType, width: detected.width, height: detected.height };
  }
  const sharp = requireSharp();
  try {
    const { width, height } = initialDimensions(detected, policy);
    const encoded = await encodeFirstWithinLimit(
      encodingLadder(preparedPipeline(sharp, data, width, height), detected.hasAlpha),
      policy.maxBytes
    );
    const chosen = isExhaustedEncoding(encoded) ? encoded.smallest : encoded;
    return await verifyNormalizedImage(chosen, detected.mediaType === "image/gif" ? void 0 : detected.hasAlpha);
  } catch (error) {
    if (error instanceof AttachmentError) throw error;
    const source = detected.mediaType === "image/png" && detected.depth !== "uchar" ? `${detected.depth === "ushort" ? "16-bit" : detected.depth} PNG` : `${detected.depth} ${detected.mediaType.slice("image/".length).toUpperCase()}`;
    throw new AttachmentError(
      `The ${source} could not be converted to the normalized 8-bit sRGB form.`,
      "ATTACHMENT_WRITE_FAILED",
      { cause: error }
    );
  }
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/store.ts
var ID_PATTERN = /^sha256:([a-f0-9]{64})$/;
var durableHomes = /* @__PURE__ */ new Set();
function digest(data) {
  return createHash6("sha256").update(data).digest("hex");
}
function displayName(value) {
  if (value === void 0) return void 0;
  const leaf = value.slice(Math.max(value.lastIndexOf("/"), value.lastIndexOf("\\")) + 1);
  const clean = leaf.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 255);
  return clean === "" ? void 0 : clean;
}
function ensureReference(ref) {
  const match = ID_PATTERN.exec(String(ref.attachmentId));
  if (match?.[1] === void 0) throw new AttachmentError("Attachment reference is invalid.", "INVALID_ATTACHMENT_REF");
  return match[1];
}
function normalizedImagePath(root, ref) {
  const sha256 = ensureReference(ref);
  return join10(root, "objects", sha256.slice(0, 2), sha256);
}
async function inspectMetadata(data, declaredMediaType, limits) {
  if (data.byteLength === 0) throw new AttachmentError("Image is empty.", "INVALID_IMAGE");
  const detected = await detectImage(data, { maxPixels: limits.maxImagePixels, maxDimension: limits.maxImageDimension });
  if (detected.mediaType !== declaredMediaType) throw new AttachmentError("Declared image type does not match its bytes.", "IMAGE_TYPE_MISMATCH");
  return detected;
}
async function validateImageFile(input2, limits, policy) {
  await prepareImageFile(input2, limits, policy);
}
async function prepareImageFile(input2, limits, policy) {
  if (input2.data.byteLength > limits.maxImageBytes) {
    throw new AttachmentError("Image exceeds the configured byte limit.", "IMAGE_TOO_LARGE");
  }
  const detected = await inspectMetadata(input2.data, input2.mediaType, limits);
  const normalized = await normalizeImage(input2.data, detected, policy);
  const sha256 = digest(normalized.data);
  const name6 = displayName(input2.name);
  const downscaled = detected.width !== normalized.width || detected.height !== normalized.height;
  return {
    data: normalized.data,
    ref: {
      attachmentId: brandString(`sha256:${sha256}`),
      mediaType: normalized.mediaType,
      width: normalized.width,
      height: normalized.height,
      bytes: normalized.data.byteLength,
      ...name6 !== void 0 ? { name: name6 } : {},
      ...downscaled ? { originalDimensions: { width: detected.width, height: detected.height } } : {}
    }
  };
}
async function syncDirectory(path2) {
  if (process.platform === "win32") return;
  const handle = await open(path2, constants4.O_RDONLY);
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}
async function ensureDurableDirectory(path2, boundary) {
  const target2 = resolve6(path2);
  const stop = resolve6(boundary);
  await mkdir5(target2, { recursive: true, mode: 448 });
  await chmod3(target2, 448);
  let level = target2;
  while (level !== stop) {
    const parent = dirname6(level);
    await syncDirectory(parent);
    if (parent === level) return;
    level = parent;
  }
}
async function ensureDurableHome(path2) {
  const home = resolve6(path2);
  if (!durableHomes.has(home)) {
    await ensureDurableDirectory(home, parse3(home).root);
    durableHomes.add(home);
  }
  return home;
}
async function commitPreparedImageFile(root, prepared) {
  const normalized = prepared.data;
  const sha256 = ensureReference(prepared.ref);
  if (digest(normalized) !== sha256 || normalized.byteLength !== prepared.ref.bytes) {
    throw new AttachmentError("Prepared attachment bytes do not match their reference.", "ATTACHMENT_CORRUPT");
  }
  await publishImmutableObject(root, normalizedImagePath(root, prepared.ref), normalized, sha256);
  return prepared.ref;
}
async function publishImmutableObject(root, target2, data, sha256) {
  const staged = await stageImmutableObject(root, (function* () {
    yield data;
  })());
  if (staged.sha256 !== sha256) {
    await removeTemporary(staged.path);
    throw new AttachmentError("Attachment bytes do not match their publication digest.", "ATTACHMENT_CORRUPT");
  }
  await publishStagedObject(root, target2, staged);
}
async function publishImmutableObjectStream(root, data, targetFor, signal) {
  const staged = await stageImmutableObject(root, data, signal);
  let target2;
  try {
    target2 = targetFor(staged.sha256, staged.bytes);
  } catch (error) {
    await removeTemporary(staged.path);
    throw error;
  }
  await publishStagedObject(root, target2, staged);
  return { sha256: staged.sha256, bytes: staged.bytes };
}
async function publishImmutableAlias(root, source, target2, sha256) {
  const parent = dirname6(target2);
  try {
    const boundary = await ensureDurableHome(dirname6(dirname6(resolve6(root))));
    await ensureDurableDirectory(parent, boundary);
    try {
      await link(source, target2);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
      if (await digestFile(target2) !== sha256) {
        throw new AttachmentError("Stored attachment failed integrity verification.", "ATTACHMENT_CORRUPT");
      }
    }
    await chmod3(target2, 256);
    const stop = resolve6(root);
    for (let level = parent; level !== stop; level = dirname6(level)) {
      await syncDirectory(level);
      if (dirname6(level) === level) break;
    }
  } catch (error) {
    if (error instanceof AttachmentError) throw error;
    throw new AttachmentError("Unable to persist attachment.", "ATTACHMENT_WRITE_FAILED", { cause: error });
  }
}
async function stageImmutableObject(root, data, signal) {
  const staging = join10(root, "tmp");
  const boundary = await ensureDurableHome(dirname6(dirname6(resolve6(root))));
  await ensureDurableDirectory(staging, boundary);
  const temporary = join10(staging, randomUUID8());
  let handle;
  try {
    handle = await open(temporary, constants4.O_CREAT | constants4.O_EXCL | constants4.O_WRONLY, 384);
    const hash = createHash6("sha256");
    let bytes = 0;
    for await (const chunk of data) {
      signal?.throwIfAborted();
      await handle.writeFile(chunk);
      hash.update(chunk);
      bytes += chunk.byteLength;
    }
    signal?.throwIfAborted();
    await handle.sync();
    signal?.throwIfAborted();
    await handle.close();
    handle = void 0;
    return { path: temporary, boundary, sha256: hash.digest("hex"), bytes };
  } catch (error) {
    if (handle !== void 0) await handle.close().catch(
      /* v8 ignore next -- Close failure is superseded by the storage operation that entered cleanup. */
      () => {
      }
    );
    await removeTemporary(temporary);
    if (error instanceof AttachmentError || signal?.aborted === true) throw error;
    throw new AttachmentError("Unable to persist attachment.", "ATTACHMENT_WRITE_FAILED", { cause: error });
  }
}
async function publishStagedObject(root, target2, staged) {
  const parent = dirname6(target2);
  try {
    await ensureDurableDirectory(parent, staged.boundary);
    try {
      await link(staged.path, target2);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
      if (await digestFile(target2) !== staged.sha256) {
        throw new AttachmentError("Stored attachment failed integrity verification.", "ATTACHMENT_CORRUPT");
      }
    }
    await unlink(staged.path);
    await chmod3(target2, 256);
    const stop = resolve6(root);
    for (let level = parent; level !== stop; level = dirname6(level)) {
      await syncDirectory(level);
      if (dirname6(level) === level) break;
    }
  } catch (error) {
    await removeTemporary(staged.path);
    if (error instanceof AttachmentError) throw error;
    throw new AttachmentError("Unable to persist attachment.", "ATTACHMENT_WRITE_FAILED", { cause: error });
  }
}
async function digestFile(path2) {
  const hash = createHash6("sha256");
  for await (const chunk of createReadStream2(path2)) hash.update(chunk);
  return hash.digest("hex");
}
async function removeTemporary(path2) {
  await unlink(path2).catch(
    /* v8 ignore next -- Cleanup can observe a staging name already removed after successful linking. */
    (cleanupError) => {
      if (!(cleanupError instanceof Error && "code" in cleanupError && cleanupError.code === "ENOENT")) throw cleanupError;
    }
  );
}
async function readImageFile(root, ref, signal) {
  signal?.throwIfAborted();
  const sha256 = ensureReference(ref);
  let data;
  try {
    data = new Uint8Array(await readFile6(normalizedImagePath(root, ref), { signal }));
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof Error && "code" in error && error.code === "ENOENT") throw new AttachmentError("Attachment object is missing.", "ATTACHMENT_NOT_FOUND");
    throw new AttachmentError("Unable to read image attachment.", "ATTACHMENT_READ_FAILED", { cause: error });
  }
  signal?.throwIfAborted();
  if (digest(data) !== sha256) throw new AttachmentError("Stored attachment failed integrity verification.", "ATTACHMENT_CORRUPT");
  const metadata = await probeImage(data);
  signal?.throwIfAborted();
  if (metadata.mediaType !== ref.mediaType || data.byteLength !== ref.bytes || metadata.width !== ref.width || metadata.height !== ref.height) {
    throw new AttachmentError("Stored attachment metadata does not match its reference.", "ATTACHMENT_CORRUPT");
  }
  return { ref, data };
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/file-store.ts
import { createHash as createHash7 } from "node:crypto";
import { createReadStream as createReadStream3 } from "node:fs";
import { join as join11 } from "node:path";
var FILE_ID_PATTERN = /^sha256:([a-f0-9]{64})$/;
var WINDOWS_DEVICE_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/iu;
function isWindowsDeviceName(name6) {
  const dot = name6.indexOf(".");
  const stem = (dot < 0 ? name6 : name6.slice(0, dot)).replace(/[. ]+$/u, "");
  return WINDOWS_DEVICE_NAME.test(stem);
}
function utf8Prefix(value, maxBytes) {
  let bytes = 0;
  let prefix = "";
  for (const character of Buffer.from(value).toString("utf8")) {
    const characterBytes = Buffer.byteLength(character);
    if (bytes + characterBytes > maxBytes) break;
    prefix += character;
    bytes += characterBytes;
  }
  return prefix;
}
function fileLeafName(value) {
  if (value === void 0) return "file";
  const leaf = value.slice(Math.max(value.lastIndexOf("/"), value.lastIndexOf("\\")) + 1);
  let clean = leaf.replace(/[\u0000-\u001f\u007f]/g, "").replace(/[<>:"|?*]/g, "_").trim().replace(/[. ]+$/u, "");
  if (isWindowsDeviceName(clean)) clean = `_${clean}`;
  clean = utf8Prefix(clean, 255).replace(/[. ]+$/u, "");
  return clean === "" || clean === "." || clean === ".." ? "file" : clean;
}
function ensureFileReference(ref) {
  const match = FILE_ID_PATTERN.exec(String(ref.attachmentId));
  if (match?.[1] === void 0 || ref.name !== fileLeafName(ref.name)) {
    throw new AttachmentError("File attachment reference is invalid.", "INVALID_ATTACHMENT_REF");
  }
  return match[1];
}
function storedFilePath(root, ref) {
  const sha256 = ensureFileReference(ref);
  return join11(root, "files", sha256.slice(0, 2), sha256, ref.name);
}
function storedFileObjectPath(root, sha256) {
  return join11(root, "file-objects", sha256.slice(0, 2), sha256);
}
async function saveFileVerbatim(root, input2) {
  const sha256 = createHash7("sha256").update(input2.data).digest("hex");
  const ref = {
    attachmentId: brandString(`sha256:${sha256}`),
    name: fileLeafName(input2.name),
    bytes: input2.data.byteLength
  };
  const objectPath = storedFileObjectPath(root, sha256);
  await publishImmutableObject(root, objectPath, input2.data, sha256);
  await publishImmutableAlias(root, objectPath, storedFilePath(root, ref), sha256);
  return ref;
}
async function saveFileStreamVerbatim(root, input2) {
  const name6 = fileLeafName(input2.name);
  const stored = await publishImmutableObjectStream(
    root,
    input2.data,
    (sha256) => storedFileObjectPath(root, sha256),
    input2.signal
  );
  const ref = {
    attachmentId: brandString(`sha256:${stored.sha256}`),
    name: name6,
    bytes: stored.bytes
  };
  input2.signal?.throwIfAborted();
  await publishImmutableAlias(
    root,
    storedFileObjectPath(root, stored.sha256),
    storedFilePath(root, ref),
    stored.sha256
  );
  input2.signal?.throwIfAborted();
  return ref;
}
async function* readFileStreamVerbatim(root, ref, signal) {
  signal?.throwIfAborted();
  const sha256 = ensureFileReference(ref);
  const stream = createReadStream3(storedFilePath(root, ref), {
    highWaterMark: 1 << 16,
    ...signal === void 0 ? {} : { signal }
  });
  const hash = createHash7("sha256");
  let bytes = 0;
  try {
    for await (const chunk of stream) {
      signal?.throwIfAborted();
      const data = chunk;
      hash.update(data);
      bytes += data.byteLength;
      yield data;
    }
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new AttachmentError("File attachment object is missing.", "ATTACHMENT_NOT_FOUND");
    }
    throw new AttachmentError("Unable to read file attachment.", "ATTACHMENT_READ_FAILED", { cause: error });
  } finally {
    stream.destroy();
  }
  signal?.throwIfAborted();
  if (bytes !== ref.bytes || hash.digest("hex") !== sha256) {
    throw new AttachmentError("Stored file attachment failed integrity verification.", "ATTACHMENT_CORRUPT");
  }
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/request-image.ts
import { createHash as createHash8, randomUUID as randomUUID9 } from "node:crypto";
import { mkdir as mkdir6, readFile as readFile7, rename as rename2, rm as rm2, writeFile as writeFile2 } from "node:fs/promises";
import { dirname as dirname7, join as join12 } from "node:path";
var REQUEST_IMAGE_TRANSFORM_VERSION = "request-image-v7";
function digest2(value) {
  return createHash8("sha256").update(value).digest("hex");
}
function checkedInteger(value, name6) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new AttachmentError(`${name6} must be a positive integer.`, "INVALID_ATTACHMENT_REF");
  }
  return value;
}
function validateTarget(target2) {
  checkedInteger(target2.width, "Image request width");
  checkedInteger(target2.height, "Image request height");
  checkedInteger(target2.maxImageBytes, "Image request maxImageBytes");
  checkedInteger(target2.imageTargetBytes, "Image request imageTargetBytes");
  if (target2.imageTargetBytes > target2.maxImageBytes) {
    throw new AttachmentError("Image request imageTargetBytes must not exceed maxImageBytes.", "INVALID_ATTACHMENT_REF");
  }
}
function descriptor(attachment, target2, policy) {
  return JSON.stringify({
    transformVersion: REQUEST_IMAGE_TRANSFORM_VERSION,
    attachmentId: attachment.attachmentId,
    targetWidth: target2.width,
    targetHeight: target2.height,
    maxImageBytes: target2.maxImageBytes,
    imageTargetBytes: target2.imageTargetBytes,
    resize: { minShrinkFactor: policy.minShrinkFactor, byteHeadroom: policy.byteHeadroom },
    encoding: {
      webpQualities: IMAGE_ENCODING_QUALITIES,
      webpEffort: WEBP_ENCODING_EFFORT,
      jpegQualities: IMAGE_ENCODING_QUALITIES,
      order: ["alpha:webp", "opaque:jpeg"],
      colourspace: "srgb"
    }
  });
}
function requestImageVariantId(attachment, target2, policy) {
  return brandString(`sha256:${digest2(descriptor(attachment, target2, policy))}`);
}
function pipeline(attachment, target2) {
  const byWidth = attachment.ref.width >= attachment.ref.height;
  return sourcePipeline(attachment).resize({ ...byWidth ? { width: target2.width } : { height: target2.height }, withoutEnlargement: true });
}
function sourcePipeline(attachment) {
  const sharp = requireSharp();
  return sharp(attachment.data, { failOn: "error", limitInputPixels: false }).toColourspace("srgb");
}
async function createRequestImage(attachment, target2, hasAlpha, policy, signal) {
  if (target2.width >= attachment.ref.width && target2.height >= attachment.ref.height && attachment.data.byteLength <= target2.imageTargetBytes) {
    return {
      data: attachment.data,
      mediaType: attachment.ref.mediaType,
      width: attachment.ref.width,
      height: attachment.ref.height
    };
  }
  const source = attachment.ref;
  let dimensions = longEdgeDimensions(source.width, source.height, source.width >= source.height ? target2.width : target2.height);
  if (dimensions.width > target2.width || dimensions.height > target2.height) {
    dimensions = requestImageDimensions(source.width, source.height, Infinity, target2.width, target2.height);
  }
  for (; ; ) {
    signal?.throwIfAborted();
    const encoded = await encodeFirstWithinLimit(
      encodingLadder(pipeline(attachment, dimensions), hasAlpha),
      target2.imageTargetBytes
    );
    signal?.throwIfAborted();
    const candidate = isExhaustedEncoding(encoded) ? encoded.smallest : encoded;
    if (candidate.data.byteLength <= target2.maxImageBytes) return candidate;
    const longEdge = Math.max(candidate.width, candidate.height);
    if (longEdge === 1) {
      throw new AttachmentError(
        `Image still exceeds the ${target2.maxImageBytes}-byte request limit at 1x1 pixels. Increase the image byte limit.`,
        "IMAGE_REQUEST_TOO_LARGE"
      );
    }
    const divisor = Math.max(policy.minShrinkFactor, Math.sqrt(candidate.data.byteLength / (policy.byteHeadroom * target2.maxImageBytes)));
    const nextEdge = Math.max(1, Math.min(longEdge - 1, Math.floor(longEdge / divisor)));
    dimensions = longEdgeDimensions(attachment.ref.width, attachment.ref.height, nextEdge);
  }
}
function cachePath(root, hash) {
  return join12(root, "request-images", hash.slice(0, 2), hash);
}
async function readCached(path2, target2, expectedAlpha, signal) {
  try {
    const data = new Uint8Array(await readFile7(path2, { signal }));
    if (data.byteLength > target2.maxImageBytes) return void 0;
    const detected = await probeImage(data);
    if (detected.depth !== "uchar" || detected.space !== "srgb" || detected.width > target2.width || detected.height > target2.height || !encodedAlphaIsCompatible(expectedAlpha, detected)) return void 0;
    return { data, mediaType: detected.mediaType, width: detected.width, height: detected.height, hasAlpha: detected.hasAlpha };
  } catch (error) {
    if (error?.code === "ENOENT") return void 0;
    signal?.throwIfAborted();
    return void 0;
  }
}
async function verifyRequestImage(image, expectedAlpha) {
  const detected = await detectImage(image.data);
  if (detected.depth !== "uchar" || detected.space !== "srgb" || detected.width !== image.width || detected.height !== image.height || detected.mediaType !== image.mediaType || !encodedAlphaIsCompatible(expectedAlpha, detected)) {
    throw new AttachmentError(
      "Encoded model-request image does not match its verified 8-bit sRGB metadata.",
      "ATTACHMENT_WRITE_FAILED"
    );
  }
  return { ...image, hasAlpha: detected.hasAlpha };
}
async function writeCached(path2, data) {
  await mkdir6(dirname7(path2), { recursive: true, mode: 448 });
  const temporary = `${path2}.${randomUUID9()}.tmp`;
  try {
    await writeFile2(temporary, data, { mode: 384, flag: "wx" });
    await rename2(temporary, path2);
  } finally {
    await rm2(temporary, { force: true });
  }
}
async function readRequestImageFile(root, attachment, target2, policy, signal) {
  signal?.throwIfAborted();
  validateTarget(target2);
  const source = await probeImage(attachment.data);
  const variantId = requestImageVariantId(attachment.ref, target2, policy);
  const hash = String(variantId).slice("sha256:".length);
  const path2 = cachePath(root, hash);
  const cached2 = await readCached(path2, target2, source.hasAlpha, signal);
  const created = cached2 ?? await createRequestImage(attachment, target2, source.hasAlpha, policy, signal);
  const version = cached2 ?? (created.data === attachment.data ? { ...created, hasAlpha: source.hasAlpha } : await verifyRequestImage(created, source.hasAlpha));
  signal?.throwIfAborted();
  if (cached2 === void 0 && version.data !== attachment.data) await writeCached(path2, version.data);
  return {
    variantId,
    attachment: attachment.ref,
    data: version.data,
    mediaType: version.mediaType,
    bytes: version.data.byteLength,
    width: version.width,
    height: version.height,
    depth: "uchar",
    space: "srgb",
    hasAlpha: version.hasAlpha
  };
}

// third_party/dsh-tools/packages/attachment/attachment-local/src/index.ts
var DEFAULT_MAX_IMAGE_BYTES = 50 * 1024 * 1024;
var DEFAULT_MAX_IMAGES_PER_MESSAGE = 20;
var DEFAULT_MAX_MESSAGE_IMAGE_BYTES = 200 * 1024 * 1024;
var DEFAULT_MAX_IMAGE_PIXELS = 64e6;
var DEFAULT_MAX_IMAGE_DIMENSION = 65535;
var DEFAULT_NORMALIZED_IMAGE_MAX_PIXELS = 2048 * 2048;
var DEFAULT_NORMALIZED_IMAGE_MAX_DIMENSION = 8192;
var DEFAULT_NORMALIZED_IMAGE_MAX_BYTES = 4 * 1024 * 1024;
var DEFAULT_IMAGE_COMPRESSION_CONCURRENCY = 2;
var MAX_IMAGE_COMPRESSION_CONCURRENCY = 8;
var DEFAULT_REQUEST_IMAGE_MIN_SHRINK_FACTOR = 1.1;
var DEFAULT_REQUEST_IMAGE_BYTE_HEADROOM = 0.95;
function abortReason(signal) {
  const reason = signal.reason;
  return reason instanceof Error ? reason : new Error("Attachment request cancelled with a non-Error reason.", { cause: reason });
}
var SharedRequest = class {
  controller = new AbortController();
  promise;
  settled = false;
  waiters = 0;
  constructor(start2) {
    this.promise = start2(this.controller.signal).finally(() => {
      this.settled = true;
    });
  }
  wait(signal) {
    signal?.throwIfAborted();
    this.waiters += 1;
    if (signal === void 0) {
      return this.promise.finally(() => {
        this.release(false);
      });
    }
    let released = false;
    const release2 = (cancelled) => {
      if (released) return;
      released = true;
      this.release(cancelled, signal);
    };
    return new Promise((resolve9, reject) => {
      const abort = () => {
        release2(true);
        reject(abortReason(signal));
      };
      signal.addEventListener("abort", abort, { once: true });
      void this.promise.then((value) => {
        signal.removeEventListener("abort", abort);
        release2(false);
        resolve9(value);
      }, (error) => {
        signal.removeEventListener("abort", abort);
        release2(false);
        reject(compressionFailure(error));
      });
    });
  }
  release(cancelled, signal) {
    this.waiters -= 1;
    if (cancelled && this.waiters === 0 && !this.settled && signal !== void 0) {
      this.controller.abort(abortReason(signal));
    }
  }
};
var LocalAttachmentStore = class extends AttachmentStore {
  static Config = z25.object({
    dshHome: z25.string(),
    maxImageBytes: z25.number().step(1).min(1).default(DEFAULT_MAX_IMAGE_BYTES),
    maxImagesPerMessage: z25.number().step(1).min(1).default(DEFAULT_MAX_IMAGES_PER_MESSAGE),
    maxMessageImageBytes: z25.number().step(1).min(1).default(DEFAULT_MAX_MESSAGE_IMAGE_BYTES),
    maxImagePixels: z25.number().step(1).min(1).default(DEFAULT_MAX_IMAGE_PIXELS),
    maxImageDimension: z25.number().step(1).min(1).default(DEFAULT_MAX_IMAGE_DIMENSION),
    normalizedImageMaxPixels: z25.number().step(1).min(1).default(DEFAULT_NORMALIZED_IMAGE_MAX_PIXELS),
    normalizedImageMaxDimension: z25.number().step(1).min(1).default(DEFAULT_NORMALIZED_IMAGE_MAX_DIMENSION),
    normalizedImageMaxBytes: z25.number().step(1).min(1).default(DEFAULT_NORMALIZED_IMAGE_MAX_BYTES),
    requestImageMinShrinkFactor: z25.number().min(1 + Number.EPSILON).max(Number.MAX_VALUE).default(DEFAULT_REQUEST_IMAGE_MIN_SHRINK_FACTOR),
    requestImageByteHeadroom: z25.number().min(Number.MIN_VALUE).max(1).default(DEFAULT_REQUEST_IMAGE_BYTE_HEADROOM),
    imageCompressionConcurrency: z25.number().step(1).min(1).max(MAX_IMAGE_COMPRESSION_CONCURRENCY).default(DEFAULT_IMAGE_COMPRESSION_CONCURRENCY)
  });
  /** Absolute versioned storage root. */
  root;
  imageLimits;
  /** Resolved provider-independent normalization policy. */
  normalizationPolicy;
  /** Resolved instance-level compression limit. */
  imageCompressionConcurrency;
  requestImageResizePolicy;
  cacheRoot;
  compression;
  requestInflight = /* @__PURE__ */ new Map();
  constructor(ctx2, config2) {
    super(ctx2);
    const dshHome = resolveDshHome(config2.dshHome);
    this.root = join13(dshHome, "attachments", "v1");
    this.cacheRoot = dshCachePath({ dshHome }, "attachments");
    this.imageLimits = Object.freeze({
      maxImageBytes: config2.maxImageBytes ?? DEFAULT_MAX_IMAGE_BYTES,
      maxImagesPerMessage: config2.maxImagesPerMessage ?? DEFAULT_MAX_IMAGES_PER_MESSAGE,
      maxMessageImageBytes: config2.maxMessageImageBytes ?? DEFAULT_MAX_MESSAGE_IMAGE_BYTES,
      maxImagePixels: config2.maxImagePixels ?? DEFAULT_MAX_IMAGE_PIXELS,
      maxImageDimension: config2.maxImageDimension ?? DEFAULT_MAX_IMAGE_DIMENSION,
      mediaTypes: Object.freeze(["image/png", "image/jpeg", "image/webp", "image/gif"])
    });
    this.normalizationPolicy = Object.freeze({
      maxPixels: config2.normalizedImageMaxPixels ?? DEFAULT_NORMALIZED_IMAGE_MAX_PIXELS,
      maxDimension: config2.normalizedImageMaxDimension ?? DEFAULT_NORMALIZED_IMAGE_MAX_DIMENSION,
      maxBytes: config2.normalizedImageMaxBytes ?? DEFAULT_NORMALIZED_IMAGE_MAX_BYTES
    });
    const minShrinkFactor = config2.requestImageMinShrinkFactor ?? DEFAULT_REQUEST_IMAGE_MIN_SHRINK_FACTOR;
    const byteHeadroom = config2.requestImageByteHeadroom ?? DEFAULT_REQUEST_IMAGE_BYTE_HEADROOM;
    if (!Number.isFinite(minShrinkFactor) || minShrinkFactor <= 1) {
      throw new Error("attachment-local: requestImageMinShrinkFactor must be a finite number greater than one");
    }
    if (!Number.isFinite(byteHeadroom) || byteHeadroom <= 0 || byteHeadroom > 1) {
      throw new Error("attachment-local: requestImageByteHeadroom must be a finite number in (0, 1]");
    }
    this.requestImageResizePolicy = Object.freeze({ minShrinkFactor, byteHeadroom });
    const compressionConcurrency = config2.imageCompressionConcurrency ?? DEFAULT_IMAGE_COMPRESSION_CONCURRENCY;
    if (!Number.isSafeInteger(compressionConcurrency) || compressionConcurrency < 1 || compressionConcurrency > MAX_IMAGE_COMPRESSION_CONCURRENCY) {
      throw new Error(
        `attachment-local: imageCompressionConcurrency must be an integer from 1 through ${MAX_IMAGE_COMPRESSION_CONCURRENCY}`
      );
    }
    this.imageCompressionConcurrency = compressionConcurrency;
    this.compression = new CompressionLimiter(compressionConcurrency);
  }
  async validateImage(input2) {
    await this.compression.run(() => validateImageFile(input2, this.imageLimits, this.normalizationPolicy));
  }
  async saveImages(inputs) {
    this.validateImageBatch(inputs);
    const prepared = await Promise.all(inputs.map((input2) => this.compression.run(
      () => prepareImageFile(input2, this.imageLimits, this.normalizationPolicy)
    )));
    const refs = [];
    for (const image of prepared) refs.push(await commitPreparedImageFile(this.root, image));
    return refs;
  }
  async saveImage(input2) {
    const prepared = await this.compression.run(
      () => prepareImageFile(input2, this.imageLimits, this.normalizationPolicy)
    );
    return commitPreparedImageFile(this.root, prepared);
  }
  async readImage(ref, signal) {
    return readImageFile(this.root, ref, signal);
  }
  imageHostPath(ref) {
    return normalizedImagePath(this.root, ref);
  }
  async saveFile(input2) {
    return saveFileVerbatim(this.root, input2);
  }
  async saveFileStream(input2) {
    return saveFileStreamVerbatim(this.root, input2);
  }
  readFileStream(ref, signal) {
    return readFileStreamVerbatim(this.root, ref, signal);
  }
  fileHostPath(ref) {
    return storedFilePath(this.root, ref);
  }
  async readImageRequest(ref, target2, signal) {
    return this.requestVersion(ref, target2, void 0, signal);
  }
  requestVersion(ref, target2, stored, signal) {
    signal?.throwIfAborted();
    const variantId = requestImageVariantId(ref, target2, this.requestImageResizePolicy);
    const key = String(variantId);
    let operation2 = this.requestInflight.get(key);
    if (operation2?.controller.signal.aborted) {
      this.requestInflight.delete(key);
      operation2 = void 0;
    }
    if (operation2 === void 0) {
      const shared = new SharedRequest((sharedSignal) => this.compression.run(async () => {
        const request = await readRequestImageFile(
          this.cacheRoot,
          stored ?? await this.readImage(ref, sharedSignal),
          target2,
          this.requestImageResizePolicy,
          sharedSignal
        );
        return request;
      }));
      operation2 = shared;
      this.requestInflight.set(key, shared);
      void shared.promise.finally(() => {
        if (this.requestInflight.get(key) === shared) this.requestInflight.delete(key);
      }).catch(() => {
      });
    }
    return operation2.wait(signal);
  }
};
var src_default6 = LocalAttachmentStore;

// third_party/dsh-cua/packages/storage/storage-json/src/index.ts
var src_exports5 = {};
__export(src_exports5, {
  Config: () => Config6,
  JsonStorageBackend: () => JsonStorageBackend,
  apply: () => apply5,
  inject: () => inject5,
  name: () => name5
});
import { mkdir as mkdir8 } from "node:fs/promises";
import z26 from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/storage/storage-json/src/single-unit.ts
import { readFile as readFile8 } from "node:fs/promises";
import { join as join15 } from "node:path";

// third_party/dsh-cua/packages/storage/storage-json/src/atomic.ts
import { open as open2, rename as rename3, rm as rm3 } from "node:fs/promises";
import { dirname as dirname8, join as join14 } from "node:path";
import { randomUUID as randomUUID10 } from "node:crypto";
async function writeAtomic(path2, data) {
  const tmp = join14(dirname8(path2), `.${randomUUID10()}.tmp`);
  try {
    const handle = await open2(tmp, "wx", 384);
    try {
      await handle.writeFile(data, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename3(tmp, path2);
    await fsyncDirectory(dirname8(path2));
  } catch (error) {
    await rm3(tmp, { force: true });
    throw error;
  }
}
async function fsyncDirectory(path2) {
  if (process.platform === "win32") return;
  const handle = await open2(path2, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

// third_party/dsh-cua/packages/storage/storage-json/src/format.ts
function serialize(name6, state2) {
  const tables = {};
  for (const [table, records] of state2.tables) {
    tables[table] = Object.fromEntries(records);
  }
  const document = {
    unit: { name: name6, version: state2.version },
    global: state2.global,
    tables
  };
  return `${JSON.stringify(document, null, 2)}
`;
}
function parse4(text3, descriptor2) {
  let document;
  try {
    document = JSON.parse(text3);
  } catch (error) {
    throw new StorageError("malformed-medium", `unit '${descriptor2.name}': file is not valid JSON`, { cause: error });
  }
  if (typeof document !== "object" || document === null) {
    throw new StorageError("malformed-medium", `unit '${descriptor2.name}': file is not a JSON object`);
  }
  const { unit, global: globalValue, tables } = document;
  if (typeof unit !== "object" || unit === null || unit["name"] !== descriptor2.name || typeof unit["version"] !== "number") {
    throw new StorageError("malformed-medium", `unit '${descriptor2.name}': missing or foreign unit header`);
  }
  const version = unit["version"];
  if (version !== descriptor2.version && !descriptor2.compatibleVersions?.includes(version)) {
    throw new StorageError(
      "version-mismatch",
      `unit '${descriptor2.name}': stored version ${version} is not accepted by version ${descriptor2.version}`
    );
  }
  if (typeof tables !== "object" || tables === null || Array.isArray(tables)) {
    throw new StorageError("malformed-medium", `unit '${descriptor2.name}': tables is not an object`);
  }
  const state2 = { version, global: globalValue ?? null, tables: /* @__PURE__ */ new Map() };
  for (const table of descriptor2.tables) {
    const records = tables[table];
    if (records === void 0) {
      state2.tables.set(table, /* @__PURE__ */ new Map());
      continue;
    }
    if (typeof records !== "object" || records === null || Array.isArray(records)) {
      throw new StorageError("malformed-medium", `unit '${descriptor2.name}': table '${table}' is not an object`);
    }
    state2.tables.set(table, new Map(Object.entries(records)));
  }
  return state2;
}
function serializeRecord(version, value) {
  return `${JSON.stringify({ version, record: value })}
`;
}
function parseRecord2(text3, versions) {
  let document;
  try {
    document = JSON.parse(text3);
  } catch {
    return void 0;
  }
  if (typeof document !== "object" || document === null) return void 0;
  const { version: stamped, record: record2 } = document;
  if (typeof stamped !== "number" || !versions.includes(stamped)) return void 0;
  return record2;
}

// third_party/dsh-cua/packages/storage/storage-json/src/single-unit.ts
async function openSingleUnit(descriptor2, root, onClose) {
  const path2 = join15(root, `${descriptor2.name}.json`);
  let text3;
  try {
    text3 = await readFile8(path2, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const state2 = text3 === void 0 ? {
    version: descriptor2.version,
    global: null,
    tables: new Map(descriptor2.tables.map((table) => [table, /* @__PURE__ */ new Map()]))
  } : parse4(text3, descriptor2);
  state2.version = descriptor2.version;
  return new SingleJsonUnit(descriptor2, path2, state2, onClose);
}
var SingleJsonUnit = class {
  constructor(descriptor2, path2, state2, onClose) {
    this.descriptor = descriptor2;
    this.path = path2;
    this.state = state2;
    this.onClose = onClose;
  }
  descriptor;
  path;
  state;
  onClose;
  closed = false;
  /** In-flight publishes; close() drains them before releasing the unit. */
  inFlight = /* @__PURE__ */ new Set();
  // oxlint-disable-next-line typescript/require-await -- async keeps the closed guard a rejection, not a synchronous throw
  async loadAll() {
    this.assertOpen();
    const tables = {};
    for (const [table, records] of this.state.tables) {
      tables[table] = Object.fromEntries(records);
    }
    return { tables, global: this.state.global };
  }
  async putRecord(table, key, value) {
    this.assertOpen();
    const records = this.records(table);
    const hadKey = records.has(key);
    const previous = records.get(key);
    records.set(key, value);
    await this.publish().catch((error) => {
      if (hadKey) records.set(key, previous);
      else records.delete(key);
      throw error;
    });
  }
  deleteRecord(table, key) {
    return this.deleteRecords(table, [key]);
  }
  async deleteRecords(table, keys) {
    this.assertOpen();
    const records = this.records(table);
    const removed = /* @__PURE__ */ new Map();
    for (const key of new Set(keys)) {
      if (!records.has(key)) continue;
      removed.set(key, records.get(key));
      records.delete(key);
    }
    if (removed.size === 0) return;
    await this.publish().catch((error) => {
      for (const [key, value] of removed) records.set(key, value);
      throw error;
    });
  }
  async setGlobal(value) {
    this.assertOpen();
    if (!this.descriptor.hasGlobal) {
      throw new Error(`unit '${this.descriptor.name}' does not declare a global slot`);
    }
    const previous = this.state.global;
    this.state.global = value;
    await this.publish().catch((error) => {
      this.state.global = previous;
      throw error;
    });
  }
  /* jscpd:ignore-start -- the two unit classes are standalone; the drain/guard lifecycle mirrors the shared KvUnit contract */
  async close() {
    if (this.closed) {
      await Promise.allSettled(this.inFlight);
      return;
    }
    this.closed = true;
    await Promise.allSettled(this.inFlight);
    this.onClose();
  }
  assertOpen() {
    if (this.closed) {
      throw new StorageError("closed", `unit '${this.descriptor.name}' is closed`);
    }
  }
  /* jscpd:ignore-end */
  records(table) {
    const records = this.state.tables.get(table);
    if (!records) {
      throw new Error(`unit '${this.descriptor.name}' does not declare table '${table}'`);
    }
    return records;
  }
  async publish() {
    const write = writeAtomic(this.path, serialize(this.descriptor.name, this.state));
    this.inFlight.add(write);
    write.catch(() => {
    }).finally(() => this.inFlight.delete(write));
    return write;
  }
};

// third_party/dsh-cua/packages/storage/storage-json/src/per-record-unit.ts
import { mkdir as mkdir7, readFile as readFile9, readdir, rename as rename4, rm as rm4 } from "node:fs/promises";
import { dirname as dirname9, join as join16 } from "node:path";
var SAFE_KEY_RE = /^[a-zA-Z0-9_-]+$/;
async function openPerRecordUnit(descriptor2, root, onClose) {
  return new PerRecordJsonUnit(descriptor2, join16(root, descriptor2.name), onClose);
}
async function loadPerRecordState(descriptor2, dir) {
  const versions = acceptedStamps(descriptor2);
  const state2 = {
    version: descriptor2.version,
    global: null,
    tables: new Map(descriptor2.tables.map((table) => [table, /* @__PURE__ */ new Map()]))
  };
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const hasNewState = entries === void 0 ? false : (await Promise.all(entries.map(async (entry) => {
    if (entry.isDirectory()) {
      const records = state2.tables.get(entry.name);
      if (records !== void 0) {
        await loadTableRecords(records, versions, join16(dir, entry.name));
        return true;
      }
    }
    if (entry.name === "global.json" && descriptor2.hasGlobal) {
      const global = await readRecord(join16(dir, entry.name), versions);
      if (global !== void 0) state2.global = global;
      return true;
    }
    return false;
  }))).some(Boolean);
  if (!hasNewState) await bootstrapLegacyUnit(descriptor2, dir, state2);
  return state2;
}
function acceptedStamps(descriptor2) {
  return [descriptor2.version, ...descriptor2.compatibleVersions ?? []];
}
async function bootstrapLegacyUnit(descriptor2, dir, state2) {
  const legacyPath = join16(dirname9(dir), `${descriptor2.name}.json`);
  let text3;
  try {
    text3 = await readFile9(legacyPath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return;
  }
  let document;
  try {
    document = JSON.parse(text3);
  } catch {
    return;
  }
  if (document.unit?.name !== descriptor2.name) return;
  const stamped = document.unit.version;
  if (typeof stamped !== "number" || !acceptedStamps(descriptor2).includes(stamped)) return;
  const tables = document.tables;
  if (typeof tables !== "object" || tables === null) return;
  const recordsByTable = tables;
  for (const [table, records] of Object.entries(recordsByTable)) {
    const target2 = state2.tables.get(table);
    if (target2 === void 0) continue;
    for (const [key, value] of Object.entries(records)) {
      const path2 = join16(dir, table, `${key}.json`);
      await mkdir7(dirname9(path2), { recursive: true, mode: 448 });
      await writeAtomic(path2, serializeRecord(descriptor2.version, value));
      target2.set(key, value);
    }
  }
}
async function loadTableRecords(records, versions, dir) {
  const files = await readdir(dir, { withFileTypes: true });
  const loaded = await Promise.all(files.map(async (file) => {
    if (!file.name.endsWith(".json")) return;
    const key = file.name.slice(0, -".json".length);
    if (!SAFE_KEY_RE.test(key)) return;
    const record2 = await readRecord(join16(dir, file.name), versions);
    if (record2 !== void 0) return [key, record2];
  }));
  for (const record2 of loaded) {
    if (record2 !== void 0) records.set(...record2);
  }
}
async function readRecord(path2, versions) {
  try {
    return parseRecord2(await readFile9(path2, "utf8"), versions);
  } catch {
    return void 0;
  }
}
var PerRecordJsonUnit = class {
  constructor(descriptor2, dir, onClose) {
    this.descriptor = descriptor2;
    this.dir = dir;
    this.onClose = onClose;
  }
  descriptor;
  dir;
  onClose;
  closed = false;
  /** Set when a failed batch could not restore its staged documents. */
  unusable;
  /** In-flight durable writes; close() drains them before releasing the unit. */
  inFlight = /* @__PURE__ */ new Set();
  /** Re-read the tree: the directory is the authoritative state. */
  async loadAll() {
    this.assertOpen();
    const state2 = await loadPerRecordState(this.descriptor, this.dir);
    const tables = {};
    for (const [table, records] of state2.tables) {
      tables[table] = Object.fromEntries(records);
    }
    return { tables, global: state2.global };
  }
  /** Durably replace one record: its own document, atomically. */
  async putRecord(table, key, value) {
    this.assertOpen();
    assertSafeKey(this.descriptor.name, key);
    await this.tracked(this.writeDocument(join16(this.tableDir(table), `${key}.json`), value));
  }
  /** Durably delete one record. Idempotent: a missing key is a no-op. */
  deleteRecord(table, key) {
    return this.deleteRecords(table, [key]);
  }
  /**
   * Durably delete many records as one batch. Documents are renamed out of the
   * readable set first; only after the whole batch is staged are the staged
   * copies unlinked. A failure while staging restores the documents it moved,
   * so a rejection normally leaves the batch unapplied. If that restoration
   * itself fails, the readable or durable state is unknown: the unit rejects with
   * `unknown-state` and every later operation on it rejects, while `close`
   * still releases it. Staged directory changes are synced before cleanup on
   * POSIX, so a resolved deletion remains absent after a crash. Cleanup residue
   * is not readable (`open` reads `*.json` documents only).
   */
  async deleteRecords(table, keys) {
    this.assertOpen();
    const dir = this.tableDir(table);
    const unique = [...new Set(keys)];
    for (const key of unique) assertSafeKey(this.descriptor.name, key);
    await this.tracked(this.removeDocuments(dir, unique));
  }
  /**
   * Remove one batch's documents under a single tracked promise.
   * @param dir - Declared table directory.
   * @param keys - Validated, de-duplicated record keys.
   */
  async removeDocuments(dir, keys) {
    const staged = [];
    try {
      for (const key of keys) {
        const from = join16(dir, `${key}.json`);
        const to = `${from}.deleting`;
        try {
          await rename4(from, to);
        } catch (error) {
          if (error.code === "ENOENT") continue;
          throw error;
        }
        staged.push({ from, to });
      }
      if (staged.length > 0) await fsyncDirectory(dir);
    } catch (error) {
      const restoreFailures = [];
      for (const { from, to } of staged) {
        try {
          await rename4(to, from);
        } catch (restoreError) {
          restoreFailures.push(restoreError);
        }
      }
      if (staged.length > 0) {
        try {
          await fsyncDirectory(dir);
        } catch (restoreError) {
          restoreFailures.push(restoreError);
        }
      }
      if (restoreFailures.length === 0) throw error;
      this.unusable = new StorageError(
        "unknown-state",
        `unit '${this.descriptor.name}' could not restore a failed batch delete; its state is unknown`,
        { cause: new AggregateError([error, ...restoreFailures], "batch delete failed and restoration failed") }
      );
      throw this.unusable;
    }
    await Promise.allSettled(staged.map(({ to }) => rm4(to, { force: true })));
  }
  /**
   * Move one record's document aside as `<key>.json.bak.<YYYYMMDDHHmm>`. The
   * moved file no longer ends in `.json`, so every later read ignores it; the
   * bytes stay on disk for inspection. A same-minute backup of the same
   * key overwrites the previous backup (the newer bytes are the ones worth
   * keeping).
   */
  async backupRecord(table, key) {
    this.assertOpen();
    assertSafeKey(this.descriptor.name, key);
    const path2 = join16(this.tableDir(table), `${key}.json`);
    const moved = `${path2}.bak.${backupStamp(/* @__PURE__ */ new Date())}`;
    await this.tracked(rename4(path2, moved));
    return moved;
  }
  /** Durably replace the global singleton. Only valid when declared. */
  async setGlobal(value) {
    this.assertOpen();
    if (!this.descriptor.hasGlobal) {
      throw new Error(`unit '${this.descriptor.name}' does not declare a global slot`);
    }
    await this.tracked(this.writeDocument(join16(this.dir, "global.json"), value));
  }
  /* jscpd:ignore-start -- the two unit classes are standalone; the drain/guard lifecycle mirrors the shared KvUnit contract */
  /** Drain in-flight writes and release the unit. Idempotent. */
  async close() {
    if (this.closed) {
      await Promise.allSettled(this.inFlight);
      return;
    }
    this.closed = true;
    await Promise.allSettled(this.inFlight);
    this.onClose();
  }
  assertOpen() {
    if (this.closed) {
      throw new StorageError("closed", `unit '${this.descriptor.name}' is closed`);
    }
    if (this.unusable !== void 0) throw this.unusable;
  }
  /* jscpd:ignore-end */
  /** Resolve a declared table's directory; an undeclared table is a caller bug and throws. */
  tableDir(table) {
    if (!this.descriptor.tables.includes(table)) {
      throw new Error(`unit '${this.descriptor.name}' does not declare table '${table}'`);
    }
    return join16(this.dir, table);
  }
  /** Durably replace one document, creating its parent directory. */
  async writeDocument(path2, value) {
    const text3 = serializeRecord(this.descriptor.version, value);
    await mkdir7(dirname9(path2), { recursive: true, mode: 448 });
    await writeAtomic(path2, text3);
  }
  /** Track one durable write so close() drains it. */
  tracked(write) {
    this.inFlight.add(write);
    write.catch(() => {
    }).finally(() => this.inFlight.delete(write));
    return write;
  }
};
function backupStamp(now) {
  const pad2 = (value) => String(value).padStart(2, "0");
  return `${String(now.getFullYear())}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}${pad2(now.getHours())}${pad2(now.getMinutes())}`;
}
function assertSafeKey(unit, key) {
  if (!SAFE_KEY_RE.test(key)) {
    throw new Error(`unit '${unit}': per-record key '${key}' is not path-safe (must match ${SAFE_KEY_RE})`);
  }
}

// third_party/dsh-cua/packages/storage/storage-json/src/index.ts
var name5 = "storage-json";
var inject5 = ["storage"];
var Config6 = z26.object({
  root: z26.string().required()
});
var JsonStorageBackend = class {
  constructor(root) {
    this.root = root;
  }
  root;
  open = /* @__PURE__ */ new Map();
  // Reserved synchronously at open() entry so a concurrent open of the same
  // unit fails, and close() can await opens still in flight.
  opening = /* @__PURE__ */ new Map();
  closed = false;
  kv = {
    // The body up to the first await runs synchronously, so the opening-slot
    // reservation below still excludes a concurrent open of the same unit.
    open: async (descriptor2) => {
      if (this.closed) throw new StorageError("closed", "json backend is closed");
      validateDescriptor(descriptor2);
      if (this.open.has(descriptor2.name) || this.opening.has(descriptor2.name)) {
        throw new Error(`unit '${descriptor2.name}' is already open; a unit has exactly one live handle`);
      }
      const opening = this.openUnit(descriptor2);
      this.opening.set(descriptor2.name, opening);
      return opening.finally(() => this.opening.delete(descriptor2.name));
    }
  };
  async openUnit(descriptor2) {
    await mkdir8(this.root, { recursive: true, mode: 448 });
    const onClose = () => this.open.delete(descriptor2.name);
    const unit = descriptor2.layout === "per-record" ? await openPerRecordUnit(descriptor2, this.root, onClose) : await openSingleUnit(descriptor2, this.root, onClose);
    if (this.closed) {
      await unit.close();
      throw new StorageError("closed", "json backend is closed");
    }
    this.open.set(descriptor2.name, unit);
    return unit;
  }
  async close() {
    if (!this.closed) {
      this.closed = true;
    }
    await Promise.allSettled([...this.opening.values()]);
    for (const unit of [...this.open.values()]) {
      await unit.close();
    }
  }
};
function validateDescriptor(descriptor2) {
  if (!UNIT_NAME_RE.test(descriptor2.name)) {
    throw new StorageError("malformed-medium", `invalid unit name '${descriptor2.name}'`);
  }
  for (const table of descriptor2.tables) {
    if (!UNIT_NAME_RE.test(table)) {
      throw new StorageError("malformed-medium", `invalid table name '${table}' in unit '${descriptor2.name}'`);
    }
  }
}
function apply5(ctx2, config2) {
  const backend = new JsonStorageBackend(config2.root);
  ctx2.effect(() => {
    const unregister = ctx2.storage.backend.register("json", backend);
    return async () => {
      unregister();
      await backend.close();
    };
  });
  ctx2.provide(storageBackendServiceKey("json"), backend);
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/index.ts
import { constants as constants6 } from "node:fs";
import { access as access3, stat } from "node:fs/promises";
import { userInfo as userInfo2 } from "node:os";
import { delimiter, extname as extname2, isAbsolute as isAbsolute7, resolve as resolve7 } from "node:path";

// third_party/dsh-tools/packages/util/http-proxy/src/policy.ts
var POLICY_ENV_NAMES = {
  httpProxy: ["http_proxy", "HTTP_PROXY"],
  httpsProxy: ["https_proxy", "HTTPS_PROXY"],
  noProxy: ["no_proxy", "NO_PROXY"]
};
var PROXY_ENV_NAMES = [
  ...Object.values(POLICY_ENV_NAMES).flat(),
  "all_proxy",
  "ALL_PROXY"
];
var SUPPORTED_PROTOCOLS = /* @__PURE__ */ new Set(["http:", "https:"]);
function isSupportedProxyUrl(value) {
  const parsed = URL.parse(value);
  return parsed !== null && SUPPORTED_PROTOCOLS.has(parsed.protocol);
}
var OCTET = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
var LOOPBACK_IPV4 = new RegExp(`^127\\.${OCTET}\\.${OCTET}\\.${OCTET}$`);

// third_party/dsh-tools/packages/util/http-proxy/src/install.ts
var active;
var inheritedProxyEnv;
function proxyEnvironmentForChild() {
  const policy = active;
  const inherited = inheritedProxyEnv;
  if (policy === void 0 || policy.source === "none" || inherited === void 0) return {};
  const overlay = { NODE_USE_ENV_PROXY: "1" };
  for (const [field, names] of Object.entries(POLICY_ENV_NAMES)) {
    const resolved = policy[field];
    const named = field !== "noProxy" && names.some((name6) => inherited[name6] !== void 0);
    for (const name6 of names) overlay[name6] = named ? inherited[name6] : resolved;
  }
  const parsedByNode = [...POLICY_ENV_NAMES.httpProxy, ...POLICY_ENV_NAMES.httpsProxy];
  if (parsedByNode.some((name6) => overlay[name6] !== void 0 && !isSupportedProxyUrl(overlay[name6]))) {
    delete overlay.NODE_USE_ENV_PROXY;
  }
  return overlay;
}

// third_party/dsh-tools/packages/subprocess/subprocess/src/types.ts
var DSH_ENV_PREFIX = "DSH_";

// third_party/dsh-tools/packages/subprocess/subprocess/src/error.ts
var SubprocessError = class extends HarnessError {
  code;
  /**
   * @param message - names the process operation and the safe next step.
   * @param code - the failure class consumers route on.
   * @param options - standard `cause` chaining; foreign errno and Win32 codes stay there and in `message`.
   */
  constructor(message, code, options) {
    super(message, code, options);
    this.name = "SubprocessError";
    this.code = code;
  }
};
var SubprocessExecutableNotFoundError = class extends SubprocessError {
  /**
   * @param message - provider-specific lookup diagnostic.
   * @param options - original provider failure, when available.
   */
  constructor(message, options) {
    super(message, "SUBPROCESS_EXECUTABLE_NOT_FOUND", options);
    this.name = "SubprocessExecutableNotFoundError";
  }
};

// third_party/dsh-tools/packages/subprocess/subprocess/src/index.ts
var SENSITIVE_ENV_PATTERN = /KEY|PASSWORD|SECRET|TOKEN/i;
function scrubbedParentEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== void 0 && !SENSITIVE_ENV_PATTERN.test(key) && !key.toUpperCase().startsWith(DSH_ENV_PREFIX)) env[key] = value;
  }
  for (const [name6, value] of Object.entries(proxyEnvironmentForChild())) {
    if (value === void 0) Reflect.deleteProperty(env, name6);
    else env[name6] = value;
  }
  return env;
}
var SubprocessRuntime = class extends cordis_exports.Service {
  constructor(ctx2) {
    super(ctx2, "subprocess");
  }
};

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/spawn.ts
import { spawn, spawnSync as spawnSync2 } from "node:child_process";
import { setTimeout as sleepMs } from "node:timers/promises";

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/managed-owner.ts
async function waitWithAbort(pending, signal) {
  if (signal?.aborted) {
    void pending.catch(() => {
    });
    return false;
  }
  if (signal === void 0) {
    await pending;
    return true;
  }
  const aborted = Promise.withResolvers();
  const onAbort = () => {
    aborted.resolve(false);
  };
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    return await Promise.race([pending.then(() => true), aborted.promise]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

// third_party/dsh-tools/packages/subprocess/subprocess/src/control.ts
var SUBPROCESS_CONTROL_FD = 7;
var SUBPROCESS_CONTROL_ENV = "DSH_SUBPROCESS_CONTROL";

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/control-spawn.ts
function controlPipe(child, control) {
  const streams = child.stdio;
  return control === "pipe" ? streams[SUBPROCESS_CONTROL_FD] : void 0;
}
function controlEnvironment(env, control) {
  for (const [key, value] of Object.entries(env)) {
    if (key.toUpperCase() === SUBPROCESS_CONTROL_ENV && value !== void 0) {
      throw new Error(`${SUBPROCESS_CONTROL_ENV} is reserved for subprocess control-channel setup`);
    }
  }
  if (control === "pipe") Object.assign(env, { [SUBPROCESS_CONTROL_ENV]: "pipe" });
  return env;
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/process-inspector.ts
import { closeSync as closeSync2, openSync as openSync2, readFileSync as readFileSync2, readdirSync, readlinkSync, readSync as readSync2, statSync as statSync3 } from "node:fs";
import { execFileSync } from "node:child_process";

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/windows-inspector.ts
import { spawnSync } from "node:child_process";
var requireKoffi = createLazyRequire("koffi", import.meta.url);
function windowsProcessTree(entries, rootPid, started) {
  const byPid = new Map(entries.map((entry) => [entry.pid, entry]));
  const root = byPid.get(rootPid);
  if (root === void 0) return [];
  const byParent = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const children = byParent.get(entry.parentPid) ?? [];
    children.push(entry);
    byParent.set(entry.parentPid, children);
  }
  const visited = /* @__PURE__ */ new Set();
  const result = [];
  const visit = (entry) => {
    if (visited.has(entry.pid)) return;
    visited.add(entry.pid);
    for (const child of byParent.get(entry.pid) ?? []) visit(child);
    const identity2 = started(entry.pid);
    if (identity2 !== void 0) result.push({ pid: entry.pid, started: identity2 });
  };
  visit(root);
  return result;
}
var WindowsProcessInspector = class {
  constructor(internals = defaultWindowsProcessInternals()) {
    this.internals = internals;
  }
  internals;
  foregroundPgid(shellPid) {
    return shellPid;
  }
  isStdinWaiting(_pgid, _shellPid) {
    return false;
  }
  isAlive(identity2) {
    const state2 = this.internals.processState(identity2.pid);
    return state2?.active === true && state2.started === identity2.started;
  }
  snapshot() {
    let entries;
    return {
      tree: (rootPid) => windowsProcessTree(
        entries ??= this.internals.snapshot(),
        rootPid,
        (pid) => this.internals.processState(pid)?.started
      ),
      // Windows has no POSIX sessions; the shell pid stands in as a pseudo group.
      session: () => [],
      alive: (identity2) => this.isAlive(identity2)
    };
  }
  signalGroup(pgid, signal) {
    this.internals.taskkill(pgid, signal === "SIGKILL");
  }
  signalProcess(identity2, signal) {
    if (this.isAlive(identity2)) this.internals.taskkill(identity2.pid, signal === "SIGKILL");
  }
};
function createWindowsProcessInspector(internals = defaultWindowsProcessInternals()) {
  return new WindowsProcessInspector(internals);
}
function taskkillTree(pid, force) {
  if (pid <= 0) return;
  spawnSync("taskkill", ["/PID", String(pid), "/T", ...force ? ["/F"] : []], {
    stdio: "ignore",
    windowsHide: true
  });
}
function isInvalidHandle(value) {
  if (value === null || value === void 0) return true;
  const asBigInt = value;
  return asBigInt === 0n || asBigInt === 0xFFFFFFFFFFFFFFFFn || asBigInt === -1n;
}
function win32Structs() {
  if (cachedStructs !== void 0) return cachedStructs;
  const koffi = requireKoffi();
  const PVOID = koffi.pointer("void");
  const PROCESSENTRY32W = koffi.struct("PROCESSENTRY32W", {
    dwSize: "uint32",
    cntUsage: "uint32",
    th32ProcessID: "uint32",
    th32DefaultHeapID: PVOID,
    th32ModuleID: "uint32",
    cCntThreads: "uint32",
    th32ParentProcessID: "uint32",
    pcPriClassBase: "int32",
    dwFlags: "uint32",
    szExeFile: koffi.array("char16", 260)
  });
  const FILETIME = koffi.struct("FILETIME", {
    dwLowDateTime: "uint32",
    dwHighDateTime: "uint32"
  });
  if (PROCESSENTRY32W.size !== 568) {
    throw new Error(`PROCESSENTRY32W layout mismatch: koffi computed ${PROCESSENTRY32W.size}, Windows headers say 568`);
  }
  cachedStructs = { PVOID, PROCESSENTRY32W, FILETIME };
  return cachedStructs;
}
var cachedStructs;
var TH32CS_SNAPPROCESS = 2;
var PROCESS_QUERY_LIMITED_INFORMATION = 4096;
var SYNCHRONIZE = 1048576;
var WAIT_OBJECT_0 = 0;
var WAIT_TIMEOUT = 258;
var cachedBindings;
function win32Bindings() {
  if (cachedBindings !== void 0) return cachedBindings;
  const koffi = requireKoffi();
  const { PVOID, PROCESSENTRY32W, FILETIME } = win32Structs();
  const kernel32 = koffi.load("kernel32.dll");
  const bind = (name6, result, args) => kernel32.func("__stdcall", name6, result, args);
  cachedBindings = {
    createToolhelp32Snapshot: bind("CreateToolhelp32Snapshot", PVOID, ["uint32", "uint32"]),
    process32FirstW: bind("Process32FirstW", "int", [PVOID, koffi.pointer(PROCESSENTRY32W)]),
    process32NextW: bind("Process32NextW", "int", [PVOID, koffi.pointer(PROCESSENTRY32W)]),
    openProcess: bind("OpenProcess", PVOID, ["uint32", "int", "uint32"]),
    getProcessTimes: bind("GetProcessTimes", "int", [
      PVOID,
      koffi.pointer(FILETIME),
      koffi.pointer(FILETIME),
      koffi.pointer(FILETIME),
      koffi.pointer(FILETIME)
    ]),
    waitForSingleObject: bind("WaitForSingleObject", "uint32", [PVOID, "uint32"]),
    closeHandle: bind("CloseHandle", "int", [PVOID])
  };
  return cachedBindings;
}
function allocNative(type, count) {
  const koffi = requireKoffi();
  const value = koffi.alloc(type, count);
  return value;
}
function snapshotWindowsProcesses(bindings3) {
  const koffi = requireKoffi();
  const { PROCESSENTRY32W } = win32Structs();
  const snapshot2 = bindings3.createToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
  if (isInvalidHandle(snapshot2)) return [];
  const entries = [];
  try {
    const entry = allocNative(PROCESSENTRY32W, 1);
    koffi.encode(entry, "uint32", PROCESSENTRY32W.size);
    let ok = bindings3.process32FirstW(snapshot2, entry);
    while (ok !== 0) {
      const record2 = koffi.decode(entry, PROCESSENTRY32W);
      entries.push({ pid: record2.th32ProcessID, parentPid: record2.th32ParentProcessID });
      ok = bindings3.process32NextW(snapshot2, entry);
    }
  } finally {
    bindings3.closeHandle(snapshot2);
  }
  return entries;
}
function windowsProcessState(bindings3, pid) {
  const koffi = requireKoffi();
  const { FILETIME } = win32Structs();
  const handle = bindings3.openProcess(PROCESS_QUERY_LIMITED_INFORMATION | SYNCHRONIZE, 0, pid);
  if (isInvalidHandle(handle)) return void 0;
  try {
    const creation = allocNative(FILETIME, 1);
    const exit = allocNative(FILETIME, 1);
    const kernel = allocNative(FILETIME, 1);
    const user = allocNative(FILETIME, 1);
    if (bindings3.getProcessTimes(handle, creation, exit, kernel, user) === 0) return void 0;
    const record2 = koffi.decode(creation, FILETIME);
    const wait2 = bindings3.waitForSingleObject(handle, 0);
    if (wait2 !== WAIT_OBJECT_0 && wait2 !== WAIT_TIMEOUT) return void 0;
    return {
      started: `${record2.dwHighDateTime}:${record2.dwLowDateTime}`,
      active: wait2 === WAIT_TIMEOUT
    };
  } finally {
    bindings3.closeHandle(handle);
  }
}
function defaultWindowsProcessInternals() {
  return {
    snapshot: () => snapshotWindowsProcesses(win32Bindings()),
    processState: (pid) => windowsProcessState(win32Bindings(), pid),
    taskkill: taskkillTree
  };
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/process-inspector.ts
var DEFAULT_INTERNALS = {
  readFile: (path2) => readFileSync2(path2, "utf8"),
  readDir: (path2) => readdirSync(path2),
  readLink: (path2) => readlinkSync(path2, "utf8"),
  stat: (path2) => statSync3(path2),
  open: (path2) => openSync2(path2, "r"),
  read: (fd, buffer, length, position) => readSync2(fd, buffer, 0, length, position),
  close: closeSync2,
  exec: (file, args) => execFileSync(file, args, { encoding: "utf8" }),
  kill: (pid, signal) => process.kill(pid, signal)
};
function parseProcStat(text3) {
  const open3 = text3.indexOf("(");
  const close = text3.lastIndexOf(")");
  if (open3 <= 0 || close <= open3) return void 0;
  const pid = Number(text3.slice(0, open3).trim());
  const rest = text3.slice(close + 2).trim().split(/\s+/);
  const state2 = rest[0] || "";
  const parentPid = Number(rest[1]);
  const pgrp = Number(rest[2]);
  const session = Number(rest[3]);
  const ttyDevice = Number(rest[4]);
  const tpgid = Number(rest[5]);
  const started = rest[19];
  if (![pid, parentPid, pgrp, session, ttyDevice, tpgid].every(Number.isSafeInteger) || state2.length !== 1 || started === void 0) return void 0;
  return { pid, parentPid, pgrp, session, state: state2, ttyDevice, tpgid, started };
}
function readLinuxStat(internals, pid) {
  try {
    return parseProcStat(internals.readFile(`/proc/${pid}/stat`));
  } catch (_unreadableProcEntry) {
    return void 0;
  }
}
function linuxDeviceNumber(value) {
  return value >>> 0;
}
function readLinuxTerminalDevice(internals, pid, ttyDevice, tid) {
  const terminalDevice = linuxDeviceNumber(ttyDevice);
  if (terminalDevice === 0) return void 0;
  const path2 = tid === void 0 ? `/proc/${pid}/fd/0` : `/proc/${pid}/task/${tid}/fd/0`;
  try {
    const target2 = internals.readLink(path2);
    if (target2 === "/dev/tty") return terminalDevice;
    const status = internals.stat(path2);
    return status.isCharacterDevice() && linuxDeviceNumber(status.rdev) === terminalDevice ? terminalDevice : void 0;
  } catch (_unreadableStdinDevice) {
    return void 0;
  }
}
function linuxProcessGroupLiveMember(processGroupId, knownMember, internals = DEFAULT_INTERNALS) {
  if (knownMember !== void 0) {
    const known = readLinuxStat(internals, knownMember);
    if (known?.pgrp === processGroupId && !quiescent(known.state)) return knownMember;
  }
  let entries;
  try {
    entries = internals.readDir("/proc");
  } catch (_unreadableProcDirectory) {
    return void 0;
  }
  let matched = false;
  for (const entry of entries) {
    if (!/^\d+$/.test(entry)) continue;
    const stat4 = readLinuxStat(internals, Number(entry));
    if (stat4?.pgrp !== processGroupId) continue;
    matched = true;
    if (!quiescent(stat4.state)) return stat4.pid;
  }
  return matched ? false : void 0;
}
function numericEntries(internals, path2) {
  try {
    return internals.readDir(path2).filter((entry) => /^\d+$/.test(entry)).map(Number);
  } catch (_unreadableProcDirectory) {
    return void 0;
  }
}
function readSyscall(internals, pid, tid) {
  try {
    const text3 = internals.readFile(`/proc/${pid}/task/${tid}/syscall`).trim();
    if (text3 === "running" || text3.startsWith("-1 ")) return void 0;
    const fields = text3.split(/\s+/);
    const number = Number(fields[0]);
    const args = fields.slice(1, 7).map((field) => Number.parseInt(field, 16));
    if (!Number.isSafeInteger(number) || args.some((value) => !Number.isSafeInteger(value))) return void 0;
    return { number, args };
  } catch (_unreadableSyscall) {
    return void 0;
  }
}
function readMemory(internals, pid, address, length) {
  let fd;
  try {
    fd = internals.open(`/proc/${pid}/mem`);
    const buffer = Buffer.alloc(length);
    const count = internals.read(fd, buffer, length, address);
    return buffer.subarray(0, count);
  } catch (_unreadableProcessMemory) {
    return void 0;
  } finally {
    if (fd !== void 0) internals.close(fd);
  }
}
function fdSetHasStdin(internals, pid, address) {
  return address !== 0 && (readMemory(internals, pid, address, 8)?.[0] ?? 0) % 2 === 1;
}
function pollHasStdin(internals, pid, address, count) {
  if (address === 0 || count <= 0) return false;
  const memory = readMemory(internals, pid, address, Math.min(count, 1024) * 8);
  if (memory === void 0) return false;
  for (let offset = 0; offset + 8 <= memory.length; offset += 8) {
    if (memory.readInt32LE(offset) === 0 && (memory.readInt16LE(offset + 4) & 1) !== 0) return true;
  }
  return false;
}
function epollHasStdin(internals, pid, tid, epfd) {
  try {
    return internals.readFile(`/proc/${pid}/task/${tid}/fdinfo/${epfd}`).split("\n").some((line) => /^tfd:\s+0\b/.test(line.trim()));
  } catch (_unreadableFdInfo) {
    return false;
  }
}
var SYSCALLS = {
  x64: { read: 0, select: 23, pselect: 270, poll: 7, ppoll: 271, epollWait: 232, epollPwait: 281 },
  arm64: { read: 63, pselect: 72, ppoll: 73, epollPwait: 22 }
};
var SUPPORTED_SYSCALL_TABLES = Object.values(SYSCALLS);
function linuxSyscallTables(arch) {
  const primary = SYSCALLS[arch];
  if (primary === void 0) return void 0;
  return [primary, ...SUPPORTED_SYSCALL_TABLES.filter((table) => table !== primary)];
}
function syscallWaitsOnStdin(internals, pid, tid, syscall, tables) {
  const [a0 = 0, a1 = 0, a2 = 0] = syscall.args;
  for (const table of tables) {
    if (syscall.number === table.read) return a0 === 0;
    if (syscall.number === table.select || syscall.number === table.pselect) {
      return a0 >= 1 && fdSetHasStdin(internals, pid, a1);
    }
    if (syscall.number === table.poll || syscall.number === table.ppoll) {
      return a1 >= 1 && pollHasStdin(internals, pid, a0, a1);
    }
    if (syscall.number === table.epollWait || syscall.number === table.epollPwait) {
      return a2 >= 1 && epollHasStdin(internals, pid, tid, a0);
    }
  }
  return false;
}
var PosixProcessInspector = class {
  constructor(internals) {
    this.internals = internals;
  }
  internals;
  signalGroup(pgid, signal) {
    this.internals.kill(-pgid, signal);
  }
  signalProcess(identity2, signal) {
    if (this.isAlive(identity2)) this.internals.kill(identity2.pid, signal);
  }
};
function quiescent(state2) {
  return state2 !== void 0 && /^[ZXx]$/.test(state2);
}
var PosixProcessSnapshot = class {
  constructor(rows, complete) {
    this.rows = rows;
    this.complete = complete;
    this.byPid = new Map(rows.map((row) => [row.pid, row]));
  }
  rows;
  complete;
  byPid;
  tree(rootPid) {
    return processTree(this.rows, rootPid);
  }
  session(sessionId) {
    return this.rows.flatMap((row) => row.session === sessionId ? [{ pid: row.pid, started: row.started }] : []);
  }
  alive(identity2) {
    const row = this.byPid.get(identity2.pid);
    return row?.started === identity2.started && !quiescent(row.state);
  }
};
function processTree(entries, rootPid) {
  const byPid = new Map(entries.map((entry) => [entry.pid, entry]));
  const root = byPid.get(rootPid);
  if (root === void 0) return [];
  const byParent = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const children = byParent.get(entry.parentPid) ?? [];
    children.push(entry);
    byParent.set(entry.parentPid, children);
  }
  const visited = /* @__PURE__ */ new Set();
  const result = [];
  const visit = (entry) => {
    if (visited.has(entry.pid)) return;
    visited.add(entry.pid);
    for (const child of byParent.get(entry.pid) ?? []) visit(child);
    result.push({ pid: entry.pid, started: entry.started });
  };
  visit(root);
  return result;
}
var LinuxProcessInspector = class extends PosixProcessInspector {
  constructor(arch, internals) {
    super(internals);
    this.arch = arch;
  }
  arch;
  foregroundPgid(shellPid) {
    const tpgid = readLinuxStat(this.internals, shellPid)?.tpgid;
    return tpgid !== void 0 && tpgid > 0 ? tpgid : void 0;
  }
  isStdinWaiting(pgid, shellPid) {
    const tables = linuxSyscallTables(this.arch);
    if (tables === void 0) return false;
    const shell = readLinuxStat(this.internals, shellPid);
    if (shell === void 0) return false;
    const terminalDevice = readLinuxTerminalDevice(this.internals, shellPid, shell.ttyDevice);
    if (terminalDevice === void 0) return false;
    for (const pid of numericEntries(this.internals, "/proc") ?? []) {
      const process2 = readLinuxStat(this.internals, pid);
      if (process2?.pgrp !== pgid) continue;
      for (const tid of numericEntries(this.internals, `/proc/${pid}/task`) ?? []) {
        const syscall = readSyscall(this.internals, pid, tid);
        if (syscall !== void 0 && syscallWaitsOnStdin(this.internals, pid, tid, syscall, tables) && readLinuxTerminalDevice(this.internals, pid, process2.ttyDevice, tid) === terminalDevice) return true;
      }
    }
    return false;
  }
  isAlive(identity2) {
    const stat4 = readLinuxStat(this.internals, identity2.pid);
    return stat4?.started === identity2.started && !quiescent(stat4.state);
  }
  snapshot() {
    const pids = numericEntries(this.internals, "/proc");
    if (pids === void 0) throw new Error("Cannot inspect processes: /proc directory is unreadable");
    let complete = true;
    const rows = pids.flatMap((pid) => {
      const stat4 = readLinuxStat(this.internals, pid);
      if (stat4 === void 0) complete = false;
      return stat4 === void 0 ? [] : [{
        pid,
        parentPid: stat4.parentPid,
        started: stat4.started,
        session: stat4.session,
        state: stat4.state
      }];
    });
    return new PosixProcessSnapshot(rows, complete);
  }
};
function macProcessTable(internals) {
  let complete = true;
  const rows = internals.exec("/bin/ps", ["-axo", "pid=,ppid=,lstart="]).split("\n").flatMap((line) => {
    const match = /^\s*(\d+)\s+(\d+)\s+(.+?)\s*$/.exec(line);
    if (match?.[1] === void 0 || match[2] === void 0 || match[3] === void 0) {
      if (line.trim().length > 0) complete = false;
      return [];
    }
    return [{
      pid: Number(match[1]),
      parentPid: Number(match[2]),
      started: match[3],
      session: void 0,
      state: void 0
    }];
  });
  return { rows, complete };
}
var MacProcessInspector = class extends PosixProcessInspector {
  foregroundPgid(shellPid) {
    try {
      const value = Number(this.internals.exec("/bin/ps", ["-o", "tpgid=", "-p", String(shellPid)]).trim());
      return Number.isSafeInteger(value) && value > 0 ? value : void 0;
    } catch (_missingProcess) {
      return void 0;
    }
  }
  isStdinWaiting(_pgid, _shellPid) {
    return false;
  }
  isAlive(identity2) {
    return macProcessTable(this.internals).rows.some((entry) => entry.pid === identity2.pid && entry.started === identity2.started);
  }
  snapshot() {
    const table = macProcessTable(this.internals);
    return new PosixProcessSnapshot(table.rows, table.complete);
  }
};
function createProcessInspector(platform = process.platform, arch = process.arch, internals = DEFAULT_INTERNALS) {
  if (platform === "linux") return new LinuxProcessInspector(arch, internals);
  if (platform === "darwin") return new MacProcessInspector(internals);
  if (platform === "win32") return createWindowsProcessInspector();
  throw new Error(`subprocess-local: terminal inspection is unsupported on platform ${platform}`);
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/output.ts
import { randomBytes as randomBytes2 } from "node:crypto";
import { closeSync as closeSync3, mkdtempSync, openSync as openSync3, rmdirSync, unlinkSync, writeSync } from "node:fs";
import { join as join17 } from "node:path";
import { tmpdir as tmpdir3 } from "node:os";
var spillCounter = 0;
var defaultSpillDir;
function privateSpillDir() {
  defaultSpillDir ??= mkdtempSync(join17(tmpdir3(), "dsh-subprocess-"));
  return defaultSpillDir;
}
process.once("exit", () => {
  if (defaultSpillDir === void 0) return;
  try {
    rmdirSync(defaultSpillDir);
  } catch (_spillDirKept) {
  }
});
function reportSpillFailureToStderr(error, label) {
  process.stderr.write(`dsh-subprocess-local: ${label} spill failed; only the in-memory tail is retained: ${String(error)}
`);
}
function logSpillFailure(logger, owner) {
  return (error, label) => {
    const removedDirectory = error.code === "ENOENT";
    logger.error(
      `${owner} could not write the complete ${label} stream to its spill file; the result keeps only the in-memory tail and reports no full-output path.` + (removedDirectory ? " The spill directory no longer exists; a temporary-file cleaner removing it while empty is the usual cause." : ""),
      error
    );
  };
}
function prepareManagedProcessBinding(internals = {}) {
  return {
    spillDir: internals.spillDir ?? privateSpillDir(),
    onSpillFailure: internals.onSpillFailure ?? reportSpillFailureToStderr
  };
}
var OutputCollector = class {
  /**
   * @param maxBytes - in-memory tail cap in bytes.
   * @param label - stream label used in spill file names and failure reports.
   * @param spill - spill storage; omit for tail-only collection.
   */
  constructor(maxBytes, label, spill) {
    this.maxBytes = maxBytes;
    this.label = label;
    this.spill = spill;
    this.spillDisabled = spill === void 0;
  }
  maxBytes;
  label;
  spill;
  chunks = [];
  bytes = 0;
  dropped = false;
  spillFd;
  spillFile;
  spillDisabled;
  /** Total bytes ever pushed (not just retained). */
  total = 0;
  /**
   * Ingest one stream chunk, counting it toward the whole-stream total. On
   * first overflow of the in-memory cap a spill file is opened (when spilling
   * is enabled) and every chunk (already-collected ones included) is appended
   * there from then on; the in-memory tail then drops whole chunks from its
   * head (or the head of a single over-cap chunk) until it fits the cap again.
   * @param chunk - the raw bytes from one stream 'data' event.
   */
  push(chunk) {
    this.total += chunk.length;
    const overflows = this.bytes + chunk.length > this.maxBytes;
    const spill = this.spill;
    if (spill !== void 0 && !this.spillDisabled && (overflows || this.spillFd !== void 0)) this.spillAll(spill, chunk);
    this.chunks.push(chunk);
    this.bytes += chunk.length;
    while (this.bytes > this.maxBytes) {
      const head = this.chunks[0];
      const excess = this.bytes - this.maxBytes;
      if (head.length <= excess) {
        this.chunks.shift();
        this.bytes -= head.length;
      } else {
        this.chunks[0] = head.subarray(excess);
        this.bytes -= excess;
      }
      this.dropped = true;
    }
  }
  /**
   * Open the spill file lazily and append `chunk` (and any prior chunks once).
   * Runs inside the stream's `'data'` listener, so every filesystem failure is
   * contained here: the spill is discarded, reported once, and collection
   * continues with the in-memory tail alone.
   */
  spillAll(spill, chunk) {
    if (this.total > spill.maxBytes) {
      this.discardSpill();
      return;
    }
    try {
      if (this.spillFd === void 0) {
        const file = join17(
          spill.dir,
          `dsh-subprocess-${process.pid}-${++spillCounter}-${randomBytes2(6).toString("hex")}-${this.label}.log`
        );
        const fd = openSync3(file, "wx", 384);
        this.spillFile = file;
        this.spillFd = fd;
        for (const prior of this.chunks) writeSync(fd, prior);
      }
      writeSync(this.spillFd, chunk);
    } catch (error) {
      this.discardSpill();
      try {
        spill.onFailure(error, this.label);
      } catch (reporterFailure) {
        process.stderr.write(`dsh-subprocess-local: spill failure reporter threw: ${String(reporterFailure)}
`);
      }
    }
  }
  /** Stop spilling and remove the file once it can no longer hold the complete stream. */
  discardSpill() {
    const fd = this.spillFd;
    const file = this.spillFile;
    this.spillFd = void 0;
    this.spillFile = void 0;
    this.spillDisabled = true;
    if (fd !== void 0) {
      try {
        closeSync3(fd);
      } catch {
        this.spillFd = fd;
      }
    }
    if (file !== void 0) {
      try {
        unlinkSync(file);
      } catch (_spillUnlinkFailed) {
      }
    }
  }
  /**
   * Incremental read in whole-stream byte coordinates: returns everything
   * pushed since `fromByte`. When `fromByte` has already slid out of the
   * in-memory tail window, the read is `lossy` — it returns the whole
   * retained tail and the gap is only recoverable from the spill file.
   * @param fromByte - whole-stream offset to resume from (a prior read's `nextOffset`; 0 for the first read).
   * @returns the delta text, the offset for the next read, the `lossy` flag, and the spill path when one was created.
   */
  readFrom(fromByte) {
    const windowStart = this.total - this.bytes;
    const buffer = Buffer.concat(this.chunks);
    const lossy = fromByte < windowStart;
    const slice = lossy ? buffer : buffer.subarray(fromByte - windowStart);
    return {
      text: slice.toString("utf8"),
      nextOffset: this.total,
      lossy,
      ...this.spillFile !== void 0 ? { spillPath: this.spillFile } : {}
    };
  }
  /**
   * Copy the retained raw tail with its position in the complete observed stream.
   * @returns independent tail bytes and the total byte count before truncation.
   */
  snapshot() {
    return { bytes: Buffer.concat(this.chunks), totalBytes: this.total };
  }
  /**
   * Close the spill file once the stream has ended. A failed close (delayed
   * writeback fault) stops advertising the spill path — the file may be
   * missing its tail — while every in-memory read keeps working. Idempotent;
   * the spawn path seals both collectors at settlement so reads after exit
   * never point at a still-open file.
   */
  seal() {
    if (this.spillFd === void 0) return;
    try {
      closeSync3(this.spillFd);
    } catch {
      this.spillFile = void 0;
    }
    this.spillFd = void 0;
  }
  /**
   * Seal the spill file and return the final output.
   * @returns the final collected output: tail text, truncation flag, and the spill path when intact.
   */
  finalize() {
    this.seal();
    return {
      text: Buffer.concat(this.chunks).toString("utf8"),
      truncated: this.dropped,
      ...this.spillFile !== void 0 ? { spillPath: this.spillFile } : {}
    };
  }
};

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/spawn.ts
function childEnv(extra) {
  const env = scrubbedParentEnv();
  if (process.platform !== "win32") return { ...env, ...extra };
  let entries = Object.entries(env);
  for (const [key, value] of Object.entries(extra ?? {})) {
    const normalized = key.toUpperCase();
    entries = entries.filter(([inherited]) => inherited.toUpperCase() !== normalized);
    entries.push([key, value]);
  }
  return Object.fromEntries(entries);
}
function sleepTick() {
  return sleepMs(15);
}
function taskkillProcessTree(pid) {
  if (pid === void 0 || pid <= 0) return;
  spawnSync2("taskkill", ["/PID", String(pid), "/T", "/F"], {
    stdio: "ignore",
    windowsHide: true
  });
}
function signalTree(platform, pid, sig, child, taskkill) {
  if (pid === void 0) return;
  if (platform === "win32") {
    taskkill(pid);
    return;
  }
  try {
    process.kill(-pid, sig);
  } catch {
    try {
      child.kill(sig);
    } catch (_childAlreadyExited) {
    }
  }
}
function validateSubprocessSpec(spec) {
  if (!Number.isFinite(spec.graceMs) || spec.graceMs <= 0 || spec.graceMs > MAX_TIMER_DELAY_MS) {
    throw new Error(`subprocess graceMs must be a positive finite number no greater than ${MAX_TIMER_DELAY_MS}`);
  }
  if (spec.signal?.aborted) {
    let reason = "aborted";
    try {
      reason = String(spec.signal.reason ?? reason);
    } catch (_reasonNotStringifiable) {
    }
    const error = new Error(`aborted before spawn: ${reason}`);
    error.name = "AbortError";
    throw error;
  }
  const [program2] = spec.argv;
  if (program2 === void 0 || program2.length === 0) {
    throw new SubprocessError("invalid argv: expected a non-empty program name at argv[0]", "SUBPROCESS_INVALID_ARGV");
  }
}
function directChildResult(child) {
  return new Promise((resolve9, reject) => {
    let completed = false;
    child.once("error", (error) => {
      if (completed) return;
      completed = true;
      reject(error);
    });
    child.once("exit", (exitCode, signal) => {
      if (completed) return;
      completed = true;
      resolve9({ exitCode, signal });
    });
  });
}
function fallbackOwner(platform, pid, child, taskkill, linuxGroupLiveMember, direct) {
  let stopped = false;
  let directSettled = false;
  let observation;
  let liveMember;
  void direct.then(
    () => {
      directSettled = true;
    },
    () => {
      directSettled = true;
    }
  );
  const alive = () => {
    if (stopped || pid === void 0) return false;
    if (platform === "win32") return child.exitCode === null && child.signalCode === null;
    try {
      process.kill(-pid, 0);
      if (directSettled && platform === "linux") {
        const member = linuxGroupLiveMember(pid, liveMember);
        if (member === false) return false;
        if (member !== void 0) liveMember = member;
      }
      return true;
    } catch (error) {
      const code = error.code;
      if (code === "ESRCH") return false;
      if (code === "EPERM") return true;
      return child.exitCode === null && child.signalCode === null;
    }
  };
  return {
    signal: (signal) => {
      if (!alive()) {
        stopped = true;
        return;
      }
      signalTree(platform, pid, signal, child, taskkill);
    },
    waitForExit: async () => {
      if (stopped) return;
      observation ??= (async () => {
        while (alive()) await sleepTick();
        stopped = true;
      })();
      await observation;
    },
    terminateForHostExit: () => {
      if (stopped) return;
      signalTree(platform, pid, "SIGKILL", child, taskkill);
    }
  };
}
function bindManagedProcess(spec, launch, internals = {}) {
  const { spillDir, onSpillFailure } = prepareManagedProcessBinding(internals);
  const { stdin, stdout, stderr } = launch;
  const isCollect = (mode) => mode !== "pipe" && mode !== "inherit";
  const outMode = spec.stdio.stdout;
  const errMode = spec.stdio.stderr;
  const stdinMode = spec.stdio.stdin;
  const collectStream = (mode, stream, label) => {
    if (!isCollect(mode) || stream === null) return void 0;
    const collector = new OutputCollector(
      mode.maxBytes,
      label,
      mode.spill === void 0 ? void 0 : { maxBytes: mode.spill.maxBytes, dir: spillDir, onFailure: onSpillFailure }
    );
    stream.on("data", (chunk) => {
      collector.push(chunk);
    });
    return collector;
  };
  const stdoutCollector = collectStream(outMode, stdout, "stdout");
  const stderrCollector = collectStream(errMode, stderr, "stderr");
  const observeOutputStream = (mode, stream) => {
    if (mode === "inherit" || stream === null || stream.readableEnded || stream.destroyed) return void 0;
    return new Promise((resolve9) => {
      const settle = () => {
        stream.off("end", settle);
        stream.off("close", settle);
        stream.off("error", settle);
        resolve9();
      };
      stream.once("end", settle);
      stream.once("close", settle);
      stream.once("error", settle);
    });
  };
  const stdoutClosed = observeOutputStream(outMode, stdout);
  const stderrClosed = observeOutputStream(errMode, stderr);
  const outputStreamsClosed = Promise.all([stdoutClosed, stderrClosed]);
  const stopCollectors = () => {
    if (stdoutCollector !== void 0) stdout?.destroy();
    if (stderrCollector !== void 0) stderr?.destroy();
    stdoutCollector?.seal();
    stderrCollector?.seal();
  };
  let graceTimer;
  let terminationStarted = false;
  let rangeExitObserved = false;
  let rangeExitObservation;
  let settled = false;
  const scheduleOwnerCleanup = () => {
    if (launch.owner.cleanup === void 0) return false;
    queueMicrotask(() => {
      void done.finally(() => {
        launch.owner.cleanup?.();
      }).catch(() => {
      });
    });
    return true;
  };
  const observeRangeExit = () => {
    rangeExitObservation ??= (async () => {
      await launch.owner.waitForExit();
      rangeExitObserved = true;
      if (graceTimer !== void 0) clearTimeout(graceTimer);
      graceTimer = void 0;
      spec.signal?.removeEventListener("abort", onAbort);
      scheduleOwnerCleanup();
    })().catch((error) => {
      if (!settled || !scheduleOwnerCleanup()) rangeExitObservation = void 0;
      throw error;
    });
    return rangeExitObservation;
  };
  const kill = (sig, cancellationReason) => {
    if (rangeExitObserved) return;
    launch.owner.signal(sig, cancellationReason);
  };
  const terminateWithReason = (cancellationReason) => {
    if (rangeExitObserved || terminationStarted) return;
    terminationStarted = true;
    void observeRangeExit().catch(() => {
    });
    kill("SIGTERM", cancellationReason);
    graceTimer = setTimeout(() => {
      graceTimer = void 0;
      kill("SIGKILL");
    }, spec.graceMs);
  };
  const terminate = () => {
    terminateWithReason(new Error("subprocess terminated before target start"));
  };
  const terminateForHostExit = () => {
    launch.owner.terminateForHostExit();
  };
  const onAbort = () => {
    terminateWithReason(spec.signal?.reason);
  };
  spec.signal?.addEventListener("abort", onAbort, { once: true });
  if (typeof stdinMode === "object" && stdin !== null) {
    stdin.on("error", () => {
    });
    stdin.end(stdinMode.data);
  }
  const done = new Promise((resolve9, reject) => {
    let pipeDrainTimer;
    const settle = (outcome) => {
      if (settled) return;
      settled = true;
      stopCollectors();
      cleanup();
      resolve9(outcome);
    };
    const fail = (error) => {
      settled = true;
      terminate();
      stopCollectors();
      cleanup();
      reject(error);
    };
    launch.direct.then((outcome) => {
      if (stdoutClosed === void 0 && stderrClosed === void 0) {
        settle(outcome);
        return;
      }
      pipeDrainTimer = setTimeout(() => {
        settle(outcome);
      }, spec.graceMs);
      void outputStreamsClosed.then(() => {
        settle(outcome);
      });
    }, fail);
    function cleanup() {
      if (pipeDrainTimer !== void 0) clearTimeout(pipeDrainTimer);
    }
  });
  const waitForExit = async (signal) => {
    if (rangeExitObserved) return true;
    return waitWithAbort(observeRangeExit(), signal);
  };
  return {
    /* v8 ignore start -- pipe-mode streams exist on every conforming launch;
       the null-coalesces guard an internal adapter defect only. */
    stdin: stdinMode === "pipe" ? stdin ?? void 0 : void 0,
    stdout: outMode === "pipe" ? stdout ?? void 0 : void 0,
    stderr: errMode === "pipe" ? stderr ?? void 0 : void 0,
    control: launch.control,
    /* v8 ignore stop */
    collected: {
      ...stdoutCollector !== void 0 ? { stdout: stdoutCollector } : {},
      ...stderrCollector !== void 0 ? { stderr: stderrCollector } : {}
    },
    done,
    terminate,
    terminateForHostExit,
    waitForExit
  };
}
function spawnSubprocess(spec, internals = {}) {
  const binding = prepareManagedProcessBinding(internals);
  const platform = internals.platform ?? process.platform;
  const [program2, ...args] = spec.argv;
  const stdio = [
    spec.stdio.stdin === "ignore" ? "ignore" : "pipe",
    spec.stdio.stdout === "inherit" ? "inherit" : "pipe",
    spec.stdio.stderr === "inherit" ? "inherit" : "pipe"
  ];
  if (spec.stdio.control === "pipe") {
    while (stdio.length < SUBPROCESS_CONTROL_FD) stdio.push("ignore");
    stdio.push("overlapped");
  }
  const child = (internals.spawn ?? spawn)(program2, args, {
    cwd: spec.cwd,
    env: controlEnvironment(childEnv(spec.env), spec.stdio.control),
    stdio,
    detached: platform !== "win32",
    windowsHide: platform === "win32"
  });
  const direct = directChildResult(child);
  const pid = child.pid;
  const owner = fallbackOwner(
    platform,
    pid,
    child,
    internals.taskkill ?? taskkillProcessTree,
    internals.linuxProcessGroupLiveMember ?? linuxProcessGroupLiveMember,
    direct
  );
  return bindManagedProcess(spec, {
    stdin: child.stdin,
    stdout: child.stdout,
    stderr: child.stderr,
    control: controlPipe(child, spec.stdio.control),
    direct,
    owner
  }, binding);
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/linux-scope.ts
import { execFile, spawn as spawn2, spawnSync as spawnSync3 } from "node:child_process";
import { randomBytes as randomBytes3 } from "node:crypto";
import { existsSync as existsSync2, readFileSync as readFileSync4, statSync as statSync5 } from "node:fs";
import { join as join19 } from "node:path";
import { setTimeout as sleepMs2 } from "node:timers/promises";

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/linux-execve.ts
import { getSystemErrorMessage, getSystemErrorName } from "node:util";
var requireKoffi2 = createLazyRequire("koffi", import.meta.url);
var STANDARD_FILE_DESCRIPTORS = [0, 1, 2];
var F_GETFD = 1;
var F_SETFD = 2;
var FD_CLOEXEC = 1;
var F_GETFL = 3;
var F_SETFL = 4;
var O_NONBLOCK = 2048;
var cachedExecve;
function systemError(errno, syscall, path2) {
  const uvError = -errno;
  const code = getSystemErrorName(uvError);
  const detail = getSystemErrorMessage(uvError);
  const subject = path2 === void 0 ? syscall : `${syscall} '${path2}'`;
  const error = Object.assign(new Error(`${code}: ${detail}, ${subject}`), {
    code,
    errno: uvError,
    syscall
  });
  return path2 === void 0 ? error : Object.assign(error, { path: path2 });
}
function loadLinuxExecve() {
  if (cachedExecve !== void 0) return cachedExecve;
  const koffi = requireKoffi2();
  const libc = koffi.load(null);
  const nativeExecve = libc.func(
    "int execve(const char *pathname, const char **argv, const char **envp)"
  );
  const nativeFcntl = libc.func(
    "int fcntl(int fd, int cmd, int arg)"
  );
  cachedExecve = (file, argv, env, control, pipeFds = []) => {
    const descriptors = control === "pipe" ? [...STANDARD_FILE_DESCRIPTORS, SUBPROCESS_CONTROL_FD] : STANDARD_FILE_DESCRIPTORS;
    for (const fd of descriptors) {
      const flags = nativeFcntl(fd, F_GETFD, 0);
      if (flags === -1) throw systemError(koffi.errno(), "fcntl");
      if ((flags & FD_CLOEXEC) === 0) continue;
      if (nativeFcntl(fd, F_SETFD, flags & ~FD_CLOEXEC) === -1) {
        throw systemError(koffi.errno(), "fcntl");
      }
    }
    for (const fd of pipeFds) {
      const flags = nativeFcntl(fd, F_GETFL, 0);
      if (flags === -1) throw systemError(koffi.errno(), "fcntl");
      if ((flags & O_NONBLOCK) !== 0 && nativeFcntl(fd, F_SETFL, flags & ~O_NONBLOCK) === -1) {
        throw systemError(koffi.errno(), "fcntl");
      }
    }
    nativeExecve(
      file,
      [...argv, null],
      [...Object.entries(env).map(([key, value]) => `${key}=${value}`), null]
    );
    throw systemError(koffi.errno(), "execve", file);
  };
  return cachedExecve;
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/runner-protocol.ts
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdtempSync as mkdtempSync2,
  readFileSync as readFileSync3,
  rmdirSync as rmdirSync2,
  unlinkSync as unlinkSync2,
  writeFileSync
} from "node:fs";
import { tmpdir as tmpdir4 } from "node:os";
import { basename as basename2, dirname as dirname10, isAbsolute as isAbsolute5, join as join18 } from "node:path";
function isRecord3(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function hasExactKeys(value, required, optional = []) {
  const allowed = /* @__PURE__ */ new Set([...required, ...optional]);
  return required.every((key) => Object.hasOwn(value, key)) && Object.keys(value).every((key) => allowed.has(key));
}
function isSerializedRunnerError(value) {
  if (!isRecord3(value) || !hasExactKeys(
    value,
    ["name", "message"],
    ["code", "syscall", "path"]
  )) return false;
  return typeof value.name === "string" && typeof value.message === "string" && (value.code === void 0 || typeof value.code === "string") && (value.syscall === void 0 || typeof value.syscall === "string") && (value.path === void 0 || typeof value.path === "string");
}
function parseErrorResult(value) {
  if (!hasExactKeys(value, ["type", "error"]) || !isSerializedRunnerError(value.error)) {
    throw new Error("subprocess runner emitted an invalid error result");
  }
  if (value.type !== "error") {
    throw new Error("subprocess runner emitted an unknown error result");
  }
  return { type: "error", error: value.error };
}
function createLinuxLaunchFiles(request) {
  const directory = mkdtempSync2(join18(tmpdir4(), "dsh-subprocess-launch-"));
  const files = {
    directory,
    requestPath: join18(directory, "launch-request.json"),
    startupErrorPath: join18(directory, "startup-error.json")
  };
  try {
    chmodSync(directory, 448);
    writeFileSync(files.requestPath, JSON.stringify(request), { flag: "wx", mode: 384 });
    return files;
  } catch (error) {
    cleanupLinuxLaunchFiles(files);
    throw error;
  }
}
function readLinuxStartupError(path2) {
  if (!existsSync(path2)) return void 0;
  const value = JSON.parse(readFileSync3(path2, "utf8"));
  if (!isRecord3(value)) throw new Error("subprocess runner emitted an invalid startup error");
  return parseErrorResult(value);
}
function parseWindowsRunnerResult(value) {
  if (!isRecord3(value) || typeof value.type !== "string") {
    throw new Error("subprocess runner emitted an invalid Windows result");
  }
  if (value.type === "error") return parseErrorResult(value);
  if (value.type === "target-exit") {
    const validExitCode = typeof value.exitCode === "number" && Number.isSafeInteger(value.exitCode) && value.exitCode >= 0;
    if (!hasExactKeys(value, ["type", "exitCode"]) || !validExitCode) {
      throw new Error("subprocess runner emitted an invalid target-exit result");
    }
    return {
      type: "target-exit",
      exitCode: value.exitCode
    };
  }
  throw new Error(`subprocess runner emitted an unknown Windows result: ${value.type}`);
}
function deserializeRunnerError(serialized) {
  const error = new Error(serialized.message);
  error.name = serialized.name;
  return Object.assign(error, {
    ...serialized.code === void 0 ? {} : { code: serialized.code },
    ...serialized.syscall === void 0 ? {} : { syscall: serialized.syscall },
    ...serialized.path === void 0 ? {} : { path: serialized.path }
  });
}
function cleanupLinuxLaunchFiles(files) {
  try {
    removeLinuxLaunchFiles(files);
  } catch (_residueRetained) {
  }
}
function removeLinuxLaunchFiles(files) {
  if (lstatSync(files.directory).isSymbolicLink()) {
    unlinkSync2(files.directory);
    return;
  }
  for (const path2 of [
    files.requestPath,
    files.startupErrorPath
  ]) {
    try {
      unlinkSync2(path2);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  rmdirSync2(files.directory);
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/runner-launch.ts
import { accessSync as accessSync2, constants as fsConstants, lstatSync as lstatSync2, statSync as statSync4 } from "node:fs";
import { extname, isAbsolute as isAbsolute6 } from "node:path";
import { inspect } from "node:util";
import { fileURLToPath as fileURLToPath5 } from "node:url";
var SUBPROCESS_RUNNER_ENV = "DSH_SUBPROCESS_RUNNER";
var WINDOWS_RUNNER_SELECTION = "windows";
var SOURCE_TSCONFIG_PATH = fileURLToPath5(new URL("../../../../tsconfig.base.json", import.meta.url));
var RUNNER_CONTROL_ENV_PREFIXES = ["NODE_", "TSX_"];
function spawnRunnerInvocation() {
  if ("pkg" in process) return [process.execPath];
  if (extname(fileURLToPath5(import.meta.url)) !== ".ts") {
    return [process.execPath, fileURLToPath5(new URL("./subprocess-runner.mjs", import.meta.url).href)];
  }
  return [
    process.execPath,
    "--import",
    import.meta.resolve("tsx/esm"),
    fileURLToPath5(new URL("./bin.ts", import.meta.url))
  ];
}
function runnerInvocationAvailable(invocation = spawnRunnerInvocation()) {
  try {
    if (isAbsolute6(invocation[0])) accessSync2(invocation[0], fsConstants.X_OK);
    const entry = invocation.at(-1);
    if (entry !== void 0 && entry !== invocation[0] && isAbsolute6(entry)) {
      accessSync2(entry, fsConstants.R_OK);
    }
    return true;
  } catch {
    return false;
  }
}
function runnerEnvironment(selection, invocation) {
  const entry = invocation?.at(-1);
  const env = childEnv();
  for (const name6 of Object.keys(env)) {
    const normalized = name6.toUpperCase();
    if (RUNNER_CONTROL_ENV_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
      Reflect.deleteProperty(env, name6);
    }
  }
  return {
    ...env,
    [SUBPROCESS_RUNNER_ENV]: selection,
    SYSTEMD_LOG_TARGET: "null",
    ...entry?.endsWith(".ts") === true ? { TSX_TSCONFIG_PATH: SOURCE_TSCONFIG_PATH } : {}
  };
}
function runnerStdio(spec, ipc, stdinCarrier = "pipe") {
  const targetStdio = [
    spec.stdio.stdin === "ignore" ? "ignore" : "pipe",
    spec.stdio.stdout === "inherit" ? "inherit" : "pipe",
    spec.stdio.stderr === "inherit" ? "inherit" : "pipe"
  ];
  if (!ipc) {
    if (spec.stdio.control === "pipe") {
      while (targetStdio.length < SUBPROCESS_CONTROL_FD) targetStdio.push("ignore");
      targetStdio.push("overlapped");
    }
    return targetStdio;
  }
  const runner = [
    "ignore",
    "ignore",
    "ignore",
    "ipc",
    stdinCarrier,
    spec.stdio.stdout === "inherit" ? 1 : "pipe",
    spec.stdio.stderr === "inherit" ? 2 : "pipe"
  ];
  if (spec.stdio.control === "pipe") runner.push("overlapped");
  return runner;
}
function throwNullByteError(property, value, argument) {
  const subject = argument ? `The argument '${property}'` : `The property '${property}'`;
  const error = new TypeError(`${subject} must be a string without null bytes. Received ${inspect(value)}`);
  Object.assign(error, { code: "ERR_INVALID_ARG_VALUE" });
  throw error;
}
function validateNoNullByte(property, value, argument = false) {
  if (value.includes("\0")) throwNullByteError(property, value, argument);
}
function targetEnvironment(spec) {
  spec.argv.forEach((value, index) => {
    validateNoNullByte(index === 0 ? "file" : `args[${String(index - 1)}]`, value, true);
  });
  validateNoNullByte("options.cwd", spec.cwd);
  const env = Object.fromEntries(
    Object.entries(childEnv(spec.env)).filter((entry) => entry[1] !== void 0)
  );
  for (const [key, value] of Object.entries(env)) {
    validateNoNullByte(`options.env['${key}']`, key);
    validateNoNullByte(`options.env['${key}']`, value);
  }
  return controlEnvironment(env, spec.stdio?.control);
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/linux-scope.ts
var SYSTEMCTL_TIMEOUT_MS = 5e3;
var SCOPE_INITIAL_POLL_INTERVAL_MS = 50;
var MISSING_UNIT = /\bunit\b[^\r\n]*(?:could not be found|not found|not loaded)/iu;
var LITERAL_ARGV_OPTION = "--expand-environment=no";
var LITERAL_ARGV_OPTION_REJECTED = /unrecognized option\b.*expand-environment/u;
var KILL_ALL_MEMBERS = "--kill-who=all";
var UNIX_SOCKET_ACCEPTING = 65536;
function managerEnvironment() {
  const environment = childEnv({ LC_ALL: "C" });
  delete environment.SYSTEMD_LOG_TARGET;
  return environment;
}
function quietSystemdEnvironment() {
  return childEnv({ LC_ALL: "C", SYSTEMD_LOG_TARGET: "null" });
}
function querySystemctl(command2, args) {
  return new Promise((resolveResult) => {
    execFile(command2, [...args], {
      encoding: "utf8",
      env: managerEnvironment(),
      timeout: SYSTEMCTL_TIMEOUT_MS
    }, (error, stdout, stderr) => {
      const code = error === null ? 0 : error.code;
      resolveResult({
        status: typeof code === "number" ? code : null,
        stdout,
        stderr,
        ...error === null ? {} : { error }
      });
    });
  });
}
function unitStem(prefix) {
  return `${prefix}-${String(process.pid)}-${randomBytes3(6).toString("hex")}`;
}
function sleepWithAbort(delayMs, signal) {
  return sleepMs2(delayMs, void 0, { signal });
}
function probeLinuxBootstrap(internals = {}) {
  try {
    ;
    (internals.loadLinuxExecve ?? loadLinuxExecve)();
    const invocation = internals.runnerInvocation ?? (internals.resolveRunnerInvocation ?? spawnRunnerInvocation)();
    return (internals.runnerAvailable ?? runnerInvocationAvailable)(invocation);
  } catch {
    return false;
  }
}
function probeLinuxScope(internals = {}) {
  const attempt = (literalArgv) => {
    const unitBase = unitStem("dsh-subprocess-probe");
    const result = (internals.spawnSync ?? spawnSync3)(internals.systemdRun ?? "systemd-run", [
      "--user",
      "--scope",
      "--quiet",
      "--collect",
      ...literalArgv,
      `--unit=${unitBase}`,
      "--",
      internals.systemctl ?? "systemctl",
      "--user",
      "show",
      `${unitBase}.scope`,
      "--property=ActiveState",
      "--value"
    ], {
      encoding: "utf8",
      env: quietSystemdEnvironment(),
      stdio: ["ignore", "ignore", "pipe"],
      timeout: SYSTEMCTL_TIMEOUT_MS
    });
    return { created: result.error === void 0 && result.status === 0, stderr: result.stderr };
  };
  const current = attempt([LITERAL_ARGV_OPTION]);
  if (current.created) return [LITERAL_ARGV_OPTION];
  if (!LITERAL_ARGV_OPTION_REJECTED.test(current.stderr)) return void 0;
  return attempt([]).created ? [] : void 0;
}
function probeLinuxNative(internals = {}) {
  return probeLinuxBootstrap(internals) ? probeLinuxScope(internals) : void 0;
}
function probeLinuxManager(internals = {}) {
  const result = (internals.spawnSync ?? spawnSync3)(internals.systemctl ?? "systemctl", [
    "--user",
    "show",
    "--property=Version",
    "--value"
  ], { env: managerEnvironment(), stdio: "ignore", timeout: SYSTEMCTL_TIMEOUT_MS });
  return result.error === void 0 && result.status === 0;
}
function unixSocketListener(path2, table) {
  let text3;
  try {
    text3 = readFileSync4(table, "utf8");
  } catch (_unreadableSocketTable) {
    return void 0;
  }
  const suffix = ` ${path2}`;
  for (const line of text3.split("\n")) {
    if (!line.endsWith(suffix)) continue;
    const fields = line.trim().split(/\s+/u);
    if (fields.slice(7).join(" ") === path2 && (Number.parseInt(String(fields[3]), 16) & UNIX_SOCKET_ACCEPTING) !== 0) {
      return String(fields[6]);
    }
  }
  return void 0;
}
function linuxManagerListener(internals = {}) {
  const runtimeDirectory = childEnv().XDG_RUNTIME_DIR;
  if (runtimeDirectory === void 0 || runtimeDirectory === "") return void 0;
  return unixSocketListener(join19(runtimeDirectory, "systemd", "private"), internals.unixSocketTable ?? "/proc/net/unix");
}
function systemdRunIdentity(internals = {}) {
  const command2 = internals.systemdRun ?? "systemd-run";
  const candidates = command2.includes("/") ? [command2] : (childEnv().PATH ?? "").split(":").filter((directory) => directory !== "").map((directory) => join19(directory, command2));
  for (const candidate of candidates) {
    let stats;
    try {
      stats = statSync5(candidate, { throwIfNoEntry: false });
    } catch (_unreadableCandidate) {
      continue;
    }
    if (stats?.isFile() === true) return `${String(stats.dev)}:${String(stats.ino)}:${String(stats.size)}:${String(stats.mtimeMs)}`;
  }
  return void 0;
}
function confirmLinuxManager(internals = {}) {
  return linuxManagerListener(internals) !== void 0 || probeLinuxManager(internals);
}
var LinuxScopeNotStartedError = class extends Error {
  name = "LinuxScopeNotStartedError";
};
var LinuxScopeStartup = class {
  constructor(files, kind) {
    this.files = files;
    this.kind = kind;
  }
  files;
  kind;
  terminationSignals = /* @__PURE__ */ new Set();
  resolveOutcome(outcome) {
    const startup = readLinuxStartupError(this.files.startupErrorPath);
    if (startup !== void 0) throw deserializeRunnerError(startup.error);
    if (existsSync2(this.files.requestPath) && !(outcome.signal !== null && this.terminationSignals.has(outcome.signal))) {
      throw new LinuxScopeNotStartedError(
        `${this.kind} scope exited before its bootstrap consumed the launch request; the provider probes native containment again before its next command`
      );
    }
    return outcome;
  }
};
var SystemdScopeOwner = class {
  constructor(unit, startup, direct, systemctl, runSync, query, sleep) {
    this.unit = unit;
    this.startup = startup;
    this.direct = direct;
    this.systemctl = systemctl;
    this.runSync = runSync;
    this.query = query;
    this.sleep = sleep;
  }
  unit;
  startup;
  direct;
  systemctl;
  runSync;
  query;
  sleep;
  establishment = "pending";
  stopped = false;
  terminationRequested = false;
  observation;
  killFailure;
  directKillSettlement;
  wakeGeneration = 0;
  wakeWaiter;
  inspectTaskCount() {
    const result = this.runSync(this.systemctl, [
      "--user",
      "show",
      "--property=LoadState",
      "--property=ActiveState",
      "--property=TasksCurrent",
      this.unit
    ], { encoding: "utf8", env: managerEnvironment(), timeout: SYSTEMCTL_TIMEOUT_MS });
    if (result.error !== void 0 || result.status !== 0 || typeof result.stdout !== "string") return void 0;
    const state2 = this.parseUnitState(result.stdout);
    return state2.loadState === "loaded" && state2.activeState === "active" ? state2.tasksCurrent : void 0;
  }
  signal(signal) {
    if (this.stopped) return;
    this.terminationRequested = true;
    if (this.direct.running()) this.startup.terminationSignals.add(signal);
    this.observeRequestConsumption();
    const directFallbackRequired = this.establishment === "pending";
    let directSignalled = false;
    if (directFallbackRequired && this.direct.running()) directSignalled = this.direct.signal(signal);
    const result = this.runSync(this.systemctl, [
      "--user",
      "kill",
      KILL_ALL_MEMBERS,
      `--signal=${signal}`,
      this.unit
    ], { encoding: "utf8", env: managerEnvironment(), timeout: SYSTEMCTL_TIMEOUT_MS });
    this.wakeObservation();
    if (result.error === void 0 && result.status === 0) {
      if (signal === "SIGKILL") {
        this.killFailure = void 0;
        this.directKillSettlement = void 0;
      }
      return;
    }
    if (!directFallbackRequired && this.direct.running()) directSignalled = this.direct.signal(signal);
    if (signal === "SIGKILL") {
      const output = `${result.stdout}
${result.stderr}`;
      if (!MISSING_UNIT.test(output)) {
        this.killFailure = result.error ?? new Error(
          `systemctl could not signal ${this.unit}: ${output.trim() || `exit ${String(result.status)}`}`
        );
        this.directKillSettlement = directSignalled ? this.direct.settled.then(() => {
        }, () => {
        }) : void 0;
      }
    }
  }
  terminateForHostExit() {
    if (this.stopped) return;
    if (this.direct.running()) {
      try {
        this.direct.signal("SIGKILL");
      } catch (_directSignalFailed) {
      }
    }
    try {
      this.runSync(this.systemctl, [
        "--user",
        "kill",
        KILL_ALL_MEMBERS,
        "--signal=SIGKILL",
        this.unit
      ], { env: managerEnvironment(), stdio: "ignore", timeout: SYSTEMCTL_TIMEOUT_MS });
    } catch (_scopeKillFailed) {
    }
  }
  observeRequestConsumption() {
    if (this.establishment === "pending" && !existsSync2(this.startup.files.requestPath)) {
      this.establishment = "established";
    }
  }
  absentUnit() {
    this.observeRequestConsumption();
    if (this.establishment === "established") return false;
    if (!this.direct.running() && existsSync2(this.startup.files.requestPath)) {
      return false;
    }
    if (this.killFailure !== void 0) throw this.killFailure;
    return true;
  }
  /**
   * Prove an active unit with no processes is the empty managed range rather
   * than a launch still placing its payload. systemd ends a scope only on the
   * populated-to-empty transition, so a payload killed before it entered the
   * cgroup leaves the unit active forever. A departed client cannot add another
   * payload; a consumed request proves the payload already entered the scope,
   * even while its direct-process exit notification is pending.
   */
  emptyRange(tasksCurrent) {
    return this.terminationRequested && tasksCurrent === 0 && (!this.direct.running() || !existsSync2(this.startup.files.requestPath));
  }
  /** Release a leftover empty scope so the transient unit is collected and cannot accumulate. */
  releaseEmptyRange() {
    try {
      this.runSync(this.systemctl, ["--user", "stop", this.unit], {
        env: managerEnvironment(),
        stdio: "ignore",
        timeout: SYSTEMCTL_TIMEOUT_MS
      });
    } catch (_scopeStopFailed) {
    }
  }
  parseUnitState(stdout) {
    const values = /* @__PURE__ */ new Map();
    for (const line of stdout.split(/\r?\n/u)) {
      if (line === "") continue;
      const separator = line.indexOf("=");
      if (separator <= 0) {
        throw new Error(`systemctl returned malformed state for ${this.unit}: ${JSON.stringify(stdout.trim())}`);
      }
      const name6 = line.slice(0, separator);
      if (values.has(name6)) {
        throw new Error(`systemctl returned duplicate ${name6} for ${this.unit}`);
      }
      values.set(name6, line.slice(separator + 1));
    }
    const loadState = values.get("LoadState");
    const activeState = values.get("ActiveState");
    const reportedTasks = values.get("TasksCurrent");
    const tasksCurrent = reportedTasks === "[not set]" ? void 0 : reportedTasks;
    if (values.size !== (reportedTasks === void 0 ? 2 : 3) || loadState === void 0 || activeState === void 0) {
      throw new Error(`systemctl returned incomplete state for ${this.unit}: ${JSON.stringify(stdout.trim())}`);
    }
    if (tasksCurrent !== void 0 && !/^\d+$/u.test(tasksCurrent)) {
      throw new Error(`systemctl returned a non-numeric TasksCurrent for ${this.unit}: ${JSON.stringify(tasksCurrent)}`);
    }
    return {
      loadState,
      activeState,
      tasksCurrent: tasksCurrent === void 0 ? void 0 : Number(tasksCurrent)
    };
  }
  async rangeActive() {
    this.observeRequestConsumption();
    const generation = this.wakeGeneration;
    const directRunning = this.direct.running();
    const result = await this.query(this.systemctl, [
      "--user",
      "show",
      this.unit,
      "--property=LoadState",
      "--property=ActiveState",
      "--property=TasksCurrent"
    ]);
    if (generation !== this.wakeGeneration) return true;
    const output = `${result.stdout}
${result.stderr}`;
    if (result.status === 0) {
      const { loadState, activeState, tasksCurrent } = this.parseUnitState(result.stdout);
      if (loadState === "not-found" && activeState === "inactive") return this.absentUnit();
      if (loadState !== "loaded") {
        throw new Error(
          `systemctl returned unknown state for ${this.unit}: ${JSON.stringify({ loadState, activeState })}`
        );
      }
      this.establishment = "established";
      if (activeState === "inactive" || activeState === "failed") return false;
      if (!["active", "activating", "reloading", "deactivating"].includes(activeState)) {
        throw new Error(`systemctl returned unknown ActiveState for ${this.unit}: ${JSON.stringify(activeState)}`);
      }
      if (this.emptyRange(tasksCurrent)) {
        this.releaseEmptyRange();
        return false;
      }
      if (this.killFailure !== void 0) {
        if (directRunning && this.directKillSettlement !== void 0) {
          const settlement = this.directKillSettlement;
          this.directKillSettlement = void 0;
          await settlement;
          return this.rangeActive();
        }
        throw this.killFailure;
      }
      return true;
    }
    if (!MISSING_UNIT.test(output)) {
      if (result.error !== void 0) throw result.error;
      throw new Error(`systemctl could not read ${this.unit}: ${output.trim() || `exit ${String(result.status)}`}`);
    }
    return this.absentUnit();
  }
  wakeObservation() {
    this.wakeGeneration += 1;
    this.wakeWaiter?.resolve();
    this.wakeWaiter = void 0;
  }
  async waitForPoll(delayMs, generation) {
    if (generation !== this.wakeGeneration) return;
    const wake = Promise.withResolvers();
    const waiter = { generation, resolve: wake.resolve };
    const sleepController = new AbortController();
    this.wakeWaiter = waiter;
    try {
      await Promise.race([this.sleep(delayMs, sleepController.signal), wake.promise]);
    } finally {
      sleepController.abort();
      if (this.wakeWaiter === waiter) this.wakeWaiter = void 0;
    }
  }
  async waitForExit() {
    if (this.stopped) return;
    this.observation ??= (async () => {
      let pollIntervalMs = SCOPE_INITIAL_POLL_INTERVAL_MS;
      let generation = this.wakeGeneration;
      while (await this.rangeActive()) {
        await this.waitForPoll(pollIntervalMs, generation);
        generation = this.wakeGeneration;
        if (this.establishment === "established") {
          pollIntervalMs = Math.min(pollIntervalMs * 2, SYSTEMCTL_TIMEOUT_MS);
        }
      }
      this.stopped = true;
    })().catch((error) => {
      this.observation = void 0;
      throw error;
    });
    await this.observation;
  }
  cleanup() {
    cleanupLinuxLaunchFiles(this.startup.files);
  }
};
function scopeArgs(unitBase, literalArgv, invocation, argv) {
  return [
    "--user",
    "--scope",
    "--quiet",
    "--collect",
    ...literalArgv,
    `--unit=${unitBase}`,
    "--",
    ...invocation,
    "--",
    ...argv
  ];
}
function directOutcome(child, startup) {
  return new Promise((resolveOutcome, rejectOutcome) => {
    let settled = false;
    child.once("error", (error) => {
      if (settled) return;
      settled = true;
      rejectOutcome(error);
    });
    child.once("exit", (exitCode, signal) => {
      if (settled) return;
      settled = true;
      try {
        resolveOutcome(startup.resolveOutcome({ exitCode, signal }));
      } catch (error) {
        const failure3 = error instanceof Error ? error : new Error(String(error));
        rejectOutcome(failure3);
      }
    });
  });
}
function signalLinuxDirectProcess(pid, send2) {
  try {
    if (send2()) return true;
  } catch (_signalFailed) {
  }
  try {
    process.kill(pid, 0);
    return false;
  } catch (error) {
    return error.code === "ESRCH";
  }
}
function signalChildGroup(child, signal) {
  let groupSignalled = false;
  try {
    groupSignalled = process.kill(-child.pid, signal);
  } catch (_groupSignalFailed) {
  }
  if (groupSignalled && signal === "SIGTERM") return true;
  return signalLinuxDirectProcess(child.pid, () => process.kill(child.pid, signal));
}
function prepareLinuxTerminalScope(spec, targetEnv, literalArgv, internals = {}) {
  const invocation = internals.runnerInvocation ?? spawnRunnerInvocation();
  const files = createLinuxLaunchFiles({ cwd: spec.cwd, env: targetEnv });
  const startup = new LinuxScopeStartup(files, "terminal");
  const unitBase = unitStem("dsh-terminal");
  return {
    command: internals.systemdRun ?? "systemd-run",
    args: scopeArgs(unitBase, literalArgv, invocation, spec.argv),
    cwd: process.cwd(),
    env: runnerEnvironment(files.requestPath, invocation),
    bindOwner: (direct) => new SystemdScopeOwner(
      `${unitBase}.scope`,
      startup,
      direct,
      internals.systemctl ?? "systemctl",
      internals.spawnSync ?? spawnSync3,
      internals.systemctlQuery ?? querySystemctl,
      internals.sleep ?? sleepWithAbort
    ),
    resolveOutcome: (outcome) => startup.resolveOutcome(outcome),
    cleanup: () => {
      cleanupLinuxLaunchFiles(files);
    }
  };
}
function launchLinuxScope(spec, targetEnv, literalArgv, internals = {}) {
  const invocation = internals.runnerInvocation ?? spawnRunnerInvocation();
  const stdio = runnerStdio(spec, false);
  const files = createLinuxLaunchFiles({
    cwd: spec.cwd,
    env: targetEnv,
    pipeFds: stdio.slice(0, 3).flatMap((disposition, fd) => disposition === "pipe" ? [fd] : []),
    ...spec.stdio.control === void 0 ? {} : { control: spec.stdio.control }
  });
  const startup = new LinuxScopeStartup(files, "subprocess");
  const unitBase = unitStem("dsh-subprocess");
  let child;
  try {
    child = (internals.spawn ?? spawn2)(internals.systemdRun ?? "systemd-run", scopeArgs(
      unitBase,
      literalArgv,
      invocation,
      spec.argv
    ), {
      cwd: process.cwd(),
      env: runnerEnvironment(files.requestPath, invocation),
      stdio,
      detached: true
    });
  } catch (error) {
    cleanupLinuxLaunchFiles(files);
    throw error;
  }
  const direct = directOutcome(child, startup);
  const owner = new SystemdScopeOwner(
    `${unitBase}.scope`,
    startup,
    {
      running: () => child.pid !== void 0 && child.exitCode === null && child.signalCode === null,
      signal: (signal) => signalChildGroup(child, signal),
      settled: direct
    },
    internals.systemctl ?? "systemctl",
    internals.spawnSync ?? spawnSync3,
    internals.systemctlQuery ?? querySystemctl,
    internals.sleep ?? sleepWithAbort
  );
  return {
    stdin: child.stdin,
    stdout: child.stdout,
    stderr: child.stderr,
    control: controlPipe(child, spec.stdio.control),
    direct,
    owner
  };
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/linux-scope-selector.ts
var LinuxScopeSelector = class {
  /** @param observe - host checks consulted by each selection. */
  constructor(observe) {
    this.observe = observe;
  }
  observe;
  state = { kind: "unprobed", trigger: "first" };
  generation = 0;
  /**
   * Choose containment for one eligible launch.
   * @returns the decision and the branch that produced it.
   */
  select() {
    const state2 = this.state;
    if (state2.kind === "unprobed") return this.probe(state2.trigger);
    if (state2.kind === "available") {
      if (this.observe.launcherIdentity() !== state2.launcher) return this.probe("launcher-changed");
      return this.observe.confirmManager() ? { kind: "scope", reason: "manager-confirmed", literalArgv: state2.literalArgv, generation: this.generation, probe: void 0 } : { kind: "fallback", reason: "manager-unconfirmed", probe: void 0 };
    }
    const listener = this.observe.managerListener();
    if (listener === void 0) return { kind: "fallback", reason: "no-listener", probe: void 0 };
    if (listener === state2.listener) return { kind: "fallback", reason: "same-listener", probe: void 0 };
    return this.probe("new-listener");
  }
  /**
   * Record that a scope launched under generation exited before its bootstrap started the target,
   * so the next selection probes again. Launches from a superseded probe are ignored.
   * @param generation - generation of the scope decision that launched it.
   */
  scopeNotStarted(generation) {
    if (generation === this.generation) this.state = { kind: "unprobed", trigger: "scope-not-started" };
  }
  probe(trigger) {
    this.generation += 1;
    const listener = this.observe.managerListener();
    const launcher = this.observe.launcherIdentity();
    const literalArgv = this.observe.probe();
    if (literalArgv === void 0) {
      this.state = { kind: "unavailable", listener };
      return { kind: "fallback", reason: "probe-unavailable", probe: trigger };
    }
    this.state = { kind: "available", literalArgv, launcher };
    return { kind: "scope", reason: "probe-available", literalArgv, generation: this.generation, probe: trigger };
  }
};

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/windows-job.ts
import { spawn as spawn3 } from "node:child_process";
import { closeSync as closeSync4, openSync as openSync4 } from "node:fs";
import { devNull } from "node:os";

// third_party/dsh-tools/packages/subprocess/win32-process/src/abi.ts
var FORMAT_MESSAGE_FROM_SYSTEM = 4096;
var FORMAT_MESSAGE_IGNORE_INSERTS = 512;
var JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 8192;
var JOB_OBJECT_LIMIT_BREAKAWAY_OK = 2048;
var JobObjectExtendedLimitInformation = 9;
var JOBOBJECT_EXTENDED_LIMIT_SIZE = 144;
var JOBOBJECT_EXTENDED_LIMIT_FLAGS_OFFSET = 16;
var STARTUPINFOW_SIZE = 104;
var PROCESS_INFORMATION_SIZE = 24;

// third_party/dsh-tools/packages/subprocess/win32-process/src/errors.ts
var WIN32_ERROR = "WIN32_ERROR";
var Win32Error = class extends HarnessError {
  /** Win32 function whose checked result failed. */
  api;
  /** Exact GetLastError value or direct Win32 API error code. */
  win32Code;
  /**
   * @param api - Win32 function whose checked result failed.
   * @param win32Code - exact GetLastError value or direct API error code.
   * @param detail - optional subject, such as the path the call targeted.
   */
  constructor(api, win32Code, detail) {
    super(`${api} failed (Win32 ${win32Code})${detail === void 0 ? "" : `: ${detail}`}`, WIN32_ERROR);
    this.name = "Win32Error";
    this.api = api;
    this.win32Code = win32Code;
  }
};

// third_party/dsh-tools/packages/subprocess/win32-process/src/koffi.ts
var requireKoffi3 = createLazyRequire("koffi", import.meta.url);

// third_party/dsh-tools/packages/subprocess/win32-process/src/ffi.ts
function isNullPtr(value) {
  return value === null || value === void 0 || value === 0n;
}
var cachedTypes;
function win32Types() {
  if (cachedTypes !== void 0) return cachedTypes;
  const koffi = requireKoffi3();
  const PVOID = koffi.pointer("void");
  const PPVOID = koffi.pointer(PVOID);
  const STARTUPINFOW = koffi.struct("DSH_STARTUPINFOW", {
    cb: "uint32",
    lpReserved: "str16",
    lpDesktop: "str16",
    lpTitle: "str16",
    dwX: "uint32",
    dwY: "uint32",
    dwXSize: "uint32",
    dwYSize: "uint32",
    dwXCountChars: "uint32",
    dwYCountChars: "uint32",
    dwFillAttribute: "uint32",
    dwFlags: "uint32",
    wShowWindow: "uint16",
    cbReserved2: "uint16",
    lpReserved2: koffi.pointer("uint8"),
    hStdInput: PVOID,
    hStdOutput: PVOID,
    hStdError: PVOID
  });
  const PROCESS_INFORMATION = koffi.struct("DSH_PROCESS_INFORMATION", {
    hProcess: PVOID,
    hThread: PVOID,
    dwProcessId: "uint32",
    dwThreadId: "uint32"
  });
  if (STARTUPINFOW.size !== STARTUPINFOW_SIZE) {
    throw new Error(`STARTUPINFOW layout mismatch: koffi computed ${STARTUPINFOW.size}, expected ${STARTUPINFOW_SIZE}`);
  }
  if (PROCESS_INFORMATION.size !== PROCESS_INFORMATION_SIZE) {
    throw new Error(`PROCESS_INFORMATION layout mismatch: koffi computed ${PROCESS_INFORMATION.size}, expected ${PROCESS_INFORMATION_SIZE}`);
  }
  return cachedTypes = { PVOID, PPVOID, STARTUPINFOW, PROCESS_INFORMATION };
}
var cachedContext;
var cached;
function bindingContext() {
  if (cachedContext !== void 0) return cachedContext;
  const koffi = requireKoffi3();
  const kernel32 = koffi.load("kernel32.dll");
  const advapi32 = koffi.load("advapi32.dll");
  const bind = (lib, name6, result, args) => lib.func("__stdcall", name6, result, args);
  cachedContext = { kernel32, advapi32, bind };
  return cachedContext;
}
function bindings() {
  if (cached !== void 0) return cached;
  const koffi = requireKoffi3();
  const { PVOID, PPVOID, STARTUPINFOW, PROCESS_INFORMATION } = win32Types();
  const { kernel32, advapi32, bind } = bindingContext();
  const node = koffi.load(null);
  cached = {
    closeHandle: bind(kernel32, "CloseHandle", "int", [PVOID]),
    getLastError: bind(kernel32, "GetLastError", "uint32", []),
    getFileType: bind(kernel32, "GetFileType", "uint32", [PVOID]),
    formatMessageW: bind(kernel32, "FormatMessageW", "uint32", [
      "uint32",
      PVOID,
      "uint32",
      "uint32",
      PVOID,
      "uint32",
      PVOID
    ]),
    createPipe: bind(kernel32, "CreatePipe", "int", [PPVOID, PPVOID, PVOID, "uint32"]),
    setHandleInformation: bind(kernel32, "SetHandleInformation", "int", [PVOID, "uint32", "uint32"]),
    createProcessAsUserW: bind(advapi32, "CreateProcessAsUserW", "int", [
      PVOID,
      "str16",
      "str16",
      PVOID,
      PVOID,
      "int",
      "uint32",
      PVOID,
      "str16",
      koffi.pointer(STARTUPINFOW),
      koffi.pointer(PROCESS_INFORMATION)
    ]),
    createProcessW: bind(kernel32, "CreateProcessW", "int", [
      "str16",
      "str16",
      PVOID,
      PVOID,
      "int",
      "uint32",
      PVOID,
      "str16",
      koffi.pointer(STARTUPINFOW),
      koffi.pointer(PROCESS_INFORMATION)
    ]),
    readFile: bind(kernel32, "ReadFile", "int", [PVOID, PVOID, "uint32", koffi.pointer("uint32"), PVOID]),
    peekNamedPipe: bind(kernel32, "PeekNamedPipe", "int", [
      PVOID,
      PVOID,
      "uint32",
      koffi.pointer("uint32"),
      koffi.pointer("uint32"),
      koffi.pointer("uint32")
    ]),
    waitForSingleObject: bind(kernel32, "WaitForSingleObject", "uint32", [PVOID, "uint32"]),
    getExitCodeProcess: bind(kernel32, "GetExitCodeProcess", "int", [PVOID, koffi.pointer("uint32")]),
    createJobObjectW: bind(kernel32, "CreateJobObjectW", PVOID, [PVOID, "str16"]),
    setInformationJobObject: bind(kernel32, "SetInformationJobObject", "int", [PVOID, "int", PVOID, "uint32"]),
    queryInformationJobObject: bind(kernel32, "QueryInformationJobObject", "int", [
      PVOID,
      "int",
      PVOID,
      "uint32",
      PVOID
    ]),
    assignProcessToJobObject: bind(kernel32, "AssignProcessToJobObject", "int", [PVOID, PVOID]),
    resumeThread: bind(kernel32, "ResumeThread", "uint32", [PVOID]),
    terminateProcess: bind(kernel32, "TerminateProcess", "int", [PVOID, "uint32"]),
    terminateJobObject: bind(kernel32, "TerminateJobObject", "int", [PVOID, "uint32"]),
    getStdHandle: bind(kernel32, "GetStdHandle", PVOID, ["int"]),
    uvGetOsfhandle: node.func("uv_get_osfhandle", PVOID, ["int"])
  };
  return cached;
}
function loadWin32ProcessBindings() {
  return bindings();
}
function errorText(api, win32Code) {
  const buffer = Buffer.alloc(1024);
  const length = api.formatMessageW(
    FORMAT_MESSAGE_FROM_SYSTEM | FORMAT_MESSAGE_IGNORE_INSERTS,
    null,
    win32Code,
    0,
    buffer,
    buffer.length / 2,
    null
  );
  return length === 0 ? "" : buffer.subarray(0, length * 2).toString("utf16le").trim();
}
function throwLastError(api, name6, detail) {
  const win32Code = api.getLastError();
  throw new Win32Error(name6, win32Code, detail ?? errorText(api, win32Code));
}
function throwWin32(api, name6, win32Code, detail) {
  throw new Win32Error(name6, win32Code, detail ?? errorText(api, win32Code));
}

// third_party/dsh-tools/packages/subprocess/win32-process/src/process.ts
function createKillOnCloseJob(api) {
  const job = api.createJobObjectW(null, null);
  if (isNullPtr(job)) throwLastError(api, "CreateJobObjectW");
  const information = Buffer.alloc(JOBOBJECT_EXTENDED_LIMIT_SIZE);
  information.writeUInt32LE(
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE | JOB_OBJECT_LIMIT_BREAKAWAY_OK,
    JOBOBJECT_EXTENDED_LIMIT_FLAGS_OFFSET
  );
  if (api.setInformationJobObject(
    job,
    JobObjectExtendedLimitInformation,
    information,
    information.length
  ) === 0) {
    const win32Code = api.getLastError();
    api.closeHandle(job);
    throwWin32(api, "SetInformationJobObject", win32Code);
  }
  return job;
}
function probeCurrentTokenJobSupport(api) {
  const job = createKillOnCloseJob(api);
  closeHandleChecked(api, job, "current-token Job capability probe");
}
function closeHandleChecked(api, handle, detail) {
  if (api.closeHandle(handle) === 0) throwLastError(api, "CloseHandle", detail);
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/windows-job.ts
function runnerIpcFailure(error) {
  if (error instanceof SubprocessError) return error;
  return new SubprocessError(
    `subprocess-local: Windows runner IPC failed: ${String(error)}`,
    "SUBPROCESS_RUNNER_IPC_FAILED",
    { cause: error }
  );
}
function isWindowsStartCancellationError(error) {
  return error.name === "Error" && error.message === "subprocess target start was cancelled" && error.code === void 0 && error.syscall === void 0 && error.path === void 0;
}
function probeWindowsJob(internals = {}) {
  try {
    const invocation = internals.runnerInvocation ?? (internals.resolveRunnerInvocation ?? spawnRunnerInvocation)();
    if (!(internals.runnerAvailable ?? runnerInvocationAvailable)(invocation)) return false;
    const api = (internals.loadWin32ProcessBindings ?? loadWin32ProcessBindings)();
    (internals.probeCurrentTokenJobSupport ?? probeCurrentTokenJobSupport)(api);
    return true;
  } catch {
    return false;
  }
}
var WindowsJobOwner = class {
  constructor(runner, exited, directResultType, failInfrastructure) {
    this.runner = runner;
    this.exited = exited;
    this.directResultType = directResultType;
    this.failInfrastructure = failInfrastructure;
    void this.exited.catch(() => {
    });
  }
  runner;
  exited;
  directResultType;
  failInfrastructure;
  cancellationReason;
  cancellationReasonSet = false;
  terminationSent = false;
  signal(_signal, cancellationReason) {
    if (!this.cancellationReasonSet) {
      this.cancellationReason = cancellationReason;
      this.cancellationReasonSet = true;
    }
    if (this.terminationSent || !this.runner.connected) return;
    this.terminationSent = true;
    try {
      this.runner.send?.({ type: "terminate" }, (error) => {
        if (error === null || this.directResultType() !== void 0) return;
        this.failInfrastructure(error);
        this.terminateForHostExit();
      });
    } catch (error) {
      this.failInfrastructure(error);
      this.terminateForHostExit();
    }
  }
  mapStartFailure(failure3, serialized) {
    return this.cancellationReasonSet && isWindowsStartCancellationError(serialized) ? this.cancellationReason : failure3;
  }
  async waitForExit() {
    await this.exited;
  }
  terminateForHostExit() {
    try {
      this.runner.kill("SIGKILL");
    } catch (_runnerKillFailed) {
    }
  }
};
function launchWindowsJob(spec, targetEnv, internals = {}) {
  const invocation = internals.runnerInvocation ?? spawnRunnerInvocation();
  const [command2, ...prefix] = invocation;
  const ignoredStdinFd = spec.stdio.stdin === "ignore" ? openSync4(devNull, "r") : void 0;
  let child;
  try {
    child = (internals.spawn ?? spawn3)(command2, [
      ...prefix,
      "--",
      ...spec.argv
    ], {
      cwd: process.cwd(),
      windowsHide: true,
      env: runnerEnvironment(WINDOWS_RUNNER_SELECTION, invocation),
      stdio: runnerStdio(spec, true, ignoredStdinFd ?? "pipe")
    });
  } finally {
    if (ignoredStdinFd !== void 0) closeSync4(ignoredStdinFd);
  }
  const targetStdin = child.stdio[4];
  const direct = Promise.withResolvers();
  const rangeExit = Promise.withResolvers();
  let directResultType;
  let runnerSpawned = false;
  let runnerExit;
  let ipcDisconnected = false;
  const failInfrastructure = (error) => {
    direct.reject(error);
    rangeExit.reject(error);
  };
  const settleRange = () => {
    if (!runnerSpawned || runnerExit === void 0) return;
    const { exitCode, signal } = runnerExit;
    if (exitCode === 0 && signal === null) {
      if (directResultType !== void 0) {
        rangeExit.resolve();
        return;
      }
      if (!ipcDisconnected) return;
    }
    const status = signal !== null ? `signal ${signal}` : exitCode === null ? "without an exit status" : `exit code ${String(exitCode)}`;
    failInfrastructure(new SubprocessError(
      `subprocess-local: Windows Job runner exited with ${status} before proving its managed range empty`,
      "SUBPROCESS_RUNNER_FAILED"
    ));
  };
  const owner = new WindowsJobOwner(
    child,
    rangeExit.promise,
    () => directResultType,
    failInfrastructure
  );
  child.on("message", (value) => {
    if (directResultType !== void 0) {
      const error = new SubprocessError("subprocess-local: Windows runner emitted more than one direct result", "SUBPROCESS_RUNNER_IPC_FAILED");
      failInfrastructure(error);
      owner.terminateForHostExit();
      return;
    }
    let result;
    try {
      result = parseWindowsRunnerResult(value);
    } catch (error) {
      failInfrastructure(new SubprocessError(
        `subprocess-local: Windows runner emitted a malformed result: ${String(error)}`,
        "SUBPROCESS_RUNNER_IPC_FAILED",
        { cause: error }
      ));
      owner.terminateForHostExit();
      return;
    }
    directResultType = result.type;
    if (result.type === "target-exit") {
      direct.resolve({ exitCode: result.exitCode, signal: null });
    } else {
      direct.reject(owner.mapStartFailure(deserializeRunnerError(result.error), result.error));
    }
    settleRange();
  });
  child.once("spawn", () => {
    runnerSpawned = true;
    try {
      if (child.send === void 0) {
        throw new SubprocessError("subprocess-local: Windows runner has no IPC channel", "SUBPROCESS_RUNNER_IPC_FAILED");
      }
      child.send({ type: "start", cwd: spec.cwd, env: targetEnv, ...spec.stdio.control === void 0 ? {} : { control: spec.stdio.control } }, (error) => {
        if (error === null) return;
        failInfrastructure(runnerIpcFailure(error));
        owner.terminateForHostExit();
      });
    } catch (error) {
      failInfrastructure(runnerIpcFailure(error));
      owner.terminateForHostExit();
    }
  });
  child.once("error", (error) => {
    if (!runnerSpawned) {
      direct.reject(error);
      rangeExit.resolve();
      return;
    }
    failInfrastructure(new SubprocessError(
      `subprocess-local: Windows Job runner failed after it started: ${String(error)}`,
      "SUBPROCESS_RUNNER_FAILED",
      { cause: error }
    ));
  });
  child.once("exit", (exitCode, signal) => {
    runnerExit = { exitCode, signal };
    settleRange();
  });
  child.once("disconnect", () => {
    ipcDisconnected = true;
    settleRange();
  });
  return {
    stdin: spec.stdio.stdin === "ignore" ? null : targetStdin,
    stdout: child.stdio[5],
    stderr: child.stdio[6],
    control: controlPipe(child, spec.stdio.control),
    direct: direct.promise,
    owner
  };
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/terminal.ts
import { Buffer as Buffer7 } from "node:buffer";
import { constants as constants5 } from "node:os";
import { PassThrough as PassThrough3 } from "node:stream";
function delay2(ms, signal) {
  return new Promise((resolve9) => {
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", finish);
      resolve9();
    };
    const timer = setTimeout(finish, ms);
    signal?.addEventListener("abort", finish, { once: true });
  });
}
async function raceWithDelay(operation2, ms, timeout) {
  const controller = new AbortController();
  try {
    return await Promise.race([
      operation2,
      delay2(ms, controller.signal).then(() => timeout)
    ]);
  } finally {
    controller.abort();
  }
}
function signalName(number) {
  if (number === void 0 || number === 0) return null;
  for (const [name6, value] of Object.entries(constants5.signals)) {
    if (value === number) return name6;
  }
  return null;
}
var LocalTerminalHandle = class {
  /**
   * @param terminal - allocated node-pty process.
   * @param inspector - platform process/session operations.
   * @param graceMs - TERM-to-KILL and exit-wait grace.
   * @param platform - host platform; defaults to the running platform, injectable for deterministic tests.
   */
  constructor(terminal, inspector, graceMs, platform = process.platform, managedOwner, resolveManagedOutcome, shellActivity, onQuiescence, observeShellExit = false) {
    this.terminal = terminal;
    this.inspector = inspector;
    this.graceMs = graceMs;
    this.platform = platform;
    this.managedOwner = managedOwner;
    this.resolveManagedOutcome = resolveManagedOutcome;
    this.shellActivity = shellActivity;
    this.onQuiescence = onQuiescence;
    this.observeShellExit = observeShellExit;
    this.pid = terminal.pid;
    try {
      this.rootIdentity = inspector.snapshot().tree(this.pid).find((member) => member.pid === this.pid);
    } catch (_rootIdentityUnavailable) {
      this.rootIdentity = void 0;
    }
    this.done = this.outcome.promise;
    const resume = () => {
      if (!this.outputPaused) return;
      this.outputPaused = false;
      if (!this.exited) terminal.resume();
    };
    this.output.on("drain", resume);
    this.output.once("close", () => {
      this.output.off("drain", resume);
    });
    this.dataDisposable = terminal.onData((data) => {
      if (!this.output.write(Buffer7.from(data, "utf8")) && this.cleanup === void 0 && !this.outputPaused) {
        this.outputPaused = true;
        terminal.pause();
      }
    });
    this.exitDisposable = terminal.onExit(({ exitCode, signal: exitSignal }) => {
      if (this.exited) return;
      this.exited = true;
      if (this.managedOwner !== void 0 && this.observeShellExit) {
        void this.managedOwner.waitForExit().then(() => {
          this.managedRangeEmpty = true;
        }).catch(() => {
        });
      }
      this.output.end();
      const outcome = {
        exitCode: exitSignal === void 0 || exitSignal === 0 ? exitCode : null,
        signal: signalName(exitSignal)
      };
      try {
        this.outcome.resolve(this.resolveManagedOutcome?.(outcome) ?? outcome);
      } catch (error) {
        this.outcome.reject(error);
      }
    });
  }
  terminal;
  inspector;
  graceMs;
  platform;
  managedOwner;
  resolveManagedOutcome;
  shellActivity;
  onQuiescence;
  observeShellExit;
  pid;
  output = new PassThrough3();
  done;
  outcome = Promise.withResolvers();
  dataDisposable;
  exitDisposable;
  cleanup;
  managedOwnerCleaned = false;
  exited = false;
  outputPaused = false;
  trackedDescendants = [];
  activityRevision = 0;
  activityKey = "";
  quiescent = false;
  managedRangeEmpty = false;
  /** The spawned shell's start identity; scans stop adopting members once the root pid no longer carries it. */
  rootIdentity;
  /** Whether node-pty has not yet published the top-level exit event. */
  get running() {
    return !this.exited;
  }
  // node-pty writes synchronously; the seam returns a promise for remote transports.
  // oxlint-disable-next-line typescript/require-await -- Preserve promise rejection semantics at the async provider contract.
  async write(data) {
    if (this.exited) throw new Error("terminal process has exited");
    this.shellActivity?.invalidate();
    this.terminal.write(data);
  }
  // oxlint-disable-next-line typescript/require-await -- Provider operations share promise rejection semantics.
  async resize(cols, rows) {
    if (this.exited) throw new Error("terminal process has exited");
    this.terminal.resize(cols, rows);
  }
  // Local inspection is synchronous; the seam returns a promise for remote transports.
  // oxlint-disable-next-line typescript/require-await -- Preserve promise rejection semantics at the async provider contract.
  async inspectForeground() {
    this.descendants(this.inspector.snapshot());
    const processGroupId = this.inspector.foregroundPgid(this.pid);
    if (processGroupId === void 0) return void 0;
    return {
      processGroupId,
      inputWaiting: this.inspector.isStdinWaiting(processGroupId, this.pid)
    };
  }
  // oxlint-disable-next-line typescript/require-await -- Local inspection is synchronous; SSH shares this promise interface.
  async inspectActivity() {
    let state2 = this.quiescent ? "idle" : "unknown";
    let revision = 0;
    if (!this.quiescent) {
      try {
        const shell = this.shellActivity?.inspect(this.pid) ?? { state: "unknown", revision: 0 };
        revision = shell.revision;
        const observed = this.inspector.snapshot();
        const descendants = this.descendants(observed);
        const root = observed.tree(this.pid).find((member) => member.pid === this.pid);
        if (this.exited && this.managedRangeEmpty) state2 = "idle";
        else if (descendants.length > 0) state2 = "busy";
        else if (this.exited && this.managedOwner === void 0 && this.platform === "linux" && observed.complete === true && root === void 0) {
          state2 = observed.session(this.pid).some((member) => observed.alive(member)) ? "busy" : "idle";
        } else if (observed.complete === true && root?.started === this.rootIdentity?.started && root !== void 0) {
          const foreground = this.inspector.foregroundPgid(this.pid);
          state2 = foreground === void 0 ? "unknown" : foreground === this.pid ? shell.state : "busy";
          if (state2 === "idle" && this.managedOwner !== void 0) {
            const tasks = this.managedOwner.inspectTaskCount?.();
            state2 = tasks === void 0 || tasks < 1 ? "unknown" : tasks === 1 ? "idle" : "busy";
          }
        }
      } catch (_incompleteActivityObservation) {
        state2 = "unknown";
      }
    }
    const key = `${revision}:${state2}`;
    if (key !== this.activityKey) {
      this.activityKey = key;
      this.activityRevision++;
    }
    return { state: state2, revision: this.activityRevision };
  }
  async signalForeground(signal) {
    this.shellActivity?.invalidate();
    const foreground = await this.inspectForeground();
    if (foreground === void 0) {
      throw new Error(`cannot resolve foreground process group for terminal ${this.pid}`);
    }
    if (signal === "SIGKILL" && foreground.processGroupId === this.pid) {
      throw new Error("refusing to SIGKILL the terminal shell; terminate the terminal session instead");
    }
    if (this.platform === "win32") {
      if (signal === "SIGINT") {
        this.terminal.write("");
        return foreground.processGroupId;
      }
      if (signal === "SIGTSTP" || signal === "SIGHUP") {
        throw new Error(`signal ${signal} is unsupported on Windows; only SIGINT, SIGTERM, and SIGKILL are available`);
      }
    }
    this.inspector.signalGroup(foreground.processGroupId, signal);
    return foreground.processGroupId;
  }
  terminate() {
    if (this.cleanup !== void 0) return this.cleanup;
    if (this.outputPaused) {
      this.outputPaused = false;
      this.terminal.resume();
    }
    const cleanup = this.closeOnce().then(() => {
      this.quiescent = true;
      this.shellActivity?.dispose();
      this.onQuiescence?.();
    });
    this.cleanup = cleanup;
    void cleanup.catch(() => {
      this.cleanup = void 0;
    });
    return cleanup;
  }
  /**
   * Force-terminate the observable session synchronously during Node's exit
   * event. This does not claim quiescence and does not replace terminate().
   */
  terminateForHostExit() {
    this.forceStopDescendants();
    this.forceStopShell();
    this.forceStopDescendants();
    this.managedOwner?.terminateForHostExit();
  }
  forceStopShell() {
    if (this.exited) return;
    if (this.rootIdentity !== void 0) {
      try {
        this.inspector.signalProcess(this.rootIdentity, "SIGKILL");
      } catch (_rootExitedDuringHostExit) {
      }
      return;
    }
    try {
      this.terminal.kill("SIGKILL");
    } catch (_unidentifiedShellExitedDuringHostExit) {
    }
  }
  survivors(members, observed) {
    return members.filter((member) => observed.alive(member));
  }
  descendants(observed) {
    const tree = observed.tree(this.pid);
    const root = tree.find((member) => member.pid === this.pid);
    const rootVerified = this.rootIdentity !== void 0 && root !== void 0 && root.started === this.rootIdentity.started;
    this.trackedDescendants = this.survivors(this.unionMembers(
      this.trackedDescendants,
      ...rootVerified ? [tree, observed.session(this.pid)] : []
    ).filter((member) => member.pid !== this.pid), observed);
    return this.trackedDescendants;
  }
  async waitForMembers(members) {
    if (members.length === 0) return [];
    const until = Date.now() + this.graceMs;
    let survivors = this.survivors(members, this.inspector.snapshot());
    while (survivors.length > 0 && Date.now() < until) {
      await delay2(Math.min(25, Math.max(1, until - Date.now())));
      survivors = this.survivors(members, this.inspector.snapshot());
    }
    return survivors;
  }
  signalMembers(members, signal) {
    for (const member of members) {
      try {
        this.inspector.signalProcess(member, signal);
      } catch (_alreadyExitedDuringSignal) {
      }
    }
  }
  forceStopDescendants() {
    let members = this.trackedDescendants;
    try {
      members = this.descendants(this.inspector.snapshot());
    } catch (_processTableUnavailableDuringHostExit) {
    }
    this.signalMembers(members, "SIGKILL");
  }
  unionMembers(...groups) {
    const members = [];
    const seen = /* @__PURE__ */ new Set();
    for (const group of groups) {
      for (const member of group) {
        const key = `${member.pid}:${member.started}`;
        if (seen.has(key)) continue;
        seen.add(key);
        members.push(member);
      }
    }
    return members;
  }
  async stopDescendants() {
    const captured = this.descendants(this.inspector.snapshot());
    this.signalMembers(captured, "SIGTERM");
    const capturedSurvivors = await this.waitForMembers(captured);
    const members = this.unionMembers(capturedSurvivors, this.descendants(this.inspector.snapshot()));
    this.signalMembers(members, "SIGKILL");
    const survivors = await this.waitForMembers(members);
    const observed = this.inspector.snapshot();
    return this.survivors(this.unionMembers(survivors, this.descendants(observed)), observed);
  }
  async stopShell() {
    if (this.platform === "win32") {
      await this.stopShellWindows();
      return;
    }
    if (!this.exited) {
      try {
        this.terminal.kill("SIGTERM");
      } catch (_topLevelAlreadyExitedDuringTerm) {
      }
      await Promise.race([this.done.then(() => void 0), delay2(this.graceMs)]);
    }
    if (!this.exited) {
      try {
        this.terminal.kill("SIGKILL");
      } catch (_topLevelAlreadyExitedDuringKill) {
      }
      await Promise.race([this.done.then(() => void 0), delay2(this.graceMs)]);
    }
    if (!this.exited) throw new Error(`terminal cleanup failed; surviving pid: ${this.pid}`);
  }
  async stopShellWindows() {
    const shellGone = () => this.exited || this.rootIdentity !== void 0 && !this.inspector.isAlive(this.rootIdentity);
    if (!shellGone() && this.rootIdentity !== void 0) {
      this.inspector.signalProcess(this.rootIdentity, "SIGTERM");
      await this.waitForWindowsShellExit();
    }
    if (!shellGone() && this.rootIdentity === void 0) {
      try {
        this.terminal.kill();
      } catch (_topLevelAlreadyExitedDuringKill) {
      }
      await Promise.race([this.done.then(() => void 0), delay2(this.graceMs)]);
    }
    if (!shellGone() && this.rootIdentity !== void 0) {
      this.inspector.signalProcess(this.rootIdentity, "SIGKILL");
      await this.waitForWindowsShellExit();
    }
    if (!shellGone()) throw new Error(`terminal cleanup failed; surviving pid: ${this.pid}`);
  }
  async waitForWindowsShellExit() {
    const until = Date.now() + this.graceMs;
    while (!this.exited && Date.now() < until) {
      if (this.rootIdentity !== void 0 && !this.inspector.isAlive(this.rootIdentity)) return;
      await delay2(Math.min(25, Math.max(1, until - Date.now())));
    }
  }
  async closeOnce() {
    if (this.managedOwner !== void 0) {
      try {
        await this.closeManagedRange(this.managedOwner);
        this.dataDisposable.dispose();
        this.exitDisposable.dispose();
      } finally {
        void this.done.finally(() => {
          this.cleanupManagedOwner(this.managedOwner);
        }).catch(() => {
        });
      }
      return;
    }
    let survivors = await this.stopDescendants();
    if (survivors.length > 0) {
      throw new Error(`terminal cleanup failed; surviving pids: ${survivors.map((member) => member.pid).join(", ")}`);
    }
    await this.stopShell();
    survivors = await this.stopDescendants();
    if (survivors.length > 0) {
      throw new Error(`terminal cleanup failed; surviving pids: ${survivors.map((member) => member.pid).join(", ")}`);
    }
    this.settleExitIfGone();
    this.dataDisposable.dispose();
    this.exitDisposable.dispose();
  }
  cleanupManagedOwner(owner) {
    if (this.managedOwnerCleaned) return;
    this.managedOwnerCleaned = true;
    owner.cleanup?.();
  }
  async closeManagedRange(owner) {
    owner.signal("SIGTERM");
    const observation = owner.waitForExit();
    const first = await raceWithDelay(observation.then(
      () => ({ kind: "stopped" }),
      (error) => ({ kind: "failed", error })
    ), this.graceMs, { kind: "timeout" });
    if (first.kind !== "stopped") {
      owner.signal("SIGKILL");
      if (first.kind === "failed") {
        try {
          await owner.waitForExit();
        } catch (finalError) {
          throw new AggregateError([first.error, finalError], "terminal managed-range cleanup failed");
        }
        throw first.error;
      }
      await observation;
    }
    if (!this.exited) {
      await raceWithDelay(this.done.then(() => void 0), this.graceMs, void 0);
    }
    if (!this.exited) throw new Error(`terminal cleanup failed; surviving pid: ${this.pid}`);
  }
  settleExitIfGone() {
    if (this.platform !== "win32") return;
    if (this.exited) return;
    if (this.rootIdentity !== void 0 && this.inspector.isAlive(this.rootIdentity)) return;
    this.exited = true;
    this.output.end();
    this.outcome.resolve({ exitCode: null, signal: null });
  }
};

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/shell-activity.ts
import { mkdtempSync as mkdtempSync3, readFileSync as readFileSync5, rmSync, writeFileSync as writeFileSync2 } from "node:fs";
import { tmpdir as tmpdir5 } from "node:os";
import { basename as basename3, join as join20 } from "node:path";
function quote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}
var ShellActivity = class {
  /**
   * @param directory - private startup and status file directory.
   * @param argv - shell launch preserving supported user startup files.
   * @param env - environment with any temporary startup redirect.
   */
  constructor(directory, argv, env) {
    this.directory = directory;
    this.argv = argv;
    this.env = env;
  }
  directory;
  argv;
  env;
  revision = 0;
  observed = "";
  invalidated;
  state = "unknown";
  /** Invalidate prompt evidence before delivering input or a foreground signal. */
  invalidate() {
    this.invalidated = this.read();
    this.revision++;
    this.state = "unknown";
  }
  /**
   * Read the latest top-level shell transition, fenced against input since that transition.
   * @param pid - original shell process id.
   * @returns lifecycle evidence; process ownership must be checked separately.
   */
  inspect(pid) {
    const record2 = this.read();
    if (record2 !== this.observed) {
      this.observed = record2;
      this.revision++;
    }
    const match = /^(\d+):(\d+):(idle|busy)\n?$/u.exec(record2);
    this.state = record2 === this.invalidated || match?.[1] !== String(pid) ? "unknown" : match[3];
    return { state: this.state, revision: this.revision };
  }
  /** Remove private startup and status files after process quiescence. */
  dispose() {
    rmSync(this.directory, { recursive: true, force: true });
  }
  read() {
    try {
      return readFileSync5(join20(this.directory, "state"), "utf8");
    } catch (_unavailableShellObservation) {
      return "";
    }
  }
};
function prepareShellActivity(spec, env, platform) {
  if (spec.shellActivity !== true || platform === "win32" || spec.argv.length !== 2 || spec.argv[1] !== "-i") return void 0;
  const shell = basename3(spec.argv[0]);
  if (shell !== "bash" && shell !== "zsh") return void 0;
  const directory = mkdtempSync3(join20(tmpdir5(), "dsh-shell-"));
  const state2 = quote(join20(directory, "state"));
  const guards = quote(join20(directory, "guards"));
  try {
    if (shell === "bash") {
      const rc = join20(directory, "bashrc");
      writeFileSync2(rc, [
        "[[ ! -r ~/.bashrc ]] || builtin source ~/.bashrc",
        "if (( BASH_VERSINFO[0] > 4 || (BASH_VERSINFO[0] == 4 && BASH_VERSINFO[1] >= 4) )) && [[ ! $(declare -p PROMPT_COMMAND PS0 2>/dev/null) =~ declare\\ -[^[:space:]]*r ]]; then",
        "  __dsh_shell_pid=$BASHPID; __dsh_shell_sequence=0",
        "  __dsh_shell_idle() {",
        "    local result=$?",
        '    if [[ $BASHPID == "$__dsh_shell_pid" ]]; then',
        "      (( ++__dsh_shell_sequence ))",
        "      local activity=idle",
        `      builtin trap -p >| ${guards}`,
        `      [[ ! -s ${guards} ]] || activity=unknown`,
        `      builtin printf '%s:%s:%s\\n' "$BASHPID" "$__dsh_shell_sequence" "$activity" >| ${state2}`,
        "    fi",
        '    return "$result"',
        "  }",
        '  if [[ $(declare -p PROMPT_COMMAND 2>/dev/null) == "declare -a "* ]]; then',
        "    PROMPT_COMMAND+=(__dsh_shell_idle)",
        "  else",
        `    PROMPT_COMMAND="\${PROMPT_COMMAND}"$'\\n'"__dsh_shell_idle"`,
        "  fi",
        `  PS0+=${quote(`$(builtin printf '%s:%s:busy' "$__dsh_shell_pid" "$__dsh_shell_sequence" >| ${state2})`)}`,
        "fi",
        ""
      ].join("\n"), { mode: 384, flag: "wx" });
      return new ShellActivity(directory, [spec.argv[0], "--rcfile", rc, "-i"], env);
    }
    writeFileSync2(join20(directory, ".zshenv"), [
      env.ZDOTDIR === void 0 ? "unset ZDOTDIR" : `ZDOTDIR=${quote(env.ZDOTDIR)}`,
      '[[ ! -r ${ZDOTDIR:-$HOME}/.zshenv ]] || builtin source "${ZDOTDIR:-$HOME}/.zshenv"',
      "typeset -g __dsh_shell_pid=$$ __dsh_shell_sequence=0",
      "__dsh_shell_activity() {",
      "  (( ZSH_SUBSHELL == 0 && $$ == __dsh_shell_pid )) || return",
      "  (( ++__dsh_shell_sequence ))",
      `  builtin printf '%s:%s:%s\\n' "$$" "$__dsh_shell_sequence" "$1" >| ${state2}`,
      "  return 0",
      "}",
      "__dsh_shell_idle() {",
      `  { builtin trap; zle -F; } >| ${guards}`,
      "  if [[ $CONTEXT != start || -n $BUFFER ]]; then __dsh_shell_activity busy",
      `  elif [[ -s ${guards} || -n \${(k)functions[(I)TRAP*]} ]]; then __dsh_shell_activity unknown`,
      "  else __dsh_shell_activity idle; fi",
      "}",
      "__dsh_shell_busy() { __dsh_shell_activity busy }",
      "__dsh_shell_init() {",
      "  autoload -Uz add-zle-hook-widget add-zsh-hook",
      "  add-zle-hook-widget line-init __dsh_shell_idle",
      "  add-zle-hook-widget line-finish __dsh_shell_busy",
      "  add-zsh-hook preexec __dsh_shell_busy",
      "  precmd_functions=(${precmd_functions:#__dsh_shell_init})",
      "}",
      "typeset -ga precmd_functions",
      "precmd_functions+=(__dsh_shell_init)",
      ""
    ].join("\n"), { mode: 384, flag: "wx" });
    return new ShellActivity(directory, spec.argv, { ...env, ZDOTDIR: directory });
  } catch (error) {
    rmSync(directory, { recursive: true, force: true });
    throw error;
  }
}

// third_party/dsh-tools/packages/subprocess/subprocess-local/src/index.ts
var requireNodePty = createLazyRequire("node-pty", import.meta.url);
function loadNodePty() {
  try {
    return requireNodePty();
  } catch (error) {
    throw new SubprocessError(
      `subprocess-local: terminals are unavailable because node-pty cannot be loaded: ${String(error)}`,
      "SUBPROCESS_PTY_UNAVAILABLE",
      { cause: error }
    );
  }
}
var LocalSubprocessRuntime = class extends SubprocessRuntime {
  /** Live handles retained for normal disposal and synchronous host-exit finalization. */
  live = /* @__PURE__ */ new Set();
  /** Live terminals retained through normal quiescence or host-exit finalization. */
  terminals = /* @__PURE__ */ new Set();
  /** Caller endpoints retained until close, independently of managed process lifetime. */
  controlChannels = /* @__PURE__ */ new Set();
  /** Test hook: process, spill, and platform operations forwarded to spawnSubprocess. */
  internals = {};
  /** Provider-lifetime latch suppressing repeated weaker-containment warnings. */
  fallbackWarningIssued = false;
  /**
   * Linux native containment decisions. Each probe is a spawnSync that blocks the event loop and forks the
   * host, so the selector reruns it only after an event invalidates the previous verdict.
   */
  linuxScope = new LinuxScopeSelector({
    probe: () => probeLinuxNative(),
    managerListener: () => linuxManagerListener(),
    confirmManager: () => confirmLinuxManager(),
    launcherIdentity: () => systemdRunIdentity()
  });
  /** Scope decision of the launch in progress; selectContainmentMode sets it immediately before the launch reads it. */
  linuxScopeDecision;
  /** Test hook for platform process inspection; production resolves lazily on terminal spawn. */
  terminalInspector;
  constructor(ctx2) {
    super(ctx2);
    ctx2.effect(() => {
      const onHostExit = () => {
        this.terminateForHostExit();
      };
      process.prependListener("exit", onHostExit);
      return async () => {
        await this.disposeManagedProcesses();
        process.off("exit", onHostExit);
      };
    }, "local subprocess teardown");
  }
  /** Spill failures reach the plugin logger; the log line is the only trace of why a result has no spill path. */
  reportSpillFailure = logSpillFailure(this.ctx.logger, "subprocess-local");
  terminateForHostExit() {
    for (const handle of this.live) {
      try {
        handle.terminateForHostExit();
      } catch (_ordinaryRangeTerminationFailed) {
      }
    }
    for (const terminal of this.terminals) {
      try {
        terminal.terminateForHostExit();
      } catch (_terminalTerminationFailed) {
      }
    }
  }
  async disposeManagedProcesses() {
    const pending = [];
    for (const handle of this.live) {
      handle.terminate();
      pending.push(Promise.all([
        handle.done.catch(() => {
        }),
        handle.waitForExit()
      ]).then(() => {
        this.live.delete(handle);
      }));
    }
    for (const terminal of this.terminals) {
      pending.push(terminal.terminate().then(() => {
        this.terminals.delete(terminal);
      }));
    }
    const outcomes = await Promise.allSettled(pending);
    await Promise.all([...this.controlChannels].map((control) => new Promise((resolveClose) => {
      control.once("close", () => {
        resolveClose();
      });
      control.destroy();
    })));
    this.controlChannels.clear();
    const failures = [];
    for (const outcome of outcomes) {
      if (outcome.status === "rejected") failures.push(outcome.reason);
    }
    if (failures.length > 0) this.terminateForHostExit();
    if (failures.length === 1) throw failures[0];
    if (failures.length > 1) throw new AggregateError(failures, "local subprocess teardown failed");
  }
  async resolveExecutable(command2, env, signal) {
    if (command2.length === 0) throw new Error("subprocess-local: executable must be non-empty");
    signal?.throwIfAborted();
    const environment = childEnv(env);
    const absolute = isAbsolute7(command2);
    if (!absolute && (command2.includes("/") || process.platform === "win32" && command2.includes("\\"))) {
      throw new Error(
        `subprocess-local: command ${JSON.stringify(command2)} is a relative path; use an absolute path or a bare PATH name`
      );
    }
    const candidates = absolute ? [command2] : this.executableCandidates(command2, environment);
    for (const candidate of candidates) {
      signal?.throwIfAborted();
      let executable = false;
      try {
        executable = await isExecutableFile(candidate);
      } catch (_unusableCandidate) {
      }
      signal?.throwIfAborted();
      if (executable) return candidate;
    }
    signal?.throwIfAborted();
    throw new SubprocessExecutableNotFoundError(absolute ? `subprocess-local: command ${JSON.stringify(command2)} is not an executable file` : `subprocess-local: command ${JSON.stringify(command2)} was not found on PATH`);
  }
  executableCandidates(command2, env) {
    const path2 = environmentValue(env, "PATH") ?? "";
    const extensions = process.platform === "win32" && extname2(command2) === "" ? (environmentValue(env, "PATHEXT") ?? ".COM;.EXE;.BAT;.CMD").split(";") : [""];
    return path2.split(delimiter).flatMap((directory) => extensions.map((extension) => resolve7(process.cwd(), directory, command2 + extension)));
  }
  spawn(spec) {
    validateSubprocessSpec(spec);
    const env = targetEnvironment(spec);
    const containmentMode = this.selectContainmentMode("ordinary");
    let handle;
    const internals = { ...this.internals, onSpillFailure: this.reportSpillFailure };
    if (containmentMode === "fallback") {
      handle = spawnSubprocess(spec, internals);
    } else {
      const binding = prepareManagedProcessBinding(internals);
      const linuxScope = containmentMode === "linux-scope" ? this.linuxScopeDecision : void 0;
      const launch = linuxScope === void 0 ? launchWindowsJob(spec, env) : launchLinuxScope(spec, env, linuxScope.literalArgv);
      handle = bindManagedProcess(spec, launch, binding);
      if (linuxScope !== void 0) this.watchLinuxScopeStart(handle.done, linuxScope.generation);
    }
    this.live.add(handle);
    const control = handle.control;
    if (control !== void 0) {
      this.controlChannels.add(control);
      control.once("close", () => {
        this.controlChannels.delete(control);
      });
    }
    const release2 = () => handle.waitForExit().then(() => {
      this.live.delete(handle);
    });
    void handle.done.then(release2, release2).catch(() => {
    });
    return handle;
  }
  /** Probe again before the next launch when a scope launched under generation never started its target. */
  watchLinuxScopeStart(done, generation) {
    void done.catch((error) => {
      if (error instanceof LinuxScopeNotStartedError) this.linuxScope.scopeNotStarted(generation);
    });
  }
  selectContainmentMode(kind) {
    const platform = this.internals.platform ?? process.platform;
    let fallbackReason;
    if (platform === "linux") {
      const decision = this.linuxScope.select();
      const probe = decision.probe === void 0 ? "" : `, probed after ${decision.probe}`;
      this.ctx.logger.debug(`linux native containment: ${decision.kind} (${decision.reason}${probe})`);
      if (decision.kind === "scope") {
        this.linuxScopeDecision = decision;
        return "linux-scope";
      }
      fallbackReason = "the current user-systemd scope or private bootstrap is unavailable";
    }
    if (kind === "ordinary" && platform === "win32") {
      const available = probeWindowsJob();
      if (available) return "windows-job";
    }
    this.warnFallback(platform, kind, fallbackReason);
    return "fallback";
  }
  warnFallback(platform, kind, selectedReason) {
    if (this.fallbackWarningIssued) return;
    this.fallbackWarningIssued = true;
    const reason = selectedReason ?? (platform === "darwin" ? "macOS has no supported persistent process-range owner" : platform === "win32" ? kind === "terminal" ? "Windows ConPTY remains outside Job containment" : "the Win32 Job runner is unavailable" : `platform ${platform} has no native managed range`);
    this.ctx.logger.warn(
      `subprocess-local is using weaker process-tree containment because ${reason}; descendants that escape the process group or direct-parent tree are not guaranteed to terminate or delay waitForExit()`
    );
  }
  /** @inheritdoc */
  // oxlint-disable-next-line typescript/require-await -- Keep the provider promise rejection semantics for cancelled inspection.
  async terminalEnvironment(signal) {
    signal?.throwIfAborted();
    const platform = process.platform === "win32" ? "windows" : "posix";
    const defaultShell = platform === "windows" ? process.env.ComSpec || void 0 : process.env.SHELL || userInfo2().shell || void 0;
    return { platform, ...defaultShell === void 0 ? {} : { defaultShell } };
  }
  // Local PTY allocation is synchronous, but the provider contract permits remote asynchronous allocation.
  // oxlint-disable-next-line typescript/require-await -- Preserve promise rejection semantics at the async provider contract.
  async spawnTerminal(spec) {
    const file = spec.argv[0];
    if (file === void 0 || file.length === 0) {
      throw new SubprocessError("subprocess-local: terminal argv must contain a program", "SUBPROCESS_INVALID_ARGV");
    }
    spec.signal?.throwIfAborted();
    const inspector = this.terminalInspector ?? createProcessInspector();
    const containmentMode = this.selectContainmentMode("terminal");
    const env = targetEnvironment(spec);
    const platform = this.internals.platform ?? process.platform;
    const activity = prepareShellActivity(spec, env, platform);
    const launch = activity === void 0 ? spec : { ...spec, argv: activity.argv, env: activity.env };
    const options = {
      name: spec.terminalType,
      rows: spec.rows,
      cols: spec.cols,
      cwd: spec.cwd,
      env: { ...activity?.env ?? env, TERM: spec.terminalType },
      // Windows' own console host (the standby pool runs Server 2022 and
      // Windows 10 22H2) renders the persistent-pwsh prompt tail in a form the
      // readiness path cannot match; the console host node-pty ships emits it
      // verbatim, see [archived measurements](../../../../.agents/notes/archived/bug-fix/2026-09-28-pty-bundled-console-host.md).
      ...platform === "win32" ? { useConptyDll: true } : {}
    };
    const linuxScope = containmentMode === "linux-scope" ? this.linuxScopeDecision : void 0;
    let scope2;
    let terminal;
    try {
      scope2 = linuxScope === void 0 ? void 0 : prepareLinuxTerminalScope(launch, { ...activity?.env ?? env, PWD: spec.cwd, TERM: spec.terminalType }, linuxScope.literalArgv);
      if (scope2 !== void 0) {
        options.cwd = scope2.cwd;
        options.env = scope2.env;
      }
      terminal = loadNodePty().spawn(
        scope2?.command ?? file,
        scope2?.args ?? [...launch.argv.slice(1)],
        options
      );
    } catch (error) {
      scope2?.cleanup();
      activity?.dispose();
      throw error;
    }
    let handle;
    const directSettlement = Promise.withResolvers();
    const owner = scope2?.bindOwner({
      running: () => handle?.running ?? true,
      settled: directSettlement.promise,
      // node-pty swallows signal errors; the scope owner requires their delivery result.
      signal: (signal) => signalLinuxDirectProcess(terminal.pid, () => process.kill(terminal.pid, signal))
    });
    handle = new LocalTerminalHandle(
      terminal,
      inspector,
      spec.graceMs,
      platform,
      owner,
      scope2?.resolveOutcome,
      activity,
      () => {
        this.terminals.delete(handle);
      },
      spec.shellActivity === true
    );
    this.terminals.add(handle);
    if (linuxScope !== void 0) this.watchLinuxScopeStart(handle.done, linuxScope.generation);
    const release2 = async () => {
      directSettlement.resolve();
      if (spec.shellActivity === true) return;
      await handle.terminate();
      this.terminals.delete(handle);
    };
    void handle.done.then(release2, release2).catch(() => {
    });
    return handle;
  }
};
async function isExecutableFile(path2) {
  if (!(await stat(path2)).isFile()) return false;
  await access3(path2, constants6.X_OK);
  return true;
}
function environmentValue(env, name6) {
  const exact = env[name6];
  if (exact !== void 0 || process.platform !== "win32") return exact;
  const normalized = name6.toUpperCase();
  return Object.entries(env).find(([key]) => key.toUpperCase() === normalized)?.[1];
}
var src_default7 = LocalSubprocessRuntime;

// third_party/dsh-tools/packages/fs/fs-local/src/index.ts
import { constants as bufferConstants } from "node:buffer";
import { once } from "node:events";
import { watch } from "chokidar";
import { dirname as dirname11, isAbsolute as isAbsolute8, relative as relative2, resolve as resolve8, sep } from "node:path";
import { pathToFileURL as pathToFileURL2 } from "node:url";
import z27 from "@deepseek-ai/schemastery";

// third_party/dsh-tools/packages/fs/fs/src/types.ts
function FsTargetKey(key) {
  return key;
}
function FsVersion(v) {
  return v;
}
var FS_ERROR_CODES = [
  "FS_NOT_FOUND",
  "FS_NOT_DIRECTORY",
  "FS_NOT_TEXT",
  "FS_NOT_REGULAR_FILE",
  "FS_TOO_LARGE",
  "FS_PERMISSION_DENIED",
  "FS_SANDBOX_DENIED",
  "FS_IO_ERROR",
  "FS_STALE_VERSION",
  "FS_NOT_OBSERVED",
  "FS_AMBIGUOUS_EDIT",
  "FS_EDIT_NOT_FOUND",
  "FS_ABORTED",
  "FS_PATCH_MISMATCH",
  "FS_SAME_TARGET",
  "FS_ALREADY_EXISTS"
];
var FsError = class extends HarnessError {
  code;
  constructor(message, code, options) {
    super(message, code, options);
    this.name = "FsError";
    this.code = code;
  }
};

// third_party/dsh-tools/packages/fs/fs/src/errno.ts
function fsErrorFromErrno(operation2, displayPath, error) {
  if (error instanceof FsError || !(error instanceof Error) || !("code" in error) || typeof error.code !== "string") return error;
  const failure3 = `cannot ${operation2} "${displayPath}"`;
  switch (error.code) {
    case "ENOENT":
    case "ENOTDIR":
      return new FsError(`${failure3}: not found`, "FS_NOT_FOUND", { cause: error });
    case "EACCES":
    case "EPERM":
      return new FsError(`${failure3}: permission denied`, "FS_PERMISSION_DENIED", { cause: error });
    case "EISDIR":
      return new FsError(`${failure3}: not a regular file`, "FS_NOT_REGULAR_FILE", { cause: error });
    default:
      return new FsError(`${failure3}: ${error.message}`, "FS_IO_ERROR", { cause: error });
  }
}

// third_party/dsh-tools/packages/fs/fs/src/index.ts
var FileSystem = class extends cordis_exports.Service {
  constructor(ctx2) {
    super(ctx2, "fs");
  }
  /**
   * Observe one file or a directory's direct entries in this provider's execution world.
   * @param target - resolved file or directory, including an absent path to observe for creation.
   * @param changed - invalidation callback; errors can be reported during or after initialization.
   * @param signal - cancels watcher initialization; the caller closes an initialized watcher.
   * @returns a promise resolving once observation is active, with an asynchronous close function.
   * @throws when the provider does not support watching or cannot initialize the watcher.
   */
  watch(target2, changed, signal) {
    void target2;
    void changed;
    signal.throwIfAborted();
    return Promise.reject(new FsError("Filesystem watching is not supported by this provider.", "FS_IO_ERROR"));
  }
  /**
   * The sandbox mode this backend enforces on mutations BY DEFAULT, or
   * `undefined` when it does not confine at all — the capability fact the tool
   * layer reads to advertise the escalation fields honestly (mirrors
   * `ShellExecutor.sandboxMode`). The base class and the bare local backend
   * report `undefined`; a sandboxing backend (`@deepseek-ai/dsh-fs-sandbox`)
   * overrides it with the deployment default. A session override may make the
   * effective mode narrower or wider, so strict escalation widening is checked
   * per call rather than encoded in this default-relative fact.
   * @returns the configured default mode of a sandboxing backend; `undefined`
   *   for a backend that never confines.
   */
  get sandboxMode() {
    return void 0;
  }
  /**
   * Map an absolute path from the harness host into this filesystem's
   * execution world when both paths identify the same file. The base provider
   * exposes no mapping; host-backed or explicitly shared backends override it.
   * @param hostPath - absolute path in the harness host filesystem.
   * @returns the process path for the same file, or undefined when this
   *   execution world cannot read that host file.
   */
  processPathFromHostPath(hostPath) {
    void hostPath;
    return void 0;
  }
  /**
   * Atomically create or replace one file from exact bytes: no decoding, no
   * newline normalization, no diff basis. The bytes are stored as given, which
   * is how a consumer materializes content it already holds — a downloaded
   * attachment, a rendered document — inside this execution world. Backends
   * that cannot store arbitrary bytes keep this default rejection.
   * @param target - the resolved target to write.
   * @param data - the exact bytes to store.
   * @param expected - the write intent guarding the write; omit for unconditional.
   * @param signal - aborts before atomic publication takes effect.
   * @param sandboxPolicy - the per-call mode and workspace root this write
   *   runs under; a sandboxing backend fences the write by it, the bare backend
   *   ignores it. Omit to leave the backend its own default.
   * @returns the outcome, including the version the write produced.
   */
  writeBytes(target2, data, expected, signal, sandboxPolicy) {
    void target2;
    void data;
    void expected;
    void signal;
    void sandboxPolicy;
    return Promise.reject(new FsError("This filesystem provider cannot write bytes.", "FS_IO_ERROR"));
  }
};

// third_party/dsh-tools/packages/fs/fs-local/src/fsio.ts
import { randomUUID as randomUUID11 } from "node:crypto";
import { createReadStream as createReadStream4 } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { basename as basename4 } from "node:path";
import { homedir as homedir2 } from "node:os";

// third_party/dsh-tools/packages/fs/fs-patch/src/parse.ts
var WHITE_SPACE = new RegExp("\\p{White_Space}", "u");

// third_party/dsh-tools/packages/fs/fs-patch/src/apply.ts
var WHITE_SPACE2 = new RegExp("\\p{White_Space}", "u");
function trimWhitespace(value, leading) {
  let start2 = 0;
  let end = value.length;
  if (leading) {
    while (start2 < end && WHITE_SPACE2.test(value.charAt(start2))) start2++;
  }
  while (end > start2 && WHITE_SPACE2.test(value.charAt(end - 1))) end--;
  return value.slice(start2, end);
}
function normalizePunctuation(value) {
  return trimWhitespace(value, true).replace(/[\u2010-\u2015\u2212]/gu, "-").replace(/[\u2018-\u201B]/gu, "'").replace(/[\u201C-\u201F]/gu, '"').replace(/[\u00A0\u2002-\u200A\u202F\u205F\u3000]/gu, " ");
}
var MATCH_PASSES = [
  (value) => value,
  (value) => trimWhitespace(value, false),
  (value) => trimWhitespace(value, true),
  normalizePunctuation
];
function seekSequence(lines, pattern, start2, eof) {
  if (pattern.length === 0) return start2;
  if (pattern.length > lines.length) return void 0;
  const last = lines.length - pattern.length;
  const first = eof ? last : start2;
  for (const normalize of MATCH_PASSES) {
    const expected = pattern.map(normalize);
    for (let index = first; index <= last; index++) {
      if (expected.every((line, offset) => normalize(lines[index + offset]) === line)) return index;
    }
  }
  return void 0;
}
function applyHunks(before, hunks) {
  const original = before.split("\n");
  if (original.at(-1) === "") original.pop();
  const replacements = [];
  let lineIndex = 0;
  for (const hunk of hunks) {
    if (hunk.context !== void 0) {
      const pattern2 = [hunk.context];
      const found2 = seekSequence(original, pattern2, lineIndex, false);
      if (found2 === void 0) {
        return { ok: false, failure: { hunkLineNumber: hunk.lineNumber, stage: "context", searchStart: lineIndex, pattern: pattern2 } };
      }
      lineIndex = found2 + 1;
    }
    if (hunk.oldLines.length === 0) {
      const start2 = original.at(-1) === "" ? original.length - 1 : original.length;
      replacements.push({ start: start2, oldLength: 0, newLines: hunk.newLines });
      continue;
    }
    let pattern = hunk.oldLines;
    let newLines = hunk.newLines;
    let found = seekSequence(original, pattern, lineIndex, hunk.isEndOfFile);
    if (found === void 0 && pattern.at(-1) === "") {
      pattern = pattern.slice(0, -1);
      if (newLines.at(-1) === "") newLines = newLines.slice(0, -1);
      found = seekSequence(original, pattern, lineIndex, hunk.isEndOfFile);
    }
    if (found === void 0) {
      return {
        ok: false,
        failure: { hunkLineNumber: hunk.lineNumber, stage: "oldLines", searchStart: lineIndex, pattern: [...hunk.oldLines] }
      };
    }
    replacements.push({ start: found, oldLength: pattern.length, newLines });
    lineIndex = found + pattern.length;
  }
  replacements.sort((left, right) => left.start - right.start);
  let lines = original;
  for (const replacement of replacements.reverse()) {
    lines = [
      ...lines.slice(0, replacement.start),
      ...replacement.newLines,
      ...lines.slice(replacement.start + replacement.oldLength)
    ];
  }
  if (lines.at(-1) !== "") lines.push("");
  return { ok: true, after: lines.join("\n") };
}

// third_party/dsh-tools/packages/util/file-operations/src/index.ts
async function fileOperation(request, env) {
  const { fs: fs2, path: P } = env;
  const hooks = env.hooks ?? {};
  const result = (_op, value) => value;
  const fail = (code, message, cause) => Object.assign(new Error(message), cause === void 0 ? { code } : { code, cause });
  const codeOf = (error) => error?.code;
  const messageOf3 = (error) => {
    const message = error?.message;
    return typeof message === "string" ? message : String(error);
  };
  const coded = (error) => typeof codeOf(error) === "string" && String(codeOf(error)).startsWith("FS_");
  const absent = (error) => codeOf(error) === "ENOENT" || codeOf(error) === "ENOTDIR";
  const permission = (error) => codeOf(error) === "EACCES" || codeOf(error) === "EPERM";
  const abortError = (error) => error?.name === "AbortError";
  const sandboxDenied = (error) => codeOf(error) === "SANDBOX_DENIED" ? fail("FS_SANDBOX_DENIED", messageOf3(error), error) : void 0;
  const classify = (verb, display, error) => {
    if (coded(error) || typeof codeOf(error) !== "string") return error;
    const failure3 = `cannot ${verb} "${display}"`;
    if (absent(error)) return fail("FS_NOT_FOUND", `${failure3}: not found`, error);
    if (permission(error)) return fail("FS_PERMISSION_DENIED", `${failure3}: permission denied`, error);
    if (codeOf(error) === "EISDIR") return fail("FS_NOT_REGULAR_FILE", `${failure3}: not a regular file`, error);
    return fail("FS_IO_ERROR", `${failure3}: ${messageOf3(error)}`, error);
  };
  const checkAborted = (verb) => {
    if (env.signal?.aborted === true) throw fail("FS_ABORTED", `${verb} aborted`);
  };
  const fits = (units) => env.limits === void 0 || units * 2 + 4096 <= env.limits.maxMessageBytes;
  const tooLarge = (verb, display) => fail("FS_TOO_LARGE", `cannot ${verb} "${display}": larger than the execution host connection carries`);
  const changed = (verb, display) => fail("FS_STALE_VERSION", `cannot ${verb} "${display}": file changed since it was read`);
  const versionOf = (info) => `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}:${info.ctimeNs}`;
  const typeOfEntry = (info) => {
    if (info.isSymbolicLink()) return "symlink";
    if (info.isFile()) return "file";
    if (info.isDirectory()) return "directory";
    return "other";
  };
  const describe = (info) => ({
    version: versionOf(info),
    type: typeOfEntry(info),
    size: Number(info.size),
    mode: Number(info.mode & 0o777n)
  });
  const probe = async (path2, follow = true) => {
    try {
      return await (follow ? fs2.stat(path2, { bigint: true }) : fs2.lstat(path2, { bigint: true }));
    } catch (error) {
      if (absent(error)) return null;
      throw classify("stat", path2, error);
    }
  };
  const requireFile = async (path2, display, verb, expected) => {
    const existing = await probe(path2);
    if (existing === null) throw changed(verb, display);
    if (!existing.isFile()) throw fail("FS_NOT_REGULAR_FILE", `cannot ${verb} "${display}": not a regular file`);
    if (expected !== void 0 && versionOf(existing) !== expected) throw changed(verb, display);
    return existing;
  };
  const writeTarget = async (path2, display, expected) => {
    const existing = await probe(path2);
    if (existing !== null && !existing.isFile()) throw fail("FS_NOT_REGULAR_FILE", `cannot write "${display}": not a regular file`);
    if (expected?.kind === "replaceIfVersion") {
      if (existing === null) throw fail("FS_STALE_VERSION", `cannot write "${display}": file no longer exists`);
      if (versionOf(existing) !== expected.version) throw changed("write", display);
    } else if (expected?.kind === "createIfAbsent" && existing !== null) {
      throw fail("FS_NOT_OBSERVED", `cannot overwrite existing "${display}" without reading it first`);
    }
    return existing;
  };
  const versionAfter = async (path2) => {
    const after = await probe(path2);
    return after === null ? `missing:${path2}` : versionOf(after);
  };
  const normalize = (text3) => text3.replaceAll("\r\n", "\n");
  const crlfOf = (raw) => {
    const sample = raw.slice(0, 4096);
    const crlf = sample.split("\r\n").length - 1;
    return crlf > sample.split("\n").length - 1 - crlf;
  };
  const restore = (content, crlf) => crlf ? normalize(content).split("\n").join("\r\n") : content;
  const assertBytes = (bytes, verb, display) => {
    if (bytes.includes(0)) throw fail("FS_NOT_TEXT", `cannot ${verb} "${display}": binary file`);
  };
  const decodeUtf8 = (bytes, verb, display) => {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (invalid) {
      throw fail("FS_NOT_TEXT", `cannot ${verb} "${display}": invalid UTF-8 text`, invalid);
    }
  };
  const SAMPLE_BYTES = 8192;
  const sequenceLength = (lead) => {
    if (lead >= 194 && lead <= 223) return 2;
    if (lead >= 224 && lead <= 239) return 3;
    if (lead >= 240 && lead <= 244) return 4;
    return 0;
  };
  const unfinishedSequence = (bytes) => {
    const lead = bytes[0];
    const expected = sequenceLength(lead);
    if (expected === 0 || bytes.length >= expected) return false;
    for (let index = 1; index < bytes.length; index += 1) if ((bytes[index] & 192) !== 128) return false;
    return true;
  };
  const decode = (bytes, verb, display) => {
    assertBytes(verb === "read" ? bytes.subarray(0, SAMPLE_BYTES) : bytes, verb, display);
    return decodeUtf8(bytes, verb, display);
  };
  const readFile10 = async (path2, display, verb) => {
    checkAborted(verb);
    try {
      return await fs2.readFile(path2, env.signal === void 0 ? {} : { signal: env.signal });
    } catch (error) {
      if (abortError(error)) throw fail("FS_ABORTED", `${verb} aborted`);
      throw classify(verb, display, error);
    } finally {
      checkAborted(verb);
    }
  };
  const readTextChecked = async (path2, display, size) => {
    if (!fits(size)) throw tooLarge("read", display);
    return decode(await readFile10(path2, display, "read"), "read", display);
  };
  const readForEdit = async (path2, display) => {
    const raw = decode(await readFile10(path2, display, "edit"), "edit", display);
    return { content: normalize(raw), crlf: crlfOf(raw) };
  };
  const statRegular = async (path2, display) => {
    checkAborted("read");
    let info;
    try {
      info = await fs2.stat(path2, { bigint: true });
    } catch (error) {
      throw classify("read", display, error);
    }
    if (!info.isFile()) throw fail("FS_NOT_REGULAR_FILE", `cannot read "${display}": not a regular file`);
    return info;
  };
  const basis = async (path2, maxBytes) => {
    checkAborted("read");
    try {
      const handle = await fs2.open(path2, "r");
      let buffer;
      let total = 0;
      let openedSize = 0;
      try {
        checkAborted("read");
        const info = await handle.stat();
        checkAborted("read");
        if (!info.isFile() || info.size >= maxBytes) return null;
        openedSize = info.size;
        buffer = Buffer.allocUnsafe(openedSize + 1);
        while (total < buffer.length) {
          checkAborted("read");
          const { bytesRead } = await handle.read(buffer, total, Math.min(buffer.length - total, 64 * 1024), null);
          if (bytesRead === 0) break;
          total += bytesRead;
        }
      } finally {
        await handle.close();
      }
      checkAborted("read");
      if (total !== openedSize) return null;
      try {
        return normalize(decode(buffer.subarray(0, total), "edit", path2));
      } catch (_notText) {
        return null;
      }
    } catch (error) {
      if (coded(error)) throw error;
      if (typeof codeOf(error) === "string") return null;
      throw error;
    }
  };
  const literalEdit = (content, edit, display) => {
    const oldString = normalize(edit.oldString);
    if (oldString.length === 0) throw fail("FS_EDIT_NOT_FOUND", "old_string must be a non-empty string");
    let matches = 0;
    for (let index = content.indexOf(oldString); index !== -1; index = content.indexOf(oldString, index + oldString.length)) matches++;
    if (matches === 0) throw fail("FS_EDIT_NOT_FOUND", `old_string was not found in "${display}"`);
    if (!edit.replaceAll && matches > 1) {
      throw fail("FS_AMBIGUOUS_EDIT", `old_string matched ${matches} times in "${display}"; provide a more specific old_string or set replace_all to true`);
    }
    return content.split(oldString).join(normalize(edit.newString));
  };
  const writeFailure = (display, error) => {
    if (coded(error)) return error;
    const denied = sandboxDenied(error);
    if (denied !== void 0) return denied;
    if (abortError(error)) return fail("FS_ABORTED", "write aborted");
    if (permission(error)) return fail("FS_PERMISSION_DENIED", `cannot write "${display}": permission denied`, error);
    if (typeof codeOf(error) === "string") return fail("FS_IO_ERROR", `cannot write "${display}": ${messageOf3(error)}`, error);
    return error;
  };
  const guardedCreateFailure = async (error, path2, display) => {
    let existing;
    try {
      existing = await (hooks.inspectPublicationTarget ?? ((target2) => fs2.lstat(target2, { bigint: true })))(path2);
    } catch (metadataError) {
      if (!absent(metadataError)) throw fail("FS_IO_ERROR", `cannot write "${display}": ${messageOf3(metadataError)}`, metadataError);
    }
    if (existing !== void 0 && !existing.isFile()) throw fail("FS_NOT_REGULAR_FILE", `cannot write "${display}": not a regular file`, error);
    if (existing !== void 0 || codeOf(error) === "EEXIST") {
      throw fail("FS_NOT_OBSERVED", `cannot overwrite existing "${display}" without reading it first`, error);
    }
    throw fail("FS_IO_ERROR", `cannot write "${display}": ${messageOf3(error)}`, error);
  };
  const publish = async (path2, display, content, mode, options = {}) => {
    const cancellable = options.cancellable ?? true;
    const check = () => {
      if (cancellable) checkAborted("write");
    };
    const existingDestination = options.existingDestination ?? mode !== void 0;
    const platform = hooks.platform ?? env.platform;
    check();
    const directory = P.dirname(path2);
    try {
      await fs2.mkdir(directory, { recursive: true });
    } catch (error) {
      throw writeFailure(display, error);
    }
    check();
    const stagingDir = P.join(directory, hooks.tempDirName?.(path2) ?? `.${P.basename(path2)}.${Date.now().toString(36)}${Math.random().toString(36).slice(2)}.tmpdir`);
    const tempPath = P.join(stagingDir, hooks.tempName?.(path2) ?? `${P.basename(path2)}.tmp`);
    const removeStagingDir = hooks.removeStagingDir ?? ((dir) => fs2.rm(dir, { recursive: true, force: true }));
    let handle;
    let stagingCreated = false;
    try {
      await fs2.mkdir(stagingDir, { mode: 448 });
      stagingCreated = true;
      await fs2.chmod(stagingDir, 448);
      handle = await fs2.open(tempPath, "wx", 384);
      await handle.chmod(384);
      if (platform === "win32" && existingDestination) await hooks.copyFileDacl?.(path2, tempPath);
      await handle.writeFile(content, {
        ...typeof content === "string" ? { encoding: "utf8" } : {},
        ...cancellable && env.signal !== void 0 ? { signal: env.signal } : {}
      });
      await handle.sync();
      await hooks.inspectTemp?.({ stagingDir, tempPath });
      if (mode !== void 0) await handle.chmod(mode);
      await handle.close();
      handle = void 0;
      check();
      if (options.createIfAbsent === true) {
        try {
          await (hooks.linkFile ?? fs2.link)(tempPath, path2);
        } catch (error) {
          await guardedCreateFailure(error, path2, display);
        }
      } else if (platform === "win32" && existingDestination && hooks.replaceFile !== void 0) {
        try {
          await hooks.replaceFile(path2, tempPath);
        } catch (error) {
          if (codeOf(error) !== "ENOENT") throw error;
          await fs2.rename(tempPath, path2);
        }
      } else {
        await fs2.rename(tempPath, path2);
      }
      try {
        await removeStagingDir(stagingDir);
      } catch (_committedStagingCleanupFailure) {
      }
    } catch (error) {
      let failure3 = writeFailure(display, error);
      if (handle !== void 0) {
        try {
          await handle.close();
        } catch (closeError) {
          failure3 = fail("FS_NOT_FOUND", `write failed (${messageOf3(failure3)}) and temp close failed (${messageOf3(closeError)})`, failure3);
        }
      }
      if (!stagingCreated) throw failure3;
      try {
        await removeStagingDir(stagingDir);
      } catch (cleanupError) {
        throw fail("FS_NOT_FOUND", `write failed (${messageOf3(failure3)}) and temp cleanup failed (${messageOf3(cleanupError)})`, failure3);
      }
      throw failure3;
    }
  };
  const remove = async (path2, display) => {
    try {
      await (hooks.removeFile ?? fs2.rm)(path2);
      return null;
    } catch (error) {
      if (codeOf(error) === "SANDBOX_DENIED") return { code: "FS_SANDBOX_DENIED", message: messageOf3(error), cause: error };
      const code = permission(error) ? "FS_PERMISSION_DENIED" : "FS_IO_ERROR";
      return { code, message: `cannot delete "${display}": ${messageOf3(error)}`, cause: error };
    }
  };
  const displayPath = (cwd, path2) => {
    const driveRelative = env.platform === "win32" && /^[A-Za-z]:(?![\\/])/u.test(cwd);
    const absoluteCwd = P.isAbsolute(cwd) || driveRelative ? cwd : `${env.cwd}${P.sep}${cwd}`;
    const raw = P.isAbsolute(path2) ? path2 : `${absoluteCwd}${P.sep}${path2}`;
    const physical = /(?:^|[\\/])\.\.(?:[\\/]|$)/u.test(raw) ? raw : P.resolve(absoluteCwd, path2);
    return env.platform === "win32" ? P.resolve(absoluteCwd, path2) : physical;
  };
  const resolveTarget = async (cwd, path2) => {
    if (path2.trim().length === 0) throw fail("FS_NOT_FOUND", "file_path must be a non-empty string");
    const display = displayPath(cwd, path2);
    try {
      return { display, real: await fs2.realpath(display) };
    } catch (error) {
      if (codeOf(error) === "ENOTDIR") throw fail("FS_NOT_FOUND", `cannot resolve "${display}": a parent path segment is not a directory`);
      if (codeOf(error) !== "ENOENT") throw classify("resolve", display, error);
    }
    const missing = [P.basename(display)];
    for (let ancestor = P.dirname(display); ; ancestor = P.dirname(ancestor)) {
      try {
        const real = await fs2.realpath(ancestor);
        if (missing.includes("..")) throw fail("FS_NOT_FOUND", `cannot resolve "${display}": parent traversal crosses a missing directory`);
        if (env.platform === "win32" && !(await fs2.stat(real)).isDirectory()) {
          throw fail("FS_NOT_FOUND", `cannot resolve "${display}": a parent path segment is not a directory`);
        }
        return { display, real: P.join(real, ...missing) };
      } catch (error) {
        if (coded(error)) throw error;
        if (codeOf(error) !== "ENOENT") throw classify("resolve", display, error);
        if (P.dirname(ancestor) === ancestor) return { display, real: display };
        missing.unshift(P.basename(ancestor));
      }
    }
  };
  switch (request.op) {
    case "resolve":
      return result("resolve", await resolveTarget(request.cwd ?? env.cwd, request.path));
    case "stat": {
      const info = await probe(request.path);
      return result("stat", info === null ? null : describe(info));
    }
    case "list": {
      const { path: path2, display } = request;
      checkAborted("list");
      let info;
      try {
        info = await fs2.stat(path2, { bigint: true });
      } catch (error) {
        if (!absent(error)) throw classify("list", display, error);
        info = null;
      }
      if (info === null) throw fail("FS_NOT_FOUND", `cannot list "${display}": not found`);
      if (!info.isDirectory()) throw fail("FS_NOT_DIRECTORY", `cannot list "${display}": not a directory`);
      let names;
      try {
        names = await fs2.readdir(path2, { encoding: "utf8" });
      } catch (error) {
        throw classify("list", display, error);
      }
      const entries = [];
      let units = 0;
      for (const name6 of names.sort((left, right) => left.localeCompare(right))) {
        checkAborted("list");
        const { real } = await resolveTarget(path2, name6);
        const child = await probe(real);
        const entry = { name: name6, display: displayPath(display, name6), real, info: child === null ? null : describe(child) };
        units += entry.name.length + entry.display.length + entry.real.length + 96;
        if (!fits(units)) throw tooLarge("list", display);
        entries.push(entry);
      }
      checkAborted("list");
      return result("list", entries);
    }
    case "lstat": {
      if (request.path.trim().length === 0) throw fail("FS_NOT_FOUND", "file_path must be a non-empty string");
      const info = await probe(displayPath(request.cwd ?? env.cwd, request.path), false);
      return result("lstat", info === null ? null : describe(info));
    }
    case "read": {
      const { path: path2, display } = request;
      const info = await statRegular(path2, display);
      return result("read", await readTextChecked(path2, display, Number(info.size)));
    }
    case "readRegular": {
      checkAborted("read");
      const { display, real } = await resolveTarget(request.cwd ?? env.cwd, request.path);
      const stat4 = await probe(real);
      if (stat4 === null) return result("readRegular", { status: "absent", display, real });
      const info = describe(stat4);
      if (info.type !== "file") return result("readRegular", { status: "not-file", display, real, info });
      if (request.streamMinSize !== void 0 && info.size >= request.streamMinSize) {
        return result("readRegular", { status: "stream", display, real, info });
      }
      return result("readRegular", { status: "file", display, real, info, content: await readTextChecked(real, display, info.size) });
    }
    case "text": {
      const { bytes, tail, offset, final, display } = request;
      const sampled = Math.max(0, Math.min(bytes.length, SAMPLE_BYTES - offset));
      assertBytes(bytes.subarray(0, sampled), "read", display);
      const joined = new Uint8Array(tail.length + bytes.length);
      joined.set(tail);
      joined.set(bytes, tail.length);
      for (let cut = 0; cut <= (final ? 0 : Math.min(3, joined.length)); cut += 1) {
        const rest = joined.slice(joined.length - cut);
        if (cut > 0 && !unfinishedSequence(rest)) continue;
        try {
          return result("text", {
            // Only the stream's first step may start with a byte order mark to drop, as a whole-file read drops it.
            text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: offset - tail.length > 0 }).decode(joined.subarray(0, joined.length - cut)),
            tail: rest
          });
        } catch (_invalidCut) {
        }
      }
      throw fail("FS_NOT_TEXT", `cannot read "${display}": invalid UTF-8 text`);
    }
    case "bytes": {
      const { path: path2, display, maxBytes } = request;
      const info = await statRegular(path2, display);
      if (info.size > maxBytes) throw fail("FS_TOO_LARGE", `cannot read "${display}": ${info.size} bytes exceeds the ${maxBytes}-byte limit`);
      await hooks.inspectReadBytesAfterStat?.(path2);
      const chunks = [];
      let total = 0;
      try {
        const handle = await fs2.open(path2, "r");
        try {
          while (total <= maxBytes) {
            checkAborted("read");
            const chunk = Buffer.allocUnsafe(Math.min(64 * 1024, maxBytes + 1 - total));
            const { bytesRead } = await handle.read(chunk, 0, chunk.length, null);
            if (bytesRead === 0) break;
            chunks.push(chunk.subarray(0, bytesRead));
            total += bytesRead;
          }
        } finally {
          await handle.close();
        }
      } catch (error) {
        throw classify("read", display, error);
      }
      checkAborted("read");
      if (total > maxBytes) throw fail("FS_TOO_LARGE", `cannot read "${display}": content exceeds the ${maxBytes}-byte limit`);
      const content = new Uint8Array(total);
      let at = 0;
      for (const chunk of chunks) {
        content.set(chunk, at);
        at += chunk.length;
      }
      return result("bytes", content);
    }
    case "write": {
      const { path: path2, display, content, expected, basisMaxBytes } = request;
      const existing = await writeTarget(path2, display, expected);
      const before = existing !== null && typeof content === "string" && Buffer.byteLength(content, "utf8") < basisMaxBytes ? await basis(path2, basisMaxBytes) : null;
      await publish(path2, display, content, existing === null ? void 0 : Number(existing.mode & 0o777n), {
        createIfAbsent: expected?.kind === "createIfAbsent"
      });
      return result("write", { operation: existing === null ? "create" : "update", version: await versionAfter(path2), before });
    }
    case "edit": {
      const { path: path2, display, edit, expected } = request;
      const existing = await requireFile(path2, display, "edit", expected);
      if (!fits(Number(existing.size))) throw tooLarge("edit", display);
      const { content: before, crlf } = await readForEdit(path2, display);
      const after = literalEdit(before, edit, display);
      if (!fits(before.length + after.length)) throw tooLarge("edit", display);
      await publish(path2, display, restore(after, crlf), Number(existing.mode & 0o777n));
      return result("edit", { version: await versionAfter(path2), before, after });
    }
    case "load": {
      const { path: path2, display, verb, expected, destination } = request;
      const existing = await requireFile(path2, display, verb, expected);
      if (destination !== void 0) await writeTarget(destination.path, destination.display, destination.expected);
      if (!fits(Number(existing.size))) throw tooLarge(verb, display);
      return result("load", { ...await readForEdit(path2, display), version: versionOf(existing) });
    }
    case "store": {
      const { path: path2, display, verb, content, crlf, version } = request;
      const existing = await requireFile(path2, display, verb, version);
      await publish(path2, display, restore(content, crlf), Number(existing.mode & 0o777n));
      return result("store", { version: await versionAfter(path2) });
    }
    case "delete": {
      const { path: path2, display, expected, basisMaxBytes } = request;
      await requireFile(path2, display, "delete", expected);
      const before = await basis(path2, basisMaxBytes);
      await hooks.inspectBeforeMutation?.(path2);
      checkAborted("delete");
      const failure3 = await remove(path2, display);
      if (failure3 !== null) throw fail(failure3.code, failure3.message, failure3.cause);
      return result("delete", { before });
    }
    case "move": {
      const { source, sourceDisplay, sourceVersion, destination, destinationDisplay, content, crlf, expected, basisMaxBytes } = request;
      if (source === destination) throw fail("FS_SAME_TARGET", `cannot move "${sourceDisplay}" to itself`);
      const sourceInfo = await requireFile(source, sourceDisplay, "move", sourceVersion);
      if (env.sandbox !== void 0 && !await env.sandbox.canWrite(source)) {
        throw fail("FS_SANDBOX_DENIED", `cannot move "${sourceDisplay}": file access denied under ${env.sandbox.mode} mode`);
      }
      const existing = await writeTarget(destination, destinationDisplay, expected);
      const stored = restore(content, crlf);
      const before = existing !== null && Buffer.byteLength(stored, "utf8") < basisMaxBytes ? await basis(destination, basisMaxBytes) : null;
      await hooks.inspectBeforeMutation?.(source);
      checkAborted("move");
      await publish(destination, destinationDisplay, stored, Number(sourceInfo.mode & 0o777n), {
        createIfAbsent: expected?.kind === "createIfAbsent",
        existingDestination: existing !== null,
        cancellable: false
      });
      const operation2 = existing === null ? "create" : "update";
      const version = await versionAfter(destination);
      const failure3 = await remove(source, sourceDisplay);
      const sourceFailure = failure3 === null ? null : { code: failure3.code, message: failure3.message };
      return result("move", { operation: operation2, version, before, sourceFailure });
    }
  }
}
function fileOperationError(error) {
  if (error instanceof FsError || !(error instanceof Error)) return error;
  const code = FS_ERROR_CODES.find((known) => known === error.code);
  if (code === void 0) return error;
  return new FsError(error.message, code, error.cause === void 0 ? void 0 : { cause: error.cause });
}
function fileOperations(run, options) {
  const { keyOf, pathOf, basisMaxBytes } = options;
  const expand = options.expandPath ?? ((path2) => path2);
  const checked = async (verb, signal, operation2) => {
    const abort = () => {
      if (signal?.aborted === true) throw new FsError(`${verb} aborted`, "FS_ABORTED");
    };
    abort();
    const result = await operation2();
    abort();
    return result;
  };
  const metadata = (info) => ({ version: FsVersion(info.version), type: info.type, size: info.size });
  const statInfo = (info) => ({ ...metadata(info), type: info.type });
  const targetOf = (display, real) => ({ targetKey: FsTargetKey(keyOf(real)), displayPath: display });
  const patched = (target2, content, hunks) => {
    if (hunks === void 0) return content;
    const result = applyHunks(content, hunks);
    if (!result.ok) {
      throw new FsError(`cannot patch "${target2.displayPath}": hunk at patch line ${result.failure.hunkLineNumber} (${result.failure.stage}) does not match`, "FS_PATCH_MISMATCH");
    }
    if (options.maxTextUnits !== void 0 && content.length + result.after.length > options.maxTextUnits) {
      throw new FsError(`cannot patch "${target2.displayPath}": larger than the execution host connection carries`, "FS_TOO_LARGE");
    }
    return result.after;
  };
  const bounded = (text3) => Buffer.byteLength(text3, "utf8") < basisMaxBytes ? text3 : null;
  const cwdOf = (cwd) => cwd ?? options.cwd;
  return {
    async resolve(path2, opts) {
      const { display, real } = await checked(
        "resolve",
        opts?.signal,
        () => run({ op: "resolve", path: expand(path2), cwd: cwdOf(opts?.cwd) }, opts?.signal)
      );
      return targetOf(display, real);
    },
    processPath: pathOf,
    async stat(target2, signal) {
      const info = await checked("stat", signal, () => run({ op: "stat", path: pathOf(target2) }, signal));
      return info === null ? void 0 : statInfo(info);
    },
    async lstat(path2, opts, signal) {
      const info = await checked("lstat", signal, () => run({ op: "lstat", path: expand(path2), cwd: cwdOf(opts?.cwd) }, signal));
      return info === null ? void 0 : metadata(info);
    },
    readText: (target2, signal) => run({ op: "read", path: pathOf(target2), display: target2.displayPath }, signal),
    async readRegular(path2, opts) {
      const outcome = await checked(
        "read",
        opts?.signal,
        () => run({
          op: "readRegular",
          path: expand(path2),
          cwd: cwdOf(opts?.cwd),
          ...opts?.streamMinSize === void 0 ? {} : { streamMinSize: opts.streamMinSize }
        }, opts?.signal)
      );
      const target2 = targetOf(outcome.display, outcome.real);
      if (outcome.status === "absent") return { status: "absent", target: target2 };
      const info = statInfo(outcome.info);
      return outcome.status === "file" ? { status: "file", target: target2, info, content: outcome.content } : { status: outcome.status, target: target2, info };
    },
    readBytes: (target2, signal, maxBytes) => run({ op: "bytes", path: pathOf(target2), display: target2.displayPath, maxBytes }, signal),
    async listDir(target2, signal) {
      const entries = await run({ op: "list", path: pathOf(target2), display: target2.displayPath }, signal);
      return entries.map(({ name: name6, display, real, info }) => ({
        name: name6,
        type: info?.type ?? "other",
        target: targetOf(display, real),
        ...info === null ? {} : { version: FsVersion(info.version) },
        ...info?.type === "file" ? { size: info.size } : {}
      }));
    },
    async writeText(target2, content, expected, signal) {
      const outcome = await run({ op: "write", path: pathOf(target2), display: target2.displayPath, content, expected, basisMaxBytes }, signal);
      return { ...outcome, version: FsVersion(outcome.version), after: content.replaceAll("\r\n", "\n") };
    },
    async writeBytes(target2, data, expected, signal) {
      const outcome = await run({ op: "write", path: pathOf(target2), display: target2.displayPath, content: data, expected, basisMaxBytes: 0 }, signal);
      return { operation: outcome.operation, version: FsVersion(outcome.version) };
    },
    async editText(target2, edit, expected, signal) {
      const outcome = await run({ op: "edit", path: pathOf(target2), display: target2.displayPath, edit, expected: expected?.version }, signal);
      return { ...outcome, version: FsVersion(outcome.version) };
    },
    async patchText(target2, hunks, expected, signal) {
      const loaded = await run({ op: "load", path: pathOf(target2), display: target2.displayPath, verb: "patch", expected: expected?.version }, signal);
      const after = patched(target2, loaded.content, hunks);
      const stored = await run({
        op: "store",
        path: pathOf(target2),
        display: target2.displayPath,
        verb: "patch",
        content: after,
        crlf: loaded.crlf,
        version: loaded.version
      }, signal);
      return { version: FsVersion(stored.version), before: loaded.content, after };
    },
    deleteFile: (target2, expected, signal) => run({ op: "delete", path: pathOf(target2), display: target2.displayPath, expected: expected?.version, basisMaxBytes }, signal),
    async moveFile(source, destination, moveOptions, signal) {
      if (source.targetKey === destination.targetKey) throw new FsError(`cannot move "${source.displayPath}" to itself`, "FS_SAME_TARGET");
      const loaded = await run({
        op: "load",
        path: pathOf(source),
        display: source.displayPath,
        verb: "move",
        expected: moveOptions.expectedSource?.version,
        destination: { path: pathOf(destination), display: destination.displayPath, expected: moveOptions.expectedDestination }
      }, signal);
      const after = patched(source, loaded.content, moveOptions.hunks);
      const moved = await run({
        op: "move",
        source: pathOf(source),
        sourceDisplay: source.displayPath,
        sourceVersion: loaded.version,
        destination: pathOf(destination),
        destinationDisplay: destination.displayPath,
        content: after,
        crlf: loaded.crlf,
        expected: moveOptions.expectedDestination,
        basisMaxBytes
      }, signal);
      const outcome = { operation: moved.operation, version: FsVersion(moved.version), before: moved.before, after };
      const sourceBefore = bounded(loaded.content);
      if (moved.sourceFailure === null) return { sourceBefore, destination: outcome, sourceDeleted: true };
      return { sourceBefore, destination: outcome, sourceDeleted: false, sourceFailure: moved.sourceFailure };
    }
  };
}

// third_party/dsh-tools/packages/fs/fs-local/src/win32.ts
import { toNamespacedPath } from "node:path";
var DACL_SECURITY_INFORMATION = 4;
var PROTECTED_DACL_SECURITY_INFORMATION = 2147483648;
var ERROR_FILE_NOT_FOUND = 2;
var ERROR_PATH_NOT_FOUND = 3;
var ERROR_ACCESS_DENIED = 5;
var bindings2;
async function win322() {
  if (bindings2 !== void 0) return bindings2;
  const koffi = (await import("koffi")).default;
  const advapi32 = koffi.load("advapi32.dll");
  const kernel32 = koffi.load("kernel32.dll");
  bindings2 = {
    getFileSecurityW: advapi32.func("int __stdcall GetFileSecurityW(const char16_t *path, uint32_t requested, void *descriptor, uint32_t length, _Out_ uint32_t *needed)"),
    setFileSecurityW: advapi32.func("int __stdcall SetFileSecurityW(const char16_t *path, uint32_t information, const void *descriptor)"),
    replaceFileW: kernel32.func("int __stdcall ReplaceFileW(const char16_t *replaced, const char16_t *replacement, const char16_t *backup, uint32_t flags, void *exclude, void *reserved)"),
    getLastError: kernel32.func("uint32_t __stdcall GetLastError()")
  };
  return bindings2;
}
function errnoCode(win32Code) {
  switch (win32Code) {
    case ERROR_FILE_NOT_FOUND:
    case ERROR_PATH_NOT_FOUND:
      return "ENOENT";
    case ERROR_ACCESS_DENIED:
      return "EACCES";
    default:
      return "EIO";
  }
}
function win32Error(syscall, win32Code, path2) {
  const code = errnoCode(win32Code);
  const error = new Error(`${syscall} ${code} (Win32 ${win32Code}): ${path2}`);
  error.code = code;
  error.errno = win32Code;
  error.syscall = syscall;
  error.path = path2;
  error.win32Code = win32Code;
  return error;
}
async function readFileDaclWin32(path2) {
  const api = await win322();
  const nativePath = toNamespacedPath(path2);
  const needed = [0];
  api.getFileSecurityW(nativePath, DACL_SECURITY_INFORMATION, null, 0, needed);
  if (needed[0] === 0) throw win32Error("GetFileSecurityW", api.getLastError(), path2);
  const descriptor2 = Buffer.alloc(needed[0]);
  if (api.getFileSecurityW(nativePath, DACL_SECURITY_INFORMATION, descriptor2, descriptor2.length, needed) === 0) {
    throw win32Error("GetFileSecurityW", api.getLastError(), path2);
  }
  return descriptor2.subarray(0, needed[0]);
}
async function copyFileDaclWin32(source, destination) {
  const descriptor2 = await readFileDaclWin32(source);
  const api = await win322();
  const information = (DACL_SECURITY_INFORMATION | PROTECTED_DACL_SECURITY_INFORMATION) >>> 0;
  if (api.setFileSecurityW(toNamespacedPath(destination), information, descriptor2) === 0) {
    throw win32Error("SetFileSecurityW", api.getLastError(), destination);
  }
}
async function replaceFileWin32(replaced, replacement) {
  const api = await win322();
  if (api.replaceFileW(
    toNamespacedPath(replaced),
    toNamespacedPath(replacement),
    null,
    0,
    null,
    null
  ) === 0) {
    throw win32Error("ReplaceFileW", api.getLastError(), replaced);
  }
}

// third_party/dsh-tools/packages/fs/fs-local/src/fsio.ts
function stagingDirectoryName(path2) {
  return `.${basename4(path2)}.${process.pid}.${randomUUID11()}.tmpdir`;
}
function stagingFileName(path2) {
  return `${basename4(path2)}.tmp`;
}
async function localFileOperation(request, signal, hooks = {}) {
  try {
    return await fileOperation(request, {
      fs,
      path,
      platform: process.platform,
      cwd: process.cwd(),
      hooks: {
        tempDirName: stagingDirectoryName,
        tempName: stagingFileName,
        copyFileDacl: copyFileDaclWin32,
        replaceFile: replaceFileWin32,
        ...hooks
      },
      ...signal === void 0 ? {} : { signal }
    });
  } catch (error) {
    throw fileOperationError(error);
  }
}
function expandHomePrefix(requested) {
  if (requested === "~" || requested.startsWith("~/") || process.platform === "win32" && requested.startsWith("~\\")) return `${homedir2()}${requested.slice(1)}`;
  return requested;
}
function throwIfAborted(signal, verb) {
  if (signal?.aborted) throw new FsError(`${verb} aborted`, "FS_ABORTED");
}
function isAbortError(error) {
  return error instanceof Error && error.name === "AbortError";
}
async function statRegularFile(target2, signal) {
  throwIfAborted(signal, "read");
  let info;
  try {
    info = await fs.stat(target2.targetKey);
  } catch (error) {
    throw fsErrorFromErrno("read", target2.displayPath, error);
  }
  if (!info.isFile()) throw new FsError(`cannot read "${target2.displayPath}": not a regular file`, "FS_NOT_REGULAR_FILE");
}
async function readByteWindow(target2, range, signal) {
  await statRegularFile(target2, signal);
  if (range.length === 0) return new Uint8Array(0);
  const stream = createReadStream4(target2.targetKey, {
    start: range.offset,
    end: range.offset + range.length - 1,
    ...signal ? { signal } : {}
  });
  const chunks = [];
  let bytes = 0;
  try {
    for await (const chunk of stream) {
      chunks.push(chunk);
      bytes += chunk.length;
    }
  } catch (error) {
    if (isAbortError(error)) throw new FsError("read aborted", "FS_ABORTED");
    throw fsErrorFromErrno("read", target2.displayPath, error);
  }
  return Buffer.concat(chunks, bytes);
}
async function* streamWholeText(target2, signal) {
  await statRegularFile(target2, signal);
  const stream = createReadStream4(target2.targetKey, signal ? { signal } : {});
  let tail = new Uint8Array(0);
  let offset = 0;
  try {
    for await (const chunk of stream) {
      const step = await localFileOperation({ op: "text", bytes: chunk, tail, offset, final: false, display: target2.displayPath });
      tail = step.tail;
      offset += chunk.length;
      yield step.text;
    }
    yield (await localFileOperation({ op: "text", bytes: new Uint8Array(0), tail, offset, final: true, display: target2.displayPath })).text;
  } catch (error) {
    if (isAbortError(error)) throw new FsError("read aborted", "FS_ABORTED");
    throw fsErrorFromErrno("read", target2.displayPath, error);
  }
}

// third_party/dsh-tools/packages/fs/fs-local/src/index.ts
var DEFAULT_DIFF_BASIS_MAX_BYTES = 10 * 1024 * 1024;
var MAX_DIFF_BASIS_BYTES = Math.min(
  bufferConstants.MAX_LENGTH,
  bufferConstants.MAX_STRING_LENGTH
);
var LocalFileSystem = class extends FileSystem {
  async watch(target2, changed, signal) {
    signal.throwIfAborted();
    const path2 = resolve8(this.processPath(target2));
    const directory = (await this.stat(target2, signal))?.type === "directory";
    signal.throwIfAborted();
    const root = directory ? path2 : dirname11(path2);
    const watcher = watch(root, {
      ignoreInitial: true,
      depth: 0,
      ignored: (entry) => !directory && resolve8(entry) !== root && resolve8(entry) !== path2
    });
    watcher.on("all", (_event, entry) => {
      if (directory || resolve8(entry) === path2) changed();
    });
    watcher.on("error", (error) => {
      changed(error instanceof Error ? error : new Error(String(error)));
    });
    try {
      await once(watcher, "ready", { signal });
      return () => watcher.close();
    } catch (error) {
      await watcher.close();
      throw error;
    }
  }
  static Config = z27.object({
    cwd: z27.string().default(process.cwd()),
    diffBasisMaxBytes: z27.number().default(DEFAULT_DIFF_BASIS_MAX_BYTES)
  });
  /** Validated config (schemastery applied the defaults before construction). */
  config;
  /** Native publication steps and test hooks passed to every file operation. */
  internals = {};
  /** Per-targetKey tail promise: serializes mutating ops so the read→guard→write
   * window can't interleave, making concurrent writes/edits deterministically
   * ordered (one wins, the rest see the new version and reject as stale). */
  locks = /* @__PURE__ */ new Map();
  /** The shared file operations on this machine. */
  files;
  constructor(ctx2, config2) {
    super(ctx2);
    const resolved = config2;
    if (!Number.isSafeInteger(resolved.diffBasisMaxBytes) || resolved.diffBasisMaxBytes <= 0 || resolved.diffBasisMaxBytes > MAX_DIFF_BASIS_BYTES) {
      throw new Error(`fs-local: diffBasisMaxBytes must be a positive safe integer no greater than ${MAX_DIFF_BASIS_BYTES}`);
    }
    this.config = resolved;
    this.files = fileOperations((request, signal) => localFileOperation(request, signal, this.internals), {
      keyOf: (real) => real,
      pathOf: (target2) => target2.targetKey,
      cwd: resolved.cwd,
      expandPath: expandHomePrefix,
      basisMaxBytes: resolved.diffBasisMaxBytes
    });
  }
  /** Run one mutation under the same lock ordering as multi-target operations. */
  withLock(targetKey, op) {
    return this.withLocks([targetKey], op);
  }
  /** Acquire distinct keys in lexical order and release inner locks before outer locks. */
  withLocks(keys, op) {
    const ordered = [...new Set(keys)].sort();
    const acquire = async (index) => {
      const key = ordered[index];
      if (key === void 0) return op();
      const prior = this.locks.get(key) ?? Promise.resolve();
      const run = prior.then(() => acquire(index + 1));
      const tail = run.then(() => void 0, () => void 0);
      this.locks.set(key, tail);
      try {
        return await run;
      } finally {
        if (this.locks.get(key) === tail) this.locks.delete(key);
      }
    };
    return acquire(0);
  }
  resolve(path2, opts) {
    return this.files.resolve(path2, opts);
  }
  processPath(target2) {
    return String(target2.targetKey);
  }
  processPathFromHostPath(hostPath) {
    return isAbsolute8(hostPath) ? resolve8(hostPath) : void 0;
  }
  fileUrl(target2) {
    return pathToFileURL2(this.processPath(target2)).href;
  }
  contains(parent, child) {
    const path2 = relative2(this.processPath(parent), this.processPath(child));
    return path2 === "" || path2 !== ".." && !path2.startsWith(`..${sep}`) && !isAbsolute8(path2);
  }
  stat(target2, signal) {
    return this.files.stat(target2, signal);
  }
  lstat(path2, opts, signal) {
    return this.files.lstat(path2, opts, signal);
  }
  readText(target2, signal) {
    return this.files.readText(target2, signal);
  }
  streamText(target2, signal) {
    return Promise.resolve(streamWholeText({ displayPath: target2.displayPath, targetKey: target2.targetKey }, signal));
  }
  readBytes(target2, signal, maxBytes) {
    return this.files.readBytes(target2, signal, maxBytes);
  }
  async readByteRange(target2, range, signal) {
    return readByteWindow({ displayPath: target2.displayPath, targetKey: target2.targetKey }, range, signal);
  }
  listDir(target2, signal) {
    return this.files.listDir(target2, signal);
  }
  writeText(target2, content, expected, signal) {
    return this.withLock(target2.targetKey, () => this.files.writeText(target2, content, expected, signal));
  }
  writeBytes(target2, data, expected, signal) {
    return this.withLock(target2.targetKey, () => this.files.writeBytes(target2, data, expected, signal));
  }
  editText(target2, edit, expected, signal) {
    return this.withLock(target2.targetKey, () => this.files.editText(target2, edit, expected, signal));
  }
  patchText(target2, hunks, expected, signal) {
    return this.withLock(target2.targetKey, () => this.files.patchText(target2, hunks, expected, signal));
  }
  deleteFile(target2, expected, signal) {
    return this.withLock(target2.targetKey, () => this.files.deleteFile(target2, expected, signal));
  }
  async moveFile(source, destination, options, signal) {
    if (source.targetKey === destination.targetKey) {
      throw new FsError(`cannot move "${source.displayPath}" to itself`, "FS_SAME_TARGET");
    }
    return this.withLocks([source.targetKey, destination.targetKey], () => this.files.moveFile(source, destination, options, signal));
  }
};

// third_party/dsh-tools/packages/fs/fs-sandbox/src/containment.ts
import { stat as stat3 } from "node:fs/promises";
import { dirname as dirname12, sep as sep2 } from "node:path";
var MISSING_CODES = /* @__PURE__ */ new Set(["ENOENT", "ENOTDIR"]);
function isMissing(error) {
  const code = error.code;
  return MISSING_CODES.has(code);
}
function comparablePath(path2, caseSensitive) {
  return caseSensitive ? path2 : path2.toLowerCase();
}
function isLexicallyUnder(path2, root, caseSensitive) {
  const comparableTarget = comparablePath(path2, caseSensitive);
  const comparableRoot = comparablePath(root, caseSensitive);
  if (comparableTarget === comparableRoot) return true;
  const prefix = comparableRoot.endsWith(sep2) ? comparableRoot : comparableRoot + sep2;
  return comparableTarget.startsWith(prefix);
}
async function statIfPresent(path2) {
  try {
    return await stat3(path2, { bigint: true });
  } catch (error) {
    if (isMissing(error)) return void 0;
    throw fsErrorFromErrno("stat", path2, error);
  }
}
function sameIdentity(left, right) {
  return left.dev === right.dev && left.ino === right.ino;
}
async function isPathUnder(path2, root, caseSensitive = process.platform !== "win32") {
  if (isLexicallyUnder(path2, root, caseSensitive)) return true;
  const rootInfo = await statIfPresent(root);
  if (!rootInfo) return false;
  let ancestor = path2;
  while (true) {
    const ancestorInfo = await statIfPresent(ancestor);
    if (ancestorInfo && sameIdentity(ancestorInfo, rootInfo)) return true;
    const parent = dirname12(ancestor);
    if (parent === ancestor) return false;
    ancestor = parent;
  }
}

// third_party/dsh-tools/packages/fs/fs-sandbox/src/index.ts
var SandboxedFileSystem = class extends LocalFileSystem {
  static inject = ["sandboxPolicy"];
  defaultMode;
  constructor(ctx2, config2) {
    super(ctx2, config2);
    this.defaultMode = ctx2.sandboxPolicy.defaultMode;
  }
  /** The deployment default mode — the capability fact the tool layer reads to advertise escalation. */
  get sandboxMode() {
    return this.defaultMode;
  }
  /**
   * Fence the write by the per-call policy, then delegate to the inherited
   * atomic write. See {@link checkedTarget}.
   * @param target - the resolved target to write.
   * @param content - the full new file content.
   * @param expected - the write intent guarding the write; omit for unconditional.
   * @param signal - aborts before atomic publication takes effect.
   * @param sandboxPolicy - the per-call mode and workspace root; omit to use
   *   the deployment fallback.
   * @returns the write outcome from the inherited backend.
   */
  async writeText(target2, content, expected, signal, sandboxPolicy) {
    return super.writeText(await this.checkedTarget(target2, sandboxPolicy), content, expected, signal);
  }
  /**
   * Fence the byte write by the per-call policy, then delegate to the inherited
   * atomic write. See {@link checkedTarget}.
   * @param target - the resolved target to write.
   * @param data - the exact bytes to store.
   * @param expected - the write intent guarding the write; omit for unconditional.
   * @param signal - aborts before atomic publication takes effect.
   * @param sandboxPolicy - the per-call mode and workspace root; omit to use
   *   the deployment fallback.
   * @returns the write outcome from the inherited backend.
   */
  async writeBytes(target2, data, expected, signal, sandboxPolicy) {
    return super.writeBytes(await this.checkedTarget(target2, sandboxPolicy), data, expected, signal);
  }
  /**
   * Fence the edit by the per-call policy, then delegate to the inherited
   * atomic edit. See {@link checkedTarget}.
   * @param target - the resolved target to edit.
   * @param edit - the literal search/replace request.
   * @param expected - the version guard; omit for an unconditional edit.
   * @param signal - aborts before atomic publication takes effect.
   * @param sandboxPolicy - the per-call mode and workspace root; omit to use
   *   the deployment fallback.
   * @returns the edit outcome from the inherited backend.
   */
  async editText(target2, edit, expected, signal, sandboxPolicy) {
    return super.editText(await this.checkedTarget(target2, sandboxPolicy), edit, expected, signal);
  }
  /**
   * Fence the mutation before delegating to the local provider.
   * @param sandboxPolicy - per-call mode and workspace root; omit for the deployment fallback.
   */
  async patchText(target2, hunks, expected, signal, sandboxPolicy) {
    return super.patchText(await this.checkedTarget(target2, sandboxPolicy), hunks, expected, signal);
  }
  /**
   * Fence the mutation before delegating to the local provider.
   * @param sandboxPolicy - per-call mode and workspace root; omit for the deployment fallback.
   */
  async deleteFile(target2, expected, signal, sandboxPolicy) {
    return super.deleteFile(await this.checkedTarget(target2, sandboxPolicy), expected, signal);
  }
  /**
   * Fence the mutation before delegating to the local provider.
   * @param sandboxPolicy - per-call mode and workspace root; omit for the deployment fallback.
   */
  async moveFile(source, destination, options, signal, sandboxPolicy) {
    const checkedSource = await this.checkedTarget(source, sandboxPolicy);
    const checkedDestination = await this.checkedTarget(destination, sandboxPolicy);
    return super.moveFile(checkedSource, checkedDestination, options, signal);
  }
  /**
   * Enforce the per-call policy against `target` and return the EXACT target the
   * mutation must use, so the checked identity is the mutated one (no
   * check-here-write-there TOCTOU). `read-only` denies; `workspace-write`
   * re-canonicalizes NOW (`resolve` realpaths the deepest existing ancestor,
   * reflecting a concurrently swapped symlink), requires containment under a
   * writable root, and returns THAT fresh target; `danger-full-access` returns
   * the caller's target unfenced. Throws the structured `FS_SANDBOX_DENIED` on
   * refusal — the tool layer maps it to the model-facing `[sandbox: …]` marker
   * and the escalation hint.
   */
  async checkedTarget(target2, sandboxPolicy) {
    const policy = sandboxPolicy ?? this.ctx.sandboxPolicy.resolve();
    const { mode } = policy;
    if (mode === "danger-full-access") return target2;
    if (mode === "read-only") {
      throw new FsError(`cannot write "${target2.displayPath}": file access denied under read-only mode`, "FS_SANDBOX_DENIED");
    }
    const fresh = await this.resolve(target2.displayPath);
    let contained = false;
    for (const root of writableRoots(policy)) {
      if (await isPathUnder(fresh.targetKey, root)) {
        contained = true;
        break;
      }
    }
    if (!contained) {
      throw new FsError(`cannot write "${target2.displayPath}": file access denied under workspace-write mode`, "FS_SANDBOX_DENIED");
    }
    return fresh;
  }
};
var src_default8 = SandboxedFileSystem;

// cua-host.ts
import { join as join21 } from "node:path";
import { Console } from "node:console";
import { createInterface } from "node:readline";
import { readFileSync as readFileSync6 } from "node:fs";
var config = JSON.parse(readFileSync6(process.argv[2], "utf8"));
var send = (value) => process.stdout.write(JSON.stringify(value) + "\n");
globalThis.console = new Console({ stdout: process.stderr, stderr: process.stderr });
var ctx = new cordis_exports.Context();
var lifetime = new AbortController();
var client = new Client({ name: "computer-bridge", version: "1" });
var programLimits = NodeConfig({});
var program;
var host;
async function mountConnection(owner) {
  const sections = /* @__PURE__ */ new Map();
  const policy = { mode: "workspace-write", workspaceRoot: config.roots[0], additionalWritableRoots: config.roots.slice(1) };
  let connection;
  owner.provide("profileContext", { dir: config.profile });
  owner.provide("workingDirectory", { async ensure() {
    return config.cwd;
  } });
  owner.provide("sandboxPolicy", { defaultMode: policy.mode, resolve() {
    return { ...policy, sessionId: connection?.id };
  } });
  owner.provide("sandbox", {
    async confine(argv, requested, signal) {
      signal.throwIfAborted();
      if (requested.mode !== policy.mode || !config.sandbox_prefix.length) throw new Error("CUA requires workspace confinement");
      return {
        argv: [...config.sandbox_prefix, ...argv],
        enforcement: process.platform === "win32" ? "partial" : "full",
        denialSignatures: ["access is denied", "access to the path", "permission denied", "operation not permitted"],
        runnerFailureRules: [{ allowedExitCodes: [127], fatalSignatures: ["computer-bridge-sandbox: "] }]
      };
    }
  });
  owner.provide("systemPrompt", {
    tools() {
      return () => {
      };
    },
    section(section) {
      sections.set(section.name, section);
      return () => sections.delete(section.name);
    },
    getSectionOrder() {
      return 0;
    },
    async assemble() {
      return { sections: Array.from(sections.values(), (section) => ({
        name: section.name,
        text: typeof section.text === "string" ? section.text : section.text()
      })) };
    }
  });
  owner.provide("agentPresets", {
    async resolve() {
      return { id: "cua-mcp" };
    },
    async mount() {
    },
    composedPreset() {
      return "cua-mcp";
    }
  });
  owner.provide("agents", {
    list() {
      return connection ? [connection] : [];
    },
    get(id) {
      return connection?.id === id ? connection : void 0;
    },
    withInitiator(_agent, run) {
      return run();
    },
    turnBoundaryOf() {
      return { lastTurn: 0, openTurnStartSeq: null };
    },
    async create({ sessionId, meta, setup }) {
      let active2;
      let idle = Promise.resolve();
      let seq = 0;
      const session = {
        id: sessionId,
        header: { id: sessionId, ...meta },
        firstLiveSeq: 0,
        append(type, data) {
          const event = { seq: seq++, type, data };
          owner.emit("session/event", session, event);
          return event;
        }
      };
      const fiber = ctx.plugin({ name: "cua-connection", inject: ["tools", "systemPrompt"], async apply(scope2) {
        connection = {
          id: sessionId,
          session,
          ctx: scope2,
          inbox: { nextStep: [], nextTurn: [] },
          async runMaintenance(run) {
            const abort = new AbortController();
            active2 = abort;
            const task = run(AbortSignal.any([lifetime.signal, abort.signal]));
            idle = task.then(() => {
            }, () => {
            });
            try {
              return await task;
            } finally {
              active2 = void 0;
            }
          },
          cancel() {
            active2?.abort();
          },
          whenIdle() {
            return idle;
          }
        };
        await setup(scope2);
      } });
      await fiber;
      await owner.serial(agentCarrier(connection), "agent/created", { agent: connection });
      return { agent: connection, async dispose() {
        connection.cancel();
        await connection.whenIdle();
        await owner.parallel(agentCarrier(connection), "agent/disposed", { agent: connection });
        await fiber.dispose();
        connection = void 0;
      } };
    }
  });
}
async function start() {
  await ctx.plugin(mountConnection);
  await ctx.plugin(src_default3);
  await ctx.plugin(src_exports5, { root: join21(config.profile, "storage") });
  await ctx.plugin(src_exports, { backend: "json" });
  await ctx.plugin(src_default7);
  await ctx.plugin(src_default8);
  await ctx.plugin(src_default6, { dshHome: config.storage });
  await ctx.plugin(src_default2);
  await ctx.plugin(src_exports4);
  await ctx.plugin(src_default);
  await ctx.plugin(src_default5);
  await ctx.plugin(process.platform === "win32" ? src_exports3 : src_exports2, {
    agentPreset: "ptc",
    offerSkill: false,
    blockSystemInput: false,
    requireSystemInputApproval: false,
    helperPath: config.helper,
    screenshotTarget: { longEdge: 2048, maxBytes: 2097152 }
  });
  host = await createCuaMcpServer(ctx, { consent: "allow", cwd: config.cwd, signal: lifetime.signal });
  const [left, right] = InMemoryTransport.createLinkedPair();
  await host.server.connect(right);
  await client.connect(left);
  const { tools } = await client.listTools();
  if (tools.length !== 3) throw new Error("DSH CUA provider did not initialize");
  send({ event: "ready", tools });
}
async function perform(id, method, args) {
  const access4 = ctx.cuaAccess;
  switch (method) {
    case "applications":
      return await access4.applications();
    case "revoke":
      await access4.revoke(args.application);
      return await access4.applications();
    case "retry_approval":
      await access4.retryApproval(args.application);
      return await access4.applications();
    case "permissions":
      return await access4.systemStatus();
    case "request_permission":
      return await access4.requestPermission(args.permission, "zh-CN");
    case "open_settings":
      await access4.openSettings(args.permission, "zh-CN");
      return {};
    case "cua_run_code":
      if (program) throw new Error("A desktop program is already running in this session");
      program = id;
      break;
    case "cua_reset":
    case "cua_get_api_reference":
      break;
    default:
      throw new Error("Unknown desktop action");
  }
  try {
    return await client.callTool({ name: method, arguments: args }, {
      timeout: programLimits.maxTimeoutMs + programLimits.graceMs,
      signal: lifetime.signal
    });
  } finally {
    if (program === id) program = void 0;
  }
}
var errorValue = (error) => ({ code: "cua_runtime", message: error instanceof Error ? error.message : String(error) });
var input = createInterface({ input: process.stdin, terminal: false });
try {
  await start();
  for await (const line of input) {
    const { id, method, args = {} } = JSON.parse(line);
    if (method === "close") break;
    void perform(id, method, args).then((result) => send({ id, result }), (error) => send({ id, error: errorValue(error) }));
  }
} catch (error) {
  send({ event: "failure", error: errorValue(error) });
  console.error(error);
  process.exitCode = 1;
} finally {
  lifetime.abort();
  input.close();
  await client.close().catch(() => {
  });
  await host?.dispose();
  await ctx.fiber.dispose();
}
