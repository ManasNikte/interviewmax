# Lesson video ai-13 · Agent memory and planning. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson thirteen. / Agent memory and planning.", "Lesson 13: Agent memory and planning.")
l(0, "In this lesson: / the kinds of memory, / a token budget, / facts and plans in state, / and long-term memory.", hold=0.6)

# beat 1 = the film's scene 13, lines copied verbatim
l(1, "Agent memory and planning. / Short term memory is the context window: / recent messages and tool results.", "Agent memory and planning. Short-term memory is the context window: recent messages and tool results.", hold=1)
l(1, "When it fills up, / older turns are summarised, or dropped.", hold=1.5)
l(1, "Long term memory is an outside store. / Facts saved now / are found again later, by search.", "Long-term memory is an outside store. Facts saved now are found again later, by search.", hold=1.5)
l(1, "Planning breaks a big task into steps, / and the agent revises the plan as it learns.", hold=1.5)

l(2, "Short-term memory is a policy: / what to resend on every call.")
l(2, "Pin the system prompt, / or its rules fall out of the window, / and get ignored.", hold=0.5)
l(2, "Then keep the newest turns, / drop the oldest, / and add a note saying how many were omitted.", hold=0.5)
l(2, "Say a message costs four, plus its words. / Budget twenty. / System six, then turns of seven, six, and five: / twenty four. Too much.",
  "Say a message costs 4 + its words. Budget 20. System 6, then turns of 7, 6 and 5: 24. Too much.", hold=0.7)
l(2, "Drop one, / and the eight token note makes it twenty five. / Drop two: / six, plus eight, plus five, / is nineteen. / It fits.",
  "Drop one, and the 8-token note makes it 25. Drop two: 6 + 8 + 5 = 19. It fits.", hold=0.7)
l(2, "The newest message is never dropped.", hold=0.5)

l(3, "Exact facts belong in state. / Summaries are lossy.")
l(3, "A summary might say: / the customer wants a refund. / But which order? / How much?", hold=0.5)
l(3, "So your code keeps task state: / order ten forty two, / forty five euros, / approved. / It goes into every prompt.",

  "So your code keeps task state: order 1042, refund €45, approved. It goes into every prompt.", hold=0.7)
l(3, "The plan is state too: / steps, with the done ones ticked. / Progress is checkable, / and a surprise means re-planning.", hold=0.7)
l(3, "Then split the token budget, say eight thousand, / and reserve two thousand for the answer.",
  "Then split the token budget, say 8,000, and reserve 2,000 for the answer.", hold=0.7)

l(4, "Long-term memory is retrieval.")
l(4, "Store each note with an embedding, / and metadata: / which user, and when.", hold=0.5)
l(4, "Each turn, / embed the new message, / and pull in only the few most relevant notes, / say the top three.", hold=0.7)
l(4, "Not a nightly fine tune on chats, / and not every message in every prompt.", "Not a nightly fine-tune on chats, and not every message in every prompt.", hold=0.5)
l(4, "Scope memory to one user, / and let them see, / and delete, / what is remembered.", hold=0.7)

l(5, "Recap. / Pin the system prompt, / keep the newest turns, / and note what was dropped.")
l(5, "Exact facts and the plan live in structured state, / not in summaries.")
l(5, "Long-term memory is retrieval, / scoped per user, and deletable. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Long-term memory is retrieval, scoped per user, and deletable. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
