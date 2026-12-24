# Lesson video prod-01 · Authentication. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson one. / Authentication.", "Lesson 1: Authentication.")
l(0, "In this lesson: / hashes and sessions, / why slow matters, / checking a password, / one error for all, / and cookies and tokens.",
  "In this lesson: hashes and sessions, why slow matters, checking a password, one error, cookies and tokens.", hold=0.5)

# beat 1 = the film's scene 1, lines verbatim
l(1, "Authentication. / Proving who someone is.")
l(1, "Never store the password. / Store a slow, salted hash, / like bee crypt or argon two.", "Never store the password. Store a slow, salted hash, like bcrypt or Argon2.", hold=0.5)
l(1, "A salt per user makes equal passwords hash differently. / Slowness makes guessing expensive.")
l(1, "Then keep a session the server looks up, / or issue a signed token it only verifies.", hold=1)
l(1, "Sessions revoke at once. / Tokens skip the lookup, / but live until they expire.")

l(2, "Why slow? / S H A two fifty six and M D five are built for speed.", "Why slow? SHA-256 and MD5 are built for speed.")
l(2, "Against a stolen table, / a G P U tries billions of guesses a second, / salt or no salt.", "Against a stolen table, a GPU tries billions of guesses a second, salt or no salt.", hold=0.5)
l(2, "Argon two I D, tuned to a hundred milliseconds, / allows ten guesses a second, per core.", "Argon2id, tuned to 100 ms a hash, allows 10 guesses a second, per core.", hold=0.5)
l(2, "The salt has another job: / it defeats rainbow tables, / lists of hashes computed in advance.", "The salt has another job: it defeats rainbow tables, lists of hashes computed in advance.", hold=0.5)

l(3, "Checking a password. / The record: / scheme, iterations, salt, and hash.", "Checking a password. The record: scheme, iterations, salt and hash.")
l(3, "Validate it first, / then hash the salt and the attempt, / a hundred times over.", "Validate it first, then hash salt + \":\" + attempt, 100 times over.", hold=0.5)
l(3, "Compare in constant time: / every character. / An early exit leaks how much matched.", "Compare in constant time: every character. An early exit at the first mismatch leaks how much matched.", hold=1)
l(3, "Right password, but too few iterations? / Re-hash it now, while you hold the password.", "Right password, but fewer iterations than today's minimum? Re-hash it now, while you hold the password.", hold=1)

l(4, "One error for all. / Unknown email, or wrong password: / the same error.", "One error for all. Unknown email or wrong password: the same error.")
l(4, "And the same time. / If unknown emails fail in two milliseconds, / the speed tells which accounts exist.", "And the same time. If unknown emails fail in 2 ms, the speed tells which accounts exist.", hold=1)
l(4, "Hashing protects the database, not the form. / Rate limit login attempts, / and offer a second factor.", "Hashing protects the database, not the form. Rate-limit login attempts, and offer a second factor (MFA).", hold=1)

l(5, "Cookies and tokens. / A session cookie holds only a random I D.", "Cookies and tokens. A session cookie holds only a random ID.")
l(5, "Http only: scripts can't read it. / Secure: H T T P S only. / Same site: other sites can't send it.", "HttpOnly: scripts can't read it. Secure: HTTPS only. SameSite: other sites can't send it.", hold=0.5)
l(5, "Rotate the I D at login, / so a planted I D is useless.", "Rotate the ID at login, so a planted ID is useless.", hold=0.5)
l(5, "Tokens suit many services. / Keep them short lived, fifteen minutes, / renew with a refresh token, / and keep a deny list for emergencies.", "Tokens suit many services: short-lived (say 15 min), renewed by a refresh token, plus a deny-list for emergencies.", hold=1)

l(6, "Recap. / Store a slow, salted hash, / and re-hash when you raise the cost.", "Recap. Store a slow, salted hash, and re-hash when you raise the cost.")
l(6, "Compare in constant time, / fail the same way at the same speed, / and rate limit the form.", "Compare in constant time, fail the same way at the same speed, and rate-limit the form.")
l(6, "Sessions for your own app, tokens for many services. / Now: the quiz, the exercises, the assignment, and the code problem.", "Sessions for your own app, tokens for many services. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
