# Lesson video dsa-07 · Merge intervals. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seven. / Merge intervals.", "Lesson 7: Merge intervals.")
l(0, "In this lesson: / sort, then sweep, / why only the last one matters, / the max end, / meeting rooms, / and inserting an interval.", hold=0.5)

# beat 1: the film's scene 7, lines verbatim
l(1, "Merge intervals. / The cue: overlapping ranges, like meetings.")
l(1, "First, sort by start time.")
l(1, "If the next one starts before the current one ends, / merge them.", hold=2)
l(1, "The sort dominates: / O of n log n.", "The sort dominates: O(n log n).")

l(2, "Only the last one matters. / After sorting, merged blocks are disjoint, and in order.")
l(2, "Every earlier block ends before the last one starts. / If a new interval can't reach the last block, / it can't reach any earlier one.", hold=1)
l(2, "Two closed intervals overlap / when each one starts no later than the other ends.", "Closed intervals a and b overlap when a.start <= b.end and b.start <= a.end.")
l(2, "Decide up front if touching counts. / Here it does: / one to three, and three to five, become one to five.", "Decide if touching counts (<= versus <). Here it does: [1, 3] and [3, 5] become [1, 5].", hold=1)

l(3, "Take the max end. / Merge one to ten, two to three, four to five.", "Take the max end. Merge [1, 10], [2, 3], [4, 5].")
l(3, "Overwrite the end with each new end, / and ten becomes three, then five. / The block shrinks to one to five. Wrong.", "Overwrite the end, and 10 becomes 3, then 5: the block shrinks to [1, 5]. Wrong.", hold=1)
l(3, "Take the max of both ends, / and the long interval swallows the short ones: / one to ten.", "Take max(last end, new end): the long interval swallows the short ones. [1, 10].", hold=1)

l(4, "Meeting rooms: / how many meetings run at once?")
l(4, "Zero to thirty, five to ten, fifteen to twenty. / Sort by start, / and keep a min heap of end times.", "[0, 30], [5, 10], [15, 20]. Sort by start, and keep a min-heap of end times.")
l(4, "Five to ten: the earliest end is thirty, still busy. Two rooms. / Fifteen to twenty: ten has ended. / Pop it, then push twenty.", "[5, 10]: earliest end 30, still busy: 2 rooms. [15, 20]: 10 has ended. Pop it, then push 20.", hold=1)
l(4, "The heap peaks at two: two rooms. / Or sort starts and ends separately, and sweep.", "The heap peaks at 2: two rooms. Or sort starts and ends separately and sweep.")

l(5, "Inserting an interval into a sorted list. / Add four to eight.", "Insert [4, 8] into [1, 2], [3, 5], [6, 7], [8, 10], [12, 16].")
l(5, "Copy the ones that end before it. / Merge the overlapping run into three to ten. / Copy the rest. O of n.", "Copy the ones that end before it. Merge the overlapping run into [3, 10]. Copy the rest. O(n).", hold=1.5)
l(5, "Unsorted input? The sort dominates: O of n log n. / Already sorted? The sweep alone is O of n.", "Unsorted input? The sort dominates: O(n log n). Already sorted? The sweep alone is O(n).")

l(6, "Recap. / Sort by start, / and compare only with the last merged interval.")
l(6, "Extend with the max end, / and decide if touching counts.")
l(6, "Rooms: a min heap of end times. / O of n log n, for the sort. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Rooms: a min-heap of end times. O(n log n) for the sort. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
