# Lesson video micro-02 · Service boundaries (DDD). Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson two. / Service boundaries.", "Lesson 2: Service boundaries (DDD).")
l(0, "In this lesson: / cutting by capability, / bounded contexts, / finding seams in call counts, / and aggregates and context maps.",
  "In this lesson: cutting by capability, bounded contexts, finding seams in call counts, and aggregates and context maps.", hold=1)

# beat 1: the film's scene 2, lines verbatim
l(1, "Service boundaries. / Where do you cut?")
l(1, "Not by technical layer: / a U I service, a logic service, a data service. / Every feature then touches all three.", "Not by technical layer: a UI service, a logic service, a data service. Every feature then touches all three.")
l(1, "Cut by business capability: / orders, payments, inventory, shipping. / Domain driven design calls each one a bounded context.", hold=1)
l(1, "Good boundaries mean a change lands in one service.")

l(2, "Bounded contexts. / Listen to the language.")
l(2, "In billing, a customer is an account with a payment method. / In shipping, a customer is a name and an address.", hold=1)
l(2, "Same word, two meanings: / that is two contexts, / each with its own model and its own data.", hold=1)
l(2, "One team owns each context, / and a service should never span two of them.")

l(3, "Finding the seams. / Profile the monolith and count who calls whom.")
l(3, "Cart calls pricing nine hundred times. / Billing calls invoice five hundred. / Pricing calls catalog forty, / and cart calls catalog three.", "cart→pricing 900 · billing→invoice 500 · pricing→catalog 40 · cart→catalog 3", hold=1)
l(3, "Add both directions of a pair first, / then compare with a threshold, / say fifty.", "Add both directions of a pair first, then compare with a threshold, say 50.", hold=0.5)
l(3, "Coupled pairs merge, / and coupling is transitive. / Here you get three groups: / billing and invoice, / cart and pricing, / and catalog alone.", "Coupled pairs merge, and coupling is transitive. Three groups: billing + invoice, cart + pricing, and catalog alone.", hold=1.5)
l(3, "Two services that call each other forty times per request / are one model cut in half. / Merge them.", hold=0.5)

l(4, "Aggregates and context maps.")
l(4, "Inside a context, an aggregate is a consistency unit. / An order and its lines change together, / so the total always matches the lines.", "An aggregate is a consistency unit: an order and its lines change together, so the total always matches the lines.", hold=0.5)
l(4, "One transaction touches one aggregate. / Rules across aggregates or services / are kept with events, eventually.", hold=1)
l(4, "Between contexts, a context map names each relationship: / customer and supplier, / or conformist.", "Between contexts, a context map names each relationship: customer/supplier, or conformist.", hold=0.5)
l(4, "And when billing must read a messy legacy C R M, / an anti corruption layer translates its account / into billing's own words.", "And when Billing must read a messy legacy CRM, an anti-corruption layer translates its Account into Billing's own words.", hold=1)

l(5, "Recap. / Cut by business capability, / where a word keeps one meaning.")
l(5, "Sum the calls in both directions, / and group modules that stay coupled. / Chatty services belong together.")
l(5, "One transaction, one aggregate. / Protect your model from upstream mess with an anti corruption layer.", "One transaction, one aggregate. Protect your model from upstream mess with an anti-corruption layer.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
