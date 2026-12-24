# Lesson video sysdesign-07 · Database indexing. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seven. / Database indexing.", "Lesson 7: Database indexing.")
l(0, "In this lesson: / range scans, in code, / composite and covering indexes, / and what every index costs.",
  "In this lesson: range scans in code, composite and covering indexes, and what every index costs.", hold=0.5)

# beat 1: the film's scene 7, lines verbatim
l(1, "Database indexing. / Without an index, a lookup scans every row.")
l(1, "A B tree keeps keys sorted, / so a lookup walks down a few levels instead.", "A B-tree keeps keys sorted, so a lookup walks down a few levels instead.", hold=1.5)
l(1, "A million rows, / about three hops instead of a million reads.", "A million rows: about 3 hops instead of a million reads.")
l(1, "The cost: / every write must update the index too, / and it takes space.")

l(2, "At the bottom of a B tree, / the leaves are a sorted list of key and row I D pairs.",
  "At the bottom of a B-tree, the leaves are a sorted list of (key, rowId) pairs.", hold=0.5)
l(2, "Price between four and eight: / binary search for the first key at least four. / That's the five, at position one.",
  "WHERE price BETWEEN 4 AND 8: binary search for the first key ≥ 4. That's the 5, at position 1.", hold=1)
l(2, "Then walk forward while the key is at most eight: / rows eleven, fourteen, twelve. / Stop at nine.",
  "Then walk forward while key ≤ 8: rows 11, 14, 12. Stop at 9.", hold=1)
l(2, "Log n to seek, / plus the matches. / Even a billion rows is only three to five levels deep.",
  "O(log n) to seek, plus the matches. Even a billion rows is only 3–5 levels deep.", hold=0.5)
l(2, "B trees serve equality, ranges, and order by. / A hash index serves only equality.",
  "B-trees serve =, ranges and ORDER BY. A hash index serves only =.", hold=0.5)

l(3, "Composite indexes. / An index on country, then created at, / is sorted by country first.",
  "Composite indexes. An index on (country, created_at) is sorted by country first.", hold=0.5)
l(3, "Country equals India, and created after January: / one seek, then a short range. / Fast.",
  "WHERE country = 'IN' AND created_at > '2026-01-01': one seek, then a short range. Fast.", hold=1)
l(3, "Created at alone? / The dates are scattered across every country. / The index can't help. / That's the leftmost prefix rule.",
  "created_at alone? The dates are scattered across every country. The index can't help: the leftmost-prefix rule.", hold=1)
l(3, "If the index holds every column the query needs, / it's covering: / the table is never read.", hold=0.5)

l(4, "Every index costs writes. / Nine indexes means each insert updates nine B trees.",
  "Every index costs writes. 9 indexes means each insert updates 9 B-trees.", hold=1)
l(4, "Low selectivity columns, like a true or false flag, / rarely help: / the planner scans anyway.",
  "Low-selectivity columns, like a true/false flag, rarely help: the planner scans anyway.", hold=0.5)
l(4, "So index real query patterns, / and foreign keys used in joins, / and check the plan with explain.",
  "So index real query patterns and foreign keys used in joins, and check the plan with EXPLAIN.", hold=0.5)

l(5, "Recap. / Seek with a binary search, / then scan while the key is in range.", "Recap. Seek with a binary search, then scan while the key is in range.")
l(5, "Composite indexes follow the leftmost prefix; / covering indexes skip the table.", "Composite indexes follow the leftmost prefix; covering indexes skip the table.")
l(5, "Each index slows every write. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Each index slows every write. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
