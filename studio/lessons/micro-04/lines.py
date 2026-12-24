# Lesson video micro-04 · Synchronous communication. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson four. / Synchronous communication.", "Lesson 4: Synchronous communication.")
l(0, "In this lesson: / call chains, / latency and availability math, / tail latency in fan out, / and deadlines and contracts.",
  "In this lesson: call chains, latency and availability math, tail latency in fan-out, and deadlines and contracts.", hold=1)

# beat 1: the film's scene 4, lines verbatim
l(1, "Synchronous communication. / One service calls another and waits: rest or G R P C.", "Synchronous communication. One service calls another and waits: REST or gRPC.")
l(1, "Orders calls payments, / and payments calls fraud check.")
l(1, "If fraud check is down, / payments fails, and so does orders.", hold=1.5)
l(1, "Simple to reason about, / but it couples availability: / the chain is only as up as its weakest link.")

l(2, "Doing the math. / Draw the request as stages.")
l(2, "Stage one calls three services in parallel: / forty, seventy, and fifty five milliseconds. / A parallel stage costs its slowest call: seventy.", "Stage 1 calls three services in parallel: 40, 70 and 55 ms. A parallel stage costs its slowest call: 70 ms.", hold=1)
l(2, "Stage two makes one more call: twenty. / Stages add up: / ninety milliseconds.", "Stage 2 makes one more call: 20 ms. Stages add up: 90 ms.", hold=0.5)
l(2, "Availability multiplies over every call, / parallel ones too. / Four calls at ninety nine point nine percent / give about ninety nine point six.", "Availability multiplies over every call, parallel ones too: 0.999⁴ ≈ 99.6%.", hold=1)
l(2, "Parallel calls add failure chances, / but not latency.")

l(3, "Tail latency. / Say each backend is slow one time in a hundred: its p ninety nine. / Call one, and one request in a hundred is slow.", "Tail latency. Say each backend is slow 1 time in 100: its p99. Call one, and 1 request in 100 is slow.", hold=0.5)
l(3, "Fan out to a hundred backends, / and you wait for the slowest one. / Zero point nine nine to the power of a hundred is about thirty seven percent.", "Fan out to 100 backends, and you wait for the slowest one. 0.99¹⁰⁰ ≈ 37% of requests are all fast.", hold=1)
l(3, "So sixty three percent of requests are slow. / With fan out, / the tail becomes the normal case.", "So 63% of requests are slow. With fan-out, the tail becomes the normal case.", hold=1)

l(4, "Deadlines and contracts. / Every call needs a timeout, / shorter than the caller's own deadline.")
l(4, "Without one, / a hung dependency holds a thread per request, / until the whole pool is stuck.", hold=0.5)
l(4, "G R P C helps: / HTTP two, compact Protobuf contracts, / and deadlines that travel with the request, / so nobody works on an abandoned call.", "gRPC helps: HTTP/2, compact Protobuf contracts, and deadlines that travel with the request: no work on abandoned calls.", hold=1)
l(4, "Keep contracts backward compatible: / add optional fields, / never rename or remove one.", hold=1)
l(4, "Use sync calls for answers a user waits on, / and async for work that can happen later.")

l(5, "Recap. / A sync caller is only as up and as fast as its chain.")
l(5, "Latency adds across stages / and takes the max within one. / Availability multiplies over every call.")
l(5, "Fan out makes the tail common. / Put a deadline on every call, / and only add fields to a contract.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
