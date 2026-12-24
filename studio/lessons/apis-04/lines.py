# Lesson video apis-04 · Status codes. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson four. / Status codes.", "Lesson 4: Status codes.")
l(0, "In this lesson: / the four families, / success codes, / choosing a four hundred, / and what to retry.",
  "In this lesson: the four families, success codes, choosing a 4xx, and what to retry.", hold=0.5)

# beat 1: the film's scene 4, lines verbatim
l(1, "Status codes. / The first digit tells you who should act.")
l(1, "Two hundreds mean success: / two hundred okay, / two oh one created, / two oh four no content. / Three hundreds redirect.", "2xx means success: 200 OK, 201 Created, 204 No Content. 3xx redirects.", hold=0.5)
l(1, "Four hundreds are the client's fault: / bad request, / unauthorized, / forbidden, / not found, / conflict, / too many requests.", "4xx is the client's fault: 400 bad request, 401 unauthorized, 403 forbidden, 404 not found, 409 conflict, 429 too many requests.", hold=0.5)
l(1, "Five hundreds are the server's fault. / Never send two hundred with an error inside.", "5xx is the server's fault: 500, 502, 503. Never send 200 with an error inside.")

l(2, "Success, precisely. / Two hundred: / here is what you asked for.", "Success, precisely. 200 OK: here is what you asked for.", hold=0.5)
l(2, "Two oh one: / a post created something new, / and the location header points at it.", "201 Created: a POST created something new, and the Location header points at it.", hold=1)
l(2, "Two oh two: / accepted, but not done. / A report takes minutes, / so return a status U R L the client can poll.", "202 Accepted: queued, not done. A report takes minutes, so return a status URL the client can poll.", hold=1)
l(2, "Two oh four: / it worked, and there is nothing to send back, / like after a delete.", "204 No Content: it worked, and there is nothing to send back, like after a DELETE.", hold=1)

l(3, "Choosing a four hundred. / Ask in this order, / and stop at the first yes.", "Choosing a 4xx. Ask in this order, and stop at the first yes.")
l(3, "Too many requests? / Four twenty nine. / Body won't parse? / Four hundred. / No valid credentials? / Four oh one.",
  "Too many requests? 429. Body won't parse? 400. No valid credentials? 401.", hold=0.3)
l(3, "Known, but not allowed? / Four oh three. / Not there? / Four oh four. / Wrong method for this U R L? / Four oh five.",
  "Known caller, not allowed? 403. Not there? 404. Wrong method for this URL? 405.", hold=0.3)
l(3, "Clashes with the current state? / Four oh nine. / Parses, but makes no sense? / Four twenty two.",
  "Clashes with the current state, like a stale version? 409. Parses, but makes no sense? 422.", hold=1)
l(3, "Another customer's invoice: / four oh three, / or four oh four to hide that it exists. / An end date before the start date: / four twenty two.",
  "Another customer's invoice: 403 (or 404 to hide that it exists). An end date before the start date: 422, not 400.", hold=1)

l(4, "Retry, or not? / A four hundred fails again if you resend it unchanged.", "Retry, or not? A 4xx fails again if you resend it unchanged.", hold=0.5)
l(4, "A five hundred often succeeds later, / so retry with a growing pause.", "A 5xx often succeeds later, so retry with a growing pause (backoff).", hold=1)
l(4, "Four twenty nine and five oh three should say when, / with a retry after header.", "429 and 503 should say when, with a Retry-After header.", hold=1.5)
l(4, "And a two hundred with an error inside / counts as a success on every dashboard, / so the failure stays hidden.",
  "And a 200 with an error inside counts as a success on every dashboard, so the failure stays hidden.", hold=1)

l(5, "Recap. / Two oh one created, / two oh two queued, / two oh four, nothing to return.", "Recap. 201 created, 202 queued, 204 nothing to return.")
l(5, "Four oh one: who are you? / Four oh three: not allowed. / Four twenty two: well formed, but wrong.", "401: who are you? 403: not allowed. 422: well-formed, but wrong.")
l(5, "Retry five hundreds and four twenty nine with backoff, / never four hundreds unchanged.", "Retry 5xx and 429 with backoff, never 4xx unchanged.")
l(5, "Never hide an error in a two hundred. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Never hide an error in a 200. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
