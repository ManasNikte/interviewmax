# Lesson video apis-03 · HTTP methods. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson three. / H T T P methods.", "Lesson 3: HTTP methods.")
l(0, "In this lesson: / what each verb does, / safe and idempotent, / put, patch or post, / and the damage a wrong verb does.",
  "In this lesson: what each verb does, safe and idempotent, PUT, PATCH or POST, and the damage a wrong verb does.", hold=0.5)

# beat 1: the film's scene 3, lines verbatim
l(1, "H T T P methods. / The verb says what you want done to a resource.", "HTTP methods. The verb says what you want done to a resource.")
l(1, "Get reads. / Post creates. / Put replaces the whole thing. / Patch changes part of it. / Delete removes it.", "GET reads. POST creates. PUT replaces the whole thing. PATCH changes part of it. DELETE removes it.", hold=1.5)
l(1, "Get, slash users, slash forty two / fetches one user. / Patch with a new email / changes only the email.", "GET /users/42 fetches one user. PATCH with a new email changes only the email.", hold=0.5)
l(1, "The gotcha: / a Get must never change anything. / Crawlers call it freely.", "The gotcha: a GET must never change anything. Crawlers call it freely.")

l(2, "Two promises. / A safe method changes nothing on the server: / get, head, options, and trace.", "Two promises. A safe method changes nothing on the server: GET, HEAD, OPTIONS, TRACE.", hold=0.7)
l(2, "An idempotent method has the same effect, / once or many times. / Every safe method is, / and so are put and delete.",
  "An idempotent method has the same effect once or many times. Every safe method is, and so are PUT and DELETE.", hold=0.7)
l(2, "Post, patch and connect are neither.", "POST, PATCH and CONNECT are neither.", hold=0.7)
l(2, "Delete order seven twice. / The second call returns four oh four, / but the order is gone either way. / Idempotency is about the server's state, / not the response.",
  "DELETE /orders/7 twice: the second call returns 404, but the order is gone either way. Idempotency is about server state, not the response.", hold=0.7)
l(2, "Method names ignore case: / lower-case get is still get. / And a name like purge is not a standard method.",
  "Method names ignore case: get is still GET. And a name like PURGE is not a standard method.", hold=0.7)

l(3, "Put, patch, or post? / Three ways to write.", "PUT, PATCH or POST? Three ways to write.")
l(3, "Put sends the whole new profile, / to a U R L you already know. / A field you leave out is gone.", "PUT sends the whole new profile to a URL you already know, /users/42. A field you leave out is gone.", hold=1)
l(3, "Patch sends only the change: / just the new email.", "PATCH sends only the change: just the new email.", hold=1)
l(3, "Post goes to the collection. / The server picks the I D: forty four. / Post it twice, / and you get two users.", "POST goes to the collection, /users. The server picks the id: 44. POST it twice, and you get two users.", hold=1)

l(4, "A wrong verb does real damage.", hold=0.3)
l(4, "A link that says get, slash emails, slash nine, slash delete / looks harmless. / Then a link prefetcher opens it, / and the email is gone.",
  "A link to GET /emails/9/delete looks harmless. Then a link prefetcher opens it, and the email is gone.", hold=1)
l(4, "Get responses can be cached and replayed too. / Never change state on get. / Use delete, slash emails, slash nine.", "GET responses can be cached and replayed too. Never change state on GET: use DELETE /emails/9.", hold=1)
l(4, "After a timeout, / retry safe and idempotent calls freely.", "After a timeout, retry safe and idempotent calls freely.", hold=0.5)
l(4, "But a post to payments may already have worked. / Send an idempotency key, / and the server replays the first answer, / instead of charging twice.",
  "But a POST /payments may already have worked. Send an Idempotency-Key, and the server replays the first answer instead of charging twice.", hold=1.5)

l(5, "Recap. / Safe methods change nothing. / Idempotent ones can be repeated.", "Recap. Safe methods change nothing. Idempotent ones can be repeated.")
l(5, "Get, head, options, trace are both. / Put and delete are idempotent. / Post, patch and connect are neither.", "GET, HEAD, OPTIONS, TRACE are both. PUT and DELETE are idempotent. POST, PATCH, CONNECT are neither.")
l(5, "Put replaces, / patch changes part, / post creates and the server picks the I D.", "PUT replaces, PATCH changes part, POST creates and the server picks the id.")
l(5, "Never change state on get. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Never change state on GET. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
