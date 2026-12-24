# Lesson video dsa-13 · Graph traversal. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson thirteen. / Graph traversal.", "Lesson 13: Graph traversal.")
l(0, "In this lesson: / islands, / grids, / marking on push, / shortest paths, / and many sources.",
  "In this lesson: islands, grids as graphs, marking on push, shortest paths, and many sources at once.", hold=0.5)

# beat 1: the film's scene 13, lines verbatim
l(1, "Graph traversal. / The cue: grids, islands, connected pieces.")
l(1, "Scan the grid. / Each unvisited piece of land starts a new search.")
l(1, "The search floods the whole island / and marks it visited, so nothing is counted twice.", hold=2.5)
l(1, "Three islands. / Every cell and edge once: O of V plus E.", "3 islands. Every cell and edge once: O(V + E).")

l(2, "Grids are graphs you never build. / A cell's neighbours are up, down, left and right, inside the grid.",
  "Grids are graphs you never build. A cell's neighbours are (r±1, c) and (r, c±1), inside the grid.", hold=0.5)
l(2, "Flood fill is the code problem: / repaint every one connected to the middle, as a two.", "Flood fill is the code problem: repaint every 1 connected to (1, 1) as a 2.", hold=1)
l(2, "Only shared edges count. / The bottom right one touches at a corner, so it stays.", "Only shared edges count. The bottom-right 1 touches only at a corner, so it stays 1.", hold=0.5)
l(2, "One trap: / if the start already has the new colour, return it unchanged, / or the check never stops.",
  "Trap: if the start already has the new colour, return the image unchanged, or the same-colour check never stops.", hold=0.5)

l(3, "Mark when you push. / A reaches B and C, / and both reach D.", "Mark when you push. A reaches B and C, and both reach D.")
l(3, "Mark only on pop, / and B and C both push D: / D is queued twice.", "Mark only on pop, and B and C both push D: D is queued twice.", hold=1)
l(3, "On a dense graph, those copies blow up time and memory.")
l(3, "Mark on push, and C sees D is taken: one entry per node. / In flood fill, repainting on push is the mark.",
  "Mark on push, and C sees D is taken: one entry per node. In flood fill, repainting on push is the mark.", hold=1)

l(4, "Shortest paths. / With equal edge costs, / breadth first search reaches nodes in order of distance.",
  "Shortest paths. With equal edge costs, BFS reaches nodes in order of distance.")
l(4, "So its first visit to the target is the fewest moves, / like a knight crossing a chessboard.", hold=0.5)
l(4, "Depth first search finds a path, / but not the shortest.", "DFS finds a path, but not the shortest.", hold=1)
l(4, "Both cost O of V plus E with adjacency lists. / A matrix makes it O of V squared.",
  "Both cost O(V + E) with adjacency lists: each node queued once, each list read once. A matrix makes it O(V²).", hold=1)

l(5, "Many sources at once. / Rotting oranges: / rot spreads to fresh neighbours each minute.", "Many sources at once. Rotting oranges: each minute, rot spreads to fresh neighbours.")
l(5, "Start with every rotten orange in the queue, at minute zero. / Each round is one minute.", hold=0.5)
l(5, "Mark oranges rotten as you enqueue them. / Minute one, / two, / three, / four.", "Mark oranges rotten as you enqueue them. Minute 1, 2, 3, 4: done in 4.", hold=0.5)
l(5, "A fresh orange walled off by empty cells never rots: / return minus one. / Cost: O of rows times columns.",
  "A fresh orange walled off by empty cells never rots: return −1. Cost: O(rows × cols).", hold=0.5)
l(5, "Depth first search would follow one chain, / and get the minutes wrong.", "DFS would follow one chain, and get the minutes wrong.")

l(6, "Recap. / Search with a visited set, marked on push: / every node and edge once, O of V plus E.",
  "Recap. Search with a visited set, marked on push: every node and edge once, O(V + E).")
l(6, "Count islands by counting the starts. / A grid's edges are the four neighbours.", "Count islands by counting the starts. A grid's edges are the 4 neighbours inside the bounds.")
l(6, "Breadth first search for shortest paths; / seed every source at once. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "BFS for equal-cost shortest paths; seed every source at once. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
