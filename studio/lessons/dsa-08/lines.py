# Lesson video dsa-08 · Cyclic sort. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eight. / Cyclic sort.", "Lesson 8: Cyclic sort.")
l(0, "In this lesson: / every number's home, / swap, then advance, / the duplicate guard, / and the first missing positive.", hold=0.5)

# beat 1: the film's scene 8, lines verbatim
l(1, "Cyclic sort. / The cue: an array holding the numbers one to n.", "Cyclic sort. The cue: an array holding the numbers 1 to n.")
l(1, "Every number has a home: / the index equal to its value, minus one.")
l(1, "Swap each number into its home / until everything is in place.", hold=2)
l(1, "Any seat without its own number / reveals what's missing or duplicated. / O of n.", "Any seat without its own number reveals what's missing or duplicated. O(n).")

l(2, "Swap, then advance. / Stay at index i, swapping its value home, / until i holds its own value.")
l(2, "Three, one, two. / Three goes home to index two, and two comes back. / Two goes home to index one, and one comes back.",
  "[3, 1, 2]. 3 goes home to index 2, and 2 comes back. 2 goes home to index 1, and 1 comes back.", hold=1.5)
l(2, "Now index zero holds one. Advance. / The rest are already home.", "Index 0 now holds 1: advance. The rest are already home.", hold=0.5)
l(2, "A while loop inside a for loop, / but each swap fixes one value for good: / at most n swaps. O of n.", "A while inside a for, but each swap fixes one value for good: at most n swaps. O(n).")

l(3, "The duplicate guard. / One, three, three.", "The duplicate guard. [1, 3, 3].")
l(3, "At index one, three wants index two, / but index two already holds a three. / Swapping changes nothing, forever.",
  "At index 1, 3 wants index 2, but index 2 already holds a 3. The swap changes nothing, forever.", hold=1.5)
l(3, "So only swap when the home holds a different value. / Otherwise, advance.", "Only swap when nums[i] != nums[home]. Otherwise, advance.", hold=0.5)
l(3, "Then scan. Index one should hold two. / So two is missing, and three is the duplicate.", "Then scan: index 1 should hold 2. So 2 is missing, and 3 is the duplicate.", hold=1)

l(4, "First missing positive. / Two, minus five, seven, one.", "First missing positive in [2, −5, 7, 1].")
l(4, "Place the values from one to n. / Ignore anything outside, like minus five, and seven.", "Place values in 1..n. Ignore anything outside, like −5 and 7.", hold=3)
l(4, "Scan for the first index i not holding i plus one. / Index two holds seven, so the answer is three.", "Scan for the first index i not holding i + 1. Index 2 holds 7, so the answer is 3.", hold=1)
l(4, "O of n time, O of one space, / but it rewrites the input. / A seen array leaves it alone, at O of n space. / Sorting costs n log n.",
  "O(n) time, O(1) space, but it rewrites the input. A seen array costs O(n) space; sorting, O(n log n).")

l(5, "Recap. / Values one to n: / each has a home, at v minus one.", "Recap. Values 1 to n: each has a home at v − 1.")
l(5, "Swap home until index i is right, / skipping duplicates and out of range values.")
l(5, "Then scan for seats without their own number. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Then scan for seats without their own number. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
