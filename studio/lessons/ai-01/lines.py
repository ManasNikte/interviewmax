# Lesson video ai-01 · How an LLM works. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson one. / How a language model works.", "Lesson 1: How an LLM works.")
l(0, "In this lesson: / one token at a time, / tokens, not words, / prefill, then decode, / no memory, / and confidently wrong.",
  "In this lesson: one token at a time, tokens not words, prefill then decode, no memory, and confidently wrong.")

# beat 1: the film's scene 1, narration verbatim
l(1, "How a language model works. / First, text is split into tokens: / words, and pieces of words.")
l(1, "The model reads every token so far, / and predicts the next one. / It adds it, and repeats.", hold=2)
l(1, "One token at a time. / In English, a token is roughly four characters.", "One token at a time. In English, a token is roughly 4 characters.", hold=0.5)
l(1, "Prompt and answer must fit in the context window. / Past that limit, / something has to be cut, / often the oldest text.", hold=1)

l(2, "Tokens, not words. / Text is split into pieces from a learned vocabulary, / each with an I D.",
  "Tokens, not words. Text is split into pieces from a learned vocabulary (e.g. BPE), each with an ID.")
l(2, "The rule: / take the longest piece that matches. / Unbelievable becomes un, believ, able: / zero, one, two.",
  "The rule: take the longest piece that matches. \"unbelievable\" → un · believ · able = [0, 1, 2].", hold=0.5)
l(2, "No match? / Emit minus one, / and move on one character.", "No match? Emit -1 (unknown), and move on one character.", hold=0.5)
l(2, "Limits and prices count tokens. / Code, numbers, and other languages use more per word, / so count with the real tokenizer.",
  "Limits and prices count tokens. Code, numbers and other languages use more per word: count with the real tokenizer.", hold=0.5)

l(3, "Prefill, then decode. / The whole prompt is read in one parallel pass.")
l(3, "But each output token needs its own pass, / so output length drives latency.", hold=1)
l(3, "It stops at an end token, / or at max tokens.", "It stops at an end token, or at max_tokens.", hold=0.3)
l(3, "Inside each pass, / every token attends to every earlier one. / Double the length, / and that work roughly quadruples.",
  "Inside each pass, every token attends to every earlier one (self-attention). Double the length: that work roughly quadruples.", hold=1)

l(4, "No memory between calls. / The weights never change while you chat.")
l(4, "It seems to remember / because your app resends the conversation, / every turn.", hold=0.5)
l(4, "So the window must hold the system prompt, / history, / documents, / and room for the answer.", hold=0.5)
l(4, "When it overflows, / summarise or drop the oldest turns.", hold=1)

l(5, "Trained to sound right. / Pre training predicts the next token, / over huge amounts of text.", "Trained to sound right. Pre-training predicts the next token, over huge amounts of text.")
l(5, "Instruction and preference tuning, like R L H F, / teach it to follow instructions.", "Instruction and preference tuning (like RLHF) teach it to follow instructions.", hold=0.5)
l(5, "But plausible isn't true. / It can state a false fact, fluently.", hold=1)
l(5, "Lower temperature won't fix that. / Retrieval, tools, and checks in code reduce it.", hold=1)

l(6, "Recap. / One token per pass, / counted in tokens, / not characters.")
l(6, "No memory: / resend what it needs, / within the window.")
l(6, "Plausible isn't true: / ground it, and check it. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Plausible isn't true: ground it and check it. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
