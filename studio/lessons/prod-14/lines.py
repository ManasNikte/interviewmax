# Lesson video prod-14 · Writing good tests. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fourteen: / how to write good tests.", "Lesson 14: Writing good tests.")
l(0, "In this lesson: / the shape of a test, / asserting on behavior, / injecting the clock, / why coverage misleads, / and flaky or broken.",
  "In this lesson: the shape of a test, asserting on behaviour, injecting the clock, coverage, and flaky or broken.")

# beat 1: the film's scene 14, lines verbatim
l(1, "Good tests. / Arrange, act, assert: / set up, call once, check.", "Good tests. Arrange, act, assert: set up, call once, check.", hold=0.5)
l(1, "Doubles replace slow parts: / a stub returns an answer, / a mock checks the call, / a fake is a small working version.", hold=0.5)
l(1, "Pass the clock and the random seed in as arguments, / so tests are deterministic. / Flaky tests teach people to ignore red.", hold=0.5)
l(1, "And coverage is not correctness: / a line that ran / wasn't necessarily checked.")

l(2, "Name each test for one behavior, / like: rejects expired coupon.", "Name each test for one behaviour, like: rejects expired coupon.", hold=0.5)
l(2, "Assert on outputs and state, / not on internal calls.", hold=1)
l(2, "Unless the call is the behavior: / sends exactly one email. / Verifying that is a mock's job.", "Unless the call is the behaviour: sends exactly one email. Verifying that is a mock's job.", hold=1)
l(2, "A stub feeds inputs; a spy records calls. / A fake is a working in memory version, / like a repository that really saves and finds.", "A stub feeds inputs; a spy records calls. A fake is a working in-memory version: a repository that really saves and finds.", hold=1)

l(3, "This coupon check reads the clock inside, / so its answer depends on today.", "This coupon check reads the clock inside (datetime.now()), so its answer depends on today.", hold=0.5)
l(3, "Pass the time in. / Now test one second before expiry, / and one second after.", hold=1.5)
l(3, "Same for randomness: pass the seed. / Wait on a condition, never a sleep. / Avoid the real network, and reset shared state.", hold=1)

l(4, "Ninety five percent line coverage, / and a discount bug still shipped.", "95% line coverage, and a discount bug still shipped.", hold=0.5)
l(4, "The test ran the code, / but never asserted on the amount.", hold=1)
l(4, "Mutation testing changes the code, / say a minus into a plus, / and expects some test to fail. / Coverage is a floor, not a goal.", "Mutation testing changes the code (a minus into a plus) and expects a test to fail. Coverage is a floor, not a goal.", hold=1.5)

l(5, "Flaky or broken? / Read the C I history.", "Flaky or broken? Read the CI history.")
l(5, "Login, on commit c two: / one fail, one pass. / Same code, both results: flaky.", "test_login on commit c2: one fail, one pass. Same code, both results: flaky.", hold=1)
l(5, "Cart fails every run on its latest commit: / broken.", "test_cart fails every run on its latest commit: broken.", hold=1)
l(5, "Quarantine the flaky test, and fix its cause: / time, order, concurrency, or environment. / A broken test is a real failure: it blocks the merge.", "Quarantine the flaky test and fix its cause: time, order, concurrency, environment. A broken test blocks the merge.", hold=1)

l(6, "Recap. / Arrange, act, assert one behavior, / on outputs, not internals.", "Recap. Arrange, act, assert one behaviour, on outputs, not internals.")
l(6, "Inject the clock and the seed. / Never sleep.")
l(6, "Coverage is a floor; / mutation testing checks the checks. / Now: the quiz, the exercises, the assignment, and the code problem.", "Coverage is a floor; mutation testing checks the checks. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
