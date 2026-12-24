# Lesson video apis-01 · What an API is. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson one. / What is an A P I?", "Lesson 1: What an API is.")
l(0, "In this lesson: / the contract, / what can change, / checking requests, / and outside-in design.",
  "In this lesson: the contract, what can change, checking requests, and outside-in design.", hold=0.2)

# beat 1: the film's scene 1, lines verbatim
l(1, "What an A P I is. / Two programs need to talk, / without knowing each other's insides.", "What an API is. Two programs need to talk, without knowing each other's insides.")
l(1, "An A P I is a contract: / what you can ask for, / in what format, / and what comes back.", "An API is a contract: what you can ask for, in what format, and what comes back.", hold=1)
l(1, "Ask the weather service for London, / and you get back the temperature, / in a shape you can rely on.")
l(1, "The rule: / the contract is the product. / Change the inside, / keep the promise.", "The rule: the contract is the product. Change the inside, keep the promise.")

l(2, "What is in the contract? / Everything a client sees: / paths, fields, headers, / status codes and errors.",
  "What is in the contract? Everything a client sees: paths, methods, fields, headers, status codes and errors.", hold=0.5)
l(2, "Rewrite the order service from Python to Go, / and keep all of that the same. / The clients notice nothing.",
  "Rewrite the order service from Python to Go, and keep all of that the same. The clients notice nothing.", hold=0.6)
l(2, "The database table is not in the contract. / Leak its name, / and every refactor breaks a client.",
  "The database table is not in the contract. Leak its name, and every refactor breaks a client.", hold=0.5)
l(2, "Rename one field, / total, to amount, / and every client breaks at once.", "Rename one field, total → amount, and every client breaks at once.", hold=0.6)
l(2, "Web A P Is are usually H T T P and Jason, / but libraries, system calls and queues are A P Is too.",
  "Web APIs are usually HTTP + JSON, but libraries, system calls and message queues are APIs too.", hold=0.5)

l(3, "Check requests at the door, / before any business logic runs.", "Check requests at the door, before any business logic runs.", hold=0)
l(3, "The contract: / post, slash orders, / a string S K U, / and a number Q T Y.", "The contract: POST /orders, with a string sku and a number qty.", hold=0.3)
l(3, "This request sends put, / to slash order, / with no S K U, / and Q T Y as the text two.", 'This request sends PUT to /order, with no sku, and qty as the text "2".', hold=1)
l(3, "Collect every problem in one list, / and reply four hundred, / with all four.",
  "Collect every problem in one list, and reply 400 Bad Request with all four.", hold=1)
l(3, "Stop at the first error, / and the client needs four round trips / to fix them one by one.", "Stop at the first error, and the client needs four round trips to fix them one by one.", hold=0.5)
l(3, "Traps: / the method ignores case, / true is not a number, / and a null body has no fields.",
  "Traps: the method ignores case, true/false is not a number, and a null body has no fields.", hold=0.5)

l(4, "Design from the outside in. / Start from what the client needs, / not from your tables.", "Design outside-in. Start from what the client needs, not from your tables.")
l(4, "A library app shows a member's loans: / each book's title, and its due date.", "A library app shows a member's loans: each book's title and its due date.", hold=0)
l(4, "One endpoint per table means / one call for the loans, / then one per book. / Four round trips, tied to your schema.",
  "One endpoint per table means one call for the loans, then one per book. 4 round trips, tied to your schema.", hold=0.5)
l(4, "Design for the screen instead. / Get, slash me, slash loans, / returns exactly that, in one call.", "Design for the screen instead: GET /me/loans returns exactly that, in one call.", hold=0.8)
l(4, "Name the failures too: / a hold on a missing book is four oh four, / holding it twice is four oh nine.",
  "Name the failures too: a hold on a missing book is 404 Not Found; holding it twice is 409 Conflict.", hold=1)

l(5, "Recap. / Every A P I is a contract: / what you may ask, / and what you get back.", "Recap. An API is a contract: what you may ask, how, and what you get back.")
l(5, "Change the inside freely, / validate at the door, / and report every problem at once.", "Change the inside freely, validate at the door, and report every problem at once.")
l(5, "Design from the client's use cases. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Design from the client's use cases. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
