# Lesson video apis-11 · Authorisation and OAuth 2.0. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eleven. / Authorisation and oh auth.", "Lesson 11: Authorisation and OAuth 2.0.")
l(0, "In this lesson: / scopes, / P K C E, / client credentials, / four oh one or four oh three, / and object checks.",
  "In this lesson: scopes, PKCE, Client Credentials, 401 or 403, and object-level checks.")

# beat 1 = the film's scene 11, narration verbatim
l(1, "Authorisation and oh auth. / Knowing who you are / is not the same as what you may do.", "Authorisation and OAuth 2.0. Knowing who you are is not the same as what you may do.")
l(1, "Roles and scopes decide that: / read orders, yes. / Delete users, no.", "Roles and scopes decide that: read orders, yes. Delete users, no.", hold=1)
l(1, "With oh auth, you sign in at the provider, / and the app gets a token with only the scopes you approved.", "With OAuth, you sign in at the provider, and the app gets a token with only the scopes you approved.", hold=1.5)
l(1, "The app acts for you / without ever seeing your password.")

l(2, "Authorization code with P K C E: / the flow for web and phone apps, / which can't keep a secret.", "Authorization Code + PKCE: the flow for web and phone apps, which can't keep a secret.")
l(2, "The app keeps a random code verifier, / and sends only its hash, the challenge. / After you approve, / a short lived code comes back.", "The app keeps a random code_verifier and sends only its hash, the code_challenge. You approve; a short-lived code comes back.", hold=0.5)
l(2, "A stolen code is useless: / trading it for a token needs the verifier.", "A stolen code is useless: trading it for a token needs the code_verifier.", hold=1)
l(2, "The real app gets an access token, / and with open I D connect, an I D token too. / Implicit and password grants are deprecated.", "The real app gets an access token, and with OpenID Connect an ID token too. Implicit and Password grants are deprecated.", hold=1)

l(3, "Client credentials: / a service gets a token for itself, / with no user.", "Client Credentials: a service gets a token for itself, with no user.")
l(3, "A nightly billing job sends its client I D and secret, / gets a token for invoices read, / and calls the A P I.", "A nightly billing job sends its client_id and client_secret, gets a token for invoices:read, and calls the API.", hold=0.5)
l(3, "No browser, no consent. / When the token expires, / it asks again.", "No browser, no consent. When the token expires, it asks again.", hold=0.5)

l(4, "Four oh one, or four oh three? / No valid token: / four oh one, invalid token.", "401 or 403? No valid token: 401 invalid_token.", hold=0.5)
l(4, "A valid token missing a scope: / four oh three, insufficient scope, / listing what's missing.", "A valid token missing a scope: 403 insufficient_scope, listing what's missing.", hold=0.5)
l(4, "Scopes nest. / Repo covers repo colon read, / but rep does not cover repo. / Match the name, / or the name plus a colon.", "Scopes nest: repo covers repo:read, but rep does not cover repo. Match the name, or the name + \":\".", hold=1)
l(4, "Least privilege: / keep read separate from write.", "Least privilege: keep read separate from write.")

l(5, "Object level checks. / Anna's token has orders read. / She asks for order ninety nine, / which belongs to Ben.", "Object-level checks. Ana's token has orders:read. She asks for GET /orders/99, which belongs to Ben.", hold=0.5)
l(5, "The scope check passes, / so without another check, / Anna reads Ben's order.", "The scope check passes, so without another check, Ana reads Ben's order.", hold=0.5)
l(5, "That's broken object level authorization, / number one on the oh wasp A P I top ten.", "That's Broken Object Level Authorization (BOLA): #1 on the OWASP API Security Top 10.")
l(5, "Check ownership on every object: / return four oh three, / or four oh four to hide it.", "Check ownership on every object: return 403, or 404 to hide that it exists.", hold=1)

l(6, "Recap. / Scopes limit each token. / Users' apps use code with P K C E, / services use client credentials.", "Recap. Scopes limit each token. Users' apps use Code + PKCE; services use Client Credentials.")
l(6, "No valid token is four oh one, / a missing scope is four oh three, / and always check ownership.", "No valid token: 401. A missing scope: 403. And always check ownership.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
