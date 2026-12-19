import {createRequire as bridgeCreateRequire} from "node:module"; const require=bridgeCreateRequire(import.meta.url);

// third_party/dsh-tools/packages/subprocess/subprocess/src/control.ts
import { Socket } from "node:net";
var SUBPROCESS_CONTROL_FD = 7;
var SUBPROCESS_CONTROL_ENV = "DSH_SUBPROCESS_CONTROL";
function openInheritedControlChannel() {
  const marker = process.env[SUBPROCESS_CONTROL_ENV];
  Reflect.deleteProperty(process.env, SUBPROCESS_CONTROL_ENV);
  if (marker !== "pipe") throw new Error("subprocess control channel was not inherited");
  return new Socket({ fd: SUBPROCESS_CONTROL_FD, readable: true, writable: true, allowHalfOpen: true });
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/process.ts
import { AsyncLocalStorage as AsyncLocalStorage2 } from "node:async_hooks";
import { inspect as inspect3 } from "node:util";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/rpc.ts
import { Buffer as Buffer2 } from "node:buffer";
import { createBirpc } from "birpc";
var stringify = JSON.stringify;
var parse = JSON.parse;
var messageOf = (error) => error instanceof Error ? error.message : String(error);
function createProcessRpc(stream, maxMessageBytes, functions, eventNames, failure) {
  const fail = (error, kind) => {
    if (rpc.$closed) return;
    rpc.$close();
    failure(error, kind);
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
      if (stream.writableLength + Buffer2.byteLength(line) > maxMessageBytes) fail(new Error(`control output exceeds ${maxMessageBytes} queued bytes`), "protocol");
      else stream.write(line);
    },
    deserialize: (line) => {
      const message = parse(line);
      if (message.e) message.e = new Error(String(message.e.message));
      return message;
    },
    // Only own methods are callable, and none runs once the endpoint closes,
    // including calls that arrived in the same chunk as the closing message.
    resolver: (name, fn) => Object.hasOwn(functions, name) ? (...args) => rpc.$closed ? void 0 : fn.apply(functions, args) : void 0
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
        const line = Buffer2.concat(parts, size).toString("utf8");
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

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/bootstrap.ts
import { inspect, types } from "node:util";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/output-json.ts
var intrinsicReflectApply = Reflect.apply;
var intrinsicArrayIsArray = Array.isArray;
var IntrinsicBuffer = Buffer;
var intrinsicBufferByteLength = Reflect.get(Buffer, "byteLength");
var intrinsicObjectCreate = Object.create;
var intrinsicObjectDefineProperty = Object.defineProperty;
var intrinsicObjectKeys = Object.keys;
var intrinsicString = String;
var intrinsicStringCharCodeAt = Reflect.get(String.prototype, "charCodeAt");
var intrinsicStringCodePointAt = Reflect.get(String.prototype, "codePointAt");
var intrinsicStringSlice = Reflect.get(String.prototype, "slice");
function dataDescriptor(value) {
  const descriptor = intrinsicObjectCreate(null);
  descriptor.value = value;
  return descriptor;
}
function defineEnumerableDataProperty(target, key, value) {
  const descriptor = dataDescriptor(value);
  descriptor.enumerable = true;
  descriptor.configurable = true;
  descriptor.writable = true;
  intrinsicObjectDefineProperty(target, key, descriptor);
}
function byteLength(text) {
  return intrinsicReflectApply(intrinsicBufferByteLength, IntrinsicBuffer, [text, "utf8"]);
}
function append(target, value) {
  defineEnumerableDataProperty(target, target.length, value);
}
function takeLast(target) {
  if (target.length === 0) return void 0;
  const index = target.length - 1;
  const value = target[index];
  intrinsicObjectDefineProperty(target, "length", dataDescriptor(index));
  return value;
}
function characterAt(text, index) {
  const codePoint = intrinsicReflectApply(intrinsicStringCodePointAt, text, [index]);
  const width = codePoint > 65535 ? 2 : 1;
  return intrinsicReflectApply(intrinsicStringSlice, text, [index, index + width]);
}
function serializedCharacterBytes(character) {
  if (character.length === 2) return 4;
  if (character === '"' || character === "\\") return 2;
  const code = intrinsicReflectApply(intrinsicStringCharCodeAt, character, [0]);
  if (code >= 55296 && code <= 57343) return 6;
  if (code < 32) return code === 8 || code === 9 || code === 10 || code === 12 || code === 13 ? 2 : 6;
  return byteLength(character);
}
function jsonStringBytesUpTo(text, maxBytes) {
  if (maxBytes < 2) return void 0;
  let bytes = 2;
  for (let index = 0; index < text.length; ) {
    const character = characterAt(text, index);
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
  for (let task = takeLast(tasks); task !== void 0; task = takeLast(tasks)) {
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
      } else if (intrinsicArrayIsArray(current)) {
        if (!add(2)) return void 0;
        if (current.length > 0) append(tasks, { kind: "array", value: current, index: 0 });
      } else {
        if (!add(2)) return void 0;
        const keys = intrinsicObjectKeys(current);
        if (keys.length > 0) append(tasks, { kind: "object", value: current, keys, index: 0 });
      }
      continue;
    }
    if (task.index > 0 && !add(1)) return void 0;
    if (task.kind === "array") {
      const item2 = task.value[task.index];
      if (item2 === void 0) return void 0;
      if (task.index + 1 < task.value.length) append(tasks, { ...task, index: task.index + 1 });
      append(tasks, { kind: "value", value: item2 });
      continue;
    }
    const key = task.keys[task.index];
    if (key === void 0) return void 0;
    const keyBytes = jsonStringBytesUpTo(key, maxBytes - bytes);
    if (keyBytes === void 0) return void 0;
    if (!add(keyBytes + 1)) return void 0;
    const item = task.value[key];
    if (item === void 0) return void 0;
    if (task.index + 1 < task.keys.length) append(tasks, { ...task, index: task.index + 1 });
    append(tasks, { kind: "value", value: item });
  }
  return bytes;
}
function truncateJsonStringBytes(text, maxBytes) {
  if (maxBytes < 2) return "";
  let bytes = 2;
  let end = 0;
  for (let index = 0; index < text.length; ) {
    const character = characterAt(text, index);
    const cost = serializedCharacterBytes(character);
    if (bytes + cost > maxBytes) break;
    bytes += cost;
    end += character.length;
    index += character.length;
  }
  return end === text.length ? text : intrinsicReflectApply(intrinsicStringSlice, text, [0, end]);
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/json-wire.ts
var intrinsicFunctionToString = Reflect.get(Function.prototype, "toString");
var intrinsicReflectApply2 = Reflect.get(Reflect, "apply");
var IntrinsicError = Error;
var IntrinsicSet = Set;
var intrinsicArrayIsArray2 = Array.isArray;
var intrinsicArrayPrototype = Array.prototype;
var intrinsicNumberIsFinite = Number.isFinite;
var intrinsicNumberIsSafeInteger = Number.isSafeInteger;
var intrinsicObjectCreate2 = Object.create;
var intrinsicObjectDefineProperty2 = Object.defineProperty;
var intrinsicObjectGetOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var intrinsicObjectGetPrototypeOf = Object.getPrototypeOf;
var intrinsicObjectHasOwn = Object.hasOwn;
var intrinsicObjectIs = Object.is;
var intrinsicObjectKeys2 = Object.keys;
var intrinsicObjectPrototype = Object.prototype;
var intrinsicObjectPropertyIsEnumerable = Reflect.get(intrinsicObjectPrototype, "propertyIsEnumerable");
var intrinsicReflectOwnKeys = Reflect.ownKeys;
var intrinsicSetAdd = Reflect.get(Set.prototype, "add");
var intrinsicSetDelete = Reflect.get(Set.prototype, "delete");
var intrinsicSetHas = Reflect.get(Set.prototype, "has");
function dataDescriptor2(value) {
  const descriptor = intrinsicObjectCreate2(null);
  descriptor.value = value;
  return descriptor;
}
function defineEnumerableDataProperty2(target, key, value) {
  const descriptor = dataDescriptor2(value);
  descriptor.enumerable = true;
  descriptor.configurable = true;
  descriptor.writable = true;
  intrinsicObjectDefineProperty2(target, key, descriptor);
}
function append2(target, value) {
  defineEnumerableDataProperty2(target, target.length, value);
}
function takeLast2(target) {
  if (target.length === 0) return void 0;
  const index = target.length - 1;
  const value = target[index];
  intrinsicObjectDefineProperty2(target, "length", dataDescriptor2(index));
  return value;
}
function setHas(target, value) {
  return intrinsicReflectApply2(intrinsicSetHas, target, [value]);
}
function setAdd(target, value) {
  intrinsicReflectApply2(intrinsicSetAdd, target, [value]);
}
function setDelete(target, value) {
  intrinsicReflectApply2(intrinsicSetDelete, target, [value]);
}
function hasIntrinsicConstructor(prototype, name) {
  const descriptor = intrinsicObjectGetOwnPropertyDescriptor(prototype, "constructor");
  const constructor = descriptor?.value;
  if (typeof constructor !== "function") return false;
  try {
    return constructor.name === name && constructor.prototype === prototype && intrinsicReflectApply2(intrinsicFunctionToString, constructor, []) === `function ${name}() { [native code] }`;
  } catch {
    return false;
  }
}
function isForeignIntrinsicObjectPrototype(value) {
  return intrinsicObjectGetPrototypeOf(value) === null && hasIntrinsicConstructor(value, "Object");
}
function hasPlainArrayPrototype(value) {
  const prototype = intrinsicObjectGetPrototypeOf(value);
  if (prototype === intrinsicArrayPrototype) return true;
  if (!intrinsicArrayIsArray2(prototype) || !hasIntrinsicConstructor(prototype, "Array")) return false;
  const objectPrototype = intrinsicObjectGetPrototypeOf(prototype);
  return typeof objectPrototype === "object" && objectPrototype !== null && isForeignIntrinsicObjectPrototype(objectPrototype);
}
function hasPlainObjectPrototype(value) {
  const prototype = intrinsicObjectGetPrototypeOf(value);
  return prototype === null || prototype === intrinsicObjectPrototype || typeof prototype === "object" && isForeignIntrinsicObjectPrototype(prototype);
}
function enumerableStringKeys(value) {
  const keys = intrinsicReflectOwnKeys(value);
  for (let index = 0; index < keys.length; index++) {
    const key = keys[index];
    if (typeof key !== "string" || !intrinsicReflectApply2(intrinsicObjectPropertyIsEnumerable, value, [key])) return void 0;
  }
  return keys;
}
function snapshotPtcJsonValue(value, isImage) {
  const active = new IntrinsicSet();
  let root;
  const assign = (destination, item) => {
    if (destination.kind === "root") {
      root = item;
    } else if (destination.kind === "array") {
      defineEnumerableDataProperty2(destination.target, destination.index, item);
    } else {
      defineEnumerableDataProperty2(destination.target, destination.key, item);
    }
  };
  const tasks = [{ kind: "visit", value, destination: { kind: "root" } }];
  for (let task = takeLast2(tasks); task !== void 0; task = takeLast2(tasks)) {
    if (task.kind === "leave") {
      setDelete(active, task.source);
      continue;
    }
    if (task.kind === "array-item") {
      if (!intrinsicObjectHasOwn(task.source, task.index)) return void 0;
      append2(tasks, {
        kind: "visit",
        value: task.source[task.index],
        destination: { kind: "array", target: task.target, index: task.index }
      });
      continue;
    }
    if (task.kind === "object-property") {
      append2(tasks, {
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
    if (setHas(active, candidate)) return void 0;
    if (intrinsicArrayIsArray2(candidate)) {
      if (!hasPlainArrayPrototype(candidate)) return void 0;
      const length = candidate.length;
      if (intrinsicReflectOwnKeys(candidate).length !== length + 1) return void 0;
      const target2 = [];
      assign(task.destination, target2);
      setAdd(active, candidate);
      append2(tasks, { kind: "leave", source: candidate });
      for (let index = length - 1; index >= 0; index--) {
        append2(tasks, { kind: "array-item", source: candidate, index, target: target2 });
      }
      continue;
    }
    if (!hasPlainObjectPrototype(candidate)) return void 0;
    const keys = enumerableStringKeys(candidate);
    if (keys === void 0) return void 0;
    const target = {};
    assign(task.destination, target);
    setAdd(active, candidate);
    append2(tasks, { kind: "leave", source: candidate });
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) return void 0;
      append2(tasks, { kind: "object-property", source: candidate, key, target });
    }
  }
  return root;
}
function encodePtcJsonWire(value, image) {
  const wire = [];
  const pending = [value];
  for (let current = takeLast2(pending); current !== void 0; current = takeLast2(pending)) {
    const imageToken = current !== null && typeof current === "object" ? image?.(current) : void 0;
    if (imageToken !== void 0) {
      append2(wire, imageToken);
      continue;
    }
    if (current === null || typeof current === "boolean" || typeof current === "number" || typeof current === "string") {
      append2(wire, current);
      continue;
    }
    if (intrinsicArrayIsArray2(current)) {
      append2(wire, { kind: "array", length: current.length });
      for (let index = current.length - 1; index >= 0; index--) {
        const item = current[index];
        if (item === void 0) throw new IntrinsicError("cannot encode a sparse JSON array");
        append2(pending, item);
      }
      continue;
    }
    const keys = intrinsicObjectKeys2(current);
    append2(wire, { kind: "object", keys });
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) throw new IntrinsicError("cannot encode a missing JSON object key");
      const item = current[key];
      if (item === void 0) throw new IntrinsicError("cannot encode an undefined JSON object property");
      append2(pending, item);
    }
  }
  return wire;
}
function isDenseArray(value) {
  if (!hasPlainArrayPrototype(value) || intrinsicReflectOwnKeys(value).length !== value.length + 1) return false;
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
  if (intrinsicArrayIsArray2(value) || !hasPlainObjectPrototype(value)) return void 0;
  const keys = enumerableStringKeys(value);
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
    if (!intrinsicArrayIsArray2(objectKeys) || !isDenseArray(objectKeys)) return void 0;
    const unique = new IntrinsicSet();
    const normalizedKeys = [];
    const objectKeyValues = objectKeys;
    for (let index = 0; index < objectKeyValues.length; index++) {
      const key = objectKeyValues[index];
      if (typeof key !== "string" || setHas(unique, key)) return void 0;
      setAdd(unique, key);
      append2(normalizedKeys, key);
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
function decodePtcJsonWire(input, image) {
  try {
    if (!intrinsicArrayIsArray2(input) || !isDenseArray(input) || input.length === 0) return void 0;
    const wire = input;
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
        append2(parent.target, value);
      } else {
        const key = parent.keys[parent.index];
        if (key === void 0) return false;
        defineEnumerableDataProperty2(parent.target, key, value);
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
          const target = [];
          value = target;
          if (marker.length > 0) frame = { kind: "array", target, length: marker.length, index: 0 };
        } else if (marker.kind === "object") {
          if (marker.keys.length > remainingTokens) return void 0;
          const target = {};
          value = target;
          if (marker.keys.length > 0) frame = { kind: "object", target, keys: marker.keys, index: 0 };
        } else {
          if (image === void 0) return void 0;
          value = image(marker);
        }
      }
      if (!attach(value)) return void 0;
      if (frame) append2(frames, frame);
      while (frames.length > 0) {
        const current = frames[frames.length - 1];
        if (current === void 0) break;
        if (current.index < (current.kind === "array" ? current.length : current.keys.length)) break;
        takeLast2(frames);
      }
    }
    return frames.length === 0 ? root : void 0;
  } catch {
    return void 0;
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/bootstrap.ts
var CapturedError = Error;
var { isNativeError, isProxy } = types;
var {
  create: capturedObjectCreate,
  defineProperty: capturedObjectDefineProperty,
  getOwnPropertyDescriptor: capturedObjectGetOwnPropertyDescriptor,
  getPrototypeOf: capturedObjectGetPrototypeOf,
  is: capturedObjectIs
} = Object;
var capturedOwnKeys = Reflect.ownKeys;
function matchesInspection(value, snapshot, images) {
  const pending = [[value, snapshot]];
  let size = 1;
  while (size > 0) {
    const pair = pending[--size];
    const current = pair[0];
    const original = pair[1];
    if (capturedObjectIs(current, original)) continue;
    if (current === null || typeof current !== "object" || original === null || typeof original !== "object" || isProxy(current) || images.get(original) !== void 0 || capturedObjectGetPrototypeOf(current) !== capturedObjectGetPrototypeOf(original)) return false;
    const keys = capturedOwnKeys(current);
    if (keys.length !== capturedOwnKeys(original).length) return false;
    for (let index = 0; index < keys.length; index++) {
      const key = keys[index];
      const actual = capturedObjectGetOwnPropertyDescriptor(current, key);
      const expected = capturedObjectGetOwnPropertyDescriptor(original, key);
      if (!expected || !("value" in actual) || actual.enumerable !== expected.enumerable) return false;
      const slot = capturedObjectCreate(null);
      slot.value = [actual.value, expected.value];
      slot.configurable = true;
      capturedObjectDefineProperty(pending, size++, slot);
    }
  }
  return true;
}
function defineBindingErrorField(error, key, value) {
  const attributes = capturedObjectCreate(null);
  attributes.enumerable = true;
  attributes.value = value;
  capturedObjectDefineProperty(error, key, attributes);
}
var LogBuffer = class {
  bytes = 2;
  // JSON serialization of the empty logs array: []
  entries = 0;
  truncated = false;
  // Explicit fields, not constructor parameter properties: this module loads
  // under Node's native strip-only mode, which rejects non-erasable syntax —
  // and parameter properties are non-erasable.
  sink;
  onLimit;
  maxBytes;
  constructor(maxBytes, sink, onLimit = () => {
  }) {
    this.maxBytes = maxBytes;
    this.sink = sink;
    this.onLimit = onLimit;
  }
  /**
   * Emit text to the sink, charging it against the budget (drops + marks once exhausted).
   * @param text - the captured text to deliver.
   */
  push(text) {
    if (this.truncated) return;
    const separatorBytes = this.entries > 0 ? 1 : 0;
    const availableBytes = this.maxBytes - this.bytes - separatorBytes;
    const stringBytes = jsonStringBytesUpTo(text, availableBytes);
    if (stringBytes === void 0) {
      this.truncated = true;
      const prefix = truncateJsonStringBytes(text, availableBytes);
      if (prefix.length > 0) {
        const prefixBytes = jsonStringBytesUpTo(prefix, availableBytes);
        if (prefixBytes === void 0) throw new CapturedError("program output ledger produced an oversized log prefix");
        this.bytes += prefixBytes + separatorBytes;
        this.entries += 1;
        this.sink(prefix);
      }
      this.onLimit();
      return;
    }
    this.bytes += stringBytes + separatorBytes;
    this.entries += 1;
    this.sink(text);
  }
  /** Discard further output after the host exhausts the combined text and image budget. */
  discard() {
    this.truncated = true;
  }
  /** Whether captured text has exceeded the shared output budget. */
  get overflowed() {
    return this.truncated;
  }
};
function makeInspect(logs, images, emitImage, inspections) {
  const collectors = /* @__PURE__ */ new Map();
  const programInspect = (...args) => {
    const pending = [];
    const flush = () => {
      if (pending.length === 0) return;
      logs.push(pending.join(" ") + "\n");
      pending.length = 0;
    };
    for (const arg of args) {
      if (logs.overflowed) break;
      const inspection = arg !== null && typeof arg === "object" ? inspections?.get(arg) : void 0;
      if (inspection !== void 0 && matchesInspection(arg, inspection.snapshot, images)) {
        flush();
        if (inspection.text.length > 0) logs.push(inspection.text.endsWith("\n") ? inspection.text : inspection.text + "\n");
        continue;
      }
      const directImage = arg !== null && typeof arg === "object" ? images.get(arg) : void 0;
      if (directImage !== void 0) {
        flush();
        emitImage(directImage);
        continue;
      }
      const nested = [];
      const collector = /* @__PURE__ */ Symbol();
      const options = {
        depth: null,
        maxArrayLength: null,
        maxStringLength: null,
        ptcImageCollector: collector
      };
      collectors.set(collector, nested);
      try {
        pending.push(typeof arg === "string" ? arg : inspect(arg, options));
      } catch (error) {
        flush();
        throw error;
      } finally {
        collectors.delete(collector);
      }
      if (nested.length === 0) continue;
      flush();
      for (const id of nested) emitImage(id);
    }
    flush();
    if (args.length === 0) logs.push("\n");
  };
  return {
    inspect: programInspect,
    collectImage(image, options) {
      const id = images.get(image);
      if (id !== void 0 && options.ptcImageCollector !== void 0) collectors.get(options.ptcImageCollector)?.push(id);
    }
  };
}
function captureStreamWrites(logs, stream) {
  const original = stream.write;
  stream.write = (chunk, ...rest) => {
    logs.push(typeof chunk === "string" ? chunk : String(chunk));
    const callback = [rest[0], rest[1]].find(
      (arg) => typeof arg === "function"
    );
    if (callback) queueMicrotask(() => {
      callback(null);
    });
    return true;
  };
  return () => {
    stream.write = original;
  };
}
function prepareCompletion(value, availableBytes, maxOutputBytes = availableBytes) {
  if (value === void 0) return {};
  let snapshot;
  try {
    snapshot = snapshotPtcJsonValue(value);
  } catch {
    snapshot = void 0;
  }
  if (snapshot === void 0) {
    return prepareFailure(
      "invalid-output",
      "program completion must be lossless JSON",
      availableBytes
    );
  }
  if (jsonValueBytesUpTo(snapshot, availableBytes) === void 0) {
    return { error: { kind: "output-limit", message: `completion value exceeded ${maxOutputBytes} bytes` } };
  }
  return { value: encodePtcJsonWire(snapshot) };
}
function prepareFailure(kind, message, availableBytes) {
  const retained = truncateJsonStringBytes(message, availableBytes);
  return { error: { kind, message: retained }, ...retained !== message ? { outputTruncated: true } : {} };
}
function prepareException(error, availableBytes) {
  let message;
  try {
    const detail = isNativeError(error) ? error.stack ?? error.message : error;
    message = typeof detail === "string" ? detail : String(detail);
  } catch {
    message = "program threw an unrenderable value";
  }
  return prepareFailure("exception", message, availableBytes);
}
function makeBindingErrorClass(descriptor) {
  return class BindingCallError extends CapturedError {
    constructor(memberName, message) {
      super(message);
      defineBindingErrorField(this, "name", descriptor.name);
      defineBindingErrorField(this, descriptor.memberNameProperty, memberName);
    }
  };
}
function bindingFailure(errorClass, memberName, message) {
  return errorClass ? new errorClass(memberName, message) : new CapturedError(message);
}
function makeNamespaces(data, host, errorClasses, inspections, decodeImage, isImage) {
  return data.namespaces.map(({ global, names }) => {
    const namespace = /* @__PURE__ */ Object.create(null);
    for (const name of names) {
      Object.defineProperty(namespace, name, {
        enumerable: true,
        value: async (args) => {
          const errorClass = errorClasses.get(global);
          try {
            let detached;
            try {
              detached = snapshotPtcJsonValue(args);
            } catch {
              detached = void 0;
            }
            if (detached === void 0) throw new CapturedError("binding arguments must be lossless JSON");
            const resolution = await host.invoke(global, name, encodePtcJsonWire(detached));
            if (resolution === null || typeof resolution !== "object" || Array.isArray(resolution) || !("value" in resolution)) {
              throw new CapturedError("binding resolution must be lossless JSON");
            }
            const inspection = "inspection" in resolution ? resolution.inspection : void 0;
            if (inspection !== void 0 && typeof inspection !== "string") throw new CapturedError("binding resolution must be lossless JSON");
            const result = decodePtcJsonWire(resolution.value, decodeImage);
            if (result === void 0) throw new CapturedError("binding resolution must be lossless JSON");
            if (inspection !== void 0) {
              if (result === null || typeof result !== "object") throw new CapturedError("binding inspection requires an object or array");
              const snapshot = snapshotPtcJsonValue(result, isImage);
              if (snapshot === void 0) throw new CapturedError("binding inspection requires lossless JSON data");
              inspections.set(result, { snapshot, text: inspection });
            }
            return result;
          } catch (error) {
            throw bindingFailure(errorClass, name, error instanceof CapturedError ? error.message : String(error));
          }
        }
      });
    }
    return namespace;
  });
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/environment.ts
import { syncBuiltinESMExports } from "node:module";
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
function filterRuntimeWarnings(state) {
  if (state.emitWarning !== void 0) state.emitWarning = withoutRuntimeWarning(state.emitWarning);
}
function clearProgramEnvironment(state) {
  for (const key of Object.keys(state.env)) {
    if (!STARTUP_ENVIRONMENT_NAMES.has(key.toUpperCase())) Reflect.deleteProperty(state.env, key);
  }
  state.env = /* @__PURE__ */ Object.create(null);
  syncBuiltinESMExports();
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/async-function.ts
import { resolve } from "node:path";
import { compileFunction, constants } from "node:vm";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/imports/module-hooks.ts
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import * as module from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/node-api-policy.ts
import { createContext, Script } from "node:vm";
var SAFE_TIMER_GLOBALS = ["setTimeout", "clearTimeout", "setInterval", "clearInterval"];
var SAFE_TIMER_SET = new Set(SAFE_TIMER_GLOBALS);
function disabledImportError(specifier) {
  return (
    /* plain-error: guest-visible VM runtime error inside isolated worker process. */
    new Error(`Module loading (import) is disabled when disableNodeApi is enabled (${specifier}); use the supplied bindings instead.`)
  );
}
function populateContextGlobals(target, realm, disableNodeApi) {
  if (disableNodeApi) {
    for (const key of SAFE_TIMER_GLOBALS) {
      Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(globalThis, key));
    }
    return;
  }
  for (const key of Reflect.ownKeys(globalThis)) {
    if (key === "global" || Object.hasOwn(realm, key)) continue;
    Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(globalThis, key));
  }
  target.global = realm;
}
function stripReplNodeGlobals(context) {
  const baseline = new Script("globalThis").runInContext(createContext(/* @__PURE__ */ Object.create(null)));
  for (const key of Reflect.ownKeys(context)) {
    if (Object.hasOwn(baseline, key) || SAFE_TIMER_SET.has(key)) continue;
    Reflect.deleteProperty(context, key);
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/imports/evaluation-ended.ts
var ImportEvaluationEndedError = class extends Error {
  /** Whether a later evaluation can reuse this process after the cancelled import. */
  retainsState;
  constructor(retainsState, pending = false) {
    super(pending ? "PTC evaluation ended before its import completed" : "PTC evaluation has ended; import modules from a new run_code evaluation");
    this.retainsState = retainsState;
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/imports/module-hooks.ts
function assertNever(value) {
  throw new Error(`Unsupported PTC import decision: ${String(value)}`);
}
var ModuleHooksImportLoader = class {
  identity = randomUUID();
  bridgeName = `dsh.ptc.imports.${this.identity}`;
  bridgeKey = Symbol.for(this.bridgeName);
  hooks;
  programs = /* @__PURE__ */ new Map();
  replPrograms = /* @__PURE__ */ new Map();
  scope = new AsyncLocalStorage();
  sources = /* @__PURE__ */ new Map();
  bindings = /* @__PURE__ */ new Map();
  modules = /* @__PURE__ */ new WeakMap();
  sequence = 0;
  closed = false;
  disableNodeApi;
  /**
   * Install synchronous hooks for this evaluator's programs only.
   * @param handler - Runner-local decisions; returning a Promise rejects the import.
   * @param disableNodeApi - When true, reject all imports not satisfied by `handler` as a module.
   */
  constructor(handler = () => ({ type: "default" }), disableNodeApi = false) {
    this.disableNodeApi = disableNodeApi;
    this.hooks = module.registerHooks({
      resolve: (specifier, context, nextResolve) => {
        const filename = this.programs.get(context.parentURL) ?? (this.scope.getStore() ? this.replPrograms.get(context.parentURL) : void 0);
        if (filename === void 0) return nextResolve(specifier, context);
        let result;
        try {
          result = handler({ specifier, referrer: filename, attributes: context.importAttributes });
        } catch (error) {
          if (error instanceof ImportEvaluationEndedError && !error.retainsState) {
            return { url: "data:text/javascript,await new Promise(() => {})", shortCircuit: true };
          }
          throw error;
        }
        if ("then" in result) {
          void result.catch(() => {
          });
          throw new Error("Native PTC imports require a synchronous importHandler");
        }
        switch (result.type) {
          case "module":
            return { url: this.moduleUrl(result.exports), importAttributes: {}, shortCircuit: true };
          case "redirect":
            specifier = result.specifier;
            if (this.disableNodeApi) throw disabledImportError(specifier);
            break;
          case "default":
            if (this.disableNodeApi) throw disabledImportError(specifier);
            break;
          /* v8 ignore next -- The runner supplies the closed ProgramImportResult union. */
          default:
            return assertNever(result);
        }
        return nextResolve(specifier, { ...context, parentURL: pathToFileURL(filename).href });
      },
      load: (url, context, nextLoad) => {
        const source = this.sources.get(url);
        this.sources.delete(url);
        return source === void 0 ? nextLoad(url, context) : { format: "module", source, shortCircuit: true };
      }
    });
    const bridge = Object.freeze({ get: (url) => {
      const exports = this.bindings.get(url);
      this.bindings.delete(url);
      return exports;
    } });
    Object.defineProperty(globalThis, this.bridgeKey, { value: bridge, configurable: true });
  }
  /**
   * Register an AsyncFunction import parent owned by this evaluator.
   * @param filename - Absolute program filename, captured before its evaluation.
   * @returns Unique program URL for the native compiler and constructor source URL.
   */
  forFile(filename) {
    const url = `${pathToFileURL(filename).href}?${this.identity}`;
    this.programs.set(url, filename);
    return url;
  }
  /**
   * Attribute Node REPL imports to this evaluator, including asynchronous callbacks.
   * @param filename - Absolute program filename for the evaluation's working directory.
   * @param evaluate - Start the REPL evaluation while its import scope is active.
   */
  runRepl(filename, evaluate) {
    if (this.closed) throw new Error("PTC evaluator is closed");
    this.replPrograms.set(pathToFileURL(join(dirname(filename), "repl")).href, filename);
    this.scope.run(true, evaluate);
  }
  /** Deregister hooks and remove the export bridge; Node retains loaded ESM namespaces until process exit. */
  close() {
    this.closed = true;
    this.hooks.deregister();
    Reflect.deleteProperty(globalThis, this.bridgeKey);
    this.programs.clear();
    this.replPrograms.clear();
    this.scope.disable();
    this.sources.clear();
    this.bindings.clear();
    this.modules = /* @__PURE__ */ new WeakMap();
  }
  moduleUrl(exports) {
    const existing = this.modules.get(exports);
    if (existing !== void 0) return existing;
    const url = `dsh-ptc-module:${this.identity}/${++this.sequence}`;
    const declarations = Object.keys(exports).map((name, index) => `const value${index} = bindings[${JSON.stringify(name)}]; export { value${index} as ${JSON.stringify(name)} };`);
    const lookup = `globalThis[Symbol.for(${JSON.stringify(this.bridgeName)})].get(${JSON.stringify(url)})`;
    this.sources.set(url, `const bindings = ${lookup};
${declarations.join("\n")}`);
    this.bindings.set(url, exports);
    this.modules.set(exports, url);
    return url;
  }
};

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/async-function.ts
function createAsyncFunctionEvaluator(options) {
  const globals = /* @__PURE__ */ Object.create(null);
  const imports = options.importHandler === void 0 ? void 0 : new ModuleHooksImportLoader(options.importHandler);
  let closed = false;
  return {
    globals,
    evaluate(code, finish) {
      if (closed) throw new Error("PTC evaluator is closed");
      const AsyncFunction = (async () => {
      }).constructor;
      const body = `'use strict';
${code}`;
      let fn;
      if (imports === void 0) fn = new AsyncFunction(...Object.keys(globals), body);
      else {
        const sourceUrl = imports.forFile(resolve(process.cwd(), "ptc-program.js"));
        const factory = compileFunction("return new (async () => {}).constructor(...args)", ["args"], {
          filename: sourceUrl,
          importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER
        });
        fn = factory([...Object.keys(globals), `${body}
//# sourceURL=${sourceUrl}`]);
      }
      void fn(...Object.values(globals)).then(
        (value) => {
          finish({ ok: true, value });
        },
        (error) => {
          finish({ ok: false, error });
        }
      );
    },
    close() {
      closed = true;
      imports?.close();
    }
  };
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/repl.ts
import { start } from "node:repl";
import { resolve as resolve2 } from "node:path";
import { PassThrough, Writable } from "node:stream";
function createReplEvaluator(options) {
  const imports = options.importHandler || options.disableNodeApi ? new ModuleHooksImportLoader(options.importHandler, options.disableNodeApi) : void 0;
  const input = new PassThrough();
  const output = new Writable({ write(chunk, _encoding, callback) {
    const message = chunk.toString().trim();
    if (message) options.reportError(message);
    callback();
  } });
  const repl = start({ input, output, terminal: false, prompt: "", useGlobal: false, ignoreUndefined: true });
  if (options.disableNodeApi) stripReplNodeGlobals(repl.context);
  for (const name of ["_", "_error"]) {
    Object.defineProperty(repl.context, name, { configurable: true, enumerable: true, writable: true, value: void 0 });
  }
  return {
    globals: repl.context,
    evaluate(code, finish) {
      const program = code.trimStart().startsWith("{") ? `;${code}` : code;
      const evaluate = () => {
        repl.eval(`${program}
`, repl.context, "ptc-repl", (error, value) => {
          finish(error ? { ok: false, error } : { ok: true, value });
        });
      };
      if (imports === void 0) evaluate();
      else imports.runRepl(resolve2(process.cwd(), "ptc-program.js"), evaluate);
    },
    close() {
      imports?.close();
      repl.close();
      input.destroy();
      output.destroy();
    }
  };
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/scoped-repl-evaluator.ts
import { resolve as resolve3 } from "node:path";
import { inspect as inspect2, types as types3 } from "node:util";
import { constants as constants3, createContext as createContext2, Script as Script3 } from "node:vm";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/imports/vm-modules.ts
import * as vm from "node:vm";
import { readFile } from "node:fs/promises";
import { dirname as dirname2, extname } from "node:path";
import { fileURLToPath, pathToFileURL as pathToFileURL2 } from "node:url";
import { types as types2 } from "node:util";
import { registerHooks as registerHooks2 } from "node:module";
function assertNever2(value) {
  throw new Error(`Unsupported PTC import decision: ${String(value)}`);
}
var SourceModule = vm.SourceTextModule;
var VmModuleImportLoader = class {
  modules = /* @__PURE__ */ new WeakMap();
  files = /* @__PURE__ */ new Map();
  handler;
  context;
  disableNodeApi;
  closed = false;
  // Keep resolved URLs on Node's loader even when this file's importer transforms import().
  nativeImport = vm.compileFunction("return import(url, { with: attributes })", ["url", "attributes"], {
    importModuleDynamically: vm.constants.USE_MAIN_CONTEXT_DEFAULT_LOADER
  });
  /**
   * Own module instances for one evaluator's runner-local handler.
   * @param context - Script context receiving the imported modules.
   * @param handler - Runner-local import decisions.
   * @param disableNodeApi - When true, reject all imports not satisfied by `handler` as a module.
   */
  constructor(context, handler = () => ({ type: "default" }), disableNodeApi = false) {
    this.handler = handler;
    this.context = context;
    this.disableNodeApi = disableNodeApi;
    if (typeof vm.SyntheticModule !== "function") {
      throw new Error("PTC importHandler requires the runner to start with --experimental-vm-modules");
    }
  }
  /**
   * Bind import resolution to the filename used to compile a program.
   * @param filename - Absolute program filename, captured before its evaluation.
   * @returns Callback implementing the runner's import handler.
   */
  forFile(filename) {
    return this.callback(pathToFileURL2(filename).href);
  }
  /** Reject further handler calls and release cached modules; imported values remain usable. */
  close() {
    this.closed = true;
    this.modules = /* @__PURE__ */ new WeakMap();
    this.files.clear();
  }
  assertOpen(late = false) {
    if (this.closed) throw new Error(late ? "PTC evaluator closed before its import completed" : "PTC evaluator is closed");
  }
  callback(referrer) {
    const load = async (specifier, _referrer, attributes, phase = "evaluation") => {
      const record = await this.request(specifier, referrer, attributes, phase);
      this.assertOpen(true);
      if ("namespace" in record) return record.namespace;
      await this.link(record, /* @__PURE__ */ new Set());
      this.assertOpen(true);
      if (record.module instanceof SourceModule && record.module.status === "unlinked") record.module.instantiate();
      await record.module.evaluate();
      this.assertOpen(true);
      return record.module;
    };
    return load;
  }
  async request(specifier, referrer, attributes, phase, staticImport = false) {
    this.assertOpen();
    if (phase !== "evaluation") throw new Error("PTC importHandler supports evaluation-phase imports only");
    let result;
    try {
      result = await this.handler({ specifier, referrer: fileURLToPath(referrer), attributes });
    } catch (error) {
      if (error instanceof ImportEvaluationEndedError && !error.retainsState) return new Promise(() => {
      });
      throw error;
    }
    this.assertOpen(true);
    switch (result.type) {
      case "module":
        return this.module(result.exports);
      case "redirect":
        specifier = result.specifier;
        if (this.disableNodeApi) throw disabledImportError(specifier);
        break;
      case "default":
        if (this.disableNodeApi) throw disabledImportError(specifier);
        break;
      /* v8 ignore next -- The runner supplies the closed ProgramImportResult union. */
      default:
        return assertNever2(result);
    }
    const resolved = resolveImport(specifier, referrer);
    const url = new URL(resolved.url);
    if (isSourceModule(url, resolved.format)) {
      if (Object.keys(attributes).length) throw new TypeError(`PTC ESM imports do not accept import attributes: ${url.href}`);
      return this.file(url);
    }
    if (staticImport) {
      const source = `import * as namespace from ${JSON.stringify(url.href)} with ${JSON.stringify(attributes)}; export { namespace }`;
      const loaded = await this.nativeImport(`data:text/javascript,${encodeURIComponent(source)}`, {});
      this.assertOpen(true);
      return { namespace: loaded.namespace };
    }
    const value = await this.nativeImport(url.href, attributes);
    this.assertOpen(true);
    if (types2.isModuleNamespaceObject(value)) return { namespace: value };
    return this.module({ then(resolve5) {
      resolve5(value);
    } });
  }
  async file(url) {
    let pending = this.files.get(url.href);
    if (!pending) {
      pending = this.sourceModule(url);
      this.files.set(url.href, pending);
    }
    const record = await pending;
    if (record.expired || record.module.status === "errored" && record.module.error instanceof ImportEvaluationEndedError) {
      if (this.files.get(url.href) === pending) this.files.delete(url.href);
      return this.file(url);
    }
    return record;
  }
  async sourceModule(url) {
    const source = await readFile(url, "utf8");
    this.assertOpen(true);
    const filename = fileURLToPath(url);
    return { module: new SourceModule(source, {
      context: this.context,
      identifier: url.href,
      initializeImportMeta(meta) {
        meta.url = url.href;
        meta.filename = filename;
        meta.dirname = dirname2(filename);
        meta.main = false;
        meta.resolve = (specifier) => resolveImport(specifier, url.href).url;
      },
      importModuleDynamically: this.callback(url.href)
    }) };
  }
  async link(record, visited) {
    if (visited.has(record)) return;
    visited.add(record);
    record.dependencies ??= this.dependencies(record.module);
    try {
      const dependencies = await record.dependencies;
      this.assertOpen(true);
      await Promise.all(dependencies.map((dependency) => this.link(dependency, visited)));
    } catch (error) {
      if (error instanceof ImportEvaluationEndedError) record.expired = true;
      throw error;
    }
  }
  async dependencies(module2) {
    if (module2 instanceof SourceModule) {
      const dependencies = await Promise.all(module2.moduleRequests.map(async (request) => {
        const result = await this.request(request.specifier, module2.identifier, request.attributes, request.phase, true);
        return "namespace" in result ? this.module(result.namespace) : result;
      }));
      this.assertOpen(true);
      module2.linkRequests(dependencies.map((record) => record.module));
      return dependencies;
    }
    await module2.link(() => module2);
    return [];
  }
  module(exports) {
    this.assertOpen(true);
    const existing = this.modules.get(exports);
    if (existing) return existing;
    const names = Object.keys(exports);
    const module2 = new vm.SyntheticModule(names, function() {
      for (const name of names) this.setExport(name, exports[name]);
    }, { context: this.context });
    const record = { module: module2 };
    this.modules.set(exports, record);
    return record;
  }
};
function resolveImport(specifier, parentURL) {
  const marker = "dsh-ptc:resolve";
  let format;
  const hooks = registerHooks2({
    resolve(request, context, nextResolve) {
      if (request !== marker) return nextResolve(request, context);
      const resolved = nextResolve(specifier, { ...context, parentURL });
      format = resolved.format;
      return resolved;
    }
  });
  try {
    return { url: import.meta.resolve(marker), format };
  } finally {
    hooks.deregister();
  }
}
function isSourceModule(url, format) {
  if (url.protocol !== "file:") return false;
  const extension = extname(fileURLToPath(url));
  if (extension === ".mjs") return true;
  return extension === ".js" && format === "module";
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/scoped-repl.ts
import { getLineInfo, parse as parse2 } from "acorn";
import { Script as Script2 } from "node:vm";
var RESERVED_PREFIX = "__$binding_";
var BINDING_VALUES = `${RESERVED_PREFIX}vals`;
var BINDING_GETTERS = `${RESERVED_PREFIX}getters`;
function scanProgram(code, options) {
  if (code.startsWith("#!")) throw programSyntaxError(code, options.filename, 0, "Hashbang lines are not supported");
  const reserved = code.indexOf(RESERVED_PREFIX);
  if (reserved >= 0) throw programSyntaxError(code, options.filename, reserved, `Names starting with '${RESERVED_PREFIX}' are reserved`);
  let program;
  try {
    program = parse2(code, { ecmaVersion: "latest", sourceType: "script", allowAwaitOutsideFunction: true });
  } catch (error) {
    throw parseFailure(code, options.filename, error);
  }
  const declarations = /* @__PURE__ */ new Map();
  const declare = (identifier, kind) => {
    if (kind === "var" && declarations.get(identifier.name) === "function") return;
    declarations.set(identifier.name, kind);
  };
  const collectVar = (statement) => {
    switch (statement.type) {
      case "VariableDeclaration":
        if (statement.kind === "var") for (const declarator of statement.declarations) bindingNames(declarator.id, (identifier) => {
          declare(identifier, "var");
        });
        break;
      case "BlockStatement":
        statement.body.forEach(collectVar);
        break;
      case "IfStatement":
        collectVar(statement.consequent);
        if (statement.alternate) collectVar(statement.alternate);
        break;
      case "ForStatement":
        if (statement.init?.type === "VariableDeclaration") collectVar(statement.init);
        collectVar(statement.body);
        break;
      case "ForInStatement":
      case "ForOfStatement":
        if (statement.left.type === "VariableDeclaration") collectVar(statement.left);
        collectVar(statement.body);
        break;
      case "WhileStatement":
      case "DoWhileStatement":
      case "LabeledStatement":
      case "WithStatement":
        collectVar(statement.body);
        break;
      case "TryStatement":
        collectVar(statement.block);
        if (statement.handler) collectVar(statement.handler.body);
        if (statement.finalizer) collectVar(statement.finalizer);
        break;
      case "SwitchStatement":
        for (const branch of statement.cases) branch.consequent.forEach(collectVar);
        break;
      default:
        break;
    }
  };
  for (const statement of program.body) {
    switch (statement.type) {
      case "VariableDeclaration": {
        const kind = statement.kind === "var" || statement.kind === "let" ? statement.kind : "const";
        for (const declarator of statement.declarations) bindingNames(declarator.id, (identifier) => {
          declare(identifier, kind);
        });
        break;
      }
      case "FunctionDeclaration":
        declare(statement.id, "function");
        break;
      case "ClassDeclaration":
        declare(statement.id, "class");
        break;
      default:
        collectVar(statement);
    }
  }
  let useStrict = false;
  for (const statement of program.body) {
    if (statement.type !== "ExpressionStatement" || statement.directive === void 0) break;
    if (statement.directive === "use strict") useStrict = true;
  }
  const last = program.body.findLast((statement) => statement.type !== "EmptyStatement");
  if (last?.type !== "ExpressionStatement") return { declarations, useStrict };
  const finalExpression = { statementStart: last.start, expressionStart: last.expression.start, expressionEnd: last.expression.end };
  return { declarations, useStrict, finalExpression };
}
function buildProgramSource(code, scan, carried, options) {
  const copiedOnly = carried.filter(({ name }) => !scan.declarations.has(name));
  const bindings = [...copiedOnly, ...Array.from(scan.declarations, ([name, kind]) => ({ name, kind }))];
  const copies = carried.map(({ name, kind }, index) => {
    const keyword = kind === "var" || scan.declarations.has(name) ? "var" : "let";
    return ` ${keyword} ${name} = ${BINDING_VALUES}[${index}];`;
  }).join("");
  const getters = bindings.length === 0 ? "" : ` ${BINDING_GETTERS}.push(${bindings.map(({ name }) => `() => ${name}`).join(", ")});`;
  const final = options.finalExpression ? scan.finalExpression : void 0;
  const body = final === void 0 ? code : `${code.slice(0, final.statementStart)}return ${code.slice(final.statementStart, final.expressionStart)}{ value: (${code.slice(final.expressionStart, final.expressionEnd)}) }${code.slice(final.expressionEnd)}`;
  const directive = !options.strict && scan.useStrict ? '"use strict";' : "";
  const prefix = `${options.strict ? '"use strict";' : ""}(function (${BINDING_VALUES}, ${BINDING_GETTERS}) { return async function () {${directive}${copies}${getters}`;
  return { source: `${prefix}
${body}
} })`, bindings };
}
var ScopedReplScopes = class {
  options;
  bindings = /* @__PURE__ */ new Map();
  replaced = /* @__PURE__ */ new Map();
  compiled;
  /**
   * Start an empty scope chain.
   * @param options - Strictness and the redeclaration observer shared by every program.
   */
  constructor(options) {
    this.options = options;
  }
  /**
   * Scan and compile one program against the bindings current at this moment.
   * Bindings of the previously compiled program apply once its body has started; a syntax error leaves the chain unchanged.
   * @param code - Type-stripped JavaScript of the program.
   * @param options - Filename, shared context, completion choice, and import handling.
   * @returns The program, which the caller runs once.
   * @throws {SyntaxError} From scanning or V8 compilation, with its location and caret and without compiler frames.
   */
  compile(code, options) {
    this.adoptCompiled();
    const strict = this.options.strict;
    const scan = scanProgram(code, { filename: options.filename });
    const carried = [];
    const values = [];
    const replaced = /* @__PURE__ */ new Map();
    const redeclarations = [];
    for (const [name, binding] of this.bindings) {
      const current = this.currentValue(name, binding);
      if (current === void 0) continue;
      const kind = scan.declarations.get(name);
      if (kind === void 0 || kind === "var") {
        carried.push({ name, kind: current.kind });
        values.push(current.value);
      }
      if (kind !== void 0) {
        replaced.set(name, current);
        redeclarations.push({ name, previous: current.kind, current: kind });
      }
    }
    const { source, bindings } = buildProgramSource(code, scan, carried, { strict, finalExpression: options.finalExpression });
    const scriptOptions = {
      filename: options.filename,
      lineOffset: -1,
      ...options.importModuleDynamically === void 0 ? {} : { importModuleDynamically: options.importModuleDynamically }
    };
    let factory;
    try {
      factory = new Script2(source, scriptOptions).runInContext(options.context);
    } catch (error) {
      throw withoutCompilerFrames(error);
    }
    if (redeclarations.length > 0) this.options.onRedeclaration?.(redeclarations);
    const getters = [];
    const program = factory(values, getters);
    this.compiled = { bindings, getters, replaced };
    return program;
  }
  adoptCompiled() {
    const program = this.compiled;
    this.compiled = void 0;
    if (program === void 0 || program.getters.length < program.bindings.length) return;
    const { getters } = program;
    this.bindings = new Map(program.bindings.map(({ name, kind }, index) => [name, { kind, read: getters[index] }]));
    this.replaced = program.replaced;
  }
  currentValue(name, binding) {
    try {
      return { kind: binding.kind, value: binding.read() };
    } catch (_error) {
      return this.replaced.get(name);
    }
  }
};
function withoutCompilerFrames(error) {
  if (!(error instanceof SyntaxError)) return error;
  const heading = `
${error.name}: ${error.message}`;
  error.stack = `${String(error.stack).split(heading, 1).join("")}${heading}`;
  return error;
}
function bindingNames(pattern, visit) {
  switch (pattern.type) {
    case "Identifier":
      visit(pattern);
      break;
    case "ObjectPattern":
      for (const property of pattern.properties) bindingNames(property.type === "RestElement" ? property.argument : property.value, visit);
      break;
    case "ArrayPattern":
      for (const element of pattern.elements) if (element !== null) bindingNames(element, visit);
      break;
    case "RestElement":
      bindingNames(pattern.argument, visit);
      break;
    case "AssignmentPattern":
      bindingNames(pattern.left, visit);
      break;
    /* v8 ignore next -- Declaration patterns never bind member expressions; acorn rejects them first. */
    case "MemberExpression":
      break;
  }
}
function parseFailure(code, filename, error) {
  if (!(error instanceof SyntaxError) || !("pos" in error) || typeof error.pos !== "number") return error;
  const detail = error.message.replace(/ \(\d+:\d+\)$/, "");
  const message = detail === "'return' outside of function" ? "Illegal return statement" : detail === "Unexpected token" && error.pos >= code.length ? "Unexpected end of input" : detail;
  return programSyntaxError(code, filename, error.pos, message);
}
function programSyntaxError(code, filename, offset, message) {
  const { line, column } = getLineInfo(code, offset);
  const rest = code.slice(offset - column);
  const end = rest.search(/[\n\r\u2028\u2029]/);
  const error = new SyntaxError(message);
  error.stack = `${filename}:${line}
${end < 0 ? rest : rest.slice(0, end)}
${" ".repeat(column)}^

${error.name}: ${message}`;
  return error;
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/scoped-repl-evaluator.ts
function createScopedReplEvaluator(options) {
  const finalExpression = options.finalExpression ?? true;
  const baseDirectory = process.cwd();
  const sandbox = /* @__PURE__ */ Object.create(null);
  const context = createContext2(sandbox, options.codeGeneration === true ? {} : { codeGeneration: { strings: false, wasm: false } });
  const realm = new Script3("globalThis").runInContext(context);
  populateContextGlobals(sandbox, realm, options.disableNodeApi === true);
  const imports = options.importHandler || options.disableNodeApi ? new VmModuleImportLoader(context, options.importHandler, options.disableNodeApi) : void 0;
  const programDomain = process.getBuiltinModule("node:domain").create();
  programDomain.on("error", (error) => {
    options.reportError(`Uncaught ${describeThrown(error)}`);
  });
  const scopes = new ScopedReplScopes({ strict: options.strict ?? true, onRedeclaration: reportRedeclarations });
  let submissions = 0;
  let closed = false;
  return {
    globals: sandbox,
    evaluate(code, finish) {
      if (closed) throw new Error("PTC evaluator is closed");
      const filename = resolve3(baseDirectory, `.ptc-repl-${++submissions}.js`);
      let program;
      try {
        program = scopes.compile(code, {
          filename,
          context,
          finalExpression,
          importModuleDynamically: imports?.forFile(filename) ?? constants3.USE_MAIN_CONTEXT_DEFAULT_LOADER
        });
      } catch (error) {
        finish({ ok: false, error });
        return;
      }
      const start2 = Reflect.apply.bind(void 0, program, void 0, []);
      void programDomain.run(() => Promise.resolve().then(start2)).then(
        (completion) => {
          finish({ ok: true, value: completion?.value });
        },
        (error) => {
          finish({ ok: false, error });
        }
      );
    },
    close() {
      closed = true;
      imports?.close();
    }
  };
}
function describeThrown(error) {
  try {
    if (types3.isNativeError(error)) {
      const stack = error.stack;
      return typeof stack === "string" ? stack : `${error.name}: ${error.message}`;
    }
    if (typeof error === "object" && error !== null && Reflect.get(error, "domainThrown") === true) {
      Reflect.deleteProperty(error, "domain");
      Reflect.deleteProperty(error, "domainThrown");
    }
    return inspect2(error);
  } catch (_failure) {
    return "program threw an unrenderable value";
  }
}
function reportRedeclarations(_redeclarations) {
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/vm-script.ts
import { resolve as resolve4 } from "node:path";
import { constants as constants4, createContext as createContext3, Script as Script4 } from "node:vm";

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/vm-script-await.ts
import { Parser } from "acorn";
import * as walk from "acorn-walk";
function isTopLevelDeclaration(state) {
  return state.ancestors[state.ancestors.length - 2] === state.body;
}
var noop = () => {
};
var base2 = walk.base;
var visitorsWithoutAncestors = {
  ClassDeclaration(node, state, c) {
    const name = node.id.name;
    if (isTopLevelDeclaration(state)) {
      state.prepend(node, `${name}=`);
      state.hoistedDeclarationStatements.push(`let ${name}; `);
    }
    base2.ClassDeclaration(node, state, c);
  },
  ForOfStatement(node, state, c) {
    if (node.await) {
      state.containsAwait = true;
    }
    base2.ForOfStatement(node, state, c);
  },
  FunctionDeclaration(node, state) {
    const name = node.id.name;
    state.prepend(node, `this.${name} = ${name}; `);
    state.hoistedDeclarationStatements.push(`var ${name}; `);
  },
  FunctionExpression: noop,
  ArrowFunctionExpression: noop,
  MethodDefinition(node, state, c) {
    if (node.computed) c(node.key, state);
  },
  StaticBlock: noop,
  AwaitExpression(node, state, c) {
    state.containsAwait = true;
    base2.AwaitExpression(node, state, c);
  },
  ReturnStatement(node, state, c) {
    state.containsReturn = true;
    base2.ReturnStatement(node, state, c);
  },
  VariableDeclaration(node, state, c) {
    const variableKind = node.kind;
    if (variableKind === "await using") state.containsAwait = true;
    const parent = state.ancestors[state.ancestors.length - 2];
    const isIterableForDeclaration = parent !== void 0 && ["ForOfStatement", "ForInStatement"].includes(parent.type);
    if (variableKind === "var" || isTopLevelDeclaration(state)) {
      let registerVariableDeclarationIdentifiers = function(node2) {
        switch (node2.type) {
          case "Identifier":
            variableIdentifiersToHoist[variableKind === "var" ? 0 : 1][1].push(node2.name);
            break;
          case "ObjectPattern":
            node2.properties.forEach((property) => {
              registerVariableDeclarationIdentifiers(property.type === "RestElement" ? property.argument : property.value);
            });
            break;
          case "ArrayPattern":
            node2.elements.forEach((element) => {
              if (element) registerVariableDeclarationIdentifiers(element);
            });
            break;
          // Acorn exposes defaults and rest elements as separate binding nodes.
          case "AssignmentPattern":
            registerVariableDeclarationIdentifiers(node2.left);
            break;
          case "RestElement":
            registerVariableDeclarationIdentifiers(node2.argument);
            break;
          /* v8 ignore next 4 -- Acorn declaration bindings exclude member targets and other node tags. */
          case "MemberExpression":
            throw new SyntaxError("A declaration cannot bind a member expression");
          /* v8 ignore next -- The parsed Pattern union is exhaustive above. */
          default:
            return assertNever3(node2);
        }
      };
      if (variableKind === "using" || variableKind === "await using") {
        throw new SyntaxError("Put using declarations inside a block; Script evaluations do not retain disposable bindings");
      }
      state.replace(
        node.start,
        node.start + variableKind.length,
        variableKind === "var" && isIterableForDeclaration ? "" : "void" + (node.declarations.length === 1 ? "" : " (")
      );
      if (!isIterableForDeclaration) {
        node.declarations.forEach((decl) => {
          state.prepend(decl, "(");
          state.append(decl, decl.init ? ")" : "=undefined)");
        });
        if (node.declarations.length !== 1) {
          state.append(node.declarations[node.declarations.length - 1], ")");
        }
      }
      const variableIdentifiersToHoist = [
        ["var", []],
        ["let", []]
      ];
      node.declarations.forEach((decl) => {
        registerVariableDeclarationIdentifiers(decl.id);
      });
      variableIdentifiersToHoist.forEach(({ 0: kind, 1: identifiers }) => {
        if (identifiers.length > 0) {
          state.hoistedDeclarationStatements.push(`${kind} ${identifiers.join(", ")}; `);
        }
      });
    }
    base2.VariableDeclaration(node, state, c);
  }
};
var visitors = Object.fromEntries(
  Object.entries({ ...base2, ...visitorsWithoutAncestors }).map(([type, visitor]) => {
    const callback = visitor;
    const withAncestors = (node, state, c) => {
      const isNew = node !== state.ancestors[state.ancestors.length - 1];
      if (isNew) state.ancestors.push(node);
      callback(node, state, c);
      if (isNew) state.ancestors.pop();
    };
    return [type, withAncestors];
  })
);
function assertNever3(value) {
  throw new Error(`Unexpected declaration pattern: ${String(value)}`);
}
function processTopLevelAwait(src) {
  const wrapPrefix = "(async () => { ";
  const wrapped = `${wrapPrefix}${src} })()`;
  const wrappedArray = wrapped.split("");
  let root;
  try {
    root = Parser.parse(wrapped, { ecmaVersion: "latest" });
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    const e = error;
    const awaitPos = src.indexOf("await");
    const errPos = e.pos - wrapPrefix.length;
    if (awaitPos > errPos) return null;
    if (errPos === awaitPos + 6 && e.message.includes("Expecting Unicode escape sequence")) return null;
    if (errPos === awaitPos + 7 && e.message.includes("Unexpected token")) return null;
    const line = e.loc.line;
    const column = line === 1 ? e.loc.column - wrapPrefix.length : e.loc.column;
    let message = "\n" + src.split("\n", line)[line - 1] + "\n" + " ".repeat(column) + "^\n\n" + e.message.replace(/ \([^)]+\)/, "");
    if (message.endsWith("Unexpected token")) {
      message += " '" + (src[e.pos - wrapPrefix.length] ?? src[src.length - 1]) + "'";
    }
    throw new SyntaxError(message);
  }
  const expression = root.body[0].expression;
  if (expression.type !== "CallExpression" || expression.callee.type !== "ArrowFunctionExpression") return null;
  const body = expression.callee.body;
  const state = {
    body,
    ancestors: [],
    hoistedDeclarationStatements: [],
    replace(from, to, str) {
      for (let i = from; i < to; i++) {
        wrappedArray[i] = "";
      }
      wrappedArray[from] = str;
    },
    prepend(node, str) {
      wrappedArray[node.start] = str + wrappedArray[node.start];
    },
    append(node, str) {
      wrappedArray[node.end - 1] = wrappedArray[node.end - 1] + str;
    },
    containsAwait: false,
    containsReturn: false
  };
  walk.recursive(body, state, visitors);
  if (!state.containsAwait || state.containsReturn) {
    return null;
  }
  for (let i = body.body.length - 1; i >= 0; i--) {
    const node = body.body[i];
    if (node.type === "EmptyStatement") continue;
    if (node.type === "ExpressionStatement") {
      state.prepend(node.expression, "{ value: (");
      state.prepend(node, "return ");
      state.append(node.expression, ") }");
    }
    break;
  }
  return state.hoistedDeclarationStatements.join("") + wrappedArray.join("");
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/vm-script.ts
function createVmScriptEvaluator(options) {
  const context = createScriptContext(options.disableNodeApi === true);
  const imports = options.importHandler || options.disableNodeApi ? new VmModuleImportLoader(context, options.importHandler, options.disableNodeApi) : void 0;
  return {
    globals: context,
    evaluate(code, finish) {
      void evaluateScript(code, context, imports).then(
        (value) => {
          finish({ ok: true, value });
        },
        (error) => {
          finish({ ok: false, error });
        }
      );
    },
    close() {
      imports?.close();
    }
  };
}
function createScriptContext(disableNodeApi) {
  const globals = /* @__PURE__ */ Object.create(null);
  const context = createContext3(globals, disableNodeApi ? { codeGeneration: { strings: false, wasm: false } } : {});
  const realm = new Script4("globalThis").runInContext(context);
  populateContextGlobals(globals, realm, disableNodeApi);
  return context;
}
async function evaluateScript(code, context, imports) {
  const filename = resolve4(process.cwd(), "ptc-program.js");
  const options = {
    filename,
    importModuleDynamically: imports === void 0 ? constants4.USE_MAIN_CONTEXT_DEFAULT_LOADER : imports.forFile(filename)
  };
  const compiled = compileScript(code, options);
  const value = await compiled.script.runInContext(context);
  return compiled.transformed ? await value?.value : value;
}
function compileScript(code, options) {
  try {
    let transformed = null;
    if (code.includes("await")) {
      const source = code.startsWith("#!") ? `//${code.slice(2)}` : code;
      transformed = processTopLevelAwait(`${source}
`);
    }
    return { script: new Script4(transformed ?? code, options), transformed: transformed !== null };
  } catch (error) {
    if (error instanceof SyntaxError) {
      const heading = `${error.name}: ${error.message}`;
      const stack = error.stack ?? "";
      const headingStart = stack.indexOf(`
${heading}`);
      error.stack = headingStart < 0 ? heading : stack.slice(0, headingStart + heading.length + 1);
    }
    throw error;
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/evaluators/index.ts
var evaluators = {
  "function-body": createAsyncFunctionEvaluator,
  repl: createReplEvaluator,
  script: createVmScriptEvaluator,
  "scoped-repl": createScopedReplEvaluator
};
function createProgramEvaluator(format, reportError, importHandler, disableNodeApi = false) {
  return evaluators[format]({ reportError, disableNodeApi, ...importHandler === void 0 ? {} : { importHandler } });
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/protocol.ts
var PROGRAM_PROTOCOL_VERSION = 6;

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/process.ts
var capturedObjectCreate2 = Object.create;
var capturedObjectDefineProperty2 = Object.defineProperty;
var capturedObjectFreeze = Object.freeze;
var nativeConsole = globalThis.console;
async function runNodeMain(stream, maxMessageBytes, processState, defaultFormat = "function-body", importHandler) {
  if (!Number.isSafeInteger(maxMessageBytes) || maxMessageBytes <= 0) throw new Error("invalid control message limit");
  clearProgramEnvironment(processState);
  filterRuntimeWarnings(processState);
  const context = new AsyncLocalStorage2();
  const closed = Promise.withResolvers();
  const errors = /* @__PURE__ */ new Map();
  const errorLookup = { get: (name) => errors.get(name)?.constructor };
  const unsettled = new Promise(() => {
  });
  let evaluator;
  let current;
  const pendingAsyncErrors = [];
  let pendingAsyncBytes = 0;
  const maxPendingAsyncBytes = Math.min(maxMessageBytes, 4096);
  const idleErrorPrefix = "[background async error] ";
  const logWireBytes = (text) => Buffer.byteLength(JSON.stringify({ t: "q", m: "log", a: [text] })) + 1;
  const idleLogOverhead = logWireBytes(`${idleErrorPrefix}
`);
  const recordIdleAsyncError = (error) => {
    const budget = maxPendingAsyncBytes - pendingAsyncBytes - idleLogOverhead;
    if (budget <= 0) return;
    const line = `${idleErrorPrefix}${String(prepareException(error, budget).error?.message)}
`;
    pendingAsyncBytes += logWireBytes(line);
    pendingAsyncErrors.push(line);
  };
  const handleAsyncFailure = (error) => {
    const active = context.getStore();
    if (active !== void 0) {
      if (active.active) active.finish(prepareException(error, active.maxOutputBytes - 2));
      else if (active.reusable) recordIdleAsyncError(error);
      return;
    }
    if (current?.active) {
      current.finish(prepareException(error, current.maxOutputBytes - 2));
      return;
    }
    recordIdleAsyncError(error);
  };
  processState.on?.("unhandledRejection", handleAsyncFailure);
  processState.on?.("uncaughtException", handleAsyncFailure);
  const acceptsCalls = (evaluation) => evaluation.active && !evaluation.revoked;
  const host = {
    invoke: async (global, name, args) => {
      const evaluation = context.getStore();
      if (evaluation && !evaluation.active && !evaluation.reusable) return unsettled;
      if (!evaluation || !acceptsCalls(evaluation)) throw new Error("PTC evaluation ended");
      let value;
      try {
        value = await connection.invoke(global, name, args);
      } catch (error) {
        if (!evaluation.active && !evaluation.reusable) return unsettled;
        throw error;
      }
      if (!evaluation.active && !evaluation.reusable) return unsettled;
      if (!acceptsCalls(evaluation)) throw new Error("PTC evaluation canceled");
      return value;
    }
  };
  const images = /* @__PURE__ */ new WeakMap();
  const inspections = /* @__PURE__ */ new WeakMap();
  class Image {
    constructor() {
      throw new Error("Images are created by image-producing tools");
    }
    [inspect3.custom](_depth, options) {
      collectImage(this, options);
      return this;
    }
  }
  const decodeImage = (wire) => {
    const image = capturedObjectCreate2(Image.prototype);
    for (const key of ["attachmentId", "path", "width", "height"]) {
      const descriptor = capturedObjectCreate2(null);
      descriptor.enumerable = true;
      descriptor.value = wire[key];
      capturedObjectDefineProperty2(image, key, descriptor);
    }
    capturedObjectFreeze(image);
    images.set(image, wire.id);
    return image;
  };
  const imageSink = (id) => {
    const evaluation = context.getStore();
    if (evaluation && acceptsCalls(evaluation) && !evaluation.logs.overflowed) void connection.image(id);
  };
  const logSink = {
    get overflowed() {
      return context.getStore()?.logs.overflowed ?? true;
    },
    push(text) {
      const evaluation = context.getStore();
      if (evaluation && acceptsCalls(evaluation)) evaluation.logs.push(text);
    }
  };
  const { inspect: programInspect, collectImage } = makeInspect(logSink, images, imageSink, inspections);
  captureStreamWrites(logSink, processState.stdout);
  captureStreamWrites(logSink, processState.stderr);
  const connection = createProcessRpc(stream, maxMessageBytes, {
    async run(cwd, data) {
      if (current?.active) throw new Error("overlapping PTC evaluation");
      const completion = Promise.withResolvers();
      const logs = new LogBuffer(
        data.maxOutputBytes,
        (text) => {
          void connection.log(text);
        },
        () => {
          void connection.outputLimit();
        }
      );
      const format = data.programFormat ?? defaultFormat;
      const evaluation = {
        logs,
        maxOutputBytes: data.maxOutputBytes,
        active: true,
        reusable: data.retainsState,
        revoked: false,
        finish(result) {
          evaluation.active = false;
          if (evaluation.reusable) {
            void connection.$rejectPendingCalls(({ reject }) => {
              reject(new Error("PTC evaluation ended"));
            });
          }
          completion.resolve(result);
        }
      };
      current = evaluation;
      if (pendingAsyncErrors.length > 0) {
        for (const entry of pendingAsyncErrors.splice(0)) logs.push(entry);
        pendingAsyncBytes = 0;
      }
      const canContinue = () => {
        if (!evaluation.active) return false;
        if (!evaluation.revoked) return true;
        evaluation.finish({});
        return false;
      };
      void context.run(evaluation, async () => {
        try {
          processState.chdir(cwd);
          if (evaluator === void 0) {
            evaluator = createProgramEvaluator(format, (error) => {
              const active = context.getStore();
              if (active?.active && error) active.finish(prepareException(error, active.maxOutputBytes - 2));
            }, importHandler === void 0 ? void 0 : (request) => {
              const active = context.getStore();
              if (!active?.active) throw new ImportEvaluationEndedError(active?.reusable ?? true);
              const result = importHandler(request);
              const checkActive = (decision) => {
                if (!active.active) throw new ImportEvaluationEndedError(active.reusable, true);
                return decision;
              };
              return "then" in result ? result.then(checkActive, (error) => {
                if (!active.active) throw new ImportEvaluationEndedError(active.reusable, true);
                throw error;
              }) : checkActive(result);
            }, data.disableNodeApi === true);
            if (!data.disableNodeApi) Object.defineProperty(evaluator.globals, "process", { configurable: true, writable: true, value: processState });
            Object.defineProperty(evaluator.globals, "inspect", {
              configurable: true,
              enumerable: true,
              value: programInspect
            });
            Object.defineProperty(evaluator.globals, "Image", { configurable: true, enumerable: true, value: Image });
            if (format !== "function-body") Object.defineProperty(evaluator.globals, "console", {
              configurable: true,
              enumerable: true,
              writable: true,
              value: nativeConsole
            });
          }
          for (const namespace of data.namespaces) {
            const descriptor = namespace.errorClass;
            if (!descriptor) {
              errors.delete(namespace.global);
              continue;
            }
            const previous = errors.get(namespace.global);
            if (previous?.name === descriptor.name && previous.memberNameProperty === descriptor.memberNameProperty) continue;
            const constructor = makeBindingErrorClass(descriptor);
            errors.set(namespace.global, { name: descriptor.name, memberNameProperty: descriptor.memberNameProperty, constructor });
          }
          const namespaces = makeNamespaces(data, host, errorLookup, inspections, decodeImage, (image) => images.has(image));
          for (const [index, namespace] of data.namespaces.entries()) {
            Object.defineProperty(evaluator.globals, namespace.global, { configurable: true, enumerable: true, value: namespaces[index] });
            if (namespace.errorClass) {
              Object.defineProperty(evaluator.globals, namespace.errorClass.name, {
                configurable: true,
                enumerable: true,
                value: errorLookup.get(namespace.global)
              });
            }
          }
          const programEvaluator = evaluator;
          const initialization = data.initialization;
          if (initialization !== void 0) {
            await new Promise((resolve5, reject) => {
              programEvaluator.evaluate(initialization, (result) => {
                if (result.ok) resolve5();
                else reject(result.error);
              });
            });
            if (!canContinue()) return;
            await connection.initialized();
          }
          if (!canContinue()) return;
          programEvaluator.evaluate(data.code, (result) => {
            if (!canContinue()) return;
            evaluation.finish(result.ok ? data.discardCompletion ? {} : prepareCompletion(result.value, data.maxOutputBytes - 2, data.maxOutputBytes) : prepareException(result.error, data.maxOutputBytes - 2));
          });
        } catch (error) {
          if (canContinue()) evaluation.finish(prepareException(error, data.maxOutputBytes - 2));
        }
      });
      return await completion.promise;
    },
    discardOutput() {
      current?.logs.discard();
    },
    revoke() {
      const evaluation = current;
      if (!evaluation?.active) return;
      evaluation.revoked = true;
      void connection.$rejectPendingCalls(({ reject }) => {
        reject(new Error("PTC evaluation canceled"));
      });
    }
  }, ["ready", "log", "image", "outputLimit"], (_error, kind) => {
    if (current?.active || kind === "protocol") processState.exitCode = 1;
    if (current) current.active = false;
    closed.resolve();
  });
  try {
    await connection.ready(PROGRAM_PROTOCOL_VERSION);
    await closed.promise;
  } finally {
    processState.off?.("unhandledRejection", handleAsyncFailure);
    processState.off?.("uncaughtException", handleAsyncFailure);
    evaluator?.close();
    connection.$close();
    context.disable();
  }
}

// third_party/dsh-cua/packages/ptc-runtime/ptc-runtime-node/src/process-entry.ts
void runNodeMain(openInheritedControlChannel(), Number(process.argv[2]), process);
/*! @license
 * Copyright Node.js contributors. All rights reserved.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to
 * deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
 * sell copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
 * IN THE SOFTWARE.
 */
