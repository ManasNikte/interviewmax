# Lesson video micro-06 · API gateway. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson six. / A P I gateway.", "Lesson 6: API gateway.")
l(0, "In this lesson: / the front door, / matching routes, / aggregation and graceful degradation, / and one gateway per client type.",
  "In this lesson: the front door, matching routes, aggregation and graceful degradation, and one gateway per client type.", hold=1)

# beat 1: the film's scene 6, lines verbatim
l(1, "A P I gateway. / Clients shouldn't need to know fifty service addresses.", "API gateway. Clients shouldn't need to know fifty service addresses.")
l(1, "One front door: / it routes each request to the right service.")
l(1, "It also checks auth, / enforces rate limits, / and can merge several calls into one response.", hold=1)
l(1, "Keep it thin: / routing and policy, not business logic.")

l(2, "Matching routes. / A route is a method, a path pattern, and the services behind it.", hold=0.5)
l(2, "In slash users slash colon I D, / a segment that starts with a colon captures a parameter.", "In /users/:id, a segment that starts with ':' captures a parameter.", hold=0.5)
l(2, "For slash users slash forty two, question mark expand equals one, / drop the query string, split on slashes, / and I D is forty two. / The first matching route wins.", "For /users/42?expand=1: drop the query string, split on '/', and id = 42. The first matching route wins.", hold=1)
l(2, "No route matches the path? / Four oh four. / The path matches, but not the method, like delete? / Four oh five: method not allowed.", "No route matches the path? 404. The path matches, but not the method, like DELETE? 405: Method Not Allowed.", hold=1)

l(3, "Aggregation. / On a slow mobile network, / six calls to draw one screen is six slow round trips.", hold=0.5)
l(3, "Instead, the app makes one call. / The gateway fans out inside the data centre, / where calls are fast.", hold=0.5)
l(3, "It merges the answers into one body. / On a clashing key, the later service wins.", hold=1)
l(3, "If recommendations is down, / return what you have / with two oh six, partial content, / and list what is missing.", "If recommendations is down, return what you have with 206 Partial Content, and list what is missing.", hold=1)
l(3, "Only when every service is down, / return five oh three.", "Only when every service is down, return 503.", hold=1)

l(4, "Backends for frontends. / Web, mobile and partners each get their own thin gateway, / so they can evolve separately.", hold=0.5)
l(4, "Partners get their own rate limits. / Each gateway terminates T L S, / checks auth, / and stamps a request I D.", "Partners get their own rate limits. Each gateway terminates TLS, checks auth, and stamps a request ID.", hold=0.5)
l(4, "No business rules: / discounts belong in pricing, / or every price change becomes a gateway deploy.", hold=0.5)
l(4, "And since every request passes through it, / run several copies.", hold=0.5)

l(5, "Recap. / One front door, / with routes from method and path to services.")
l(5, "If no route has the path, four oh four. / If only the method is wrong, four oh five.", "No route has the path: 404. Only the method is wrong: 405.")
l(5, "Aggregate to save round trips, / degrade with two oh six, / and keep business logic out.", "Aggregate to save round trips, degrade with 206, and keep business logic out.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
