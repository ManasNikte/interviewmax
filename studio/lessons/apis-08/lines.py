# Lesson video apis-08 · Statelessness. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eight. / Statelessness.", "Lesson 8: Statelessness.")
l(0, "In this lesson: / sticky versus stateless, / where state lives, / signed tokens, / and revoking them.",
  "In this lesson: sticky versus stateless, where state lives, signed tokens, and revoking them.", hold=0.5)

# beat 1: the film's scene 8, lines verbatim
l(1, "Statelessness. / What if the server remembered you between requests?")
l(1, "Then every request would have to go back to that one machine.", hold=0.5)
l(1, "Instead, each request carries everything it needs: / who you are, and what you want.", hold=1)
l(1, "So any server can answer it, / and you scale by simply adding more servers.", hold=1.5)

l(2, "Where does state live? / Sticky sessions keep it in one server's memory.", hold=0.3)
l(2, "That server gets uneven load. / If it crashes, its sessions vanish, / and every deploy logs users out.", hold=1)
l(2, "Move each piece out. / Identity goes into a signed token. / The cart goes to a shared store, like Redis, / keyed by user I D.",
  "Move each piece out. Identity → a signed token. The cart → a shared store like Redis, keyed by user id.", hold=1)
l(2, "The client carries the rest: / page cursors, / and idempotency keys.", "The client carries the rest: page cursors and idempotency keys.", hold=0.5)
l(2, "Now any instance can serve any request, / and restarting one affects no one.", hold=1)

l(3, "Signed tokens. / Ours reads: / user, role, expiry, / then a signature.", "Signed tokens. Ours reads user|role|exp, then a signature: bob|user|2000.18507", hold=0.5)
l(3, "The server recomputes the signature, / from the payload and its secret. / If they match, / it trusts the claims, / with no database lookup.",
  "The server recomputes the signature from the payload and its secret. If they match, it trusts the claims, with no database lookup.", hold=1)
l(3, "Edit the role to admin, / and the signature no longer matches. / Rejected.", "Edit the role to admin, and the signature no longer matches. Rejected.", hold=1.5)
l(3, "Check in order. / Well formed? / Signature right? / Only then, expired? / At the expiry second, / it's already dead.",
  "Check in order: well-formed? Signature right? Only then: expired? At now = exp it's already dead.", hold=1)
l(3, "Split at the last dot, / and compare signatures in constant time.", "Split at the last dot, and compare signatures in constant time.", hold=0.5)

l(4, "The catch: / there's no session to delete. / A stolen token works until it expires.", hold=0.5)
l(4, "So keep access tokens short, / say fifteen minutes, / and renew them with a refresh token.", "So keep access tokens short, say 15 minutes, and renew them with a refresh token.", hold=1)
l(4, "Logout deletes the refresh token. / To cut a token off right now, / keep a deny list of its I D until it expires. / That's a little state, on purpose.",
  "Logout deletes the refresh token. To cut a token off right now, keep a denylist of its id until it expires: a little state, on purpose.", hold=1)

l(5, "Recap. / Every request carries what it needs: / token, I Ds, cursor, key.", "Recap. Every request carries what it needs: token, ids, cursor, key.")
l(5, "Shared state goes in a shared store, / so any server can answer.")
l(5, "Verify the signature before you read a claim, / and keep tokens short-lived. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Verify the signature before you read a claim, and keep tokens short-lived. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
