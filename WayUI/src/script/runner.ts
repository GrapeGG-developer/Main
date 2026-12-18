// ─────────────────────────────────────────────
// WayScript Script Runner
// Compiles and runs WayScript source.
// ─────────────────────────────────────────────
import { compile } from './index';
import { Interpreter, type InterpreterOptions } from './interpreter';

export interface RunScriptOptions extends InterpreterOptions {
  onLog?: (message: string) => void;
}

export function runScript(source: string, options: RunScriptOptions = {}): void {
  const program = compile(source);
  const interpreter = new Interpreter(options);
  interpreter.run(program);
}
