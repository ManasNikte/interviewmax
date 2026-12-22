# Narration for the DSA film. say = what Kokoro speaks ("/" = short pause); cap = the caption (defaults to say).
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Most coding interview questions / are one of about twenty patterns in disguise.")
l(0, "Learn to spot the cue in the question, / and you already know the plan.")
l(0, "For each pattern: the cue, the idea, / and what it costs.")

l(1, "Two pointers. / The cue: a sorted array, and you need a pair.")
l(1, "Find two numbers that add up to thirteen. / Put one pointer at each end.", "Find two numbers that add up to 13. Put one pointer at each end.")
l(1, "Sum too big? Move the right pointer in. / Too small? Move the left pointer up.", hold=2.5)
l(1, "Every move rules out a number for good, / so it takes one pass: O of n.", "Every move rules out a number for good, so it takes one pass: O(n).")

l(2, "Sliding window. / The cue: the longest or shortest stretch that obeys a rule.")
l(2, "Longest run of letters with no repeats. / Grow the window on the right.")
l(2, "When a repeat gets in, / shrink from the left until the window is valid again.", hold=3)
l(2, "Each letter enters once and leaves once: / O of n.", "Each letter enters once and leaves once: O(n).")

l(3, "Fast and slow pointers. / The cue: a loop in a linked list, or its middle.")
l(3, "One runner takes one step at a time. / The other takes two.")
l(3, "If there's a loop, / the fast one laps the slow one, and they meet.", hold=2.5)
l(3, "O of n time, / and no extra memory.", "O(n) time, and no extra memory.")

l(4, "Prefix sums. / The cue: many questions about the sum of a range.")
l(4, "Build a running total once. / Each tower holds the sum of everything before it.")
l(4, "Now any range is one subtraction. / Index two to five: twenty three minus four, nineteen.", "Now any range is one subtraction. Index 2 to 5: 23 − 4 = 19.")
l(4, "O of n to build, / then constant time per question.", "O(n) to build, then O(1) per question.")

l(5, "Hashing. / The cue: have I seen this before? Duplicates, anagrams, counts.")
l(5, "A hash map answers that in constant time, on average.")
l(5, "Two sum, target nine. / At each number, look up nine minus it.", "Two Sum, target 9. At each number, look up 9 − it.", hold=1)
l(5, "At seven, two is already in the map. / Found in one pass: O of n.", "At 7, 2 is already in the map. Found in one pass: O(n).")

l(6, "Binary search. / The cue: sorted data, or the smallest value that works.")
l(6, "Look at the middle, / and throw away the half that can't hold the answer.")
l(6, "Sixteen items, four looks.", "16 items, 4 looks.", hold=3)
l(6, "A million items, twenty looks: / O of log n.", "A million items, 20 looks: O(log n).")

l(7, "Merge intervals. / The cue: overlapping ranges, like meetings.")
l(7, "First, sort by start time.")
l(7, "If the next one starts before the current one ends, / merge them.", hold=2)
l(7, "The sort dominates: / O of n log n.", "The sort dominates: O(n log n).")

l(8, "Cyclic sort. / The cue: an array holding the numbers one to n.", "Cyclic sort. The cue: an array holding the numbers 1 to n.")
l(8, "Every number has a home: / the index equal to its value, minus one.")
l(8, "Swap each number into its home / until everything is in place.", hold=2)
l(8, "Any seat without its own number / reveals what's missing or duplicated. / O of n.", "Any seat without its own number reveals what's missing or duplicated. O(n).")

l(9, "Reversing a linked list in place. / The cue: reverse all, or part, of a list.")
l(9, "Keep three pointers: / previous, current, and next.")
l(9, "Save next. / Point current back at previous. / Step forward.", hold=3.5)
l(9, "O of n time, / constant space.", "O(n) time, O(1) space.")

l(10, "Monotonic stack. / The cue: the next greater, or next smaller, element.")
l(10, "Daily temperatures: / how many days until it gets warmer?")
l(10, "Keep a stack of days still waiting. / When a warmer day arrives, pop everything colder: / each popped day just found its answer.", hold=2.5)
l(10, "Every day is pushed once and popped once: / O of n.", "Every day is pushed once and popped once: O(n).")

l(11, "Breadth first search on a tree. / The cue: level by level, or the shortest path.")
l(11, "Use a queue. / Take from the front, add the children to the back.", hold=2)
l(11, "The nodes come out one level at a time.", hold=2)
l(11, "Every node is visited once: / O of n.", "Every node is visited once: O(n).")

l(12, "Depth first search on a tree. / The cue: paths, depths, or checking a property everywhere.")
l(12, "Go as deep as you can, / then back up and try the next branch.", hold=3)
l(12, "Pre-order, in-order, or post-order / is just when you do the work.", "Pre-order, in-order or post-order is just when you do the work.")
l(12, "O of n time. / The recursion stack is as deep as the tree.", "O(n) time. The recursion stack is as deep as the tree.")

l(13, "Graph traversal. / The cue: grids, islands, connected pieces.")
l(13, "Scan the grid. / Each unvisited piece of land starts a new search.")
l(13, "The search floods the whole island / and marks it visited, so nothing is counted twice.", hold=2.5)
l(13, "Three islands. / Every cell and edge once: O of V plus E.", "3 islands. Every cell and edge once: O(V + E).")

l(14, "Topological sort. / The cue: dependencies, prerequisites, build order.")
l(14, "Count each node's incoming arrows. / A node with none can go first.")
l(14, "Take it, remove its arrows, / and repeat with whatever drops to zero.", hold=3)
l(14, "If nodes are left over, there's a cycle. / O of V plus E.", "If nodes are left over, there's a cycle. O(V + E).")

l(15, "Union find. / The cue: are these two connected, as groups keep merging?")
l(15, "Each node points to a parent. / The root names the group.")
l(15, "Union joins two roots. / Find flattens the path as it climbs.", hold=2.5)
l(15, "Together, nearly constant time per operation.")

l(16, "Heaps, for the top k. / The cue: the k largest, the k closest, a running median.", "Heaps, for the top K. The cue: the K largest, the K closest, a running median.")
l(16, "Keep a min heap of size three. / Its root is the smallest of the best three.", "Keep a min-heap of size 3. Its root is the smallest of the best 3.")
l(16, "Anything bigger than the root / kicks it out.", hold=3.5)
l(16, "O of n log k.", "O(n log k).")

l(17, "K way merge. / The cue: merge k sorted lists.", "K-way merge. The cue: merge K sorted lists.")
l(17, "Put the head of each list / into a min heap.", "Put the head of each list into a min-heap.")
l(17, "Pop the smallest into the output, / and push the next one from its list.", hold=4)
l(17, "O of n log k.", "O(n log k).")

l(18, "Backtracking. / The cue: all combinations, all orders, all boards.")
l(18, "Choose. / Explore. / Un-choose, and try the next option.", hold=3)
l(18, "Prune: / stop a branch as soon as it can't work.", hold=1)
l(18, "It's exponential, / so pruning is everything.")

l(19, "Dynamic programming. / The cue: count the ways, or find the best cost, / with the same subproblems repeating.")
l(19, "How many ways to climb six stairs, / one or two steps at a time?", "How many ways to climb 6 stairs, 1 or 2 steps at a time?")
l(19, "Ways to reach a step / are the ways to reach the two steps below it, added.", hold=3)
l(19, "Each answer is stored once, not recomputed. / Exponential becomes O of n.", "Each answer is stored once, not recomputed. Exponential becomes O(n).")

l(20, "Greedy. / The cue: the best choice right now is provably the best overall.")
l(20, "Most meetings in one room: / sort by end time.")
l(20, "Always take the meeting that ends first. / It leaves the most room for the rest.", hold=3)
l(20, "Prove it, or find a counterexample. / O of n log n.", "Prove it, or find a counterexample. O(n log n).")

l(21, "Twenty patterns. / Read the question, find the cue, / name the pattern, then write the template.", "20 patterns. Read the question, find the cue, name the pattern, then write the template.")
l(21, "Do three to five problems for each, / and say the pattern out loud before you code.", "Do 3 to 5 problems for each, and say the pattern out loud before you code.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
