// ─────────────────────────────────────────────
// WayUI — public API
// ─────────────────────────────────────────────
export { WayUIEngine, createEngine } from './engine';
export * as Engine from './engine';

// WayScript
export {
  Lexer,
  parse,
  compile,
  runScript,
  Interpreter,
  type Token,
  type TokenType,
  type Program,
  type WsValue,
  type LexerOptions,
  type ParserOptions,
  type InterpreterOptions,
} from './script';
export * as WayScript from './script';

// Game stdlib
export {
  registerGameStdlib,
  type GameStdlibOptions,
} from './stdlib';
