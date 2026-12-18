# ─────────────────────────────────────────────
# WayUI Example 02: Simple Particle System
# A small game demonstrating entities, update loop, and math.
#
# Run: node dist/examples/02_particle_system.js
# ─────────────────────────────────────────────

# ── Game configuration ──
let game_title = "Particle Demo"
set_window_title(game_title)

# ── Create player entity ──
let player = entity({
    "name": "player",
    "x": 400,
    "y": 300,
    "w": 32,
    "h": 32,
    "color": "#00ff88",
    "tags": ["player", "character"]
})

print("Player created at position: " + str(entity_pos(player)))

# ── Move the player ──
move(player, 10, 5)
print("After move: " + str(entity_pos(player)))

# ── Create some particles ──
let particles = []
for i in range(5)
{
    let p = spawn({
        "name": "particle_" + str(i),
        "x": 400,
        "y": 300,
        "w": 4,
        "h": 4,
        "color": "#ffff00",
        "tags": ["particle"]
    })
    particles.push(p)
    print("Particle " + str(i) + " spawned")
}

# ── Simulate a few frames ──
fn simulate_frame()
{
    for p in particles
    {
        move(p, 2.0, -1.5)
        print("Particle moved to (" + str(entity_pos(p)[0]) + ", " + str(entity_pos(p)[1]) + ")")
    }
}

print("Simulating 3 frames...")
simulate_frame()
simulate_frame()
simulate_frame()

# ── Remove particles ──
print("Cleaning up particles...")
for p in particles
{
    remove_entity(p)
}

# ── Switch scene ──
load_scene("game")
print("Now in scene: " + current_scene())
