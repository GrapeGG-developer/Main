// ─────────────────────────────────────────────
// WayUI Core Types
// ─────────────────────────────────────────────

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Color {
  r: number; // 0-255
  g: number;
  b: number;
  a: number; // 0-1
}

export type ColorPreset =
  | 'white' | 'black' | 'red' | 'green' | 'blue'
  | 'yellow' | 'cyan' | 'magenta' | 'orange' | 'gray'
  | 'transparent';

export type TextAlign = 'left' | 'center' | 'right';
export type VerticalAlign = 'top' | 'middle' | 'bottom';

export type EventCallback = (event?: unknown) => void;

export interface GameConfig {
  width?: number;
  height?: number;
  title?: string;
  fps?: number;
  backgroundColor?: string;
  vsync?: boolean;
  fullscreen?: boolean;
}

export interface EntityConfig {
  x?: number;
  y?: number;
  z?: number;
  w?: number;
  h?: number;
  color?: string;
  text?: string;
  name?: string;
  tags?: string[];
  enabled?: boolean;
}

export interface SceneConfig {
  name?: string;
  entities?: EntityConfig[];
  background?: string;
}

export interface InputState {
  keys: Record<string, boolean>;
  mouseX: number;
  mouseY: number;
  mouseDown: boolean;
  mouseRightDown: boolean;
  mouseWheel: number;
  pressedKeys: string[];
  releasedKeys: string[];
}

export interface Timer {
  id: string;
  interval: number; // seconds
  callback: EventCallback;
  remaining: number;
  active: boolean;
  loops: boolean;
}

export interface Scene {
  name: string;
  entities: Map<string, import('./entities').Entity>;
  background: string | null;
  active: boolean;
}

export interface Component {
  entity: unknown;
  enabled: boolean;
  init(): void;
  destroy(): void;
}

export interface ComponentDef {
  type: string;
  create(): Component;
}

export interface ComponentDefRegistry {
  get(type: string): ComponentDef | undefined;
  has(type: string): boolean;
  set(type: string, def: ComponentDef): void;
  keys(): IterableIterator<string>;
}

export interface WayUIHost {
  width: number;
  height: number;
  clearBackground(color?: string): void;
  requestRender(): void;
}
