# Lesson video micro-05 · Asynchronous communication. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson five. / Asynchronous communication.", "Lesson 5: Asynchronous communication.")
l(0, "In this lesson: / publishing events, / queues and topics, / duplicates, / and ordering, poison messages and lag.",
  "In this lesson: publishing events, queues and topics, duplicates, and ordering, poison messages and lag.", hold=1)

# beat 1: the film's scene 5, lines verbatim
l(1, "Asynchronous communication. / Services publish events to a broker, like Kafka or Rabbit M Q.", "Asynchronous communication. Services publish events to a broker, like Kafka or RabbitMQ.")
l(1, "Orders publishes: order placed. / It doesn't wait for anyone.")
l(1, "Email, billing and analytics each consume the event / in their own time.", hold=1.5)
l(1, "Decoupled and resilient, / but eventually consistent, and harder to trace.")

l(2, "Queues and topics. / A queue hands each message to one of several competing workers.", hold=0.5)
l(2, "A topic gives every subscriber its own copy, / in its own queue, / read at its own pace.", hold=0.5)
l(2, "Subscribers can match by pattern. / Orders dot star matches orders dot paid / and orders dot e u dot paid, / but not plain orders. / A lone star matches everything.", "Patterns: orders.* matches orders.paid and orders.eu.paid, but not plain orders. A lone * matches everything.", hold=1)
l(2, "Each subscriber gets a message once, / even if two of its patterns match, / and never sees messages from before it subscribed.", hold=0.5)

l(3, "Events and commands. / An event states a past fact: order placed. / A command asks someone to act: charge card.", "Events and commands. An event states a past fact: OrderPlaced. A command asks someone to act: ChargeCard.", hold=0.5)
l(3, "Most brokers deliver at least once. / After a crash or a retry, / the same message can arrive twice.", hold=1)
l(3, "So consumers must be idempotent. / Billing remembers the message I Ds it has handled, / and skips payment captured number seven the second time.", "So consumers must be idempotent: billing remembers handled message IDs and skips PaymentCaptured #7 the second time.", hold=1)

l(4, "Ordering. / Kafka keeps order only within a partition.")
l(4, "Key by order I D, / and all of order forty two's events land in one partition, in order, / while other orders run in parallel.", "Key by orderId: all of order 42's events land in one partition, in order, while other orders run in parallel.", hold=1)
l(4, "A poison message fails on every retry / and blocks the queue. / After three attempts, / move it to a dead letter queue, and alert.", hold=1)
l(4, "Watch consumer lag. / If it keeps growing, / add consumers, or do less work per message.", hold=0.5)

l(5, "Recap. / Queues share work; / topics give every subscriber a copy.")
l(5, "Events are past facts, commands are requests. / Delivery is at least once, / so handle duplicates.")
l(5, "Key by what needs order, / park poison messages in a dead letter queue, / and watch the lag.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
