// ─────────────────────────────────────────────
// WayUI Timer System
// ─────────────────────────────────────────────
import type { Timer, EventCallback } from './types';

let timerIdCounter = 0;

export class TimerManager {
  private _timers: Map<string, Timer> = new Map();
  private _onTick: ((timer: Timer, remaining: number) => void) | null = null;

  constructor(onTick?: (timer: Timer, remaining: number) => void) {
    this._onTick = onTick ?? null;
  }

  setInterval(callback: EventCallback, interval: number, loops = true): string {
    const id = `timer_${timerIdCounter++}`;
    this._timers.set(id, {
      id,
      interval,
      callback,
      remaining: interval,
      active: true,
      loops,
    });
    return id;
  }

  setTimeout(callback: EventCallback, delay: number): string {
    return this.setInterval(callback, delay, false);
  }

  clearInterval(id: string): void {
    const t = this._timers.get(id);
    if (t) t.active = false;
  }

  clearTimeout(id: string): void {
    this.clearInterval(id);
  }

  getTimer(id: string): Timer | undefined {
    return this._timers.get(id);
  }

  getTimers(): Timer[] {
    return [...this._timers.values()];
  }

  update(dt: number): void {
    for (const timer of this._timers.values()) {
      if (!timer.active) continue;
      timer.remaining -= dt;
      if (timer.remaining <= 0) {
        timer.callback();
        if (timer.loops) {
          timer.remaining = timer.interval;
        } else {
          timer.active = false;
        }
        this._onTick?.(timer, timer.remaining);
      }
    }
  }

  clear(): void {
    this._timers.clear();
  }
}

export function createTimerManager(onTick?: (timer: Timer, remaining: number) => void): TimerManager {
  return new TimerManager(onTick);
}
