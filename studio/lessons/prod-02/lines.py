# Lesson video prod-02 · Authorization. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson two. / Authorization.", "Lesson 2: Authorization.")
l(0, "In this lesson: / checking every request, / checking every object, / roles and inheritance, / and rules that need data.", hold=1)

# beat 1 = the film's scene 2, lines verbatim
l(1, "Authorization. / What you may do.")
l(1, "Check on the server, on every request. / Hiding a button protects nothing.", hold=0.5)
l(1, "Role based: editors may edit. / Attribute based: / you may edit only your own post.", "Role-based: editors may edit. Attribute-based: you may edit only your own post.", hold=1)
l(1, "Grant the least privilege. / No identity: four oh one. / Not allowed: four oh three.", "Grant the least privilege. No identity: 401. Not allowed: 403.", hold=0.5)

l(2, "Check every object. / Alice opens order one thousand and one. / It's hers.", "Check every object. Alice opens /orders/1001. It's hers.")
l(2, "She edits the U R L to one thousand and two, / and sees a stranger's order.", "She edits the URL to /orders/1002, and sees a stranger's order.", hold=1)
l(2, "She is logged in, / but nobody checked that order one thousand and two is hers. / This bug tops the O W A S P A P I list.", "Logged in, but nobody checked that 1002 is hers: broken object-level authorization, #1 in the OWASP API Top 10.", hold=0.5)
l(2, "So load the object, / and check its owner and tenant, on every route. / Some A P I s answer four oh four, / to hide that it exists.", "Load the object; check its owner and tenant, on every route. Some APIs answer 404, to hide that it exists.", hold=1)

l(3, "Roles and inheritance. / Users get roles. / Roles carry permissions, like invoices, read.", "Roles and inheritance. Users get roles; roles carry permissions, like invoices:read.")
l(3, "An editor inherits viewer, / so Ann, an editor, can read and write.", hold=0.5)
l(3, "Wildcards: / invoices star covers every invoice action. / Star alone covers everything.", "Wildcards: invoices:* covers every invoice action. * alone covers everything.", hold=0.5)
l(3, "Walk the inheritance with a seen set, / so a cycle can't loop forever.", hold=1)
l(3, "Deny by default. / No user: four oh one. / A known user without the grant: four oh three.", "Deny by default. No user: 401. A known user without the grant: 403. Undefined roles grant nothing.", hold=1)

l(4, "Rules that need data. / Managers may approve expenses under five thousand, / in their own department.", "Rules that need data. Managers may approve expenses under 5,000, in their own department.")
l(4, "With roles alone, / you need a role per department and limit: / role explosion.", hold=1)
l(4, "Attribute based rules read the facts directly: / same department, / and an amount under five thousand.", "Attribute-based rules read the facts directly: same department, and an amount under 5,000.", hold=1)
l(4, "Policy engines, like O P A or Cedar, / keep such rules as code, / tested for every role and action.", "Policy engines, like OPA or Cedar, keep such rules as code, tested for every role and action.", hold=0.5)

l(5, "Recap. / Check on the server, on every request, / for every object.", "Recap. Check on the server, on every request, for every object.")
l(5, "Roles grant permissions, inherited and wildcarded. / Everything else is denied.")
l(5, "When rules depend on data, use attributes, / and test the policy.")
l(5, "Four oh one: who are you? / Four oh three: not allowed. / Now: the quiz, the exercises, the assignment, and the code problem.", "401: who are you? 403: not allowed. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
