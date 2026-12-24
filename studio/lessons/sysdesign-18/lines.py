# Lesson video sysdesign-18 · Latency vs throughput. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eighteen. / Latency versus throughput.", "Lesson 18: Latency vs throughput.")
l(0, "In this lesson: / the two numbers, / percentiles by rank, / Little's law and load, / and how fan-out finds the tail.",
  "In this lesson: the two numbers, percentiles by rank, Little's law and load, and how fan-out finds the tail.", hold=1)

# beat 1: the film's latency scene, its four lines verbatim
l(1, "Latency versus throughput. / Latency is the time for one request.")
l(1, "Throughput is how many requests per second.", hold=1)
l(1, "Look at percentiles, not averages. / P fifty is typical. / P ninety nine is your slowest one percent.", "Look at percentiles, not averages. p50 is typical. p99 is your slowest 1%.", hold=1)
l(1, "Batching raises throughput, / but each request waits longer.")

l(2, "Percentiles, by nearest rank. / Ten requests: / ten, twenty, thirty, and so on up to ninety milliseconds, / and one that takes a thousand.",
  "Percentiles, by nearest rank. Ten requests: 10, 20, 30 … up to 90 ms, and one that takes 1000 ms.", hold=0.5)
l(2, "Sort them. / The p-th percentile is the value at rank p times n over a hundred, / rounded up.",
  "Sort them. The p-th percentile is the value at rank p × n / 100, rounded up.", hold=0.5)
l(2, "P fifty is rank five: fifty milliseconds. / P ninety is rank nine: ninety. / P ninety nine rounds up to rank ten: a thousand.",
  "p50 is rank 5: 50 ms. p90 is rank 9: 90 ms. p99 rounds up to rank 10: 1000 ms.", hold=0.5)
l(2, "The mean is a hundred forty five. / No real request took that long, / and it hides the slow one.", "The mean is 145 ms. No real request took that long, and it hides the slow one.", hold=0.5)
l(2, "So report p fifty, p ninety five, p ninety nine, / and the max.", "So report p50, p95, p99, and the max.", hold=0.5)

l(3, "Little's law. / Requests in flight equal the arrival rate, / times the time each one spends inside.",
  "Little's law: in-flight requests L = arrival rate λ × time inside W.", hold=0.5)
l(3, "Two thousand requests a second, / at fifty milliseconds each: / a hundred in flight, on average.", "2,000 requests a second × 0.05 s each = 100 in flight, on average.", hold=1)
l(3, "That is how many threads, or connections, you need to hold them.", hold=0.5)
l(3, "Now load it up. / Past about seventy or eighty percent utilisation, / requests start to queue, / and latency climbs steeply.",
  "Now load it up. Past about 70–80% utilisation, requests start to queue, and latency climbs steeply.", hold=1.5)

l(4, "Fan-out. / One page calls a hundred backends in parallel, / and waits for the slowest.", hold=0.5)
l(4, "Each backend is slow just one percent of the time.", "Each backend is slow just 1% of the time.", hold=0.5)
l(4, "The chance all hundred are fast: / point nine nine to the power of a hundred, / about thirty seven percent.",
  "The chance all hundred are fast: 0.99¹⁰⁰ ≈ 37%.", hold=1)
l(4, "So about sixty three percent of pages are slow. / Fan-out turns a rare tail into the common case.", "So about 63% of pages are slow. Fan-out turns a rare tail into the common case.", hold=1)
l(4, "Fixes: tight timeouts, / hedged requests to a second replica, / and fewer calls per page. / Each costs extra load, or complexity.",
  "Fixes: tight timeouts, hedged requests to a second replica, fewer calls per page. Each costs extra load or complexity.", hold=0.5)

l(5, "Recap. / Latency is one request's time. / Throughput is requests per second.")
l(5, "Read the tail: / p ninety nine by nearest rank, not the mean.", "Read the tail: p99 by nearest rank, not the mean.")
l(5, "In flight equals rate times latency, / and queues explode near full utilisation.")
l(5, "Fan-out makes the tail common. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Fan-out makes the tail common. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
