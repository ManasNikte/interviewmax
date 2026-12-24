# Lesson video prod-13 · The testing pyramid. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson thirteen. / The testing pyramid.", "Lesson 13: The testing pyramid.")
l(0, "In this lesson: / the three levels, / what each one catches, / sorting a test, / the ice cream cone, / and contract tests.",
  "In this lesson: the three levels, what each one catches, sorting a test, the ice-cream cone, and contract tests.")

# beat 1: the film's scene 13, lines verbatim
l(1, "The testing pyramid. / Many unit tests: / one function, in milliseconds.")
l(1, "Fewer integration tests: / your code with a real database.")
l(1, "A few end to end tests: / a real browser, through the whole app.", "A few end-to-end tests: a real browser, through the whole app.", hold=0.5)
l(1, "Lower is faster and cheaper. / Higher gives more confidence, but is slower.", hold=0.5)

l(2, "A unit test checks one module, in memory. / When it fails, it points at the broken function.", hold=1)
l(2, "An integration test runs your code against a real database, / started in a container.", hold=0.5)
l(2, "It catches a query that uses a column the real schema doesn't have. / A mock would just return what you told it.", hold=1)
l(2, "An end to end test drives the whole system, / through the browser or the public A P I. / Keep those for critical journeys, like checkout.", "An end-to-end test drives the whole system, through a browser or the public API. Keep it for key journeys, like checkout.", hold=1)

l(3, "To sort a test, look at what it really touches. / A browser, or a deployed system? / End to end, even if it also hits the database.", "Sort a test by what it really touches. A browser, or a deployed system? End-to-end, even if it also hits the database.", hold=1)
l(3, "Otherwise, a database, network, file system or queue: / integration. / Anything else, mocks included: unit.", "Otherwise, a database, network, filesystem or queue: integration. Anything else, mocks included: unit.", hold=1)
l(3, "Here: three unit, one integration, one end to end. / More unit than the rest: a pyramid.", "Here: 3 unit, 1 integration, 1 end-to-end. Unit ≥ integration ≥ end-to-end, and more unit than e2e: a pyramid.", hold=1)

l(4, "Forty browser tests, ten unit tests, / and a fifty minute build that fails at random. / That's an ice cream cone.", "40 browser tests, 10 unit tests, and a 50-minute build that fails at random. That's an ice-cream cone.", hold=1)
l(4, "First move: push logic checks down into unit and integration tests, / and keep a few end to end journeys.", "First move: push logic checks down into unit and integration tests, and keep a few end-to-end journeys.", hold=1)
l(4, "Shapes are a guide, not a law. / When most bugs live in wiring, / some teams favor integration tests: a trophy.", hold=1)
l(4, "Aim for the whole suite, on every pull request, in minutes.", hold=0.5)

l(5, "Contract tests. / Two teams own two services. / The consumer records what it relies on.", hold=0.5)
l(5, "The provider checks that contract in its own pipeline, / without running both together.", hold=1)
l(5, "Rename a field the consumer reads, / and the provider's build fails first.", hold=1)

l(6, "Recap. / Unit tests are fast and precise. / Integration tests catch real query bugs. / End to end covers key journeys.", "Recap. Unit tests are fast and precise. Integration tests catch real query bugs. End-to-end covers key journeys.")
l(6, "Sort by what a test touches: browser first, then real dependencies.")
l(6, "Avoid the cone, and check contracts between teams. / Now: the quiz, the exercises, the assignment, and the code problem.", "Avoid the cone, and check contracts between teams. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
