# Lesson video dsa-16 · Heap / top K. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson sixteen. / Heaps, and the top k.", "Lesson 16: Heap / top K.")
l(0, "In this lesson: / size k heaps, / the cut-off, / the most frequent, / the running median, / and skipping the heap.",
  "In this lesson: a size-K min-heap, the cut-off, the K most frequent, the running median, and skipping the heap.", hold=0.5)

# beat 1: the film's scene 16, lines verbatim
l(1, "Heaps, for the top k. / The cue: the k largest, the k closest, a running median.", "Heaps, for the top K. The cue: the K largest, the K closest, a running median.")
l(1, "Keep a min heap of size three. / Its root is the smallest of the best three.", "Keep a min-heap of size 3. Its root is the smallest of the best 3.")
l(1, "Anything bigger than the root / kicks it out.", hold=3.5)
l(1, "O of n log k.", "O(n log k).")

l(2, "The top is the cut-off. / Push and pop cost log of the heap's size; / peeking is constant.", "The top is the cut-off. Push and pop cost O(log size); peeking at the top is O(1).")
l(2, "Stream: five, one, nine, three, seven, eight, two, six. / K is three.", "Stream: 5, 1, 9, 3, 7, 8, 2, 6. K = 3.")
l(2, "Each newcomer beats the top and replaces it, / or is dropped. / Two and six never get in.", "Each newcomer beats the top and replaces it, or is dropped. 2 and 6 never get in.", hold=1.5)
l(2, "It ends with seven, eight, nine. / As an array, i's children sit at two i plus one, and two i plus two.",
  "It ends with 7, 8, 9, 7 on top. As an array, index i has children 2i + 1 and 2i + 2.", hold=0.5)
l(2, "For ten million items and k of ten, / that is about thirty three million steps, / against two hundred thirty million to sort.",
  "n = 10⁷, k = 10: n log k ≈ 3.3 × 10⁷ steps, against n log n ≈ 2.3 × 10⁸ to sort.", hold=0.5)

l(3, "The code problem: the k most frequent. / Count with a hash map first.", "The code problem: the K most frequent numbers. Count with a hash map first.")
l(3, "One appears three times, / two twice, / three once.", "[1, 1, 1, 2, 2, 3]: 1 appears 3 times, 2 twice, 3 once.", hold=0.5)
l(3, "Keep a min heap of k pairs, count and value: / its top is the worst candidate.", "Keep a min-heap of K (count, value) pairs: its top is the worst candidate.", hold=0.5)
l(3, "Python's heap is a min heap: / negate the value so smaller values win ties, / and negate keys for a max heap.",
  "Python's heapq is a min-heap. Push (count, −value) so smaller values win ties. For a max-heap, negate the key.", hold=0.5)
l(3, "With k of two, three is popped out. / Pop the rest and reverse: one, two.", "With K = 2, 3 is popped out. Pop the rest and reverse: [1, 2]. O(n log k).", hold=1.5)

l(4, "The running median uses two heaps: / a max heap for the lower half, / and a min heap for the upper half.", "The running median uses two heaps: a max-heap for the lower half, a min-heap for the upper half.")
l(4, "Keep their sizes within one. / The middle sits at the two tops.")
l(4, "Stream: five, fifteen, one, three. / After three, the lower half holds three, / so its top, five, moves up.", "Stream: 5, 15, 1, 3. After 3, the lower half holds 3 numbers, so its top, 5, moves up.", hold=1)
l(4, "Now the tops are three and five: median four. / Insert is log n; reading is constant.", "Now the tops are 3 and 5: the median is 4. Insert O(log n); read the median in O(1).", hold=1)

l(5, "When to skip the heap. / If you already hold all n items, / heapify builds the heap in O of n.", "When to skip the heap. If you already hold all n items, heapify builds the heap in O(n), cheaper than n pushes.")
l(5, "It sifts down from the bottom up, / and most nodes are leaves that never move.", "It sifts down from the bottom up, and most nodes are leaves that never move.", hold=1.5)
l(5, "When k is close to n, just sort, / or use quickselect: O of n on average.", "When k is close to n, just sort (O(n log n)) or use quickselect: O(n) on average.", hold=1)

l(6, "Recap. / For the k largest, a min heap of size k: / the top is the cut-off.", "Recap. For the K largest, keep a min-heap of size K: the top is the cut-off. O(n log k).")
l(6, "Count first for the most frequent, / and negate keys for a max heap. / Two balanced heaps give the running median.", "Count first for the most frequent, negate keys for a max-heap. Two balanced heaps give the running median.")
l(6, "Heapify is O of n; quickselect when k nears n. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Heapify is O(n); quickselect helps when k nears n. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
