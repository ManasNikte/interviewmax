# Lesson video dsa-01 · Two pointers. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson one. / Two pointers.", "Lesson 1: Two pointers.")
l(0, "In this lesson: / pair sum, / why skipping is safe, / read and write pointers, / and the cost.",
  "In this lesson: pair sum, why skipping is safe, read and write pointers, and the cost.", hold=0.5)

# beat 1: the film's scene 1, lines verbatim
l(1, "Two pointers. / The cue: a sorted array, and you need a pair.")
l(1, "Find two numbers that add up to thirteen. / Put one pointer at each end.", "Find two numbers that add up to 13. Put one pointer at each end.")
l(1, "Sum too big? Move the right pointer in. / Too small? Move the left pointer up.", hold=2.5)
l(1, "Every move rules out a number for good, / so it takes one pass: O of n.", "Every move rules out a number for good, so it takes one pass: O(n).")

l(2, "Why skipping is safe.")
l(2, "Target fourteen. / One plus twelve is thirteen: too small. / Twelve is the biggest partner one will ever get, / so one is in no pair. Drop it.",
  "Target 14. 1 + 12 = 13: too small. 12 is the biggest partner 1 will ever get, so 1 is in no pair. Drop it.", hold=0.5)
l(2, "Three plus twelve is fifteen: too big. / Three is the smallest partner left, / so twelve is in no pair either.",
  "3 + 12 = 15: too big. 3 is the smallest partner left, so 12 is in no pair either.", hold=0.5)
l(2, "The invariant: / every pair outside low and high is proven impossible. / When they meet, return an empty list.",
  "The invariant: every pair outside [lo, hi] is proven impossible. When lo meets hi, return [].", hold=2)
l(2, "The proof needs sorted order. / Shuffle the array, and aim for thirteen. / Four plus three is too small, so four gets dropped, / but four plus nine was the answer.",
  "The proof needs sorted order. Shuffled, target 13: 4 + 3 is too small, so 4 is dropped, but 4 + 9 was the answer.", hold=0.5)

l(3, "Read and write pointers. / Both move the same way, to rewrite an array in place.")
l(3, "Remove the duplicates from one, one, two, two, two, three, five.", "Remove the duplicates in place: [1, 1, 2, 2, 2, 3, 5].")
l(3, "Read scans every number. / Write moves only when read finds a new value, / and copies it there.", hold=3)
l(3, "Everything before write is the answer: / one, two, three, five. / Return the length, four.", "Everything before write is the answer: 1, 2, 3, 5. Return the length: 4.", hold=0.5)
l(3, "The same shape moves zeroes to the end, / or splits an array around a value.", hold=1)

l(4, "What it costs. / At most n steps: O of n time, / and two indices: O of one space.",
  "What it costs. At most n steps: O(n) time. Two indices: O(1) extra space.")
l(4, "The brute force double loop tries every pair: / for seven numbers, twenty one pairs. / Two pointers needs at most six steps.",
  "Brute force tries every pair: 7 numbers, 21 pairs. Two pointers: at most 6 steps.", hold=1)
l(4, "A hash map also finds the pair in O of n time, / but it stores up to n numbers.", "A hash map also finds the pair in O(n) time, but it stores up to n numbers: O(n) space.")
l(4, "Unsorted input? Sort first: O of n log n.", "Unsorted input? Sort first: O(n log n).")
l(4, "Three sum: sort, fix each number in turn, / and run two pointers on the rest. / n scans of O of n: / O of n squared, not n cubed.",
  "3-sum: sort, fix each number in turn, run two pointers on the rest. n scans × O(n) = O(n²), not O(n³).", hold=1)

l(5, "Recap. / Sorted, and a pair to find: / start at both ends.", "Recap. Sorted, and a pair to find: start at both ends.")
l(5, "Too small, move left up. / Too big, move right down. / Every skipped pair is proven impossible.")
l(5, "Read and write pointers rewrite an array in place.")
l(5, "O of n time, O of one space, / and three sum in O of n squared. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "O(n) time, O(1) space, 3-sum in O(n²). Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
