# Lesson video dsa-10 · Monotonic stack. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson ten. / Monotonic stack.", "Lesson 10: Monotonic stack.")
l(0, "In this lesson: / days still waiting, / indices and direction, / the largest rectangle, / and circular arrays.", hold=0.5)

# beat 1: the film's scene 10, lines verbatim
l(1, "Monotonic stack. / The cue: the next greater, or next smaller, element.")
l(1, "Daily temperatures: / how many days until it gets warmer?")
l(1, "Keep a stack of days still waiting. / When a warmer day arrives, pop everything colder: / each popped day just found its answer.", hold=2.5)
l(1, "Every day is pushed once and popped once: / O of n.", "Every day is pushed once and popped once: O(n).")

l(2, "Store indices, not values. / The answer is a distance, / and the value is still in the array.")
l(2, "Day two, at seventy five, waits on the stack. / Seventy six arrives on day six: / six minus two, four days.", "Day 2 (75) waits on the stack. 76 arrives on day 6: 6 − 2 = 4 days.", hold=1)
l(2, "A decreasing stack finds the next greater. / An increasing stack finds the next smaller: / in five, seven, six, three, six pops seven, and three pops the rest.",
  "A decreasing stack finds the next greater; an increasing one, the next smaller. In [5, 7, 6, 3]: 6 pops 7, then 3 pops the rest.", hold=1.5)
l(2, "The pops sit in a while loop, / but each index is pushed once, and popped at most once: / O of n.", "The pops sit in a while loop, but each index is pushed once and popped at most once: O(n).")

l(3, "The largest rectangle in a histogram. / Keep an increasing stack of bars.", "The largest rectangle in a histogram: heights [3, 1, 4, 5, 2], with an increasing stack.")
l(3, "A bar pops when a shorter one arrives. / Its rectangle spans between the new stack top, s, / and the current index, i: / width i minus s minus one.",
  "A bar pops when a shorter one arrives. Its rectangle spans between the new top s and i: width = i − s − 1.", hold=0.5)
l(3, "At index four, height two pops five, then four. / Four's width: four minus one minus one, two. / Area eight, the largest.", "At i = 4, height 2 pops 5, then 4. Four's width: 4 − 1 − 1 = 2. Area 8, the largest.", hold=2)
l(3, "Add a zero height at the end, / and it pops everything left on the stack.", "Add a sentinel height 0 at the end, and it pops everything left on the stack.", hold=1)

l(4, "Circular arrays. / The next greater may wrap around to the front.")
l(4, "Three, one, two. / Walk two n steps, using i mod n, / and only push during the first pass.", "[3, 1, 2]. Walk 2n steps using i % n, and only push during the first pass.", hold=1)
l(4, "In the second pass, three comes round again, / and pops two: its next greater is three.", "In the second pass, 3 comes round again and pops 2: its next greater is 3.", hold=1.5)

l(5, "Recap. / The element that pops you / is your answer.")
l(5, "Store indices. / Decreasing for greater, / increasing for smaller.")
l(5, "Width i minus s minus one. / Two n steps for circles. O of n. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Width i − s − 1. 2n steps for circles. O(n). Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
