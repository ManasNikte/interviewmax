# Lesson video prod-10 · Background jobs and queues. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson ten. / Background jobs and queues.", "Lesson 10: Background jobs and queues.")
l(0, "In this lesson: / queues, retries, dead letters, / the queue, traced, step by step, / acknowledgements and idempotency, / and commit first, then watch.", "In this lesson: queues, retries, dead letters; the queue traced; acks and idempotency; commit first, then watch.", hold=1)

# beat 1 = the film's scene 10, lines verbatim
l(1, "Background jobs. / Slow work shouldn't keep the user waiting.")
l(1, "The web server queues a job and replies at once. / Workers pull jobs and run them.", hold=0.5)
l(1, "Failures retry with backoff. / After, say, five attempts, / a job moves to a dead letter queue.", "Failures retry with backoff. After, say, 5 attempts, a job moves to a dead-letter queue.", hold=1)
l(1, "Jobs can run twice, / so make them idempotent.", hold=1.5)

l(2, "The queue, traced. / Three attempts at most, / and a base delay of ten seconds.", "The queue, traced. maxAttempts 3, baseDelay 10 seconds.")
l(2, "Enqueue email one and email two, at zero. / The same I D enqueued again is ignored.", "enqueue email-1 and email-2 at t = 0. The same id enqueued again is ignored (false).", hold=0.5)
l(2, "Poll at zero hands out email one. / It fails at one, / so it waits ten times two to the zero: / ready at eleven.", "poll(0) → email-1. fail at t = 1 → retry, ready at 1 + 10 × 2⁰ = 11.", hold=1)
l(2, "Email two runs, and is acked. / Poll at five finds nothing ready. / Poll at eleven: email one again.", "email-2 runs and is acked. poll(5) → nothing ready. poll(11) → email-1 again.", hold=1)
l(2, "After three failures, it moves to the dead letter queue. / Once a fix ships, / redrive it, with its count reset.", "After 3 failures it moves to the dead-letter queue. Once a fix ships, redrive it, with its count reset.", hold=0.5)

l(3, "Ack only when done. / While a worker holds a job, it's invisible. / With no ack in time, it comes back.", hold=0.5)
l(3, "So set that visibility timeout / longer than the job takes.", hold=0.5)
l(3, "A worker sends a welcome email, / then crashes before the ack. / The job comes back, / and the user gets a second email.", hold=1)
l(3, "Record that it was sent, keyed by the user, / and skip it if it's already done.", hold=1)

l(4, "Commit first. / A handler inserts an order, / and enqueues a receipt, / inside one transaction.", hold=0.5)
l(4, "A fast worker looks for the order before the commit, / and finds nothing.", hold=1)
l(4, "Enqueue after the commit, / or write the job to an outbox table in the same transaction, / and relay it.", hold=0.5)
l(4, "Then watch the queue's depth, / and the age of its oldest job. / A growing age means the workers are falling behind.", hold=1)

l(5, "Recap. / Queue slow work, and reply at once.")
l(5, "Retry with exponential backoff, / then dead letter it, and alert on the dead letter queue.", "Retry with exponential backoff, then dead-letter it, and alert on the DLQ's size.")
l(5, "Ack when done, / and make every job idempotent.")
l(5, "Enqueue after commit, and watch the oldest job. / Now: the quiz, the exercises, the assignment, and the code problem.", "Enqueue after commit, and watch the oldest job. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
