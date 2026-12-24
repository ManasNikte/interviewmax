# Lesson video apis-17 · Rate limiting and throttling. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seventeen. / Rate limiting.", "Lesson 17: Rate limiting and throttling.")
l(0, "In this lesson: / a budget per client, / the fixed window's edge, / the sliding log, / the token bucket, / and many servers.",
  "In this lesson: a budget per client, the fixed window's edge, the sliding log, the token bucket, and many servers.")

# beat 1 = the film's scene 17, narration verbatim
l(1, "Rate limiting. / One client can flood a server / and ruin it for everyone.", hold=0.5)
l(1, "So each client gets a budget, / say a hundred requests a minute, / like a turnstile.", "So each client gets a budget, say 100 requests a minute, like a turnstile.", hold=1.5)
l(1, "Go over, and you get four twenty nine, too many requests, / with a retry after header.", "Go over, and you get 429 Too Many Requests, with a Retry-After header.", hold=1.5)
l(1, "Good clients wait, / and back off a little more each time.")

l(2, "The fixed window's edge. / Count requests per clock minute, then reset. / It's one cheap counter per client.", "The fixed window's edge. Count requests per clock minute, then reset. It's one cheap counter per client.", hold=0.5)
l(2, "But a hundred requests at zero fifty nine, / and a hundred more at one o'clock, / is two hundred in two seconds.", "But 100 requests at 0:59, and 100 more at 1:00, is 200 in 2 seconds.", hold=1)
l(2, "A sliding window always looks at the last sixty seconds, / so it catches that.", "A sliding window always looks at the last 60 seconds, so it catches that.", hold=1)

l(3, "The sliding log keeps each client's accepted timestamps. / Limit three per ten seconds: / zero, one, and two are allowed.", "The sliding log keeps each client's accepted timestamps. Limit 3 per 10 s: t=0, 1 and 2 are allowed.", hold=0.5)
l(3, "At three, the window is full. / Reject, with retry after seven: / when the oldest, zero, leaves. / Rejections aren't recorded.", "At t=3 the window is full: 429, Retry-After 7, when the oldest (0) leaves. Rejections aren't recorded.", hold=1)
l(3, "At ten, drop timestamps at or before ten minus ten. / Zero is gone, so ten is allowed.", "At t=10, drop timestamps ≤ 10 − 10. 0 is gone, so t=10 is allowed.", hold=0.5)
l(3, "It's exact, / but costs one timestamp per request, / and each client has its own log.", "It's exact, but costs one timestamp per request, and each client has its own log.", hold=0.5)

l(4, "The token bucket, / the most common choice. / It holds up to ten tokens, / and gains one every second.", "The token bucket, the most common choice. It holds up to 10 tokens (capacity), and gains 1 every second (rate).", hold=0.5)
l(4, "Each request spends one. / A burst of ten goes straight through, / then one per second.", "Each request spends one. A burst of 10 goes straight through, then 1 per second.", hold=1)
l(4, "Capacity is the burst. / Refill rate is the average.", "Capacity is the burst. Refill rate is the average.", hold=0.5)

l(5, "Many servers. / Twenty instances, / each allowing a hundred a minute in memory, / let one client make two thousand.", "Many servers. 20 instances, each allowing 100/min in memory, let one client make 2,000.", hold=0.5)
l(5, "So share counters in a store like Redis, / updated by an atomic script. / And decide: if it's down, / fail open, or closed?", "So share counters in a store like Redis, updated by an atomic script. If it's down: fail open, or closed?", hold=0.5)
l(5, "Key limits by A P I key, user, or I P, / tighter on expensive search, / and send rate limit headers.", "Key limits by API key, user or IP, tighter on expensive search, and send RateLimit-* headers.", hold=0.5)
l(5, "Clients back off with random jitter, / so they don't all retry at once.", "Clients back off with random jitter, so they don't all retry at once.", hold=1)

l(6, "Recap. / Fixed windows allow double bursts at the edge. / Sliding logs are exact: / retry after is oldest plus window minus now.", "Recap. Fixed windows allow double bursts at the edge. Sliding logs are exact: Retry-After = oldest + window − now.")
l(6, "Token buckets allow bursts at an average rate. / Share counters, answer four twenty nine, / and back off with jitter.", "Token buckets allow bursts at an average rate. Share counters, answer 429, and back off with jitter.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
