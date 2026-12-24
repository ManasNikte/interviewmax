# Lesson video apis-10 · Authentication. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson ten. / Authentication.", "Lesson 10: Authentication.")
l(0, "In this lesson: / keys, cookies and tokens, / where credentials go, / Basic and Bearer, / and keys and certificates.",
  "In this lesson: keys, cookies and tokens, where credentials go, Basic and Bearer, and keys and certificates.", hold=0.5)

# beat 1: the film's scene 10, lines verbatim
l(1, "Authentication. / Who is calling?", hold=0.5)
l(1, "An A P I key is a simple shared secret, / good for server to server.", "An API key is a simple shared secret, good for server to server.", hold=0.5)
l(1, "Sessions keep a cookie in the browser. / A J W T is a signed token / the server can check without a database lookup.", "Sessions keep a cookie in the browser. A JWT is a signed token the server can check without a database lookup.", hold=1)
l(1, "Send it as a bearer token, / and keep tokens short lived.", "Send it as a Bearer token, and keep tokens short-lived.")

l(2, "Where do credentials go? / In one header: / authorization, / then a scheme, / then the credentials.", "Where do credentials go? One header: Authorization: <scheme> <credentials>.", hold=0.5)
l(2, "Never in the U R L. / A key in the query string lands in server logs, / proxy logs, / browser history, / and the referer header of the next page.",
  "Never in the URL. ?api_key=abc123 lands in server logs, proxy logs, browser history, and the Referer of the next page.", hold=1)
l(2, "No credentials, or bad ones? / Four oh one, / with a www authenticate header, / naming the scheme to use.", "No credentials, or bad ones? 401, with a WWW-Authenticate header naming the scheme to use.", hold=1)
l(2, "Four oh one asks: who are you? / Four oh three says: I know you, but no. / Authentication comes first, / then authorisation.",
  "401 asks: who are you? 403 says: I know you, but no. Authentication comes first, then authorisation.", hold=0.5)

l(3, "Basic and Bearer. / Basic sends user, colon, password, / in base sixty four.", "Basic and Bearer. Basic sends user:password in base64.", hold=0.5)
l(3, "Base sixty four is an encoding, not encryption. / Anyone who sees it can decode it. / So use it only over T L S, / and prefer tokens.",
  "Base64 is an encoding, not encryption: YWxpY2U6czNjcmV0 → alice:s3cret. Use it only over TLS, and prefer tokens.", hold=1)
l(3, "To parse it, / split at the first space, / ignore the scheme's case, / check the base sixty four, / then split at the first colon, / because passwords may contain colons.",
  "To parse it: split at the first space, ignore the scheme's case, check the base64, then split at the first colon (passwords may contain colons).", hold=1)
l(3, "Bearer means whoever holds the token can use it. / Keep it short-lived, / and get new ones with a refresh token.", "Bearer means whoever holds the token can use it. Keep it short-lived, and get new ones with a refresh token.", hold=0.5)

l(4, "Keys and certificates. / An A P I key identifies an application, / not a person.", "Keys and certificates. An API key identifies an application, not a person.", hold=0.5)
l(4, "Store only its hash, / like a password. / Show the full key once, / and keep a short prefix to recognise it.", "Store only its hash, like a password. Show the full key once, and keep a short prefix to recognise it.", hold=1)
l(4, "Scope each key, and rotate it: / issue a new key, / let both work for a while, / then revoke the old one.", "Scope each key, and rotate it: issue a new key, let both work for a while, then revoke the old one.", hold=1)
l(4, "Between your own services, use mutual T L S: / both sides prove who they are, / with certificates.", "Between your own services, use mutual TLS: both sides prove who they are, with certificates.", hold=1)

l(5, "Recap. / Credentials go in the authorization header, / never in the U R L.", "Recap. Credentials go in the Authorization header, never in the URL.")
l(5, "Basic is only base sixty four, / so T L S only. / And keep bearer tokens short-lived.", "Basic is only base64, so TLS only. And keep Bearer tokens short-lived.")
l(5, "Hash keys at rest, and rotate them. / Missing or bad credentials: four oh one. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Hash keys at rest, and rotate them. Missing or bad credentials: 401. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
