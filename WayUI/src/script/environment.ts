// ─────────────────────────────────────────────
// WayScript Execution Environment (scope chain)
// ─────────────────────────────────────────────
import { WsValue, WsNull, toWsNull } from './values';

export class Environment {
  private _vars: Map<string, WsValue>;
  private _parent: Environment | null;

  constructor(parent: Environment | null = null) {
    this._vars = new Map();
    this._parent = parent;
  }

  get(name: string): WsValue {
    if (this._vars.has(name)) {
      return this._vars.get(name)!;
    }
    if (this._parent) {
      return this._parent.get(name);
    }
    throw new WayScriptError(`NameError: '${name}' is not defined`, 0, 0);
  }

  has(name: string): boolean {
    if (this._vars.has(name)) return true;
    if (this._parent) return this._parent.has(name);
    return false;
  }

  set(name: string, value: WsValue): void {
    if (this._vars.has(name)) {
      this._vars.set(name, value);
      return;
    }
    if (this._parent && this._parent.has(name)) {
      this._parent.set(name, value);
      return;
    }
    this._vars.set(name, value);
  }

  define(name: string, value: WsValue): void {
    this._vars.set(name, value);
  }

  delete(name: string): boolean {
    if (this._vars.delete(name)) return true;
    if (this._parent) return this._parent.delete(name);
    return false;
  }

  get parent(): Environment | null {
    return this._parent;
  }

  snapshot(): Record<string, WsValue> {
    const result: Record<string, WsValue> = {};
    const walk = (env: Environment): void => {
      for (const [k, v] of env._vars) {
        result[k] = v;
      }
      if (env._parent) walk(env._parent);
    };
    walk(this);
    return result;
  }
}

export class WayScriptError extends Error {
  constructor(
    message: string,
    public line: number,
    public col: number
  ) {
    super(message);
    this.name = 'WayScriptError';
  }
}

export { WsValue, WsNull, toWsNull };
