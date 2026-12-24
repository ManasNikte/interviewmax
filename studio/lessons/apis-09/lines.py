# Lesson video apis-09 · JSON and serialisation. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nine. / Jason and serialisation.", "Lesson 9: JSON and serialisation.")
l(0, "In this lesson: / objects on the wire, / six types and their traps, / conventions, / and validating with a schema.",
  "In this lesson: objects on the wire, six types and their traps, conventions, and validating with a schema.", hold=0.5)

# beat 1: the film's scene 9, lines verbatim
l(1, "Jason and serialisation. / Objects in memory can't travel down a wire.", "JSON and serialisation. Objects in memory can't travel down a wire.")
l(1, "Serialising turns them into text, / like Jason, / and the other side parses them back.", "Serialising turns them into text, like JSON, and the other side parses them back.", hold=1.5)
l(1, "Keys and strings in quotes, / numbers, true or false, / lists and nested objects.", hold=0.5)
l(1, "Never trust what arrives. / Validate every field before you use it.", hold=0.5)

l(2, "Jason has six types: / object, array, string, number, / true or false, / and null. / Nothing else.", "JSON has six types: object, array, string, number, boolean and null. Nothing else.", hold=0.5)
l(2, "In JavaScript every number is a double. / An I D above two to the fifty three gets rounded: / it ends in nine nine three on the server, / and nine nine two in the browser. / Send big I Ds as strings.",
  "In JavaScript every number is a double. An id above 2^53 gets rounded: …993 on the server, …992 in the browser. Send big ids as strings.", hold=1)
l(2, "There's no date type. / Write dates in I S O eight six oh one format, / in U T C, ending in Z.", 'There\'s no date type. Write dates in ISO 8601, in UTC: "2026-12-21T10:00:00Z".', hold=1)
l(2, "Never send money as a float. / Send the amount in cents, / nineteen ninety nine, / with the currency beside it.", 'Never send money as a float: "amount": 1999 (cents), "currency": "EUR".', hold=1)

l(3, "Pick one casing, / snake case or camel case, / and use it everywhere.", "Pick one casing, snake_case or camelCase, and use it everywhere.", hold=0.5)
l(3, "Absent and null mean different things. / In a patch, leaving nickname out means: / don't touch it. / Sending null means: / clear it.",
  "Absent and null mean different things. In a PATCH, leaving nickname out means: don't touch it. Sending null means: clear it.", hold=1.5)
l(3, "Between your own busy services, / binary formats like Protobuf are smaller and faster, / with a strict schema. / But people can't read them.",
  "Between your own busy services, binary formats like Protobuf are smaller and faster, with a strict schema. But people can't read them.", hold=1)

l(4, "Validate with a schema. / Jason Schema describes the shape: / types, required keys, allowed values.", "Validate with a schema. JSON Schema describes the shape: types, required keys, allowed values.", hold=0.5)
l(4, "This one wants an integer I D, / and a string email. / The payload sends seven point five, / and no email.", "This one wants an integer id and a string email. The payload sends 7.5, and no email.", hold=0.5)
l(4, "Walk from the root, dollar. / Missing keys first: / email, required. / Then each property: / I D, expected integer.",
  "Walk from the root, $. Missing keys first: $.email: required. Then each property: $.id: expected integer.", hold=1)
l(4, "A wrong type stops that branch. / True is not a number, / and seven point five is not an integer.", "A wrong type stops that branch. true is not a number, and 7.5 is not an integer.", hold=0.5)
l(4, "Array items add their index to the path, / and extra keys fail, / when additional properties is false.",
  "Array items add their index: $.tiers[2].price. Extra keys fail when additionalProperties is false.", hold=1)

l(5, "Recap. / Six types. / Big I Ds as strings, / dates in I S O eight six oh one, / money in whole cents.", "Recap. Six types. Big ids as strings, dates in ISO 8601, money in whole cents.")
l(5, "One casing everywhere, / and null is not the same as absent.")
l(5, "Validate every payload against a schema. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Validate every payload against a schema. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
