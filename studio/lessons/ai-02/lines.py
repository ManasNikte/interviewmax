# Lesson video ai-02 · Sampling. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson two. / Sampling.", "Lesson 2: Sampling.")
l(0, "In this lesson: / picking the next token, / softmax by hand, / temperature, / top k and top p, / and stops and settings.",
  "In this lesson: picking the next token, softmax by hand, temperature, top-k and top-p, and stops and settings.")

# beat 1: the film's scene 2, narration verbatim
l(1, "Sampling. / For the next token, the model gives every token in its vocabulary a score, / called a logit.", hold=0.5)
l(1, "Softmax turns the scores into probabilities. / After, the cat sat on the: / mat, fifty four percent. / Sofa, twenty four.", "Softmax turns the scores into probabilities. After \"the cat sat on the\": mat 54%, sofa 24%.", hold=0.5)
l(1, "Temperature reshapes them. / Low makes the top choice dominate. / High flattens the odds.", hold=1.5)
l(1, "Top p keeps the smallest set that adds up to, say, ninety percent, / then draws one, weighted by probability. / So the same prompt can give different answers.", "Top-p keeps the smallest set that adds up to, say, 90%, then draws one, weighted by probability. So the same prompt can give different answers.", hold=1)



l(2, "Softmax by hand. / Take logits two and one.", "Softmax by hand. Take logits 2 and 1.")
l(2, "E to each: / about seven point four, and two point seven. / Divide by their sum: / seventy three, and twenty seven percent.",
  "e to each: about 7.39 and 2.72. Divide by their sum: 73% and 27%.", hold=1)
l(2, "In code, subtract the max first: / zero and minus one. / Same answer, / but a logit of a thousand can't overflow.",
  "In code, subtract the max first: [0, −1]. Same answer, but a logit of 1,000 can't overflow.", hold=1)

l(3, "Temperature divides the logits. / At zero point five, / two and one become four and two: / the top token goes from seventy three to eighty eight percent.",
  "Temperature divides the logits. At T = 0.5, [2, 1] → [4, 2]: the top token goes from 73% to 88%.", hold=0.5)
l(3, "At two, / the odds flatten: / sixty two, thirty eight.", "At T = 2, the odds flatten: 62% / 38%.", hold=0.5)
l(3, "At zero, it's greedy: / the largest logit, / lowest index on a tie.", "At T = 0, it's greedy: the largest logit (argmax), lowest index on a tie.", hold=0.5)
l(3, "Even then, / hosted models can vary slightly between runs.", "Even then, hosted models can vary slightly between runs (batching, floating point).", hold=0.5)

l(4, "Top k keeps a fixed number. / With k equals two, / a sure model keeps junk, / and an unsure one loses options.",
  "Top-k keeps a fixed number. With k = 2, a sure model keeps junk, and an unsure one loses options.", hold=0.5)
l(4, "Top p keeps the smallest set that reaches p. / At zero point nine: / one token when sure, / four when unsure.",
  "Top-p keeps the smallest set that reaches p. At 0.9: 1 token when sure, 4 when unsure.", hold=1)
l(4, "Sort, / add until you reach p, / then divide by the kept sum.", "Sort, add until you reach p (keep the token that crosses it), then divide by the kept sum.", hold=1)

l(5, "Stops and settings. / A reply cut off mid sentence? / The finish reason says length: / it hit max tokens.",
  "Stops and settings. A reply cut off mid-sentence? The finish reason says \"length\": it hit max_tokens.", hold=0.5)
l(5, "A stop sequence ends it early, / at a chosen string.", hold=0.5)
l(5, "Extraction and sequel: / temperature near zero, and validate. / Support replies: low. / Taglines: higher. / The more a wrong token costs, / the less randomness.",
  "SQL and extraction: T near 0, then validate. Support: low. Taglines: higher. Costlier wrong tokens → less randomness.", hold=1)

l(6, "Recap. / Softmax: / subtract the max, / exponentiate, / divide by the sum.")
l(6, "Temperature divides the logits. / Top p keeps the smallest set that reaches p.", "Temperature divides the logits. Top-p keeps the smallest set that reaches p.")
l(6, "Cut off means max tokens. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Cut off means max_tokens. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
