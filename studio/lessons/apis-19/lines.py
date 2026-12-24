# Lesson video apis-19 · Webhooks and real-time. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nineteen. / Webhooks and real time.", "Lesson 19: Webhooks and real-time.")
l(0, "In this lesson: / push, don't poll, / signing, / retries, / the receiver's job, / and streams to the browser.",
  "In this lesson: push, don't poll; signing; retries; the receiver's job; and streams to the browser.")

# beat 1 = the film's scene 19, narration verbatim
l(1, "Webhooks and real time. / Asking are we there yet every second / wastes everyone's time.", "Webhooks and real-time. Asking \"are we there yet?\" every second wastes everyone's time.", hold=1)
l(1, "A webhook reverses the arrow. / When the payment succeeds, / the server calls your U R L.", "A webhook reverses the arrow. When the payment succeeds, the server calls your URL.", hold=1.5)
l(1, "For live updates, / a web socket keeps a two way line open, / and server sent events stream one way.", "For live updates, a WebSocket keeps a two-way line open, and Server-Sent Events stream one way.", hold=1)
l(1, "Verify every webhook's signature, / and expect duplicates.")

l(2, "Signing webhooks. / Anyone can post to your webhook U R L, / so the sender signs each call: / an H MAC of the timestamp and body, / keyed with a shared secret.", "Signing webhooks. Anyone can POST to your URL, so the sender signs each call: HMAC(secret, timestamp + body).", hold=0.5)
l(2, "You recompute it, / and compare in constant time. / A forged body gives a different hash.", "You recompute it, and compare in constant time. A forged body gives a different hash.", hold=1)
l(2, "A real request, replayed days later? / Its timestamp is too old. / Reject anything older than a few minutes.", "A real request, replayed days later? Its timestamp is too old: reject anything older than a few minutes.", hold=1)

l(3, "Retries and backoff. / Two hundred: delivered. / Four ten, gone: unsubscribe. / Other four hundreds are permanent. / Timeouts, four twenty nine, and five hundreds are retried.", "2xx: delivered. 410 Gone: unsubscribe. Other 4xx: permanent, stop. Timeouts, 408, 429 and 5xx: retry.", hold=0.5)
l(3, "Wait base times two to the n, up to a cap. / Base ten: / five hundred at zero, / timeout at ten, / success at thirty.", "Wait min(cap, base × 2ⁿ). Base 10: 500 at t=0, timeout at 10, success at 30.", hold=1)
l(3, "Base one, cap four: / failures at zero, one, three, seven, and eleven. / Then stop: exhausted.", "Base 1, cap 4: failures at 0, 1, 3, 7, 11. Then stop: exhausted.", hold=1)

l(4, "The receiver's job. / Answer two hundred fast, / and do the work later, from a queue. / A slow answer gets retried, / and the work runs twice.", "The receiver's job: answer 2xx fast, work later from a queue. A slow answer is retried; the work runs twice.", hold=1)
l(4, "Delivery is at least once, / so store event I Ds, / and acknowledge duplicates without redoing them.", "Delivery is at-least-once: store event ids, and acknowledge duplicates (2xx) without redoing them.", hold=1)
l(4, "Events can arrive out of order, / so check their times, / or fetch the current state.", "Events can arrive out of order, so check their times, or fetch the current state.", hold=1)

l(5, "Streams to the browser. / A browser can't receive a webhook. / For a live score, / server sent events stream one way, / and reconnect on their own.", "A browser can't receive a webhook. For a live score, Server-Sent Events stream one way, and reconnect.", hold=1)
l(5, "For a chat app, / a web socket carries messages both ways.", "For a chat app, a WebSocket carries messages both ways.", hold=1)
l(5, "Long polling is the fallback: / the server holds a request until there's news.", "Long polling is the fallback: the server holds a request until there's news.", hold=1)

l(6, "Recap. / Sign the timestamp and body, / and check in constant time.", "Recap. Sign timestamp + body, and check in constant time.")
l(6, "Retry with capped exponential backoff, / stop on permanent errors, / and drop duplicates by event I D.", "Retry with capped exponential backoff, stop on permanent errors, and dedupe by event id.")
l(6, "Browsers use server sent events or web sockets. / Now: the quiz, the exercises, the assignment, and the code problem.", "Browsers use SSE or WebSockets. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
