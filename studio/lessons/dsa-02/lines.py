# Lesson video dsa-02 · Sliding window. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson two. / Sliding window.", "Lesson 2: Sliding window.")
l(0, "In this lesson: / grow and shrink, / fixed windows, / last seen, / the shortest window, / and when windows break.",
  "In this lesson: grow and shrink, fixed windows, last seen, the shortest window, and when windows break.", hold=0.5)

# beat 1: the film's scene 2, lines verbatim
l(1, "Sliding window. / The cue: the longest or shortest stretch that obeys a rule.")
l(1, "Longest run of letters with no repeats. / Grow the window on the right.")
l(1, "When a repeat gets in, / shrink from the left until the window is valid again.", hold=3)
l(1, "Each letter enters once and leaves once: / O of n.", "Each letter enters once and leaves once: O(n).")

l(2, "Fixed size window: / the sum of every run of three.", "Fixed-size window: the sum of every run of 3.")
l(2, "Two, one, five, one, three, two. / The first window sums to eight.", "[2, 1, 5, 1, 3, 2]. The first window: 2 + 1 + 5 = 8.")
l(2, "Slide: add the number entering, / subtract the one leaving. / Eight plus one, minus two: seven.", "Slide: add the number entering, subtract the one leaving. 8 + 1 − 2 = 7.", hold=0.5)
l(2, "Then nine, then six. / Constant work per window: O of n.", "Then 9, then 6. O(1) per window, n − k + 1 windows: O(n).", hold=0.5)

l(3, "Jump with last seen: / remember where each letter last appeared.")
l(3, "In p, w, w, k, e, w, / the second w was last seen at one, / so low jumps to two.", "In \"pwwkew\", the second w was last seen at index 1, so lo jumps to 2.", hold=0.5)
l(3, "But in a, b, b, a, / low is already two when the last a arrives. / A was last seen at zero.", "But in \"abba\", lo is already 2 when the last a arrives. a was last seen at 0.")
l(3, "Jump to one, and the window b, b, a repeats b: / you report three, not two. / Only jump when last seen is at or after low.",
  "Jumping to 1 gives \"bba\", which repeats b: 3 instead of 2. Only jump when last[ch] >= lo.", hold=1)

l(4, "The shortest window: / shrink while it is still valid.")
l(4, "Shortest run summing to at least seven, / in two, three, one, two, four, three. / Grow until seven, / then shrink, and record each length.",
  "Shortest run with sum ≥ 7 in [2, 3, 1, 2, 4, 3]. Grow until ≥ 7, then shrink while ≥ 7, recording each length.", hold=3.5)
l(4, "Best: four plus three, length two.", "Best: 4 + 3, length 2.")
l(4, "A while inside a for, / but low only moves forward: / at most two n moves. O of n.", "A while inside a for, but lo only moves forward: hi n times, lo at most n. O(2n) = O(n).", hold=1)

l(5, "When windows break. / Shrinking a valid window must keep it valid.")
l(5, "At most two distinct letters: / keep a count per letter, / and shrink while the map has three keys.", "At most 2 distinct letters: keep a count per letter; shrink while the counts map has 3 keys.", hold=1)
l(5, "Negatives break it. / In three, minus two, four, / growing the window lowered the sum.", "Negatives break it: in [3, −2, 4], growing the window lowered the sum. Which edge moves?", hold=0.5)
l(5, "For sums equal to k, use prefix sums, / with a hash map of earlier totals.", "Sum equals k with negatives: prefix sums, plus a hash map counting earlier totals p − k.", hold=1.5)

l(6, "Recap. / Fixed window: add the newcomer, / subtract the leaver.", "Recap. Fixed window: add the newcomer, subtract the leaver.")
l(6, "Variable window: grow right, / shrink left until valid, / or while valid, for the shortest.", "Variable window: grow right, shrink left until valid, or while valid for the shortest.")
l(6, "Jump with last seen, never backwards. / Negatives need prefix sums. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Jump with last seen, never backwards. Negatives need prefix sums. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
