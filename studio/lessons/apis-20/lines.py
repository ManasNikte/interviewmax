# Lesson video apis-20 · Documentation and error design. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twenty. / Documentation and error design.", "Lesson 20: Documentation and error design.")
l(0, "In this lesson: / docs and errors, / spec first, / one error shape, / validation and leaks, / and colliding errors.",
  "In this lesson: docs and errors, spec first, one error shape, validation and leaks, and colliding errors.")

# beat 1 = the film's scene 20, narration verbatim
l(1, "Documentation and error design. / An A P I nobody understands / is an A P I nobody uses.", "Documentation and error design. An API nobody understands is an API nobody uses.", hold=0.5)
l(1, "An open A P I spec describes every endpoint, / and generates docs, clients and tests.", "An OpenAPI spec describes every endpoint, and generates docs, clients and tests.", hold=1)
l(1, "Errors should look the same everywhere: / a code, a message, / and details.", "Errors should look the same everywhere: a code, a message, and details.", hold=1.5)
l(1, "Write the error a tired developer / needs at two in the morning.", "Write the error a tired developer needs at 2 a.m.")

l(2, "Spec first. / Write the open A P I file before the code, / and review it like code.", "Spec first. Write the OpenAPI file before the code, and review it like code.", hold=0.5)
l(2, "It generates reference docs, / client S D Ks, / a mock server for the front end, / and contract tests.", "It generates reference docs, client SDKs, a mock server for the front end, and contract tests.", hold=1)
l(2, "Then add a five minute quick start, / copy and paste examples, / and every error, with what to do.", "Then add a 5-minute quick start, copy-paste examples, and every error, with what to do.", hold=1)

l(3, "One error shape: / problem details, R F C ninety four fifty seven. / Type, title, status, and detail.", "One error shape: Problem Details, RFC 9457. type, title, status, and detail.", hold=0.5)
l(3, "Add a stable code, / and a request I D to quote to support.", "Add a stable code, and a request_id to quote to support.", hold=0.5)
l(3, "Clients branch on the code, / never the message. / Messages get reworded. / Codes don't.", "Clients branch on the code, never the message. Messages get reworded; codes don't.", hold=1.5)

l(4, "Validation and leaks. / Two bad fields? / One four twenty two, / with an errors list sorted by field: / age, then email.", "Validation and leaks. Two bad fields? One 422, with an errors list sorted by field: age, then email.", hold=0.5)
l(4, "The detail says two validation errors, / or one validation error, singular.", "detail: \"2 validation errors\", or \"1 validation error\", singular.", hold=1)
l(4, "A five hundred must never show a stack trace, S Q L, or host names. / Say an unexpected error occurred, / give the request I D, / and keep the details in your logs.", "A 500 never shows stack traces, SQL or hosts. Say \"An unexpected error occurred\", give the request_id, log the rest.", hold=1)

l(5, "When errors collide, return one. / Priority: / internal, / unauthenticated, / forbidden, / not found, / conflict, / then validation.", "Collisions: return one. Priority: internal > unauthenticated > forbidden > not_found > conflict > validation.", hold=0.5)
l(5, "Order forty two is missing, / plus a bad field? / Not found wins: / four oh four, order forty two was not found.", "Order 42 is missing, plus a bad field? not_found wins: 404, \"order 42 was not found\".", hold=1)
l(5, "An error of unknown kind counts as internal: / a five hundred.", "An unknown error kind counts as internal: a 500.", hold=1)

l(6, "Recap. / One open A P I spec for docs, S D Ks, mocks, and tests.", "Recap. One OpenAPI spec for docs, SDKs, mocks and tests.")
l(6, "One error shape, with a stable code and a request I D. / No internals in a five hundred, / and the highest priority error wins.", "One error shape, with a stable code and a request_id. No internals in a 500; the highest-priority error wins.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
