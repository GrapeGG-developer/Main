// ─────────────────────────────────────────────
// WayUI Built-in Components
// ─────────────────────────────────────────────
import type { Component, ComponentDef, ComponentDefRegistry, WayUIHost } from './types';
import type { Entity } from './entities';

// ── Transform ────────────────────────────────
export class TransformComponent implements Component {
  entity: unknown;
  enabled = true;
  position: [number, number, number] = [0, 0, 0];
  scale: [number, number] = [1, 1];
  rotation: number = 0;

  get x() { return this.position[0]; }
  get y() { return this.position[1]; }
  get z() { return this.position[2]; }

  setPosition(x: number, y: number, z = 0): void {
    this.position = [x, y, z];
    const ent = this.entity as Entity;
    ent.x = x;
    ent.y = y;
    ent.z = z;
  }

  init(): void {
    const ent = this.entity as Entity;
    this.position = [ent.x, ent.y, ent.z];
    this.scale = [ent.w || 1, ent.h || 1];
  }

  destroy(): void {}
}

// ── Sprite ───────────────────────────────────
export class SpriteComponent implements Component {
  entity: unknown;
  enabled = true;
  color: string = '#ffffff';
  text: string = '';
  fontSize: number = 16;

  init(): void {
    const ent = this.entity as Entity;
    this.color = ent.color;
    this.text = ent.text;
  }

  render(_ctx: unknown): void {
    const ent = this.entity as Entity;
    if (ent.w > 0 && ent.h > 0) {
      console.log(`[render] rect (${ent.x},${ent.y}) ${ent.w}x${ent.h} color=${this.color}`);
    }
    if (this.text) {
      console.log(`[render] text "${this.text}" at (${ent.x},${ent.y})`);
    }
  }

  destroy(): void {}
}

// ── Text ─────────────────────────────────────
export class TextComponent implements Component {
  entity: unknown;
  enabled = true;
  text: string = '';
  fontSize: number = 16;
  color: string = '#ffffff';

  init(): void {
    const ent = this.entity as Entity;
    this.text = ent.text;
    this.color = ent.color;
  }

  render(_ctx: unknown): void {
    const ent = this.entity as Entity;
    if (this.text) {
      console.log(`[text] "${this.text}" at (${ent.x},${ent.y}) size=${this.fontSize}`);
    }
  }

  destroy(): void {}
}

// ── Behavior ─────────────────────────────────
export class BehaviorComponent implements Component {
  entity: unknown;
  enabled = true;
  private _onUpdate: ((dt: number) => void) | null = null;
  private _onStart: (() => void) | null = null;
  private _onDestroy: (() => void) | null = null;
  private started = false;

  onStart(fn: () => void): void {
    this._onStart = fn;
  }

  onUpdate(fn: (dt: number) => void): void {
    this._onUpdate = fn;
  }

  onDestroy(fn: () => void): void {
    this._onDestroy = fn;
  }

  init(): void {}

  update(dt: number): void {
    if (!this.started) {
      this.started = true;
      this._onStart?.();
    }
    this._onUpdate?.(dt);
  }

  destroy(): void {
    this._onDestroy?.();
    this.enabled = false;
  }
}

// ── Input ────────────────────────────────────
export class InputComponent implements Component {
  entity: unknown;
  enabled = true;
  private _onKey: ((key: string, pressed: boolean) => void) | null = null;

  onKey(handler: (key: string, pressed: boolean) => void): void {
    this._onKey = handler;
  }

  init(): void {}

  destroy(): void {
    this._onKey = null;
    this.enabled = false;
  }
}

// ── Timer ────────────────────────────────────
export class TimerComponent implements Component {
  entity: unknown;
  enabled = true;
  private _callback: ((remaining: number) => void) | null = null;
  private _interval: number = 1;
  private _remaining: number = 0;

  start(interval: number, callback: (remaining: number) => void): void {
    this._interval = interval;
    this._remaining = interval;
    this._callback = callback;
  }

  init(): void {}

  update(dt: number): void {
    if (!this._callback) return;
    this._remaining -= dt;
    if (this._remaining <= 0) {
      this._callback(this._remaining);
      this._remaining = this._interval;
    }
  }

  destroy(): void {
    this._callback = null;
    this.enabled = false;
  }
}

// ── Collider ─────────────────────────────────
export class ColliderComponent implements Component {
  entity: unknown;
  enabled = true;
  type: 'box' | 'circle' = 'box';
  radius: number = 0;

  init(): void {
    const ent = this.entity as Entity;
    this.radius = ent.w > 0 ? ent.w / 2 : 0;
  }

  destroy(): void {}

  intersects(other: ColliderComponent): boolean {
    const a = this.entity as Entity;
    const b = other.entity as Entity;
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }
}

// ── Registry ─────────────────────────────────
function makeDef(type: string, factory: () => Component): ComponentDef {
  return { type, create: factory };
}

export function createComponentRegistry(): ComponentDefRegistry {
  const map = new Map<string, ComponentDef>();

  const defs: ComponentDef[] = [
    makeDef('Transform',  () => new TransformComponent()),
    makeDef('Sprite',     () => new SpriteComponent()),
    makeDef('Text',       () => new TextComponent()),
    makeDef('Behavior',   () => new BehaviorComponent()),
    makeDef('Input',      () => new InputComponent()),
    makeDef('Timer',      () => new TimerComponent()),
    makeDef('Collider',   () => new ColliderComponent()),
  ];

  for (const def of defs) {
    map.set(def.type, def);
  }

  return {
    get: (t: string) => map.get(t),
    has: (t: string) => map.has(t),
    set: (t: string, d: ComponentDef) => { map.set(t, d); },
    keys: () => map.keys(),
  };
}
