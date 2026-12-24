# Lesson video micro-07 · Service discovery. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seven. / Service discovery.", "Lesson 7: Service discovery.")
l(0, "In this lesson: / the registry, / leases and expiry, / the T T L and safe shutdowns, / and client side versus server side discovery.",
  "In this lesson: the registry, leases and expiry, the TTL and safe shutdowns, and client- vs server-side discovery.", hold=1)

# beat 1: the film's scene 7, lines verbatim
l(1, "Service discovery. / Instances come and go, and their addresses change.")
l(1, "Each instance registers itself in a registry / and sends heartbeats.")
l(1, "Callers ask the registry where payments lives today. / Dead instances drop out.", hold=1)
l(1, "Consul, Eureka, / or Kubernetes D N S does it for you.", "Consul, Eureka, or Kubernetes DNS does it for you.")

l(2, "Leases. / Each registration has a time to live, / here thirty seconds.", "Leases. Each registration has a time to live (TTL), here 30 s.")
l(2, "An instance is alive while now, minus its last heartbeat, / is less than thirty.", "An instance is alive while now − last heartbeat < 30.", hold=0.5)
l(2, "Orders two registers at zero, / orders one at five, / and orders one sends a heartbeat at twenty five.", "orders-2 registers at 0, orders-1 at 5, and orders-1 sends a heartbeat at 25.", hold=1)
l(2, "At thirty one, orders two has expired. / At fifty five, orders one goes too: / thirty is not less than thirty.", "At 31, orders-2 has expired. At 55, orders-1 goes too: 55 − 25 = 30, and 30 is not < 30.", hold=1)
l(2, "A heartbeat after expiry is refused. / The instance must register again.", hold=0.5)

l(3, "Choosing the T T L. / With thirty second leases, / a crashed instance can still get calls for up to thirty seconds.", "Choosing the TTL. With 30 s leases, a crashed instance can still get calls for up to 30 seconds.", hold=0.5)
l(3, "Cut it to fifteen, and dead instances vanish sooner, / but heartbeats cost more, / and a long garbage collection pause can expire a healthy one.", "Cut it to 15 s and dead instances vanish sooner, but heartbeats cost more, and a long GC pause can expire a healthy one.", hold=1)
l(3, "To shut down safely, deregister first, / let in flight requests finish, / then exit.", "To shut down safely, deregister first, let in-flight requests finish, then exit.", hold=1)
l(3, "And report ready only when the instance can really serve, / not just when the process is up.", hold=0.5)

l(4, "Who picks the instance? / In client side discovery, like Eureka, / the caller asks the registry and picks one itself.", "Who picks the instance? In client-side discovery, like Eureka, the caller asks the registry and picks one itself.", hold=1)
l(4, "In server side discovery, / the caller uses one stable name, / and a proxy or D N S picks.", "In server-side discovery, the caller uses one stable name, and a proxy or DNS picks.", hold=1)
l(4, "In Kubernetes, that name is a Service: / payments dot shop dot s v c dot cluster dot local, / a stable virtual I P that routes only to ready pods.", "Kubernetes: the Service payments.shop.svc.cluster.local is a stable virtual IP that routes only to ready pods.", hold=1)

l(5, "Recap. / Alive means now, minus last seen, / is less than the T T L.", "Recap. Alive means now − last seen < TTL.")
l(5, "Short leases detect failures faster, / but cost traffic and false expiries.")
l(5, "Deregister before you stop, / and report ready only when you can serve.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
