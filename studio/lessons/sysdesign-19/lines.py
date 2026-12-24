# Lesson video sysdesign-19 · Back-of-the-envelope estimation. Scenes: 0 intro · 1-4 beats · 5 recap.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nineteen. / Back of the envelope estimation.", "Lesson 19: Back-of-the-envelope estimation.")
l(0, "In this lesson: / a worked estimate, / requests per second, / storage with replicas, / and the latency numbers to know.",
  "In this lesson: a worked estimate, requests per second, storage with replicas, and the latency numbers to know.", hold=1)

# beat 1: the film's estimation scene, its four lines verbatim
l(1, "Back of the envelope estimation. / State your assumptions, then multiply.")
l(1, "A U R L shortener: / one hundred million new links a month.", "A URL shortener: 100 million new links a month.", hold=0.5)
l(1, "Times twelve months, / times five years, / times five hundred bytes each.", "× 12 months × 5 years × 500 bytes each.", hold=1.5)
l(1, "About three terabytes. / And forty writes a second.", "About 3 TB. And about 40 writes a second.")

l(2, "Requests per second. / A day has eighty six thousand four hundred seconds. / Call it ten to the fifth.",
  "Requests per second. A day has 86,400 seconds. Call it 10⁵.", hold=0.5)
l(2, "So a million requests a day / is about twelve a second.", "So 1 million requests a day is about 12 a second.", hold=1)
l(2, "Ten million daily users, / ten requests each: / ten to the eighth a day, / about a thousand a second.",
  "10 million daily users × 10 requests = 10⁸ a day ≈ 1,000 a second.", hold=1)
l(2, "A hundred million users, posting twice a day: / about twenty three hundred writes a second. / At a hundred reads per write, / two hundred thirty thousand reads.",
  "100 million users posting twice a day: about 2,300 writes a second. At 100 reads per write, 230,000 reads a second.", hold=1)
l(2, "Traffic is not flat across the day. / Size for the peak: / often two to five times the average.", hold=1.5)

l(3, "Storage. / Writes per day, / times bytes each, / times days kept, / times copies.", "Storage = writes per day × bytes each × days kept × copies.", hold=0.5)
l(3, "A hundred million records a day, / a kilobyte each: / a hundred gigabytes a day.", "100 million records a day × 1 KB = 100 GB a day.", hold=1)
l(3, "Keep them five years, / about eighteen hundred days: / roughly a hundred eighty terabytes.", "Keep them 5 years (1,825 days): roughly 180 TB.", hold=1)
l(3, "With three replicas: / about five hundred fifty terabytes.", "With 3 replicas: about 550 TB.", hold=1.5)
l(3, "Carry the units through every step, / round to powers of ten, / and sanity check the result.", hold=0.5)

l(4, "Latency numbers worth knowing, / by order of magnitude.")
l(4, "Reading memory: / about a hundred nanoseconds.", "Reading memory: about 100 ns.", hold=0.5)
l(4, "A random read from an S S D: / about a hundred microseconds. / A thousand times slower.", "A random read from an SSD: about 100 µs. A thousand times slower.", hold=0.5)
l(4, "A round trip inside one region: / about half a millisecond.", "A round trip inside one region: about 0.5 ms.", hold=0.5)
l(4, "Across a continent: / about a hundred milliseconds. / Mumbai to California is nearer two hundred.", "Across a continent: about 100 ms. Mumbai to California is nearer 200 ms.", hold=1)
l(4, "A design that crosses an ocean on every request / has spent its latency budget before it starts.", hold=0.5)

l(5, "Recap. / A day is about ten to the fifth seconds, / so a million a day is twelve a second.", "Recap. A day ≈ 10⁵ seconds, so a million a day ≈ 12 a second.")
l(5, "Q P S is users times actions over a day, / times a peak factor.", "QPS = users × actions ÷ 86,400, times a peak factor.")
l(5, "Storage is writes, times bytes, times retention, times replicas.", "Storage = writes × bytes × retention × replicas.")
l(5, "Round boldly, and show your units. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Round boldly, and show your units. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
