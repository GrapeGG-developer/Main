# ─────────────────────────────────────────────
# WayUI Example 03: Tiny Game — "Snake"
# A minimal snake game demonstrating game loops, input,
# entity management, and timers in WayScript.
#
# Run: node dist/examples/03_tiny_game.js
# ─────────────────────────────────────────────

# ── Game state ──
let snake = [
    {"x": 100, "y": 100, "w": 20, "h": 20, "color": "#00ff00"},
    {"x": 80,  "y": 100, "w": 20, "h": 20, "color": "#00ff00"},
    {"x": 60,  "y": 100, "w": 20, "h": 20, "color": "#00ff00"}
]
let food = {"x": 300, "y": 100, "w": 16, "h": 16, "color": "#ff0000"}
let score = 0
let game_over = false

# ── Utility functions ──
fn is_collision(a, b)
{
    let ax = a["x"]
    let ay = a["y"]
    let bx = b["x"]
    let by = b["y"]
    return ax == bx and ay == by
}

fn move_snake(direction)
{
    if game_over
        return
    let head = snake[0]
    let nx = head["x"]
    let ny = head["y"]
    if direction == "up"
        ny = ny - 20
    elif direction == "down"
        ny = ny + 20
    elif direction == "left"
        nx = nx - 20
    elif direction == "right"
        nx = nx + 20
    let new_head = {"x": nx, "y": ny, "w": 20, "h": 20, "color": "#00ff00"}
    snake.unshift(new_head)
    if is_collision(new_head, food)
        score = score + 1
        print("Score: " + str(score))
        food = {"x": rint(random() * 500), "y": rint(random() * 400), "w": 16, "h": 16, "color": "#ff0000"}
    else
        snake.pop()
    for i in range(len(snake))
    {
        if i > 0 and is_collision(snake[0], snake[i])
            game_over = true
            print("Game over! Final score: " + str(score))
            return
    }
}

# ── Simulate a few moves ──
print("=== Tiny Snake Game ===")
print("Initial snake length: " + str(len(snake)))

move_snake("right")
print("After right: head at (" + str(snake[0]["x"]) + ", " + str(snake[0]["y"]) + ")")

move_snake("down")
print("After down:  head at (" + str(snake[0]["x"]) + ", " + str(snake[0]["y"]) + ")")

move_snake("left")
print("After left:  head at (" + str(snake[0]["x"]) + ", " + str(snake[0]["y"]) + ")")

# ── Timers (would fire in real game loop) ──
fn tick()
{
    move_snake("right")
}

let timer_id = set_interval(tick, 0.1)
print("Game timer registered: " + timer_id)

# ── Pause / resume ──
pause()
resume()

# ── Scene transition ──
if game_over
{
    load_scene("game_over")
    print("Loading game over scene...")
}
else
{
    print("Game still running, score = " + str(score))
}
