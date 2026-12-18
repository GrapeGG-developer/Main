// ─────────────────────────────────────────────
// WayScript AST — Abstract Syntax Tree node definitions
// ─────────────────────────────────────────────

export interface NodeBase {
  line: number;
  col: number;
}

// ── Program ──────────────────────────────────
export interface Program extends NodeBase {
  kind: 'program';
  statements: Statement[];
}

// ── Statements ───────────────────────────────
export type Statement =
  | ExpressionStatement
  | VarDecl
  | FnDecl
  | IfStatement
  | WhileStatement
  | DoWhileStatement
  | ForStatement
  | BreakStatement
  | ContinueStatement
  | ReturnStatement
  | BlockStatement
  | ExprBlock;

export interface ExpressionStatement extends NodeBase {
  kind: 'expression';
  expression: Expression;
}

export interface VarDecl extends NodeBase {
  kind: 'var-decl';
  name: string;
  value: Expression | null;
  isLet: boolean; // let = reassignable, const = not
}

export interface FnDecl extends NodeBase {
  kind: 'fn-decl';
  name: string | null; // null for anonymous
  params: string[];
  body: BlockStatement;
}

export interface IfStatement extends NodeBase {
  kind: 'if';
  condition: Expression;
  consequence: Statement;
  alternative: IfStatement | ExpressionStatement | BlockStatement | null;
}

export interface WhileStatement extends NodeBase {
  kind: 'while';
  condition: Expression;
  body: Statement;
}

export interface DoWhileStatement extends NodeBase {
  kind: 'do-while';
  condition: Expression;
  body: Statement;
}

export interface ForStatement extends NodeBase {
  kind: 'for';
  init: VarDecl | ExpressionStatement | null;
  condition: Expression | null;
  update: Expression | null;
  body: Statement;
  iterable?: Expression; // for-in: the expression to iterate over
  isForIn?: boolean;
}

export interface BreakStatement extends NodeBase {
  kind: 'break';
}

export interface ContinueStatement extends NodeBase {
  kind: 'continue';
}

export interface ReturnStatement extends NodeBase {
  kind: 'return';
  value: Expression | null;
}

export interface BlockStatement extends NodeBase {
  kind: 'block';
  statements: Statement[];
}

export interface ExprBlock extends NodeBase {
  kind: 'expr-block';
  expression: Expression;
}

// ── Expressions ──────────────────────────────
export type Expression =
  | NumberLiteral
  | StringLiteral
  | BoolLiteral
  | NullLiteral
  | Identifier
  | BinaryExpr
  | UnaryExpr
  | LogicalExpr
  | AssignExpr
  | CompoundAssignExpr
  | CallExpr
  | MemberExpr
  | IndexExpr
  | ArrayExpr
  | ObjectExpr
  | FnExpr
  | BlockExpr
  | TernaryExpr
  | LetExpr
  | LambdaExpr;

export interface NumberLiteral extends NodeBase {
  kind: 'number';
  value: number;
}

export interface StringLiteral extends NodeBase {
  kind: 'string';
  value: string;
}

export interface BoolLiteral extends NodeBase {
  kind: 'bool';
  value: boolean;
}

export interface NullLiteral extends NodeBase {
  kind: 'null';
}

export interface Identifier extends NodeBase {
  kind: 'ident';
  name: string;
}

export interface BinaryExpr extends NodeBase {
  kind: 'binary';
  op: string;
  left: Expression;
  right: Expression;
}

export interface UnaryExpr extends NodeBase {
  kind: 'unary';
  op: string;
  operand: Expression;
}

export interface LogicalExpr extends NodeBase {
  kind: 'logical';
  op: string; // 'and' | 'or'
  left: Expression;
  right: Expression;
}

export interface AssignExpr extends NodeBase {
  kind: 'assign';
  target: Expression;
  value: Expression;
}

export interface CompoundAssignExpr extends NodeBase {
  kind: 'compound-assign';
  op: string;
  target: Expression;
  value: Expression;
}

export interface CallExpr extends NodeBase {
  kind: 'call';
  callee: Expression;
  args: Expression[];
}

export interface MemberExpr extends NodeBase {
  kind: 'member';
  object: Expression;
  property: string;
}

export interface IndexExpr extends NodeBase {
  kind: 'index';
  object: Expression;
  index: Expression;
}

export interface ArrayExpr extends NodeBase {
  kind: 'array';
  elements: Expression[];
}

export interface ObjectExpr extends NodeBase {
  kind: 'object';
  properties: Array<{ key: string; value: Expression }>;
}

export interface FnExpr extends NodeBase {
  kind: 'fn-expr';
  params: string[];
  body: BlockStatement;
  name: string | null;
}

export interface BlockExpr extends NodeBase {
  kind: 'block-expr';
  statements: Statement[];
}

export interface TernaryExpr extends NodeBase {
  kind: 'ternary';
  condition: Expression;
  consequence: Expression;
  alternative: Expression;
}

export interface LetExpr extends NodeBase {
  kind: 'let';
  target: Expression;
  value: Expression;
}

export interface LambdaExpr extends NodeBase {
  kind: 'lambda';
  params: string[];
  body: Expression | BlockStatement;
  isBlock: boolean;
}

// ── Utility ──────────────────────────────────
export function isStatement(node: NodeBase): node is Statement {
  return ['expression', 'var-decl', 'fn-decl', 'if', 'while', 'do-while', 'for', 'break', 'continue', 'return', 'block', 'expr-block'].includes((node as Statement).kind);
}

export function isExpression(node: NodeBase): node is Expression {
  return ['number', 'string', 'bool', 'null', 'ident', 'binary', 'unary', 'logical', 'assign', 'compound-assign', 'call', 'member', 'index', 'array', 'object', 'fn-expr', 'block-expr', 'ternary', 'let', 'lambda'].includes((node as Expression).kind);
}
