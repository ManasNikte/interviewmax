# Lesson video ai-09 · Hybrid search and reranking. Scenes: 0 intro · 1-5 beats · 6 recap.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nine. / Hybrid search and reranking.", "Lesson 9: Hybrid search and reranking.")
l(0, "In this lesson: / hybrid search, / B M twenty five, / fusing by rank, / two kinds of encoder, / and the pipeline.",
  "In this lesson: hybrid search, BM25, fusing by rank, bi- vs cross-encoders, and the pipeline.")

# beat 1: the film's scene 9, narration verbatim
l(1, "Hybrid search and reranking. / Vectors catch meaning, / but can miss exact terms, like an error code.")
l(1, "So run a keyword search too, / B M twenty five, / beside the vector search.", "So run a keyword search too, BM25, beside the vector search.", hold=0.5)
l(1, "Fuse the two lists with reciprocal rank fusion: / each document scores one over, sixty plus its rank, / in each list.", "Fuse the two lists with reciprocal rank fusion: each document scores 1 / (60 + rank) in each list.", hold=1.5)
l(1, "Then a cross encoder reads the question with each top result, / and reorders them. / More precise, but slower.", "Then a cross-encoder reads the question with each top result, and reorders them. More precise, but slower.", hold=1)




l(2, "B M twenty five in brief. / It scores documents by the query words they contain.", "BM25 in brief. It scores documents by the query words they contain.")
l(2, "Rare words count more: / a part number like X J two twenty B, / far more than a common word, like, the.", "Rare words count more (IDF): a part number like \"XJ-220B\", far more than \"the\".", hold=0.5)
l(2, "Repeats help, but saturate, / set by k one. / And b normalises for length: / zero, no penalty, / one, full.",
  "Repeats help, but saturate (set by k1). And b normalises for length: b = 0, no penalty; b = 1, full.", hold=0.5)
l(2, "So for part numbers, / start with keyword search, / inside a hybrid.", hold=0.5)

l(3, "Fuse by rank. / Add B M twenty five's fifteen to cosine's zero point eight, / and the bigger scale wins.",
  "Fuse by rank. Add BM25's 15 to cosine's 0.8, and the bigger scale wins.", hold=0.3)
l(3, "Reciprocal rank fusion adds one over, sixty plus rank, / from each list.", "Reciprocal rank fusion adds 1 / (k + rank) from each list, with k = 60.", hold=0.3)
l(3, "Lists a b c, and c a d. / A: one over sixty one, plus one over sixty two. / C: one over sixty three, plus one over sixty one.",
  "Lists [a, b, c] and [c, a, d]. a = 1/61 + 1/62. c = 1/63 + 1/61. b = 1/62.", hold=0.5)
l(3, "Near the top of both beats first in one. / Weights scale a list, repeats count once, ties go to the smaller I D, / and a bigger k flattens the ranks.",
  "Near the top of both beats first in one. Weights scale a list; repeats count once; ties → smaller ID; bigger k flattens.", hold=0.3)

l(4, "Bi encoders and cross encoders. / A bi encoder embeds the query and documents separately: / precomputed, / indexed, / and quick.",
  "Bi- and cross-encoders. A bi-encoder embeds the query and documents separately: precomputed, indexed, fast.", hold=0.5)
l(4, "A cross encoder reads the query and one document together: / more accurate, / but nothing is precomputed.", "A cross-encoder reads the query and one document together: more accurate, but nothing is precomputed.", hold=0.5)
l(4, "A million documents would mean a million passes per query, / so it only reranks a shortlist.", hold=0.5)

l(5, "The pipeline's shape. / Hybrid search fetches fifty to a hundred candidates.", "The pipeline's shape. Hybrid search fetches 50–100 candidates.", hold=0.5)
l(5, "The cross encoder reranks them, / and the top five to ten go into the prompt.", "The cross-encoder reranks them, and the top 5–10 go into the prompt.", hold=0.5)
l(5, "Measure recall after each stage, / so you know which one lost the answer.", hold=0.5)

l(6, "Recap. / Keywords for exact terms, / vectors for paraphrases.", "Recap. Keywords (BM25) for exact terms, vectors for paraphrases.")
l(6, "Fuse ranks, not scores. / Rerank a shortlist with a cross encoder.", "Fuse ranks, not scores. Rerank a shortlist with a cross-encoder.")
l(6, "Measure every stage. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Measure every stage. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
