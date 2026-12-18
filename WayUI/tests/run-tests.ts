// ─────────────────────────────────────────────
// Simple test runner (no vitest dependency)
// Usage: npx tsx tests/run-tests.ts
// ─────────────────────────────────────────────
import { Lexer, parse, Interpreter, type Program } from '../src/script';
import { runScript } from '../src/script';
import { WsArray, WsDict, WsFunction, WsNumber, WsString, WsBool, WsNull, toWsNumber, toWsNull } from '../src/script/values';
import type { WsValue } from '../src/script/values';

let passed = 0;
let failed = 0;
let failures: string[] = [];

function expectEqual(actual: unknown, expected: unknown, label: string): void {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a === b) {
    passed++;
  } else {
    failed++;
    failures.push(`${label}\n  expected: ${b}\n  actual:   ${a}`);
  }
}

function expectThrows(fn: () => void, label: string): void {
  try {
    fn();
    failed++;
    failures.push(`${label}\n  expected to throw, but did not`);
  } catch {
    passed++;
  }
}

function run(src: string): string[] {
  const logs: string[] = [];
  runScript(src, { onLog: (msg) => logs.push(msg) });
  return logs;
}

// ═══════════════════════════════════════════════
// LEXER TESTS
// ═══════════════════════════════════════════════
console.log('─ Lexer tests ─');

{
  const t = new Lexer('42').lex();
  expectEqual(t[0].type, 'NUMBER', 'lexer: number token type');
  expectEqual(t[0].numValue, 42, 'lexer: number value');
}
{
  const t = new Lexer('3.14').lex();
  expectEqual(t[0].numValue, 3.14, 'lexer: float value');
}
{
  const t = new Lexer('"hello"').lex();
  expectEqual(t[0].type, 'STRING', 'lexer: string type');
  expectEqual(t[0].value, 'hello', 'lexer: string value');
}
{
  const t = new Lexer('true').lex();
  expectEqual(t[0].type, 'BOOL', 'lexer: bool type');
}
{
  const t = new Lexer('null').lex();
  expectEqual(t[0].type, 'NULL', 'lexer: null type');
}
{
  const t = new Lexer('if').lex();
  expectEqual(t[0].type, 'IF', 'lexer: if keyword');
}
{
  const t = new Lexer('fn').lex();
  expectEqual(t[0].type, 'FN', 'lexer: fn keyword');
}
{
  const t = new Lexer('let').lex();
  expectEqual(t[0].type, 'LET', 'lexer: let keyword');
}
{
  const t = new Lexer('a + b').lex();
  expectEqual(t[0].type, 'IDENT', 'lexer: identifier');
  expectEqual(t[1].type, 'PLUS', 'lexer: plus operator');
}
{
  const t = new Lexer('x += 1').lex();
  expectEqual(t[1].type, 'PLUS_ASSIGN', 'lexer: compound assign');
}
{
  const t = new Lexer('[1, 2]').lex();
  expectEqual(t[0].type, 'LBRACKET', 'lexer: array open');
}
{
  const t = new Lexer('"\\n\\t"').lex();
  expectEqual(t[0].value, '\n\t', 'lexer: escape sequences');
}
{
  const t = new Lexer('# comment\n1').lex();
  const nums = t.filter((x) => x.type === 'NUMBER');
  expectEqual(nums[0].numValue, 1, 'lexer: skips comments');
}

// ═══════════════════════════════════════════════
// PARSER TESTS
// ═══════════════════════════════════════════════
console.log('─ Parser tests ─');

{
  const prog = parse(new Lexer('let x = 42').lex());
  expectEqual(prog.statements[0].kind, 'var-decl', 'parser: var-decl');
}
{
  const prog = parse(new Lexer('fn add(a, b)\n    return a + b').lex());
  expectEqual(prog.statements[0].kind, 'fn-decl', 'parser: fn-decl');
}
{
  const prog = parse(new Lexer('if x > 5\n    print("big")').lex());
  expectEqual(prog.statements[0].kind, 'if', 'parser: if');
}
{
  const prog = parse(new Lexer('while i < 10\n    i += 1').lex());
  expectEqual(prog.statements[0].kind, 'while', 'parser: while');
}
{
  const prog = parse(new Lexer('for i in range(5)\n    print(i)').lex());
  expectEqual(prog.statements[0].kind, 'for', 'parser: for');
}
{
  const prog = parse(new Lexer('[1, 2, 3]').lex());
  expectEqual(prog.statements[0].kind, 'expression', 'parser: array literal');
}

// ═══════════════════════════════════════════════
// INTERPRETER TESTS: Variables & Arithmetic
// ═══════════════════════════════════════════════
console.log('─ Interpreter: variables & arithmetic ─');

expectEqual(run('print(1 + 2)'), ['3'], 'arithmetic: 1+2');
expectEqual(run('print(10 - 3)'), ['7'], 'arithmetic: 10-3');
expectEqual(run('print(4 * 5)'), ['20'], 'arithmetic: 4*5');
expectEqual(run('print(10 / 4)'), ['2.5'], 'arithmetic: 10/4');
expectEqual(run('print(10 % 3)'), ['1'], 'arithmetic: 10%3');
expectEqual(run('print(-42)'), ['-42'], 'arithmetic: unary minus');
expectEqual(run('print("hello" + " " + "world")'), ['"hello world"'], 'string concat');
expectEqual(run('print(1 < 2)'), ['true'], 'comparison: 1<2');
expectEqual(run('print(2 > 1)'), ['true'], 'comparison: 2>1');
expectEqual(run('print(1 == 1)'), ['true'], 'equality: 1==1');
expectEqual(run('print(1 != 2)'), ['true'], 'inequality: 1!=2');
expectEqual(run('print(true and false)'), ['false'], 'logical and');
expectEqual(run('print(false or true)'), ['true'], 'logical or');
expectEqual(run('print(not true)'), ['false'], 'logical not');
expectEqual(run('let x = 0\nx += 5\nprint(x)'), ['5'], 'compound assign +');
expectEqual(run('let x = 10\nx -= 3\nprint(x)'), ['7'], 'compound assign -');

// ═══════════════════════════════════════════════
// INTERPRETER TESTS: Control Flow
// ═══════════════════════════════════════════════
console.log('─ Interpreter: control flow ─');

expectEqual(
  run('let x = 10\nif x > 5\n    print("big")\nelse\n    print("small")'),
  ['"big"'],
  'if: true branch'
);
expectEqual(
  run('let x = 3\nif x > 5\n    print("big")\nelse\n    print("small")'),
  ['"small"'],
  'if: false branch'
);
expectEqual(
  run('let x = 3\nif x == 1\n    print("one")\nelif x == 3\n    print("three")\nelse\n    print("other")'),
  ['"three"'],
  'elif chain'
);
expectEqual(
  run('let i = 0\nwhile i < 3\n    print(str(i))\n    i += 1'),
  ['"0"', '"1"', '"2"'],
  'while loop'
);
expectEqual(
  run('for i in range(3)\n    print(str(i))'),
  ['"0"', '"1"', '"2"'],
  'for-in range'
);
expectEqual(
  run('for i in range(5)\n    {\n        if i == 2\n            break\n        print(str(i))\n    }'),
  ['"0"', '"1"'],
  'break'
);
expectEqual(
  run('for i in range(5)\n    {\n        if i == 2\n            continue\n        print(str(i))\n    }'),
  ['"0"', '"1"', '"3"', '"4"'],
  'continue'
);
expectEqual(
  run('let x = 5\ndo\n    print(str(x))\n    x = 0\nwhile x > 0'),
  ['"5"'],
  'do-while'
);

// ═══════════════════════════════════════════════
// INTERPRETER TESTS: Functions & Closures
// ═══════════════════════════════════════════════
console.log('─ Interpreter: functions & closures ─');

expectEqual(
  run('fn add(a, b)\n    return a + b\nprint(add(3, 4))'),
  ['7'],
  'function: add'
);
expectEqual(
  run('fn greet(name)\n    print("hello " + name)\ngreet("way")'),
  ['"hello way"'],
  'function: no return'
);
expectEqual(
  run('fn fact(n)\n{\n    if n <= 1\n        return 1\n    return n * fact(n - 1)\n}\nprint(fact(5))'),
  ['120'],
  'recursion: factorial(5)=120'
);
expectEqual(
  run('fn fib(n)\n{\n    if n < 2\n        return n\n    return fib(n - 1) + fib(n - 2)\n}\nprint(fib(10))'),
  ['55'],
  'recursion: fib(10)=55'
);
expectEqual(
  run('let counter = 0\nfn makeIncrementer()\n{\n    fn inc()\n    {\n        counter += 1\n        return counter\n    }\n    return inc\n}\nlet inc = makeIncrementer()\nprint(inc())\nprint(inc())'),
  ['1', '2'],
  'closure: counter'
);
expectEqual(
  run('fn apply(f, val)\n    return f(val)\nfn double(x)\n    return x * 2\nprint(apply(double, 5))'),
  ['10'],
  'higher-order: apply'
);

// ═══════════════════════════════════════════════
// INTERPRETER TESTS: Collections
// ═══════════════════════════════════════════════
console.log('─ Interpreter: collections ─');

expectEqual(
  run('let items = [10, 20, 30]\nprint(items[0])\nprint(items[2])'),
  ['10', '30'],
  'list indexing'
);
expectEqual(
  run('let items = [1]\nitems.push(2)\nitems.push(3)\nprint(items)'),
  ['[1, 2, 3]'],
  'list push'
);
expectEqual(
  run('let items = [0, 1, 2, 3, 4]\nlet sub = items.slice(1, 3)\nprint(sub)'),
  ['[1, 2]'],
  'list slice'
);
expectEqual(
  run('let a = [1, 2]\nlet b = [3, 4]\nlet c = concat(a, b)\nprint(c)'),
  ['[1, 2, 3, 4]'],
  'list concat'
);
expectEqual(
  run('let items = ["a", "b", "c"]\nprint(join(items, "-"))'),
  ['"a-b-c"'],
  'list join'
);
expectEqual(
  run('let d = {"name": "Grape", "version": 1}\nprint(d["name"])'),
  ['"Grape"'],
  'dict access'
);
expectEqual(
  run('let s = "Hello WayUI"\nprint(s.upper())\nprint(len(s))'),
  ['"HELLO WAYUI"', '11'],
  'string methods'
);
expectEqual(
  run('let s = "a b c"\nlet parts = s.split()\nprint(parts)'),
  ['["a", "b", "c"]'],
  'string split'
);
expectEqual(
  run('let grid = [[1, 2], [3, 4]]\nprint(grid[1][0])'),
  ['3'],
  'nested list'
);

// ═══════════════════════════════════════════════
// INTERPRETER TESTS: Built-ins
// ═══════════════════════════════════════════════
console.log('─ Interpreter: built-ins ─');

expectEqual(run('print(abs(-42))'), ['42'], 'abs');
expectEqual(run('print(min([3, 1, 4]))'), ['1'], 'min');
expectEqual(run('print(max([3, 1, 4]))'), ['4'], 'max');
expectEqual(run('print(floor(3.7))'), ['3'], 'floor');
expectEqual(run('print(ceil(3.1))'), ['4'], 'ceil');
expectEqual(run('print(sqrt(16))'), ['4'], 'sqrt');
expectEqual(run('print(pow(2, 10))'), ['1024'], 'pow');
expectEqual(run('print(sum([1, 2, 3, 4]))'), ['10'], 'sum');
expectEqual(run('print(sorted([3, 1, 2]))'), ['[1, 2, 3]'], 'sorted');
expectEqual(run('print(reversed([1, 2, 3]))'), ['[3, 2, 1]'], 'reversed');
expectEqual(run('print(type(42))'), ['"number"'], 'type: number');
expectEqual(run('print(type("hi"))'), ['"string"'], 'type: string');
expectEqual(run('print(concat("hello", " world"))'), ['"hello world"'], 'concat');
expectEqual(run('print(substring("WayScript", 3, 8))'), ['"Scrip"'], 'substring');
expectEqual(run('print(replace("hello world", "world", "WayUI"))'), ['"hello WayUI"'], 'replace');
expectEqual(run('print(is_number(42))'), ['true'], 'is_number');
expectEqual(run('print(is_string("hi"))'), ['true'], 'is_string');

// ═══════════════════════════════════════════════
// INTERPRETER TESTS: Errors
// ═══════════════════════════════════════════════
console.log('─ Interpreter: errors ─');

expectThrows(() => run('print(undefined_var)'), 'error: undefined variable');
expectThrows(() => run('print(1 / 0)'), 'error: division by zero');

// ═══════════════════════════════════════════════
// RESULTS
// ═══════════════════════════════════════════════
console.log(`\n${'═'.repeat(50)}`);
console.log(`  PASSED: ${passed}`);
console.log(`  FAILED: ${failed}`);
console.log(`${'═'.repeat(50)}`);

if (failures.length > 0) {
  console.log('\nFailures:');
  for (const f of failures) {
    console.log(`\n  ✗ ${f}`);
  }
}

process.exit(failed > 0 ? 1 : 0);
