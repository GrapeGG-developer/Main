// ─────────────────────────────────────────────
// WayScript Lexer
// Converts source text into a flat token stream.
// ─────────────────────────────────────────────

export type TokenType =
  | 'IDENT'
  | 'NUMBER'
  | 'STRING'
  | 'BOOL'
  | 'NULL'
  | 'NEWLINE'
  | 'EOF'
  // keyword token types (one per keyword)
  | 'LET'
  | 'VARTYPE'
  | 'CONST'
  | 'FN'
  | 'RETURN'
  | 'BREAK'
  | 'CONTINUE'
  | 'IF'
  | 'ELSE'
  | 'ELIF'
  | 'FOR'
  | 'WHILE'
  | 'DO'
  | 'IN'
  | 'NOT'
  | 'AND'
  | 'OR'
  // operators
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'PERCENT'
  | 'EQ'
  | 'ASSIGN'
  | 'LT'
  | 'GT'
  | 'LE'
  | 'GE'
  | 'NEQ'
  | 'DOT'
  | 'LBRACE'
  | 'RBRACE'
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'COMMA'
  | 'COLON'
  | 'SEMICOLON'
  | 'ARROW'
  | 'INC'
  | 'DEC'
  | 'PLUS_ASSIGN'
  | 'MINUS_ASSIGN'
  | 'STAR_ASSIGN'
  | 'SLASH_ASSIGN'
  | 'TILDE';

const KEYWORD_TYPES: Record<string, TokenType> = {
  let: 'LET',
  var: 'VARTYPE',
  const: 'CONST',
  fn: 'FN',
  return: 'RETURN',
  break: 'BREAK',
  continue: 'CONTINUE',
  if: 'IF',
  else: 'ELSE',
  elif: 'ELIF',
  for: 'FOR',
  while: 'WHILE',
  do: 'DO',
  in: 'IN',
  not: 'NOT',
  and: 'AND',
  or: 'OR',
  true: 'BOOL',
  false: 'BOOL',
  null: 'NULL',
};

export interface Token {
  type: TokenType;
  value: string;
  numValue?: number;
  line: number;
  col: number;
}

export interface LexerError {
  message: string;
  line: number;
  col: number;
}

export interface LexerOptions {
  strict?: boolean;
}

const TWO_CHAR_OPS: Record<string, TokenType> = {
  '==': 'EQ',
  '!=': 'NEQ',
  '<=': 'LE',
  '>=': 'GE',
  '->': 'ARROW',
  '++': 'INC',
  '--': 'DEC',
  '+=': 'PLUS_ASSIGN',
  '-=': 'MINUS_ASSIGN',
  '*=': 'STAR_ASSIGN',
  '/=': 'SLASH_ASSIGN',
};

const SINGLE_CHAR_OPS: Record<string, TokenType> = {
  '+': 'PLUS',
  '-': 'MINUS',
  '*': 'STAR',
  '/': 'SLASH',
  '%': 'PERCENT',
  '=': 'ASSIGN',
  '<': 'LT',
  '>': 'GT',
  '.': 'DOT',
  '{': 'LBRACE',
  '}': 'RBRACE',
  '(': 'LPAREN',
  ')': 'RPAREN',
  '[': 'LBRACKET',
  ']': 'RBRACKET',
  ',': 'COMMA',
  ':': 'COLON',
  ';': 'SEMICOLON',
  '~': 'TILDE',
};


export class Lexer {
  readonly source: string;
  private pos = 0;
  private line = 1;
  private col = 1;
  private tokens: Token[] = [];
  private _errors: LexerError[] = [];

  constructor(source: string, private options: LexerOptions = {}) {
    this.source = source;
  }

  lex(): Token[] {
    this.tokens = [];
    this.pos = 0;
    this.line = 1;
    this.col = 1;
    this._errors = [];

    while (this.pos < this.source.length) {
      const ch = this.source[this.pos];

      // skip whitespace (space, tab)
      if (ch === ' ' || ch === '\t') {
        this.advance();
        continue;
      }

      // skip comments
      if (ch === '#' && this.source[this.pos + 1] === '#') {
        // multi-line block comment
        const end = this.source.indexOf('##', this.pos + 2);
        if (end === -1) {
          this._errors.push({ message: 'Unterminated block comment', line: this.line, col: this.col });
          break;
        }
        while (this.pos < end + 2) {
          const c = this.source[this.pos];
          if (c === '\n') { this.line++; this.col = 1; }
          this.advance();
        }
        continue;
      }
      if (ch === '#') {
        // single-line comment
        while (this.pos < this.source.length && this.source[this.pos] !== '\n') {
          this.advance();
        }
        continue;
      }

      // newline
      if (ch === '\n') {
        this.advance();
        this.tokens.push({ type: 'NEWLINE', value: '\\n', line: this.line, col: this.col });
        continue;
      }
      if (ch === '\r') {
        this.advance();
        continue;
      }

      // number
      if (this.isDigit(ch)) {
        this.lexNumber();
        continue;
      }

      // identifier / keyword
      if (this.isAlpha(ch) || ch === '_') {
        this.lexIdentifier();
        continue;
      }

      // string
      if (ch === '"' || ch === "'") {
        this.lexString();
        continue;
      }

      // two-char operators
      const two = this.source.slice(this.pos, this.pos + 2);
      if (TWO_CHAR_OPS[two]) {
        this.tokens.push({ type: TWO_CHAR_OPS[two], value: two, line: this.line, col: this.col });
        this.advance();
        this.advance();
        continue;
      }

      // single-char operators
      if (SINGLE_CHAR_OPS[ch]) {
        this.tokens.push({ type: SINGLE_CHAR_OPS[ch], value: ch, line: this.line, col: this.col });
        this.advance();
        continue;
      }

      // unexpected character
      this._errors.push({ message: `Unexpected character '${ch}'`, line: this.line, col: this.col });
      this.advance();
    }

    this.tokens.push({ type: 'EOF', value: '', line: this.line, col: this.col });
    return this.tokens;
  }

  get errors(): LexerError[] {
    return this._errors;
  }

  private advance(): void {
    this.pos++;
    this.col++;
  }

  private isDigit(ch: string): boolean {
    return ch >= '0' && ch <= '9';
  }

  private isAlpha(ch: string): boolean {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
  }

  private isAlnum(ch: string): boolean {
    return this.isAlpha(ch) || this.isDigit(ch);
  }

  private lexNumber(): void {
    const start = this.pos;
    let isFloat = false;

    while (this.pos < this.source.length && this.isDigit(this.source[this.pos])) {
      this.advance();
    }

    if (this.pos < this.source.length && this.source[this.pos] === '.' && this.isDigit(this.source[this.pos + 1] ?? '')) {
      isFloat = true;
      this.advance();
      while (this.pos < this.source.length && this.isDigit(this.source[this.pos])) {
        this.advance();
      }
    }

    // scientific notation
    if (this.pos < this.source.length && (this.source[this.pos] === 'e' || this.source[this.pos] === 'E')) {
      const next = this.source[this.pos + 1];
      if (next === '+' || next === '-' || this.isDigit(next)) {
        isFloat = true;
        this.advance();
        if (this.source[this.pos] === '+' || this.source[this.pos] === '-') this.advance();
        while (this.pos < this.source.length && this.isDigit(this.source[this.pos])) {
          this.advance();
        }
      }
    }

    const raw = this.source.slice(start, this.pos);
    const numValue = isFloat ? parseFloat(raw) : parseInt(raw, 10);
    this.tokens.push({ type: 'NUMBER', value: raw, numValue, line: this.line, col: this.col });
  }

  private lexIdentifier(): void {
    const start = this.pos;
    while (this.pos < this.source.length && this.isAlnum(this.source[this.pos])) {
      this.advance();
    }

    const word = this.source.slice(start, this.pos);
    const tokenType: TokenType =
      KEYWORD_TYPES[word] ??
      (this.isAlpha(word[0]) ? 'IDENT' : 'IDENT');
    this.tokens.push({ type: tokenType, value: word, line: this.line, col: this.col });
  }

  private lexString(): void {
    const quote = this.source[this.pos];
    this.advance(); // consume opening quote
    let value = '';
    const startLine = this.line;
    const startCol = this.col;

    while (this.pos < this.source.length) {
      const ch = this.source[this.pos];
      if (ch === '\\') {
        this.advance();
        const esc = this.source[this.pos];
        if (esc === undefined) break;
        this.advance();
        switch (esc) {
          case 'n': value += '\n'; break;
          case 't': value += '\t'; break;
          case 'r': value += '\r'; break;
          case '0': value += '\0'; break;
          case '"': value += '"'; break;
          case "'": value += "'"; break;
          case '\\': value += '\\'; break;
          case '`': value += '`'; break;
          case '\n': break; // line continuation
          default:
            value += '\\' + esc;
        }
        continue;
      }
      if (ch === quote) {
        this.advance(); // consume closing quote
        this.tokens.push({ type: 'STRING', value, line: startLine, col: startCol });
        return;
      }
      if (ch === '\n') {
        this._errors.push({ message: 'Unterminated string literal', line: startLine, col: startCol });
        // consume to end of line
        while (this.pos < this.source.length && this.source[this.pos] !== '\n') this.advance();
        return;
      }
      value += ch;
      this.advance();
    }

    this._errors.push({ message: 'Unterminated string literal', line: startLine, col: startCol });
  }
}

export function lex(source: string, options?: LexerOptions): Token[] {
  return new Lexer(source, options).lex();
}
