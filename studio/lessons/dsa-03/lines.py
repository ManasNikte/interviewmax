# Lesson video dsa-03 · Fast and slow pointers. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson three. / Fast and slow pointers.", "Lesson 3: Fast and slow pointers.")
l(0, "In this lesson: / detecting a loop, / why they meet, / the entrance, / the middle, / and pointers in arrays.",
  "In this lesson: detecting a loop, why they meet, the entrance, the middle, and pointers in arrays.", hold=0.5)

# beat 1: the film's scene 3, lines verbatim
l(1, "Fast and slow pointers. / The cue: a loop in a linked list, or its middle.")
l(1, "One runner takes one step at a time. / The other takes two.")
l(1, "If there's a loop, / the fast one laps the slow one, and they meet.", hold=2.5)
l(1, "O of n time, / and no extra memory.", "O(n) time, and no extra memory.")

l(2, "Why they must meet. / Inside the loop, fast gains one node per step.")
l(2, "Fast is four behind. / Then three, two, one, zero: / the gap can't jump past zero. They meet.", "Fast is 4 behind slow. Then 3, 2, 1, 0: the gap can't jump past zero. They meet.", hold=1.5)
l(2, "No loop? Fast hits the end. / Check fast, and fast dot next, before each double step, / and return minus one.",
  "No loop? Fast hits the end. Check fast and fast.next before each double step, and return −1.", hold=1.5)

l(3, "Finding the entrance. / The tail has a nodes. / They meet b nodes into a loop of length c.", "Finding the entrance. The tail has a nodes. They meet b nodes into a loop of length c.")
l(3, "Here a is two, c is five, / and they meet at node five: b is three.", "Here a = 2, c = 5, and they meet at node 5: b = 3.", hold=0.5)
l(3, "Fast walked twice as far. / Two times a plus b, equals a plus b plus k c. / So a equals k c, minus b.", "Fast walked twice as far: 2(a + b) = a + b + kc. So a = kc − b.", hold=0.5)
l(3, "So restart one pointer at the head, / step both by one, / and they meet at the entrance: node two.", "So restart one pointer at the head, step both by one, and they meet at the entrance: node 2.", hold=2.5)

l(4, "The middle of a list. / When fast runs out, / slow is halfway: node three of five.", "The middle of a list. When fast runs out, slow is halfway: node 3 of 5.", hold=1.5)
l(4, "With six nodes, loop while fast and fast dot next exist, / and slow ends on the second middle: four.", "With 6 nodes, loop while fast and fast.next exist: slow ends on the second middle, 4.", hold=1)
l(4, "Check fast dot next dot next instead, / and it stops on the first: three.", "Check fast.next.next instead, and it stops on the first middle, 3.", hold=1)

l(5, "Pointers in arrays. / Any next function works, even happy numbers.")
l(5, "Find the duplicate in one, three, four, two, two. / Index i points to nums of i: / zero, one, three, two, four, back to two.",
  "Find the duplicate in [1, 3, 4, 2, 2]. i → nums[i]: 0 → 1 → 3 → 2 → 4 → back to 2.", hold=0.5)
l(5, "Two values point at two, / so the loop's entrance is the duplicate.", hold=1)
l(5, "Sorting changes the array. / The sum trick fails past two copies. / A visited set costs O of n space. / Floyd: O of one.",
  "Sorting changes the array. The sum trick fails past two copies. A visited set costs O(n) space. Floyd: O(1).", hold=0.5)

l(6, "Recap. / One step and two: / they meet if, and only if, there's a loop.", "Recap. One step and two: they meet if and only if there's a loop.")
l(6, "A equals k c minus b: / restart from the head to find the entrance.", "a = kc − b: restart from the head to find the entrance.")
l(6, "When fast runs out, slow is in the middle. / O of one space. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "When fast runs out, slow is in the middle. O(1) space. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
