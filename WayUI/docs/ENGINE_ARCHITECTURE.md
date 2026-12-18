# WayUI Engine Architecture

## Design Principles

1. **Decouple rendering from logic** — The engine owns the game loop, entity state, and
   simulation. Renderers are pluggable and read-only: they receive a frame snapshot and
   draw it, never mutating game state.

2. **Entity-Component model** — Entities are lightweight data containers (position,
   size, color, text, tags). Components add behaviour (sprite, input, timer, collider,
   behaviour). Adding a component to an entity is one call.

3. **Scene-based organisation** — A scene is a named collection of entities with a
   background. Loading a scene swaps the active entity set.

4. **Headless-capable** — The engine runs in headless/test environments using
   `ConsoleRenderer`; no DOM or window required.

5. **WayScript-first** — All engine features are exposed to WayScript through the
   game standard library. Engine internals are never leaked into the script API.

## Module Layout

```
src/
  engine/
    types.ts        — shared interfaces (EntityConfig, ComponentDef, etc.)
    entities.ts     — Entity class, createEntity()
    components.ts   — built-in components (Sprite, Text, Input, Timer, Collider, Behaviour)
    scene.ts        — SceneManager (register, load, active entity set)
    input.ts        — InputManager (keys, mouse, wheel state)
    timers.ts       — TimerManager (setInterval/setTimeout, tick-driven)
    renderer.ts     — CanvasRenderer (real), ConsoleRenderer (headless)
    index.ts        — WayUIEngine (game loop, tick, start/stop/pause)
  script/
    lexer.ts        — source → tokens
    ast.ts          — AST node types
    parser.ts       — tokens → AST (recursive descent)
    values.ts       — runtime values (WsNumber, WsString, WsArray, WsDict, WsFunction)
    environment.ts  — scope-chain environment
    interpreter.ts  — tree-walking interpreter
    index.ts        — public API (compile, runScript)
  stdlib/
    game.ts         — registerGameStdlib(interp, options)
    index.ts
  examples/
    index.ts        — example runner
  index.ts          — public API (WayUIEngine, WayScript, createGameStdlib)
```

## Game Loop

```
┌─────────────────────────────────────────────────┐
│  WayUIEngine.tick(dt)                           │
│                                                  │
│  1. sceneManager.update(dt)                     │
│     └─ for each entity in active scene          │
│          └─ entity.update(dt)                   │
│               └─ for each component             │
│                    └─ component.update(dt)      │
│                                                  │
│  2. timers.update(dt)                           │
│     └─ for each active timer                   │
│          if timer.remaining ≤ 0: fire callback  │
│                                                  │
│  3. input.endFrame()                            │
│     └─ clear pressed/released key buffers       │
│                                                  │
│  4. renderer.render(ctx, frame, dt)             │
│     └─ draw active scene entities               │
│          └─ for each entity                    │
│               for each component               │
│                   component.render(ctx)         │
└─────────────────────────────────────────────────┘
```

## Extending the Engine

### Adding a custom component

```typescript
import { ComponentDef } from 'wayui/dist/engine/types';

class MyComponent implements Component {
  entity: unknown;
  enabled = true;

  init() { /* called on entity.addComponent */ }
  update(dt: number) { /* per-frame logic */ }
  render(ctx: unknown) { /* draw */ }
  destroy() { /* cleanup */ }
}

const def: ComponentDef = {
  type: 'MyComponent',
  new: () => new MyComponent(),
};

engine.componentRegistry.set('MyComponent', def);
```

### Adding a WayScript built-in

```typescript
import { WsFunction, toWsNumber } from 'wayui/dist/script/values';

const myFn = new WsFunction('my_fn', ['x'], null, {}, true, (args) => {
  // args[0] is a WsValue
  return toWsNumber(args[0].value * 2);
});

interp.registerGlobal('my_fn', myFn);
```

## Rendering Decoupling

Renderers implement the `Renderer` interface:

```typescript
interface Renderer {
  render(ctx: unknown, frame: number, dt: number): void;
}
```

- `CanvasRenderer` — draws to a `CanvasRenderingContext2D`
- `ConsoleRenderer` — logs frame info for headless/test mode

To add a new backend (e.g., WebGL, SVG, terminal ANSI):
1. Implement `Renderer`
2. Call `engine.useCustomRenderer(myRenderer)`

The engine never touches the rendering backend directly.

## Input Flow

```
Window/terminal events
      ↓
InputManager.handleKeyDown/Up/Move/Down/Up/Wheel
      ↓
state updated (keys, mouse, wheel)
      ↓
component.update reads state via engine.input
```

All input is polled per frame via `engine.input.isKeyDown(key)`
or `engine.input.wasPressed(key)` (edge-triggered).

## Scene Transitions

```typescript
// Before: scene "menu" is active
engine.loadScene('game');
// sceneManager.onSceneChange fires:
//   from = "menu", to = "game"
// entities in "menu" are deactivated; entities in "game" are now live
```

## Testing Strategy

- **Unit tests** (`tests/wayscript.test.ts`) — cover the language core:
  lexer, parser, and interpreter for all language features.
- **Integration tests** (`tests/`) — to be added for engine ↔ stdlib binding.
- **Example runner** (`src/examples/index.ts`) — runs all `.ws` files in
  `examples/` with the game stdlib registered, printing results to console.
