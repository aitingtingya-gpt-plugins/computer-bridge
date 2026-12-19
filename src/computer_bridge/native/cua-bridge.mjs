import {createRequire as bridgeCreateRequire} from "node:module"; const require=bridgeCreateRequire(import.meta.url);

// third_party/dsh-cua/packages/computer-use/cua/src/protocol.ts
import { Buffer } from "node:buffer";
import { z } from "zod";
var windowId = z.string().min(1);
var pixelDimension = z.number().int().positive().max(2 ** 32 - 1);
var point = z.number().nonnegative();
var relativePoint = z.number().int().min(0).max(999);
var traversalLimit = z.number().min(1).multipleOf(1);
var nativeTraversalLimits = z.object({
  maxElements: z.number().int().min(1).max(1e4),
  maxDepth: z.number().int().min(1).max(100)
}).strict();
var app = { appHandle: z.string().min(1) };
var pointer = {
  mouseButton: z.enum(["left", "right", "middle"]).optional(),
  modifiers: z.array(z.enum(["command", "control", "ctrl", "option", "alt", "shift", "win", "fn"])).optional()
};
var click = {
  ...pointer,
  clickCount: z.union([z.literal(1), z.literal(2)]).optional(),
  holdMs: z.number().int().nonnegative().optional().describe("Milliseconds between each mouse press and release; omitted for an ordinary click.")
};
var window = { ...app, windowId };
var jsonValue = z.json();
var elementId = z.string().min(1).describe("Opaque string defined by the platform provider, valid for at least the lifetime of one snapshot.");
var snapshot = { ...app, windowId: windowId.optional(), snapshotId: z.string().min(1), elementId };
var coordinate = { ...window, snapshotId: z.string().min(1).optional(), x: point, y: point };
var absoluteCoordinate = { ...coordinate, relative: z.literal(false).optional().describe("Omitted or false uses pixels in the latest screenshot returned by this tool.") };
var relativeCoordinate = { ...coordinate, relative: z.literal(true).describe("Use integer thousandths of the window width and height, from 0 to 999."), x: relativePoint, y: relativePoint };
var bounds = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().nonnegative(),
  height: z.number().nonnegative()
});
var operation = (method, params) => z.object({
  method: z.literal(method),
  params: z.object(params).strict()
}).strict();
var imageBase64 = z.string().min(1).refine((value) => Buffer.from(value, "base64").toString("base64") === value, {
  message: "Expected canonical base64 image data"
});
var MouseMoveTargets = [
  z.object(snapshot).strict(),
  z.object(absoluteCoordinate).strict(),
  z.object(relativeCoordinate).strict()
];
var dragTargets = [
  z.object({
    ...window,
    ...pointer,
    snapshotId: z.string().min(1).optional(),
    relative: z.literal(false).optional(),
    fromX: point,
    fromY: point,
    toX: point,
    toY: point
  }).strict(),
  z.object({
    ...window,
    ...pointer,
    snapshotId: z.string().min(1).optional(),
    relative: relativeCoordinate.relative,
    fromX: relativePoint,
    fromY: relativePoint,
    toX: relativePoint,
    toY: relativePoint
  }).strict()
];
var systemInputOption = {
  useSystemInput: z.boolean().optional().describe("True sends system keyboard or mouse input and presses any requested keyboard modifiers. Omitted or false uses the provider default.")
};
var toggle = z.object({ ...window, mouseButton: pointer.mouseButton.unwrap(), direction: z.enum(["down", "up"]) }).strict();
function requestSchema(input) {
  return z.discriminatedUnion("method", [
    operation("getCapabilities", {}),
    operation("listApps", {}),
    operation("findApps", { query: z.string().nullable() }),
    operation("getApp", { selector: z.string().min(1) }),
    operation("launchApp", app),
    operation("activate", app),
    operation("show", { ...app, windowId: windowId.optional() }),
    operation("listWindows", app),
    operation("getState", {
      ...app,
      windowId: windowId.optional(),
      includeMenus: z.boolean().optional().describe("Expand menu contents; omitted or false shows menu-bar entries only."),
      details: z.boolean().optional().describe("Include identifiers, global native bounds and complete action names."),
      showDiff: z.boolean().optional().describe("Request changes since the previous comparable tree. Omit or pass false to request the full tree."),
      maxElements: traversalLimit.optional().describe("Maximum nodes to visit on this read. Omission uses the provider setting."),
      maxDepth: traversalLimit.optional().describe("Maximum depth to traverse on this read. Omission uses the provider setting.")
    }),
    operation("listActions", snapshot),
    operation("getActionSchema", { action: z.string().min(1) }),
    operation("performAction", { ...snapshot, action: z.string().min(1), argument: jsonValue.optional() }),
    operation("invoke", snapshot),
    z.object({ method: z.literal("toggleMouse"), params: toggle.extend(input) }).strict(),
    z.object({ method: z.literal("mouseMove"), params: z.union(MouseMoveTargets.map((target) => target.extend(input))) }).strict(),
    z.object({ method: z.literal("click"), params: z.union([
      z.object({ ...snapshot, ...click, ...input }).strict(),
      z.object({ ...absoluteCoordinate, ...click, ...input }).strict(),
      z.object({ ...relativeCoordinate, ...click, ...input }).strict()
    ]) }).strict(),
    operation("setValue", { ...snapshot, value: jsonValue }),
    operation("selectText", {
      ...snapshot,
      text: z.string().min(1),
      prefix: z.string().optional(),
      suffix: z.string().optional(),
      selectionType: z.enum(["text", "cursor_before", "cursor_after"]).optional()
    }),
    operation("typeText", { ...app, windowId: windowId.optional(), text: z.string() }),
    operation("paste", { ...app, windowId: windowId.optional(), text: z.string(), format: z.enum(["text", "html"]).optional() }),
    operation("pressKey", { ...app, ...input, windowId: windowId.optional(), key: z.string().min(1), modifiers: z.array(z.string()).optional() }),
    operation("sendKeyEvent", { ...app, ...input, windowId: windowId.optional(), key: z.string().min(1), direction: z.enum(["down", "up"]) }),
    z.object({ method: z.literal("scroll"), params: z.union([
      z.object({
        ...absoluteCoordinate,
        deltaLinesX: z.number().int().min(-10).max(10),
        deltaLinesY: z.number().int().min(-10).max(10)
      }).strict(),
      z.object({
        ...relativeCoordinate,
        deltaLinesX: z.number().int().min(-10).max(10),
        deltaLinesY: z.number().int().min(-10).max(10)
      }).strict()
    ]) }).strict(),
    z.object({ method: z.literal("drag"), params: z.union(dragTargets.map((target) => target.extend(input))) }).strict(),
    operation("screenshot", window)
  ]);
}
var Request = requestSchema({});
var SystemInputRequest = requestSchema(systemInputOption);
var NativeResourceParameters = {
  getState: nativeTraversalLimits,
  drag: z.object({ durationMs: z.number().int().min(1).max(5e3), steps: z.number().int().min(1).max(240) }).strict(),
  paste: z.object({
    maxClipboardBytes: z.number().int().min(1024),
    pasteReadTimeoutMs: z.number().int().min(1).max(2 ** 31 - 1),
    ...nativeTraversalLimits.shape
  }).strict(),
  findApps: z.object({ maxAppMatches: z.number().int().min(1).max(1e3) }).strict()
};
var NativeOnlyOperations = [
  operation("permissionStatus", {}),
  operation("applicationIcons", { paths: z.array(z.string().min(1)) }),
  operation("requestPermission", { permission: z.enum(["accessibility", "screenRecording"]) }),
  operation("openPermissionSettings", { permission: z.enum(["accessibility", "screenRecording"]) }),
  operation("getHeldInputs", {}),
  operation("releaseHeldInputs", {})
];
var AppResult = z.object({
  appHandle: z.string().min(1).transform((value) => value),
  name: z.string(),
  bundleId: z.string().optional(),
  running: z.boolean()
});
var processId = z.number().int().positive().max(2 ** 31 - 1);
var appProcess = z.discriminatedUnion("isRunning", [
  z.object({ isRunning: z.literal(true), pid: processId.optional() }),
  z.object({ isRunning: z.literal(false) })
]);
var appIdentity = z.string().min(1).nullable();
var NativeAppsResult = z.array(z.intersection(z.union([
  appProcess,
  z.object({ isRunning: z.literal(true).default(true), pid: processId })
]), z.object({
  id: z.string().min(1).optional(),
  identity: appIdentity,
  name: z.string(),
  bundleId: z.string().optional()
})));
var AppsResult = z.array(z.intersection(appProcess, z.object({
  id: z.string().min(1),
  identity: appIdentity,
  displayName: z.string()
})));
var WindowsResult = z.array(z.object({
  windowId,
  appName: z.string(),
  title: z.string(),
  bounds,
  isOnScreen: z.boolean(),
  onCurrentSpace: z.boolean().nullable()
}));
var StateResult = z.object({
  appHandle: z.string().min(1).transform((value) => value),
  windowId: windowId.nullable(),
  focusedWindowId: windowId.nullable().optional(),
  snapshotId: z.string().min(1).transform((value) => value),
  tree: z.string(),
  windows: WindowsResult,
  truncated: z.boolean(),
  hasUnreadableElements: z.boolean().optional()
});
var ActionNamesResult = z.array(z.string());
var ActionSchemaResult = z.object({
  type: z.literal("object"),
  properties: z.object({ argument: z.record(z.string(), jsonValue) }).strict(),
  required: z.union([z.tuple([]), z.tuple([z.literal("argument")])]),
  additionalProperties: z.literal(false)
}).strict().transform((schema) => schema);
var NativeScreenshotResult = z.object({
  mimeType: z.literal("image/png"),
  data: imageBase64,
  pixelWidth: pixelDimension,
  pixelHeight: pixelDimension,
  windowId,
  bounds: bounds.extend({ width: z.number().positive(), height: z.number().positive() }),
  coordinateSpace: z.enum(["window-points", "window-pixels"])
});
var ScreenshotResult = NativeScreenshotResult.extend({
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  coordinateSpace: z.literal("screenshot-pixels")
});
var CapabilitiesResult = z.object({
  platform: z.string(),
  permissions: z.object({ accessibility: z.boolean(), screenRecording: z.boolean() }),
  /** Whether the provider supports application-level accessibility observations. */
  appLevelAccessibility: z.boolean(),
  /** Whether mouseMove, toggleMouse, click, drag, pressKey, and sendKeyEvent accept explicit system input. */
  systemInput: z.boolean().default(false),
  /** Scopes that support keyboard input. */
  keyboard: z.array(z.enum(["app", "window"])),
  sessionLocked: z.boolean().nullable(),
  methods: z.array(z.string()),
  coordinateSpace: z.literal("screenshot-pixels"),
  browser: z.literal(false)
});
var ActionResult = z.object({
  /** True when the provider successfully executed the operation; false when no applicable operation was found. */
  dispatched: z.boolean(),
  /** Sampled foreground change; omitted when the provider does not sample this action, null when a requested sample was unavailable. */
  foregroundChanged: z.boolean().nullable().optional()
});
var HoverResult = ActionResult.extend({
  hoverRoute: z.enum(["accessibility", "system-pointer", "window-message"]),
  systemPointerMoved: z.boolean()
});
var ShowResult = ActionResult.extend({ windowId: windowId.nullable(), foregroundChanged: z.boolean().nullable() });
var ApplicationIcon = z.string().max(65536).regex(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/);

// third_party/dsh-cua/packages/computer-use/cua/src/api.ts
function requestIssueMessage(issues, parent = []) {
  return [...new Set(issues.map((issue) => {
    const path = [...parent, ...issue.path];
    if (issue.code === "invalid_union") {
      const fewest = Math.min(...issue.errors.map((branch) => branch.length));
      return [...new Set(issue.errors.filter((branch) => branch.length === fewest).map((branch) => requestIssueMessage(branch, path)))].join(" or ");
    }
    const fields = path.slice(1);
    if (issue.code === "unrecognized_keys") {
      return `${issue.keys.map((key) => [...fields, key].join(".")).join(", ")}: not accepted for these arguments`;
    }
    return `${fields.join(".")}: ${issue.message}`;
  }))].join("; ");
}
function validatedCall(dispatch) {
  return (method, params, options) => {
    const request = Request.safeParse({ method, params });
    if (!request.success) throw new Error(`${method} ${requestIssueMessage(request.error.issues)}`);
    if (options) {
      const extra = Object.entries(options).filter(([key, value]) => value !== void 0 && !MouseMoveTargets.some((target) => Object.hasOwn(target.shape, key)));
      Object.assign(request.data.params, Object.fromEntries(extra));
    }
    return dispatch(request.data);
  };
}
function createCuaApi(dispatch) {
  const call = validatedCall(dispatch);
  const objects = createCuaObjects(call);
  const api = {
    async getCapabilities() {
      return CapabilitiesResult.parse(await call("getCapabilities", {}));
    },
    async listApps() {
      return NativeAppsResult.parse(await call("listApps", {})).map(({ id, name, bundleId, ...state }) => {
        const selector = id ?? (bundleId || (state.isRunning && state.pid !== void 0 ? String(state.pid) : name));
        return { id: selector, displayName: name, ...state };
      });
    },
    async findApps(query) {
      return AppsResult.parse(await call("findApps", { query }));
    },
    async getState() {
      return { apps: await api.listApps(), browsers: [] };
    },
    async getApp(selector) {
      const request = Request.safeParse({ method: "getApp", params: { selector } });
      if (!request.success) throw new Error(`getApp ${requestIssueMessage(request.error.issues)}`);
      const current = await api.getCapabilities();
      const { appHandle } = AppResult.parse(await call("getApp", { selector }));
      return objects.createCuaApp(appHandle, current);
    }
  };
  return api;
}
function createCuaObjects(call) {
  const observed = /* @__PURE__ */ new Map();
  function currentSnapshot(appHandle) {
    const current = observed.get(appHandle);
    if (current === void 0) throw new Error("Read getAccessibilityTree before using this surface");
    return current.snapshotId;
  }
  function coordinateParams(appHandle, windowId2) {
    const current = observed.get(appHandle);
    return current !== void 0 && (current.windowId === void 0 || current.windowId === windowId2) ? { snapshotId: current.snapshotId } : {};
  }
  function createCuaSurface(target, capabilities, paramsFor, requireAccessibility, requireKeyboard) {
    const scopedCall = (method, params, options) => call(method, paramsFor(params), options);
    const action = async (method, params, options) => ActionResult.parse(await scopedCall(method, params, options));
    function systemInputOptions(method, useSystemInput) {
      if (useSystemInput !== void 0 && !capabilities.systemInput) {
        throw new Error(`${method} useSystemInput: not accepted for these arguments`);
      }
      return { useSystemInput };
    }
    const elementParams = () => ({ snapshotId: currentSnapshot(target.appHandle) });
    const surface = {
      async show() {
        return ShowResult.parse(await scopedCall("show", {}));
      },
      async getAccessibilityTree(options) {
        requireAccessibility();
        observed.delete(target.appHandle);
        const state = StateResult.parse(await scopedCall("getState", {
          ...options?.maxElements === void 0 ? {} : { maxElements: options.maxElements },
          ...options?.maxDepth === void 0 ? {} : { maxDepth: options.maxDepth },
          ...options?.includeMenus === void 0 ? {} : { includeMenus: options.includeMenus },
          ...options?.details === void 0 ? {} : { details: options.details },
          ...options?.showDiff === void 0 ? {} : { showDiff: options.showDiff }
        }));
        if (state.appHandle !== target.appHandle || state.windowId !== (target.windowId ?? null)) {
          throw new Error("Native observation belongs to another application or window");
        }
        observed.set(target.appHandle, { snapshotId: state.snapshotId, windowId: target.windowId });
        return state.tree;
      },
      async listActions(elementId2) {
        requireAccessibility();
        return ActionNamesResult.parse(await scopedCall("listActions", { ...elementParams(), elementId: elementId2 }));
      },
      async getActionSchema(action2) {
        return ActionSchemaResult.parse(await call("getActionSchema", { action: action2 }));
      },
      async performAction(elementId2, name, argument) {
        requireAccessibility();
        return action("performAction", {
          ...elementParams(),
          elementId: elementId2,
          action: name,
          ...argument === void 0 ? {} : { argument }
        });
      },
      async invoke(elementId2) {
        requireAccessibility();
        return action("invoke", { ...elementParams(), elementId: elementId2 });
      },
      async setValue(elementId2, value) {
        requireAccessibility();
        return action("setValue", { ...elementParams(), elementId: elementId2, value });
      },
      async selectText(elementId2, text, options) {
        requireAccessibility();
        return action("selectText", {
          ...elementParams(),
          elementId: elementId2,
          text,
          ...options?.prefix === void 0 ? {} : { prefix: options.prefix },
          ...options?.suffix === void 0 ? {} : { suffix: options.suffix },
          ...options?.selectionType === void 0 ? {} : { selectionType: options.selectionType }
        });
      },
      async typeText(text) {
        requireKeyboard();
        return action("typeText", { text });
      },
      async paste(text, options) {
        requireKeyboard();
        return action("paste", {
          text,
          ...options?.format === void 0 ? {} : { format: options.format }
        });
      },
      async pressKey(key, modifiers = [], options) {
        requireKeyboard();
        return action("pressKey", { key, modifiers: [...modifiers] }, systemInputOptions("pressKey", options?.useSystemInput));
      },
      async sendKeyEvent(key, direction, options) {
        requireKeyboard();
        return action("sendKeyEvent", { key, direction }, systemInputOptions("sendKeyEvent", options?.useSystemInput));
      }
    };
    return { surface, call: scopedCall, action, elementParams, systemInputOptions };
  }
  function createCuaWindow(appHandle, windowId2, capabilities) {
    const base = createCuaSurface(
      { appHandle, windowId: windowId2 },
      capabilities,
      (params) => ({ ...params, appHandle, windowId: windowId2 }),
      () => void 0,
      () => {
        if (!capabilities.keyboard.includes("window")) {
          throw new Error("Window-scoped keyboard input is not supported on current platform.");
        }
      }
    );
    return {
      ...base.surface,
      windowId: windowId2,
      async getScreenshot() {
        const value = await base.call("screenshot", {});
        if (value === null || typeof value !== "object" || Array.isArray(value) || typeof value.attachmentId !== "string" || typeof value.path !== "string" || typeof value.width !== "number" || typeof value.height !== "number") {
          throw new Error("The CUA program binding must return an Image for screenshots");
        }
        return value;
      },
      async mouseMove(targetPoint, options) {
        base.systemInputOptions("mouseMove", options?.useSystemInput);
        const relative = options?.relative === void 0 ? {} : { relative: options.relative };
        if (typeof targetPoint === "string") {
          return HoverResult.parse(await base.call("mouseMove", { ...base.elementParams(), elementId: targetPoint, ...relative }, options));
        }
        const [x, y] = targetPoint;
        return HoverResult.parse(await base.call("mouseMove", { ...coordinateParams(appHandle, windowId2), x, y, ...relative }, options));
      },
      async toggleMouse(mouseButton, direction, options) {
        return ActionResult.parse(await base.call("toggleMouse", { mouseButton, direction }, base.systemInputOptions("toggleMouse", options?.useSystemInput)));
      },
      async click(targetPoint, options) {
        const mouseButton = options?.mouseButton ?? "left";
        const clickCount = options?.clickCount ?? 1;
        if (mouseButton !== "left" && clickCount !== 1) throw new Error("Only left double-click is supported");
        const modifiers = options?.modifiers === void 0 ? {} : { modifiers: [...options.modifiers] };
        const hold = options?.holdMs === void 0 ? {} : { holdMs: options.holdMs };
        const relative = options?.relative === void 0 ? {} : { relative: options.relative };
        if (typeof targetPoint === "string") {
          return base.action("click", {
            ...base.elementParams(),
            ...modifiers,
            ...hold,
            ...relative,
            elementId: targetPoint,
            ...mouseButton === "left" ? {} : { mouseButton },
            ...clickCount === 1 ? {} : { clickCount }
          }, base.systemInputOptions("click", options?.useSystemInput));
        }
        const [x, y] = targetPoint;
        return base.action("click", { ...coordinateParams(appHandle, windowId2), x, y, mouseButton, clickCount, ...modifiers, ...hold, ...relative }, base.systemInputOptions("click", options?.useSystemInput));
      },
      async scroll(options) {
        if (options.deltaLinesX === 0 && options.deltaLinesY === 0) throw new Error("At least one scroll delta must be nonzero");
        return base.action("scroll", {
          ...coordinateParams(appHandle, windowId2),
          x: options.x,
          y: options.y,
          deltaLinesX: options.deltaLinesX,
          deltaLinesY: options.deltaLinesY,
          ...options.relative === void 0 ? {} : { relative: options.relative }
        });
      },
      async drag(from, to, options) {
        return ActionResult.parse(await base.call("drag", {
          ...coordinateParams(appHandle, windowId2),
          fromX: from[0],
          fromY: from[1],
          toX: to[0],
          toY: to[1],
          ...options?.relative === void 0 ? {} : { relative: options.relative },
          ...options?.mouseButton === void 0 ? {} : { mouseButton: options.mouseButton },
          ...options?.modifiers === void 0 ? {} : { modifiers: [...options.modifiers] }
        }, base.systemInputOptions("drag", options?.useSystemInput)));
      }
    };
  }
  function createCuaApp(appHandle, capabilities) {
    const base = createCuaSurface({ appHandle }, capabilities, (params) => ({ ...params, appHandle }), () => {
      if (!capabilities.appLevelAccessibility) {
        throw new Error("Application-level accessibility is not supported on current platform; observe a window instead.");
      }
    }, () => {
      if (!capabilities.keyboard.includes("app")) {
        throw new Error("App-scoped keyboard input is not supported on current platform.");
      }
    });
    return {
      ...base.surface,
      appHandle,
      async launch() {
        return base.action("launchApp", {});
      },
      async activate() {
        return base.action("activate", {});
      },
      async getWindows() {
        return WindowsResult.parse(await base.call("listWindows", {}));
      },
      getWindow(windowId2) {
        const result = WindowsResult.element.shape.windowId.safeParse(windowId2);
        if (!result.success) return Promise.reject(new Error(`getWindow ${requestIssueMessage(result.error.issues, ["params", "windowId"])}`));
        return Promise.resolve(createCuaWindow(appHandle, result.data, capabilities));
      }
    };
  }
  return { createCuaApp };
}

// third_party/dsh-cua/packages/computer-use/cua/src/bridge.ts
function connectCua(getTool) {
  return createCuaApi((operation2) => getTool()(operation2));
}
export {
  connectCua
};
