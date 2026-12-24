# Lesson video prod-20 · Monitoring. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twenty. / Monitoring.", "Lesson 20: Monitoring.")
l(0, "In this lesson: / the signals, / which one to reach for, / percentiles, / the error budget, / and burn rate alerts.",
  "In this lesson: the signals, which one to reach for, percentiles, the error budget, and burn-rate alerts.")

# beat 1: the film's scene 20, lines verbatim
l(1, "Monitoring. / Metrics are numbers over time, / logs are events, / traces follow one request.", hold=0.5)
l(1, "Watch the four golden signals: / latency, traffic, errors, and saturation.", hold=0.5)
l(1, "An S L O of ninety nine point nine percent over thirty days / leaves an error budget of about forty three minutes.", "An SLO of 99.9% over 30 days leaves an error budget of about 43 minutes.", hold=1)
l(1, "Page on symptoms users feel, / like errors and slow responses, / not on a busy C P U.", "Page on symptoms users feel, like errors and slow responses, not on a busy CPU.", hold=1)

l(2, "Metrics tell you something is wrong. / Logs say what exactly happened. / Traces show where in the call chain the time went.", hold=1)
l(2, "Never put a user I D in a metric label. / Each value makes a new time series, / and cardinality explodes. / User I Ds belong in logs and traces.", "No user ID in a metric label: each value is a new time series, and cardinality explodes. User IDs go in logs and traces.", hold=1)

l(3, "Average latency is a hundred and twenty milliseconds, / yet users complain.", "Average latency is 120 ms, yet users complain.", hold=0.5)
l(3, "Look at the ninety ninth percentile: four seconds. / One request in a hundred is very slow, / and over a session, many users hit one.", "Look at p99: 4 seconds. 1 request in 100 is very slow, and over a session, many users hit one.", hold=1.5)

l(4, "An S L I is good events over valid events. / The error budget is one minus the S L O.", "An SLI is good events / valid events. The error budget is 1 − SLO.", hold=0.5)
l(4, "Zero point one percent of thirty days / is forty three point two minutes.", "0.1% of 30 days (43,200 minutes) is 43.2 minutes.", hold=1)
l(4, "In requests: eleven hours of ten thousand allow a hundred and ten errors. / Two hundred fifty happened: / the budget is spent, so reliability beats features.", "In requests: 11 hours × 10,000 allow 110 errors. 250 happened: the budget is spent, so reliability beats features.", hold=1)

l(5, "Burn rate is the error ratio over the allowance. / At one, the budget lasts exactly the window.", hold=0.5)
l(5, "The last hour: two hundred errors in ten thousand. / Two percent over zero point one percent: / a burn rate of twenty.", "The last hour: 200 errors in 10,000. 2% / 0.1% = a burn rate of 20.", hold=1)
l(5, "Page if the one hour burn is at least fourteen point four, / or the six hour burn at least six. / A ticket if the seventy two hour burn is at least one.", "Page if burn1h ≥ 14.4, or burn6h ≥ 6. A ticket if burn72h ≥ 1. Otherwise: none.", hold=1)
l(5, "Every page needs an action, and a runbook.", hold=1)

l(6, "Recap. / Metrics, logs and traces each answer a different question. / Keep labels bounded.")
l(6, "Read percentiles, not averages, / and spend the error budget on purpose.")
l(6, "Page on fast burns users feel. / Now: the quiz, the exercises, the assignment, and the code problem.", "Page on fast burns users feel. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
