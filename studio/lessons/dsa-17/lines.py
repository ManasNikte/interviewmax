# Lesson video dsa-17 · K-way merge. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seventeen. / K way merge.", "Lesson 17: K-way merge.")
l(0, "In this lesson: / heads in a heap, / where values came from, / merging in pairs, / the smallest range, / and files bigger than memory.",
  "In this lesson: heads in a heap, where values came from, merging in pairs, the smallest range, and files bigger than memory.", hold=0.5)

# beat 1: the film's scene 17, lines verbatim
l(1, "K way merge. / The cue: merge k sorted lists.", "K-way merge. The cue: merge K sorted lists.")
l(1, "Put the head of each list / into a min heap.", "Put the head of each list into a min-heap.")
l(1, "Pop the smallest into the output, / and push the next one from its list.", hold=4)
l(1, "O of n log k.", "O(n log k).")

l(2, "Remember where each value came from. / The code problem merges three sorted lists.", "Remember where each value came from. The code problem: [[1, 4, 5], [1, 3, 4], [2, 6]].")
l(2, "Push triples: / the value, the list number, and the position.", "Push triples: (value, list index, position).", hold=0.5)
l(2, "Pop one from list zero. / The triple says which list to advance: push its next value, four.", "Pop (1, 0, 0). The triple says which list to advance: push its next value, (4, 0, 1).", hold=1)
l(2, "On a tie, like the two ones, the list number decides, / so Python never compares anything else.", "On a tie, like the two 1s, the list index decides, so Python never compares anything else.", hold=0.5)
l(2, "The heap never holds more than k entries. / Each value is pushed and popped once: / O of N log k.", "The heap never holds more than k entries. Each value is pushed and popped once: O(N log k), O(k) space.", hold=2.5)

l(3, "Merge in pairs. / Merging one list at a time / copies the first list again in every merge.", "Merge in pairs. Merging one list at a time copies the first list again in every merge.", hold=0.5)
l(3, "Up to k copies: O of N times k.", "Up to k copies: O(N·k).", hold=1.5)
l(3, "Merge in pairs, then pairs of pairs. / Each value moves only log k times, / with no heap at all.", "Merge in pairs, then pairs of pairs: each value moves only log k times. O(N log k), no heap at all.", hold=2)

l(4, "The smallest range, / with one number from each list.", "The smallest range with one number from each list: [4,10,15,24,26], [0,9,12,20], [5,18,22,30].")
l(4, "Keep the heads in a min heap, and track the largest head. / The range runs from the top to that maximum.", "Keep the heads in a min-heap and track the largest head. The range runs from the top to that maximum.", hold=0.5)
l(4, "Only moving the minimum can shrink it: / pop it, and push the next value from its list.", "Only moving the minimum can shrink it: pop it, and push the next value from its list.", hold=0.5)
l(4, "Zero to five, / four to nine, / and so on, / until twenty to twenty four: width four.", "[0, 5] → [4, 9] → … → [20, 24], width 4: the best.", hold=1.5)
l(4, "Popping twenty empties its list, / so stop.", "Popping 20 empties its list, so stop: no window can cover every list any more.", hold=1)

l(5, "Files bigger than memory: / two hundred gigabytes of logs, / sixteen gigabytes of RAM.", "Files bigger than memory: 200 GB of logs, 16 GB of RAM.")
l(5, "Sort a chunk that fits, / write it to disk, / and repeat: thirteen sorted files.", "Sort a chunk that fits in memory, write it to disk, repeat: 13 sorted files.", hold=2)
l(5, "Then k way merge them, reading each front to back. / The heap holds one line per file: / external merge sort.", "Then k-way merge them, reading each front to back. The heap holds one line per file: external merge sort.", hold=2)

l(6, "Recap. / One head per list in a min heap: / pop the smallest, and push the next from that list.", "Recap. One head per list in a min-heap: pop the smallest, push the next from that list.")
l(6, "Store the value, list and position. / O of N log k time, O of k space.", "Store (value, list, position). O(N log k) time, O(k) space.")
l(6, "Merge in pairs, never one by one. / For the smallest range, track the max and advance the min. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Merge in pairs, never one by one; for the smallest range, advance the min. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
