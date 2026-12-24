# Lesson video micro-20 · CI/CD and deployment strategies. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twenty. / C I C D, and deployment strategies.", "Lesson 20: CI/CD and deployment strategies.")
l(0, "In this lesson: / pipelines and rollout strategies, / promoting one artefact, / automated canary analysis, / and schema changes and feature flags.",
  "In this lesson: pipelines and rollout strategies, promoting one artefact, automated canary analysis, and schema changes and feature flags.", hold=1)

# beat 1 = the film's CI/CD scene, its four lines verbatim
l(1, "C I C D. / Each service has its own pipeline: / build, test, ship, on every merge.", "CI/CD. Each service has its own pipeline: build, test, ship, on every merge.")
l(1, "Blue green: / run the new version beside the old, / then switch all traffic at once.", "Blue-green: run the new version beside the old, then switch all traffic at once.", hold=1)
l(1, "Canary: / send five percent of traffic to the new version, / watch the metrics, then widen.", "Canary: send 5% of traffic to the new version, watch the metrics, then widen.", hold=1.5)
l(1, "Rolling: / replace instances a few at a time. / Every strategy needs a fast rollback.", "Rolling: replace instances a few at a time. Every strategy needs a fast rollback.")

l(2, "Build once, promote. / Build the image once, test it, and sign it.", hold=0.5)
l(2, "Then promote that same image, / by its digest, / from dev, to staging, to production. / What you tested is what you run.",
  "Then promote that same image, by its digest, from dev to staging to production. What you tested is what you run.", hold=1)
l(2, "Rolling updates are cheap, / but old and new versions serve traffic side by side.", hold=0.5)
l(2, "Blue green switches at once, / and rolls back at once, / because the old environment is still running. / The price: double the servers.",
  "Blue-green switches at once, and rolls back at once, because the old environment is still running. The price: double the servers.", hold=1)

l(3, "Canary analysis. / Traffic steps up: / five, / twenty five, / fifty, / then one hundred percent. / At each step, compare canary with baseline.",
  "Canary analysis. Traffic steps up: 5 → 25 → 50 → 100%. At each step, compare canary with baseline.", hold=0.5)
l(3, "Too few requests? / Wait at the same weight. / One error in ten requests proves nothing.",
  "Too few requests (< minRequests)? Wait at the same weight. One error in 10 requests proves nothing.", hold=0.5)
l(3, "Baseline errors: half a percent, / raised to a floor of one percent. / Times a ratio of two: the limit is two percent.",
  "Baseline errors: 0.5%, raised to a floor of 1%. Times maxErrorRatio 2: the limit is 2%.", hold=0.5)
l(3, "The canary shows three percent. / Roll back, reason: error rate. / Then check latency: / a p ninety nine over one point two times baseline also rolls back.",
  "The canary shows 3%: roll back, reason \"error-rate\". Then latency: p99 > 1.2 × baseline also rolls back.", hold=1)
l(3, "Let the controller decide. / People are slow, and optimistic, at two A M.",
  "Let the controller decide. People are slow, and optimistic, at 2 a.m.", hold=0.5)

l(4, "Schema changes and feature flags. / Version two renames a column, / but both versions run during the rollout.",
  "Schema changes and feature flags. v2 renames a column, but both versions run during the rollout.")
l(4, "Expand and contract: / add the new column, / write to both, / move the reads, / and drop the old column in a later release.",
  "Expand and contract: add the new column, write to both, move the reads, and drop the old column in a later release.", hold=1)
l(4, "Feature flags split deploying code from releasing it. / If the feature misbehaves, / flip the flag off: / no redeploy.",
  "Feature flags split deploying code from releasing it. If the feature misbehaves, flip the flag off: no redeploy.", hold=1)

l(5, "Recap. / Build, test and sign one artefact, / and promote it everywhere.")
l(5, "Rolling is cheap, / blue green rolls back fastest, / canaries widen only while the metrics hold.")
l(5, "Automate rollback, / expand then contract the schema, / and keep a flag as a kill switch.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
