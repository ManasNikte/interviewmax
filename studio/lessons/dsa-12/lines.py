# Lesson video dsa-12 · Tree DFS. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twelve. / Tree depth first search.", "Lesson 12: Tree DFS.")
l(0, "In this lesson: / going deep, / return values, / negative gains, / ranges, / and deep stacks.",
  "In this lesson: go deep, return one thing up, negative gains, pass a range down, and leaves and deep stacks.", hold=0.5)

# beat 1: the film's scene 12, lines verbatim
l(1, "Depth first search on a tree. / The cue: paths, depths, or checking a property everywhere.")
l(1, "Go as deep as you can, / then back up and try the next branch.", hold=3)
l(1, "Pre-order, in-order, or post-order / is just when you do the work.", "Pre-order, in-order or post-order is just when you do the work.")
l(1, "O of n time. / The recursion stack is as deep as the tree.", "O(n) time. The recursion stack is as deep as the tree.")

l(2, "Return one thing up, / keep the best on the side. / The code problem: the diameter.",
  "Return one thing up, keep the best on the side. Code problem: the diameter, the longest path between two nodes, in edges.")
l(2, "Each call returns its height. / An empty child returns zero.", "Each call returns its height (nodes on its longest path down). An empty child returns 0, so a leaf returns 1.", hold=1)
l(2, "A node needs both children first: post-order. / At node two: one plus one, two edges.", "A node needs both children's heights first: post-order. At node 2: 1 + 1 = 2 edges.", hold=0.5)
l(2, "At the root: two plus one, three edges. / Keep the best in its own variable: the longest path may skip the root.",
  "At the root: 2 + 1 = 3 edges (4 → 2 → 1 → 3). Keep best in its own variable: the longest path may skip the root.", hold=1)

l(3, "Negative gains. / Maximum path sum has the same shape, with values.", "Negative gains. Maximum path sum has the same shape, with values: [-10, 9, 20, null, null, 15, 7].")
l(3, "Each call returns its best gain down one side. / A negative gain only hurts, so clamp it to zero.", "Each call returns its best gain down one side. A negative gain only hurts: clamp it, max(gain, 0).", hold=0.5)
l(3, "At twenty: fifteen plus twenty plus seven is forty two, the best. / It returns thirty five upward.",
  "At 20: 15 + 20 + 7 = 42, the best. It returns 20 + 15 = 35 upward.", hold=0.5)
l(3, "At the root: nine, minus ten, plus thirty five is thirty four. / The answer stays forty two.",
  "At the root: 9 − 10 + 35 = 34, less than 42. The answer stays 42.", hold=0.5)

l(4, "Pass a range down: / in a search tree, left is smaller, right is bigger.",
  "Pass a range down. In a binary search tree (BST), the left side is smaller and the right side bigger.")
l(4, "Checked only against its children, every node here passes. / But three sits right of five, and is smaller.",
  "Check each node only against its children and [5, 1, 6, null, null, 3, 7] passes. But 3 sits right of 5, and 3 < 5.", hold=0.5)
l(4, "Pre-order fixes it: pass the allowed range down. / Six gets five to infinity. / Three gets five to six, and fails.",
  "Pre-order fixes it: pass (low, high) down. 6 gets (5, ∞); 3 gets (5, 6), and fails.", hold=0.5)
l(4, "Or use in-order: a valid tree reads out sorted, and gives the k-th smallest. / Here: one, five, three.",
  "Or in-order: a valid BST reads out sorted (and finds the k-th smallest). Here: 1, 5, 3 … not sorted.", hold=0.5)

l(5, "Leaves and deep stacks. / Root to leaf paths end at real leaves.", "Leaves and deep stacks. A root-to-leaf path must end at a real leaf.")
l(5, "Tree one, two; target one. / If an empty child counts as a leaf, / one alone passes. Wrong.",
  "Tree [1, 2], target 1. Count an empty child as the end, and 1's missing right side passes as a leaf: wrong.", hold=0.5)
l(5, "A leaf has no left child and no right child. / Check both.", "A leaf has no left child AND no right child: check both.", hold=0.5)
l(5, "The stack is as deep as the tree: / log n when balanced, n when skewed. / Thousands of levels overflow it: use your own stack.",
  "Stack depth = tree height: O(log n) balanced, O(n) skewed. Thousands of levels overflow it: use an explicit stack.", hold=0.5)

l(6, "Recap. / Pre-order passes state down, post-order combines answers up, / and in-order sorts a search tree.",
  "Recap. Pre-order passes state down, post-order combines answers up, in-order reads a BST in sorted order.")
l(6, "Return one value up, / keep the best aside, / and clamp negative gains.", "Return one value up, keep the best on the side, and clamp negative gains to 0.")
l(6, "Pass a range down, and check for real leaves. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Pass a range down, check for real leaves, mind the stack. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
