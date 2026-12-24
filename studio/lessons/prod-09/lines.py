# Lesson video prod-09 · Database indexing in practice. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nine. / Database indexing in practice.", "Lesson 9: Database indexing in practice.")
l(0, "In this lesson: / B trees and explain, / seek columns, / covering indexes, / and when indexes don't help.", "In this lesson: B-trees and EXPLAIN, seek columns, covering indexes, and when indexes don't help.", hold=1)

# beat 1 = the film's scene 9, lines verbatim
l(1, "Database indexing. / Without an index, / finding one email reads every row.", hold=0.5)
l(1, "A B tree keeps keys sorted, / so a lookup reads a handful of pages.", "A B-tree keeps keys sorted, so a lookup reads a handful of pages.", hold=1)
l(1, "Explain shows a sequential scan / become an index scan.", "EXPLAIN shows a sequential scan become an index scan.")
l(1, "An index on last name, then first name, / helps queries on last name, / not first name alone: the left prefix rule.", "An index on (last name, first name) helps queries on last name, not first name alone: the left-prefix rule.", hold=0.5)
l(1, "The cost: / every write must update each index.")

l(2, "Seek columns. / An index on a, b, c / is sorted by a, then b, then c.", "Seek columns. An index on (a, b, c) is sorted by a, then b, then c.", hold=0.5)
l(2, "Walk from the left, / taking each column tested with equals. / At the first other column, / take it only if it's the range, then stop.", "Walk from the left, taking each column tested with =. At the first other one, take it only if it's the range; stop.", hold=0.5)
l(2, "User I D equals forty two, and created at after January: / an index on user I D, then created at, / seeks on both.", "user_id = 42 AND created_at > '2026-01-01' on (user_id, created_at): it seeks on both.", hold=0.5)
l(2, "But b and c without a can't seek at all: a full scan. / And a with c seeks on a only. / C is just filtered.", "b = … AND c = … on (a, b, c) can't seek: full scan. a = … AND c = … seeks on a only; c is just filtered.", hold=1)

l(3, "Covering indexes. / Select email, where org I D is seven.", "Covering indexes. SELECT email FROM users WHERE org_id = 7.")
l(3, "An index on org I D, then email, / seeks on org I D, / and already holds the email. / The table is never read: / an index only scan.", "(org_id, email) seeks on org_id and already holds email. The table is never read: an index-only scan.", hold=1)
l(3, "Flip it to email, then org I D, / and it can't seek on org I D at all.", "Flip it to (email, org_id), and it can't seek on org_id at all.", hold=0.5)
l(3, "When several indexes fit: / more seek columns wins, / then covering, / then fewer columns.", hold=1)

l(4, "When indexes don't help. / If most orders are shipped, / status equals shipped matches most rows.", "When indexes don't help. If most orders are shipped, status = 'shipped' matches most rows.")
l(4, "Hopping through the index costs more than one pass, / so the planner picks a sequential scan.", hold=0.5)
l(4, "Lower of email defeats a plain index; / it needs an expression index. / Like, percent x, can't seek either.", "WHERE lower(email) = … defeats a plain index: it needs an expression index. LIKE '%x' can't seek either.", hold=1)
l(4, "Twelve indexes mean twelve updates per insert. / Read explain analyze: / compare estimated and actual rows, / and drop indexes nobody uses.", "12 indexes = 12 updates per insert. Read EXPLAIN ANALYZE: estimated vs actual rows. Drop unused indexes.", hold=0.5)

l(5, "Recap. / A B tree seeks in log of n. / A full scan reads every row.", "Recap. A B-tree seeks in O(log n). A full scan reads every row.")
l(5, "Seek on a left prefix: / equality columns first, then one range.")
l(5, "A covering index skips the table. / Functions and leading wildcards defeat plain indexes.")
l(5, "Every index costs every write. / Now: the quiz, the exercises, the assignment, and the code problem.", "Every index costs every write. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
