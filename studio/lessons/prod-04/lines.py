# Lesson video prod-04 · Webhooks. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson four. / Webhooks.", "Lesson 4: Webhooks.")
l(0, "In this lesson: / verify, dedupe, queue, / signed bytes and time, / the receiver step by step, / and slow handlers and order.", "In this lesson: verify, dedupe, queue; signed bytes and time; the receiver step by step; slow handlers, order.", hold=1)

# beat 1 = the film's scene 4, lines verbatim
l(1, "Webhooks. / The provider calls your U R L when an event happens.", "Webhooks. The provider calls your URL when an event happens.")
l(1, "Verify the H mac signature, / made with a shared secret. / Reject anything else.", "Verify the HMAC signature, made with a shared secret. Reject anything else.", hold=0.5)
l(1, "Delivery is at least once, / so store each event I D, and skip duplicates.", "Delivery is at least once, so store each event ID, and skip duplicates.", hold=1)
l(1, "Reply two hundred fast, / and do the slow work from a queue.", "Reply 200 fast, and do the slow work from a queue.", hold=1)

l(2, "Signed bytes and time. / The provider signs the timestamp and the raw body, / with the shared secret.", "Signed bytes and time. The provider signs timestamp + \".\" + raw body with the shared secret: HMAC-SHA256.")
l(2, "Check the raw bytes. / Parse and re-serialise the Jason, / and one changed space breaks the match.", "Check the raw bytes. Parse and re-serialise the JSON, and one changed space breaks the match.", hold=1)
l(2, "The timestamp is signed too, so a replay can't refresh it. / Reject anything older than a tolerance, / like Stripe's five minutes.", "The timestamp is signed, so a replay can't refresh it. Reject anything older than a tolerance (Stripe: 5 min).", hold=1)
l(2, "Compare in constant time. / To rotate the secret, / accept the old one and the new one for a while.", "Compare in constant time. To rotate the secret, accept the old one and the new one for a while.", hold=0.5)

l(3, "The receiver, step by step. / Signature first. / A bad one gets: invalid signature.", "The receiver, step by step. Signature first. A bad one gets \"invalid-signature\".", hold=0.5)
l(3, "Then freshness. / Signed at one thousand, received at fourteen hundred: / four hundred seconds old. / The tolerance is three hundred, so: stale.", "Then freshness. Signed at 1000, received at 1400: 400 s old. Tolerance 300, so \"stale\".", hold=0.5)
l(3, "Then duplicates. / Event one arrives again: / answer two hundred, / but don't process it twice.", "Then duplicates. evt_1 arrives again: answer 2xx (\"duplicate\"), but don't process it twice.", hold=0.5)
l(3, "Otherwise, accept: / remember the I D, and queue it. / A worker drains the queue in arrival order.", "Otherwise \"accepted\": remember the ID and queue it. A worker drains the queue in arrival order.", hold=1)

l(4, "Slow handlers. / Yours spends forty seconds on a P D F. / The provider gives up at thirty.", "Slow handlers. Yours spends 40 s on a PDF. The provider gives up at 30 s.")
l(4, "It marks the delivery failed, and sends it again. / Now you build the invoice twice.", hold=1)
l(4, "Order isn't guaranteed either. / A retried created event can land after updated.", "Order isn't guaranteed either. A retried \"created\" event can land after \"updated\".", hold=0.5)
l(4, "When order matters, / fetch the current object from the provider's A P I.", "When order matters, fetch the current object from the provider's API.", hold=1)

l(5, "Recap. / Verify the H mac over the raw body, in constant time.", "Recap. Verify the HMAC over the raw body, in constant time.")
l(5, "Sign the timestamp, / and reject stale events.")
l(5, "Expect duplicates, in any order: / dedupe by event I D.", "Expect duplicates, in any order: dedupe by event ID.")
l(5, "Ack fast, and work from a queue. / Now: the quiz, the exercises, the assignment, and the code problem.", "Ack fast, and work from a queue. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
