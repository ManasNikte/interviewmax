# Lesson video ai-17 · Evals. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seventeen. / Evals.", "Lesson 17: Evals.")
l(0, "In this lesson: / test sets and checks, / scoring each case, / finding regressions, / and judges and clean test sets.", hold=0.6)

# beat 1 = the film's scene 17, lines copied verbatim
l(1, "Evals. / You changed a prompt. / Did it get better, / or did something else break?")
l(1, "Keep a test set of real inputs. / Use exact checks where you can: / valid Jason, the right label, the right number.", "Keep a test set of real inputs. Use exact checks where you can: valid JSON, the right label, the right number.", hold=1)
l(1, "For open ended answers, / grade against a rubric, / by people, or by a model acting as judge.", "For open-ended answers, grade against a rubric, by people, or by a model acting as judge (LLM-as-judge).", hold=1)
l(1, "Run the evals on every change, like unit tests, / to catch regressions.", hold=2)

l(2, "Scoring each case. / First normalise: / lowercase, trim, / and collapse runs of spaces.", hold=0.5)
l(2, "Output equals the expected answer? / Score one. / Paris, with stray spaces, still matches.", hold=0.7)

l(2, "With no exact answer, use a simple rubric: / the fraction of must include phrases found. / Thirty days, yes. / Receipt, no. / One half.",
  "No exact answer? A simple rubric: the fraction of mustInclude phrases found. \"30 days\" yes, \"receipt\" no: 0.5.", hold=0.7)
l(2, "A must not include phrase, / like guaranteed, / vetoes the case to zero.", "A mustNotInclude phrase, like \"guaranteed\", vetoes the case to 0.", hold=0.7)
l(2, "The run's score is the weighted mean: / one, plus a half, over two, / is zero point seven five.", "The run's score is the weighted mean: (1 + 0.5) / 2 = 0.75.", hold=0.7)

l(3, "Finding regressions. / You change the prompt, / and the average stays at zero point eight.", "Finding regressions. You change the prompt, and the average stays at 0.8.", hold=0.5)
l(3, "Look case by case. / Case three fell from one to zero. / Case four rose from zero to one. / The average hid both.", hold=0.7)
l(3, "A regression is any case that scores lower than in the last run. / List them by I D.", "A regression is any case that scores lower than in the last run. List them by id.", hold=0.7)
l(3, "Weights matter too. / A weight two case passes, / a weight one case fails: / two thirds.", "Weights matter too. A weight-2 case passes, a weight-1 case fails: 2/3.", hold=0.7)
l(3, "Ship only with no regressions on the cases that matter.", hold=0.7)

l(4, "For open ended answers, / a model can judge, / with care.", "For open-ended answers, a model can judge, with care.")
l(4, "Give it the rubric, / and ask for its reason before the score.", hold=0.5)
l(4, "Judges have biases: / they favour the answer shown first, / and longer answers. / Check their grades against people's.", hold=0.7)
l(4, "Start with twenty to fifty real cases, / including known failures and edge cases. / Every production bug becomes a new case.",
  "Start with 20 to 50 real cases, including known failures and edge cases. Every production bug becomes a new case.", hold=0.7)
l(4, "And keep eval cases out of the prompt and the few shot examples, / or the score measures copying.",
  "Keep eval cases out of the prompt and few-shot examples, or the score measures copying.", hold=0.7)

l(5, "Recap. / A fixed set of real cases, / run on every change.")
l(5, "Exact checks first, / then rubrics, / then a judge you've checked against people.")
l(5, "Compare case by case, / and ship without regressions. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Compare case by case, and ship without regressions. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
