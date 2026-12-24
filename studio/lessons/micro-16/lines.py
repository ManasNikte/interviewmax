# Lesson video micro-16 · Orchestration (Kubernetes). Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson sixteen. / Orchestration, with Kubernetes.", "Lesson 16: Orchestration (Kubernetes).")
l(0, "In this lesson: / declaring what you want, / picking a node, / limits and probes, / and rollouts and autoscaling.",
  "In this lesson: declaring what you want, picking a node, limits and probes, and rollouts and autoscaling.", hold=1)

# beat 1 = the film's Kubernetes scene, its four lines verbatim
l(1, "Orchestration. / Hundreds of containers need a conductor: Kubernetes.")
l(1, "You declare what you want: three copies of payments. / It schedules them onto nodes.", hold=1)
l(1, "A container crashes? / It restarts it. / A node dies? It moves the work.", hold=1)
l(1, "It scales on load, / and rolls out new versions without downtime.")

l(2, "Filter, then score. / The scheduler drops nodes that can't fit a pod's C P U and memory requests, / or that taints or affinity rule out.",
  "Filter, then score. The scheduler drops nodes that can't fit a pod's CPU and memory requests, or that taints or affinity rule out.")
l(2, "Node one: two thousand milli cores. / Node two: four thousand. / Pods: ay pee eye, five hundred; / D B, eighteen hundred; / web, three hundred.",
  "n1: 2000m CPU, 4096 Mi. n2: 4000m, 8192 Mi. Pods: api 500m, db 1800m, web 300m.", hold=0.5)
l(2, "With first fit, / ay pee eye goes to node one, leaving fifteen hundred. / D B doesn't fit there, so node two. / Web fits node one again.",
  "First-fit: api → n1, leaving 1500m. db doesn't fit there → n2. web fits n1 again: [n1, n2, n1].", hold=1)
l(2, "Best fit packs pods tight, / leaving whole nodes empty, to remove. / Spread picks the emptiest node, / for resilience.",
  "Best-fit (bin packing) packs pods tight, leaving whole nodes empty to remove. Spread picks the emptiest node, for resilience.", hold=1)
l(2, "If no node fits, / the pod stays pending: / insufficient memory.",
  "If no node fits, the pod stays Pending: \"0/5 nodes are available: insufficient memory\".", hold=0.5)

l(3, "Limits and probes. / Requests decide placement. / Limits cap what a container may use.")
l(3, "Go over the memory limit, / and it is O O M killed, then restarted. / Go over the C P U limit, / and it is only throttled.",
  "Go over the memory limit, and it is OOMKilled, then restarted. Go over the CPU limit, and it is only throttled.", hold=1)
l(3, "A liveness probe restarts a container that is stuck.", hold=0.5)
l(3, "A readiness probe keeps a pod out of the service / until it is ready, / like a pod warming its cache for sixty seconds.",
  "A readiness probe keeps a pod out of the Service until it is ready, like a pod warming its cache for 60 seconds.", hold=1)

l(4, "Rollouts and autoscaling. / A pod is the unit that gets scheduled. / A deployment manages replica sets of identical pods.",
  "Rollouts and autoscaling. A pod is the unit that gets scheduled. A Deployment manages ReplicaSets of identical pods.")
l(4, "A new version gets a new replica set. / It scales up as the old one scales down: / a rolling update.", hold=1)
l(4, "The horizontal pod autoscaler adds replicas / when C P U or requests per second climb.",
  "The Horizontal Pod Autoscaler adds replicas when CPU or requests per second climb.", hold=1)
l(4, "Stuck pending, or crash loop back off? / Start with kube control describe and the events, / then the logs.",
  "Stuck Pending, or CrashLoopBackOff? Start with kubectl describe and the events, then the logs.", hold=0.5)

l(5, "Recap. / You declare the desired state, / and controllers loop until reality matches.")
l(5, "The scheduler filters nodes by requests, / then scores them: pack or spread.")
l(5, "Memory over the limit is killed; C P U is throttled. / Liveness restarts, readiness holds back traffic.",
  "Memory over the limit is killed; CPU is throttled. Liveness restarts, readiness holds back traffic.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
