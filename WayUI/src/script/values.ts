// ─────────────────────────────────────────────
// WayScript Runtime Values
// ─────────────────────────────────────────────

export interface WsValue {
  kind: string;
  inspect(): string;
  isTruthy(): boolean;
}

// ── Numbers ───────────────────────────────────
export class WsNumber implements WsValue {
  readonly kind = 'number';
  constructor(public value: number) {}
  inspect(): string {
    return String(this.value);
  }
  isTruthy(): boolean {
    return this.value !== 0;
  }
}

// ── Strings ───────────────────────────────────
export class WsString implements WsValue {
  readonly kind = 'string';
  constructor(public value: string) {}
  inspect(): string {
    return `"${this.value}"`;
  }
  isTruthy(): boolean {
    return this.value.length > 0;
  }
}

// ── Booleans ─────────────────────────────────
export class WsBool implements WsValue {
  readonly kind = 'bool';
  constructor(public value: boolean) {}
  inspect(): string {
    return String(this.value);
  }
  isTruthy(): boolean {
    return this.value;
  }
}

// ── Null ──────────────────────────────────────
export class WsNull implements WsValue {
  readonly kind = 'null';
  inspect(): string {
    return 'null';
  }
  isTruthy(): boolean {
    return false;
  }
}

// ── Arrays ────────────────────────────────────
export class WsArray implements WsValue {
  readonly kind = 'array';
  constructor(public values: WsValue[]) {}

  get length(): number {
    return this.values.length;
  }

  get(index: number): WsValue {
    if (index < 0 || index >= this.values.length) return new WsNull();
    return this.values[index] as WsValue;
  }

  set(index: number, value: WsValue): void {
    if (index < 0 || index >= this.values.length) return;
    this.values[index] = value;
  }

  push(value: WsValue): void {
    this.values.push(value);
  }

  pop(): WsValue {
    return (this.values.pop() as WsValue) ?? new WsNull();
  }

  concat(other: WsArray): WsArray {
    return new WsArray([...this.values, ...other.values]);
  }

  slice(start: number, end?: number): WsArray {
    return new WsArray(this.values.slice(start, end));
  }

  filter(predicate: (v: WsValue) => boolean): WsArray {
    return new WsArray(this.values.filter(predicate));
  }

  map(transform: (v: WsValue) => WsValue): WsArray {
    return new WsArray(this.values.map(transform));
  }

  reduce(
    fn: (acc: WsValue, item: WsValue) => WsValue,
    initial?: WsValue
  ): WsValue {
    let acc: WsValue = initial ?? new WsNull();
    const start = initial ? 0 : 1;
    for (let i = start; i < this.values.length; i++) {
      acc = fn(acc, this.values[i] as WsValue);
    }
    return acc;
  }

  find(predicate: (v: WsValue) => boolean): WsValue {
    for (const v of this.values) {
      const val = v as WsValue;
      if (predicate(val)) return val;
    }
    return new WsNull();
  }

  some(predicate: (v: WsValue) => boolean): boolean {
    return this.values.some((v) => predicate(v as WsValue));
  }

  every(predicate: (v: WsValue) => boolean): boolean {
    return this.values.every((v) => predicate(v as WsValue));
  }

  indexOf(value: WsValue): number {
    return this.values.indexOf(value as WsValue);
  }

  reverse(): WsArray {
    return new WsArray([...this.values].reverse());
  }

  sort(compareFn?: (a: WsValue, b: WsValue) => number): WsArray {
    if (!compareFn) {
      return new WsArray([...this.values].sort((a, b) => {
        const aN = (a as WsNumber).value;
        const bN = (b as WsNumber).value;
        if (typeof aN === 'number' && typeof bN === 'number') return aN - bN;
        return 0;
      }));
    }
    return new WsArray([...this.values].sort(compareFn as (a: unknown, b: unknown) => number));
  }

  join(separator: string): string {
    return this.values
      .map((v) => {
        const val = v as WsValue;
        if (val instanceof WsString) return val.value;
        return val.inspect();
      })
      .join(separator);
  }

  inspect(): string {
    return `[${this.values.map((v) => (v as WsValue).inspect()).join(', ')}]`;
  }

  isTruthy(): boolean {
    return this.values.length > 0;
  }
}

// ── Dicts / Objects ───────────────────────────
export class WsDict implements WsValue {
  readonly kind = 'dict';
  private _values: Map<string, WsValue> = new Map();

  get(key: string): WsValue {
    return this._values.get(key) ?? new WsNull();
  }

  set(key: string, value: WsValue): void {
    this._values.set(key, value);
  }

  delete(key: string): boolean {
    return this._values.delete(key);
  }

  has(key: string): boolean {
    return this._values.has(key);
  }

  keys(): string[] {
    return [...this._values.keys()];
  }

  values(): WsValue[] {
    return [...this._values.values()];
  }

  entries(): Array<[string, WsValue]> {
    return [...this._values.entries()];
  }

  get length(): number {
    return this._values.size;
  }

  merge(other: WsDict): void {
    for (const [k, v] of other.entries()) {
      this._values.set(k, v);
    }
  }

  inspect(): string {
    const entries = [...this._values.entries()]
      .map(([k, v]) => `${JSON.stringify(k)}: ${v.inspect()}`)
      .join(', ');
    return `{ ${entries} }`;
  }

  isTruthy(): boolean {
    return this._values.size > 0;
  }
}

// ── WayScript Functions ──────────────────────
export class WsFunction implements WsValue {
  readonly kind = 'function';
  readonly params: string[];
  readonly isBuiltin: boolean;

  constructor(
    name: string,
    params: string[],
    public body: unknown, // AST block
    public closure: Record<string, WsValue> = {},
    isBuiltin = false,
    public nativeFn?: (...args: WsValue[]) => WsValue
  ) {
    this.params = params;
    this.isBuiltin = isBuiltin;
  }

  get name(): string {
    return this._name ?? 'anonymous';
  }
  private _name: string | null = null;
  set name(n: string) { this._name = n; }

  call(interpreter: unknown, args: WsValue[]): WsValue {
    if (this.isBuiltin && this.nativeFn) {
      return this.nativeFn(...args);
    }
    const interp = interpreter as {
      interpretFn: (fn: WsFunction, args: WsValue[]) => WsValue;
    };
    return interp.interpretFn(this, args);
  }

  inspect(): string {
    return `<fn ${this.name}>`;
  }

  isTruthy(): boolean {
    return true;
  }
}

// ── Helpers ───────────────────────────────────
export function toWsNumber(n: number): WsNumber {
  return new WsNumber(n);
}

export function toWsString(s: string): WsString {
  return new WsString(s);
}

export function toWsBool(b: boolean): WsBool {
  return new WsBool(b);
}

export function toWsNull(): WsNull {
  return new WsNull();
}

export function toWsValue(v: unknown): WsValue {
  if (v instanceof WsNumber || v instanceof WsString || v instanceof WsBool || v instanceof WsNull) {
    return v;
  }
  if (v instanceof WsArray || v instanceof WsDict || v instanceof WsFunction) {
    return v;
  }
  if (typeof v === 'number') return new WsNumber(v);
  if (typeof v === 'string') return new WsString(v);
  if (typeof v === 'boolean') return new WsBool(v);
  return new WsNull();
}
