# Lesson video micro-18 · Distributed tracing. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eighteen. / Distributed tracing.", "Lesson 18: Distributed tracing.")
l(0, "In this lesson: / one trace across services, / spans as a tree, / the critical path, / and propagation and sampling.",
  "In this lesson: one trace across services, spans as a tree, the critical path, and propagation and sampling.", hold=1)

# beat 1 = the film's tracing scene, its four lines verbatim
l(1, "Distributed tracing. / One click can touch ten services. / Where did the time go?")
l(1, "The gateway stamps a trace I D. / Every service passes it along and records a span.", "The gateway stamps a trace ID. Every service passes it along and records a span.", hold=1)
l(1, "Jaeger lines the spans up on a timeline. / The slow one stands out.", hold=1)
l(1, "Open Telemetry is the standard way / to instrument your services.", "OpenTelemetry is the standard way to instrument your services.")

l(2, "Spans form a tree. / Each span has an I D, a parent I D, / a service, a start and an end.",
  "Spans form a tree. Each span: [spanId, parentId, service, start, end].")
l(2, "Span ay is the gateway, / zero to a hundred and twenty milliseconds. It is the root: no parent.",
  "a: gateway, 0-120 ms. It is the root: parentId null.", hold=0.5)
l(2, "Its children: / orders, five to sixty; / users, five to thirty; / payments, sixty two to one eighteen. / Orders calls the database.",
  "Children of a: b orders 5-60, c users 5-30, e payments 62-118. b has a child: d db 10-55.", hold=1)
l(2, "The longest chain, a, b, d, / gives a depth of three.", "The longest chain a → b → d gives depth 3.", hold=0.5)
l(2, "A span whose parent is missing is an orphan. / Leave it out, and fix the propagation, / or the trace lies.",
  "A span whose parent is missing is an orphan. Leave it out, and fix the propagation, or the trace lies.", hold=1)

l(3, "The critical path. / From the root, keep stepping to the child that ends last.")
l(3, "Payments ends at one eighteen, latest of all, / so the path is a, then e.",
  "payments (e) ends at 118, latest of all, so the path is [a, e]: gateway → payments.", hold=1)
l(3, "Users runs in parallel with orders, / and finishes long before it. / Make users faster, and nothing changes.",
  "users (c) runs in parallel with orders (b), and finishes long before it. Make users faster, and nothing changes.", hold=1.5)
l(3, "But orders ran before payments started, / so it blocks too. / Full tools walk back through it. / Speed up orders or payments.",
  "But orders ended before payments started, so it blocks too. Full tools walk back through it. Speed up orders or payments.", hold=1)

l(4, "Propagation and sampling. / Open Telemetry is vendor neutral: / Jaeger, Tempo or Zipkin can store its spans. / The context travels in the trace parent header, on every hop.",
  "Propagation and sampling. OpenTelemetry is vendor-neutral: Jaeger, Tempo or Zipkin can store its spans. Context travels in the W3C traceparent header, every hop.")
l(4, "Through a message queue too: / put it in the message headers. / Otherwise the email service starts a brand new trace.",
  "Through a message queue too: put it in the message headers. Otherwise the email service starts a brand new trace.", hold=1)
l(4, "Keeping every trace is costly, so you sample. / Head sampling decides at the start, / and drops most of the rare failures.",
  "Keeping every trace is costly, so you sample. Head sampling decides at the start, and drops most of the rare failures.", hold=0.5)
l(4, "Tail sampling decides after the trace ends, / so it keeps the slow ones and the failed ones.", hold=1)

l(5, "Recap. / A trace is a tree of spans / sharing one trace I D.", "Recap. A trace is a tree of spans sharing one trace ID.")
l(5, "Follow the spans that blocked the response: / speed up the critical path, nothing else.")
l(5, "Pass trace parent through every hop, queues included, / and tail sample to keep the failures.",
  "Pass traceparent through every hop, queues included, and tail-sample to keep the failures.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
