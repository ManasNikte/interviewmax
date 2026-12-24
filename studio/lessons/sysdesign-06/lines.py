# Lesson video sysdesign-06 · SQL vs NoSQL. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("Sequel", "SQL").replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson six. / Sequel versus No sequel.", "Lesson 6: SQL vs NoSQL.")
l(0, "In this lesson: / transactions, / documents in code, / the cost of copies, / and stores built for huge write rates.",
  "In this lesson: transactions, documents in code, the cost of copies, and stores built for huge write rates.", hold=0.5)

# beat 1: the film's scene 6, lines verbatim
l(1, "Sequel versus No sequel.", "SQL vs NoSQL.")
l(1, "Sequel databases store tables, / with joins, and acid transactions.", "SQL databases store tables, with joins and ACID transactions.", hold=1)
l(1, "No sequel stores come in four shapes: / key value, document, wide column, and graph.", "NoSQL stores come in four shapes: key-value, document, wide-column and graph.", hold=1)
l(1, "They scale out more easily, / but give up some joins and some consistency.")

l(2, "Transactions. / Move a hundred dollars from Ana to Raj: / two rows change.", "Transactions. Move $100 from Ana to Raj: two rows change.")
l(2, "If the server dies between them, / the money vanishes. / A transaction applies both, or neither.", hold=1)
l(2, "That's why money lives in a sequel database. / It's the safe default, / and it scales far, with replicas and partitioning.",
  "That's why money lives in a SQL database: the safe default, and it scales far, with replicas and partitioning.", hold=0.5)

l(3, "Documents. / A profile page always shows a user with their orders. / In sequel, that's a join on every read.",
  "Documents. A profile page always shows a user with their orders. In SQL, that's a join on every read.", hold=0.5)
l(3, "A document store keeps them together: / one lookup.", hold=0.5)
l(3, "In code: / group the orders by user I D in one pass, / with a hash map built from the users.",
  "In code: group the orders by userId in one pass, with a hash map built from the users.", hold=0.5)
l(3, "Ada's orders eleven and ten / become ten, then eleven: / sorted by I D. / She spent thirty five.",
  "Ada's orders 11 and 10 become 10, then 11: sorted by id. She spent 35.", hold=0.5)
l(3, "An order whose user doesn't exist is an orphan. / Leave it out.", hold=0.5)

l(4, "The cost of copies. / Store the user's name in every comment, / and reads never join.", hold=0.5)
l(4, "But when Ada renames herself, / every copy must change. / Miss one, and the copies drift.", hold=1)
l(4, "So copy only what's read far more often than it changes, / and update every copy from one event.", hold=0.5)

l(5, "Huge write rates. / A million sensor readings a second, / always read by device and time range.",
  "Huge write rates. 1 million sensor readings a second, always read by device and time range.", hold=0.5)
l(5, "A wide column or time series store, / partitioned by device, / appends fast and reads a range in one place.",
  "A wide-column or time-series store, partitioned by device, appends fast and reads a range in one place.", hold=1)
l(5, "A hundred thousand couriers, / each pinging every five seconds: / twenty thousand writes a second. / Many apps use both kinds, each where it fits.",
  "100,000 couriers, each pinging every 5 s: 20,000 writes a second. Many apps use both kinds, each where it fits.", hold=0.5)

l(6, "Recap. / Money and multi row changes: / sequel transactions.", "Recap. Money and multi-row changes: SQL transactions.")
l(6, "Data you always read together: / a document. / Copies make reads fast and writes harder.", "Data you always read together: a document. Copies make reads fast and writes harder.")
l(6, "Huge writes by key and time: / wide column. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Huge writes by key and time: wide-column. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
