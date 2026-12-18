# WayUI

A lightweight, headless-capable game engine with **WayScript** — a purpose-built
scripting language for games.

## Quick Start

```bash
# Install dependencies
cd WayUI
npm install

# Build
npm run build

# Run tests
npm test

# Run examples
node dist/examples/index.js
```

### Hello WayUI (WayScript)

Create `hello.ws`:

```wayscript
print("Hello, WayUI!")

let player = entity({
    "name": "hero",
    "x": 200,
    "y": 150,
    "color": "#00ff88",
    "tags": ["player"]
})

print("Player at: " + str(entity_pos(player)))

move(player, 10, 5)
print("Moved to: " + str(entity_pos(player)))

for i in range(3)
    print("Frame " + str(i))

load_scene("game")
print("In scene: " + current_scene())
```

Run it:

```bash
node -e "
const { Lexer } = require('./dist/script/lexer.js');
const { parse } = require('./dist/script/parser.js');
const { Interpreter } = require('./dist/script/interpreter.js');
const { registerGameStdlib } = require('./dist/stdlib/game.js');
const fs = require('fs');

const source = fs.readFileSync('hello.ws', 'utf-8');
const interp = new Interpreter({ onLog: console.log });
registerGameStdlib(interp, { onLog: (m) => console.log('[engine] ' + m) });
interp.run(parse(new Lexer(source).lex()));
"
```

## What's Included

| Component | Description |
|-----------|-------------|
| `src/engine/` | Game engine: entities, components, scenes, input, timers, renderer |
| `src/script/` | WayScript: lexer, parser, AST, interpreter, runtime values |
| `src/stdlib/` | Game standard library binding (entity, move, load_scene, timers, etc.) |
| `examples/` | Three runnable WayScript programs |
| `tests/` | Vitest test suite covering the language core |
| `docs/` | Language spec + engine architecture doc |

## Project Structure

```
WayUI/
  src/
    engine/
      types.ts        — shared type definitions
      entities.ts     — Entity class
      components.ts   — built-in components
      scene.ts        — SceneManager
      input.ts        — InputManager
      timers.ts       — TimerManager
      renderer.ts     — CanvasRenderer, ConsoleRenderer
      index.ts        — WayUIEngine (game loop)
    script/
      lexer.ts        — WayScript → tokens
      ast.ts          — AST node types
      parser.ts       — tokens → AST
      values.ts       — runtime values (WsNumber, WsString, WsArray, WsDict, WsFunction)
      environment.ts  — scope chain
      interpreter.ts  — tree-walking interpreter
      index.ts        — public API
    stdlib/
      game.ts         — game stdlib (registerGameStdlib)
      index.ts
    examples/
      index.ts        — example runner
    index.ts          — public API entry point
  examples/
    01_hello_wayui.ws
    02_particle_system.ws
    03_tiny_game.ws
  tests/
    wayscript.test.ts
  docs/
    WAYSCRIPT_SPEC.md
    ENGINE_ARCHITECTURE.md
  tsconfig.json
  package.json
  vitest.config.ts
  README.md
```

## Architecture

See [`docs/ENGINE_ARCHITECTURE.md`](docs/ENGINE_ARCHITECTURE.md) for full details.

Key decisions:

- **Rendering is decoupled** — the engine simulates; renderers draw. No DOM needed.
- **Entity-Component model** — entities are data; components add behaviour.
- **Headless-first** — works in Node, tests, and CI without a display.
- **WayScript is first-class** — the game stdlib exposes all engine features to scripts.

## WayScript Language

See [`docs/WAYSCRIPT_SPEC.md`](docs/WAYSCRIPT_SPEC.md) for the full language spec.

### Core features

- Variables: `let`, `const`
- Functions: `fn` declarations, lambdas (`fn(x) -> x * 2`), closures
- Control flow: `if/elif/else`, `while`, `do-while`, `for-in`
- Collections: lists `[1, 2, 3]`, dicts `{"key": "val"}`, strings
- Math: `abs`, `min`, `max`, `sqrt`, `pow`, `sin/cos/tan`, `random`
- Game stdlib: `entity()`, `move()`, `load_scene()`, `set_interval()`, `key_down()`
- Ternary: `cond ~ a : b`

### Examples

```wayscript
# Closures
let makeCounter = fn(start) ->
    let c = start
    fn tick()
        c += 1
        return c
    return tick
let counter = makeCounter(0)
print(counter())  # 1
print(counter())  # 2
```

## Testing

Tests use [Vitest](https://vitest.dev). Run with:

```bash
npm test
```

Coverage includes:
- Lexer: all token types, escape sequences, comments
- Parser: statements, expressions, operator precedence
- Interpreter: variables, arithmetic, control flow, functions, closures, collections, built-ins, error cases

## Roadmap

| Version | Feature |
|---------|---------|
| 0.2 | f-string interpolation, `try/catch`, default parameters |
| 0.3 | Named tuples, pattern matching, modules |
| 1.0 | Type annotations (optional), class sugar, WASM target |
