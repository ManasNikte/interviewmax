# Lesson video sysdesign-02 · Load balancing. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson two. / Load balancing.", "Lesson 2: Load balancing.")
l(0, "In this lesson: / uneven requests, / the balancer in code, / layer four versus seven, / and health checks.",
  "In this lesson: uneven requests, the balancer in code, layer 4 vs layer 7, and health checks.", hold=0.5)

# beat 1: the film's scene 2, lines verbatim
l(1, "Load balancing. / One address in front, many servers behind.")
l(1, "Round robin hands requests out in turn. / Least connections picks the server doing the least.", hold=1)
l(1, "Consistent hashing sends the same user / to the same server every time.", hold=1)
l(1, "But the balancer is now a single point of failure, / so run two.")

l(2, "Uneven requests. / Most take five milliseconds; / a report export takes thirty seconds.",
  "Uneven requests. Most take 5 ms; a report export takes 30 s.")
l(2, "Round robin assumes equal work, / so A keeps getting its turn / while stuck on three exports.", hold=0.5)
l(2, "Least connections sends work to the server with the fewest open connections, / so A is skipped until it frees up.", hold=1)

l(3, "In code. / Round robin keeps a cursor: / pick returns a, b, c, / then a.",
  "In code: round robin keeps a cursor. pick() returns a, b, c, then a.", hold=0.5)
l(3, "If b is down, / walk from the cursor to the first healthy server, / and put the cursor just after it.",
  "If b is down, walk from the cursor to the first healthy server, and put the cursor just after it.", hold=0.5)
l(3, "Least connections keeps counts. / Pick adds one. / Release subtracts one, / never below zero.",
  "Least connections keeps counts. pick() adds 1; release() subtracts 1, never below 0.", hold=0.5)
l(3, "Choose the fewest; / ties go to the first in the list. / Nothing healthy? / Return null.",
  "Choose the fewest; ties go to the first in the list. Nothing healthy? Return null.", hold=0.5)

l(4, "Layer four versus layer seven. / Layer four sees only I P and port: / fast, but blind to content.",
  "Layer 4 vs layer 7. Layer 4 sees only IP and port: fast, but blind to content.", hold=0.5)
l(4, "Layer seven reads the H T T P request. / Slash A P I goes to one pool, / slash static to another.",
  "Layer 7 reads the HTTP request: /api/* goes to one pool, /static/* to another.", hold=0.5)
l(4, "It can end T L S, / and retry a failed request elsewhere.", "It can terminate TLS, and retry a failed request on another server.", hold=1)
l(4, "A sticky session pins a user to one server. / It trades even load for affinity: / prefer stateless servers.", hold=0.5)

l(5, "Health checks: / slash health every five seconds. / Three failures, and the server is out: / about fifteen seconds to notice.",
  "Health checks: GET /health every 5 s. 3 failures and the server is out: 5 s × 3 ≈ 15 s to notice.", hold=0.5)
l(5, "Its in-flight requests finish or time out. / A blind retry can charge a payment twice, / unless it has an idempotency key.",
  "In-flight requests finish or time out. Retried blindly, a payment charges twice, unless it has an idempotency key.", hold=0.5)
l(5, "Deploys drain: / no new traffic, / let requests finish, / then update.", hold=1)
l(5, "And run a standby balancer / that takes over a floating I P, / or use a managed one.",
  "And run a standby balancer that takes over a floating IP, or use a managed one.", hold=0.5)

l(6, "Recap. / Round robin for even work, / least connections for uneven work.")
l(6, "Layer seven routes by path. / Health checks remove servers; / drain before deploys.",
  "Layer 7 routes by path. Health checks remove servers; drain before deploys.")
l(6, "Never retry a payment blindly. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Never retry a payment blindly. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
