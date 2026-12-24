# Lesson video ai-10 · Evaluating RAG. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson ten. / Evaluating rag.", "Lesson 10: Evaluating RAG.")
l(0, "In this lesson: / two halves, scored, / recall, M R R, and hit rate, / faithful and correct, / the test set, / and checking the judge.",
  "In this lesson: two halves scored, recall, MRR and hit rate, faithful and correct, the test set, and checking the judge.")

# beat 1: the film's scene 10, narration verbatim
l(1, "Evaluating rag. / Build a fixed test set: / questions, and the chunks that answer them.", "Evaluating RAG. Build a fixed test set: questions, and the chunks that answer them.")
l(1, "Retrieval: / recall at five. / Of the three right chunks, two made the top five. / That's sixty seven percent.", "Retrieval: recall@5. Of the 3 right chunks, 2 made the top 5. That's 67%.", hold=1)
l(1, "Generation: / faithfulness. / Is every claim in the answer supported by a source?", hold=1.5)
l(1, "Score the two halves separately, / so you know which one to fix.")


l(2, "Recall, M R R, and hit rate. / Cut each result list to its top k first.", "Recall, MRR and hit rate. Cut each result list to its top k first.")
l(2, "Recall: / the share of relevant I Ds found, / each counted once. / Reciprocal rank: / one over the first relevant position, / or zero. / Hit: / one, if anything relevant made it.",
  "Recall: share of relevant IDs found. Reciprocal rank: 1 / first relevant position (or 0). Hit: 1 if any relevant made it.", hold=0.3)
l(2, "First relevant at rank four? / Zero point two five.", "First relevant at rank 4? 0.25.", hold=0.3)
l(2, "Query one finds b at rank two. / Query two finds nothing. / Averages: / recall zero point five, / M R R zero point two five, / hit rate zero point five.",
  "Query 1 finds b at rank 2. Query 2 finds nothing. Averages: recall 0.5, MRR 0.25, hit rate 0.5.", hold=0.3)
l(2, "Skip queries with no relevant I Ds. / If none remain, report zeros.", "Skip queries with no relevant IDs. If none remain, report zeros.", hold=0.3)

l(3, "Faithful, and correct. / Faithfulness: / is every claim supported by the sources?", "Faithful and correct. Faithfulness: is every claim supported by the sources?")
l(3, "Correctness: / does it match the reference? / Citation accuracy: / does each cited source back its claim?", hold=0.3)
l(3, "Recall at five, zero point nine five, / but faithfulness, zero point six? / The evidence arrives, / and the model strays. / Fix the prompt or the model, / not retrieval.",
  "recall@5 0.95, but faithfulness 0.6? The evidence arrives, and the model strays. Fix the prompt or the model, not retrieval.", hold=0.3)

l(4, "Build the test set. / Real user questions, / with their relevant chunk I Ds, / and reference answers.", "Build the test set. Real user questions, with their relevant chunk IDs and reference answers.")
l(4, "Mix one chunk, / two chunk, / ambiguous, / and unanswerable questions, / where the right reply is, I don't know.",
  "Mix one-chunk, two-chunk, ambiguous and unanswerable questions, where the right reply is \"I don't know\".", hold=0.3)
l(4, "Freeze and version it, / run it on every change, / and gate releases: / say, recall at five may not drop more than two points.",
  "Freeze and version it, run it on every change, and gate releases: e.g. recall@5 may not drop more than 0.02.", hold=0.3)

l(5, "Check the judge. / A model can grade faithfulness at scale, / but it's a model too.", "Check the judge. A model can grade faithfulness at scale (LLM-as-judge), but it's a model too.")
l(5, "Have people label fifty answers. / Agreement on forty six is ninety two percent. / Re check whenever the judge changes.", "Have people label 50 answers. Agreement on 46 is 92%. Re-check whenever the judge changes.", hold=0.5)

l(6, "Recap. / Score retrieval and generation separately.")
l(6, "Recall, M R R, and hit rate on the top k. / Faithfulness on the answer.", "recall, MRR and hit rate on the top k. Faithfulness on the answer.")
l(6, "A frozen set, / and a judge checked against people. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "A frozen set, and a judge checked against people. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
