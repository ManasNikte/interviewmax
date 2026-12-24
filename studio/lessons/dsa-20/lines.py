# Lesson video dsa-20 · Greedy. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twenty. / Greedy.", "Lesson 20: Greedy.")
l(0, "In this lesson: / earliest end, / proving it, / cookies, / the jump game, / and when greedy fails.",
  "In this lesson: earliest end first, proving it, assigning cookies, the jump game, and when greedy fails.", hold=0.5)

# beat 1: the film's scene 20, lines verbatim
l(1, "Greedy. / The cue: the best choice right now is provably the best overall.")
l(1, "Most meetings in one room: / sort by end time.")
l(1, "Always take the meeting that ends first. / It leaves the most room for the rest.", hold=3)
l(1, "Prove it, or find a counterexample. / O of n log n.", "Prove it, or find a counterexample. O(n log n).")

l(2, "Prove it with an exchange argument: / take a best schedule's first meeting.", "Prove it with an exchange argument: take any best schedule, and its first meeting.", hold=0.5)
l(2, "Swap in the one that ends first. / It ends no later, so nothing after it clashes: / still optimal.", "Swap in the meeting that ends first. It ends no later, so nothing after it clashes: still optimal.", hold=1)
l(2, "Or show greedy stays ahead: / it never ends later.", "So some best answer starts with the greedy choice. Or show greedy stays ahead: it never ends later.")
l(2, "Earliest start fails: / one long meeting blocks two short ones.", "Earliest start fails: one long meeting blocks two short ones. Greedy gets 1; the best is 2.", hold=1.5)
l(2, "Shortest first fails too: / a short meeting can block two long ones.", "Shortest first fails too: a short meeting overlapping two long ones blocks both. One counterexample is enough.", hold=1.5)

l(3, "Assign cookies, the code problem: / a child needs a cookie at least as big as their greed.", "Assign cookies, the code problem: a child is content with a cookie at least as big as their greed.")
l(3, "Sort both, / and walk the cookies from small to large.", "Sort both, and walk the cookies small to large, with a pointer on the least greedy child waiting.", hold=0.5)
l(3, "Big enough: content, and both move on. / Too small: skip it, it fits no one left.", "Big enough? Content, and both move on. Too small? It's too small for everyone left: skip it.", hold=1.5)
l(3, "Greed one, two, three; cookies one, one: / one child.", "greed [1, 2, 3], cookies [1, 1]: 1 child. A bigger cookie than needed could only serve someone greedier.", hold=0.5)
l(3, "In JavaScript, pass a comparator: / by default, ten, nine, one sorts as one, ten, nine.", "In JavaScript pass (a, b) => a − b. The default sort compares text: [10, 9, 1] becomes [1, 10, 9].", hold=1.5)

l(4, "The jump game: / each value is the longest jump from there.", "The jump game: each value is the longest jump from there. Can you reach the last index?")
l(4, "Track the farthest index you can reach.", "Scan left to right, tracking the farthest index you can reach.", hold=0.5)
l(4, "Two, three, one, one, four: / reachable.", "[2, 3, 1, 1, 4]: from index 1, farthest = 1 + 3 = 4. Reachable.", hold=1)
l(4, "Three, two, one, zero, four: / stuck at three.", "[3, 2, 1, 0, 4]: everything stops at index 3; index 4 is beyond the farthest: stuck.", hold=1.5)
l(4, "One pass, constant space.", "One pass: O(n) time, O(1) space.")

l(5, "When greedy fails, use D P. / For six from coins one, three, four, / largest first takes three coins. The best is two.",
  "When greedy fails, use DP. Coins [1, 3, 4] for 6: largest first takes 3 coins (4+1+1). The best is 2 (3+3).")
l(5, "Knapsack: values sixty, a hundred, a hundred twenty; / weights ten, twenty, thirty; / capacity fifty.", "Knapsack: values 60, 100, 120; weights 10, 20, 30; capacity 50.", hold=0.5)
l(5, "With fractions, best value per weight is provably right: / two forty.", "With fractions allowed, best value per weight first is provably right: 60 + 100 + ⅔ × 120 = 240.", hold=1.5)
l(5, "Whole items only: that rule gets one sixty. / The best, two twenty, needs D P.", "Whole items only (0/1): the same rule gets 160, but the best is 100 + 120 = 220. That needs DP.", hold=1.5)

l(6, "Recap. / Greedy commits to the best local choice, / proven by exchange, or by staying ahead.", "Recap. Greedy commits to the best local choice, proven by an exchange argument or by staying ahead.")
l(6, "Sort by the right key: / end time, cookie size, value per weight.", "Sort by the right key: end time, cookie size, value per weight. The jump game tracks the farthest reach.")
l(6, "One counterexample kills a greedy. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "One counterexample kills a greedy; then use DP. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
