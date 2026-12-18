// ─────────────────────────────────────────────
// WayUI Engine — main entry point
// Decouples logic from rendering. The engine owns the game loop,
// entity/scene/timer/input state, and dispatches to a renderer.
// ─────────────────────────────────────────────
import { Entity } from './entities';
import { SceneManager, createSceneManager } from './scene';
import { InputManager, createInputManager } from './input';
import { TimerManager, createTimerManager } from './timers';
import { CanvasRenderer, ConsoleRenderer, type RendererBackend } from './renderer';
import { createComponentRegistry } from './components';
import type {
  GameConfig,
  EntityConfig,
  SceneConfig,
  ComponentDefRegistry,
  EventCallback,
  WayUIHost,
} from './types';

export class WayUIEngine {
  readonly config: Required<GameConfig>;
  readonly sceneManager: SceneManager;
  readonly input: InputManager;
  readonly timers: TimerManager;
  readonly componentRegistry: ComponentDefRegistry;
  private _renderer: RendererBackend;
  private _host: WayUIHost | null = null;
  private _frame: number = 0;
  private _running: boolean = false;
  private _paused: boolean = false;
  private _onFrameCbs: EventCallback[] = [];
  private _onDestroyCbs: EventCallback[] = [];

  constructor(config: GameConfig = {}) {
    this.config = {
      width: config.width ?? 800,
      height: config.height ?? 600,
      title: config.title ?? 'WayUI Game',
      fps: config.fps ?? 60,
      backgroundColor: config.backgroundColor ?? '#1a1a2e',
      vsync: config.vsync ?? true,
      fullscreen: config.fullscreen ?? false,
    };

    this.sceneManager = createSceneManager();
    this.input = createInputManager();
    this.timers = createTimerManager();
    this.componentRegistry = createComponentRegistry();
    this._renderer = new CanvasRenderer();
  }

  get frame(): number {
    return this._frame;
  }

  get running(): boolean {
    return this._running;
  }

  get paused(): boolean {
    return this._paused;
  }

  get activeSceneName(): string | null {
    return this.sceneManager.activeName;
  }

  attachHost(host: WayUIHost): void {
    this._host = host;
    this._renderer = new CanvasRenderer();
  }

  useConsoleRenderer(): ConsoleRenderer {
    const cr = new ConsoleRenderer();
    this._renderer = cr;
    return cr;
  }

  registerScene(config: SceneConfig): void {
    this.sceneManager.registerScene(config);
  }

  loadScene(name: string): void {
    this.sceneManager.loadScene(name);
  }

  addEntity(config: EntityConfig = {}): Entity {
    return this.sceneManager.addEntity(config);
  }

  setPaused(paused: boolean): void {
    this._paused = paused;
  }

  onFrame(cb: EventCallback): void {
    this._onFrameCbs.push(cb);
  }

  onDestroy(cb: EventCallback): void {
    this._onDestroyCbs.push(cb);
  }

  /** Single-frame tick — useful for testing. */
  tick(dtMs: number = 16.67): void {
    const dt = dtMs / 1000;
    this._frame++;
    this._onFrameCbs.forEach((cb) => cb());

    if (!this._paused) {
      this.sceneManager.update(dt);
      this.timers.update(dt);
      this.input.endFrame();
    }

    const host: WayUIHost = this._host ?? {
      width: this.config.width,
      height: this.config.height,
      clearBackground: () => {},
      requestRender: () => {},
    };

    this._renderer.render(host, this._frame, dt);
  }

  clearScene(): void {
    if (!this.sceneManager.active) return;
    for (const ent of this.sceneManager.active.entities.values()) {
      ent.destroy();
    }
  }

  destroy(): void {
    this._running = false;
    this.clearScene();
    this.sceneManager.clear();
    this.timers.clear();
    this._onDestroyCbs.forEach((cb) => cb());
    this._onDestroyCbs = [];
  }
}

export function createEngine(config: GameConfig = {}): WayUIEngine {
  return new WayUIEngine(config);
}

// Re-export everything
export * from './entities';
export * from './scene';
export * from './input';
export * from './timers';
export * from './components';
export * from './renderer';
export type * from './types';
