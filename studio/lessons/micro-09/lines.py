# Lesson video micro-09 · Circuit breaker. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nine. / Circuit breaker.", "Lesson 9: Circuit breaker.")
l(0, "In this lesson: / the three states, / why failing fast matters, / the state machine step by step, / and tuning and fallbacks.", hold=1)

# beat 1: the film's scene 9, lines verbatim
l(1, "Circuit breaker. / When a dependency is failing, stop hammering it.")
l(1, "Closed: calls flow normally. / After too many failures, the breaker trips open.", hold=1)
l(1, "Open: calls fail fast, / or return a fallback, with no waiting.", hold=1)
l(1, "After a cool down, half open: / let a trial call through. / Success closes it again.")

l(2, "Why fail fast? / Say fraud check hangs for thirty seconds under load.", "Why fail fast? Say fraud check hangs for 30 seconds under load.")
l(2, "Every checkout call waits, holding a thread. / Soon every thread is stuck, / and checkout is down too: / a cascading failure.", hold=1)
l(2, "An open breaker answers at once, / so threads stay free, / and fraud check gets room to recover.", hold=0.5)
l(2, "Bulkheads help too: / give each dependency its own small pool, / so one bad dependency can only use up its share.", hold=1)

l(3, "The state machine, step by step. / Threshold three, cool down ten seconds.", "The state machine, step by step. threshold = 3, cooldown = 10 s.")
l(3, "Failures at one, two and three seconds. / A success would reset the count, / but three in a row trips it open.", "Failures at t = 1, 2 and 3. A success would reset the count, but three in a row trips it open.", hold=0.5)
l(3, "At five, calls are rejected, / and results recorded while open are ignored.", "At t = 5, calls are rejected, and results recorded while open are ignored.")
l(3, "At twelve, only nine seconds have passed: still open. / At thirteen, it is ten: / half open, and one trial call is allowed.", "At t = 12, only 9 s have passed: still open. At t = 13, it is 10: half-open, and one trial call is allowed.", hold=0.5)
l(3, "A second call at thirteen is refused. / The trial succeeds at fourteen, and it closes. / A failure would have opened it again.", "A second call at t = 13 is refused. The trial succeeds at t = 14, and it closes. A failure would have reopened it.", hold=1)

l(4, "Tuning. / One failure out of two calls is fifty percent, / but it is just noise.", "Tuning. One failure out of two calls is 50%, but it is just noise.")
l(4, "Require a minimum number of calls, say twenty, / before you judge the failure rate.", "Require a minimum number of calls, say 20, before you judge the failure rate.", hold=0.5)
l(4, "Pair the breaker with a fallback. / Recommendations open? / Serve popular items from a cache.", hold=0.5)
l(4, "For fraud check, the business decides: / allow small orders, / and hold large ones for manual review.", hold=0.5)
l(4, "Alert on every state change. / Resilience four j, Polly and Envoy implement all of this.", "Alert on every state change. Resilience4j, Polly and Envoy implement all of this.")

l(5, "Recap. / Closed counts failures, / open fails fast, / half open lets one trial decide.", "Recap. Closed counts failures, open fails fast, half-open lets one trial decide.")
l(5, "Failing fast keeps threads free and stops cascades.")
l(5, "Trip on a rate over a minimum volume, / and always have a fallback.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
