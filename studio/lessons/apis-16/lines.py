# Lesson video apis-16 · Versioning. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson sixteen. / Versioning.", "Lesson 16: Versioning.")
l(0, "In this lesson: / two versions, / what breaks clients, / where the version lives, / one codebase, / and retiring version one.",
  "In this lesson: two versions, what breaks clients, where the version lives, one codebase, and retiring v1.")

# beat 1 = the film's scene 16, narration verbatim
l(1, "Versioning. / Your A P I will change, / but apps in the wild still call the old one.", "Versioning. Your API will change, but apps in the wild still call the old one.", hold=0.5)
l(1, "Put the version in the path, / slash v one, slash v two, / or in a header.", "Put the version in the path, /v1/, /v2/, or in a header.", hold=1)
l(1, "Old clients keep calling version one, / while new clients move to version two.", "Old clients keep calling v1, while new clients move to v2.", hold=1.5)
l(1, "Adding a field is safe. / Renaming or removing one breaks clients. / Never break them.")

l(2, "What breaks a client. / Phone apps stay installed for years, / so you can't make everyone upgrade.", "What breaks a client. Phone apps stay installed for years, so you can't make everyone upgrade.", hold=0.5)
l(2, "Safe: a new optional field, / a new endpoint, / or a new optional parameter.", "Safe: a new optional field, a new endpoint, or a new optional parameter.", hold=0.5)
l(2, "Breaking: renaming or removing a field, / changing its type, / like dollars becoming cents, / or a new required field.", "Breaking: renaming or removing a field, changing its type (19.99 dollars → 1999 cents), or a new required field.", hold=1)
l(2, "Clients must ignore unknown fields: / the tolerant reader. / Otherwise, every addition breaks them.", "Clients must ignore unknown fields: the tolerant reader. Otherwise, every addition breaks them.", hold=1)

l(3, "Where the version lives: / the path, / a header, / the accept type, / or a query parameter. / The first one present wins.", "Where the version lives: the path, a header, the Accept type, or a query parameter. The first one present wins.", hold=0.5)
l(3, "A version header of v one, / with query version three: / the header wins, / and version one is deprecated.", "/users + API-Version: v1 + ?version=3 → the header wins, and v1 is deprecated.", hold=1)
l(3, "A bad value, or a version you don't serve, / is a four hundred. / The path is most common: / easy to route, cache, and test. / Headers keep U R Ls clean, but get forgotten.", "A bad value or unserved version: 400. The path is most common: easy to route, cache, test. Headers get forgotten.", hold=1)

l(4, "One codebase. / Version two returns total cents, / and a customer object.", "One codebase. v2 returns total_cents, and a customer object.", hold=0.5)
l(4, "Version one is a translation layer: / cents back to dollars, / the object back to a name. / Additive changes go into both.", "v1 is a translation layer: cents back to dollars, the object back to a name. Additive changes go into both.", hold=1)
l(4, "Stripe pins each account to the A P I of its signup date, / and translates responses back, step by step.", "Stripe pins each account to the API of its signup date, and translates responses back, step by step.", hold=1.5)

l(5, "Retiring version one. / Send deprecation and sunset headers, / and tell people in the docs and by email.", "Retiring v1. Send Deprecation and Sunset headers, and tell people in the docs and by email.", hold=1)
l(5, "Measure traffic per version. / Remove version one after the sunset date, / once traffic is below the agreed level.", "Measure traffic per version. Remove v1 after the Sunset date, once traffic is below the agreed level.", hold=1.5)

l(6, "Recap. / Add freely. / Renames, removals, and type changes need a new version.", "Recap. Add freely. Renames, removals and type changes need a new version.")
l(6, "Clients ignore unknown fields. / Read the version from the path, header, accept, then query, / and serve old versions by translating.", "Clients ignore unknown fields. Version: path, header, Accept, then query. Serve old versions by translating.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
