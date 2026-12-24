# Lesson video micro-19 · Centralised logging and monitoring. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nineteen. / Centralised logging and monitoring.", "Lesson 19: Centralised logging and monitoring.")
l(0, "In this lesson: / shipping logs and metrics to one place, / three signals joined by I Ds, / alerts that don't cry wolf, / and labels and S L Os.",
  "In this lesson: shipping logs and metrics to one place, three signals joined by IDs, alerts that don't cry wolf, and labels and SLOs.", hold=1)

# beat 1 = the film's logging and monitoring scene, its four lines verbatim
l(1, "Centralised logging and monitoring. / You can't log in to fifty containers one by one.")
l(1, "Ship every log to one place: / the E L K stack, / searchable by trace I D.", "Ship every log to one place: the ELK stack, searchable by trace ID.")
l(1, "Prometheus scrapes metrics, / Grafana graphs them, / and alerts fire on error rate and latency.", hold=1)
l(1, "Health checks tell the platform / which instances are alive, and ready.")

l(2, "Three signals, joined. / Write logs as structured jason: / time, level, service, trace I D, request I D.",
  "Three signals, joined. Write logs as structured JSON: time, level, service, trace_id, request_id.", hold=0.5)
l(2, "Metrics are cheap counts and timings. / Logs are detailed events. / Traces are request paths. / You need all three.",
  "Metrics are cheap counts and timings. Logs are detailed events. Traces are request paths. You need all three.", hold=0.5)
l(2, "The trace I D in every log line / lets you jump from one error / to every line of that request, in every service.",
  "The trace_id in every log line lets you jump from one error to every line of that request, in every service.", hold=1)
l(2, "For services, watch red: / rate, errors, duration. / For resources, use: / utilisation, saturation, errors.",
  "For services, watch RED: rate, errors, duration. For resources, USE: utilisation, saturation, errors.", hold=1)

l(3, "Alerts that don't cry wolf. / Rule: over twenty five percent errors, / in a five second window, / with at least three requests.",
  "Alerts that don't cry wolf. Rule: errors > 25% in a 5 s window, with at least 3 requests (minRequests = 3).")
l(3, "At time one: one error out of two requests. / Too few requests, so no alert.",
  "t = 1: 1 error out of 2 requests. Too few requests, so no alert.", hold=1)
l(3, "At time two: two of three failed. / Firing.", "t = 2: 2 of 3 failed (66%). [\"firing\", 2].", hold=1)
l(3, "At time ten, the window holds one request. / Below the minimum, so it resolves.",
  "t = 10: the window holds 1 request. Below the minimum: [\"resolved\", 10].", hold=1)
l(3, "Page people on symptoms users feel, / like checkout errors for five minutes. / High C P U is a cause: / put it on a dashboard.",
  "Page people on symptoms users feel, like checkout errors for 5 minutes. High CPU is a cause: put it on a dashboard.", hold=0.5)

l(4, "Labels and S L Os. / Every label value makes a new time series.", "Labels and SLOs. Every label value makes a new time series.")
l(4, "Add user I D as a label, / and a million users make a million series. / Prometheus runs out of memory. / Put user I Ds in logs and traces.",
  "Add user_id as a label, and a million users make a million series. Prometheus runs out of memory. Put user IDs in logs and traces.", hold=1)
l(4, "An S L O sets the target: / ninety nine point nine percent of checkouts succeed over thirty days. / The other point one percent is your error budget.",
  "An SLO sets the target: 99.9% of checkouts succeed over 30 days. The other 0.1% is your error budget.", hold=1)
l(4, "Alert when that budget burns too fast.", hold=0.5)

l(5, "Recap. / Ship structured logs and metrics to one place, / joined by trace I D.", "Recap. Ship structured logs and metrics to one place, joined by trace_id.")
l(5, "Red for services, use for resources.", "RED for services, USE for resources.")
l(5, "Alert on symptoms, with a minimum volume and duration, / and keep unbounded values out of labels.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
