# Lesson video sysdesign-17 · Availability and redundancy. Scenes: 0 intro · 1-4 beats · 5 recap.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seventeen. / Availability and redundancy.", "Lesson 17: Availability and redundancy.")
l(0, "In this lesson: / nines and redundancy, / parts in series, / parts in parallel, / and recovering faster.",
  "In this lesson: nines and redundancy, parts in series, parts in parallel, and recovering faster.", hold=0.5)

# beat 1: the film's redundancy scene, its four lines verbatim
l(1, "Availability and redundancy. / Find every single point of failure.")
l(1, "Run two of everything, / so when one dies, the other takes over.", hold=1.5)
l(1, "Three nines, ninety nine point nine percent, / still allows almost nine hours down a year.", "Three nines, 99.9%, still allows almost 9 hours down a year.", hold=1)
l(1, "Four nines: under an hour. / Each extra nine costs far more.", "Four nines: under an hour. Each extra nine costs far more.")

l(2, "Parts in series. / A request must pass through every one of them.")
l(2, "A load balancer at ninety nine point nine nine, / an app at ninety nine point nine, / and a database at ninety nine point nine five.",
  "A load balancer at 99.99%, an app at 99.9%, and a database at 99.95%.", hold=0.5)
l(2, "Multiply them: / about ninety nine point eight four percent. / Lower than the weakest part.", "Multiply them: about 99.84%. Lower than the weakest part.", hold=1)
l(2, "Every hop you add / is one more way to fail.", hold=0.5)
l(2, "Downtime is one minus availability, / times five hundred twenty five thousand six hundred minutes a year. / Here, about eight hundred forty.",
  "Downtime = (1 − availability) × 525,600 minutes a year. Here, about 840 minutes.", hold=0.5)

l(3, "Parts in parallel. / With failover, the system is down only when every copy is down.")
l(3, "Two servers at ninety nine percent. / Each is down one percent of the time.", "Two servers at 99%. Each is down 1% of the time.", hold=0.5)
l(3, "Both down together: / one percent of one percent. / Availability: ninety nine point nine nine.", "Both down together: 1% of 1%. Availability: 99.99%.", hold=0.5)
l(3, "But that assumes independent failures. / Put both in one rack, on one power feed, / and one outage takes both.", hold=1)
l(3, "Spread copies across zones and power feeds, / and roll deploys out gradually.", hold=0.5)

l(4, "Availability is about M T B F, over M T B F plus M T T R: / time between failures, and time to repair.",
  "Availability ≈ MTBF ÷ (MTBF + MTTR): time between failures, and time to repair.")
l(4, "Fail once a month, / and take an hour to recover: / about ninety nine point eight six percent.", "Fail once a month (720 h) and take an hour to recover: about 99.86%.", hold=0.5)
l(4, "Recover in six minutes instead: / ninety nine point nine eight six. / Faster repair counts as much as fewer failures.",
  "Recover in 6 minutes instead: 99.986%. Faster repair counts as much as fewer failures.", hold=0.5)
l(4, "Repair time is detection plus recovery. / Health checks, automatic failover, / and one-click rollback shrink both.", hold=0.5)
l(4, "A provider at ninety nine point nine caps you there, / unless you add a second one, / or retry later and degrade gracefully.",
  "A provider at 99.9% caps you there, unless you add a second one, or retry later and degrade gracefully.", hold=1)

l(5, "Recap. / In series, multiply availabilities. / In parallel, multiply the chances of being down.")
l(5, "Redundancy only helps when failures are independent.")
l(5, "Downtime is one minus availability, times the minutes in a year.", "Downtime = (1 − A) × 525,600 minutes a year.")
l(5, "Detect and recover fast. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Detect and recover fast. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
