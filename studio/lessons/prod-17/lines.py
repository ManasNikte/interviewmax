# Lesson video prod-17 · Kubernetes basics. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seventeen. / Kubernetes basics.", "Lesson 17: Kubernetes basics.")
l(0, "In this lesson: / pods, deployments and services, / the control plane, / one reconcile pass, / and labels and selectors.",
  "In this lesson: pods, deployments and services, the control plane, one reconcile pass, and labels and selectors.")

# beat 1: the film's scene 17, lines verbatim
l(1, "Kubernetes. / A pod is one or more containers / sharing one network address.")
l(1, "A deployment declares the desired state: / three replicas.", hold=0.5)
l(1, "Controllers fix any gap between desired and actual. / Kill a pod, and a new one appears.", hold=1)
l(1, "A service gives the pods one stable name, / and spreads traffic across the ready ones.", hold=0.5)

l(2, "You don't run steps. / You submit Yaml: / three replicas of web, version one point four.", "You don't run steps. You submit YAML: 3 replicas of web:1.4.", hold=0.5)
l(2, "The A P I server stores it in E T C D. / Controllers loop: observe, compare, act, repeat.", "The API server stores it in etcd. Controllers loop: observe, compare, act, repeat.", hold=1)
l(2, "The scheduler places each pod on a node, / and the kubelet on that node runs it.", hold=1)
l(2, "A deployment owns a replica set, which owns the pods. / Change the image, / and a new replica set takes over.", "A Deployment owns a ReplicaSet, which owns the pods. Change the image, and a new ReplicaSet takes over.", hold=1.5)

l(3, "One reconcile pass. / Desired: three web pods. / Actual: web a running, web b failed.", "One reconcile pass. Desired: 3 web pods (web:1.4). Actual: web-a Running, web-b Failed.", hold=0.5)
l(3, "Delete the failed pod. / One good pod is left, so create two.", hold=1.5)
l(3, "Pods of an app no longer desired, / or with an old image, are deleted too. / Pending pods count as good, / or you'd overshoot.", "Pods of an app no longer desired, or with an old image, are deleted too. Pending pods count as good, or you'd overshoot.", hold=1)
l(3, "Too many? Keep running pods first, then by name, / and delete the rest.", hold=1)
l(3, "Run it again on the result, and it returns nothing. / That's idempotent: / safe to repeat, and it recovers from missed events.", hold=1)

l(4, "Pods are replaced, and get new I P addresses. / So clients call a service: / a stable name, over the pods its selector matches.", "Pods are replaced, and get new IP addresses. So clients call a Service: a stable name, over the pods its selector matches.", hold=1)
l(4, "Cluster I P works inside the cluster. / Node port or load balancer expose it outside, / and an Ingress routes H T T P by path.", "ClusterIP works inside the cluster. NodePort or LoadBalancer expose it outside, and an Ingress routes HTTP by path.", hold=1)
l(4, "Selector app: web, but the pods say app: website? / No endpoints. / Both look healthy, but every call fails.", "Selector app: web, but the pods say app: website? No endpoints. Both look healthy, but every call fails.", hold=1)

l(5, "Recap. / Declare the desired state; / controllers reconcile it, again and again.", "Recap. Declare the desired state; controllers reconcile it, again and again.")
l(5, "Delete bad pods, count pending ones, / and create only the difference.")
l(5, "Call services, not pods, / and check endpoints when a selector misses. / Now: the quiz, the exercises, the assignment, and the code problem.", "Call Services, not pods, and check endpoints when a selector misses. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
