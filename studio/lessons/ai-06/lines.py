# Lesson video ai-06 · Approximate nearest neighbour search. Scenes: 0 intro · 1-5 beats · 6 recap.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson six. / Nearest neighbour search.", "Lesson 6: Approximate nearest neighbour search.")
l(0, "In this lesson: / the H N S W graph, / best first search, / recall, / I V F, / and compression.",
  "In this lesson: the HNSW graph, best-first search, recall, IVF, and compression.")

# beat 1: the film's scene 6, narration verbatim
l(1, "Approximate nearest neighbour search. / Comparing the query with every vector is O of n. / Fine for thousands. Too slow for a billion.", "Approximate nearest neighbour search. Comparing the query with every vector is O(n). Fine for thousands. Too slow for a billion.", hold=0.5)
l(1, "H N S W builds a graph. / Each vector links to its near neighbours, / in layers from coarse to fine.", "HNSW builds a graph. Each vector links to its near neighbours, in layers from coarse to fine.", hold=0.5)
l(1, "Search starts at the top, / hops to whichever neighbour is closer to the query, / and drops down a layer when none is.", hold=3)
l(1, "It visits a few nodes, not all of them. / But it can miss the true nearest: / you trade a little recall for a lot of speed.")





l(2, "Best first search. / Keep candidates to explore, / and the e f best results so far.", "Best-first search. Keep candidates to explore, and the ef best results so far.")
l(2, "Take the closest candidate. / Worse than the worst result? Stop. / Otherwise, check its unvisited neighbours, / and keep the better ones.",
  "Take the closest candidate. Worse than the worst result? Stop. Else check its unvisited neighbours; keep the better ones.", hold=0.3)
l(2, "From node zero, looking for four, / with e f one: / zero, one, two, three, four. / Six distance checks.",
  "From node 0, looking for 4, with ef = 1: 0 → 1 → 2 → 3 → 4. 6 distance checks.", hold=0.3)
l(2, "A larger e f: / a wider beam, / more checks, fewer misses.", "A larger ef: a wider beam, more checks, fewer misses.", hold=0.3)

l(3, "Measuring recall. / Recall at ten: / of exact search's top ten, / how many came back? / Eight is zero point eight.",
  "Measuring recall. recall@10: of exact search's top 10, how many came back? 8 is 0.8.", hold=0.3)
l(3, "Misses are expected. / Need zero point nine five, from zero point eight two? / Raise e f search, / and pay in latency.",
  "Misses are expected. Need 0.95 from 0.82? Raise efSearch, and pay in latency.", hold=0.3)
l(3, "The M setting: links per node. / E f construction: build quality. / H N S W keeps it all in memory.",
  "M: links per node. efConstruction: build quality. HNSW keeps it all in memory.", hold=0.3)

l(4, "I V F clusters. / K means makes centroids at build time: / n list, say eight.", "IVF clusters. k-means makes centroids at build time: nlist, say 8.", hold=0.5)
l(4, "A query scans only its n probe nearest clusters. / With one, / a neighbour just across the border is missed. / With three, it's found, / at three times the work.",
  "A query scans its nprobe nearest clusters. nprobe 1 misses a neighbour across the border; nprobe 3 finds it, at 3× the work.", hold=1)

l(5, "Compressing vectors. / A billion vectors of seven hundred sixty eight floats / is about three terabytes.", "Compressing vectors. 1 billion × 768 floats × 4 bytes ≈ 3 TB.", hold=0.5)
l(5, "Product quantization stores ninety six codes, one byte each, instead: / thirty two times smaller, / slightly less accurate.",
  "Product quantization (PQ) stores 96 one-byte codes instead: 32× smaller, slightly less accurate.", hold=0.5)
l(5, "Memory tight at that scale? / I V F with P Q, / not H N S W.", "Memory-tight at that scale? IVF with PQ, not HNSW.", hold=0.5)

l(6, "Recap. / Best first search keeps e f results.", "Recap. Best-first search keeps ef results.")
l(6, "Measure recall against exact search. / Raise e f search, or n probe, to buy it.", "Measure recall against exact search. Raise efSearch or nprobe to buy it.")
l(6, "Use P Q when memory is tight. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Use PQ when memory is tight. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
