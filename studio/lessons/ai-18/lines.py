# Lesson video ai-18 · Fine-tuning. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eighteen. / Fine tuning.", "Lesson 18: Fine-tuning.")
l(0, "In this lesson: / when to fine tune, / behaviour, not facts, / counting Lora parameters, / and adapters and evaluation.",
  "In this lesson: when to fine-tune, behaviour not facts, counting LoRA parameters, and adapters and evaluation.", hold=1)

# beat 1 = the film's scene 18, lines copied verbatim
l(1, "Fine tuning. / Try prompting first, / and rag when the model needs your facts.", "Fine-tuning. Try prompting first, and RAG when the model needs your facts.", hold=0.5)
l(1, "Fine tune for a consistent style, format, or narrow skill, / when you have many good examples.", "Fine-tune for a consistent style, format, or narrow skill, when you have many good examples.")
l(1, "Supervised fine tuning trains on pairs: / an input, and the ideal output.", "Supervised fine-tuning (SFT) trains on pairs: an input, and the ideal output.", hold=1.5)
l(1, "Lora freezes the original weights, / and trains two small adapter matrices beside them, / often under one percent as many parameters.", "LoRA freezes the original weights, and trains two small adapter matrices beside them, often under 1% as many parameters.", hold=1.5)

l(2, "Fine tuning changes behaviour: / format, tone, style, / or a narrow task.", "Fine-tuning changes behaviour: format, tone, style, or a narrow task.")
l(2, "It's a poor way to add facts that change. / Prices that change every week / belong in retrieval, or a tool, / looked up when the question comes in.",
  "A poor way to add changing facts: weekly prices belong in retrieval or a tool, looked up at question time.", hold=0.4)
l(2, "It pays off with thousands of consistent examples / of a format prompting can't hit reliably, / or for shorter prompts, / or a smaller model.",

  "Worth it with thousands of consistent examples of a format prompting misses, or for shorter prompts or a smaller model.", hold=0.4)
l(2, "Supervised fine tuning learns from pairs. / Preference methods, like D P O, / learn from comparisons: / this answer is better than that one.",
  "SFT learns from pairs. Preference methods (DPO, RLHF) learn from comparisons: this answer beats that one.", hold=0.4)

l(3, "Counting Lora parameters. / W stays frozen. / Lora learns an update: / B times A.", "Counting LoRA parameters. W stays frozen. LoRA learns an update: ΔW = B·A.", hold=0.4)
l(3, "A is r by d in. / B is d out by r. / So each adapted matrix adds r, times, d in plus d out.",
  "A is r × d_in. B is d_out × r. So each adapted matrix adds r × (d_in + d_out).", hold=0.4)
l(3, "Four thousand ninety six square, at rank eight, / adds sixty five thousand five hundred thirty six. / The full matrix has sixteen point eight million.",
  "4096 × 4096 at rank 8: 8 × (4096 + 4096) = 65,536. The full matrix has 16.8 million.", hold=0.4)
l(3, "For a model, add up one layer's matrices, / times the layers. / The total counts every matrix, / adapted or not.",
  "For a model: sum the matrices in one layer, times the layers. The total counts every matrix, adapted or not.", hold=0.4)
l(3, "B starts at zero, / so B times A starts at zero, / and training begins exactly at the base model.", "B starts at zero, so B·A starts at zero, and training begins exactly at the base model.", hold=0.4)

l(4, "Adapters are small files. / Swap one in per task, / or merge it into the weights for serving.", hold=0.4)
l(4, "Before training, / measure the prompted baseline / on a held out eval set.", "Before training, measure the prompted baseline on a held-out eval set.", hold=0.4)
l(4, "After, compare on the same set. / Watch for overfitting: / great on the training examples, / worse on new ones.", hold=0.4)
l(4, "And check general ability, / which a narrow fine tune can erode.", "And check general ability, which a narrow fine-tune can erode.", hold=0.4)

l(5, "Recap. / Prompt first, / retrieve the facts, / and fine tune for behaviour, / with many consistent examples.",
  "Recap. Prompt first, retrieve the facts, and fine-tune for behaviour, with many consistent examples.")
l(5, "Lora freezes W, / and trains r, times, d in plus d out, per matrix.", "LoRA freezes W, and trains r × (d_in + d_out) per matrix.")
l(5, "Compare against the prompted baseline, on held out cases. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Compare against the prompted baseline, on held-out cases. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
