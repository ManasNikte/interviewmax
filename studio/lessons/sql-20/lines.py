# Lesson video sql-20 · Indexes and transactions. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson twenty. / Indexes, and transactions.", "Lesson 20: Indexes and transactions.")
l(0, "In this lesson: / seek, don't scan, / leftmost prefix, / the query plan, / all or nothing, / and concurrency.", "In this lesson: seek, don't scan; the leftmost prefix; the query plan; all or nothing; and concurrency.", hold=0.5)

# beat 1: the film's scene 20, lines verbatim
l(1, "Indexes, and transactions.", "Indexes and transactions.")
l(1, "An index is a sorted lookup structure. / Instead of scanning every row, the database jumps straight to the match.", "An index is a sorted lookup structure. Instead of scanning every row, the database jumps straight to the match.", hold=1)
l(1, "A transaction groups changes. / Begin, make them, then commit, and they all stick.", "A transaction groups changes. BEGIN, make them, then COMMIT, and they all stick.", hold=1)
l(1, "Or roll back, and it's as if nothing happened. / All, or nothing.", "Or ROLLBACK, and it's as if nothing happened. All or nothing.")

l(2, "The leftmost prefix rule.", "The leftmost-prefix rule.")
l(2, "An index on department I D, then salary, / sorts by department first, / then by salary.", "An index on (dept_id, salary) sorts by dept_id first, and by salary inside each department.", hold=0.5)
l(2, "Where department I D is one, / and salary is over a hundred: / one short, sorted stretch / the index can jump to.", "WHERE dept_id = 1 AND salary > 100: one short, sorted stretch. A seek, O(log n).", hold=0.5)
l(2, "Where salary is over seventy five, alone, / is scattered across every department. / The index can't seek it.", "WHERE salary > 75 alone is scattered across every department. The index can't seek it.", hold=0.5)
l(2, "It also serves department I D alone, / and ordering by salary inside one.", "It also serves WHERE dept_id = ? alone, and ORDER BY salary within a department.")

l(3, "Reading the query plan.", "Reading the query plan.")
l(3, "Explain query plan: / search, using index, is a seek. / Scan reads every row.", "EXPLAIN QUERY PLAN shows what SQLite will do: SEARCH … USING INDEX is a seek; SCAN is a full table scan.", hold=0.5)
l(3, "Where lower of name equals ava / scans, even with an index on name: / it stores name, not lower of name. / Index the expression.", "WHERE lower(name) = 'ava' scans, even with an index on name: it stores name, not lower(name). Index the expression.", hold=0.5)
l(3, "A covering index holds every column needed, / so the table is never read.", "A covering index holds every column the query needs, so the table is never read.", hold=0.5)
l(3, "But each index costs space, / and slows every write.", "But every index costs space, and slows every INSERT, UPDATE and DELETE.")

l(4, "All or nothing.", "All or nothing.")
l(4, "Move a hundred from Ada's account to Ben's: / two updates, inside begin and commit.", "Move 100 from Ada's account to Ben's: two UPDATEs inside BEGIN … COMMIT.", hold=0.5)
l(4, "It crashes between them. / On restart, the uncommitted work is rolled back. / Neither change applies.", "The server crashes between them. On restart, the uncommitted transaction is rolled back. Neither change applies.", hold=0.5)
l(4, "That's acid: / atomic, all or nothing; / consistent, constraints hold; / isolated, no one sees half-done work; / durable, commits survive crashes.", "ACID. Atomic: all or nothing. Consistent: constraints hold. Isolated: no one sees half-done work. Durable: commits survive crashes.", hold=0.5)

l(5, "Concurrent transactions.", "Concurrent transactions.")
l(5, "Sequel lite allows one writer at a time. / In write-ahead log mode, / readers keep reading while it writes.", "SQLite allows one writer at a time. In WAL mode, readers keep reading while it writes.", hold=0.5)
l(5, "Isolation levels trade safety for concurrency. / Weaker levels allow dirty reads, / non-repeatable reads, / phantoms, and write skew.", "Isolation levels trade safety for concurrency. Weaker levels allow dirty, non-repeatable and phantom reads, and write skew.", hold=0.5)
l(5, "Postgres defaults to read committed. / Sequel lite is serializable.", "PostgreSQL defaults to READ COMMITTED. SQLite is SERIALIZABLE.", hold=0.5)

l(6, 'Recap. / An index is a sorted B tree: / a seek in log n, not a scan. / It serves its leftmost columns.', 'Recap. An index is a sorted B-tree: a seek in O(log n), not a scan. It serves its leftmost columns.')
l(6, 'Check the plan, and keep columns bare. / A transaction commits all, or rolls back all.', 'Check EXPLAIN QUERY PLAN, and keep columns bare. A transaction commits all, or rolls back all.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
