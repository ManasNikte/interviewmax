# Lesson video sysdesign-01 · Vertical vs horizontal scaling. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson one. / Vertical versus horizontal scaling.", "Lesson 1: Vertical vs horizontal scaling.")
l(0, "In this lesson: / up versus out, / what each one costs, / stateless servers, / and sizing for peak.",
  "In this lesson: up vs out, what each one costs, stateless servers, and sizing for peak.", hold=0.5)

# beat 1: the film's scene 1, lines verbatim
l(1, "Vertical versus horizontal scaling. / Your one server is running out of room.")
l(1, "Scale up: / buy a bigger machine. / Simple, but there's a ceiling, and it's still one box.")
l(1, "Scale out: / add more machines, / and put a load balancer in front.", hold=1.5)
l(1, "The catch: / servers must be stateless, / so any one of them can take any request.")

l(2, "What each one costs. / Scaling up needs no code changes.")
l(2, "But it has a ceiling, / it's a single point of failure, / and resizing means a restart: / downtime.",
  "But it has a ceiling, it's a single point of failure, and resizing means a restart: downtime.", hold=0.5)
l(2, "Scaling out: / four servers do about four times the work, / and if one dies, / three keep serving.", hold=1)
l(2, "So scale up first. / Scale out when there's no bigger box, / you must survive failures, / or load swings up and down.", hold=0.5)

l(3, "Make servers stateless. / Server one keeps Maya's session in its own memory.")
l(3, "Round robin sends her next request to server two, / which has never seen her. / She's logged out.", hold=0.5)
l(3, "The fix: / sessions go to a shared store like Reddis, / or into a signed cookie.",
  "The fix: sessions go to a shared store like Redis, or into a signed cookie.", hold=0.5)
l(3, "Uploads go to object storage, / and locks and caches move out too. / Now any server can take any request.", hold=0.5)
l(3, "The database is the hard part: / reads scale with replicas, / writes with sharding, later.", hold=0.5)

l(4, "Size for the peak, not the average: / say, three thousand requests a second.",
  "Size for the peak, not the average: say, 3,000 requests a second.")
l(4, "One server does five hundred flat out. / Planned at sixty percent, it gives three hundred.",
  "One server does 500 flat out. Planned at 60%, it gives 300.", hold=0.5)
l(4, "Three thousand over three hundred is ten. / Plus one spare: / eleven.", "3,000 / 300 = 10. Plus one spare (N+1): 11.", hold=1)
l(4, "If it doesn't divide, round up. / At seventy usable per server, / a thousand needs fourteen point three: / so fifteen, plus a spare, sixteen.",
  "If it doesn't divide, round up. At 70 usable per server, 1,000 needs 14.3: so 15, plus a spare, 16.", hold=1)
l(4, "In code: / an integer ceiling, / and at least one active server, / even at zero traffic.",
  "In code: an integer ceiling, and at least 1 active server, even at zero traffic.", hold=0.5)

l(5, "Recap. / Scale up first: / no code changes, / but a ceiling, one point of failure, and downtime.",
  "Recap. Scale up first: no code changes, but a ceiling, one point of failure, and downtime.")
l(5, "Scale out with stateless servers behind a load balancer, / with sessions and files in shared stores.")
l(5, "Size for peak, at a target utilisation, plus a spare. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Size for peak, at a target utilisation, plus a spare. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
