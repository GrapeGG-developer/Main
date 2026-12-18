# ─────────────────────────────────────────────
# WayUI Example 01: Hello WayUI
# A minimal "hello world" program in WayScript.
#
# Run: node dist/examples/01_hello_wayui.js
# ─────────────────────────────────────────────

# Print the classic greeting
print("Hello, WayUI!")

# Variables and arithmetic
let x = 42
let y = x + 8
print("x + 8 = " + str(y))

# String interpolation
let name = "Grape"
print("Welcome, " + name + " to WayScript")

# Built-in functions
print("The answer is " + str(abs(-42)))
print("Length of 'WayScript' = " + str(len("WayScript")))

# Conditional
let score = 95
if score >= 90
    print("Great score!")
elif score >= 60
    print("Good score.")
else
    print("Keep trying.")

# Loops
for i in range(5)
    print("Iteration " + str(i))

# List
let fruits = ["apple", "banana", "cherry"]
for f in fruits
    print("Fruit: " + f.upper())
