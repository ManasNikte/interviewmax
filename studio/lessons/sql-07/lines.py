# Lesson video sql-07 · DELETE. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson seven. / Delete.", "Lesson 7: DELETE.")
l(0, "In this lesson: / removing rows, / deleting duplicates, / the not in trap, / cascades, / and soft deletes.",
  "In this lesson: removing rows, deleting duplicates, the NOT IN trap, cascades, and soft deletes.", hold=1)

l(1, "Delete. / Remove rows from a table.", "DELETE. Remove rows from a table.")
l(1, "Delete from employees, where I D equals five.", "DELETE FROM employees WHERE id = 5;")
l(1, "One row is lifted out, / and the table closes the gap.", hold=1.5)
l(1, "Without a where, it empties the whole table. / Run it as a select first, to see what you'll hit.", "Without a WHERE, it empties the whole table. Run it as a SELECT first, to see what you'll hit.")

l(2, "Delete duplicates. / Two rows are copies when the name and the hiring date both match.", "Delete duplicates. Rows are copies when name AND hired_at both match.")
l(2, "Group them by name and hiring date, / keep the smallest I D in each group, / and delete every I D not in that list.",
  "Keep MIN(id) per (name, hired_at) group: DELETE … WHERE id NOT IN (SELECT MIN(id) … GROUP BY name, hired_at)", hold=1.5)
l(2, "Row number does the same job. / Number the rows inside each group, / and delete every row above one.",
  "Same job: ROW_NUMBER() OVER (PARTITION BY name, hired_at ORDER BY id), then delete every row numbered above 1.", hold=1)
l(2, "Ben eight, and Finn nine and ten, go. / Ada from twenty twenty four stays: / same name, different date.",
  "Ben 8, Finn 9 and Finn 10 go. Ada (2024) stays: same name, different date.", hold=2)

l(3, "The not in trap. / Delete orders where the employee is not in former staff.",
  "The NOT IN trap: DELETE FROM orders WHERE emp_id NOT IN (SELECT id FROM former_staff);", hold=0.5)
l(3, "One null in former staff, / and every not in test is unknown. / Nothing is deleted.",
  "One NULL in former_staff, and every NOT IN test is unknown. Nothing is deleted.", hold=1.5)
l(3, "Use not exists, or filter the nulls out. / The min I D list is safe: / an I D primary key is never null.",
  "Use NOT EXISTS, or filter the NULLs out. The MIN(id) list is safe: an id primary key is never NULL.", hold=1.5)

l(4, "Cascades. / With on delete cascade, / deleting a department deletes its employees too.",
  "Cascades. With ON DELETE CASCADE, deleting a department deletes its employees too.", hold=1.5)
l(4, "But sequel lite enforces foreign keys only after pragma foreign keys on, / on each connection. / Without it, the employees stay behind.",
  "But SQLite enforces foreign keys only after PRAGMA foreign_keys = ON, per connection. Without it, the employees stay behind.", hold=1.5)
l(4, "Delete with no where empties a table, and keeps its shape. / Truncate does it faster, but sequel lite has none. / Drop table removes the table itself.",
  "DELETE with no WHERE empties a table and keeps its shape. TRUNCATE is faster (not in SQLite). DROP TABLE removes the table itself.", hold=1.5)

l(5, "Soft delete. / Instead of removing Eve, / fill her deleted at column with today's date.", "Soft delete. Instead of removing Eve, SET deleted_at = today.", hold=1)
l(5, "Undo is one update, and history stays. / The cost: every query must add, where deleted at is null, / and the table keeps growing.",
  "Undo is one UPDATE, and history stays. The cost: every query needs WHERE deleted_at IS NULL, and the table keeps growing.", hold=1.5)
l(5, "Forget that filter, and Eve shows up again. / A partial index on live rows helps.",
  "Forget that filter, and Eve shows up again. A partial index (… WHERE deleted_at IS NULL) helps.", hold=1)

l(6, "Recap. / Preview, then delete in a transaction, / and keep the min I D per group to dedupe.",
  "Recap. Preview, then DELETE in a transaction, and keep MIN(id) per group to dedupe.")
l(6, "Not in with a null deletes nothing, / and sequel lite cascades only with foreign keys on.", "NOT IN with a NULL deletes nothing, and SQLite cascades only with foreign keys on.")
l(6, "Soft deletes trade easy undo for a filter everywhere. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Soft deletes trade easy undo for a filter everywhere. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
