# Lesson video dsa-09 · Linked list reversal. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nine. / Reversing a linked list.", "Lesson 9: Reversing a linked list.")
l(0, "In this lesson: / three pointers, / saving next first, / sublists with a dummy, / groups of k, / and recursion and palindromes.", hold=0.5)

# beat 1: the film's scene 9, lines verbatim
l(1, "Reversing a linked list in place. / The cue: reverse all, or part, of a list.")
l(1, "Keep three pointers: / previous, current, and next.")
l(1, "Save next. / Point current back at previous. / Step forward.", hold=3.5)
l(1, "O of n time, / constant space.", "O(n) time, O(1) space.")

l(2, "Save next first. / Current's next pointer is the only way to reach the rest of the list.")
l(2, "Point current back at previous before saving it, / and nodes two, three and four are gone.", "Set cur.next = prev before saving it, and nodes 2, 3 and 4 are unreachable.", hold=1.5)
l(2, "So the order is fixed: / save next, point back, / move previous, move current.", "The order is fixed: next = cur.next; cur.next = prev; prev = cur; cur = next.", hold=1)

l(3, "Reversing part of a list: / positions one to three, of one to five.", "Reversing part of a list: positions 1 to 3 of 1 → 2 → 3 → 4 → 5.")
l(3, "The section starts at the head, which has no node before it. / A dummy node supplies one.", hold=0.5)
l(3, "Walk prev to the node before the section. / Then, twice, take the node after current, / and move it to the front of the section.",
  "Walk prev to the node before the section. Then right − left times, take the node after cur and move it to the front.", hold=3)
l(3, "Two, one, three. Then three, two, one. / Return dummy dot next: the head has changed.", "2 1 3, then 3 2 1. Return dummy.next: the head has changed.", hold=1)

l(4, "Reversing in groups of k. / One to five, with k equal to two.", "Reversing in groups of k: 1 → 2 → 3 → 4 → 5, k = 2.")
l(4, "Check that k nodes remain. / Reverse them, / then connect the group's old head, now its tail, / to the next group.",
  "Check that k nodes remain. Reverse them, then connect the group's old head (now its tail) to the next group.", hold=2.5)
l(4, "Two, one, four, three. / Five stays: fewer than k nodes are left.", "2 → 1 → 4 → 3 → 5. The 5 stays: fewer than k nodes are left.", hold=1)

l(5, "Recursion reverses a list in a few lines, / but every node adds a stack frame: / O of n space, and long lists overflow.",
  "Recursion reverses a list in a few lines, but every node adds a stack frame: O(n) space, and long lists overflow.", hold=1)
l(5, "Is one, two, two, one a palindrome, in O of one space? / Find the middle with fast and slow pointers, / and reverse the second half.",
  "Is 1 → 2 → 2 → 1 a palindrome in O(1) space? Find the middle with fast and slow pointers, and reverse the second half.", hold=1)
l(5, "Walk both halves together, and compare. / Then reverse it back, to restore the list.", hold=1.5)

l(6, "Recap. / Save next, point back, step forward: / O of n time, O of one space.", "Recap. Save next, point back, step forward: O(n) time, O(1) space.")
l(6, "A dummy head removes the head case. / Groups of k: check, reverse, reconnect.")
l(6, "Recursion costs O of n stack. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Recursion costs O(n) stack. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
