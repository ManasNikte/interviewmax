# Lesson video dsa-06 · Binary search. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson six. / Binary search.", "Lesson 6: Binary search.")
l(0, "In this lesson: / halving, / the first true index, / endless loops, / searching the answer, / and rotated arrays.", hold=0.5)

# beat 1: the film's scene 6, lines verbatim
l(1, "Binary search. / The cue: sorted data, or the smallest value that works.")
l(1, "Look at the middle, / and throw away the half that can't hold the answer.")
l(1, "Sixteen items, four looks.", "16 items, 4 looks.", hold=3)
l(1, "A million items, twenty looks: / O of log n.", "A million items, 20 looks: O(log n).")

l(2, "The first true index. / Where does the predicate first turn true?")
l(2, "In one, three, three, five, eight, nine, / ask: is it at least four? / No, no, no, yes, yes, yes.", "In [1, 3, 3, 5, 8, 9], ask: value ≥ 4? F F F T T T.", hold=0.5)
l(2, "Mid three is true: the answer is there, or left. / Mid one, false. Mid two, false. / Low meets high at three.",
  "mid 3: true → hi = 3. mid 1: false → lo = 2. mid 2: false → lo = 3. lo meets hi at 3.", hold=1)
l(2, "The predicate must be monotonic: / once true, true for every larger value.")

l(3, "Loops that never end. / Pick one convention: / closed, while low is at most high, / or half open, while low is below high.",
  "Pick one convention: closed [lo, hi] with while lo <= hi, or half-open [lo, hi) with while lo < hi.")
l(3, "With low two and high three, / mid rounds down to two. / Set low to mid, and nothing moves. Forever.", "lo = 2, hi = 3: mid rounds down to 2. lo = mid changes nothing: an infinite loop.", hold=1)
l(3, "Use low equals mid plus one, / or round mid up.", "Use lo = mid + 1, or round mid up when you need lo = mid.", hold=0.5)
l(3, "With fixed width integers, / take mid as low plus half the gap, / so low plus high can't overflow.", "With fixed-width integers, mid = lo + (hi − lo) // 2, so lo + hi can't overflow.")

l(4, "Search the answer. / Ship these packages in order, within three days. / What's the smallest capacity?", "Search the answer. Ship [3, 2, 2, 4, 1, 4] in order within 3 days. Smallest capacity?")
l(4, "If capacity c works, c plus one works too. / So search from the heaviest package, four, / to the total, sixteen.", "If capacity c works, c + 1 works too. Search from max(w) = 4 up to sum(w) = 16.")
l(4, "Ten works. Seven works. / Five needs four days. / Six works: the answer.", "10 ✓. 7 ✓. 5 needs 4 days ✗. 6 ✓: the answer is 6.", hold=1.5)
l(4, "Each check is one greedy pass: / O of n, times log of the total.", "Each check is one greedy O(n) pass: O(n log(sum w)) in total.")

l(5, "Rotated arrays. / Around any mid, one half is sorted.")
l(5, "Six, seven, eight, one, two, three, four, five. Find two. / Mid is one, and six is bigger, / so the right half is sorted.",
  "[6, 7, 8, 1, 2, 3, 4, 5], find 2. mid = 1. nums[lo] = 6 > 1, so the right half is sorted.", hold=0.5)
l(5, "Two is in its range: go right. / Next mid holds three. / The left half, two to three, is sorted, and holds two. Found.",
  "2 is in its range: go right. Next mid = 3. Left half [2, 3] is sorted and holds 2. Found at index 4.", hold=1)
l(5, "Compare low with mid to find the sorted half, / then range check the target. / Still O of log n.", "Compare nums[lo] with nums[mid] to find the sorted half, then range-check the target. Still O(log n).")

l(6, "Recap. / Find where a monotonic predicate first turns true.")
l(6, "Keep one convention, / and make every step shrink the range.")
l(6, "Search the answer when feasibility is monotonic. / In rotated arrays, one half is sorted. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Search the answer when feasibility is monotonic. Rotated: one half is sorted. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
