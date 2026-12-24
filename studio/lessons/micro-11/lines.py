# Lesson video micro-11 · Saga pattern. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eleven. / The saga pattern.", "Lesson 11: The saga pattern.")
l(0, "In this lesson: / local steps with undo steps, / compensating in reverse, / the pivot step and pending states, / and who runs the saga.",
  "In this lesson: local steps with undo steps, compensating in reverse, the pivot step and pending states, and who runs the saga.", hold=1)

# beat 1 = the film's saga scene, its four lines verbatim
l(1, "The saga pattern. / One business action spans several services, / and there is no global transaction.")
l(1, "So chain local transactions: / create order, take payment, reserve stock.", hold=1)
l(1, "If reserving stock fails, / run compensating steps backwards: / refund the payment, cancel the order.", hold=1.5)
l(1, "Choreographed by events, or run by an orchestrator. / Each step must be undoable.")

l(2, "Compensate in reverse. / Checkout runs four steps: / create order, reserve stock, charge card, ship order.",
  "Compensate in reverse. Checkout runs four steps: createOrder, reserveStock, chargeCard, shipOrder.")
l(2, "Each finished step goes on a stack. / Charge card fails. / It never finished, so it needs no undo.",
  "Each finished step goes on a stack. chargeCard fails. It never finished, so it needs no undo.", hold=1)
l(2, "Pop the stack: / release stock first, / then cancel order. / Last done, first undone.",
  "Pop the stack: releaseStock first, then cancelOrder. Last done, first undone.", hold=1)
l(2, "A compensation is a new business action, not a rollback. / It must be idempotent, / and retried until it succeeds.",
  "A compensation is a new business action (a refund, a release), not a rollback. Idempotent, and retried until it succeeds.", hold=1)
l(2, "A step with nothing to undo, like an email, / is skipped.", "A step with nothing to undo, like an email, is skipped.")

l(3, "The pivot step. / Some steps cannot be undone. / Once the parcel ships, it is gone.")
l(3, "So put the irreversible step last, / after every step that can still fail.", hold=1)
l(3, "Sagas also lack isolation. / Each step commits at once, / so other requests can see a reserved, but unpaid order.",
  "Sagas also lack isolation. Each step commits at once, so other requests can see a reserved but unpaid order.", hold=1)
l(3, "So keep the order pending: / a semantic lock that says, not final yet.",
  "So keep the order PENDING: a semantic lock that says \"not final yet\".", hold=0.5)
l(3, "It turns confirmed only after the last step, / so no confirmed order is ever undone.",
  "It turns CONFIRMED only after the last step, so no confirmed order is ever undone.", hold=1)

l(4, "Who runs the saga? / Why not two phase commit?", "Who runs the saga? Why not two-phase commit (2PC)?")
l(4, "Two phase commit holds locks until a coordinator decides. / If it stalls, every service is stuck waiting.",
  "2PC holds locks until a coordinator decides. If it stalls, every service is stuck waiting: availability is chained.", hold=1)
l(4, "Choreography: / services react to each other's events. / Loose, but with many steps, hard to follow.",
  "Choreography: services react to each other's events. Loose, but with many steps, hard to follow.", hold=0.5)
l(4, "An orchestrator tells each service what to do: / one place to see, and change, the flow.",
  "An orchestrator tells each service what to do: one place to see, and change, the flow.", hold=0.5)
l(4, "It saves the saga's state after every step, / so after a crash, / it resumes where it stopped.", hold=1)

l(5, "Recap. / A saga is a chain of local steps, / each with a compensating action.")
l(5, "On failure, undo the finished steps in reverse, / and retry compensations.")
l(5, "Pivot last, / pending until the end.", "Put the irreversible pivot last, and keep the order PENDING until the end.")
l(5, "Use an orchestrator for long flows, and persist its state. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Use an orchestrator for long flows, and persist its state. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
