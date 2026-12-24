# Lesson video prod-05 · Rate limiting in practice. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("Reddis", "Redis"), "hold": hold})

l(0, "Lesson five. / Rate limiting in practice.", "Lesson 5: Rate limiting in practice.")
l(0, "In this lesson: / the token bucket, / bucket math, step by step, / windows and keys, / and shared, atomic counters.", hold=1)

# beat 1 = the film's scene 5, lines verbatim
l(1, "Rate limiting. / One noisy client shouldn't starve everyone else.")
l(1, "A token bucket per key: / ten tokens, refilled at five per second. / Each request spends one.", "A token bucket per key: 10 tokens, refilled at 5 per second. Each request spends one.", hold=0.5)
l(1, "A burst drains it. / Then: four twenty nine, too many requests, / with retry after.", "A burst drains it. Then: 429 Too Many Requests, with Retry-After.", hold=1)
l(1, "With many servers, / keep the bucket in Reddis, / shared by all.", "With many servers, keep the bucket in Redis, shared by all.", hold=0.5)

l(2, "Bucket math. / Capacity three, / one new token every ten seconds.", "Bucket math. Capacity 3, one new token every 10 seconds.")
l(2, "Hits at zero, zero, and one: / two left, one left, none left.", "Hits at t = 0, 0, 1 → 200 with 2 left, 1 left, 0 left.", hold=0.5)
l(2, "At two, it's empty. / Four twenty nine, retry after eight: / the next token lands at ten.", "At t = 2 it's empty: 429, Retry-After 8. The next token lands at 10.", hold=1)
l(2, "Refill lazily, on each hit: / one token per whole interval since last, / capped at capacity.", "Refill lazily, on each hit: k = floor((t − last) / interval) tokens, capped at capacity.", hold=0.5)
l(2, "A full bucket stops earning, / so an idle hour can't bank more than three.", hold=1)

l(3, "Windows and keys. / A fixed window of a hundred per minute / resets on the minute.", "Windows and keys. A fixed window of 100 per minute resets on the minute.")
l(3, "So a client sends a hundred at zero fifty nine, / and a hundred more at one o'clock: / two hundred in two seconds.", "So a client sends 100 at 0:59, and 100 more at 1:00: 200 in two seconds.", hold=1)
l(3, "Sliding windows and token buckets smooth that edge.", hold=0.5)
l(3, "Then pick the key: / the customer's A P I key, / the user, against abuse, / or the I P, for anonymous traffic.", "Then pick the key: the customer's API key, the user (against abuse), or the IP for anonymous traffic.", hold=0.5)
l(3, "But a whole office behind one router shares one I P.", "But a whole office behind one NAT router shares one IP.", hold=0.5)

l(4, "Shared and atomic. / Four servers, each counting a hundred per minute in memory, / let a user through four hundred times.", "Shared and atomic. Four servers, each counting 100 per minute in memory, let a user through 400 times.", hold=0.5)
l(4, "So keep one counter per key, in Reddis. / But get, then set, from the app, races: / two requests both read one token, and both pass.", "Keep one counter per key in Redis. But GET-then-SET from the app races: two requests read 1 token; both pass.", hold=1)
l(4, "A Lua script, or incr with expire, / does the read and the write as one step.", "A Lua script, or INCR with EXPIRE, does the read and the write as one step.", hold=0.5)
l(4, "Decide in advance: / if Reddis is down, fail open, or fail closed? / And give expensive endpoints a tighter limit.", "Decide in advance: if Redis is down, fail open or fail closed? And give expensive endpoints a tighter limit.", hold=0.5)

l(5, "Recap. / Capacity is the burst. / The refill rate is the average.", "Recap. Capacity is the burst. The refill rate is the average.")
l(5, "Refill lazily, cap it, / and answer four twenty nine with retry after.", "Refill lazily, cap it, and answer 429 with Retry-After.")
l(5, "Fixed windows double at the edge. / Choose the key on purpose.")
l(5, "Share the counters, and update them atomically. / Now: the quiz, the exercises, the assignment, and the code problem.", "Share the counters, and update them atomically. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
