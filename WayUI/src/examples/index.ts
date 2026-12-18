// ─────────────────────────────────────────────
// WayUI Example Runner
// Compiles and runs WayScript examples with game stdlib.
// ─────────────────────────────────────────────
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { Interpreter } from '../script/interpreter';
import { Lexer } from '../script/lexer';
import { parse } from '../script/parser';
import { registerGameStdlib } from '../stdlib/game';

const EXAMPLES_DIR = join(__dirname, '..', '..', 'examples');

function findExampleFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.ws')).sort();
}

function runExample(file: string, log: (msg: string) => void): void {
  const source = readFileSync(file, 'utf-8');
  const name = basename(file, '.ws');

  log(`\n${'═'.repeat(50)}`);
  log(`  Running example: ${name}`);
  log(`${'═'.repeat(50)}\n`);

  const tokens = new Lexer(source).lex();
  const program = parse(tokens);

  const interp = new Interpreter({
    onLog: (msg: string) => log(msg),
  });

  registerGameStdlib(interp, {
    onLog: (msg: string) => log(`[engine] ${msg}`),
    onSceneChange: (from: string | null, to: string) => {
      log(`[engine] scene change: ${from ?? 'null'} → ${to}`);
    },
  });

  try {
    interp.run(program);
    log(`\n[example "${name}"] completed successfully`);
  } catch (err) {
    log(`\n[example "${name}"] FAILED: ${(err as Error).message}`);
  }
}

export function runAllExamples(): void {
  const files = findExampleFiles(EXAMPLES_DIR);

  if (files.length === 0) {
    console.log('No WayScript examples found in', EXAMPLES_DIR);
    return;
  }

  console.log(`Found ${files.length} example(s) in ${EXAMPLES_DIR}\n`);

  for (const file of files) {
    runExample(join(EXAMPLES_DIR, file), (msg: string) => console.log(msg));
  }
}

// Run when executed directly
if (require.main === module) {
  runAllExamples();
}
