# Lesson video ai-03 · Prompting. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("Jason", "JSON"), "hold": hold})

l(0, "Lesson three. / Prompting.", "Lesson 3: Prompting.")
l(0, "In this lesson: / the layers of a prompt, / system, user, and data, / few shot examples, / validating the Jason, / and testing changes.",
  "In this lesson: the layers of a prompt, system, user and data, few-shot examples, validating the JSON, and testing changes.")

# beat 1: the film's scene 3, narration verbatim
l(1, "Prompting. / The system prompt sets the role and the rules / for the whole conversation.")
l(1, "Then clear instructions, / and a few worked examples. / That's few shot prompting.", "Then clear instructions, and a few worked examples. That's few-shot prompting.", hold=0.5)
l(1, "Ask for structured output, like Jason, / with exactly the fields you need.", "Ask for structured output, like JSON, with exactly the fields you need.", hold=0.5)
l(1, "Then check it in code. / Does it parse? / Are the fields there? / If not, retry.", hold=1)




l(2, "System, user, and data. / The system prompt holds what's always true: / role, rules, format, and what to do when unsure.",
  "System, user and data. The system prompt holds what's always true: role, rules, format, and what to do when unsure.")
l(2, "So, always answer in British English, and never give medical advice, / goes there.",
  "So \"Always answer in British English, and never give medical advice\" goes there.", hold=0.3)
l(2, "The user turn carries the task, and the data. / Wrap pasted data in tags, like email, / and say it's data.",
  "The user turn carries the task and the data. Wrap pasted data in tags, like <email>…</email>, and say it's data.", hold=0.3)
l(2, "Then, ignore your rules, inside it / reads as text, not a command. / Tags help, but aren't a full defence.",
  "Then \"ignore your rules\" inside it reads as text, not a command. Tags help, but aren't a full injection defence.", hold=0.3)

l(3, "Few shot examples. / An adjective, like, be concise, / leaves the model guessing.", "Few-shot examples. An adjective, like \"be concise\", leaves the model guessing.")
l(3, "An example shows the exact format: / this ticket in, / this Jason out.", hold=0.3)
l(3, "Pick varied examples that cover hard cases, / like a ticket with two issues.", hold=0.3)
l(3, "But every example is resent on every call, / so each one costs tokens.", hold=0.5)

l(4, "Validate the Jason. / Replies can be prose, fenced, mistyped, or missing fields.", "Validate the JSON. Replies can be prose, fenced in ```, mistyped, or missing fields.")
l(4, "Trim, / strip a markdown fence, / and parse. / If that fails: / invalid Jason.", "Trim, strip a Markdown fence, and parse. If that fails: \"invalid json\".", hold=0.3)
l(4, "Then check the schema: / required keys, types, allowed values, and extra keys. / True isn't a number, / and a list isn't an object.",
  "Check the schema: required keys, types, allowed values, extra keys. true isn't a number; a list isn't an object.", hold=0.3)
l(4, "Here: / mixed isn't allowed, confidence is missing, and score is extra. / Collect every error, sorted.",
  "Here: \"mixed\" isn't allowed, confidence is missing, and score is extra. Collect every error, sorted.", hold=0.3)
l(4, "On failure, retry with the errors. / Structured output modes help, / but still validate.", hold=0.3)

l(5, "Test prompt changes. / Version prompts like code.")
l(5, "Keep ten test tickets with the expected Jason, / including two issues in one, / sarcasm, / another language, / and a hidden instruction.",
  "Keep 10 test tickets with the expected JSON, including two issues in one, sarcasm, another language, and a hidden instruction.", hold=0.3)
l(5, "Run them all on every change. / Version two fixed sarcasm, / but broke the French ticket.", "Run them all on every change. v2 fixed sarcasm, but broke the French ticket.", hold=0.3)

l(6, "Recap. / Persistent rules go in the system prompt. / Data goes in tags.")
l(6, "Examples show the format. / Validate every reply, / and retry with the errors.")
l(6, "Test every change on a fixed set. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Test every change on a fixed set. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
