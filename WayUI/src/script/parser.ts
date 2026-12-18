// ─────────────────────────────────────────────
// WayScript Parser
// Recursive-descent parser producing a typed AST.
//
// Grammar (informal):
//   program    → statement* EOF
//   statement  → var-decl | fn-decl | if | while | do-while | for | break | continue | return | block | expr-stmt
//   var-decl   → ("let"|"const"|"var") IDENT ("=" expression)? NEWLINE
//   fn-decl    → "fn" IDENT? "(" params ")" block
//   if         → "if" expr statement ("elif" expr statement)* ("else" statement)?
//   while      → "while" expr statement
//   do-while   → "do" statement "while" expr
//   for        → "for" ("(" init ";" cond ";" update ")" | "IDENT" "in" expr) statement
//   block      → "{" statement* "}"
//   expr       → ternary | or-expr
//   or-expr    → and-expr ("or" and-expr)*
//   and-expr   → equality ("and" equality)*
//   equality   → comparison (("=="|"!=") comparison)*
//   comparison → addition (("<"|">"|"<="|">=") addition)*
//   addition   → term (("+"|"-") term)*
//   term       → unary (("*"|"/"|"%" ) unary)*
//   unary      → ("-") unary | postfix
//   postfix    → primary (("." IDENT) | "[" expr "]" | "(" args ")")*
//   primary    → NUMBER | STRING | BOOL | NULL | IDENT | "(" expr ")" | "[" array "]" | "{" object "}" | fn-expr | lambda
//   lambda     → "fn" "(" params ")" (block | expr)
// ─────────────────────────────────────────────
import type { Token, TokenType } from './lexer';
import {
  type Program,
  type Statement,
  type Expression,
  type NumberLiteral,
  type StringLiteral,
  type BoolLiteral,
  type NullLiteral,
  type Identifier,
  type BinaryExpr,
  type UnaryExpr,
  type LogicalExpr,
  type AssignExpr,
  type CompoundAssignExpr,
  type CallExpr,
  type MemberExpr,
  type IndexExpr,
  type ArrayExpr,
  type ObjectExpr,
  type FnExpr,
  type BlockExpr,
  type TernaryExpr,
  type LambdaExpr,
  type IfStatement,
  type WhileStatement,
  type DoWhileStatement,
  type ForStatement,
  type BreakStatement,
  type ContinueStatement,
  type ReturnStatement,
  type BlockStatement,
  type VarDecl,
  type FnDecl,
  type ExpressionStatement,
  type ExprBlock,
} from './ast';

export interface ParseError {
  message: string;
  line: number;
  col: number;
}

export interface ParserOptions {
  strict?: boolean;
}

const COMPOUND_OPS: Record<string, string> = {
  PLUS_ASSIGN: '+',
  MINUS_ASSIGN: '-',
  STAR_ASSIGN: '*',
  SLASH_ASSIGN: '/',
};

export class Parser {
  private tokens: Token[] = [];
  private pos = 0;
  private _errors: ParseError[] = [];

  constructor(tokens: Token[], private options: ParserOptions = {}) {
    this.tokens = tokens;
  }

  parse(): Program {
    this.pos = 0;
    this._errors = [];
    const stmts: Statement[] = [];
    while (!this.check('EOF')) {
      const stmt = this.statement();
      if (stmt) stmts.push(stmt);
    }
    return { kind: 'program', statements: stmts, line: 1, col: 1 };
  }

  get errors(): ParseError[] {
    return this._errors;
  }

  // ── Helpers ─────────────────────────────────
  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    const t = this.peek();
    if (t.type !== 'EOF') this.pos++;
    return t;
  }

  private check(type: TokenType, offset = 0): boolean {
    return this.peek(offset).type === type;
  }

  private skipNewlines(): void {
    while (this.check('NEWLINE')) this.advance();
  }

  private atEnd(): boolean {
    return this.check('EOF');
  }

  private expect(type: TokenType, message?: string): Token {
    const t = this.advance();
    if (t.type !== type) {
      this._errors.push({
        message: message ?? `Expected ${type} but got '${t.value}'`,
        line: t.line,
        col: t.col,
      });
      return t;
    }
    return t;
  }

  private makeIdent(t: Token): Identifier {
    return { kind: 'ident', name: t.value, line: t.line, col: t.col };
  }

  private makeNumber(t: Token): NumberLiteral {
    return { kind: 'number', value: t.numValue ?? 0, line: t.line, col: t.col };
  }

  private makeString(t: Token): StringLiteral {
    return { kind: 'string', value: t.value, line: t.line, col: t.col };
  }

  private makeBool(t: Token): BoolLiteral {
    return { kind: 'bool', value: t.value === 'true', line: t.line, col: t.col };
  }

  private makeNull(t: Token): NullLiteral {
    return { kind: 'null', line: t.line, col: t.col };
  }

  // ── Statements ──────────────────────────────
  private statement(): Statement | null {
    this.skipNewlines();
    if (this.atEnd()) return null;

    const t = this.peek();

    // variable declaration
    if (t.type === 'LET' || t.type === 'VARTYPE' || t.type === 'CONST') {
      return this.varDecl();
    }

    // function declaration
    if (t.type === 'FN') {
      return this.fnDecl();
    }

    // if
    if (t.type === 'IF') {
      return this.ifStatement();
    }

    // while
    if (t.type === 'WHILE') {
      return this.whileStatement();
    }

    // do
    if (t.type === 'DO') {
      return this.doWhileStatement();
    }

    // for
    if (t.type === 'FOR') {
      return this.forStatement();
    }

    // break
    if (t.type === 'BREAK') {
      this.advance();
      this.consumeNewline();
      return { kind: 'break', line: t.line, col: t.col } as BreakStatement;
    }

    // continue
    if (t.type === 'CONTINUE') {
      this.advance();
      this.consumeNewline();
      return { kind: 'continue', line: t.line, col: t.col } as ContinueStatement;
    }

    // return
    if (t.type === 'RETURN') {
      this.advance();
      let value: Expression | null = null;
      this.skipNewlines();
      if (!this.check('NEWLINE') && !this.check('EOF') && !this.check('RBRACE')) {
        value = this.expression();
      }
      this.consumeNewline();
      return { kind: 'return', value, line: t.line, col: t.col } as ReturnStatement;
    }

    // block
    if (t.type === 'LBRACE') {
      return this.blockStatement();
    }

    // expression statement
    const expr = this.expression();
    if (!expr) return null;
    this.consumeNewline();
    return { kind: 'expression', expression: expr, line: t.line, col: t.col } as ExpressionStatement;
  }

  private consumeNewline(): void {
    if (this.check('NEWLINE')) this.advance();
  }

  private varDecl(): VarDecl {
    const t = this.peek();
    this.advance(); // consume let/const/var
    const nameTok = this.expect('IDENT', 'Expected variable name after let/const');
    let value: Expression | null = null;
    if (this.check('ASSIGN')) {
      this.advance();
      value = this.expression();
    }
    this.consumeNewline();
    const isLet = t.value !== 'const';
    return { kind: 'var-decl', name: nameTok.value, value, isLet, line: t.line, col: t.col };
  }

  private fnDecl(): FnDecl {
    const t = this.peek();
    this.advance(); // consume fn

    let name: string | null = null;
    if (this.check('IDENT') && this.peek(1).type === 'LPAREN') {
      const nameTok = this.advance();
      name = nameTok.value;
    }

    this.expect('LPAREN');
    const params = this.params();
    this.expect('RPAREN');

    let body: BlockStatement;
    if (this.check('LBRACE')) {
      body = this.blockStatement() as BlockStatement;
    } else {
      // brace-less function body: one statement (like Python's single-line blocks)
      this.skipNewlines();
      const first = this.statement();
      if (!first) {
        body = { kind: 'block', statements: [], line: t.line, col: t.col };
      } else {
        body = { kind: 'block', statements: [first], line: t.line, col: t.col };
      }
    }

    return { kind: 'fn-decl', name, params, body, line: t.line, col: t.col };
  }

  private params(): string[] {
    const params: string[] = [];
    if (!this.check('RPAREN')) {
      while (true) {
        const p = this.expect('IDENT');
        params.push(p.value);
        if (this.check('COMMA')) {
          this.advance();
        } else {
          break;
        }
      }
    }
    return params;
  }

  private ifStatement(): IfStatement {
    const t = this.advance(); // if/elif
    this.skipNewlines();
    const condition = this.expression();
    this.consumeNewline();
    const consequence = this.statement()!;

    let alternative: IfStatement | ExpressionStatement | BlockStatement | null = null;

    // elif / else
    this.skipNewlines();
    if (this.check('ELIF')) {
      alternative = this.ifStatement() as IfStatement;
    } else if (this.check('ELSE')) {
      this.advance();
      this.skipNewlines();
      if (this.check('LBRACE')) {
        alternative = this.blockStatement() as BlockStatement;
      } else {
        const altStmt = this.statement()!;
        alternative = altStmt as ExpressionStatement;
      }
    }

    return { kind: 'if', condition, consequence, alternative, line: t.line, col: t.col };
  }

  private whileStatement(): WhileStatement {
    const t = this.advance(); // while
    this.skipNewlines();
    const condition = this.expression();
    this.consumeNewline();
    const body = this.collectBody();
    return { kind: 'while', condition, body, line: t.line, col: t.col };
  }

  // Collect one or more statements as a block body for loops/ifs.
  // Stops when we hit a statement that starts with a control-flow keyword
  // or when we're at end of input.
  private collectBody(): Statement {
    const first = this.statement();
    if (!first) return { kind: 'block', statements: [], line: 1, col: 1 } as BlockStatement;

    // If the first statement is already a block, return it
    if (first.kind === 'block') return first;

    // Check if the next token is another statement (not a keyword that starts a new top-level statement)
    this.skipNewlines();
    if (this.atEnd()) return first;

    const next = this.peek();
    // If the next token is a statement-starting keyword, this is the end of the body
    const stmtStarters = new Set(['LET', 'VARTYPE', 'CONST', 'FN', 'IF', 'WHILE', 'DO', 'FOR', 'BREAK', 'CONTINUE', 'RETURN', 'ELSE', 'ELIF', 'RBRACE', 'EOF', 'NEWLINE']);
    if (stmtStarters.has(next.type)) return first;

    // Otherwise, collect more statements into a block
    const stmts: Statement[] = [first];
    while (true) {
      this.skipNewlines();
      if (this.atEnd()) break;
      const p = this.peek();
      if (stmtStarters.has(p.type)) break;
      const s = this.statement();
      if (s) stmts.push(s);
      else break;
    }
    return { kind: 'block', statements: stmts, line: first.line, col: first.col } as BlockStatement;
  }

  private doWhileStatement(): DoWhileStatement {
    const t = this.advance(); // do
    this.skipNewlines();
    const body = this.statement()!;
    this.skipNewlines();
    if (!(this.check('WHILE'))) {
      this._errors.push({ message: 'Expected "while" after do block', line: t.line, col: t.col });
    } else {
      this.advance();
    }
    this.skipNewlines();
    const condition = this.expression();
    this.consumeNewline();
    return { kind: 'do-while', condition, body, line: t.line, col: t.col };
  }

  private forStatement(): ForStatement {
    const t = this.advance(); // for
    this.skipNewlines();

    let init: VarDecl | ExpressionStatement | null = null;
    let condition: Expression | null = null;
    let update: Expression | null = null;

    // for x in iterable
    if (this.check('IDENT') && this.peek(1).type === 'IN') {
      const x = this.advance();
      this.advance(); // in token
      const iterable = this.expression();
      this.consumeNewline();
      const body = this.statement()!;
      return {
        kind: 'for',
        init: { kind: 'var-decl', name: x.value, value: null, isLet: true, line: x.line, col: x.col },
        condition: null,
        update: null,
        body,
        iterable,
        isForIn: true,
        line: t.line,
        col: t.col,
      } as ForStatement;
    }

    // for (init; condition; update)
    this.expect('LPAREN');
    if (!this.check('COLON') && !this.check('SEMICOLON')) {
      // init
      if (this.check('LET') || this.check('VARTYPE') || this.check('CONST')) {
        init = this.varDecl();
      } else {
        const expr = this.expression();
        init = { kind: 'expression', expression: expr, line: t.line, col: t.col } as ExpressionStatement;
      }
    }
    if (this.check('SEMICOLON') || this.check('COLON')) {
      this.advance();
      if (!this.check('SEMICOLON') && !this.check('COLON')) {
        condition = this.expression();
      }
      if (this.check('SEMICOLON') || this.check('COLON')) {
        this.advance();
        if (!this.check('RPAREN')) {
          update = this.expression();
        }
      }
    }
    this.expect('RPAREN');
    this.consumeNewline();

    const body = this.statement()!;
    return { kind: 'for', init, condition, update, body, line: t.line, col: t.col };
  }

  private blockStatement(): BlockStatement {
    const t = this.advance(); // {
    const stmts: Statement[] = [];
    while (!this.check('RBRACE') && !this.atEnd()) {
      const s = this.statement();
      if (s) stmts.push(s);
    }
    this.expect('RBRACE');
    return { kind: 'block', statements: stmts, line: t.line, col: t.col };
  }

  // ── Expressions ─────────────────────────────
  private expression(): Expression {
    return this.ternaryExpr();
  }

  private ternaryExpr(): Expression {
    const cond = this.orExpr();
    if (this.check('TILDE')) {
      const t = this.advance();
      this.skipNewlines();
      const consequence = this.expression();
      if (!this.check('COLON')) {
        this._errors.push({ message: "Expected ':' in ternary expression", line: t.line, col: t.col });
      }
      this.advance();
      this.skipNewlines();
      const alternative = this.ternaryExpr();
      return { kind: 'ternary', condition: cond, consequence, alternative, line: t.line, col: t.col };
    }
    return cond;
  }

  private orExpr(): Expression {
    let left = this.andExpr();
    while (this.check('OR')) {
      const t = this.advance();
      const right = this.andExpr();
      left = { kind: 'logical', op: 'or', left, right, line: t.line, col: t.col };
    }
    return left;
  }

  private andExpr(): Expression {
    let left = this.equalityExpr();
    while (this.check('AND')) {
      const t = this.advance();
      const right = this.equalityExpr();
      left = { kind: 'logical', op: 'and', left, right, line: t.line, col: t.col };
    }
    return left;
  }

  private equalityExpr(): Expression {
    let left = this.comparisonExpr();
    while (this.check('EQ') || this.check('NEQ')) {
      const t = this.advance();
      const right = this.comparisonExpr();
      left = { kind: 'binary', op: t.value, left, right, line: t.line, col: t.col };
    }
    return left;
  }

  private comparisonExpr(): Expression {
    let left = this.additionExpr();
    while (this.check('LT') || this.check('GT') || this.check('LE') || this.check('GE')) {
      const t = this.advance();
      const right = this.additionExpr();
      left = { kind: 'binary', op: t.value, left, right, line: t.line, col: t.col };
    }
    return left;
  }

  private additionExpr(): Expression {
    let left = this.termExpr();
    while (this.check('PLUS') || this.check('MINUS')) {
      const t = this.advance();
      const right = this.termExpr();
      left = { kind: 'binary', op: t.value, left, right, line: t.line, col: t.col };
    }
    return left;
  }

  private termExpr(): Expression {
    let left = this.unaryExpr();
    while (this.check('STAR') || this.check('SLASH') || this.check('PERCENT')) {
      const t = this.advance();
      const right = this.unaryExpr();
      left = { kind: 'binary', op: t.value, left, right, line: t.line, col: t.col };
    }
    return left;
  }

  private unaryExpr(): Expression {
    if (this.check('MINUS')) {
      const t = this.advance();
      const operand = this.unaryExpr();
      return { kind: 'unary', op: '-', operand, line: t.line, col: t.col };
    }
    if (this.check('NOT') || (this.check('IDENT') && this.peek().value === 'not')) {
      const t = this.advance();
      const operand = this.unaryExpr();
      return { kind: 'unary', op: 'not', operand, line: t.line, col: t.col };
    }
    return this.postfixExpr();
  }

  private postfixExpr(): Expression {
    let expr = this.primaryExpr();

    while (true) {
      if (this.check('DOT')) {
        const t = this.advance();
        const prop = this.expect('IDENT');
        expr = { kind: 'member', object: expr, property: prop.value, line: t.line, col: t.col };
      } else if (this.check('LBRACKET')) {
        const t = this.advance();
        const index = this.expression();
        this.expect('RBRACKET');
        expr = { kind: 'index', object: expr, index, line: t.line, col: t.col };
      } else if (this.check('LPAREN')) {
        const t = this.advance();
        const args = this.args();
        this.expect('RPAREN');
        expr = { kind: 'call', callee: expr, args, line: t.line, col: t.col };
      } else {
        break;
      }
    }

    return expr;
  }

  private args(): Expression[] {
    const args: Expression[] = [];
    if (!this.check('RPAREN')) {
      while (true) {
        args.push(this.expression());
        if (this.check('COMMA')) {
          this.advance();
        } else {
          break;
        }
      }
    }
    return args;
  }

  private primaryExpr(): Expression {
    const t = this.peek();

    // number
    if (t.type === 'NUMBER') {
      this.advance();
      return this.makeNumber(t);
    }

    // string
    if (t.type === 'STRING') {
      this.advance();
      return this.makeString(t);
    }

    // bool
    if (t.type === 'BOOL') {
      this.advance();
      return this.makeBool(t);
    }

    // null
    if (t.type === 'NULL') {
      this.advance();
      return this.makeNull(t);
    }

    // identifier
    if (t.type === 'IDENT') {
      this.advance();
      const id = this.makeIdent(t);

      // handle assignment
      if (this.check('ASSIGN')) {
        const at = this.advance();
        const value = this.expression();
        return { kind: 'assign', target: id, value, line: at.line, col: at.col };
      }

      // handle compound assignment
      if (this.check('PLUS_ASSIGN') || this.check('MINUS_ASSIGN') || this.check('STAR_ASSIGN') || this.check('SLASH_ASSIGN')) {
        const at = this.advance();
        const op = COMPOUND_OPS[at.type] ?? at.value;
        const value = this.expression();
        return { kind: 'compound-assign', op, target: id, value, line: at.line, col: at.col };
      }

      return id;
    }

    // fn expression / lambda
    if (t.type === 'FN') {
      return this.lambdaExpr();
    }

    // grouped expression
    if (t.type === 'LPAREN') {
      this.advance();
      const inner = this.expression();
      this.expect('RPAREN');
      return inner;
    }

    // array literal
    if (t.type === 'LBRACKET') {
      return this.arrayExpr();
    }

    // object literal or block
    if (t.type === 'LBRACE') {
      // heuristic: object literal if followed by (IDENT or STRING) and COLON, else block
      const next = this.peek(1);
      const after = this.peek(2);
      if ((next.type === 'IDENT' || next.type === 'STRING') && after.type === 'COLON') {
        return this.objectExpr();
      }
      this.advance();
      const stmts: Statement[] = [];
      while (!this.check('RBRACE') && !this.atEnd()) {
        const s = this.statement();
        if (s) stmts.push(s);
      }
      this.expect('RBRACE');
      return { kind: 'block-expr', statements: stmts, line: t.line, col: t.col };
    }

    // fallback: error token
    this._errors.push({
      message: `Unexpected token '${t.value || t.type}' in expression`,
      line: t.line,
      col: t.col,
    });
    this.advance();
    return { kind: 'null', line: t.line, col: t.col };
  }

  private arrayExpr(): ArrayExpr {
    const t = this.advance(); // [
    const elements: Expression[] = [];
    if (!this.check('RBRACKET')) {
      while (true) {
        elements.push(this.expression());
        if (this.check('COMMA')) {
          this.advance();
          if (this.check('RBRACKET')) break; // trailing comma
        } else {
          break;
        }
      }
    }
    this.expect('RBRACKET');
    return { kind: 'array', elements, line: t.line, col: t.col };
  }

  private objectExpr(): ObjectExpr {
    const t = this.advance(); // {
    const properties: Array<{ key: string; value: Expression }> = [];
    if (!this.check('RBRACE')) {
      while (true) {
        const key = this.check('STRING') ? this.advance() : this.expect('IDENT');
        this.expect('COLON');
        const value = this.expression();
        properties.push({ key: key.value, value });
        if (this.check('COMMA')) {
          this.advance();
          if (this.check('RBRACE')) break;
        } else {
          break;
        }
      }
    }
    this.expect('RBRACE');
    return { kind: 'object', properties, line: t.line, col: t.col };
  }

  private lambdaExpr(): LambdaExpr | FnExpr {
    const t = this.advance(); // fn
    this.expect('LPAREN');
    const params = this.params();
    this.expect('RPAREN');
    this.skipNewlines();

    // arrow body
    if (this.check('ARROW')) {
      this.advance();
      const body = this.expression();
      return { kind: 'lambda', params, body, isBlock: false, line: t.line, col: t.col };
    }

    // block body
    const block = this.blockStatement();
    return { kind: 'fn-expr', params, body: block, name: null, line: t.line, col: t.col };
  }
}

export function parse(tokens: Token[], options?: ParserOptions): Program {
  return new Parser(tokens, options).parse();
}
