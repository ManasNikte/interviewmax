# Lesson video ai-04 · Embeddings. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson four. / Embeddings.", "Lesson 4: Embeddings.")
l(0, "In this lesson: / meaning as a vector, / cosine by hand, / normalising and top k, / one model, one space, / and where embeddings fail.",
  "In this lesson: meaning as a vector, cosine by hand, normalising and top-k, one model one space, and where embeddings fail.")

# beat 1: the film's scene 4, narration verbatim
l(1, "Embeddings. / A model turns text into a vector: / a list of numbers, often hundreds or thousands long.", hold=1)
l(1, "Texts with similar meaning land near each other. / Cat and kitten sit close. / Invoice sits far away.", hold=1)
l(1, "Closeness is measured by cosine similarity, / the angle between two vectors. / Near one means very similar. / Near zero, unrelated.", hold=1)



l(2, "Cosine by hand. / The dot product, / divided by both lengths.", "Cosine by hand. The dot product, divided by both lengths: a·b / (|a| × |b|).", hold=0.3)
l(2, "Query, one, zero. / A, one, zero: / same direction, one. / C, one, one: / forty five degrees, about zero point seven.",
  "Query [1, 0]. a = [1, 0]: same direction, 1. c = [1, 1]: 45°, about 0.707.", hold=0.3)
l(2, "B, zero, one: / a right angle, zero. / Opposite: / minus one.", "b = [0, 1]: a right angle, 0. Opposite: −1.", hold=0.3)
l(2, "Ten, zero, also scores one: / direction only. / An all zero vector scores zero.",
  "[10, 0] also scores 1: direction only. An all-zero vector scores 0 (never divide by zero).", hold=0.3)

l(3, "Normalise once. / Three, four has length five, / so store zero point six, zero point eight.", "Normalise once. [3, 4] has length 5, so store [0.6, 0.8].", hold=0.3)
l(3, "With every length one, / cosine is just the dot product, / which every vector index supports.", hold=0.3)
l(3, "Top k: / score all, / sort highest first, / ties to the smaller I D, / and keep k.", "Top-k: score all, sort highest first, ties to the smaller ID, and keep k.", hold=1)

l(4, "One model, one space. / Vectors from two different models can't be compared.", hold=0.3)
l(4, "So embed queries and documents with the same model. / Upgrade it, and re embed everything, / or run two indexes while you migrate.",
  "So embed queries and documents with the same model. Upgrade it, and re-embed everything, or run two indexes while you migrate.", hold=0.3)
l(4, "Some models want a prefix, like, query. / Follow their docs.", "Some models want a prefix, like \"query: \". Follow their docs.", hold=0.3)
l(4, "Dimensions run from hundreds to a few thousand. / A million vectors of one thousand twenty four floats / is about four gigabytes. / More is better, but bigger and slower.",
  "Dimensions: hundreds to a few thousand. 1M vectors × 1,024 floats × 4 bytes ≈ 4 GB. More: better, bigger, slower.", hold=0.3)

l(5, "Where embeddings fail. / Paraphrases still match: / how do I get my money back, / lands near, refund policy.",
  "Where embeddings fail. A paraphrase with no shared words still matches: \"How do I get my money back?\" lands near \"Refund policy\".", hold=0.3)
l(5, "But an exact code, like E one zero four seven, / returns similar, wrong errors.", "But an exact code, like E1047, returns similar, wrong errors.", hold=0.3)
l(5, "Keyword search, B M twenty five, finds it. / Combine both: / hybrid search.", "Keyword search (BM25) finds it. Combine both: hybrid search.", hold=0.3)
l(5, "Embeddings also power clustering, deduplication, and classification.", hold=0.3)

l(6, "Recap. / Cosine similarity: / the dot product, divided by the two lengths.", "Recap. Cosine similarity: the dot product, divided by the two lengths.")
l(6, "Normalise once. / Then score everything, sort it, and keep k.")
l(6, "One model per index. / Keywords for exact codes. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "One model per index. Keywords for exact codes. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
