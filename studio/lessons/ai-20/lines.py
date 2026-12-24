# Lesson video ai-20 · Shipping an AI feature. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twenty. / Shipping an AI feature.", "Lesson 20: Shipping an AI feature.")
l(0, "In this lesson: / running in production, / a fallback chain, / tracing and quality signals, / and rolling out safely.", hold=0.6)

# beat 1 = the film's scene 20, lines copied verbatim
l(1, "Shipping an AI feature. / Log and trace every call: / the prompt, the model, tokens, latency, and tool calls.", "Shipping an AI feature. Log and trace every call: the prompt, the model, tokens, latency, and tool calls.", hold=1)
l(1, "Set timeouts, and a fallback: / a retry, a backup model, / or an honest, I can't help with that.", "Set timeouts, and a fallback: a retry, a backup model, or an honest \"I can't help with that\".", hold=1.5)
l(1, "Where mistakes are costly, like a large refund, / a person reviews it before it goes out.", hold=1.5)
l(1, "Then watch quality over time, / with sampled reviews and user feedback. / Inputs drift, and models change.", hold=1)

l(2, "A fallback chain: / providers in order, / each with a timeout, / inside one deadline.", hold=0.5)
l(2, "Deadline: four thousand milliseconds. / The primary gets two thousand, / but needs five thousand today, / so it times out.",
  "Deadline 4,000 ms. The primary gets 2,000 but needs 5,000 today, so it times out at 2,000.", hold=0.7)
l(2, "The smaller model answers in three hundred. / Done, at two thousand three hundred.", "The smaller model answers in 300 ms. Done, at 2,300 ms.", hold=0.7)
l(2, "No attempt waits past the deadline: / its limit is the smaller of its timeout, / and the time left.", hold=0.7)
l(2, "Each retry first waits a backoff. / An error at fifty, / a hundred of backoff, / then success in four hundred: / five hundred fifty.",
  "Retries wait a backoff first: error at 50 ms, 100 ms of backoff, success in 400 ms: 550 ms.", hold=0.7)
l(2, "If all fail, / serve a canned answer, / and record it.", "If all fail, serve a canned (non-AI) answer, and record the event.", hold=0.7)

l(3, "Trace every request: / prompt version, model, retrieved chunk I Ds, / tool calls, tokens, latency, cost, / and the outcome.",
  "Trace every request: prompt version, model, retrieved chunk ids, tool calls, tokens, latency, cost, outcome.", hold=0.7)
l(3, "Then a bad answer can be replayed, / and a quality change traced to a release.", hold=0.7)
l(3, "Uptime can be perfect while answers get worse. / Watch quality: / thumbs down, edits, escalations, / sampled reviews, judge scores.",
  "Uptime can be perfect while answers get worse. Watch quality: thumbs-down, edits, escalations, reviews, judge scores.", hold=0.7)

l(3, "Alert when they drop, / not only when servers go down.", hold=0.7)

l(4, "Roll out behind a feature flag. / Start with a small share of users, / and ramp up while the metrics hold.", hold=0.7)
l(4, "Keep the previous prompt and model ready. / Rolling back is flipping the flag, / not a code deploy.", hold=0.7)
l(4, "For costly mistakes, like legal summaries, / label it as A I, / and have a person review it, / until the measured error rate is acceptable.",
  "For costly mistakes, like legal summaries: label it as AI, and a person reviews it until the error rate is acceptable.", hold=0.7)
l(4, "And every production failure / becomes a new eval case.", hold=0.7)

l(5, "Recap. / Every call gets a timeout, / and a fallback inside one deadline.")
l(5, "Trace everything, / and monitor quality, not just uptime.")
l(5, "Flag, ramp, keep a rollback ready, / and turn failures into evals. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Flag, ramp, keep a rollback ready, turn failures into evals. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
