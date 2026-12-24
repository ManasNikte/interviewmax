# Lesson video apis-18 · REST vs GraphQL vs gRPC. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eighteen. / REST, graph Q L, and G R P C.", "Lesson 18: REST vs GraphQL vs gRPC.")
l(0, "In this lesson: / three styles, / over fetching, / selecting fields, / graph Q L's costs, / and choosing.",
  "In this lesson: three styles, over-fetching, selecting fields, GraphQL's costs, and choosing.")

# beat 1 = the film's scene 18, narration verbatim
l(1, "REST, graph Q L, or G R P C?", "REST, GraphQL, or gRPC?", hold=0.5)
l(1, "REST is simple, / and its responses cache well.", hold=1)
l(1, "With graph Q L, / the client asks for exactly the fields it needs, / from one endpoint.", "With GraphQL, the client asks for exactly the fields it needs, from one endpoint.", hold=1.5)
l(1, "G R P C sends compact binary protobufs over H T T P two. / Fast, and great between services.", "gRPC sends compact binary protobufs over HTTP/2. Fast, and great between services.", hold=1)

l(2, "Over and under fetching. / A phone screen shows a user, / their last five orders, / and each order's items.", "Over- and under-fetching. A phone screen shows a user, their last 5 orders, and each order's items.", hold=0.5)
l(2, "With REST: / one call for the user, / one for the orders, / five for the items. / Seven round trips, / each carrying fields the screen never shows.", "With REST: 1 call for the user, 1 for the orders, 5 for the items. 7 round trips, each carrying unused fields.", hold=1)
l(2, "Graph Q L sends one query, shaped like the screen, / and gets it all in one round trip.", "GraphQL sends one query, shaped like the screen, and gets it all in one round trip.", hold=1.5)

l(3, "Selecting fields. / Name, and posts with title, / returns only those keys, / and the inner selection applies to every post.", "Selecting fields. { name posts { title } } returns only those keys; the inner selection applies to every post.", hold=1)
l(3, "An alias renames: / author, colon, name / returns the name as author.", "An alias renames: { author: name } returns the name as \"author\".", hold=1)
l(3, "A missing field comes back null, / and plain values are copied as they are.", "A missing field comes back null, and plain values are copied as they are.", hold=1)

l(4, "Graph Q L's costs. / Fetch posts for ten users one by one, / and that's eleven queries: / the N plus one problem.", "GraphQL's costs. Fetch posts for 10 users one by one, and that's 11 queries: the N+1 problem.", hold=1)
l(4, "A data loader batches them / into one query per level.", "A DataLoader batches them into one query per level.", hold=1)
l(4, "Caching is harder: / every query is a post to one U R L. / Use persisted queries, / and limit query depth and cost.", "Caching is harder: queries are POSTs to one URL. Use persisted queries, and limit query depth and cost.", hold=1)

l(5, "G R P C. / A proto file is the contract, / and generates typed clients. / Small binary messages share one H T T P two connection, / and can stream both ways.", "gRPC. A .proto contract generates typed clients. Small binary messages share one HTTP/2 connection, and stream.", hold=1)
l(5, "Browsers need G R P C web, / through a proxy.", "Browsers need gRPC-Web, through a proxy.", hold=0.5)
l(5, "So choose by client: / REST for partners, / graph Q L for apps with many screens, / G R P C between internal services.", "Choose by client: REST for partners, GraphQL for apps with many screens, gRPC between internal services.", hold=1)

l(6, "Recap. / REST is simple and caches well, / but over and under fetches.", "Recap. REST is simple and caches well, but over- and under-fetches.")
l(6, "Graph Q L fetches exactly the selected fields, / if you batch resolvers and limit cost. / G R P C is fast and typed, / but browsers need a proxy.", "GraphQL: exactly the selected fields, if you batch resolvers and limit cost. gRPC: fast, typed; browsers need a proxy.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
