# Lesson video apis-07 · Idempotency. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seven. / Idempotency.", "Lesson 7: Idempotency.")
l(0, "In this lesson: / safe retries, / why timeouts are ambiguous, / the key store, / and two retries at once.",
  "In this lesson: safe retries, why timeouts are ambiguous, the key store, and two retries at once.", hold=0.5)

# beat 1: the film's scene 7, lines verbatim
l(1, "Idempotency. / Networks fail, so clients retry. / Is that safe?", hold=0.5)
l(1, "An idempotent call has the same effect / whether it runs once or five times. / Get, put and delete are.", "An idempotent call has the same effect whether it runs once or five times. GET, PUT and DELETE are.", hold=1)
l(1, "Post is not. / Retry a payment, / and you might charge the customer twice.", "POST is not. Retry a payment, and you might charge the customer twice.", hold=1.5)
l(1, "So send an idempotency key. / The server sees the same key, / and returns the first result instead.", hold=1.5)

l(2, "Why retry at all? / Because a timeout is ambiguous.", hold=0.3)
l(2, "Maybe the request was lost on the way. / Or maybe it was processed, / and only the response was lost. / The client can't tell which.",
  "Maybe the request was lost on the way. Or maybe it was processed, and only the response was lost. The client can't tell which.", hold=1)
l(2, "So every write must be safe to send again.", hold=0.5)
l(2, "Watch relative updates. / Patch with increment adds one each time: / five, six, seven. / Patch with value five / leaves five, however often it runs.",
  'Watch relative updates. PATCH {"op": "increment"} adds 1 each time: 5 → 6 → 7. PATCH {"value": 5} leaves 5, however often it runs.', hold=1)

l(3, "The key store. / The client makes one random U U I D per operation, / and reuses it on every retry of that operation.",
  "The key store. The client makes one random UUID per operation, and reuses it on every retry of that operation.", hold=0.5)
l(3, "Not a timestamp: / two clients can collide. / Not the server's request I D: / it changes every attempt.",
  "Not a timestamp: two clients can collide. Not the server's request id: it changes every attempt.", hold=0.5)
l(3, "The server stores the key, / the payload, / and the response, / for a time to live, / often twenty four hours.",
  "The server stores key → (payload, response) for a time-to-live, often 24 hours.", hold=1)
l(3, "Same key, same payload: / replay the stored answer. / Same key, different payload: / a client bug. / Reply four twenty two, / and create nothing.",
  "Same key, same payload: replay the stored answer. Same key, different payload: a client bug. Reply 422, and create nothing.", hold=1)
l(3, "After the time to live, / the key is forgotten, / and the next request creates something new.", "After the TTL the key is forgotten, and the next request creates something new.", hold=1)

l(4, "Two retries at once. / Both copies arrive together, / on different servers.", "Two retries at once. Both copies arrive together, on different servers.", hold=0.5)
l(4, "If each one checks, / then charges, / both see no key, / and both charge.", "If each one checks, then charges, both see no key, and both charge.", hold=1)
l(4, "Claim the key first, atomically: / insert it under a unique index. / One insert wins. / The other waits, / then replays the winner's answer.",
  "Claim the key first, atomically: insert it under a unique index. One insert wins. The other waits, then replays the winner's answer.", hold=1)
l(4, "And save the key and the charge in one transaction, / so a crash can't leave a charge without its record.",
  "And save the key and the charge in one transaction, so a crash can't leave a charge without its record.", hold=1)

l(5, "Recap. / Idempotent means the same server state, / however many times it runs.", "Recap. Idempotent means the same server state, however many times it runs.")
l(5, "Timeouts are ambiguous, / so retry with the same key, / and the server replays the first answer.", "Timeouts are ambiguous, so retry with the same key, and the server replays the first answer.")
l(5, "Same key, different payload: / four twenty two. / Claim keys atomically. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Same key, different payload: 422. Claim keys atomically. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
