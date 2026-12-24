# Lesson video apis-06 · REST principles. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson six. / REST principles.", "Lesson 6: REST principles.")
l(0, "In this lesson: / nouns and verbs, / collections and nesting, / four oh four or four oh five, / and actions that aren't crud.",
  "In this lesson: nouns and verbs, collections and nesting, 404 or 405, and actions that aren't CRUD.", hold=0.5)

# beat 1: the film's scene 6, lines verbatim
l(1, "REST principles. / How do you design U R Ls that anyone can guess?", "REST principles. How do you design URLs that anyone can guess?")
l(1, "Resources are nouns. / Slash users, slash forty two, slash orders / is the orders of user forty two.", "Resources are nouns. /users/42/orders is the orders of user 42.", hold=1.5)
l(1, "The method is the verb, / so there's no slash get user or slash delete order.", "The method is the verb, so there's no /getUser or /deleteOrder.", hold=0.5)
l(1, "And every request stands on its own. / Nouns in the path, verbs in the method.")

l(2, "Collections and items. / A collection is a plural noun: / slash orders. / One item adds its I D.", "Collections and items. A collection is a plural noun: /orders. One item adds its id: /orders/42.", hold=0.5)
l(2, "Nest only for real containment: / order forty two's items / live at slash orders, slash forty two, slash items.", "Nest only for real containment: order 42's items live at /orders/42/items.", hold=1)
l(2, "Stop at one or two levels. / A review of a menu item / doesn't need the restaurant and the menu in its path.",
  "Stop at 1–2 levels. A review of a menu item doesn't need the restaurant and the menu in its path: /items/7/reviews.", hold=1)
l(2, "The payoff is a uniform interface. / Standard methods and status codes, / so every cache and client library already knows what to do.",
  "The payoff is a uniform interface: standard methods and status codes, so every cache and client library already knows what to do.", hold=0.5)

l(3, "Four oh four, or four oh five? / A router matches the path first, / then the method.", "404 or 405? A router matches the path first, then the method.")
l(3, "Delete, slash users. / The path exists, / but only get and post are allowed. / That's four oh five, / with an allow header listing them.",
  "DELETE /users: the path exists, but only GET and POST are allowed. That's 405, with Allow: GET, POST.", hold=1)
l(3, "Get, slash u s r s, a typo. / No route matches the path at all: / four oh four.", "GET /usrs, a typo. No route matches the path at all: 404.", hold=1)
l(3, "A segment that starts with a colon captures a value. / Slash users, slash colon I D, / matches slash users slash forty two, / with I D forty two.",
  'A segment that starts with ":" captures a value: /users/:id matches /users/42, with id = "42".', hold=1)
l(3, "Drop the query string and empty segments, / and try the routes in order.", "Drop the query string and empty segments, and try the routes in order.", hold=0.5)

l(4, "Actions that aren't crud. / How do you cancel an order?", "Actions that aren't CRUD. How do you cancel an order?", hold=0.5)
l(4, "Never with a get. / Post a cancellation, / as a sub-resource of the order, / or patch its status to cancelled.",
  "Never with a GET. POST /orders/42/cancellation, a sub-resource of the order, or PATCH its status to cancelled.", hold=1)
l(4, "Checkout works the same way: / post, slash carts, slash seven, slash checkout. / A pragmatic verb is fine, / as long as it uses post.",
  "Checkout works the same way: POST /carts/7/checkout. A pragmatic verb is fine, as long as it uses POST.", hold=1)
l(4, "And keep each request self-contained. / Then any server can answer it, / so scaling out and failover are simple.",
  "And keep each request self-contained. Then any server can answer it, so scaling out and failover are simple.", hold=1)

l(5, "Recap. / Plural nouns for collections, / an I D for each item, / nesting one or two levels deep.", "Recap. Plural nouns for collections, an id for each item, nesting 1–2 levels deep.")
l(5, "A path that doesn't exist: four oh four. / Known path, wrong method: / four oh five, with allow.", "A path that doesn't exist: 404. Known path, wrong method: 405 with Allow.")
l(5, "Model actions as sub-resources, / never as a get. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Model actions as sub-resources, never as a GET. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
