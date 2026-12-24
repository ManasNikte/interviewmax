# Lesson video ai-07 · Chunking. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seven. / Chunking.", "Lesson 7: Chunking.")
l(0, "In this lesson: / why we chunk, / size, step, and overlap, / splitting by structure, / self describing chunks, / and testing a size.",
  "In this lesson: why we chunk, size, step and overlap, splitting by structure, self-describing chunks, and testing a size.")

# beat 1: the film's scene 7, narration verbatim
l(1, "Chunking. / A whole manual is too big to embed as one vector, / so split it into chunks.", hold=0.5)
l(1, "Say five hundred tokens each, / with fifty tokens of overlap, / so an idea on a boundary isn't cut in half.", "Say 500 tokens each, with 50 tokens of overlap, so an idea on a boundary isn't cut in half.", hold=1.5)
l(1, "Small chunks match precisely, / but lose context.", hold=1)
l(1, "Large chunks keep context, / but blur the meaning, / and cost more tokens in the prompt.", hold=1)


l(2, "Size, step, and overlap. / Chunks start every size minus overlap words. / Two hundred, with fifty overlap: / a new chunk every hundred and fifty.",
  "Size, step and overlap. Chunks start every size − overlap words. 200 with 50 overlap: a new chunk every 150.", hold=0.5)
l(2, "Words a to g, / size three, / overlap one. / Starts at zero, two, and four: / a b c, / c d e, / e f g.",
  "Words a…g, size 3, overlap 1. Starts at 0, 2 and 4: \"a b c\", \"c d e\", \"e f g\".", hold=0.5)
l(2, "Stop after the chunk that reaches the last word, / and split on any whitespace.", hold=0.3)
l(2, "Ten to twenty percent overlap / keeps a boundary sentence whole.", "10–20% overlap keeps a boundary sentence whole.", hold=0.5)

l(3, "Split by structure. / Sections first, / then paragraphs, / then sentences. / Word counts only as a fallback.")
l(3, "Answers that span two paragraphs keep missing? / Keep the section together, / or add overlap.", hold=0.5)
l(3, "Never cut a table or a function in half. / Keep them whole, / or repeat the table's header.", hold=0.5)

l(4, "Self describing chunks. / A chunk says: / it must be renewed every twelve months. / What must?", "Self-describing chunks. A chunk says: \"It must be renewed every 12 months.\" What must?", hold=0.5)
l(4, "Prefix the title and heading path: / security policy, A P I keys. / Now it stands alone, / for the search and for the model.",
  "Prefix the title and heading path: \"Security policy > API keys\". Now it stands alone, for the search and for the model.", hold=0.5)
l(4, "Store the source and position too, / to cite it and update it.", hold=0.5)

l(5, "Test to pick a size. / A whole document as one chunk / is one blurry vector: / it matches many questions weakly, / and costs many tokens.", hold=0.5)
l(5, "Tiny chunks match precisely, / but lose context.", hold=0.3)
l(5, "So map real questions to the chunks that answer them. / Try two sizes, / and keep the one that brings those chunks back.", hold=1)

l(6, "Recap. / The step is size minus overlap. / Stop at the chunk that reaches the end.", "Recap. The step is size − overlap. Stop at the chunk that reaches the end.")
l(6, "Split on structure, / and label each chunk with its heading path.")
l(6, "Test sizes on real questions. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Test sizes on real questions. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
