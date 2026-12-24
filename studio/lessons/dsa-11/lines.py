# Lesson video dsa-11 · Tree BFS. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eleven. / Tree breadth first search.", "Lesson 11: Tree BFS.")
l(0, "In this lesson: / level by level, / one level per round, / zigzag and the right view, / the shallowest leaf, / and the queue's cost.",
  "In this lesson: level by level, one level per round, zigzag and the right view, the shallowest leaf, and the queue's cost.", hold=0.5)

# beat 1: the film's scene 11, lines verbatim
l(1, "Breadth first search on a tree. / The cue: level by level, or the shortest path.")
l(1, "Use a queue. / Take from the front, add the children to the back.", hold=2)
l(1, "The nodes come out one level at a time.", hold=2)
l(1, "Every node is visited once: / O of n.", "Every node is visited once: O(n).")

l(2, "One level per round. / Where does one level end, and the next begin?")
l(2, "The tree arrives as a level order list. / Null means no child.", "The tree arrives as a level-order list: [3, 9, 20, null, null, 15, 7]. null = no child.", hold=1.5)
l(2, "At the start of each round, record the queue's size. / Now it is one.", "At the start of each round, record size = len(queue). Now it is 1.", hold=0.5)
l(2, "Pop exactly that many, / and push their children. / Now the size is two.", "Pop exactly that many and push their children. Now the size is 2: 9 and 20.", hold=0.5)
l(2, "Pop two, push two. / A round always starts with exactly one level in the queue.", "Pop 2, push 2. A round always starts with exactly one level in the queue: no marker needed.", hold=1.5)

l(3, "Same rounds, different answers. / Zigzag is the code problem.")
l(3, "Reverse every second level: / three; / twenty, then nine; / fifteen, then seven.", "Zigzag: reverse every second level → [[3], [20, 9], [15, 7]].", hold=1)
l(3, "Right side view: / the last node of each round.", "Right-side view: the last node of each round → [3, 20, 7].", hold=1.5)
l(3, "Level averages: / each round's sum, over its size.", "Level averages: each round's sum / its size → [3, 14.5, 11].", hold=2)

l(4, "The shallowest leaf: / the minimum depth.", "The shallowest leaf: the minimum depth.")
l(4, "Here one leaf is at depth two, / the other at depth five.", "Here one leaf is at depth 2, the other at depth 5.", hold=0.5)
l(4, "Depth first search may dive down the long branch first, / and must check every path.", hold=1)
l(4, "Breadth first search goes in order of depth. / The first leaf it pops is the answer: depth two.", "BFS goes in order of depth: the first leaf it pops is the answer, depth 2. It stops there.", hold=1.5)

l(5, "The cost. / Time is O of n: every node goes in and out once.", "The cost. Time is O(n): every node goes in and out once.")
l(5, "Space is the widest level. / A full tree of fifteen nodes / holds eight in the queue at once: about n over two.",
  "Space is O(w), the widest level. A full tree of 15 nodes holds 8 in the queue at once: about n/2.", hold=0.5)
l(5, "Depth first search there keeps one path: O of log n. / A skewed tree flips it: its queue holds one node.",
  "DFS on that tree keeps one path: O(log n). A skewed tree flips it: its queue holds 1 node.", hold=1)
l(5, "In Python, use a deque. / A list's pop zero shifts every element: / the search becomes O of n squared.",
  "In Python use collections.deque: popleft() is O(1). list.pop(0) shifts every element: BFS becomes O(n²).", hold=1.5)

l(6, "Recap. / A queue gives level order. / Snapshot its size to handle one level per round.", "Recap. A FIFO queue gives level order. Snapshot its size to handle one level per round.")
l(6, "Reverse alternate levels for zigzag, / take the last node for the right view, / and stop at the first leaf for the minimum depth.",
  "Reverse alternate levels for zigzag, take the last node for the right view, stop at the first leaf for min depth.")
l(6, "Memory is the widest level: use a deque. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Memory is the widest level: use a deque. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
