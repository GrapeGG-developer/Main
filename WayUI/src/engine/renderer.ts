// ─────────────────────────────────────────────
// WayUI Renderer — decoupled rendering layer
// Renderers receive a frame snapshot and draw it;
// they never mutate game state.
// ─────────────────────────────────────────────
import type { WayUIHost } from './types';

export interface FrameSnapshot {
  frame: number;
  dt: number;
  width: number;
  height: number;
  background: string | null;
  entities: unknown[];
}

/**
 * A concrete renderer for a canvas-like host.
 */
export class CanvasRenderer {
  private _ctx: unknown = null;

  bind(ctx: unknown): void {
    this._ctx = ctx;
  }

  render(ctx: WayUIHost, frame: number, _dt: number): void {
    ctx.clearBackground();

    if (this._ctx && typeof (this._ctx as Record<string, unknown>).clearRect === 'function') {
      const c2d = this._ctx as CanvasRenderingContext2D;
      c2d.clearRect(0, 0, ctx.width, ctx.height);
      c2d.fillStyle = '#1a1a2e';
      c2d.fillRect(0, 0, ctx.width, ctx.height);
    } else {
      console.log(`[frame ${frame}] no canvas bound`);
    }

    ctx.requestRender();
  }
}

/**
 * A console renderer for headless / test environments.
 */
export class ConsoleRenderer {
  private _output: string[] = [];
  frameCount = 0;

  clear(): void {
    this._output = [];
  }

  log(line: string): void {
    this._output.push(line);
  }

  render(_ctx: WayUIHost, frame: number, dt: number): void {
    this.log(`frame=${frame} dt=${dt.toFixed(3)}`);
    this.frameCount = frame;
  }

  toString(): string {
    return this._output.join('\n');
  }
}

/**
 * Common interface for any renderer backend.
 */
export interface RendererBackend {
  render(ctx: WayUIHost, frame: number, dt: number): void;
}

