# Lesson video micro-03 · Database per service. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson three. / Database per service.", "Lesson 3: Database per service.")
l(0, "In this lesson: / owning data, / ranking shared tables, / queries without joins, / and leaving a shared database.",
  "In this lesson: owning data, ranking shared tables, queries without joins, and leaving a shared database.", hold=1)

# beat 1: the film's scene 3, lines verbatim
l(1, "Database per service. / Each service owns its data, and nobody else touches its tables.")
l(1, "A shared database couples everyone: / one schema change can break five teams.", hold=1)
l(1, "Need another service's data? / Ask its A P I, or listen to its events.", "Need another service's data? Ask its API, or listen to its events.")
l(1, "The cost: no joins across services, / and no single transaction.")

l(2, "Ranking shared tables. / List who reads and who writes each table.", hold=0.5)
l(2, "A service that both reads and writes a table / counts as a writer.")
l(2, "Customers is written by orders and by billing. / Write write: / nobody owns its rules, / so every change needs both teams. / Fix it first.", "customers: orders AND billing write it → write-write. No one owns its rules; every change needs both teams. Fix it first.", hold=0.5)
l(2, "The orders table has one writer and one reader. / Read write: / the writer is the owner, / and the reader moves to its A P I or events.", "orders: one writer, one reader → read-write. The writer is the owner; the reader moves to its API or events.", hold=0.5)
l(2, "Currencies is only read. / Read only, / and even that couples you: / the owner can't change its schema freely.", "currencies: only read → read-only. Even that couples you: the owner can't change its schema freely.", hold=1)

l(3, "Queries without joins. / A report needs orders with customer names, / from two services.")
l(3, "Option one: / A P I composition. / Call both services and join the results in memory.", "Option one: API composition. Call both services and join the results in memory.", hold=1)
l(3, "Option two: / a read model. / Consume order and customer events, / and keep your own joined table up to date.", hold=1)
l(3, "Shared reference data, like currencies, / is published as events and cached locally.", hold=0.5)
l(3, "What you lose: / joins and one transaction across services. / Each database is still acid on its own.", "What you lose: joins and one transaction across services. Each database is still ACID on its own.", hold=0.5)

l(4, "Owning data means owning the schema: / orders renames a column, and nobody breaks.", hold=0.5)
l(4, "Each service picks its own store: / Postgres, Redis, or Elasticsearch.", hold=1)
l(4, "To leave a shared database, / give every table one owner, / and an A P I or event feed for everyone else.", "To leave a shared database, give every table one owner, and an API or event feed for everyone else.", hold=0.5)
l(4, "Backfill a copy, / move readers over one at a time, / then revoke direct access. / No step may lose or double a write.", hold=1)

l(5, "Recap. / A service's tables are private, / even for reads.")
l(5, "Fix write write tables first, / then read write, / then read only.", "Fix write-write tables first, then read-write, then read-only.")
l(5, "Replace joins with A P I composition, / or a read model fed by events.", "Replace joins with API composition, or a read model fed by events.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
