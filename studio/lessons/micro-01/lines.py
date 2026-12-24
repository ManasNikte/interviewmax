# Lesson video micro-01 · Monolith vs microservices. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson one. / Monolith versus microservices.", "Lesson 1: Monolith vs microservices.")
l(0, "In this lesson: / the two shapes, / when to split, / the strangler fig, / and deploy order and blast radius.",
  "In this lesson: the two shapes, when to split, the strangler fig, and deploy order and blast radius.", hold=1)

# beat 1: the film's scene 1, lines verbatim
l(1, "Monolith versus microservices. / A monolith is one deployable: one build, one database.")
l(1, "Change one line, / and you redeploy and scale the whole thing.")
l(1, "Microservices deploy and scale independently. / Only the busy service gets more copies.", hold=1.5)
l(1, "The price: network calls, / and data spread across many stores.")

l(2, "When does splitting pay off? / When teams block each other.")
l(2, "Conway's law: / systems copy the shape of the teams that build them. / Three teams on one weekly release wait on each other.", "Conway's law: systems copy the shape of the teams that build them. Three teams on one weekly release wait on each other.", hold=0.5)
l(2, "Each function call that becomes a network call / adds latency, / a new way to fail, / and a contract you must version.", hold=0.5)
l(2, "And availability multiplies. / Four hops at ninety nine point nine percent / give about ninety nine point six.", "And availability multiplies: four hops at 99.9% give 0.999⁴ ≈ 99.6%.", hold=1)
l(2, "So a small startup with fuzzy boundaries / should start with a modular monolith: / clear modules, no shared internals.", hold=1)

l(3, "The strangler fig. / Put a routing facade in front of the monolith, / so users keep one entry point.")
l(3, "Extract one capability, say catalog, / and route slash catalog to the new service. / Everything else still reaches the monolith.", "Extract one capability, say catalog, and route /catalog to the new service. Everything else still reaches the monolith.", hold=1)
l(3, "Every step has a rollback: / flip the route back.", hold=1)
l(3, "Beware the distributed monolith: / if a feature needs services released together, / you kept the coupling and added the network.", hold=1)

l(4, "Deploy order and blast radius. / Services form a dependency graph.")
l(4, "Web depends on orders. / Orders depends on payments and the database. / Payments depends on the database.")
l(4, "To deploy from scratch, / count what each service waits on. / Deploy the ones at zero, / alphabetical on a tie, / then update the counts.", "To deploy from scratch, count what each service waits on. Deploy those at 0 (alphabetical on a tie), then update the counts.", hold=1)
l(4, "Database, payments, orders, web. / A cycle means no order exists.", "db → payments → orders → web. A cycle means no order exists.", hold=1)
l(4, "Now payments fails. / Follow the arrows backwards: / orders and web are hit. / That is the blast radius, / so keep the graph shallow and free of cycles.", "Now payments fails. Follow the arrows backwards: orders and web are hit. That's the blast radius: keep it shallow, acyclic.", hold=1)

l(5, "Recap. / Split for teams, / and pay in network calls and spread data.")
l(5, "Start with a modular monolith, / then strangle it one capability at a time.")
l(5, "Deploy dependencies first, / and follow arrows backwards for the blast radius. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Deploy dependencies first; arrows backwards = blast radius. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
