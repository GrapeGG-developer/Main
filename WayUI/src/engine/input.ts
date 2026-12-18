// ─────────────────────────────────────────────
// WayUI Input System
// ─────────────────────────────────────────────
import type { InputState } from './types';

export class InputManager {
  private _state: InputState;
  private _keyHandlers: Array<(key: string, pressed: boolean) => void> = [];
  private _mouseHandlers: Array<(x: number, y: number, down: boolean) => void> = [];
  private _wheelHandlers: Array<(delta: number) => void> = [];

  constructor() {
    this._state = {
      keys: {},
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseRightDown: false,
      mouseWheel: 0,
      pressedKeys: [],
      releasedKeys: [],
    };
  }

  get state(): Readonly<InputState> {
    return this._state;
  }

  get keyState(): Readonly<Record<string, boolean>> {
    return this._state.keys;
  }

  isKeyDown(key: string): boolean {
    return this._state.keys[key.toLowerCase()] === true;
  }

  wasPressed(key: string): boolean {
    return this._state.pressedKeys.includes(key.toLowerCase());
  }

  wasReleased(key: string): boolean {
    return this._state.releasedKeys.includes(key.toLowerCase());
  }

  isMouseAt(x: number, y: number, w: number, h: number): boolean {
    const s = this._state;
    return s.mouseX >= x && s.mouseX < x + w && s.mouseY >= y && s.mouseY < y + h;
  }

  handleKeyDown(key: string): void {
    const k = key.toLowerCase();
    if (!this._state.keys[k]) {
      this._state.pressedKeys.push(k);
      this._keyHandlers.forEach((h) => h(k, true));
    }
    this._state.keys[k] = true;
  }

  handleKeyUp(key: string): void {
    const k = key.toLowerCase();
    this._state.keys[k] = false;
    this._state.releasedKeys.push(k);
    this._keyHandlers.forEach((h) => h(k, false));
  }

  handleMouseMove(x: number, y: number): void {
    this._state.mouseX = x;
    this._state.mouseY = y;
  }

  handleMouseDown(button: 0 | 1 = 0): void {
    if (button === 0) this._state.mouseDown = true;
    if (button === 1) this._state.mouseRightDown = true;
    this._mouseHandlers.forEach((h) => h(this._state.mouseX, this._state.mouseY, true));
  }

  handleMouseUp(button: 0 | 1 = 0): void {
    if (button === 0) this._state.mouseDown = false;
    if (button === 1) this._state.mouseRightDown = false;
    this._mouseHandlers.forEach((h) => h(this._state.mouseX, this._state.mouseY, false));
  }

  handleWheel(delta: number): void {
    this._state.mouseWheel = delta;
    this._wheelHandlers.forEach((h) => h(delta));
  }

  endFrame(): void {
    this._state.pressedKeys = [];
    this._state.releasedKeys = [];
    this._state.mouseWheel = 0;
  }

  onKey(handler: (key: string, pressed: boolean) => void): () => void {
    this._keyHandlers.push(handler);
    return () => {
      const i = this._keyHandlers.indexOf(handler);
      if (i >= 0) this._keyHandlers.splice(i, 1);
    };
  }

  onMouse(handler: (x: number, y: number, down: boolean) => void): () => void {
    this._mouseHandlers.push(handler);
    return () => {
      const i = this._mouseHandlers.indexOf(handler);
      if (i >= 0) this._mouseHandlers.splice(i, 1);
    };
  }

  onWheel(handler: (delta: number) => void): () => void {
    this._wheelHandlers.push(handler);
    return () => {
      const i = this._wheelHandlers.indexOf(handler);
      if (i >= 0) this._wheelHandlers.splice(i, 1);
    };
  }
}

export function createInputManager(): InputManager {
  return new InputManager();
}
