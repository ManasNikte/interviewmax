# Lesson video ai-12 · AI agents. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twelve. / AI agents.", "Lesson 12: AI agents.")
l(0, "In this lesson: / the agent loop, / when to stop, / errors as observations, / and when not to use an agent.", hold=0.6)

# beat 1 = the film's scene 12, lines copied verbatim
l(1, "AI agents. / An agent is a loop. / The model decides the next step.", "AI agents. An agent is a loop. The model decides the next step.")
l(1, "It acts with a tool, / observes the result, / and decides again.", hold=4)
l(1, "It stops when the goal is met, / or when it hits its step budget, / say ten steps.", "It stops when the goal is met, or when it hits its step budget, say 10 steps.", hold=1)
l(1, "Loops handle open ended tasks. / But every step costs time and money, / and early mistakes compound.", "Loops handle open-ended tasks. But every step costs time and money, and early mistakes compound.")

l(2, "When to stop. / Stop on a final answer, / when the step budget, the token budget, or the time runs out, / or on an error you can't recover from.",
  "When to stop: a final answer; the step budget, token budget or time runs out; or an error you can't recover from.", hold=0.5)
l(2, "Budget three. / Search a, b, and c, use all three steps. / Before step four, the check stops the run: / budget exceeded.",
  "Budget 3: search a, b, c uses all 3 steps. Before step 4, the check stops the run: budget_exceeded.", hold=0.7)
l(2, "Check the budget before each decision, / so a budget of zero never calls the model.", hold=0.5)
l(2, "Watch for repeats. / The same search, with the same query, twice in a row? / Stop, as loop detected, without running it. / That step still counts.",
  "Watch for repeats. Same search, same query, twice in a row? Stop: loop_detected, without running it. That step still counts.", hold=0.7)
l(2, "But A, then B, then A again, is not a repeat: / only the step just before is compared.", "But A, B, A is not a repeat: only the step just before is compared.", hold=0.5)

l(3, "Tool errors are observations, not crashes. / Say a search times out.", hold=0.5)
l(3, "Don't crash, / and don't pretend it found nothing. / Append, error, timeout, / so the model can retry, / switch tools, / or explain.",
  "Don't crash, and don't pretend it found nothing. Append \"error: timeout\", so the model can retry, switch tools, or explain.", hold=0.7)
l(3, "An unknown tool, / or an input with no result, / also becomes an error string, / and the loop goes on.", hold=0.7)
l(3, "These actions and observations are the agent's working memory. / Log each step: / decision, input, output, and tokens, / so failures can be replayed.",
  "Actions + observations = the agent's working memory. Log each step: decision, input, output, tokens, to replay failures.", hold=0.7)

l(4, "Agent, or workflow? / A support bot always does three steps: / classify the ticket, / fetch the order, / draft a reply.",
  "Agent, or workflow? A support bot always does three steps: classify the ticket, fetch the order, draft a reply.", hold=0.7)
l(4, "The steps are known, / so plain code runs them in order. / That's a workflow: / cheaper, faster, and predictable.", hold=0.7)
l(4, "Workflows can also route to a branch, / or run steps in parallel.", hold=0.7)
l(4, "Use an agent only when the path truly varies, / like an open research question.", hold=0.7)

l(5, "Recap. / An agent decides, acts, and observes, in a loop.")
l(5, "Bound it with budgets, timeouts, and repeat checks, / and check the budget first.")
l(5, "Errors become observations. / Log every step. / If the steps are known, use a workflow. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Errors become observations. Log every step. Steps known? Use a workflow. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
