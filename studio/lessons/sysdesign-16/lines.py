# Lesson video sysdesign-16 · Proxies and API gateway. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson sixteen. / Proxies, and the A P I gateway.", "Lesson 16: Proxies and the API gateway.")
l(0, "In this lesson: / forward and reverse proxies, / edge work, / longest prefix routing, / and back ends for front ends.",
  "In this lesson: forward and reverse proxies, edge work, longest-prefix routing, and backends for frontends.", hold=0.5)

# beat 1: the film's proxies scene, its four lines verbatim
l(1, "Proxies and A P I gateways.", "Proxies and API gateways.")
l(1, "A forward proxy sits with the clients. / A reverse proxy sits in front of the servers.", hold=1)
l(1, "A gateway is a smart reverse proxy: / it checks auth, limits rates, and routes each path to its service.", hold=1.5)
l(1, "Everything passes through it, / so it can become the bottleneck.")

l(2, "A reverse proxy does the edge work for your servers. / Clients see one address.")
l(2, "The servers behind it stay hidden, / so you can replace them freely.", hold=0.5)
l(2, "It terminates T L S, / so servers behind it speak plain H T T P, / and it can balance, cache, and compress.",
  "It terminates TLS, so servers behind it speak plain HTTP, and it can balance, cache, and compress.")
l(2, "A forward proxy is the mirror image: / it acts for clients, / like an office network's way out.")
l(2, "A gateway adds the A P I concerns at the edge: / auth, rate limits, cores, validation, and logs.",
  "A gateway adds the API concerns at the edge: auth, rate limits, CORS, validation, and logs.")

l(3, "Routing. / Each route maps a path prefix to a service.")
l(3, "Slash A P I to the A P I service, / slash A P I slash users to the user service, / slash to the web app.",
  "/api → api-svc. /api/users → user-svc. / → web.")
l(3, "Slash A P I slash users slash forty two matches all three. / The longest prefix wins.",
  "/api/users/42 matches all three. The longest prefix wins: user-svc.")
l(3, "Whole segments only: / slash A P I matches slash A P I slash orders, / not slash apiary, which falls to the web app.",
  "Whole segments only: /api matches /api/orders, not /apiary, which falls through to the web app.", hold=0.5)
l(3, "Strip the prefix: / slash A P I slash orders slash seven / arrives as slash orders slash seven. / Strip it all, and slash is sent.",
  "Strip the prefix: /api/orders/7 arrives as /orders/7. Strip it all, and \"/\" is sent.", hold=0.5)
l(3, "With no matching route at all, / the gateway answers four oh four.", "With no matching route at all, the gateway answers 404.")

l(4, "Backend for frontend. / One mobile screen needs five services, / over a slow network.")
l(4, "Five round trips from the phone are slow. / A mobile gateway makes the calls near the services, / and returns one response for that screen.",
  "Five round trips from the phone are slow. A mobile gateway makes the calls near the services, and returns one response.")
l(4, "Keep business rules out of the gateway, / or every team ships through it.")
l(4, "Retry only idempotent routes, like a get. / Retrying a payment post could charge twice.", "Retry only idempotent routes, like a GET. Retrying a payment POST could charge twice.")
l(4, "It is on every request path, / so run several instances behind health checks: / never a single point of failure.",
  "It is on every request path: run several instances behind health checks, never a single point of failure.")

l(5, "Recap. / A reverse proxy speaks for servers: / one address, T L S, caching. / A forward proxy speaks for clients.",
  "Recap. A reverse proxy speaks for the servers: one address, TLS, caching. A forward proxy speaks for the clients.")
l(5, "Gateways route by the longest whole-segment prefix, / strip it if told, / and return four oh four on no match.",
  "Gateways route by the longest whole-segment prefix, strip it if told, and return 404 when nothing matches.")
l(5, "Cross-cutting concerns live at the edge. / Business rules do not.")
l(5, "Run it redundantly. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Run it redundantly. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
