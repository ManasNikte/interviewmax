# Lesson video ai-19 · Cost and latency. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nineteen. / Cost and latency.", "Lesson 19: Cost and latency.")
l(0, "In this lesson: / where the money goes, / the cost formula and caching, / latency, / and cost per solved task.", hold=0.6)

# beat 1 = the film's scene 19, lines copied verbatim
l(1, "Cost and latency. / You pay per token, in and out, / and output tokens usually cost more.")
l(1, "Two thousand tokens in, / five hundred out, / a million requests a day: / two and a half billion tokens.", "2,000 tokens in, 500 out, 1 million requests a day: 2.5 billion tokens.", hold=1)
l(1, "Stream the reply, so users see it start right away. / Cache a long prompt prefix that repeats.", hold=1.5)
l(1, "Send easy tasks to smaller models, / batch work that can wait, / and quantize models you host yourself.", hold=1.5)

l(2, "The cost formula. / Input tokens times the input price, / plus output tokens times the output price.", hold=0.5)
l(2, "With made up prices, / three dollars per million in, / fifteen out, / ten thousand in and five hundred out / cost three point seven five cents.",
  "Made-up prices: $3 per million in, $15 per million out. 10,000 in + 500 out = $0.0375.", hold=0.7)
l(2, "Now eight thousand input tokens hit the cache, / at thirty cents per million. / Only two thousand pay full price: / one point five nine cents.",
  "Now 8,000 input tokens hit the cache, at $0.30 per million. Only 2,000 pay full price: $0.0159.", hold=0.7)
l(2, "Caching saved two point one six cents. / A fifty percent batch discount / halves both.",
  "Caching saved $0.0216. A 50% batch discount halves both the cost and the saving.", hold=0.7)

l(2, "The cache needs an identical prefix. / Six thousand fixed tokens first, / the two hundred token question last. / Question first, and nothing is reused.",
  "The cache needs an identical prefix: 6,000 fixed tokens first, the 200-token question last. Question first: no reuse.", hold=0.7)

l(3, "Latency is time to first token, / queueing plus prefill, / then decoding, / one output token after another.", hold=0.7)
l(3, "Streaming shows words as soon as they exist. / It feels faster, / but the total time is the same.", hold=0.7)
l(3, "If answers take forever to start, / stream them, / and shrink the prompt to shorten prefill.", hold=0.7)

l(4, "Cheaper per solved task. / Route easy requests to a small model, / hard ones to a large one, / and check both with evals.",
  "Cheaper per solved task. Route easy requests to a small model, hard ones to a large one; check both with evals.", hold=0.7)
l(4, "A nightly job over a million documents can wait: / a discounted batch, and a small model.", hold=0.7)
l(4, "Self hosting? / Quantize to eight or four bits: / less memory, often faster, / some quality lost.", hold=0.7)
l(4, "And count cost per solved task, not per call. / A cheap model that fails, / and needs retries or a person's fix, / can cost more.",
  "Count cost per solved task, not per call: a cheap model that fails and needs retries or a person can cost more.", hold=0.7)

l(5, "Recap. / Cost is tokens times price, / with cheaper cached and batch tokens.")
l(5, "Static prompt first, so the cache hits. / Stream, so answers start sooner.")
l(5, "Route, batch, and quantize, / and judge by cost per solved task. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Route, batch, quantize, and judge by cost per solved task. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
