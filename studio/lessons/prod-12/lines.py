# Lesson video prod-12 · Load balancing in practice. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twelve. / Load balancing in practice.", "Lesson 12: Load balancing in practice.")
l(0, "In this lesson: / the balancer's job, / layer four or seven, / least connections, / health checks, / and sticky sessions.",
  "In this lesson: the balancer's job, layer 4 or 7, least connections, health checks, and sticky sessions.")

# beat 1: the film's scene 12, lines verbatim
l(1, "Load balancing. / Layer four routes by I P and port. / Layer seven reads H T T P, and can route by path.", "Load balancing. Layer 4 routes by IP and port. Layer 7 reads HTTP, and can route by path.", hold=0.5)
l(1, "Round robin takes turns. / Least connections picks the least busy server.", hold=1)
l(1, "Health checks take failing servers out of rotation.", hold=1)
l(1, "Sticky sessions pin a user to one server; / a crash loses the session. / Better: keep sessions in Reddis.", "Sticky sessions pin a user to one server; a crash loses the session. Better: keep sessions in Redis.", hold=0.5)

l(2, "Layer four balances connections: / very fast, / but blind to U R Ls and headers.", "Layer 4 balances TCP connections: very fast, but blind to URLs and headers.", hold=0.5)
l(2, "Layer seven ends T L S and reads each request. / Slash A P I goes to one pool, / slash static to another.", "Layer 7 terminates TLS and reads each request. /api goes to one pool, /static to another.", hold=1.5)
l(2, "It can also retry safe requests and add headers, / at more C P U per request.", hold=0.5)

l(3, "Least connections. / Say requests take from five milliseconds to five seconds.", "Least connections. Say requests take from 5 ms to 5 s.")
l(3, "Round robin keeps handing turns to a server / that is stuck on slow ones.", hold=1.5)
l(3, "Least connections counts open requests: / two, zero, one. / The next one goes to the zero. / Ties go to the first in the list.", "Least connections counts open requests: 2, 0, 1. The next one goes to the 0. Ties go to the first in the list.", hold=1)
l(3, "When a request finishes, / its server's count drops by one.", hold=0.5)

l(4, "Health checks. / An active check probes slash health. / A passive check watches real errors.", "Health checks. An active check probes /health. A passive check watches real errors.")
l(4, "One garbage collection pause fails a check, / and the server flaps out, and back in.", hold=1)
l(4, "So use thresholds: / three failures in a row to remove, / two successes in a row to restore. / Each result resets the other count.", "Use thresholds: 3 failures in a row to remove, 2 successes in a row to restore. Each result resets the other count.", hold=1.5)
l(4, "To remove a server on purpose, drain it: / no new requests, / and in flight ones finish.", "To remove a server on purpose, drain it: no new requests, and in-flight ones finish.", hold=1)

l(5, "Sticky sessions pin a client to a server, / by cookie or I P hash.", "Sticky sessions pin a client to a server, by cookie or IP hash.", hold=0.5)
l(5, "Load gets uneven, / and if that server dies, the session dies too. / The client is re pinned to a healthy server.", "Load gets uneven, and if that server dies, the session dies too. The client is re-pinned to a healthy server.", hold=1)
l(5, "Better: a shared session store. / And make the balancer redundant: / a pair with a floating I P, or a managed one.", "Better: a shared session store. And make the balancer itself redundant: a pair with a floating IP, or a managed one.", hold=1)

l(6, "Recap. / Layer four is fast and blind; / layer seven routes by path.", "Recap. Layer 4 is fast and blind; layer 7 routes by path.")
l(6, "Uneven requests? Least connections. / Health checks need fall and rise thresholds.", "Uneven requests? Least connections. Health checks need fall and rise thresholds.")
l(6, "Drain before removing, / and keep sessions in a shared store. / Now: the quiz, the exercises, the assignment, and the code problem.", "Drain before removing, and keep sessions in a shared store. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
