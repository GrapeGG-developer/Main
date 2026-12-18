// ─────────────────────────────────────────────
// WayScript Core Language Tests
// ─────────────────────────────────────────────
import { describe, it, expect, beforeEach } from 'vitest';
import {
  Lexer,
  parse,
  Interpreter,
  type Program,
} from '../src/script';
import type { Token } from '../src/script/lexer';
import { runScript } from '../src/script';

// ── Helpers ──────────────────────────────────
function run(source: string, onLog?: (msg: string) => void): string[] {
  const logs: string[] = [];
  runScript(source, {
    onLog: onLog ?? ((msg) => logs.push(msg)),
  });
  return logs;
}

function expectOutput(source: string, expected: string[]): void {
  const logs = run(source);
  expect(logs).toEqual(expected);
}

// ── Lexer Tests ──────────────────────────────
describe('Lexer', () => {
  it('lexes numbers', () => {
    const tokens: Token[] = new Lexer('42').lex();
    expect(tokens[0].type).toBe('NUMBER');
    expect(tokens[0].numValue).toBe(42);
  });

  it('lexes floating point numbers', () => {
    const tokens = new Lexer('3.14').lex();
    expect(tokens[0].type).toBe('NUMBER');
    expect(tokens[0].numValue).toBeCloseTo(3.14);
  });

  it('lexes strings', () => {
    const tokens = new Lexer('"hello"').lex();
    expect(tokens[0].type).toBe('STRING');
    expect(tokens[0].value).toBe('hello');
  });

  it('lexes single-quoted strings', () => {
    const tokens = new Lexer("'world'").lex();
    expect(tokens[0].type).toBe('STRING');
    expect(tokens[0].value).toBe('world');
  });

  it('lexes booleans', () => {
    const tokens = new Lexer('true').lex();
    expect(tokens[0].type).toBe('BOOL');
    expect(tokens[0].value).toBe('true');
  });

  it('lexes null', () => {
    const tokens = new Lexer('null').lex();
    expect(tokens[0].type).toBe('NULL');
  });

  it('lexes keywords', () => {
    const tokens = new Lexer('if else fn let').lex();
    expect(tokens[0].type).toBe('IF');
    expect(tokens[1].type).toBe('ELSE');
    expect(tokens[2].type).toBe('FN');
    expect(tokens[3].type).toBe('LET');
  });

  it('lexes operators', () => {
    const tokens = new Lexer('a + b - c * d / e == f').lex();
    expect(tokens[0].type).toBe('IDENT');
    expect(tokens[1].type).toBe('PLUS');
    expect(tokens[2].type).toBe('IDENT');
    expect(tokens[3].type).toBe('MINUS');
  });

  it('lexes compound assignment operators', () => {
    const tokens = new Lexer('x += 1').lex();
    expect(tokens[1].type).toBe('PLUS_ASSIGN');
  });

  it('lexes array literal', () => {
    const tokens = new Lexer('[1, 2, 3]').lex();
    expect(tokens[0].type).toBe('LBRACKET');
    expect(tokens[1].type).toBe('NUMBER');
  });

  it('lexes object literal', () => {
    const tokens = new Lexer('{a: 1, b: 2}').lex();
    expect(tokens[0].type).toBe('LBRACE');
    expect(tokens[1].type).toBe('IDENT');
    expect(tokens[2].type).toBe('COLON');
  });

  it('handles escape sequences in strings', () => {
    const tokens = new Lexer('"\\n\\t\\r"').lex();
    expect(tokens[0].type).toBe('STRING');
    expect(tokens[0].value).toBe('\n\t\r');
  });

  it('skips single-line comments', () => {
    const tokens = new Lexer('# this is a comment\n1').lex();
    // First non-newline token should be NUMBER
    const numTokens = tokens.filter((t) => t.type === 'NUMBER');
    expect(numTokens[0].numValue).toBe(1);
  });

  it('handles multi-line comments', () => {
    const tokens = new Lexer('1 ##\nstill a comment\n##\n2').lex();
    const numTokens = tokens.filter((t) => t.type === 'NUMBER');
    expect(numTokens[0].numValue).toBe(1);
    expect(numTokens[1].numValue).toBe(2);
  });
});

// ── Parser Tests ─────────────────────────────
describe('Parser', () => {
  it('parses a simple assignment', () => {
    const tokens = new Lexer('x = 42').lex();
    const program = parse(tokens);
    expect(program.statements).toHaveLength(1);
    expect(program.statements[0].kind).toBe('expression');
  });

  it('parses variable declaration', () => {
    const tokens = new Lexer('let x = 42').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('var-decl');
  });

  it('parses function declaration', () => {
    const tokens = new Lexer('fn add(a, b)\n    return a + b').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('fn-decl');
  });

  it('parses if/elif/else', () => {
    const tokens = new Lexer('if x == 1\n    print("one")\nelif x == 2\n    print("two")\nelse\n    print("other")').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('if');
  });

  it('parses while loop', () => {
    const tokens = new Lexer('while x < 10\n    x = x + 1').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('while');
  });

  it('parses for-in loop', () => {
    const tokens = new Lexer('for i in range(5)\n    print(i)').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('for');
  });

  it('parses array literal', () => {
    const tokens = new Lexer('[1, 2, 3]').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('expression');
  });

  it('parses object literal', () => {
    const tokens = new Lexer('{"a": 1, "b": 2}').lex();
    const program = parse(tokens);
    expect(program.statements[0].kind).toBe('expression');
  });
});

// ── Interpreter: Variables & Arithmetic ─────
describe('Interpreter: Variables & Arithmetic', () => {
  it('assigns and reads numbers', () => {
    expectOutput('let x = 42\nprint(x)\nprint(str(x))', ['42', '42']);
  });

  it('assigns and reads strings', () => {
    expectOutput('let s = "hello"\nprint(s)', ['"hello"']);
  });

  it('assigns and reads booleans', () => {
    expectOutput('let b = true\nprint(b)\nlet c = false\nprint(c)', ['true', 'false']);
  });

  it('supports null', () => {
    expectOutput('let n = null\nprint(n)', ['null']);
  });

  it('addition of integers', () => {
    expectOutput('print(1 + 2)', ['3']);
  });

  it('addition of floats', () => {
    expectOutput('print(1.5 + 2.5)', ['4']);
  });

  it('subtraction', () => {
    expectOutput('print(10 - 3)', ['7']);
  });

  it('multiplication', () => {
    expectOutput('print(4 * 5)', ['20']);
  });

  it('division', () => {
    expectOutput('print(10 / 4)', ['2.5']);
  });

  it('modulo', () => {
    expectOutput('print(10 % 3)', ['1']);
  });

  it('unary minus', () => {
    expectOutput('print(-42)', ['-42']);
  });

  it('string concatenation with +', () => {
    expectOutput('print("hello" + " " + "world")', ['"hello world"']);
  });

  it('string + number interpolation', () => {
    expectOutput('print("value: " + str(42))', ['"value: 42"']);
  });

  it('comparison operators', () => {
    expectOutput('print(1 < 2)\nprint(2 > 1)\nprint(1 <= 1)\nprint(2 >= 3)', [
      'true', 'true', 'true', 'false',
    ]);
  });

  it('equality operators', () => {
    expectOutput('print(1 == 1)\nprint(1 != 2)', ['true', 'true']);
  });

  it('logical and', () => {
    expectOutput('print(true and false)\nprint(true and true)', ['false', 'true']);
  });

  it('logical or', () => {
    expectOutput('print(false or true)\nprint(false or false)', ['true', 'false']);
  });

  it('logical not', () => {
    expectOutput('print(not true)\nprint(not false)', ['false', 'true']);
  });

  it('compound assignment', () => {
    expectOutput('let x = 0\nx += 5\nprint(x)\nx -= 3\nprint(x)\nx *= 2\nprint(x)', ['5', '2', '4']);
  });
});

// ── Interpreter: Control Flow ───────────────
describe('Interpreter: Control Flow', () => {
  it('if statement executes consequence when true', () => {
    expectOutput('let x = 10\nif x > 5\n    print("big")', ['"big"']);
  });

  it('if statement executes else when false', () => {
    expectOutput('let x = 3\nif x > 5\n    print("big")\nelse\n    print("small")', ['"small"']);
  });

  it('elif chain', () => {
    expectOutput(
      'let x = 3\nif x == 1\n    print("one")\nelif x == 3\n    print("three")\nelse\n    print("other")',
      ['"three"']
    );
  });

  it('while loop', () => {
    expectOutput(
      'let i = 0\nwhile i < 3\n    print(str(i))\n    i += 1',
      ['"0"', '"1"', '"2"']
    );
  });

  it('for-in loop over range', () => {
    expectOutput(
      'for i in range(3)\n    print(str(i))',
      ['"0"', '"1"', '"2"']
    );
  });

  it('for-in loop over list', () => {
    expectOutput(
      'let items = ["a", "b"]\nfor item in items\n    print(item)',
      ['"a"', '"b"']
    );
  });

  it('break exits loop', () => {
    expectOutput(
      'for i in range(5)\n    if i == 2\n        break\n    print(str(i))',
      ['"0"', '"1"']
    );
  });

  it('continue skips iteration', () => {
    expectOutput(
      'for i in range(5)\n    if i == 2\n        continue\n    print(str(i))',
      ['"0"', '"1"', '"3"', '"4"']
    );
  });

  it('nested loops', () => {
    expectOutput(
      'for i in range(2)\n    for j in range(2)\n        print(str(i) + str(j))',
      ['"00"', '"01"', '"10"', '"11"']
    );
  });

  it('do-while runs at least once', () => {
    expectOutput(
      'let x = 5\ndo\n    print(str(x))\n    x = 0\nwhile x > 0',
      ['"5"']
    );
  });
});

// ── Interpreter: Functions & Closures ───────
describe('Interpreter: Functions & Closures', () => {
  it('defines and calls a function', () => {
    expectOutput(
      'fn add(a, b)\n    return a + b\nprint(add(3, 4))',
      ['7']
    );
  });

  it('functions with no return value', () => {
    expectOutput(
      'fn greet(name)\n    print("hello " + name)\ngreet("way")',
      ['"hello way"']
    );
  });

  it('recursive function (factorial)', () => {
    expectOutput(
      'fn fact(n)\n    if n <= 1\n        return 1\n    return n * fact(n - 1)\nprint(fact(5))',
      ['120']
    );
  });

  it('fibonacci', () => {
    expectOutput(
      'fn fib(n)\n    if n < 2\n        return n\n    return fib(n - 1) + fib(n - 2)\nprint(fib(10))',
      ['55']
    );
  });

  it('closure captures variable', () => {
    expectOutput(
      'let counter = 0\nfn makeIncrementer()\n    fn inc()\n        counter += 1\n        return counter\n    return inc\nlet inc = makeIncrementer()\nprint(inc())\nprint(inc())\nprint(inc())',
      ['1', '2', '3']
    );
  });

  it('higher-order function (map-like)', () => {
    expectOutput(
      'fn apply(fn, val)\n    return fn(val)\nfn double(x)\n    return x * 2\nprint(apply(double, 5))',
      ['10']
    );
  });

  it('lambda expression', () => {
    expectOutput(
      'fn apply(fn, val)\n    return fn(val)\nlet double = fn(x) -> x * 2\nprint(apply(double, 7))',
      ['14']
    );
  });
});

// ── Interpreter: Collections ────────────────
describe('Interpreter: Collections', () => {
  it('list literal and indexing', () => {
    expectOutput(
      'let items = [10, 20, 30]\nprint(items[0])\nprint(items[2])',
      ['10', '30']
    );
  });

  it('list push and pop', () => {
    expectOutput(
      'let items = [1]\nitems.push(2)\nitems.push(3)\nprint(items)\nprint(items.pop())\nprint(items)',
      ['[1, 2, 3]', '3', '[1, 2]']
    );
  });

  it('list length', () => {
    expectOutput(
      'let items = [1, 2, 3, 4]\nprint(items.length)',
      ['4']
    );
  });

  it('list slice', () => {
    expectOutput(
      'let items = [0, 1, 2, 3, 4]\nlet sub = items.slice(1, 3)\nprint(sub)',
      ['[1, 2]']
    );
  });

  it('list concatenation', () => {
    expectOutput(
      'let a = [1, 2]\nlet b = [3, 4]\nlet c = concat(a, b)\nprint(c)',
      ['[1, 2, 3, 4]']
    );
  });

  it('list join', () => {
    expectOutput(
      'let items = ["a", "b", "c"]\nprint(join(items, "-"))',
      ['"a-b-c"']
    );
  });

  it('dict literal and access', () => {
    expectOutput(
      'let d = {"name": "Grape", "version": 1}\nprint(d["name"])',
      ['"Grape"']
    );
  });

  it('dict set and get', () => {
    expectOutput(
      'let d = {"a": 1}\nd["b"] = 2\nprint(d["b"])',
      ['2']
    );
  });

  it('dict keys', () => {
    expectOutput(
      'let d = {"x": 1, "y": 2}\nlet keys = keys(d)\nprint(keys)',
      ['[1, 2]']
    );
  });

  it('string methods', () => {
    expectOutput(
      'let s = "Hello WayUI"\nprint(s.upper())\nprint(s.lower())\nprint(len(s))',
      ['"HELLO WAYUI"', '"hello wayui"', '9']
    );
  });

  it('string split', () => {
    expectOutput(
      'let s = "a b c"\nlet parts = s.split()\nprint(parts)',
      ['["a", "b", "c"]']
    );
  });

  it('nested lists', () => {
    expectOutput(
      'let grid = [[1, 2], [3, 4]]\nprint(grid[1][0])',
      ['3']
    );
  });
});

// ── Interpreter: Built-ins ─────────────────
describe('Interpreter: Built-ins', () => {
  it('abs', () => {
    expectOutput('print(abs(-42))', ['42']);
  });

  it('min/max', () => {
    expectOutput('print(min([3, 1, 4]))\nprint(max([3, 1, 4]))', ['1', '4']);
  });

  it('floor/ceil/round', () => {
    expectOutput('print(floor(3.7))\nprint(ceil(3.1))\nprint(round(3.5))', ['3', '4', '4']);
  });

  it('sqrt', () => {
    expectOutput('print(sqrt(16))', ['4']);
  });

  it('pow', () => {
    expectOutput('print(pow(2, 10))', ['1024']);
  });

  it('sum', () => {
    expectOutput('print(sum([1, 2, 3, 4]))', ['10']);
  });

  it('sorted', () => {
    expectOutput('print(sorted([3, 1, 2]))', ['[1, 2, 3]']);
  });

  it('reversed', () => {
    expectOutput('print(reversed([1, 2, 3]))', ['[3, 2, 1]']);
  });

  it('type', () => {
    expectOutput('print(type(42))\nprint(type("hi"))\nprint(type(true))', ['"number"', '"string"', '"bool"']);
  });

  it('is_number / is_string', () => {
    expectOutput('print(is_number(42))\nprint(is_string("hi"))', ['true', 'true']);
  });

  it('concat', () => {
    expectOutput('print(concat("hello", " world"))', ['"hello world"']);
  });

  it('range with start and step', () => {
    expectOutput('for i in range(1, 10, 3)\n    print(str(i))', ['"1"', '"4"', '"7"']);
  });

  it('string replacement', () => {
    expectOutput('print(replace("hello world", "world", "WayUI"))', ['"hello WayUI"']);
  });

  it('substring', () => {
    expectOutput('print(substring("WayScript", 3, 8))', ['"Script"']);
  });
});

// ── Interpreter: Ternary ───────────────────
describe('Interpreter: Ternary', () => {
  it('ternary operator', () => {
    expectOutput(
      'let x = 5\nlet label = x > 3 ~ "big" : "small"\nprint(label)',
      ['"big"']
    );
  });
});

// ── Interpreter: Errors ────────────────────
describe('Interpreter: Errors', () => {
  it('raises on undefined variable', () => {
    expect(() => run('print(undefined_var)')).toThrow();
  });

  it('raises on division by zero', () => {
    expect(() => run('print(1 / 0)')).toThrow();
  });

  it('raises on calling non-callable', () => {
    expect(() => run('let x = 42\nx(1)')).toThrow();
  });
});
