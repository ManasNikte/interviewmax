# Lesson video dsa-18 · Backtracking. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eighteen. / Backtracking.", "Lesson 18: Backtracking.")
l(0, "In this lesson: / the template, / copy and undo, / N queens, / and duplicates.",
  "In this lesson: choose, explore, un-choose, the template, copy and undo, N-Queens, and duplicate choices.", hold=0.5)

# beat 1: the film's scene 18, lines verbatim
l(1, "Backtracking. / The cue: all combinations, all orders, all boards.")
l(1, "Choose. / Explore. / Un-choose, and try the next option.", hold=3)
l(1, "Prune: / stop a branch as soon as it can't work.", hold=1)
l(1, "It's exponential, / so pruning is everything.")

l(2, "The template: / record a complete candidate. / Otherwise, for each valid option: choose, recurse, undo.",
  "The template. If the candidate is complete, record it. Otherwise, for each valid option: choose, recurse, undo.")
l(2, "Permutations of one, two, three: / three choices, / then two, / then one.", "Permutations of [1, 2, 3]: 3 choices, then 2, then 1.", hold=1.5)
l(2, "One, three, six, six: / sixteen nodes, / six complete orders.", "1 + 3 + 6 + 6 = 16 nodes, and 6 complete orders.", hold=1)
l(2, "The results bound the time: / n times n factorial for orders, / n times two to the n for subsets.",
  "The results bound the time: O(n · n!) for orders, O(n · 2ⁿ) for subsets, since each one is copied.", hold=1)

l(3, "Copy, and undo exactly. / Append the path itself, / and you store one list, six times.",
  "Copy, and undo exactly. Append the path itself, and you store the same list object again and again.", hold=0.5)
l(3, "After all the undos it is empty: / six empty lists.", "After all the undos that list is empty: result = six empty lists.", hold=1)
l(3, "Append a copy: / path slice, or list of path.", "Append a copy: result.append(path[:]) or list(path).", hold=1)
l(3, "And undo exactly what you did. / Leave a used mark behind, / and the next branch cannot use that number.",
  "And undo exactly what you did. Leave a used mark behind, and the next branch can't use that number.", hold=1)

l(4, "The code problem: N queens. / One queen per row: / each choice is a column.", "The code problem: N-Queens. One queen per row, so each choice is a column.")
l(4, "A square is attacked through its column, / its diagonal, / or its anti-diagonal.", hold=1)
l(4, "Down and right, row and column both grow, / so row minus column is fixed on a diagonal, / and row plus column on an anti-diagonal.",
  "Step down-right: row and col both grow by 1. So row − col is fixed on a diagonal, row + col on an anti-diagonal.", hold=0.5)
l(4, "Keep three sets, skip attacked squares, / and remove the queen from all three after the call.", "Keep three sets (cols, row − col, row + col), skip attacked squares, and remove the queen from all three after the call.", hold=1)
l(4, "Four by four has two solutions: / one, three, zero, two, / and two, zero, three, one.", "4 × 4 has 2 solutions: columns [1, 3, 0, 2] and [2, 0, 3, 1].", hold=1.5)

l(5, "Duplicate choices. / Combination sum: two, two, three, / target five.", "Duplicate choices. Combination sum: [2, 2, 3], target 5.", hold=0.5)
l(5, "The first two plus three makes five, / and so does the second two: / a duplicate.", "The first 2 plus 3 makes 5, and so does the second 2: a duplicate.", hold=0.5)
l(5, "Sort, then skip a candidate equal to the one before it, / at the same level.", hold=1)
l(5, "Two, three appears once. / Prune at the source; don't filter afterwards.", "[2, 3] appears once. Prune at the source; don't filter afterwards.", hold=1)

l(6, "Recap. / Choose, explore, un-choose. / Record complete candidates, and undo exactly what you did.",
  "Recap. Choose, explore, un-choose. Record complete candidates, and undo exactly what you did.")
l(6, "Append a copy of the path, / and prune early: / both diagonals for queens, equal siblings after sorting.",
  "Append a copy of the path. Prune early: columns, row − col and row + col for queens; equal siblings after sorting.")
l(6, "The results bound the time. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "The results bound the time. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
