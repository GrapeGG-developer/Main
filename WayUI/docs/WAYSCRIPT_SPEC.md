# WayScript Language Specification

**Version:** 0.1.0  
**Status:** Draft  
**Target:** WayUI game engine

---

## 1. Overview

WayScript is a lightweight, dynamic, garbage-collected scripting language designed for
writing games and applications on the WayUI engine. It is:

- **Simple** — a small core, no classes or modules needed for most games
- **Readable** — Python-like indentation, clean syntax close to JS/Python hybrid
- **Smart** — closures, first-class functions, expressive built-ins
- **Powerful** — full control over entities, input, timers, and scene management

### Design goals

| Goal              | How it's achieved                                        |
|-------------------|----------------------------------------------------------|
| Readability       | Indentation-based blocks; no `;` required for newlines   |
| Approachability   | Python-like syntax; JS-like optional features            |
| Game focus        | Built-in `entity`, `move`, `load_scene`, `set_interval`  |
| Minimalism        | ~15 keywords; no class/inheritance in core               |
| Composability     | First-class functions; closures; higher-order built-ins   |

---

## 2. Lexical Structure

### 2.1 Characters

WayScript uses UTF-8 source. Identifiers start with `[a-zA-Z_]` and continue with `[a-zA-Z0-9_]`.

### 2.2 Whitespace

Spaces and tabs are insignificant. Newlines delimit statements.

### 2.3 Line Continuation

A trailing `\` at the end of a physical line joins it with the next line.

### 2.4 Comments

```
# Single-line comment (from # to end of line)
##
   Multi-line block comment
   (from ## to ##)
##
```

### 2.5 Strings

Single-quoted `'text'` or double-quoted `"text"`. Support escape sequences:

| Escape  | Meaning           |
|---------|-------------------|
| `\n`    | Newline           |
| `\t`    | Tab               |
| `\r`    | Carriage return   |
| `\\`    | Backslash         |
| `\'`    | Single quote      |
| `\"`    | Double quote      |
| `\0`    | Null character    |

### 2.6 Numbers

Integers: `42`, `-7`
Floats:   `3.14`, `2.5e3`

No octal, hex, or binary literals in v0.1.

---

## 3. Tokens

### 3.1 Keywords

| Keyword | Description                          |
|---------|--------------------------------------|
| `let`   | Variable declaration (reassignable)  |
| `const` | Constant declaration (immutable)     |
| `var`   | Alias for `let` (legacy)            |
| `fn`    | Function declaration / expression   |
| `return`| Return from a function               |
| `break` | Exit the innermost loop             |
| `continue` | Skip to the next loop iteration |
| `if`    | Conditional statement               |
| `elif`  | Else-if                             |
| `else`  | Otherwise                           |
| `while` | While loop                          |
| `do`    | Do-while loop                       |
| `for`   | For loop                            |
| `in`    | For-in iteration                    |
| `and`   | Logical AND                         |
| `or`    | Logical OR                          |
| `not`   | Logical NOT (prefix)                |
| `true`  | Boolean literal                     |
| `false` | Boolean literal                     |
| `null`  | Null value                          |

### 3.2 Operators

| Token | Meaning                  |
|-------|--------------------------|
| `+`   | Addition / string concat |
| `-`   | Subtraction / unary neg  |
| `*`   | Multiplication           |
| `/`   | Division                 |
| `%`   | Modulo                   |
| `==`  | Equality                 |
| `!=`  | Inequality               |
| `<` `>` `<=` `>=` | Comparison    |
| `=`   | Assignment               |
| `+=` `-=` `*=` `/=` | Compound assignment |
| `and` | Logical AND              |
| `or`  | Logical OR               |
| `not` | Logical NOT (prefix)     |
| `.`   | Member access            |
| `[]`  | Index access / literal   |
| `()`  | Call / group             |
| `{}`  | Object literal / block   |
| `,`   | Separator                |
| `:`   | Object property / ternary |
| `~ :` | Ternary: `cond ~ a : b` |
| `->`  | Lambda arrow             |

### 3.3 Operator Precedence (highest to lowest)

1. Member/index: `a.b`, `a[i]`, `f()`
2. Unary: `-x`, `not x`
3. `*`, `/`, `%`
4. `+`, `-`
5. `<`, `>`, `<=`, `>=`, `==`, `!=`
6. `and`
7. `or`
8. `~ :` (ternary, right-associative)
9. `=` (assignment, right-associative)

---

## 4. Types

WayScript is dynamically typed. Runtime values:

| Type   | Examples                        | Notes                          |
|--------|---------------------------------|-------------------------------|
| number | `42`, `3.14`                   | IEEE 754 double               |
| string | `"hello"`, `'world'`           | Immutable, UTF-8             |
| bool   | `true`, `false`                | —                            |
| null   | `null`                         | —                            |
| list   | `[1, 2, 3]`                   | Ordered, mutable             |
| dict   | `{"key": "val"}`              | String-keyed, mutable        |
| fn     | `fn(x) -> x * 2`             | First-class, closures        |

### Truthiness

| Value        | Truthy? |
|--------------|---------|
| `0`          | false   |
| `""`         | false   |
| `null`      | false   |
| `false`     | false   |
| `[]`         | false   |
| `{}`        | false   |
| `non-zero`  | true    |
| `non-empty` | true    |

---

## 5. Variables

```
let x = 42        # reassignable
const PI = 3.14   # read-only
let y             # null by default
```

- `let` creates a reassignable binding in the current scope.
- `const` creates an immutable binding.
- Assignment to `const` raises a runtime error.
- Variable names must be identifiers; keywords are reserved.

Scopes: global, function, block (`{}`), and loop scopes.

---

## 6. Functions

### 6.1 Declaration

```
fn add(a, b)
    return a + b
```

### 6.2 Expression (lambda)

```
let square = fn(x) -> x * x
let greet  = fn(name) -> "hello " + name
```

### 6.3 Multi-line lambda (block body)

```
let process = fn(items)
    let result = []
    for item in items
        result.push(item * 2)
    return result
```

### 6.4 Closures

Inner functions capture variables from their defining scope:

```
let count = 0
fn increment()
    count += 1
    return count
# count persists across calls
```

### 6.5 Default Parameters

(v0.1 not included; use `null` check instead.)

```
fn greet(name)
    if is_null(name)
        name = "stranger"
    return "hello " + name
```

### 6.6 Return

```
fn f(x)
    return x
# falls off end → returns null
```

---

## 7. Control Flow

### 7.1 If / elif / else

```
if x > 10
    print("big")
elif x > 5
    print("medium")
else
    print("small")
```

Braces are optional for single-statement bodies:

```
if x > 10
    print("big")
```

Or with braces for clarity:

```
if x > 10
{
    print("big")
}
```

### 7.2 While

```
while i < 10
    i += 1
```

### 7.3 Do-While

```
do
    x = input()
while x != "quit"
```

Runs the body at least once.

### 7.4 For-in

```
for item in [1, 2, 3]
    print(item)

for i in range(5)
    print(i)
```

### 7.5 C-style For (available but discouraged)

```
for (let i = 0; i < 10; i = i + 1)
    print(i)
```

---

## 8. Collections

### 8.1 Lists

```
let fruits = ["apple", "banana", "cherry"]
fruits.push("date")
let first = fruits[0]
let last  = fruits[-1]
let sub   = fruits.slice(1, 3)
let joined = fruits.join("-")
```

Methods on lists: `push`, `pop`, `slice`, `concat`, `join`, `reverse`, `sort`, `indexOf`, `length`

### 8.2 Dicts

```
let user = {"name": "Grape", "level": 5}
let name = user["name"]
user["level"] = 6
```

Methods: `keys`, `values`

### 8.3 Nested access

```
let config = {"player": {"speed": 5, "hp": 100}}
print(config["player"]["speed"])
```

---

## 9. Standard Library (Core)

| Function | Description |
|----------|-------------|
| `abs(x)` | Absolute value |
| `min(arr)` / `max(arr)` | Min/max of a list |
| `floor(x)` / `ceil(x)` / `round(x)` | Rounding |
| `sqrt(x)` | Square root |
| `pow(base, exp)` | Exponentiation |
| `sin/cos/tan(x)` | Trigonometry |
| `random()` | Random float [0, 1) |
| `len(v)` | Length of string/list/dict |
| `str(v)` / `num(s)` | Type conversion |
| `print(v)` | Print to output |
| `type(v)` | Returns type name |
| `range(n)` / `range(start, end)` / `range(start, end, step)` | Integer range list |
| `list(v)` | Wrap in list |
| `sum(arr)` | Sum of numbers |
| `sorted(arr)` | Sorted copy |
| `reversed(arr)` | Reversed copy |
| `concat(a, b)` | Concatenate strings or lists |
| `join(arr, sep)` | Join list of strings |
| `split(s, sep)` | Split string into list |
| `upper(s)` / `lower(s)` / `trim(s)` | String case/whitespace |
| `substring(s, start, end)` | Substring |
| `replace(s, old, new)` | String replacement |
| `is_number(v)` / `is_string(v)` / `is_bool(v)` / `is_null(v)` | Type checks |
| `is_array(v)` / `is_dict(v)` | Collection checks |
| `is_defined(name)` | Check if variable exists |

---

## 10. Game Standard Library

Bound to the WayUI engine at runtime via `registerGameStdlib`.

| Function | Description |
|----------|-------------|
| `entity(config)` | Create an entity from a dict config |
| `spawn(config)` | Create and register an entity |
| `move(target, dx, dy)` | Move an entity by (dx, dy) |
| `entity_pos(target)` | Returns [x, y] position |
| `remove_entity(target)` | Remove an entity |
| `load_scene(name)` | Switch to a named scene |
| `current_scene()` | Returns current scene name |
| `key_down(key)` | Simulate key press |
| `key_up(key)` | Simulate key release |
| `key_is_down(key)` | Query key state |
| `set_timeout(fn, delay)` | Run fn after delay seconds |
| `set_interval(fn, interval)` | Run fn every interval seconds |
| `clear_timeout(id)` / `clear_interval(id)` | Cancel a timer |
| `pause()` / `resume()` / `quit()` | Game state control |
| `set_window_title(title)` | Set the window title |

---

## 11. String Interpolation

Use string concatenation for simple interpolation:

```
let name = "Grape"
let score = 100
print("Hello, " + name + "! Score: " + str(score))
```

(v0.2 will add f-string style interpolation.)

---

## 12. Error Handling

(v0.1 has no try/catch; errors are thrown and abort execution.)

| Error type | When raised |
|------------|-------------|
| `NameError` | Undefined variable |
| `TypeError` | Wrong operand type |
| `ArithmeticError` | Division/modulo by zero |
| `AttributeError` | Nonexistent method/property |
| `IndexError` | Out-of-range list index |

---

## 13. Reserved Words

```
let  const  var  fn  return  break  continue
if  elif  else  while  do  for  in
and  or  not  true  false  null
```

---

## 14. Examples

### Full example

```
# Snake-style game skeleton
let snake = [{"x": 100, "y": 100}]
let food  = {"x": 300, "y": 100}
let score = 0

fn tick()
    let head = snake[0]
    # move head
    snake.unshift({"x": head["x"] + 10, "y": head["y"]})
    if head["x"] == food["x"] and head["y"] == food["y"]
        score += 1
        food = {"x": random(500), "y": random(400)}
    else
        snake.pop()

let timer = set_interval(tick, 0.15)
print("Game started, timer: " + timer)
```

---

## Appendix A: Roadmap

| Version | Feature |
|---------|---------|
| 0.2   | f-string interpolation, `try/catch`, default parameters |
| 0.3   | Named tuples, pattern matching in `for` |
| 1.0   | Modules, classes, type annotations (optional) |
| 2.0   | Native compilation target (WASM or bytecode) |
