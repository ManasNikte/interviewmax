# Lesson video sysdesign-14 · Pub/sub and event-driven design. Scenes: 0 intro · 1-4 beats · 5 recap.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fourteen. / Pub sub, and event driven design.", "Lesson 14: Pub/sub and event-driven design.")
l(0, "In this lesson: / publishing once to many, / queues versus topics, / logs you can replay, / and the outbox.",
  "In this lesson: publishing once to many, queues versus topics, logs you can replay, and the outbox.", hold=0.5)

# beat 1: the film's pub/sub scene, its four lines verbatim
l(1, "Pub sub, and event driven design.", "Pub/sub and event-driven design.")
l(1, "A service publishes one event: / order placed.", hold=0.5)
l(1, "Email, billing and analytics / each subscribe, and react on their own.", hold=1.5)
l(1, "Adding a subscriber changes nothing upstream. / But the flow gets harder to trace.")

l(2, "Queue or topic? / On a queue, each message goes to exactly one worker.", hold=0.5)
l(2, "On a topic, each event goes to every subscription. / That is fan-out.", hold=0.5)
l(2, "Topics are words joined by dots. / In a pattern, star matches exactly one word, / and hash matches zero or more.")
l(2, "Publish orders dot E U dot created: / all three match, / a fan-out of three.", "Publish orders.eu.created: all three match, a fan-out of 3.", hold=0.5)
l(2, "Publish users dot signup: / only hash matches, / a fan-out of one.", "Publish users.signup: only # matches, a fan-out of 1.", hold=0.5)
l(2, "Publish just orders. / Orders dot hash matches: / hash can match zero words. / And each subscriber gets one copy.",
  "Publish just orders: orders.# matches, as # can match zero words. And each subscriber gets one copy.", hold=0.5)

l(3, "Kafka keeps a log. / Events stay after they are read, / and each consumer tracks its own offset.", hold=0.5)
l(3, "Analytics is at offset eight. / Email is down for an hour, / so its offset waits at three. / Nothing is lost.",
  "Analytics is at offset 8. Email is down for an hour, so its offset waits at 3. Nothing is lost.")
l(3, "When email returns, it reads on from three. / Receipts arrive late, but they arrive.", hold=0.5)
l(3, "A new search index starts at offset zero, / and replays the whole history.", hold=0.5)
l(3, "Order holds within a partition. / Key events by order I D, / and each order's events stay in sequence.", "Order holds within a partition. Key events by order ID, and each order's events stay in sequence.", hold=0.5)

l(4, "The outbox. / The order service saves an order, / then publishes order placed.", "The outbox. The order service saves an order, then publishes OrderPlaced.")
l(4, "If it crashes between the two, / the order exists, / but nobody ever hears about it.")
l(4, "Instead, write the event into an outbox table, / in the same transaction as the order. / Both commit, or neither does.", hold=0.5)
l(4, "A relay reads the outbox and publishes. / It may publish twice, / so consumers must be idempotent.", hold=0.5)
l(4, "Name events as facts in the past tense, / with a schema and a version, / and carry a correlation I D, so you can trace the flow.",
  "Name events as past-tense facts, with a schema and a version, and carry a correlation ID so you can trace the flow.", hold=0.5)

l(5, "Recap. / A queue gives each message to one worker; / a topic, every event to every subscription.",
  "Recap. A queue gives each message to one worker; a topic, every event to every subscription.")
l(5, "Star is one word, / hash is zero or more, / and each subscriber gets one copy.", "* is one word, # is zero or more, and each subscriber gets one copy.")
l(5, "A log keeps events, / so consumers can catch up, or replay from zero.")
l(5, "The outbox commits the event with the state. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "The outbox commits the event with the state. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
