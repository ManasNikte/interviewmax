# Lesson video prod-18 · Kubernetes in production. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eighteen. / Kubernetes in production.", "Lesson 18: Kubernetes in production.")
l(0, "In this lesson: / requests and limits, / probes, / the autoscaler's math, / and rolling updates.",
  "In this lesson: requests and limits, probes, the autoscaler's math, and rolling updates.")

# beat 1: the film's scene 18, lines verbatim
l(1, "Kubernetes in production. / Requests reserve C P U and memory; / limits cap them. / Exceed the memory limit, and the container is killed.", "Kubernetes in production. Requests reserve CPU and memory; limits cap them. Exceed the memory limit, and the container is killed.", hold=0.5)
l(1, "A failed liveness probe restarts a container. / A failed readiness probe only stops its traffic.", hold=1)
l(1, "The autoscaler adds pods / when average C P U passes a target, / say seventy percent.", "The autoscaler adds pods when average CPU passes a target, say 70%.", hold=1)
l(1, "A rolling update replaces pods a few at a time, / so users see no downtime.", hold=1.5)

l(2, "Requests are what the scheduler reserves, / and what autoscaler percentages are measured against.", hold=0.5)
l(2, "C P U over its limit is throttled: / slowed down, not killed.", "CPU over its limit is throttled: slowed down, not killed.", hold=0.5)
l(2, "Memory can't be throttled. / Request two fifty six, limit five twelve, use seven hundred: / O O M killed, and restarted.", "Memory can't be throttled. Request 256Mi, limit 512Mi, use 700Mi: OOMKilled, and restarted.", hold=1)

l(3, "Readiness failing takes a pod out of the service. / Liveness failing restarts it. / A startup probe gives slow starters time.", hold=0.5)
l(3, "Never let liveness check the database. / One thirty second database hiccup, / and every pod restarts at once: a full outage.", hold=1)
l(3, "On shutdown, a pod gets sig term: / stop taking work, / and finish in flight requests within thirty seconds.", "On shutdown, a pod gets SIGTERM: stop taking work, and finish in-flight requests within 30 s (the default grace period).", hold=0.5)

l(4, "The autoscaler wants / the ceiling of current pods, times utilization, over target.", "The autoscaler wants ceil(current pods × utilization / target).", hold=0.5)
l(4, "Four pods at ninety percent, target sixty: / four times ninety over sixty is six. / Scaling up happens at once.", "4 pods at 90%, target 60%: 4 × 90 / 60 = 6. Scaling up happens at once.", hold=0.5)
l(4, "Sixty three is within ten percent of sixty: / keep six.", "63% is within 10% of 60%: keep 6.", hold=0.5)
l(4, "At thirty percent, the raw answer is three. / But scaling down takes the highest answer from the last five minutes: / still six.", "At 30%, the raw answer is 3. But scaling down takes the highest answer from the last 5 minutes: still 6.", hold=1)
l(4, "And every answer is clamped between min and max replicas.", hold=0.5)

l(5, "Rolling updates. / Max surge allows extra pods up, / max unavailable allows pods down: / twenty five percent each, by default.", "Rolling updates. maxSurge allows extra pods up, maxUnavailable allows pods down: 25% each, by default.", hold=0.5)
l(5, "If new pods never become ready, the rollout stalls, / the old version keeps serving, / and you roll back.", hold=1)

l(6, "Recap. / Requests reserve; limits cap: / C P U throttles, memory kills.", "Recap. Requests reserve; limits cap: CPU throttles, memory kills.")
l(6, "Readiness gates traffic; liveness restarts, / so keep it about the process.")
l(6, "Scale up fast, down slowly, / and roll out only to ready pods. / Now: the quiz, the exercises, the assignment, and the code problem.", "Scale up fast, down slowly, and roll out only to ready pods. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
