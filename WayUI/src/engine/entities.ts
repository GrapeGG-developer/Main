// ─────────────────────────────────────────────
// WayUI Entity
// A lightweight data container for game objects.
// ─────────────────────────────────────────────
import type { EntityConfig, Component } from './types';

let entityCounter = 0;

export function nextEntityId(): string {
  return `ent_${entityCounter++}`;
}

export class Entity {
  readonly id: string;
  readonly name: string;
  readonly tags: Set<string>;
  enabled: boolean;

  x: number;
  y: number;
  z: number;
  w: number;
  h: number;

  color: string;
  text: string;
  opacity: number;
  visible: boolean;

  private _components: Map<string, Component>;
  private _scene: string | null;
  private _eventHandlers: Map<string, Array<(e?: unknown) => void>>;

  constructor(config: EntityConfig = {}) {
    this.id = nextEntityId();
    this.name = config.name ?? this.id;
    this.tags = new Set(config.tags ?? []);
    this.enabled = config.enabled !== false;

    this.x = config.x ?? 0;
    this.y = config.y ?? 0;
    this.z = config.z ?? 0;
    this.w = config.w ?? 0;
    this.h = config.h ?? 0;

    this.color = config.color ?? '#ffffff';
    this.text = config.text ?? '';
    this.opacity = 1;
    this.visible = true;

    this._components = new Map();
    this._scene = null;
    this._eventHandlers = new Map();
  }

  get components(): Map<string, Component> {
    return this._components;
  }

  get scene(): string | null {
    return this._scene;
  }

  setScene(name: string | null): void {
    this._scene = name;
  }

  hasTag(tag: string): boolean {
    return this.tags.has(tag);
  }

  addComponent(comp: Component, type: string): void {
    comp.entity = this;
    comp.enabled = true;
    comp.init();
    this._components.set(type, comp);
  }

  getComponent(type: string): Component | undefined {
    return this._components.get(type);
  }

  hasComponent(type: string): boolean {
    return this._components.has(type);
  }

  on(event: string, handler: (e?: unknown) => void): void {
    if (!this._eventHandlers.has(event)) {
      this._eventHandlers.set(event, []);
    }
    this._eventHandlers.get(event)!.push(handler);
  }

  emit(event: string, payload?: unknown): void {
    const handlers = this._eventHandlers.get(event);
    if (handlers) {
      for (const h of handlers) h(payload);
    }
  }

  update(dt: number): void {
    if (!this.enabled) return;
    for (const comp of this._components.values()) {
      if (comp.enabled) {
        const anyComp = comp as unknown as Record<string, unknown>;
        if (typeof anyComp.update === 'function') {
          (anyComp.update as (dt: number) => void)(dt);
        }
      }
    }
  }

  render(ctx: unknown): void {
    if (!this.enabled || !this.visible) return;
    for (const comp of this._components.values()) {
      if (comp.enabled) {
        const anyComp = comp as unknown as Record<string, unknown>;
        if (typeof anyComp.render === 'function') {
          (anyComp.render as (ctx: unknown) => void)(ctx);
        }
      }
    }
  }

  destroy(): void {
    for (const comp of this._components.values()) {
      comp.destroy();
    }
    this._components.clear();
    this._eventHandlers.clear();
    this.enabled = false;
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      name: this.name,
      x: this.x,
      y: this.y,
      z: this.z,
      w: this.w,
      h: this.h,
      color: this.color,
      text: this.text,
      opacity: this.opacity,
      visible: this.visible,
      tags: [...this.tags],
      enabled: this.enabled,
      scene: this._scene,
    };
  }
}

export function createEntity(config: EntityConfig = {}): Entity {
  return new Entity(config);
}
