# Lesson video micro-10 · Retries, timeouts, backoff. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson ten. / Retries, timeouts and backoff.", "Lesson 10: Retries, timeouts, backoff.")
l(0, "In this lesson: / when to retry, / capped backoff with full jitter, / retry storms, / and idempotency keys.", hold=1)

# beat 1: the film's scene 10, lines verbatim
l(1, "Retries, timeouts and backoff. / Networks fail briefly, so retry, but carefully.")
l(1, "Always set a timeout. / A call that never returns ties up threads forever.")
l(1, "Back off exponentially: / wait one, two, four, eight, / plus random jitter so clients don't retry in lockstep.", "Back off exponentially: wait 1, 2, 4, 8, plus random jitter so clients don't retry in lockstep.", hold=1)
l(1, "Only retry idempotent calls. / Retrying a payment could charge twice.")

l(2, "Capped backoff with full jitter. / Base one hundred milliseconds, factor two, cap one thousand.", "Capped backoff with full jitter. base = 100 ms, factor = 2, cap = 1000 ms.")
l(2, "The ceilings: / one hundred, two hundred, four hundred, eight hundred, / then sixteen hundred, capped to one thousand.", "Ceilings: 100, 200, 400, 800, then 1600, capped to 1000.", hold=0.5)
l(2, "Full jitter waits a random fraction of each ceiling. / With fractions a half, a quarter, one, a tenth and nine tenths, / the waits are fifty, fifty, four hundred, eighty and nine hundred.", "Full jitter: wait = ceiling × random fraction. Fractions 0.5, 0.25, 1, 0.1, 0.9 → waits 50, 50, 400, 80, 900.", hold=1)
l(2, "Cap first, then apply the jitter.")
l(2, "A retry budget ends the schedule. / With one thousand milliseconds to spend, / the nine hundred doesn't fit, / so you stop after eighty.", "Budget 1000 ms: 50 + 50 + 400 + 80 = 580; adding 900 would exceed it, so you stop after 80.", hold=1)

l(3, "Retry storms. / Three services in a chain, / each making up to four attempts.", hold=0.5)
l(3, "Attempts multiply: / four, times four, times four. / One user request can become sixty four calls on the deepest service.", "Attempts multiply: 4 × 4 × 4. One user request can become 64 calls on the deepest service.", hold=1)
l(3, "So retry at one layer only, / and keep retries under a budget, / say ten percent of requests.", "So retry at one layer only, and keep retries under a budget, say 10% of requests.", hold=0.5)
l(3, "A four two nine, or five oh three, with retry after thirty, / means wait at least thirty seconds: / the server is shedding load.", "A 429 or 503 with Retry-After: 30 means wait at least 30 seconds: the server is shedding load.", hold=1)

l(4, "Safe to retry? / Get slash orders slash forty two is idempotent: / repeating it changes nothing.", "Safe to retry? GET /orders/42 is idempotent: repeating it changes nothing.")
l(4, "Post slash charge is not. / If the response is lost and you retry, / the customer pays twice.", "POST /charge is not. If the response is lost and you retry, the customer pays twice.", hold=1)
l(4, "So send an idempotency key. / The provider stores it with the result, / and a retry with the same key gets the same answer.", hold=1)
l(4, "Give each attempt a timeout, / and the whole operation a deadline / that bounds every attempt and wait.", hold=0.5)

l(5, "Recap. / Wait the capped ceiling times a jitter fraction, / and stop when the budget runs out.")
l(5, "Retries multiply across layers: / retry in one place, and honour retry after.", "Retries multiply across layers: retry in one place, and honour Retry-After.")
l(5, "Retry only idempotent calls, / or use idempotency keys.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
