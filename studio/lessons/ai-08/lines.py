# Lesson video ai-08 · RAG. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eight. / Retrieval augmented generation.", "Lesson 8: RAG (retrieval-augmented generation).")
l(0, "In this lesson: / retrieve, then answer, / building the prompt, / citations and updates, / debugging retrieval, / and rewriting the query.",
  "In this lesson: retrieve then answer, building the prompt, citations and updates, debugging retrieval, and rewriting the query.")

# beat 1: the film's scene 8, narration verbatim
l(1, "Retrieval augmented generation, / or rag. / The model has never seen your company's documents.", "Retrieval-augmented generation, or RAG. The model has never seen your company's documents.")
l(1, "So embed the question, / and retrieve the top k chunks: / say, the top five.", "So embed the question, and retrieve the top k chunks: say, the top 5.", hold=1.5)
l(1, "Put them in the prompt, / and ask the model to answer only from them, / citing each source.", hold=1.5)
l(1, "Grounded answers make things up less often. / But if retrieval misses, / the answer misses too.", hold=0.5)


l(2, "Build the prompt. / Rank chunks by score, / ties to the smaller I D. / Skip repeated text, / and take the top k.",
  "Build the prompt. Rank chunks by score, ties to the smaller ID. Skip repeated text, and take the top k.", hold=0.5)
l(2, "For the refund window, with k two: / chunk one, at zero point eight two, / and chunk three, at zero point seven seven. / Shipping is left out.",
  "For the refund window, with k = 2: c1 (0.82) and c3 (0.77). Shipping is left out.", hold=0.5)
l(2, "Number them, with sources, / and add lines while they fit the character budget. / Stop at the first that doesn't.",
  "Number them [1], [2] with sources, and add lines while they fit the character budget. Stop at the first that doesn't.", hold=0.5)
l(2, "On top: / answer only from these sources, / cite them, / and if they don't answer, say you don't know. / Nothing retrieved? / Sources: none.",
  "On top: answer only from these sources, cite them, and if they don't answer, say you don't know. Nothing retrieved? Sources: (none).", hold=0.5)

l(3, "Citations and updates. / Numbered sources let the answer cite them, / and the app link each one.", "Citations and updates. Numbered sources let the answer cite [1], and the app link each one.")
l(3, "So users, / and automated checks, / can verify each claim against its chunk.", hold=0.5)
l(3, "When the handbook changes, / re index only the changed chunks. / Rag suits changing facts, and cited answers. / Fine tuning suits behaviour and format.",
  "Handbook changed? Re-index only the changed chunks. RAG: changing facts, cited answers. Fine-tuning: behaviour, format.", hold=0.5)

l(4, "Debug retrieval first. / A confident, wrong answer, / and the right document exists.")
l(4, "Log the retrieved chunks. / Was the right one there? / If not, the model never saw it.", hold=0.5)
l(4, "A bigger k adds tokens, cost, and distraction. / Retrieve more, / rerank, / and keep the best few.", hold=0.5)

l(5, "Rewrite the query. / After a question about the Pro plan: / what about its price?", "Rewrite the query. After a question about the Pro plan: \"What about its price?\"")
l(5, "Retrieval sees only that. / Its, means nothing there, / so nothing useful comes back.", "Retrieval sees only that. \"its\" means nothing there, so nothing useful comes back.", hold=0.5)
l(5, "Rewrite it from the history first: / what is the price of the Pro plan? / Expanding abbreviations helps too.",
  "Rewrite it from the history first: \"What is the price of the Pro plan?\" Expanding abbreviations helps too.", hold=1)

l(6, "Recap. / Rank, remove duplicates, take the top k, / number them, / and fit the budget.", "Recap. Rank, dedupe, take k, number, and fit the budget.")
l(6, "Cite the sources, / and say, I don't know, when they're silent.", "Cite the sources, and say \"I don't know\" when they're silent.")
l(6, "Check retrieval first, / and make follow ups self contained. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Check retrieval first, and make follow-ups self-contained. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
