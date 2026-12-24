# Lesson video sysdesign-20 · Observability. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twenty. / Observability.", "Lesson 20: Observability.")
l(0, "In this lesson: / the three signals, / what to measure, / S L Os and error budgets, / and alert rules.",
  "In this lesson: the three signals, what to measure, SLOs and error budgets, and alert rules.", hold=0.5)

# beat 1: the film's observability scene, its four lines verbatim
l(1, "Observability. / Something is slow, and you need to know where.")
l(1, "Logs say what happened. / Metrics say how much. / Traces follow one request across every service.", hold=1.5)
l(1, "Alerts wake someone up / when a metric crosses a line.", hold=1)
l(1, "The cost: / storage, / and noise. / Alert on symptoms users feel.")

l(2, "What to measure. / For every service, R E D: / rate, errors, duration.", "What to measure. For every service, RED: rate, errors, duration.")
l(2, "For every resource, like a disk, U S E: / utilisation, saturation, and errors.", "For every resource, like a disk, USE: utilisation, saturation, and errors.")
l(2, "Keep metric labels small: route, status code. / Never a user I D: / each new value is a new time series.",
  "Keep metric labels small: route, status code. Never a user ID: each new value is a new time series.", hold=0.5)
l(2, "Put user I Ds in logs and traces. / A trace has a timed span per hop, / so you see which service is slow.",
  "Put user IDs in logs and traces. A trace has a timed span per hop, so you see which service is slow.")
l(2, "Tag every log line with the trace I D, / to jump from the slow span to its logs.", "Tag every log line with the trace ID, to jump from the slow span to its logs.")

l(3, "S L I, S L O, error budget. / The S L I is what you measure: / say, requests served OK in under three hundred milliseconds.",
  "SLI, SLO, error budget. The SLI is what you measure: say, requests served OK in under 300 ms.")
l(3, "The S L O is the target: / ninety nine point nine percent, over thirty days.", "The SLO is the target: 99.9%, over 30 days.", hold=0.5)
l(3, "The error budget is the rest, point one percent: / about forty three minutes of full outage in thirty days.",
  "The error budget is the rest, 0.1%: 30 × 1,440 min × 0.001 ≈ 43 minutes of full outage.", hold=0.5)
l(3, "Budget left? Ship features. / Budget spent? / Slow down, and fix reliability first.", hold=0.5)

l(4, "Alert on symptoms users feel, like checkout errors above two percent, / not on one host's C P U.", "Alert on symptoms users feel, like checkout errors above 2%, not on one host's CPU.")
l(4, "Average the last few samples, / and fire only after several breaches in a row: / the for clause.",
  "Average the last few samples, and fire only after several breaches in a row: the 'for' clause.")
l(4, "Window two, / threshold five, / for two. / The values: one, nine, nine, nine, one, one.", "window = 2, threshold = 5, for = 2. Values: 1, 9, 9, 9, 1, 1.", hold=0.5)
l(4, "At time one, the average is five: / not above. / At time two, nine: / breaching, so pending. / At time three, a second breach: / firing.",
  "t = 1: average 5, not above. t = 2: 9, breaching → pending. t = 3: second breach → FIRING.", hold=0.5)
l(4, "At time four, nine and one average five. / The streak resets, / and the alert resolves.", "t = 4: (9 + 1) / 2 = 5. The streak resets, and the alert RESOLVES.", hold=0.5)
l(4, "A single spike never fires, / and every page needs a clear action.")

l(5, "Recap. / R E D for services, U S E for resources, / and no user I Ds in metric labels.", "Recap. RED for services, USE for resources, and no user IDs in metric labels.")
l(5, "Traces find the slow hop. / Logs, tagged with the trace I D, say why.", "Traces find the slow hop. Logs, tagged with the trace ID, say why.")
l(5, "An S L O leaves an error budget. / Alert on symptoms, over a window, with a for clause.", "An SLO leaves an error budget. Alert on symptoms, over a window, with a 'for' clause.")
l(5, "That completes the course. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "That completes the course. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
