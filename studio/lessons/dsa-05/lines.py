# Lesson video dsa-05 · Hashing. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson five. / Hashing.", "Lesson 5: Hashing.")
l(0, "In this lesson: / complement lookup, / check before insert, / counting, / grouping by a key, / and the costs.", hold=0.5)

# beat 1: the film's scene 5, lines verbatim
l(1, "Hashing. / The cue: have I seen this before? Duplicates, anagrams, counts.")
l(1, "A hash map answers that in constant time, on average.")
l(1, "Two sum, target nine. / At each number, look up nine minus it.", "Two Sum, target 9. At each number, look up 9 − it.", hold=1)
l(1, "At seven, two is already in the map. / Found in one pass: O of n.", "At 7, 2 is already in the map. Found in one pass: O(n).")

l(2, "Check before insert. / The map stores each value with its index.")
l(2, "Three, two, four, target six. / Insert three first, then look up three: / it finds itself. Wrong.", "[3, 2, 4], target 6. Insert 3 first, then look up 6 − 3 = 3: it finds itself. Wrong.", hold=1)
l(2, "Look up first. / At three, the map is empty: store three. / At two, need four: no. Store it.", "Look up first. At 3 the map is empty: store 3 → 0. At 2, need 4: no. Store 2 → 1.", hold=0.5)
l(2, "At four, need two: index one. / Answer: one, two.", "At 4, need 2: index 1. Answer: [1, 2].", hold=0.5)
l(2, "Only earlier numbers can be partners. / O of n time and space, not O of n squared.", "Only earlier numbers can be partners. O(n) time and O(n) space, not the O(n²) double loop.")

l(3, "Counting. / How many times, in one pass.")
l(3, "First unique letter in swiss. / Counts: s three, w one, i one.", "The first unique letter in \"swiss\". Counts: s 3, w 1, i 1.", hold=0.5)
l(3, "Scan again for the first count of one: / w, at index one.", "Scan again for the first count of 1: w, at index 1.", hold=0.5)
l(3, "Anagrams have equal counts: listen, silent. / A majority's count passes n over two.", "Anagrams have equal counts: listen, silent. A majority element's count passes n / 2.", hold=0.5)

l(4, "Grouping. / One key for every item in a group.")
l(4, "Eat, tea, ate, tan, nat, bat. / Key each word by its twenty six letter counts.", "eat, tea, ate, tan, nat, bat. Key each word by its 26 letter counts.")
l(4, "Eat, tea and ate share a key. / Tan and nat share another. / Bat is alone.", hold=1.5)
l(4, "Counts build in O of k. / Sorted letters work too, at k log k. / Letter sums collide: a d and b c both make five.",
  "Counts build in O(k). Sorted letters work too, at O(k log k). Letter sums collide: ad and bc both make 5.", hold=0.5)

l(5, "The costs. / O of n extra space.", "The costs. O(n) extra space.")
l(5, "O of one is only the average. / If keys collide into one bucket, / it's a chain, and a lookup is O of n.", "O(1) is only the average. If keys collide into one bucket, it's a chain: O(n) per lookup.", hold=1)
l(5, "Keys must be hashable and unchanging. / In JavaScript, use Map: / on a plain object, a key like proto hits inherited properties.",
  "Keys must be hashable and unchanging. In JavaScript use Map: on a plain {}, a key like __proto__ hits inherited properties.", hold=0.5)
l(5, "Sorted input, and O of one space? / Use two pointers.", "Sorted input and O(1) space? Use two pointers.")

l(6, "Recap. / Store what you've seen. / Ask for target minus x, / before you insert x.", "Recap. Store what you've seen. Ask for target − x before you insert x.")
l(6, "Count with a map, / and group under a canonical key.")
l(6, "O of one on average, O of n space. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "O(1) on average, O(n) space. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
