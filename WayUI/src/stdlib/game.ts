// ─────────────────────────────────────────────
// WayScript Game Standard Library
// Binds WayUI engine capabilities into the WayScript runtime.
//
// Usage:
//   const interp = new Interpreter(options);
//   registerGameStdlib(interp, stdlibOptions);
//   interp.run(program);
// ─────────────────────────────────────────────
import type { Interpreter } from '../script/interpreter';
import type { WsValue } from '../script/values';
import {
  WsNumber,
  WsString,
  WsBool,
  WsArray,
  WsDict,
  WsFunction,
  toWsNull,
  toWsNumber,
  toWsBool,
  toWsString,
} from '../script/values';

export interface GameStdlibOptions {
  onEntityCreate?: (id: string, config: Record<string, unknown>) => void;
  onEntityRemove?: (id: string) => void;
  onSceneChange?: (from: string | null, to: string) => void;
  onKeyInput?: (key: string, pressed: boolean) => void;
  onTimerFire?: (id: string, remaining: number) => void;
  onLog?: (message: string) => void;
}

function makeBuiltin(name: string, params: string[], fn: (...args: WsValue[]) => WsValue): WsFunction {
  return new WsFunction(name, params, null, {}, true, fn);
}

export function registerGameStdlib(interp: Interpreter, options: GameStdlibOptions = {}): void {
  const log = (msg: string): void => options.onLog?.(msg);

  // ── Entity API ──
  const entity = makeBuiltin('entity', ['config'], (...args: WsValue[]) => {
    const config = args[0];
    const dict = new WsDict();
    if (config instanceof WsDict) {
      for (const [k, v] of config.entries()) dict.set(k, v);
    }
    log(`entity created: ${dict.inspect()}`);
    options.onEntityCreate?.('unknown', {});
    return dict;
  });

  const move = makeBuiltin('move', ['target', 'dx', 'dy'], (...args: WsValue[]) => {
    const target = args[0];
    const dx = args[1];
    const dy = args[2];
    if (target instanceof WsDict) {
      const cx = target.get('x') instanceof WsNumber ? (target.get('x') as WsNumber).value : 0;
      const cy = target.get('y') instanceof WsNumber ? (target.get('y') as WsNumber).value : 0;
      const nx = cx + (dx instanceof WsNumber ? dx.value : 0);
      const ny = cy + (dy instanceof WsNumber ? dy.value : 0);
      target.set('x', toWsNumber(nx));
      target.set('y', toWsNumber(ny));
      log(`entity moved to (${nx}, ${ny})`);
    }
    return toWsNull();
  });

  const spawn = makeBuiltin('spawn', ['config'], (...args: WsValue[]) => {
    const config = args[0];
    const dict = new WsDict();
    if (config instanceof WsDict) {
      for (const [k, v] of config.entries()) dict.set(k, v);
    }
    log(`spawn: ${dict.inspect()}`);
    return dict;
  });

  const entityPos = makeBuiltin('entity_pos', ['target'], (...args: WsValue[]) => {
    const target = args[0];
    if (target instanceof WsDict) {
      const x = target.get('x') instanceof WsNumber ? target.get('x') : toWsNumber(0);
      const y = target.get('y') instanceof WsNumber ? target.get('y') : toWsNumber(0);
      const arr = new WsArray([x, y]);
      return arr;
    }
    return toWsNull();
  });

  const removeEntity = makeBuiltin('remove_entity', ['target'], (...args: WsValue[]) => {
    log(`entity removed: ${args[0]?.inspect() ?? 'null'}`);
    options.onEntityRemove?.('unknown');
    return toWsNull();
  });

  // ── Scene API ──
  const loadScene = makeBuiltin('load_scene', ['name'], (...args: WsValue[]) => {
    const name = args[0] instanceof WsString ? args[0].value : 'unknown';
    log(`scene change → "${name}"`);
    options.onSceneChange?.(null, name);
    return toWsNull();
  });

  const currentScene = makeBuiltin('current_scene', [], () => new WsString('main'));

  // ── Input API ──
  const keyDown = makeBuiltin('key_down', ['key'], (...args: WsValue[]) => {
    const k = args[0] instanceof WsString ? args[0].value : args[0]?.inspect() ?? '';
    log(`key down: ${k}`);
    options.onKeyInput?.(k, true);
    return toWsBool(true);
  });

  const keyUp = makeBuiltin('key_up', ['key'], (...args: WsValue[]) => {
    const k = args[0] instanceof WsString ? args[0].value : args[0]?.inspect() ?? '';
    log(`key up: ${k}`);
    options.onKeyInput?.(k, false);
    return toWsBool(false);
  });

  const keyIsDown = makeBuiltin('key_is_down', ['key'], () => toWsBool(false));

  // ── Timer API ──
  let timerCounter = 0;

  const setTimeout = makeBuiltin('set_timeout', ['fn', 'delay'], (...args: WsValue[]) => {
    const fn = args[0];
    const delay = args[1] instanceof WsNumber ? args[1].value : 0;
    const id = `timer_${timerCounter++}`;
    log(`setTimeout(${fn instanceof WsFunction ? fn.name : 'fn'}, ${delay}s) → ${id}`);
    return new WsString(id);
  });

  const setInterval = makeBuiltin('set_interval', ['fn', 'interval'], (...args: WsValue[]) => {
    const fn = args[0];
    const interval = args[1] instanceof WsNumber ? args[1].value : 0;
    const id = `timer_${timerCounter++}`;
    log(`setInterval(${fn instanceof WsFunction ? fn.name : 'fn'}, ${interval}s) → ${id}`);
    return new WsString(id);
  });

  const clearTimeout = makeBuiltin('clear_timeout', ['id'], (...args: WsValue[]) => {
    const id = args[0] instanceof WsString ? args[0].value : 'unknown';
    log(`clearTimeout(${id})`);
    options.onTimerFire?.(id, 0);
    return toWsNull();
  });

  const clearInterval = makeBuiltin('clear_interval', ['id'], (...args: WsValue[]) => {
    const id = args[0] instanceof WsString ? args[0].value : 'unknown';
    log(`clearInterval(${id})`);
    options.onTimerFire?.(id, 0);
    return toWsNull();
  });

  // ── Game control ──
  const pause = makeBuiltin('pause', [], () => {
    log('game paused');
    return toWsNull();
  });

  const resume = makeBuiltin('resume', [], () => {
    log('game resumed');
    return toWsNull();
  });

  const quit = makeBuiltin('quit', [], () => {
    log('game quit requested');
    return toWsNull();
  });

  const setWindowTitle = makeBuiltin('set_window_title', ['title'], (...args: WsValue[]) => {
    const t = args[0] instanceof WsString ? args[0].value : args[0]?.inspect() ?? '';
    log(`window title set to: ${t}`);
    return toWsNull();
  });

  // ── Register into interpreter's global environment ──
  // We use a dynamic cast since Interpreter doesn't expose env publicly
  // but the builtins are registered via the private builtins method.
  // We work around this by using the interpreter's interpretFn mechanism.
  //
  // Simpler approach: register into the top-level env by calling a helper.
  const anyInterop = interp as unknown as {
    registerGlobal(name: string, fn: WsFunction): void;
  };

  const builtins: Array<[string, WsFunction]> = [
    ['entity', entity],
    ['move', move],
    ['spawn', spawn],
    ['entity_pos', entityPos],
    ['remove_entity', removeEntity],
    ['load_scene', loadScene],
    ['current_scene', currentScene],
    ['key_down', keyDown],
    ['key_up', keyUp],
    ['key_is_down', keyIsDown],
    ['set_timeout', setTimeout],
    ['set_interval', setInterval],
    ['clear_timeout', clearTimeout],
    ['clear_interval', clearInterval],
    ['pause', pause],
    ['resume', resume],
    ['quit', quit],
    ['set_window_title', setWindowTitle],
  ];

  for (const [name, fn] of builtins) {
    anyInterop.registerGlobal(name, fn);
  }
}
