# Lesson video dsa-19 · Dynamic programming. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nineteen. / Dynamic programming.", "Lesson 19: Dynamic programming.")
l(0, "In this lesson: / caching, / edit distance, / when greedy fails, / and the knapsack loop.",
  "In this lesson: store, don't recompute, recursion to a cache, edit distance, when greedy fails, the knapsack loop.", hold=0.5)

# beat 1: the film's scene 19, lines verbatim
l(1, "Dynamic programming. / The cue: count the ways, or find the best cost, / with the same subproblems repeating.")
l(1, "How many ways to climb six stairs, / one or two steps at a time?", "How many ways to climb 6 stairs, 1 or 2 steps at a time?")
l(1, "Ways to reach a step / are the ways to reach the two steps below it, added.", hold=3)
l(1, "Each answer is stored once, not recomputed. / Exponential becomes O of n.", "Each answer is stored once, not recomputed. Exponential becomes O(n).")

l(2, "Plain recursion: / ways of five calls ways of four, and ways of three.", "Plain recursion: ways(5) calls ways(4) and ways(3).", hold=0.5)
l(2, "Ways of four calls ways of three again: / overlapping subproblems.", "ways(4) calls ways(3) again: overlapping subproblems, and the repeats multiply as n grows.", hold=1)
l(2, "Cache each answer once: memoisation. / It works because the best answer builds from the best sub-answers: / optimal substructure.",
  "Cache each answer once: memoisation. It works because best answers build from best sub-answers: optimal substructure.", hold=1)
l(2, "Write the state in words, / then the transition, base cases, and order.", "Write the state in words: ways(i) = ways to reach step i. Then transition, base cases, order.", hold=1)

l(3, "Edit distance, the code problem. / D P of i, j: the fewest edits from a's first i letters to b's first j.",
  "Edit distance, the code problem. dp[i][j] = fewest edits from the first i letters of a to the first j of b.")
l(3, "Row and column zero: / insert j, or delete i.", "Base cases: dp[0][j] = j (insert them), dp[i][0] = i (delete them).", hold=0.5)
l(3, "Matching letters copy the diagonal; / otherwise, one plus the least of delete, insert, and replace.", "Matching letters copy the diagonal. Otherwise: 1 + min(delete ↑, insert ←, replace ↖).", hold=1.5)
l(3, "Horse to ros: three. / Each row needs only the one above: / two rows of space.", "horse → ros: 3. Each row needs only the row above: two rows, O(min(m, n)) space; O(m·n) time.", hold=1)
l(3, "The same table gives the longest common subsequence: / four, here.", "The same table gives LCS, zeros in row and column 0. ABCBDAB vs BDCABA: length 4 (BCBA).", hold=0.5)

l(4, "When greedy fails: / the fewest coins for six, / from one, three, and four.", "When greedy fails: the fewest coins for 6, from coins [1, 3, 4].")
l(4, "Greedy: four, / one, / one. / Three coins.", "Greedy takes 4, 1, 1: 3 coins.", hold=0.5)
l(4, "D P of six is one, plus the best of five, three, and two.", "DP tries every coin: dp[6] = 1 + min(dp[5], dp[3], dp[2]).", hold=1)
l(4, "D P of three is one, / so six takes two: three plus three.", "dp[3] = 1, so dp[6] = 2: 3 + 3. Greedy needs a proof that one local choice is safe.", hold=1.5)

l(5, "Zero one knapsack, in one array: / D P of w is the best value within weight w.", "0/1 knapsack in one array: dp[w] = best value within weight w.")
l(5, "One item: weight two, value three. / Capacity four.", "One item: weight 2, value 3. Capacity 4.")
l(5, "Loop upward, and D P of four reuses D P of two, already updated: / six, the item taken twice.", "Loop upward and dp[4] reads dp[2], already updated by this item: 6, the item taken twice. ✗", hold=1)
l(5, "Loop downward: D P of four is three. / Each item, at most once.", "Loop downward: dp[2] still holds the previous row, so dp[4] = 3. Each item at most once.", hold=1)

l(6, "Recap. / Overlapping subproblems and optimal substructure: / cache the repeats.", "Recap. Overlapping subproblems and optimal substructure: start from recursion, cache the repeats.")
l(6, "State in words, transition, base cases, order. / Cost: states times work per state.", "State in words, transition, base cases, order. Cost = states × work per state.")
l(6, "Edit distance needs two rows. / Greedy can fail. / Knapsack loops down. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Edit distance: O(m·n), two rows. Greedy can fail; knapsack loops down. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
