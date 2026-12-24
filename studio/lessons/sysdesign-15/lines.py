# Lesson video sysdesign-15 · Rate limiting. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fifteen. / Rate limiting.", "Lesson 15: Rate limiting.")
l(0, "In this lesson: / the token bucket, / burst and refill, / windows and their edges, / and limits across servers.",
  "In this lesson: the token bucket, burst and refill, windows and their edges, and limits across servers.", hold=0.5)

# beat 1: the film's rate-limiting scene, its four lines verbatim
l(1, "Rate limiting. / One client is flooding your A P I.", "Rate limiting. One client is flooding your API.")
l(1, "Token bucket: / tokens drip in at a steady rate. / Each request spends one.", hold=1)
l(1, "Bucket empty? / The request is rejected, / with error four twenty nine.", "Bucket empty? The request is rejected, with error 429.", hold=1.5)
l(1, "Across many servers, / the counters must live in shared state, like Reddis.", "Across many servers, the counters must live in shared state, like Redis.")

l(2, "Burst and refill: / capacity is the burst; / refill is the steady rate.")
l(2, "Capacity two, / refill one a second. / A new client starts full.", "Capacity 2, refill 1 a second. A new client starts full.")
l(2, "Three requests at time zero: / two pass, / the third gets four twenty nine.", "Three requests at t = 0: two pass, the third gets 429.", hold=0.5)
l(2, "At nine nine nine milliseconds, / point nine nine nine of a token. / Not enough.", "At 999 ms: 0.999 of a token. Not enough.", hold=0.5)
l(2, "At one thousand, / a whole token. / It passes.", "At 1000 ms, a whole token. It passes.", hold=0.5)
l(2, "No timer: / on each request, add elapsed time times rate, / cap at capacity, / and spend one if you can.")
l(2, "So a bucket of ten, idle for a minute, / allows ten at once, / never sixty.", "So a bucket of 10, idle for a minute, allows 10 at once, never 60.")

l(3, "Fixed windows. / Count requests per minute, / and reset the count when the minute turns.")
l(3, "The limit is one hundred. / A client sends a hundred at zero fifty nine, / and a hundred more at one oh oh.",
  "The limit is 100. A client sends 100 at 0:59, and 100 more at 1:00.", hold=0.5)
l(3, "Each window says fine. / But that is two hundred requests in two seconds.", "Each window says fine. But that is 200 requests in 2 seconds.", hold=0.5)
l(3, "A sliding window counts the last sixty seconds from now, / so the second hundred is rejected.", "A sliding window counts the last 60 seconds from now, so the second 100 is rejected.", hold=0.5)
l(3, "A leaky bucket goes further: / it lets requests out at one steady rate, / and smooths every burst.")

l(4, "Reject with four twenty nine and retry after. / A five hundred invites retries, and more overload.",
  "Reject with 429 and Retry-After. A 500 invites retries, and more overload.")
l(4, "Key it by A P I key, user, or I P, / and check it early, at the gateway.", "Key it by API key, user or IP, and check it early, at the gateway.")
l(4, "Twenty gateways share one limit of a thousand a second. / Alone, they would allow twenty thousand.",
  "20 gateways share one limit of 1,000 a second. Alone, they would allow 20,000.")
l(4, "So keep one counter per key and window in Reddis, / updated atomically: / increment and expire, or a Lua script.",
  "So keep one counter per key and window in Redis, updated atomically: INCR + EXPIRE, or a Lua script.", hold=0.5)
l(4, "Or give each node fifty a second: / simpler, less precise. / And decide in advance: if Reddis is down, fail open, or closed.",
  "Or give each node 50 a second: simpler, less precise. And decide: if Redis is down, fail open or closed?", hold=0.5)

l(5, "Recap. / Capacity sets the burst, / refill sets the rate, / and idle time buys only one burst.")
l(5, "Fixed windows allow double at the edges. / Sliding windows and buckets do not.")
l(5, "Answer four twenty nine with retry after, / and count atomically across nodes.", "Answer 429 with Retry-After, and count atomically across nodes.")
l(5, "Limit early, at the edge. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Limit early, at the edge. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
