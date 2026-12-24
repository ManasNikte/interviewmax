# Lesson video prod-03 · API integration. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson three. / A P I integration.", "Lesson 3: API integration.")
l(0, "In this lesson: / timeouts, retries and keys, / what to retry, / backoff with jitter, / and why retries multiply.", hold=1)

# beat 1 = the film's scene 3, lines verbatim
l(1, "Calling another A P I. / Assume it will be slow, or fail.", "Calling another API. Assume it will be slow, or fail.")
l(1, "Set a timeout, say two seconds, / so slow calls can't pile up.", "Set a timeout, say 2 seconds, so slow calls can't pile up.", hold=0.5)
l(1, "Retry with exponential backoff, / one, two, four seconds, / plus random jitter.", "Retry with exponential backoff, 1, 2, 4 seconds, plus random jitter.", hold=0.5)
l(1, "For payments, send an idempotency key. / A repeated request is charged once.", hold=1)

l(2, "What to retry. / Only what might pass next time: / a timeout, four twenty nine, / or a five oh two, three, or four.", "What to retry: only what might pass next time. Timeout, 408, 429, 500, 502, 503, 504.")
l(2, "Four hundred, four oh four, or four twenty two / will fail the same way again. / Stop right away.", "400, 401, 404, 422 fail the same way again. Stop right away.", hold=0.5)
l(2, "Is repeating safe? / Get, put and delete are. / A post is not, / unless it carries an idempotency key.", "Is repeating safe? GET, HEAD, PUT, DELETE, OPTIONS are. A POST is not, unless it carries an idempotency key.", hold=0.5)
l(2, "A keyless post that timed out may already have charged the card. / Stop. / Only a four twenty nine means nothing was done.", "A keyless POST that timed out may already have charged the card: stop. Only a 429 means nothing was done.", hold=1)
l(2, "And if the server sends retry after, / wait that long.", "And if the server sends Retry-After, wait that long.", hold=0.5)

l(3, "Backoff with jitter. / Retry number r waits up to base times two to the r, / but never more than the cap.", "Backoff with jitter. Retry r waits up to min(cap, base × 2^r).")
l(3, "With a base of a hundred milliseconds, and a cap of two seconds: / one hundred, two hundred, four hundred, eight hundred, sixteen hundred, / then two thousand.", "Base 100 ms, cap 2 s: 100, 200, 400, 800, 1600, then 2000 ms.", hold=0.5)
l(3, "Full jitter picks a random point below that ceiling. / Jitter one half on the second retry waits one hundred.", "Full jitter picks a random point below that ceiling: floor(0.5 × 200) = 100 ms on the second retry.", hold=1)
l(3, "Without jitter, / clients that failed together retry together, / in waves. / Jitter spreads them out.", hold=1)

l(4, "Retries multiply. / You call B, B calls C, / and each layer tries three times.", hold=0.5)
l(4, "When C is down, / one user request becomes nine calls at C. / Add a third retrying layer, and it's twenty seven.", "When C is down, one user request becomes 9 calls at C. Add a third retrying layer: 27.", hold=1)
l(4, "So retry at one layer, / cap the attempts, / and set a deadline for the whole call.", hold=0.5)
l(4, "A circuit breaker stops calling a dependency that keeps failing, / then tests it again later.", hold=1)

l(5, "Recap. / Always set timeouts. / Many clients wait forever by default.", "Recap. Always set timeouts. Many clients wait forever by default.")
l(5, "Retry transient failures only, / and only when repeating is safe, or keyed.")
l(5, "Back off exponentially, capped, with full jitter, / and honour retry after.", "Back off exponentially, capped, with full jitter, and honour Retry-After.")
l(5, "Retry in one layer. / Now: the quiz, the exercises, the assignment, and the code problem.", "Retry in one layer. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
