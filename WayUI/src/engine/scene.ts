// ─────────────────────────────────────────────
// WayUI Scene Manager
// ─────────────────────────────────────────────
import { Entity, createEntity } from './entities';
import type { EntityConfig, Scene, SceneConfig, ComponentDefRegistry } from './types';
import { createComponentRegistry } from './components';

export class SceneManager {
  private _scenes: Map<string, Scene> = new Map();
  private _active: Scene | null = null;
  private _componentRegistry: ComponentDefRegistry = createComponentRegistry();
  private _onSceneChange: ((from: string | null, to: string) => void) | null = null;

  get active(): Scene | null {
    return this._active;
  }

  get activeName(): string | null {
    return this._active?.name ?? null;
  }

  get scenes(): Map<string, Scene> {
    return this._scenes;
  }

  get componentRegistry(): ComponentDefRegistry {
    return this._componentRegistry;
  }

  registerScene(config: SceneConfig): Scene {
    const name = config.name ?? 'default';
    const entities = new Map<string, Entity>();

    for (const ec of config.entities ?? []) {
      const ent = createEntity(ec);
      ent.setScene(name);
      entities.set(ent.id, ent);
    }

    const scene: Scene = {
      name,
      entities,
      background: config.background ?? null,
      active: name === this._active?.name,
    };

    this._scenes.set(name, scene);
    if (!this._active) this._active = scene;
    return scene;
  }

  loadScene(name: string): Scene {
    const scene = this._scenes.get(name);
    if (!scene) {
      throw new Error(`Scene "${name}" not found`);
    }
    const from = this._active?.name ?? null;
    this._active = scene;
    this._onSceneChange?.(from, name);
    return scene;
  }

  addEntity(config: EntityConfig = {}): Entity {
    const ent = createEntity(config);
    ent.setScene(this._active?.name ?? null);
    this._active?.entities.set(ent.id, ent);
    return ent;
  }

  removeEntity(id: string): void {
    this._active?.entities.delete(id);
  }

  getEntity(id: string): Entity | undefined {
    return this._active?.entities.get(id);
  }

  findEntitiesByTag(tag: string): Entity[] {
    if (!this._active) return [];
    return [...this._active.entities.values()].filter(
      (e) => e instanceof Entity && e.hasTag(tag)
    );
  }

  findEntityByName(name: string): Entity | undefined {
    if (!this._active) return undefined;
    return [...this._active.entities.values()].find(
      (e) => e.name === name
    );
  }

  onSceneChange(handler: ((from: string | null, to: string) => void) | null): void {
    this._onSceneChange = handler;
  }

  update(dt: number): void {
    if (!this._active) return;
    for (const ent of this._active.entities.values()) {
      ent.update(dt);
    }
  }

  render(ctx: unknown): void {
    if (!this._active) return;
    for (const ent of this._active.entities.values()) {
      ent.render(ctx);
    }
  }

  clear(): void {
    this._scenes.clear();
    this._active = null;
  }
}

export function createSceneManager(): SceneManager {
  return new SceneManager();
}
