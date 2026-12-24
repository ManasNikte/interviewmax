# Lesson video sysdesign-13 · Message queues. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson thirteen. / Message queues.", "Lesson 13: Message queues.")
l(0, "In this lesson: / turning a spike into a backlog, / acks and visibility timeouts, / idempotency and dead letters, / and how to watch and scale a queue.",
  "In this lesson: spike to backlog, acks and timeouts, idempotency and dead letters, and watching a queue.", hold=0.5)

# beat 1: the film's message-queue scene, its four lines verbatim
l(1, "Message queues. / A sudden spike of work hits your servers.")
l(1, "Put a queue in between. / Producers drop messages in, / workers take them out at their own pace.", hold=1.5)
l(1, "Kafka, Rabbit M Q, S Q S. / The spike becomes a backlog, not an outage.", "Kafka, RabbitMQ, SQS. The spike becomes a backlog, not an outage.", hold=1)
l(1, "The cost: / ordering, retries, / and messages that arrive twice.")

l(2, "Acks and visibility timeouts. / Receiving a message does not delete it.")
l(2, "A worker takes message seven at second zero. / It is in flight: / hidden from other workers for thirty seconds.", hold=0.5)
l(2, "It finishes, and acks before second thirty. / Only then is the message deleted.", hold=0.5)
l(2, "But message eight takes sixty seconds. / At second thirty its lease runs out. / It is visible again, / and a second worker takes it too.",
  "But message 8 takes 60 seconds. At second 30 its lease runs out: it is visible again, and a second worker takes it.", hold=0.5)
l(2, "Now it runs twice. / Set the timeout above your slowest job, / or extend the lease while you work.")

l(3, "At least once, and dead letters. / Most queues deliver at least once, / so some messages arrive twice.")
l(3, "A worker charges a card, / then crashes before it acks. / The message comes back.", hold=1.5)
l(3, "The next worker checks the idempotency key, / sees the charge already made, / and just acks.", hold=0.5)
l(3, "Now a malformed message crashes every worker that reads it.", hold=1.5)
l(3, "After three failed receives, / it moves to a dead letter queue for a person to inspect, / and the rest of the queue flows again.",
  "After 3 failed receives it moves to a dead-letter queue for a person to inspect, and the rest flows again.", hold=0.5)

l(4, "Watch the queue: / its depth, / and the age of its oldest message.")
l(4, "Five hundred jobs a second, / at two seconds each, / keep about a thousand workers busy.", "500 jobs a second, at 2 seconds each, keep about 1,000 workers busy.")
l(4, "With only five hundred workers, / the backlog grows by two fifty a second, / and the oldest message ages.",
  "With only 500 workers, the backlog grows by 250 a second, and the oldest message ages.", hold=0.5)
l(4, "Autoscale the workers on depth or age, / and the backlog drains.", hold=1)
l(4, "Order holds per partition, or FIFO group, / not across the queue. / Key by order I D to keep each order in sequence.",
  "Order holds per partition or FIFO group, not across the queue. Key by order ID to keep each order in sequence.", hold=0.5)

l(5, "Recap. / A queue turns a spike into a backlog, / and workers scale on their own.",
  "Recap. A queue turns a spike into a backlog, and workers scale on their own.")
l(5, "Unacked messages return after the visibility timeout: / make it longer than your slowest job.")
l(5, "Delivery is at least once: / make handlers idempotent, / and park poison messages in a dead letter queue.")
l(5, "Scale on depth and oldest age. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Scale on depth and oldest age. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
