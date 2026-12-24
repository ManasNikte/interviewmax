# Lesson video micro-14 · Outbox pattern. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fourteen. / The outbox pattern.", "Lesson 14: The outbox pattern.")
l(0, "In this lesson: / the dual write trap, / the relay and its duplicates, / idempotent consumers and ordering, / and polling versus change data capture.",
  "In this lesson: the dual-write trap, the relay and its duplicates, idempotent consumers and ordering, and polling vs change data capture.", hold=1)

# beat 1 = the film's outbox scene, its four lines verbatim
l(1, "The outbox pattern. / Save an order, then publish an event. / What if the publish fails?")
l(1, "You either lose the event, / or publish one for an order that was never saved.")
l(1, "Instead, write the order and the event / to an outbox table, in the same transaction.", hold=1)
l(1, "A relay reads the outbox and publishes. / At least once, so consumers must handle duplicates.")

l(2, "The relay, step by step. / Write three messages: / m one, m two, m three. / All three are unsent.",
  "The relay, step by step. Write three messages: m1, m2, m3. All three are unsent.")
l(2, "The relay takes a batch of two, oldest first. / For each: publish, then mark it sent.",
  "The relay takes a batch of 2, oldest first. For each: publish, then mark it sent.", hold=1)
l(2, "Next run, it publishes m three, / and crashes before marking it sent.",
  "Next run, it publishes m3, and crashes before marking it sent.", hold=1)
l(2, "After the restart, m three is still unsent, / so the relay publishes it again. / The consumer gets it twice.",
  "After the restart, m3 is still unsent, so the relay publishes it again. The consumer gets it twice.", hold=1)
l(2, "That is at least once delivery. / Your test plan must cover this crash.",
  "That is at-least-once delivery. Your test plan must cover this crash.")

l(3, "Idempotent consumers, and order. / The consumer keeps an inbox: / a table of message I Ds it has processed.",
  "Idempotent consumers, and order. The consumer keeps an inbox: a table of message IDs it has processed.")
l(3, "The second m three is already in the inbox, / so it is dropped. / One duplicate, no double effect.",
  "The second m3 is already in the inbox, so it is dropped. One duplicate, no double effect.", hold=1)
l(3, "The relay also publishes in insertion order, / per order I D.", "The relay also publishes in insertion order, per order ID.", hold=0.5)
l(3, "If order cancelled overtook order placed, / the consumer would cancel an order that does not exist yet.",
  "If OrderCancelled overtook OrderPlaced, the consumer would cancel an order that does not exist yet.", hold=1)

l(4, "Polling, or change data capture. / A polling relay queries the outbox / every few hundred milliseconds.",
  "Polling, or change data capture (CDC). A polling relay queries the outbox every few hundred milliseconds.")
l(4, "Change data capture, like Debezium, / tails the database's own log instead: / lower latency, and no polling queries.",
  "CDC, like Debezium, tails the database's own log (WAL or binlog) instead: lower latency, and no polling queries.", hold=1)
l(4, "It is still at least once, / so the inbox stays.", "It is still at-least-once, so the inbox stays.", hold=0.5)
l(4, "Finally, delete or archive sent rows, / so the outbox doesn't grow forever.", hold=1)

l(5, "Recap. / Never write to the database and the broker as two steps.")
l(5, "The order and its event commit together, / so the event exists if, and only if, the change does.")
l(5, "The relay publishes in order, then marks sent; / a crash in between means a duplicate, / so consumers dedupe with an inbox.",
  "The relay publishes in order, then marks sent; a crash in between means a duplicate, so consumers dedupe with an inbox.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
