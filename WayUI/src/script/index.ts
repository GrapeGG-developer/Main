// ─────────────────────────────────────────────
// WayScript — public API
// ─────────────────────────────────────────────
import { Lexer, lex, type Token, type TokenType, type LexerOptions, type LexerError } from './lexer';
import { parse, type ParseError, type ParserOptions } from './parser';
import { Interpreter, type InterpreterOptions } from './interpreter';
import { runScript } from './runner';
import type { Program } from './ast';
import type { WsValue } from './values';

export type {
  Token,
  TokenType,
  LexerOptions,
  LexerError,
  ParseError,
  ParserOptions,
  InterpreterOptions,
  Program,
  WsValue,
};

export * from './ast';
export * from './values';
export * from './environment';
export { Lexer, lex } from './lexer';
export { parse } from './parser';
export { Interpreter } from './interpreter';
export { runScript } from './runner';

// ── Compile ──────────────────────────────────
export interface CompileOptions {
  strict?: boolean;
}

export function compile(source: string, options: CompileOptions = {}): Program {
  const tokens = lex(source, options);
  return parse(tokens, options);
}
