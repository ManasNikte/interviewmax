# Lesson video dsa-14 · Topological sort. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fourteen. / Topological sort.", "Lesson 14: Topological sort.")
l(0, "In this lesson: / what's ready, / edge direction, / cycles, / the depth first version, / and parallel rounds.",
  "In this lesson: remove what's ready, edge direction, leftovers and cycles, the DFS version, and parallel rounds.", hold=0.5)

# beat 1: the film's scene 14, lines verbatim
l(1, "Topological sort. / The cue: dependencies, prerequisites, build order.")
l(1, "Count each node's incoming arrows. / A node with none can go first.")
l(1, "Take it, remove its arrows, / and repeat with whatever drops to zero.", hold=3)
l(1, "If nodes are left over, there's a cycle. / O of V plus E.", "If nodes are left over, there's a cycle. O(V + E).")

l(2, "Edges point forward. / The pair one, zero means course zero comes before course one.", "Edges point forward. The pair [1, 0] means course 0 comes before course 1.")
l(2, "So the arrow goes from zero to one, / and in-degree counts unmet prerequisites.", "So the arrow goes 0 → 1, and in-degree counts unmet prerequisites.", hold=0.5)
l(2, "In the code problem, zero is ready first, / and taking it frees one and two.", "Code problem: n = 4, [[1,0], [2,0], [3,1], [3,2]]. 0 is ready first; taking it frees 1 and 2.", hold=0.5)
l(2, "With several ready, take the smallest label, using a min heap: / zero, one, two, three.", "With several ready, take the smallest label, using a min-heap: [0, 1, 2, 3].", hold=1)
l(2, "A plain queue costs O of V plus E. / The heap adds a log V factor.", "A plain queue costs O(V + E). The heap adds a log V factor: O((V + E) log V).", hold=0.5)

l(3, "Leftovers mean a cycle. / Here, one needs zero, and zero needs one.", "Leftovers mean a cycle. [[1, 0], [0, 1]]: 1 needs 0, and 0 needs 1.")
l(3, "Both start at in-degree one, / so nothing is ever ready. / The output is empty.", "Both start at in-degree 1, so nothing is ever ready: the output is empty, return [].", hold=0.5)
l(3, "A node on a cycle always keeps an arrow from the cycle.", hold=0.5)
l(3, "So if Kahn's algorithm outputs seven of ten, / the other three sit on a cycle, or behind one. / Separate pieces still all come out.",
  "Kahn's outputs 7 of 10? The other 3 sit on a cycle or behind one. Separate pieces still all come out.", hold=1)

l(4, "The depth first version. / Each node is unvisited, / in progress, / or done.", "The DFS version. Each node is unvisited, in progress, or done: three colours.")
l(4, "A node finishes after everything it points to. / Append it then: post-order.", "A node finishes after everything it points to has finished. Append it then: post-order.", hold=2)
l(4, "Reverse the finish list, / and every node comes before its dependants.", "Reverse the finish list [3, 1, 2, 0] → [0, 2, 1, 3]: every node comes before its dependants.", hold=1)
l(4, "An edge into a node still in progress / points back up the current path: / a cycle.", "An edge into a node still in progress points back up the current path: a cycle.", hold=1)

l(5, "Parallel rounds. / A build: lint, compile, test, docs, package, and deploy.", "Parallel rounds. A build: lint, compile, test, docs, package and deploy.")
l(5, "Each round of Kahn's algorithm is a stage. / Lint, / then compile, / then test and docs together.", "Each round of Kahn's algorithm is a stage. Lint, then compile, then test and docs together.", hold=0.5)
l(5, "Then package, / then deploy.", "Then package, then deploy: the order starts with lint and ends with deploy.", hold=1.5)
l(5, "Add an arrow from deploy back to lint, / and nothing starts at in-degree zero. / The output is empty.", "Add an arrow deploy → lint, and nothing starts at in-degree 0: the output is empty.", hold=1)

l(6, "Recap. / Point edges from prerequisite to dependant, and count in-degrees. / Take what's ready, and repeat.",
  "Recap. Point edges from prerequisite to dependant, count in-degrees. Take what's ready, remove its arrows, repeat.")
l(6, "A min heap gives the smallest label first. / Fewer than V nodes out means a cycle.", "A min-heap gives the smallest label first. Fewer than V nodes out means a cycle.")
l(6, "Depth first: reverse the finish order. / Rounds run in parallel. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "DFS version: reverse the finish order. Each round can run in parallel. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
