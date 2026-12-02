var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name3 in all)
    __defProp(target, name3, { get: all[name3], enumerable: true });
};

// cua-host.ts
import { Context as Context3 } from "@deepseek-ai/cordis";

// third_party/dsh-cua/packages/computer-use/computer-use/src/index.ts
import { Service } from "@deepseek-ai/cordis";
var ComputerUseRegistry = class extends Service {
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
  register(name3) {
    if (this.registration !== void 0) {
      throw new Error(`computer use provider "${this.registration}" is already registered`);
    }
    return this.ctx.effect(() => {
      this.registration = name3;
      return () => {
        this.registration = void 0;
      };
    }, "computerUse.register()");
  }
};
var src_default = ComputerUseRegistry;

// third_party/dsh-cua/packages/experimental/computer-use-cua-driver-mcp/src/index.ts
var src_exports2 = {};
__export(src_exports2, {
  Config: () => Config2,
  apply: () => apply2,
  inject: () => inject2,
  name: () => name2
});
import z2 from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/computer-use/computer-use/src/brand.ts
function ComputerUseProviderName(name3) {
  return name3;
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/index.ts
var src_exports = {};
__export(src_exports, {
  Config: () => Config,
  apply: () => apply,
  createMcpToolDefinition: () => createMcpToolDefinition,
  inject: () => inject,
  name: () => name
});
import z from "@deepseek-ai/schemastery";

// third_party/dsh-cua/packages/core/scope/src/index.ts
import { Context as CordisContext } from "@deepseek-ai/cordis";
var kScope = /* @__PURE__ */ Symbol("dsh.scope");
function scopeOf(ctx2) {
  return ctx2[kScope];
}

// third_party/dsh-cua/packages/util/timeout/src/index.ts
var MAX_TIMER_DELAY_MS = 2147483647;

// third_party/dsh-cua/packages/mcp/mcp-client/src/connection.ts
import { Client } from "@modelcontextprotocol/client";

// third_party/dsh-cua/packages/util/values/src/partial-json.ts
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
  static fromText(text) {
    const view = new _PartialArguments();
    view.append(text);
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
  settle(text) {
    if (this.object !== void 0 || text.length !== this.#size) return _PartialArguments.fromText(text);
    let offset = 0;
    for (const chunk of this.chunks) {
      if (!text.startsWith(chunk, offset)) return _PartialArguments.fromText(text);
      offset += chunk.length;
    }
    this.chunks = text.length === 0 ? [] : [text];
    this.#ends = text.length === 0 ? [] : [text.length];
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
      let text;
      try {
        text = JSON.parse(`"${this.slice(entry.start, entry.end)}"`);
      } catch (_error) {
      }
      if (text !== void 0) entry.text = { at: entry.end, length: text.length, text };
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
  slice(start, end) {
    if (start >= end) return "";
    const first = this.chunkAt(start);
    const last = this.chunkAt(end - 1);
    const base = first === 0 ? 0 : this.#ends[first - 1];
    if (first === last) return this.chunks[first].slice(start - base, end - base);
    const parts = [this.chunks[first].slice(start - base)];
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
  stringBoundary(fragment, start) {
    let at = start;
    while (true) {
      const quote = fragment.indexOf('"', at);
      const end = quote < 0 ? fragment.length : quote;
      if (this.#mode === "string") {
        const entry = this.#current;
        if (!entry.needsDecoding && CONTENT_ESCAPE.test(fragment.slice(at, end))) entry.needsDecoding = true;
      }
      let slashStart = end;
      while (slashStart > at && fragment[slashStart - 1] === "\\") slashStart--;
      const escaped = (end - slashStart) % 2 === 1 !== (slashStart === at && this.#escape);
      this.#escape = quote < 0 && escaped;
      if (quote < 0 || !escaped) return end;
      at = quote + 1;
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

// third_party/dsh-cua/packages/util/values/src/index.ts
function assertNever(value, context) {
  const rendered = JSON.stringify(value) ?? String(value);
  throw new Error(`unreachable variant${context ? ` in ${context}` : ""}: ${rendered}`);
}
function hasIntrinsicConstructor(prototype, name3) {
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "constructor");
  const constructor = descriptor?.value;
  if (typeof constructor !== "function") return false;
  try {
    return constructor.name === name3 && constructor.prototype === prototype && Function.prototype.toString.call(constructor) === Function.prototype.toString.call(name3 === "Array" ? Array : Object);
  } catch {
    return false;
  }
}
function isIntrinsicObjectPrototype(value) {
  return Object.getPrototypeOf(value) === null && hasIntrinsicConstructor(value, "Object");
}
function hasPlainArrayPrototype(value) {
  const prototype = Object.getPrototypeOf(value);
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
  const assign = (destination, item) => {
    if (destination === void 0) return;
    if (destination.kind === "root") {
      root = item;
    } else if (destination.kind === "array") {
      destination.target[destination.index] = item;
    } else {
      Object.defineProperty(destination.target, destination.key, {
        value: item,
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
  };
  const tasks = [{
    kind: "visit",
    value,
    ...detach ? { destination: { kind: "root" } } : {}
  }];
  for (let task = tasks.pop(); task !== void 0; task = tasks.pop()) {
    if (task.kind === "leave") {
      ancestors.delete(task.source);
      continue;
    }
    if (task.kind === "array-item") {
      if (!Object.prototype.hasOwnProperty.call(task.source, task.index)) return void 0;
      tasks.push({
        kind: "visit",
        value: task.source[task.index],
        ...task.target === void 0 ? {} : { destination: { kind: "array", target: task.target, index: task.index } }
      });
      continue;
    }
    if (task.kind === "object-property") {
      tasks.push({
        kind: "visit",
        value: task.source[task.key],
        ...task.target === void 0 ? {} : { destination: { kind: "object", target: task.target, key: task.key } }
      });
      continue;
    }
    const current = task.value;
    if (current === null) {
      assign(task.destination, null);
      continue;
    }
    if (typeof current === "boolean" || typeof current === "string") {
      assign(task.destination, current);
      continue;
    }
    if (typeof current === "number") {
      if (!Number.isFinite(current) || Object.is(current, -0)) return void 0;
      assign(task.destination, current);
      continue;
    }
    if (typeof current !== "object") return void 0;
    if (ancestors.has(current)) return void 0;
    if (Array.isArray(current)) {
      if (!hasPlainArrayPrototype(current)) return void 0;
      const length = current.length;
      if (Reflect.ownKeys(current).length !== length + 1) return void 0;
      const target2 = detach ? [] : void 0;
      if (target2 !== void 0) assign(task.destination, target2);
      ancestors.add(current);
      tasks.push({ kind: "leave", source: current });
      for (let index = length - 1; index >= 0; index--) {
        tasks.push({ kind: "array-item", source: current, index, ...target2 === void 0 ? {} : { target: target2 } });
      }
      continue;
    }
    if (!hasPlainObjectPrototype(current)) return void 0;
    const keys = enumerableStringKeys(current);
    if (keys === void 0) return void 0;
    const target = detach ? {} : void 0;
    if (target !== void 0) assign(task.destination, target);
    ancestors.add(current);
    tasks.push({ kind: "leave", source: current });
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) return void 0;
      tasks.push({ kind: "object-property", source: current, key, ...target === void 0 ? {} : { target } });
    }
  }
  return detach ? root : true;
}
function isJsonValue(value) {
  return walkJsonValue(value, false) === true;
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/transport.ts
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

// third_party/dsh-cua/packages/subprocess/subprocess/src/index.ts
import { Service as Service2 } from "@deepseek-ai/cordis";

// third_party/dsh-cua/packages/util/http-proxy/src/policy.ts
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

// third_party/dsh-cua/packages/util/http-proxy/src/install.ts
var active;
var inheritedProxyEnv;
function proxyEnvironmentForChild() {
  const policy = active;
  const inherited = inheritedProxyEnv;
  if (policy === void 0 || policy.source === "none" || inherited === void 0) return {};
  const overlay = { NODE_USE_ENV_PROXY: "1" };
  for (const [field, names] of Object.entries(POLICY_ENV_NAMES)) {
    const resolved = policy[field];
    const named = field !== "noProxy" && names.some((name3) => inherited[name3] !== void 0);
    for (const name3 of names) overlay[name3] = named ? inherited[name3] : resolved;
  }
  const parsedByNode = [...POLICY_ENV_NAMES.httpProxy, ...POLICY_ENV_NAMES.httpsProxy];
  if (parsedByNode.some((name3) => overlay[name3] !== void 0 && !isSupportedProxyUrl(overlay[name3]))) {
    delete overlay.NODE_USE_ENV_PROXY;
  }
  return overlay;
}

// third_party/dsh-cua/packages/subprocess/subprocess/src/types.ts
var DSH_ENV_PREFIX = "DSH_";

// third_party/dsh-cua/packages/subprocess/subprocess/src/index.ts
var SENSITIVE_ENV_PATTERN = /KEY|PASSWORD|SECRET|TOKEN/i;
function scrubbedParentEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== void 0 && !SENSITIVE_ENV_PATTERN.test(key) && !key.toUpperCase().startsWith(DSH_ENV_PREFIX)) env[key] = value;
  }
  for (const [name3, value] of Object.entries(proxyEnvironmentForChild())) {
    if (value === void 0) Reflect.deleteProperty(env, name3);
    else env[name3] = value;
  }
  return env;
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/transport.ts
function buildChildEnv(extra) {
  return { ...scrubbedParentEnv(), ...extra };
}
function createTransport(config) {
  switch (config.transport) {
    case "stdio":
      return new StdioClientTransport({
        command: config.command,
        args: config.args,
        env: buildChildEnv(config.env),
        cwd: config.cwd
      });
    case "streamable-http":
      return new StreamableHTTPClientTransport(
        new URL(config.url),
        { requestInit: { headers: config.headers } }
      );
  }
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/tools.ts
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { specTypeSchemas } from "@modelcontextprotocol/client";

// third_party/dsh-cua/packages/attachment/attachment/src/error.ts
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
  "ATTACHMENT_FILES_UNSUPPORTED"
];
var IMAGE_ADMISSION_ERROR_CODE_SET = new Set(IMAGE_ADMISSION_ERROR_CODES);
var ATTACHMENT_ERROR_CODE_SET = new Set(ATTACHMENT_ERROR_CODES);
function isImageAdmissionError(error) {
  return error instanceof Error && "code" in error && typeof error.code === "string" && IMAGE_ADMISSION_ERROR_CODE_SET.has(error.code);
}

// third_party/dsh-cua/packages/llm/llm/src/error.ts
var HarnessError = class extends Error {
  /** Stable machine-routable failure class (e.g. `RATE_LIMIT`); route on this, never by parsing `message`. */
  code;
  constructor(message, code, options) {
    super(message, options);
    this.code = code;
    this.name = new.target.name;
  }
};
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

// third_party/dsh-cua/packages/core/tools/src/json-schema.ts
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
function hasIntrinsicConstructor2(prototype, name3) {
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "constructor");
  const constructor = descriptor?.value;
  if (typeof constructor !== "function") return false;
  try {
    return constructor.name === name3 && constructor.prototype === prototype && Function.prototype.toString.call(constructor) === `function ${name3}() { [native code] }`;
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
function checkObjectSchemaTail(node, path, properties, violations) {
  const hasRequired = Object.hasOwn(node, "required");
  const required = hasRequired ? node.required : void 0;
  if (hasRequired) {
    if (!isPlainJsonArray(required) || required.some((entry) => typeof entry !== "string")) {
      violations.push(`${path}.required must be an array of strings`);
    } else {
      const declared = isJsonSchemaRecord(properties) ? properties : {};
      for (const key of required) {
        if (!Object.hasOwn(declared, key)) violations.push(`${path}.required names "${key}" which is not in properties`);
      }
    }
  }
  if (Object.hasOwn(node, "additionalProperties") && typeof node.additionalProperties !== "boolean") {
    violations.push(`${path}.additionalProperties must be a boolean`);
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
    const { node, path } = task;
    if (!isJsonSchemaRecord(node)) {
      violations.push(`${path} must be a schema object`);
      continue;
    }
    if (seen.has(node)) {
      violations.push(`${path} is circular`);
      continue;
    }
    seen.add(node);
    tasks.push({ kind: "leave", node });
    for (const key of Object.keys(node)) {
      if (CONSTRAINT_KEYWORDS.has(key)) continue;
      if (ANNOTATION_KEYWORDS.has(key)) {
        try {
          if (!isJsonValue(node[key])) violations.push(`${path}.${key} annotation must be lossless JSON data`);
        } catch {
          violations.push(`${path}.${key} annotation must be lossless JSON data`);
        }
        continue;
      }
      violations.push(`${path}.${key} is not a supported keyword (subset: type/oneOf/properties/required/additionalProperties/items/enum/const + annotations)`);
    }
    if (Object.hasOwn(node, "description") && typeof node.description !== "string") {
      violations.push(`${path}.description must be a string`);
    }
    if (Object.hasOwn(node, "title") && typeof node.title !== "string") {
      violations.push(`${path}.title must be a string`);
    }
    const hasType = Object.hasOwn(node, "type");
    const hasOneOf = Object.hasOwn(node, "oneOf");
    if (hasType && hasOneOf) {
      violations.push(`${path} cannot declare both type and oneOf`);
      continue;
    }
    if (!hasType && !hasOneOf) {
      for (const key of ONE_OF_SIBLING_KEYWORDS) {
        if (Object.hasOwn(node, key)) violations.push(`${path}.${key} requires type or oneOf`);
      }
      continue;
    }
    if (hasOneOf) {
      const oneOf = node.oneOf;
      tasks.push({ kind: "one-of-tail", node, path });
      if (!isPlainJsonArray(oneOf) || oneOf.length < 2) {
        violations.push(`${path}.oneOf must be an array of at least two schemas`);
      } else {
        for (let index = oneOf.length - 1; index >= 0; index--) {
          tasks.push({ kind: "enter", node: oneOf[index], path: `${path}.oneOf[${index}]` });
        }
      }
      continue;
    }
    const type = node.type;
    if (typeof type !== "string" || !SCHEMA_TYPES.includes(type)) {
      violations.push(Array.isArray(type) ? `${path}.type must be a single type string (type arrays are not supported)` : `${path}.type must be one of ${SCHEMA_TYPES.join("/")}`);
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
        violations.push(`${path}.${key} is not supported on type "${schemaType}"`);
      }
    }
    switch (schemaType) {
      case "object": {
        const properties = Object.hasOwn(node, "properties") ? node.properties : void 0;
        tasks.push({ kind: "object-tail", node, path, properties });
        if (Object.hasOwn(node, "properties")) {
          if (!isJsonSchemaRecord(properties)) {
            violations.push(`${path}.properties must be an object of schemas`);
          } else {
            const entries = Object.entries(properties);
            for (let index = entries.length - 1; index >= 0; index--) {
              const entry = entries[index];
              if (entry === void 0) continue;
              tasks.push({ kind: "enter", node: entry[1], path: `${path}.properties.${entry[0]}` });
            }
          }
        }
        break;
      }
      case "array": {
        if (Object.hasOwn(node, "items")) tasks.push({ kind: "enter", node: node.items, path: `${path}.items` });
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
          violations.push(`${path}.enum must be a non-empty array of ${schemaType} values`);
        }
        const hasConst = Object.hasOwn(node, "const");
        const declaredConst = hasConst ? node.const : void 0;
        const constValid = scalarMatches(schemaType, declaredConst);
        if (hasConst) {
          if (!constValid) {
            violations.push(`${path}.const must be a ${schemaType} value`);
          } else if (enumValid && !allowed.includes(declaredConst)) {
            violations.push(`${path}.const must be one of ${path}.enum when both are declared`);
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

// third_party/dsh-cua/packages/mcp/mcp-client/src/tools.ts
var MAX_PUBLIC_NAME_LENGTH = 64;
var INVALID_NAME_CHARS = /[^A-Za-z0-9_-]/g;
var HASH_LENGTH = 12;
var IMAGE_MEDIA_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif"
];
var CANONICAL_BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
function publicToolName(serverName, rawName) {
  const joined = `mcp__${serverName}__${rawName}`;
  const normalized = joined.replace(INVALID_NAME_CHARS, "_");
  if (normalized === joined && normalized.length <= MAX_PUBLIC_NAME_LENGTH) return normalized;
  const hash = createHash("sha256").update(`${serverName}\0${rawName}`).digest("hex").slice(0, HASH_LENGTH);
  return `${normalized.slice(0, MAX_PUBLIC_NAME_LENGTH - HASH_LENGTH - 1)}_${hash}`;
}
async function syncTools(client, ctx2, opts, previous) {
  const definitions2 = /* @__PURE__ */ new Map();
  const response = client.getServerCapabilities()?.tools === void 0 ? { tools: [] } : await client.listTools(void 0, { cacheMode: "refresh" });
  for (const tool of response.tools) {
    const publicName = publicToolName(opts.serverName, tool.name);
    if (definitions2.has(publicName)) {
      throw new Error(
        `mcp-client(${opts.serverName}): server listed tool "${tool.name}" more than once \u2014 invalid tool list`
      );
    }
    definitions2.set(publicName, createMcpToolDefinition(ctx2, {
      name: publicName,
      rawName: tool.name,
      description: tool.description ?? "",
      inputSchema: tool.inputSchema,
      outputSchema: tool.outputSchema,
      taskRequired: tool.execution?.taskSupport === "required",
      call: (args, execution) => client.callTool(
        { name: tool.name, arguments: args },
        { signal: execution.signal, timeout: opts.toolCallTimeoutMs, toolDefinition: tool }
      )
    }));
  }
  for (const dispose of previous.values()) dispose();
  const disposers = /* @__PURE__ */ new Map();
  try {
    for (const [publicName, definition] of definitions2) {
      disposers.set(publicName, ctx2.tools.register(definition));
    }
  } catch (error) {
    for (const dispose of disposers.values()) dispose();
    ctx2.logger.error(`mcp-client(${opts.serverName}): tool registration failed, no tools registered: ${String(error)}`);
    if (opts.registrationFailure === "throw") throw error;
    return /* @__PURE__ */ new Map();
  }
  return disposers;
}
function supportedOutputSchema(candidate) {
  if (candidate === void 0) return void 0;
  try {
    assertSupportedJsonSchema(candidate);
    return candidate;
  } catch {
    return void 0;
  }
}
function createMcpToolDefinition(ctx2, options) {
  const { name: name3, rawName, description, inputSchema } = options;
  const projections = /* @__PURE__ */ new WeakMap();
  return {
    name: name3,
    description,
    parameters: inputSchema,
    output: createOutput(rawName, supportedOutputSchema(options.outputSchema)),
    execute: createExecutor(ctx2, options, projections),
    projectContent(exec, result) {
      const projection = projections.get(exec);
      if (projection === void 0) return void 0;
      projections.delete(exec);
      if (result.isError) return void 0;
      if (!isDeepStrictEqual(result.value, projection.value)) return void 0;
      if (!isDeepStrictEqual(result.content, projection.fallback)) return void 0;
      return projection.content;
    }
  };
}
function createOutput(rawName, structuredSchema) {
  return {
    schema: {
      type: "object",
      properties: {
        content: { type: "array", items: {} },
        structuredContent: structuredSchema ?? {}
      },
      required: structuredSchema === void 0 ? ["content"] : ["content", "structuredContent"],
      additionalProperties: false
    },
    render(_args, value) {
      const result = value;
      return [{ type: "text", text: extractText(result.content, rawName) }];
    }
  };
}
function createExecutor(ctx2, options, projections) {
  const { rawName, taskRequired } = options;
  return async (args, exec) => {
    if (taskRequired) {
      throw new Error(`Tool "${rawName}" requires task-based execution, which this bridge does not support`);
    }
    const argsObj = typeof args === "object" && args !== null ? args : {};
    const parsed = specTypeSchemas.CallToolResult["~standard"].validate(await options.call(argsObj, exec));
    if (parsed.issues !== void 0) {
      throw new Error(`Tool "${rawName}" returned an invalid MCP result: ${parsed.issues.map((issue) => issue.message).join("; ")}`);
    }
    const result = parsed.value;
    const content = result.content;
    const text = extractText(content, rawName);
    if (result.isError === true) {
      throw new Error(text);
    }
    const value = {
      content,
      ...result.structuredContent !== void 0 ? { structuredContent: result.structuredContent } : {}
    };
    if (containsImage(content)) {
      const fallback = [{ type: "text", text: extractText(content, rawName) }];
      const projected = await prepareImageProjection(ctx2, exec, content, rawName);
      projections.set(exec, { value, fallback, content: projected });
    }
    return value;
  };
}
function containsImage(content) {
  return content.some((value) => isRecord(value) && value.type === "image");
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isImageMediaType(value) {
  return IMAGE_MEDIA_TYPES.includes(value);
}
function decodeImage(block) {
  if (!isImageMediaType(block.mimeType)) {
    throw new Error("the declared media type is not PNG, JPEG, WebP, or GIF");
  }
  if (!CANONICAL_BASE64.test(block.data)) {
    throw new Error("the image data is not canonical base64");
  }
  const data = Buffer.from(block.data, "base64");
  if (data.toString("base64") !== block.data) {
    throw new Error("the image data is not canonical base64");
  }
  return { data, mediaType: block.mimeType };
}
async function resolveImageAdmission(ctx2, exec) {
  const attachments = ctx2.get("attachments");
  if (attachments === void 0) throw new Error("no attachment store is mounted");
  const routed = exec.agent?.session.requestHeader()?.config;
  const provider = routed?.provider ?? exec.agent?.options.provider;
  const model = routed?.model ?? exec.agent?.options.model;
  const llm = ctx2.get("llm");
  if (provider === void 0 || model === void 0 || llm === void 0) {
    throw new Error("the current model route could not be resolved");
  }
  let info;
  try {
    info = await llm.resolveModelInfo(provider, model, exec.signal);
  } catch {
    throw new Error("the current model route could not be verified");
  }
  if (info.inputModalities === void 0 || !info.inputModalities.includes("image")) {
    throw new Error(`model "${model}" does not declare image input`);
  }
  if (exec.signal.aborted) throw new Error("the tool call was canceled before image storage");
  return attachments;
}
function imageDiagnostic(block, reason) {
  const mediaType = block.mimeType ?? "unknown media type";
  return `[image unavailable: ${mediaType}; ${reason}; raw image data remains available to programmatic callers]`;
}
async function prepareImageProjection(ctx2, exec, content, toolName) {
  const decoded = [];
  const validationErrors = /* @__PURE__ */ new Map();
  const imageIndexes = [];
  for (const [index, value] of content.entries()) {
    if (!isRecord(value) || value.type !== "image") continue;
    imageIndexes.push(index);
    try {
      decoded.push(decodeImage(value));
    } catch (error) {
      validationErrors.set(index, error.message);
    }
  }
  if (validationErrors.size > 0) {
    return projectContent(content, toolName, (block, index) => ({
      type: "text",
      text: imageDiagnostic(
        block,
        validationErrors.get(index) ?? "another image in the same result was invalid"
      )
    }));
  }
  let attachments;
  try {
    attachments = await resolveImageAdmission(ctx2, exec);
  } catch (error) {
    const reason = error.message;
    return projectContent(content, toolName, (block) => ({ type: "text", text: imageDiagnostic(block, reason) }));
  }
  try {
    const refs = await attachments.saveImages(decoded);
    const byIndex = new Map(imageIndexes.map((index, offset) => [index, refs[offset]]));
    return projectContent(content, toolName, (_block, index) => ({
      type: "image",
      attachment: byIndex.get(index)
    }));
  } catch (error) {
    const reason = isImageAdmissionError(error) ? `image admission rejected the result: ${error.message}` : "durable image storage rejected the result";
    return projectContent(content, toolName, (block) => ({
      type: "text",
      text: imageDiagnostic(block, reason)
    }));
  }
}
function extractText(mcpContent, toolName) {
  const content = projectContent(mcpContent, toolName);
  return content.map((block) => block.text).join("\n");
}
function projectContent(mcpContent, toolName, image = (block) => ({
  type: "text",
  text: imageDiagnostic(block, "this result was not admitted to durable model context")
})) {
  const projected = [];
  const text = [];
  const flushText = () => {
    if (text.length === 0) return;
    projected.push({ type: "text", text: text.splice(0).join("\n") });
  };
  for (const [index, value] of mcpContent.entries()) {
    if (!isRecord(value)) {
      text.push("[unsupported MCP content block: expected an object]");
      continue;
    }
    const block = value;
    switch (block.type) {
      case "text":
        if (block.text !== void 0) text.push(block.text);
        break;
      case "image":
        flushText();
        projected.push(image(block, index));
        break;
      case "resource_link":
        if (block.name === void 0 || block.uri === void 0) {
          text.push("[resource link unavailable: the MCP block is missing its name or URI]");
        } else {
          text.push(`Resource link: ${block.name} (${block.uri})`);
        }
        break;
      case "audio":
        text.push(`[audio result unsupported: ${block.mimeType ?? "unknown media type"}; raw audio data remains available to programmatic callers]`);
        break;
      case "resource":
        text.push("[embedded resource unsupported; raw resource data remains available to programmatic callers]");
        break;
      default:
        text.push(`[unsupported MCP content type: ${block.type}]`);
    }
  }
  flushText();
  return projected.length > 0 ? projected : [{ type: "text", text: `(${toolName} returned no model-visible content)` }];
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/connection.ts
var RECONNECT_DEFAULTS = Object.freeze({
  enabled: true,
  initialDelayMs: 500,
  maxDelayMs: 3e4,
  maxAttempts: 10
});
var DEFAULT_MAX_INSTRUCTION_BYTES = 32768;
var GENERATION_CLOSE_TIMEOUT_MS = 5e3;
function resolveReconnectPolicy(config, path) {
  if (config !== void 0) {
    for (const key of Object.keys(config)) {
      if (!Object.hasOwn(RECONNECT_DEFAULTS, key)) throw new Error(`${path}.${key} is not a reconnect option`);
    }
  }
  const enabled = config?.enabled ?? RECONNECT_DEFAULTS.enabled;
  const initialDelayMs = config?.initialDelayMs ?? RECONNECT_DEFAULTS.initialDelayMs;
  const maxDelayMs = config?.maxDelayMs ?? RECONNECT_DEFAULTS.maxDelayMs;
  const maxAttempts = config?.maxAttempts ?? RECONNECT_DEFAULTS.maxAttempts;
  if (!Number.isFinite(initialDelayMs) || initialDelayMs <= 0 || initialDelayMs > MAX_TIMER_DELAY_MS) {
    throw new Error(`${path}.initialDelayMs must be a positive finite number no greater than ${MAX_TIMER_DELAY_MS}`);
  }
  if (!Number.isFinite(maxDelayMs) || maxDelayMs <= 0 || maxDelayMs > MAX_TIMER_DELAY_MS) {
    throw new Error(`${path}.maxDelayMs must be a positive finite number no greater than ${MAX_TIMER_DELAY_MS}`);
  }
  if (initialDelayMs > maxDelayMs) {
    throw new Error(`${path}.initialDelayMs must be less than or equal to maxDelayMs`);
  }
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new Error(`${path}.maxAttempts must be a positive integer`);
  }
  return Object.freeze({ enabled, initialDelayMs, maxDelayMs, maxAttempts });
}
function startConnection(ctx2, config, policy) {
  const label = `mcp-client(${config.serverName})`;
  const incompleteDisposalMessage = `${label}: transport closure could not be confirmed during disposal \u2014 server shutdown may be incomplete`;
  const opts = {
    registrationFailure: "contain",
    serverName: config.serverName,
    toolCallTimeoutMs: config.toolCallTimeoutMs
  };
  const startupOpts = config.failOnStartupError ? { ...opts, registrationFailure: "throw" } : opts;
  let disposed = false;
  const maxInstructionBytes = config.maxInstructionBytes ?? DEFAULT_MAX_INSTRUCTION_BYTES;
  let serverInstructions = "";
  let client;
  let closeClient;
  let disposers = /* @__PURE__ */ new Map();
  let reconnectTimer;
  let failedAttempts = 0;
  let connectedAt;
  let firstAttemptError;
  const isCurrent = (generation) => !disposed && client === generation;
  let syncChain = Promise.resolve();
  function enqueueSync(generation, syncOpts = opts) {
    const run = syncChain.then(async () => {
      if (!isCurrent(generation)) return;
      disposers = await syncTools(generation, ctx2, syncOpts, disposers);
    });
    syncChain = run.catch(() => {
    });
    return run;
  }
  function generationDown(generation) {
    if (!isCurrent(generation)) return;
    client = void 0;
    closeClient = void 0;
    scheduleReconnect();
  }
  function settleFailedGeneration(generation, quiesced) {
    if (!isCurrent(generation)) return;
    if (!quiesced) {
      client = void 0;
      closeClient = void 0;
      ctx2.logger.error(`${label}: failed generation could not confirm transport closure \u2014 reconnect stopped to avoid overlapping server processes; reload the plugin or restart the Host to retry`);
      return;
    }
    generationDown(generation);
  }
  function waitForClose(closed) {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve(false);
      }, GENERATION_CLOSE_TIMEOUT_MS);
      timeout.unref();
      void closed.then(() => {
        clearTimeout(timeout);
        resolve(true);
      });
    });
  }
  function scheduleReconnect() {
    const lostEstablishedConnection = connectedAt !== void 0;
    if (!policy.enabled) {
      const message = lostEstablishedConnection ? "connection lost and reconnect is disabled \u2014 registered tools will fail until an HMR reload or Host restart" : "connection failed and reconnect is disabled \u2014 no tools were registered; reload the plugin or restart the Host to connect";
      ctx2.logger.error(`${label}: ${message}`);
      return;
    }
    if (connectedAt !== void 0 && Date.now() - connectedAt >= policy.maxDelayMs) failedAttempts = 0;
    connectedAt = void 0;
    failedAttempts += 1;
    if (failedAttempts > policy.maxAttempts) {
      syncChain = syncChain.then(() => {
        for (const dispose of disposers.values()) dispose();
        disposers = /* @__PURE__ */ new Map();
        serverInstructions = "";
      });
      ctx2.logger.error(`${label}: giving up after ${policy.maxAttempts} consecutive failed reconnect attempts \u2014 tools unregistered; reload the plugin or restart the Host to reconnect`);
      return;
    }
    const delayMs = Math.min(policy.maxDelayMs, policy.initialDelayMs * 2 ** (failedAttempts - 1));
    const action = lostEstablishedConnection ? "connection lost; reconnecting" : "connection failed; retrying";
    ctx2.logger.warn(`${label}: ${action} in ${delayMs}ms (attempt ${failedAttempts}/${policy.maxAttempts})`);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = void 0;
      settling = connectGeneration(false);
    }, delayMs);
    reconnectTimer.unref();
  }
  async function connectGeneration(startup) {
    const generation = new Client(
      { name: "dsh-mcp-client", version: "0.0.1" },
      {
        capabilities: {},
        versionNegotiation: { mode: "auto" },
        listChanged: {
          tools: {
            autoRefresh: false,
            debounceMs: 0,
            onChanged: () => {
              void refreshTools();
            }
          }
        }
      }
    );
    const closed = Promise.withResolvers();
    let attemptSettled = false;
    let closeObserved = false;
    let transport;
    const hasClosed = () => closeObserved;
    client = generation;
    closeClient = closeGeneration;
    generation.onclose = () => {
      closeObserved = true;
      closed.resolve();
      if (attemptSettled) generationDown(generation);
    };
    async function closeGeneration() {
      const attached = generation.transport !== void 0;
      try {
        await (attached ? generation.close() : transport?.close());
      } catch (_error) {
        if (!attached) return hasClosed();
      }
      return !attached || hasClosed() || await waitForClose(closed.promise);
    }
    async function refreshTools() {
      if (!isCurrent(generation)) return;
      ctx2.logger.info(`${label}: tool list changed, re-syncing`);
      try {
        await enqueueSync(generation);
      } catch (error) {
        if (!disposed) ctx2.logger.error(`${label}: tool re-sync failed: ${String(error)}`);
      }
    }
    let instructions;
    try {
      transport = createTransport(config);
      await generation.connect(transport);
      if (hasClosed()) {
        attemptSettled = true;
        generationDown(generation);
        return;
      }
      if (!isCurrent(generation)) {
        if (!await closeGeneration()) ctx2.logger.error(incompleteDisposalMessage);
        return;
      }
      const serverText = generation.getInstructions()?.trimEnd() ?? "";
      instructions = serverText ? `### MCP server: ${config.serverName}

${serverText}` : "";
      if (Buffer.byteLength(instructions) > maxInstructionBytes) {
        throw new Error(`${label}: server instructions exceed maxInstructionBytes (${maxInstructionBytes})`);
      }
      await enqueueSync(generation, startup ? startupOpts : opts);
    } catch (error) {
      if (firstAttemptError === void 0) firstAttemptError = error;
      if (isCurrent(generation)) ctx2.logger.warn(`${label}: connection attempt failed: ${String(error)}`);
      const quiesced = await closeGeneration();
      attemptSettled = true;
      settleFailedGeneration(generation, quiesced);
      return;
    }
    attemptSettled = true;
    if (hasClosed()) {
      generationDown(generation);
      return;
    }
    if (!isCurrent(generation)) return;
    serverInstructions = instructions;
    connectedAt = Date.now();
    if (failedAttempts > 0) ctx2.logger.info(`${label}: reconnected and re-synced tools (attempt ${failedAttempts}/${policy.maxAttempts})`);
  }
  let settling = connectGeneration(true);
  const ready = settling.then(() => {
    if (client !== void 0) return {};
    return { error: firstAttemptError ?? new Error(`${label}: initial connection failed`) };
  });
  return {
    ready,
    instructions: () => serverInstructions,
    resources: {
      async request(request, exec) {
        const generation = client;
        if (!generation || connectedAt === void 0) throw new Error(`${label}: server is disconnected`);
        const options = { signal: exec.signal, timeout: config.toolCallTimeoutMs };
        const listable = generation.getServerCapabilities()?.resources !== void 0;
        switch (request.method) {
          case "resources/list":
            return listable ? await generation.listResources(
              request.cursor === void 0 ? void 0 : { cursor: request.cursor },
              options
            ) : { resources: [] };
          case "resources/templates/list":
            return listable ? await generation.listResourceTemplates(
              request.cursor === void 0 ? void 0 : { cursor: request.cursor },
              options
            ) : { resourceTemplates: [] };
          case "resources/read":
            return await generation.readResource({ uri: request.uri }, options);
          /* v8 ignore next 2 -- resource requests are the closed, typed tool operation union */
          default:
            return assertNever(request);
        }
      }
    },
    async dispose() {
      disposed = true;
      serverInstructions = "";
      if (reconnectTimer !== void 0) {
        clearTimeout(reconnectTimer);
        reconnectTimer = void 0;
      }
      const close = closeClient;
      client = void 0;
      closeClient = void 0;
      if (close !== void 0 && !await close()) {
        ctx2.logger.error(incompleteDisposalMessage);
      }
      await settling;
      await syncChain;
      for (const dispose of disposers.values()) dispose();
      disposers = /* @__PURE__ */ new Map();
    }
  };
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/server-context.ts
function registerServerContext(ctx2, server, connection) {
  ctx2.inject(["mcpResources"], (inner) => {
    inner.mcpResources.register(server, connection.resources);
  });
  ctx2.inject(["systemPrompt"], (inner) => {
    inner.systemPrompt.section({
      name: `mcp:${server}`,
      order: inner.systemPrompt.getSectionOrder("MCP_SERVERS"),
      interpolate: false,
      text: () => connection.instructions()
    });
  });
}

// third_party/dsh-cua/packages/mcp/mcp-client/src/index.ts
var name = "mcp-client";
var inject = ["tools"];
var DEFAULT_TOOL_CALL_TIMEOUT_MS = 6e4;
var SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;
var activeServerNames = /* @__PURE__ */ new WeakMap();
var Reconnect = z.object({
  enabled: z.boolean().default(RECONNECT_DEFAULTS.enabled),
  initialDelayMs: z.number().min(1).max(MAX_TIMER_DELAY_MS).default(RECONNECT_DEFAULTS.initialDelayMs),
  maxDelayMs: z.number().min(1).max(MAX_TIMER_DELAY_MS).default(RECONNECT_DEFAULTS.maxDelayMs),
  maxAttempts: z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER).default(RECONNECT_DEFAULTS.maxAttempts)
});
var Config = z.union([
  z.object({
    transport: z.const("stdio"),
    serverName: z.string().required().pattern(SERVER_NAME_PATTERN),
    command: z.string().required(),
    args: z.array(String).default([]),
    env: z.dict(String).default({}),
    cwd: z.string().default(""),
    toolCallTimeoutMs: z.number().default(DEFAULT_TOOL_CALL_TIMEOUT_MS),
    failOnStartupError: z.boolean().default(false),
    maxInstructionBytes: z.number().step(1).min(1).default(DEFAULT_MAX_INSTRUCTION_BYTES),
    reconnect: Reconnect
  }),
  z.object({
    transport: z.const("streamable-http"),
    serverName: z.string().required().pattern(SERVER_NAME_PATTERN),
    url: z.string().required(),
    headers: z.dict(String).default({}),
    toolCallTimeoutMs: z.number().default(DEFAULT_TOOL_CALL_TIMEOUT_MS),
    failOnStartupError: z.boolean().default(false),
    maxInstructionBytes: z.number().step(1).min(1).default(DEFAULT_MAX_INSTRUCTION_BYTES),
    reconnect: Reconnect
  })
]);
async function apply(ctx2, config) {
  const reconnect = resolveReconnectPolicy(config.reconnect, `mcp-client(${config.serverName}): reconnect`);
  ctx2.effect(() => {
    const owner = scopeOf(ctx2) ?? ctx2.root;
    let names = activeServerNames.get(owner);
    if (!names) {
      names = /* @__PURE__ */ new Set();
      activeServerNames.set(owner, names);
    }
    if (names.has(config.serverName)) {
      throw new Error(
        `mcp-client: serverName "${config.serverName}" is already in use by another mcp-client instance \u2014 pick a unique serverName in cordis.yml`
      );
    }
    names.add(config.serverName);
    return () => void names.delete(config.serverName);
  }, "mcp-client.serverName");
  const connection = startConnection(ctx2, config, reconnect);
  registerServerContext(ctx2, config.serverName, connection);
  let stopping;
  const dispose = () => stopping ??= connection.dispose();
  ctx2.on("internal/plugin", (fiber) => {
    if (fiber !== ctx2.fiber || fiber.uid !== null) return;
    return dispose();
  }, { global: true });
  ctx2.effect(() => dispose, "mcp-client.connection");
  const outcome = await connection.ready;
  if (outcome.error !== void 0 && config.failOnStartupError) {
    throw new Error(`mcp-client(${config.serverName}): initial connection or tool synchronization failed`, { cause: outcome.error });
  }
}

// third_party/dsh-cua/packages/experimental/computer-use-cua-driver-mcp/src/index.ts
var name2 = "experimental-computer-use-cua-driver-mcp";
var inject2 = ["computerUse", "tools"];
var Config2 = z2.object({
  command: z2.string().pattern(/[^\s]/u).default("cua-driver"),
  args: z2.array(String).default(["mcp"]),
  toolCallTimeoutMs: z2.number().min(1),
  reconnect: z2.object({
    enabled: z2.boolean(),
    initialDelayMs: z2.number().min(1),
    maxDelayMs: z2.number().min(1),
    maxAttempts: z2.number().min(1).step(1)
  })
});
async function apply2(ctx2, config) {
  const connection = Config({
    command: config.command,
    args: config.args,
    ...config.toolCallTimeoutMs === void 0 ? {} : { toolCallTimeoutMs: config.toolCallTimeoutMs },
    reconnect: config.reconnect,
    transport: "stdio",
    serverName: "cua-driver-mcp",
    failOnStartupError: true
  });
  let child;
  ctx2.effect(function* () {
    yield ctx2.computerUse.register(ComputerUseProviderName("cua-driver-mcp"));
    child = ctx2.plugin(src_exports, connection);
    yield child.dispose;
  }, "computer-use-cua-driver-mcp.connection");
  await child.await();
}

// cua-host.ts
import { createInterface } from "node:readline";
var ctx = new Context3();
var definitions = /* @__PURE__ */ new Map();
var prefix = "mcp__cua-driver-mcp__";
var emit = (o) => process.stdout.write(JSON.stringify(o) + "\n");
async function fitImages(result) {
  const limit = 192e3;
  if (!result?.content?.some((b) => b.type === "image") || Buffer.byteLength(JSON.stringify(result)) <= limit) return result;
  const images = result.content.filter((b) => b.type === "image");
  const { default: sharp } = await import("sharp");
  for (const quality of [82, 63, 45]) {
    const blocks = await Promise.all(images.map(async (b) => ({
      ...b,
      mimeType: "image/jpeg",
      data: (await sharp(Buffer.from(b.data, "base64")).flatten({ background: "#fff" }).jpeg({ quality }).toBuffer()).toString("base64")
    })));
    let i = 0;
    const candidate = { ...result, content: result.content.map((b) => b.type === "image" ? blocks[i++] : b) };
    if (Buffer.byteLength(JSON.stringify(candidate)) <= limit) return candidate;
  }
  throw new Error("\u622A\u56FE\u8D85\u8FC7\u4F20\u8F93\u4E0A\u9650\uFF1B\u8BF7\u7F29\u5C0F\u9009\u5B9A\u7A97\u53E3\u6216\u4F7F\u7528\u9A71\u52A8\u7684\u5C40\u90E8\u89C2\u5BDF\u52A8\u4F5C\u3002");
}
await ctx.plugin((scope) => scope.provide("tools", { register(def) {
  if (!def.name.startsWith(prefix)) throw new Error("Unexpected provider");
  const key = def.name.slice(prefix.length);
  definitions.set(key, def);
  return () => {
    if (definitions.get(key) === def) definitions.delete(key);
  };
} }));
async function invoke(name3, args) {
  const def = definitions.get(name3);
  if (!def) throw new Error("CUA action unavailable: " + name3);
  return def.execute(args, { signal: AbortSignal.timeout(35e3) });
}
async function permissions() {
  return (await invoke("check_permissions", { prompt: false })).structuredContent;
}
try {
  await ctx.plugin(src_default);
  await ctx.plugin(src_exports2, { command: process.argv[2], args: ["mcp"], toolCallTimeoutMs: 3e4 });
  emit({ ready: true });
  for await (const line of createInterface({ input: process.stdin })) {
    const { id, op, action, payload } = JSON.parse(line);
    try {
      let result;
      if (op === "check") result = { permissions: await permissions() };
      else if (op === "list") {
        const access = await permissions();
        result = { permissions: access, tools: [...definitions].map(([name3, x]) => ({ name: name3, description: x.description, inputSchema: x.parameters })) };
      } else if (op === "call") {
        result = await fitImages(await invoke(action, payload));
      } else throw new Error("Unknown Bridge operation");
      emit({ id, result });
    } catch (e) {
      emit({ id, error: String(e instanceof Error ? e.message : e) });
    }
  }
} finally {
  await ctx.fiber.dispose();
}
