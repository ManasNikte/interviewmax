# Lesson video dsa-15 · Union-Find. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fifteen. / Union find.", "Lesson 15: Union-Find.")
l(0, "In this lesson: / roots, / flat trees, / cycles, / Kruskal's tree, / and the limits.",
  "In this lesson: roots name groups, keeping trees flat, same root means a cycle, Kruskal's tree, and the limits.", hold=0.5)

# beat 1: the film's scene 15, lines verbatim
l(1, "Union find. / The cue: are these two connected, as groups keep merging?", "Union-Find. The cue: are these two connected, as groups keep merging?")
l(1, "Each node points to a parent. / The root names the group.")
l(1, "Union joins two roots. / Find flattens the path as it climbs.", hold=2.5)
l(1, "Together, nearly constant time per operation.")

l(2, "Keep the trees flat. / Union hangs the smaller tree under the larger root, / so the height barely grows.",
  "Keep the trees flat. Union hangs the smaller tree under the larger root, so the height barely grows.", hold=1.5)
l(2, "Attach them the other way, again and again, / and you get a chain. / Find walks every link.", "Attach them the other way, again and again, and you get a chain: find walks every link.", hold=1.5)
l(2, "Path compression: / as find climbs, it points each node it passes at its grandparent. / The next find is shorter.",
  "Path compression: as find climbs, it points each node it passes at its grandparent. The next find is shorter.", hold=1.5)
l(2, "Each trick alone gives log n. / Together: inverse Ackermann, at most four. / Effectively constant.",
  "Each trick alone gives O(log n). Together: amortised O(α(n)), at most 4: effectively constant.", hold=1)

l(3, "Same root means a cycle. / The code problem: a tree got one extra edge. Find it.")
l(3, "Take the edges in order. / One two, / two three, / three four: / each joins two groups.", "Take the edges in order. [1, 2], [2, 3], [3, 4]: each joins two groups.", hold=1)
l(3, "One four: / they already share a root. / That edge closes the cycle. Return it.", "[1, 4]: they already share a root, so a path exists. That edge closes the cycle: return [1, 4].", hold=1.5)
l(3, "Groups left: / n, minus each union that joined two groups. / Five nodes, four joins: one group.", "Groups left: n minus each union that joined two groups (n − s). 5 nodes, 4 joins: 1 group.", hold=1)

l(4, "Kruskal's minimum spanning tree: / sort the edges by weight.")
l(4, "Keep an edge only if it joins two groups. / A C, one. / B C, two. / D E, three.", "Keep an edge only if it joins two different groups. A–C (1), B–C (2), D–E (3): keep.", hold=0.5)
l(4, "A B, four: / same root. / Reject.", "A–B (4): A and B already share a root. Reject.", hold=1)
l(4, "B D, five: keep. / Four edges for five nodes. / Total weight: eleven.", "B–D (5): keep. 4 edges for 5 nodes (V − 1). Total weight: 11.", hold=1.5)

l(5, "The limits. / Union find only merges. / It cannot split a group.", "The limits. Union-Find only merges: it cannot split a group.", hold=0.5)
l(5, "It ignores direction too. / A to B, A to C, B to C has no directed cycle, / yet B and C already share a root.",
  "It ignores direction. A→B, A→C, B→C has no directed cycle, yet B and C already share a root: a false alarm.", hold=1.5)
l(5, "For directed cycles, / use three-colour depth first search, or Kahn's algorithm.", "For directed cycles, use DFS with three colours, or Kahn's algorithm.", hold=1)

l(6, "Recap. / Find climbs to the root, compressing the path. / Union hangs the smaller under the larger: / effectively constant.",
  "Recap. Find climbs to the root, compressing the path; union hangs smaller under larger: effectively O(1).")
l(6, "An edge whose ends share a root closes a cycle. / Groups left: n minus the successful unions.", "An edge whose ends share a root closes a cycle. Groups left: n minus the successful unions.")
l(6, "Kruskal keeps edges that join different groups. / Merges only, undirected only. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Kruskal keeps edges joining different groups. Merges only, undirected only. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
