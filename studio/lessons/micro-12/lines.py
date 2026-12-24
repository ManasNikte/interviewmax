# Lesson video micro-12 · Event sourcing. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twelve. / Event sourcing.", "Lesson 12: Event sourcing.")
l(0, "In this lesson: / events instead of state, / state as a fold, / replaying a messy log, / and snapshots and versions.",
  "In this lesson: events instead of state, state as a fold, replaying a messy log, and snapshots and versions.", hold=1)

# beat 1 = the film's event sourcing scene, its four lines verbatim
l(1, "Event sourcing. / Instead of storing the current state, / store every change as an event.")
l(1, "Account opened. Deposited one hundred. / Withdrew thirty. Deposited fifty.", "Account opened. Deposited 100. Withdrew 30. Deposited 50.")
l(1, "Replay the events in order / to rebuild the state: / a balance of one hundred and twenty.", "Replay the events in order to rebuild the state: a balance of 120.", hold=1)
l(1, "You get a full audit trail and time travel, / but you need snapshots, and schemas that evolve.")

l(2, "State is a fold. / The log is the source of truth. / Each event updates the state, one at a time.",
  "State is a fold. The log is the source of truth. state = apply(state, event), one event at a time.")
l(2, "Opened: balance zero. / Deposited one hundred: one hundred. / Withdrawn thirty: seventy. / Three events applied, so version three.",
  "Opened: balance 0. Deposited 100: 100. Withdrawn 30: 70. Three events applied, so version 3.", hold=1)
l(2, "Stop the replay after event two, / and you see the balance back then: one hundred. / That settles a dispute from months ago.",
  "Stop the replay after event 2 (upTo = 2), and you see the balance back then: 100. That settles a dispute from months ago.", hold=1)
l(2, "A plain table row keeps only the latest value. / The history is gone.", hold=0.5)
l(2, "Events are facts in the past tense. / Never edit or delete one. / A wrong deposit gets a new event: deposit corrected.",
  "Events are facts in the past tense. Never edit or delete one. A wrong deposit gets a new event: DepositCorrected.", hold=1)

l(3, "Replaying a messy log. / Delivery is at least once, / so events can arrive out of order, or twice.",
  "Replaying a messy log. Delivery is at-least-once, so events can arrive out of order, or twice.")
l(3, "Sort by sequence number, / and apply each number only once. / The duplicate deposit is skipped.",
  "Sort by sequence number (seq), and apply each seq only once. The duplicate deposit is skipped.", hold=1)
l(3, "Then check the rules. / Withdrawing more than the balance? Skip it. / A deposit to an account never opened? Skip it.",
  "Then check the rules. Withdrawing more than the balance? Skip it. A deposit to an account never opened? Skip it.", hold=1)
l(3, "The version counts only the events applied.", hold=0.5)

l(4, "Snapshots and versions. / Two million events are too slow to replay each time.",
  "Snapshots and versions. 2 million events are too slow to replay each time.")
l(4, "Save a snapshot of the state at some version, / then replay only the events after it. / The log stays complete.", hold=1)
l(4, "Two writers load version seven, / and both append, expecting version seven.",
  "Two writers load version 7, and both append, expecting version 7.", hold=0.5)
l(4, "The first wins: the stream is now at eight. / The second is rejected, reloads, and retries.",
  "The first wins: the stream is now at 8. The second is rejected, reloads, and retries. No update is lost.", hold=1)
l(4, "When an event's shape changes, / an upcaster converts old versions as they are read.", hold=1)

l(5, "Recap. / The event log is the truth, / and state is a fold over it.")
l(5, "Events are immutable facts; / corrections are new events.")
l(5, "Replay in order, once each, skipping invalid events.", "Replay in seq order, once each, skipping invalid events; stop early to see the past.")
l(5, "Snapshots cut replay time, / and expected versions stop lost updates. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Snapshots cut replay time, and expected versions stop lost updates. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
