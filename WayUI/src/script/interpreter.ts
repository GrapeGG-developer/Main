// ─────────────────────────────────────────────
// WayScript Tree-Walking Interpreter
// ─────────────────────────────────────────────
import type {
  Program,
  Statement,
  Expression,
  VarDecl,
  FnDecl,
  IfStatement,
  WhileStatement,
  DoWhileStatement,
  ForStatement,
  ReturnStatement,
  BlockStatement,
  NumberLiteral,
  StringLiteral,
  BoolLiteral,
  Identifier,
  BinaryExpr,
  UnaryExpr,
  LogicalExpr,
  AssignExpr,
  CompoundAssignExpr,
  CallExpr,
  MemberExpr,
  IndexExpr,
  ArrayExpr,
  ObjectExpr,
  FnExpr,
  BlockExpr,
  TernaryExpr,
  LetExpr,
  LambdaExpr,
} from './ast';
import {
  WsValue,
  WsNumber,
  WsString,
  WsBool,
  WsNull,
  WsArray,
  WsDict,
  WsFunction,
  toWsNull,
  toWsNumber,
} from './values';
import { Environment, WayScriptError } from './environment';

// ── Execution signals ─────────────────────────
class BreakSignal extends Error {
  constructor() {
    super('break');
    this.name = 'BreakSignal';
  }
}

class ContinueSignal extends Error {
  constructor() {
    super('continue');
    this.name = 'ContinueSignal';
  }
}

class ReturnSignal extends Error {
  constructor(public value: WsValue) {
    super('return');
    this.name = 'ReturnSignal';
  }
}

export interface InterpreterOptions {
  onLog?: (message: string) => void;
}

export class Interpreter {
  private env: Environment;
  private options: InterpreterOptions;

  constructor(options: InterpreterOptions = {}) {
    this.env = new Environment(null);
    this.options = options;
    this.builtins();
  }

  private log(msg: string): void {
    this.options.onLog?.(msg);
  }

  private assertString(v: WsValue, op: string): WsString {
    if (v instanceof WsString) return v;
    throw new WayScriptError(
      `TypeError: expected string on '${op}' but got ${v.inspect()}`,
      0, 0
    );
  }

  private truthy(v: WsValue): boolean {
    if (v instanceof WsBool) return v.value;
    if (v instanceof WsNumber) return v.value !== 0;
    if (v instanceof WsString) return v.value.length > 0;
    if (v instanceof WsNull) return false;
    if (v instanceof WsArray) return v.values.length > 0;
    if (v instanceof WsDict) return v.length > 0;
    return true;
  }

  private toNumber(v: WsValue): number {
    if (v instanceof WsNumber) return v.value;
    if (v instanceof WsString) {
      const n = parseFloat(v.value);
      if (!isNaN(n)) return n;
    }
    if (v instanceof WsBool) return v.value ? 1 : 0;
    if (v instanceof WsNull) return 0;
    throw new WayScriptError(`TypeError: cannot convert ${v.inspect()} to number`, 0, 0);
  }

  private builtinFn(
    name: string,
    params: string[],
    nativeFn: (...args: WsValue[]) => WsValue
  ): WsFunction {
    return new WsFunction(name, params, null, {}, true, nativeFn);
  }

  private builtins(): void {
    const arg0 = (a: WsValue[]): WsValue => a[0] ?? toWsNull();
    const arg1 = (a: WsValue[]): WsValue => a[1] ?? toWsNull();

    // ── Math ──
    this.env.define('abs', this.builtinFn('abs', ['x'], (...a: WsValue[]) => toWsNumber(Math.abs(this.toNumber(arg0(a))))));
    this.env.define('min', this.builtinFn('min', ['args'], (...a: WsValue[]) => {
      const args = arg0(a);
      if (args instanceof WsArray) {
        let minV = this.toNumber(args.get(0));
        for (const v of args.values.slice(1)) {
          const n = this.toNumber(v);
          if (n < minV) minV = n;
        }
        return toWsNumber(minV);
      }
      return toWsNumber(0);
    }));
    this.env.define('max', this.builtinFn('max', ['args'], (...a: WsValue[]) => {
      const args = arg0(a);
      if (args instanceof WsArray) {
        let maxV = this.toNumber(args.get(0));
        for (const v of args.values.slice(1)) {
          const n = this.toNumber(v);
          if (n > maxV) maxV = n;
        }
        return toWsNumber(maxV);
      }
      return toWsNumber(0);
    }));
    this.env.define('floor', this.builtinFn('floor', ['x'], (...a: WsValue[]) => toWsNumber(Math.floor(this.toNumber(arg0(a))))));
    this.env.define('ceil', this.builtinFn('ceil', ['x'], (...a: WsValue[]) => toWsNumber(Math.ceil(this.toNumber(arg0(a))))));
    this.env.define('round', this.builtinFn('round', ['x'], (...a: WsValue[]) => toWsNumber(Math.round(this.toNumber(arg0(a))))));
    this.env.define('sqrt', this.builtinFn('sqrt', ['x'], (...a: WsValue[]) => toWsNumber(Math.sqrt(this.toNumber(arg0(a))))));
    this.env.define('pow', this.builtinFn('pow', ['b', 'e'], (...a: WsValue[]) => toWsNumber(Math.pow(this.toNumber(arg0(a)), this.toNumber(arg1(a))))));
    this.env.define('sin', this.builtinFn('sin', ['x'], (...a: WsValue[]) => toWsNumber(Math.sin(this.toNumber(arg0(a))))));
    this.env.define('cos', this.builtinFn('cos', ['x'], (...a: WsValue[]) => toWsNumber(Math.cos(this.toNumber(arg0(a))))));
    this.env.define('tan', this.builtinFn('tan', ['x'], (...a: WsValue[]) => toWsNumber(Math.tan(this.toNumber(arg0(a))))));
    this.env.define('random', this.builtinFn('random', [], () => toWsNumber(Math.random())));
    this.env.define('rint', this.builtinFn('rint', ['x'], (...a: WsValue[]) => toWsNumber(Math.trunc(this.toNumber(arg0(a))))));

    // ── String ──
    this.env.define('len', this.builtinFn('len', ['v'], (...a: WsValue[]) => {
      const v = arg0(a);
      if (v instanceof WsString) return toWsNumber(v.value.length);
      if (v instanceof WsArray) return toWsNumber(v.values.length);
      if (v instanceof WsDict) return toWsNumber(v.length);
      return toWsNumber(0);
    }));
    this.env.define('str', this.builtinFn('str', ['v'], (...a: WsValue[]) => {
      const v = arg0(a);
      return new WsString(v instanceof WsString ? v.value : v.inspect());
    }));
    this.env.define('num', this.builtinFn('num', ['s'], (...a: WsValue[]) => toWsNumber(this.toNumber(arg0(a)))));
    this.env.define('print', this.builtinFn('print', ['v'], (...a: WsValue[]) => {
      const v = arg0(a);
      this.log(v.inspect());
      return toWsNull();
    }));
    this.env.define('type', this.builtinFn('type', ['v'], (...a: WsValue[]) => new WsString(arg0(a).kind)));

    // ── Collections ──
    this.env.define('range', this.builtinFn('range', ['n', 'start', 'step'], (...args: WsValue[]) => {
      let n: number;
      let start = 0;
      let step = 1;
      if (args.length === 1) {
        n = this.toNumber(args[0]);
      } else if (args.length === 2) {
        start = this.toNumber(args[0]);
        n = this.toNumber(args[1]);
      } else {
        start = this.toNumber(args[0]);
        n = this.toNumber(args[1]);
        step = this.toNumber(args[2]);
      }
      const arr = new WsArray([] as WsNumber[]);
      for (let i = start; i < n; i += step) {
        arr.push(toWsNumber(i));
      }
      return arr;
    }));
    this.env.define('list', this.builtinFn('list', ['items'], (...a: WsValue[]) => {
      const items = arg0(a);
      if (items instanceof WsArray) return items;
      return new WsArray([items]);
    }));
    this.env.define('sum', this.builtinFn('sum', ['arr'], (...a: WsValue[]) => {
      const arr = arg0(a);
      if (arr instanceof WsArray) {
        let total = 0;
        for (const v of arr.values) total += this.toNumber(v);
        return toWsNumber(total);
      }
      return toWsNumber(0);
    }));
    this.env.define('sorted', this.builtinFn('sorted', ['arr'], (...a: WsValue[]) => {
      const arr = arg0(a);
      if (arr instanceof WsArray) return arr.sort();
      return new WsArray([]);
    }));
    this.env.define('reversed', this.builtinFn('reversed', ['arr'], (...a: WsValue[]) => {
      const arr = arg0(a);
      if (arr instanceof WsArray) return arr.reverse();
      return new WsArray([]);
    }));
    this.env.define('concat', this.builtinFn('concat', ['a', 'b'], (...a2: WsValue[]) => {
      const l = arg0(a2);
      const r = arg1(a2);
      if (l instanceof WsString && r instanceof WsString) {
        return new WsString(l.value + r.value);
      }
      if (l instanceof WsArray && r instanceof WsArray) {
        return l.concat(r);
      }
      return new WsString(l.inspect() + r.inspect());
    }));
    this.env.define('join', this.builtinFn('join', ['arr', 'sep'], (...a2: WsValue[]) => {
      const arr = arg0(a2);
      const sep = arg1(a2);
      if (arr instanceof WsArray) {
        const s = sep instanceof WsString ? sep.value : ' ';
        return new WsString(arr.join(s));
      }
      return new WsString('');
    }));
    this.env.define('split', this.builtinFn('split', ['s', 'sep'], (...a2: WsValue[]) => {
      const s = this.assertString(arg0(a2), 'split');
      const sepStr = arg1(a2) instanceof WsString ? (arg1(a2) as WsString).value : ' ';
      const parts = s.value.split(sepStr);
      return new WsArray(parts.map((p) => new WsString(p)));
    }));
    this.env.define('upper', this.builtinFn('upper', ['s'], (...a: WsValue[]) => new WsString(this.assertString(arg0(a), 'upper').value.toUpperCase())));
    this.env.define('lower', this.builtinFn('lower', ['s'], (...a: WsValue[]) => new WsString(this.assertString(arg0(a), 'lower').value.toLowerCase())));
    this.env.define('trim', this.builtinFn('trim', ['s'], (...a: WsValue[]) => new WsString(this.assertString(arg0(a), 'trim').value.trim())));
    this.env.define('substring', this.builtinFn('substring', ['s', 'start', 'end'], (...a2: WsValue[]) => {
      const str = this.assertString(arg0(a2), 'substring').value;
      const st = a2[1] ? this.toNumber(a2[1]) : 0;
      const en = a2[2] ? this.toNumber(a2[2]) : str.length;
      return new WsString(str.substring(st, en));
    }));
    this.env.define('replace', this.builtinFn('replace', ['s', 'old', 'new'], (...a2: WsValue[]) => {
      const str = this.assertString(arg0(a2), 'replace').value;
      const oldStr = a2[1] instanceof WsString ? (a2[1] as WsString).value : '';
      const newStr = a2[2] instanceof WsString ? (a2[2] as WsString).value : '';
      return new WsString(str.replace(oldStr, newStr));
    }));

    // ── Type checks ──
    this.env.define('is_number', this.builtinFn('is_number', ['v'], (...a: WsValue[]) => new WsBool(arg0(a) instanceof WsNumber)));
    this.env.define('is_string', this.builtinFn('is_string', ['v'], (...a: WsValue[]) => new WsBool(arg0(a) instanceof WsString)));
    this.env.define('is_bool', this.builtinFn('is_bool', ['v'], (...a: WsValue[]) => new WsBool(arg0(a) instanceof WsBool)));
    this.env.define('is_array', this.builtinFn('is_array', ['v'], (...a: WsValue[]) => new WsBool(arg0(a) instanceof WsArray)));
    this.env.define('is_dict', this.builtinFn('is_dict', ['v'], (...a: WsValue[]) => new WsBool(arg0(a) instanceof WsDict)));
    this.env.define('is_null', this.builtinFn('is_null', ['v'], (...a: WsValue[]) => new WsBool(arg0(a) instanceof WsNull)));
    this.env.define('is_defined', this.builtinFn('is_defined', ['name'], (...a: WsValue[]) => {
      const s = this.assertString(arg0(a), 'is_defined').value;
      return new WsBool(this.env.has(s));
    }));
  }

  // ── Public API ──────────────────────────────
  run(program: Program): void {
    try {
      this.execBlock(program.statements);
    } catch (e) {
      if (e instanceof ReturnSignal || e instanceof BreakSignal || e instanceof ContinueSignal) return;
      throw e;
    }
  }

  /** Register a global builtin function into the top-level environment. */
  registerGlobal(name: string, fn: WsFunction): void {
    // Walk to root and register there
    let root = this.env;
    while (root.parent) root = root.parent;
    root.define(name, fn);
  }

  // ── Execution ───────────────────────────────
  private execBlock(stmts: Statement[]): void {
    const blockEnv = new Environment(this.env);
    this.env = blockEnv;
    try {
      for (const stmt of stmts) {
        this.execStatement(stmt);
      }
    } finally {
      this.env = blockEnv.parent ?? this.env;
    }
  }

  private execStatement(stmt: Statement): void {
    switch (stmt.kind) {
      case 'expression':
        this.execExpression(stmt.expression);
        break;
      case 'var-decl':
        this.execVarDecl(stmt as VarDecl);
        break;
      case 'fn-decl':
        this.execFnDecl(stmt as FnDecl);
        break;
      case 'if':
        this.execIf(stmt as IfStatement);
        break;
      case 'while':
        this.execWhile(stmt as WhileStatement);
        break;
      case 'do-while':
        this.execDoWhile(stmt as DoWhileStatement);
        break;
      case 'for':
        this.execFor(stmt as ForStatement);
        break;
      case 'break':
        throw new BreakSignal();
      case 'continue':
        throw new ContinueSignal();
      case 'return': {
        const ret = stmt as ReturnStatement;
        const val = ret.value ? this.execExpression(ret.value) : toWsNull();
        throw new ReturnSignal(val);
      }
      case 'block':
      case 'expr-block':
        this.execBlock((stmt as BlockStatement).statements);
        break;
    }
  }

  private execVarDecl(stmt: VarDecl): void {
    const val = stmt.value ? this.execExpression(stmt.value) : toWsNull();
    this.env.define(stmt.name, val);
  }

  private execFnDecl(stmt: FnDecl): void {
    const fn = new WsFunction(stmt.name ?? 'anonymous', stmt.params, stmt.body);
    if (stmt.name) {
      const selfEnv = new Environment(this.env);
      selfEnv.define(stmt.name, fn);
      fn.closure = selfEnv.snapshot();
      this.env.define(stmt.name, fn);
    } else {
      this.env.set('anonymous_fn', fn);
    }
  }

  private execIf(stmt: IfStatement): void {
    const cond = this.execExpression(stmt.condition);
    if (this.truthy(cond)) {
      this.execStatement(stmt.consequence);
    } else if (stmt.alternative) {
      const alt = stmt.alternative;
      if (alt.kind === 'if') {
        this.execIf(alt);
      } else if (alt.kind === 'block') {
        this.execBlock(alt.statements);
      } else {
        this.execStatement(alt);
      }
    }
  }

  private execWhile(stmt: WhileStatement): void {
    while (true) {
      const cond = this.execExpression(stmt.condition);
      if (!this.truthy(cond)) break;
      try {
        this.execStatement(stmt.body);
      } catch (e) {
        if (e instanceof BreakSignal) break;
        if (e instanceof ContinueSignal) continue;
        throw e;
      }
    }
  }

  private execDoWhile(stmt: DoWhileStatement): void {
    let doAgain = true;
    while (doAgain) {
      doAgain = false;
      try {
        this.execStatement(stmt.body);
      } catch (e) {
        if (e instanceof BreakSignal) return;
        if (e instanceof ContinueSignal) {
          doAgain = this.truthy(this.execExpression(stmt.condition));
          continue;
        }
        throw e;
      }
      doAgain = this.truthy(this.execExpression(stmt.condition));
    }
  }

  private execFor(stmt: ForStatement): void {
    // for-in loop
    if (stmt.isForIn && stmt.iterable) {
      const iterable = this.execExpression(stmt.iterable);
      if (iterable instanceof WsArray) {
        const varName = stmt.init?.kind === 'var-decl' ? (stmt.init as VarDecl).name : 'item';
        const forEnv = new Environment(this.env);
        this.env = forEnv;
        try {
          for (const item of iterable.values) {
            forEnv.define(varName, item);
            try {
              this.execStatement(stmt.body);
            } catch (e) {
              if (e instanceof BreakSignal) break;
              if (e instanceof ContinueSignal) continue;
              throw e;
            }
          }
        } finally {
          this.env = forEnv.parent ?? this.env;
        }
      }
      return;
    }

    // c-style for loop
    const forEnv = new Environment(this.env);
    this.env = forEnv;
    try {
      if (stmt.init) {
        if (stmt.init.kind === 'var-decl') {
          this.execVarDecl(stmt.init);
        } else {
          this.execStatement(stmt.init);
        }
      }

      while (true) {
        if (stmt.condition) {
          const cond = this.execExpression(stmt.condition);
          if (!this.truthy(cond)) break;
        }

        try {
          this.execStatement(stmt.body);
        } catch (e) {
          if (e instanceof BreakSignal) break;
          if (e instanceof ContinueSignal) {
            if (stmt.update) this.execExpression(stmt.update);
            continue;
          }
          throw e;
        }

        if (stmt.update) this.execExpression(stmt.update);
      }
    } finally {
      this.env = forEnv.parent ?? this.env;
    }
  }

  // ── Expressions ─────────────────────────────
  execExpression(expr: Expression): WsValue {
    switch (expr.kind) {
      case 'number':
        return new WsNumber((expr as NumberLiteral).value);
      case 'string':
        return new WsString((expr as StringLiteral).value);
      case 'bool':
        return new WsBool((expr as BoolLiteral).value);
      case 'null':
        return toWsNull();
      case 'ident': {
        const id = expr as Identifier;
        return this.env.get(id.name);
      }
      case 'binary':
        return this.execBinary(expr as BinaryExpr);
      case 'unary':
        return this.execUnary(expr as UnaryExpr);
      case 'logical':
        return this.execLogical(expr as LogicalExpr);
      case 'assign':
        return this.execAssign(expr as AssignExpr);
      case 'compound-assign':
        return this.execCompoundAssign(expr as CompoundAssignExpr);
      case 'call':
        return this.execCall(expr as CallExpr);
      case 'member':
        return this.execMember(expr as MemberExpr);
      case 'index':
        return this.execIndex(expr as IndexExpr);
      case 'array':
        return this.execArray(expr as ArrayExpr);
      case 'object':
        return this.execObject(expr as ObjectExpr);
      case 'fn-expr':
        return this.execFnExpr(expr as FnExpr);
      case 'lambda':
        return this.execLambda(expr as LambdaExpr);
      case 'block-expr': {
        const blockExpr = expr as BlockExpr;
        const innerEnv = new Environment(this.env);
        this.env = innerEnv;
        try {
          for (const s of blockExpr.statements) {
            this.execStatement(s);
          }
        } finally {
          this.env = innerEnv.parent ?? this.env;
        }
        return toWsNull();
      }
      case 'ternary': {
        const t = expr as TernaryExpr;
        const cond = this.execExpression(t.condition);
        return this.truthy(cond)
          ? this.execExpression(t.consequence)
          : this.execExpression(t.alternative);
      }
      case 'let': {
        const letExpr = expr as LetExpr;
        const val = this.execExpression(letExpr.value);
        this.execAssign({
          kind: 'assign',
          target: letExpr.target,
          value: val as unknown as Expression,
          line: letExpr.line,
          col: letExpr.col,
        });
        return val;
      }
    }
  }

  private execBinary(expr: BinaryExpr): WsValue {
    const op = expr.op;

    if (op === '+') {
      const left = this.execExpression(expr.left);
      const right = this.execExpression(expr.right);
      if (left instanceof WsString && right instanceof WsString) {
        return new WsString(left.value + right.value);
      }
      if (left instanceof WsString) {
        return new WsString(left.value + right.inspect());
      }
      if (right instanceof WsString) {
        return new WsString(left.inspect() + right.value);
      }
      return toWsNumber(this.toNumber(left) + this.toNumber(right));
    }

    const left = this.execExpression(expr.left);
    const right = this.execExpression(expr.right);

    switch (op) {
      case '-':
        return toWsNumber(this.toNumber(left) - this.toNumber(right));
      case '*':
        return toWsNumber(this.toNumber(left) * this.toNumber(right));
      case '/': {
        const rn = this.toNumber(right);
        if (rn === 0) throw new WayScriptError('ArithmeticError: division by zero', expr.line, expr.col);
        return toWsNumber(this.toNumber(left) / rn);
      }
      case '%': {
        const rn = this.toNumber(right);
        if (rn === 0) throw new WayScriptError('ArithmeticError: modulo by zero', expr.line, expr.col);
        return toWsNumber(this.toNumber(left) % rn);
      }
      case '<':
        return new WsBool(this.toNumber(left) < this.toNumber(right));
      case '>':
        return new WsBool(this.toNumber(left) > this.toNumber(right));
      case '<=':
        return new WsBool(this.toNumber(left) <= this.toNumber(right));
      case '>=':
        return new WsBool(this.toNumber(left) >= this.toNumber(right));
      case '==':
        return new WsBool(this.valueEq(left, right));
      case '!=':
        return new WsBool(!this.valueEq(left, right));
      default:
        throw new WayScriptError(`Unsupported binary operator '${op}'`, expr.line, expr.col);
    }
  }

  private valueEq(a: WsValue, b: WsValue): boolean {
    if (a instanceof WsNumber && b instanceof WsNumber) return a.value === b.value;
    if (a instanceof WsString && b instanceof WsString) return a.value === b.value;
    if (a instanceof WsBool && b instanceof WsBool) return a.value === b.value;
    if (a instanceof WsNull && b instanceof WsNull) return true;
    if (a instanceof WsArray && b instanceof WsArray) {
      if (a.values.length !== b.values.length) return false;
      for (let i = 0; i < a.values.length; i++) {
        if (!this.valueEq(a.get(i), b.get(i))) return false;
      }
      return true;
    }
    if (a instanceof WsDict && b instanceof WsDict) {
      const aKeys = a.keys();
      const bKeys = b.keys();
      if (aKeys.length !== bKeys.length) return false;
      for (const k of aKeys) {
        if (!b.has(k) || !this.valueEq(a.get(k), b.get(k))) return false;
      }
      return true;
    }
    return false;
  }

  private execUnary(expr: UnaryExpr): WsValue {
    const val = this.execExpression(expr.operand);
    switch (expr.op) {
      case '-':
        return toWsNumber(-this.toNumber(val));
      case 'not':
        return new WsBool(!this.truthy(val));
      default:
        throw new WayScriptError(`Unsupported unary operator '${expr.op}'`, expr.line, expr.col);
    }
  }

  private execLogical(expr: LogicalExpr): WsValue {
    const left = this.execExpression(expr.left);
    if (expr.op === 'and') {
      if (!this.truthy(left)) return left;
      return this.execExpression(expr.right);
    }
    if (this.truthy(left)) return left;
    return this.execExpression(expr.right);
  }

  private execAssign(expr: AssignExpr): WsValue {
    const val = this.execExpression(expr.value);
    const target = expr.target;

    if (target.kind === 'ident') {
      const id = target as Identifier;
      if (this.env.has(id.name)) {
        this.env.set(id.name, val);
      } else {
        this.env.define(id.name, val);
      }
    } else if (target.kind === 'index') {
      const idx = target as IndexExpr;
      const obj = this.execExpression(idx.object);
      const keyVal = this.execExpression(idx.index);
      if (obj instanceof WsDict) {
        const key = keyVal instanceof WsString ? keyVal.value : keyVal.inspect();
        obj.set(key, val);
      } else if (obj instanceof WsArray) {
        const i = this.toNumber(keyVal);
        obj.set(i, val);
      } else {
        throw new WayScriptError(`Cannot assign to index of ${obj.kind}`, expr.line, expr.col);
      }
    } else if (target.kind === 'member') {
      const mem = target as MemberExpr;
      const obj = this.execExpression(mem.object);
      if (obj instanceof WsDict) {
        obj.set(mem.property, val);
      } else {
        throw new WayScriptError(`Cannot assign to property '${mem.property}' of ${obj.kind}`, expr.line, expr.col);
      }
    } else {
      throw new WayScriptError('Invalid assignment target', expr.line, expr.col);
    }
    return val;
  }

  private execCompoundAssign(expr: CompoundAssignExpr): WsValue {
    const val = this.execExpression(expr.value);
    const op = expr.op;
    const target = expr.target;

    if (target.kind === 'ident') {
      const id = target as Identifier;
      const current = this.env.get(id.name);
      const result = this.doCompound(current, val, op);
      this.env.set(id.name, result);
      return result;
    }

    if (target.kind === 'index') {
      const idx = target as IndexExpr;
      const obj = this.execExpression(idx.object);
      const keyVal = this.execExpression(idx.index);
      if (obj instanceof WsDict) {
        const key = keyVal instanceof WsString ? keyVal.value : keyVal.inspect();
        const current = obj.get(key);
        const result = this.doCompound(current, val, op);
        obj.set(key, result);
        return result;
      } else if (obj instanceof WsArray) {
        const i = this.toNumber(keyVal);
        const current = obj.get(i);
        const result = this.doCompound(current, val, op);
        obj.set(i, result);
        return result;
      }
    }

    if (target.kind === 'member') {
      const mem = target as MemberExpr;
      const obj = this.execExpression(mem.object);
      if (obj instanceof WsDict) {
        const current = obj.get(mem.property);
        const result = this.doCompound(current, val, op);
        obj.set(mem.property, result);
        return result;
      }
    }

    throw new WayScriptError('Invalid compound assignment target', expr.line, expr.col);
  }

  private doCompound(left: WsValue, right: WsValue, op: string): WsValue {
    // Normalize compound operator (e.g., '+=' → '+')
    const baseOp = op.replace('=', '');
    switch (baseOp) {
      case '+':
        if (left instanceof WsString) {
          const s = right instanceof WsString ? right.value : right.inspect();
          return new WsString(left.value + s);
        }
        return toWsNumber(this.toNumber(left) + this.toNumber(right));
      case '-':
        return toWsNumber(this.toNumber(left) - this.toNumber(right));
      case '*':
        return toWsNumber(this.toNumber(left) * this.toNumber(right));
      case '/': {
        const rn = this.toNumber(right);
        if (rn === 0) throw new WayScriptError('ArithmeticError: division by zero', 0, 0);
        return toWsNumber(this.toNumber(left) / rn);
      }
      default:
        throw new WayScriptError(`Unsupported compound operator '${op}'`, 0, 0);
    }
  }

  private execCall(expr: CallExpr): WsValue {
    const callee = this.execExpression(expr.callee);
    const args: WsValue[] = expr.args.map((a) => this.execExpression(a));

    if (callee instanceof WsFunction) {
      return callee.call(this, args);
    }

    throw new WayScriptError(
      `TypeError: '${this.describe(callee)}' is not callable`,
      expr.line,
      expr.col
    );
  }

  private describe(v: WsValue): string {
    if (v instanceof WsFunction) return v.name;
    if (v instanceof WsNumber) return 'number';
    if (v instanceof WsString) return 'string';
    if (v instanceof WsBool) return 'bool';
    if (v instanceof WsNull) return 'null';
    if (v instanceof WsArray) return 'list';
    if (v instanceof WsDict) return 'dict';
    return v.kind;
  }

  private execMember(expr: MemberExpr): WsValue {
    const obj = this.execExpression(expr.object);
    const prop = expr.property;

    if (obj instanceof WsDict) {
      const val = obj.get(prop);
      if (!(val instanceof WsNull)) return val;
    }

    if (obj instanceof WsArray) {
      const arr = obj;
      const methods: Record<string, (...args: WsValue[]) => WsValue> = {
        push: (...a: WsValue[]) => {
          arr.push(a[0]);
          return toWsNumber(arr.values.length);
        },
        unshift: (...a: WsValue[]) => {
          arr.values.unshift(a[0]);
          return toWsNumber(arr.values.length);
        },
        pop: () => arr.pop(),
        slice: (s, e) => arr.slice(this.toNumber(s), e ? this.toNumber(e) : undefined),
        concat: (o) => (o instanceof WsArray ? arr.concat(o) : (arr.push(o), arr)),
        join: (sep) => new WsString(arr.join(sep instanceof WsString ? sep.value : ' ')),
        reverse: () => arr.reverse(),
        sort: () => arr.sort(),
        indexOf: (v) => toWsNumber(arr.indexOf(v)),
        length: () => toWsNumber(arr.values.length),
      };
      if (methods[prop]) {
        return this.builtinFn(prop, [], methods[prop]);
      }
      throw new WayScriptError(`AttributeError: list has no attribute '${prop}'`, expr.line, expr.col);
    }

    if (obj instanceof WsString) {
      const s = obj.value;
      const methods: Record<string, (...args: WsValue[]) => WsValue> = {
        length: () => toWsNumber(s.length),
        upper: () => new WsString(s.toUpperCase()),
        lower: () => new WsString(s.toLowerCase()),
        trim: () => new WsString(s.trim()),
        split: (sep) => new WsArray(s.split(sep instanceof WsString ? sep.value : ' ').map((p) => new WsString(p))),
        substring: (a, b) => new WsString(s.substring(this.toNumber(a), b ? this.toNumber(b) : s.length)),
        replace: (o, n) => new WsString(s.replace(o instanceof WsString ? o.value : '', n instanceof WsString ? n.value : '')),
        contains: (sub) => new WsBool(s.includes(sub instanceof WsString ? sub.value : '')),
        startswith: (p) => new WsBool(s.startsWith(p instanceof WsString ? p.value : '')),
        endswith: (p) => new WsBool(s.endsWith(p instanceof WsString ? p.value : '')),
      };
      if (methods[prop]) {
        return this.builtinFn(prop, [], methods[prop]);
      }
      throw new WayScriptError(`AttributeError: string has no attribute '${prop}'`, expr.line, expr.col);
    }

    throw new WayScriptError(
      `AttributeError: ${this.describe(obj)} has no attribute '${prop}'`,
      expr.line,
      expr.col
    );
  }

  private execIndex(expr: IndexExpr): WsValue {
    const obj = this.execExpression(expr.object);
    const keyVal = this.execExpression(expr.index);

    if (obj instanceof WsArray) {
      let i = this.toNumber(keyVal);
      if (i < 0) i = obj.values.length + i;
      return obj.get(i);
    }
    if (obj instanceof WsDict) {
      const key = keyVal instanceof WsString ? keyVal.value : keyVal.inspect();
      return obj.get(key);
    }
    if (obj instanceof WsString) {
      const i = this.toNumber(keyVal);
      const s = obj.value;
      if (i < 0 || i >= s.length) return toWsNull();
      return new WsString(s[i]);
    }

    throw new WayScriptError(`TypeError: ${this.describe(obj)} is not indexable`, expr.line, expr.col);
  }

  private execArray(expr: ArrayExpr): WsValue {
    const vals: WsValue[] = expr.elements.map((e) => this.execExpression(e));
    return new WsArray(vals);
  }

  private execObject(expr: ObjectExpr): WsValue {
    const dict = new WsDict();
    for (const { key, value } of expr.properties) {
      dict.set(key, this.execExpression(value));
    }
    return dict;
  }

  private execFnExpr(expr: FnExpr): WsValue {
    const fn = new WsFunction(expr.name ?? 'anonymous', expr.params, expr.body);
    fn.closure = this.env.snapshot();
    return fn;
  }

  private execLambda(expr: LambdaExpr): WsValue {
    const fn = new WsFunction('lambda', expr.params, {
      kind: 'block',
      statements: [
        {
          kind: 'return',
          value: expr.body,
          line: expr.line,
          col: expr.line,
        },
      ],
      line: expr.line,
      col: expr.line,
    });
    fn.closure = this.env.snapshot();
    return fn;
  }

  // ── Function interpretation (public for WsFunction.call) ──
  interpretFn(fn: WsFunction, args: WsValue[]): WsValue {
    const body = fn.body as BlockStatement;
    if (!body) return toWsNull();

    const fnEnv = new Environment(this.env);
    for (let i = 0; i < fn.params.length; i++) {
      const val = i < args.length ? args[i] : toWsNull();
      fnEnv.define(fn.params[i], val);
    }
    for (const [k, v] of Object.entries(fn.closure)) {
      if (!fnEnv.has(k)) {
        fnEnv.define(k, v);
      }
    }

    this.env = fnEnv;
    try {
      this.execBlock(body.statements);
      return toWsNull();
    } catch (e) {
      if (e instanceof ReturnSignal) return e.value;
      throw e;
    } finally {
      this.env = fnEnv.parent ?? this.env;
    }
  }
}
