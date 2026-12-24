# Lesson video apis-13 · CORS. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson thirteen. / Cores.", "Lesson 13: CORS.")
l(0, "In this lesson: / the browser's guard, / origins, / the preflight, / cookies and the star, / and caching and limits.",
  "In this lesson: the browser's guard, origins, the preflight, cookies and the *, and caching and limits.")

# beat 1 = the film's scene 13, narration verbatim
l(1, "Cores. / A page from one site tries to call another site's A P I.", "CORS. A page from one site tries to call another site's API.", hold=0.5)
l(1, "The browser blocks it by default, / so a malicious page can't use your logged in session.", "The browser blocks it by default, so a malicious page can't use your logged-in session.", hold=1)
l(1, "The server can allow it / with an access control allow origin header, / naming the sites it trusts.", "The server can allow it with an Access-Control-Allow-Origin header, naming the sites it trusts.", hold=1.5)
l(1, "Cores is enforced by the browser, / not the server. / Your curl command ignores it.", "CORS is enforced by the browser, not the server. Your curl command ignores it.")

l(2, "What an origin is: / scheme, host, and port. / All three must match.", "What an origin is: scheme + host + port. All three must match.", hold=0.5)
l(2, "The page is https, app dot example dot com, port four four three. / Another path there is the same origin. / Plain http, or port eighty four forty three, is not.", "The page: https://app.example.com (port 443). Another path there: same origin. http://, or port 8443: not.", hold=1)
l(2, "And api dot example dot com is a different host, / so even your own A P I is cross origin.", "And api.example.com is a different host, so even your own API is cross-origin.", hold=0.5)

l(3, "The preflight. / Methods besides get, head, and post, / custom headers like authorization, / or a J S O N body / make the browser ask first.", "The preflight. Methods besides GET/HEAD/POST, custom headers (Authorization) or a JSON body: the browser asks first.")
l(3, "It sends options, / with the origin, / the method, / and the headers it wants.", "It sends OPTIONS, with Origin, Access-Control-Request-Method and Access-Control-Request-Headers.", hold=1)
l(3, "The server answers two oh four, / listing what's allowed. / Only then does the real request go out.", "The server answers 204, listing what's allowed. Only then does the real request go out.", hold=1)
l(3, "An unlisted header fails the preflight. / Header names are compared without case.", "An unlisted header fails the preflight (403). Header names are compared without case.", hold=1)

l(4, "Cookies and the star. / Allow origin star lets any site read the response, / but never with cookies. / The browser blocks that.", "Cookies and the *. Allow-Origin: * lets any site read the response, but never with cookies: the browser blocks that.", hold=1)
l(4, "So echo the exact origin that asked, / if it's on your list.", "So echo the exact origin that asked, if it's on your list.", hold=0.5)
l(4, "And add vary, origin, / so a shared cache can't hand one site's answer to another.", "And add Vary: Origin, so a shared cache can't hand one site's answer to another.", hold=1.5)

l(5, "Caching and limits. / Max age six hundred caches the preflight: / for ten minutes, calls skip the options trip.", "Caching and limits. Max-Age: 600 caches the preflight: for ten minutes, calls skip the OPTIONS trip.", hold=1)
l(5, "Cores doesn't protect your server. / Curl never asks. / Still authenticate every request.", "CORS doesn't protect your server. curl never asks. Still authenticate every request.", hold=1)
l(5, "Public widget routes without cookies may use the star. / Account routes list exact origins.", "Public widget routes without cookies may use *. Account routes list exact origins.", hold=0.5)

l(6, "Recap. / An origin is scheme, host, and port. / Non simple requests are preflighted, / and the server's allow headers decide.", "Recap. An origin is scheme + host + port. Non-simple requests are preflighted; the server's Allow headers decide.")
l(6, "No star with cookies: / echo the origin, with vary origin. / And authenticate anyway.", "No * with cookies: echo the origin, with Vary: Origin. And authenticate anyway.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
