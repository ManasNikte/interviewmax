# Lesson video micro-13 · CQRS. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson thirteen. / C Q R S.", "Lesson 13: CQRS.")
l(0, "In this lesson: / separate write and read models, / projections, / lag and reading your own writes, / and one read model per screen.",
  "In this lesson: separate write and read models, projections, lag and reading your own writes, and one read model per screen.", hold=1)

# beat 1 = the film's CQRS scene, its four lines verbatim
l(1, "C Q R S. / Command query responsibility segregation.", "CQRS. Command Query Responsibility Segregation.")
l(1, "Writes go to a model built for rules and consistency.")
l(1, "Changes flow to a separate read model, / shaped for fast queries and scaled on its own.", hold=1.5)
l(1, "Great when reads dwarf writes, / but the read side lags slightly behind.")

l(2, "Projections. / A command changes state and returns little. / A query returns data and changes nothing.")
l(2, "A projector reads the write side's events, / and folds them into a ready-made table.", hold=0.5)
l(2, "Order one, Ana, fifty. / Order two, Bo, eighty. / Order three, Ana, forty. / Then order two is cancelled.",
  "OrderPlaced o1 ana 50 · o2 bo 80 · o3 ana 40 · then OrderCancelled o2.", hold=1)
l(2, "The table now says: / Ana, two active orders, ninety. / Bo has none, so Bo drops out.",
  "The table now says: ana, 2 active orders, 90. Bo has none, so bo drops out.", hold=1)
l(2, "If order one arrives again, / the projector sees it already exists, and ignores it. / Projections must be idempotent.",
  "If OrderPlaced o1 arrives again, the projector sees it already exists, and ignores it. Projections must be idempotent.", hold=1)
l(2, "So top ten customers, / over fifty million orders, / is a lookup, not a scan.",
  "So 'top 10 customers' over 50 million orders is a lookup, not a scan.", hold=0.5)

l(3, "Lag, and reading your own writes. / A user places an order, / and reloads at once.",
  "Lag, and reading your own writes. A user places an order, and reloads at once.")
l(3, "The event is still on its way, / so the order is missing from their list.", hold=1)
l(3, "Fix it in the design. / Return the new order from the command, / and show it right away.",
  "Fix it in the design: return the new order from the command, and show it right away.", hold=0.5)
l(3, "Or read that user's own writes from the write model. / Everyone else can wait a moment.", hold=1)

l(4, "One read model per screen. / Each one answers its query without joins.",
  "One read model per screen. Each answers its query without joins.")
l(4, "Order history in a document store, / search in Elasticsearch, / top customers in Redis.", hold=1)
l(4, "A bug in a projection? / Drop that read model, / replay the event log into a new one, / then switch over. / Writes never stop.",
  "A bug in a projection? Drop that read model, replay the event log into a new one, then switch over. Writes never stop.", hold=1)
l(4, "But a simple form, like editing a list of countries, / doesn't need C Q R S. / It's extra moving parts for no gain.",
  "But a simple form, like editing a list of countries, doesn't need CQRS. It's extra moving parts for no gain.", hold=0.5)

l(5, "Recap. / Commands change state; / a query only reads.", "Recap. Commands change state; queries only read.")
l(5, "Projections fold events into tables shaped for one query, / and ignore duplicates.")
l(5, "Reads lag, so return the result or read your own writes; / and rebuild read models from the log.")
l(5, "Keep it for complex or high-scale parts. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Keep it for complex or high-scale parts. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
