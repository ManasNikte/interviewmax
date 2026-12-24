# Lesson video dsa-04 · Prefix sums. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson four. / Prefix sums.", "Lesson 4: Prefix sums.")
l(0, "In this lesson: / running totals, / the leading zero, / sums equal to k, / difference arrays, / and two D tables, and updates.",
  "In this lesson: running totals, the leading zero, sums equal to k, difference arrays, and 2D tables and updates.", hold=0.5)

# beat 1: the film's scene 4, lines verbatim
l(1, "Prefix sums. / The cue: many questions about the sum of a range.")
l(1, "Build a running total once. / Each tower holds the sum of everything before it.")
l(1, "Now any range is one subtraction. / Index two to five: twenty three minus four, nineteen.", "Now any range is one subtraction. Index 2 to 5: 23 − 4 = 19.")
l(1, "O of n to build, / then constant time per question.", "O(n) to build, then O(1) per question.")

l(2, "The leading zero. / Prefix of i sums the first i numbers, / so prefix of zero is zero.", "The leading zero. prefix[i] = the sum of the first i numbers, so prefix[0] = 0.")
l(2, "Four, minus one, two, six, three / gives zero, four, three, five, eleven, fourteen: / n plus one entries.", "[4, −1, 2, 6, 3] gives prefix = [0, 4, 3, 5, 11, 14]: n + 1 entries.", hold=0.5)
l(2, "The sum from l to r is prefix of r plus one, minus prefix of l. / One to three: eleven minus four, seven.", "sum(l, r) = prefix[r + 1] − prefix[l]. sum(1, 3) = 11 − 4 = 7.", hold=0.5)
l(2, "Zero to two: five minus zero. / No special case for l equals zero.", "sum(0, 2) = 5 − 0 = 5. No special case for l = 0.", hold=1.5)

l(3, "Sums equal to k. / A subarray ending here sums to k / when an earlier prefix equals this prefix, minus k.", "Sums equal to k. A subarray ending here sums to k when an earlier prefix = this prefix − k.")
l(3, "Two, minus one, one, two, and k is two. / A hash map counts each prefix seen, / starting with zero, once.", "[2, −1, 1, 2], k = 2. A hash map counts each prefix seen, starting with {0: 1}.")
l(3, "Prefix two: zero seen once, count one. / Prefix one: nothing. / Prefix two: count two. / Prefix four: two seen twice, count four.",
  "p = 2: 0 seen once → 1. p = 1: none. p = 2: → 2. p = 4: 2 seen twice → 4.", hold=1.5)
l(3, "One pass, O of n, / even with negatives, where windows fail.", "One pass, O(n), even with negatives, where sliding windows fail.")

l(4, "Difference arrays: / add to a whole range in constant time.")
l(4, "Add five to indices one to three: / plus five at one, / minus five at four.", "Add 5 to indices 1..3: d[1] += 5, d[4] −= 5.", hold=0.5)
l(4, "One prefix sum pass spreads it: / zero, five, five, five, zero, zero.", "One prefix-sum pass spreads it: [0, 5, 5, 5, 0, 0].", hold=1)
l(4, "O of one per range, / then one O of n pass.", "O(1) per range, then one O(n) pass.")

l(5, "Two D: / each cell holds the sum above it, and to its left.", "2D: each cell holds the sum of the rectangle above it and to its left.")
l(5, "A rectangle is four lookups: / the big corner, minus the strip above, / minus the strip on the left, / plus the overlap, taken twice.", hold=1)
l(5, "Prefix sums suit static data. / One change rewrites every later prefix: O of n.", "Prefix sums suit static data. One change rewrites every later prefix: O(n).", hold=0.5)
l(5, "With updates, use a Fenwick tree, or a segment tree: / O of log n for both.", "With updates, use a Fenwick tree or a segment tree: O(log n) for both.")

l(6, "Recap. / Pad with a zero, / and subtract two prefixes.", "Recap. Pad with a 0: sum(l, r) = prefix[r + 1] − prefix[l].")
l(6, "Sums equal to k: / a hash map of prefix counts.")
l(6, "Difference arrays for range updates. / Values changing? A Fenwick tree. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Difference arrays for range updates; a Fenwick tree if values change. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
