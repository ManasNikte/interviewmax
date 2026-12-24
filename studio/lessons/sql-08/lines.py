# Lesson video sql-08 · CREATE / ALTER / DROP TABLE. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson eight. / Create, alter, and drop.", "Lesson 8: CREATE / ALTER / DROP TABLE.")
l(0, "In this lesson: / shaping tables, / adding a required column, / types as hints, / what alter can do, / and migrations you can rerun.",
  "In this lesson: shaping tables, adding a required column, types as hints, what ALTER can do, and migrations you can rerun.", hold=1)

l(1, "Create, alter, and drop. / These change the shape of a table, not its rows.", "CREATE, ALTER and DROP. These change the shape of a table, not its rows.")
l(1, "Create table builds the columns, / each with a type.", "CREATE TABLE builds the columns, each with a type.")
l(1, "Alter table adds or removes a column later. / Drop table deletes the table, and all its data.", "ALTER TABLE adds or removes a column later. DROP TABLE deletes the table, and all its data.", hold=1.5)
l(1, "Drop has no undo. / Treat it with respect.", "DROP has no undo. Treat it with respect.")

l(2, "A required column. / Alter table employees, add column title, text, not null.",
  "A required column: ALTER TABLE employees ADD COLUMN title TEXT NOT NULL;", hold=0.5)
l(2, "It fails. / The seven rows already there / would hold null, in a not null column.", "It fails: the 7 existing rows would hold NULL in a NOT NULL column.", hold=1.5)
l(2, "Add default staff, / and every existing row gets a valid value.", "Add DEFAULT 'Staff', and every existing row gets a valid value.", hold=2)

l(3, "Types are hints. / In sequel lite, a declared type is only an affinity.", "Types are hints. In SQLite, a declared type is only an affinity.")
l(3, "Put the text four two in an integer column, / and it becomes the number forty two. / Put in a b c, and it can't convert, / so it stays text.",
  "Put '42' in an INTEGER column and it becomes 42. Put in 'abc' and it can't convert, so it stays text.", hold=1.5)
l(3, "A strict table rejects it instead. / Either way, declare exact types: / integer, and text.",
  "A STRICT table (SQLite 3.37+) rejects it instead. Either way, declare exact types: INTEGER and TEXT.", hold=1.5)

l(4, "What alter can do in sequel lite: / add column, rename the table, rename a column, / and drop a column.",
  "What ALTER can do in SQLite: ADD COLUMN, RENAME TO, RENAME COLUMN, and DROP COLUMN.", hold=1)
l(4, "Anything else, like changing a type, / needs a rebuild. / Create the new table, copy the rows, / drop the old one, and rename.",
  "Anything else, like changing a type, needs a rebuild: CREATE the new table, copy the rows, DROP the old one, RENAME.", hold=2.5)

l(5, "Migrations you can rerun. / Create table if not exists, / and drop table if exists, / never fail on a second run.",
  "Migrations you can rerun: CREATE TABLE IF NOT EXISTS and DROP TABLE IF EXISTS never fail on a second run.", hold=1)
l(5, "Wrap each migration in a transaction. / In sequel lite and Postgres, / a failing step rolls the whole thing back.",
  "Wrap each migration in a transaction. In SQLite and PostgreSQL, a failing step rolls the whole thing back.", hold=1.5)
l(5, "My sequel commits each schema change at once, / so a failure leaves it half applied. / And pair every up migration with a down.",
  "MySQL commits each schema change at once, so a failure leaves it half-applied. And pair every up-migration with a down.", hold=1)

l(6, "Recap. / A new not null column needs a default, / and sequel lite types are hints, unless the table is strict.",
  "Recap. A new NOT NULL column needs a DEFAULT, and SQLite types are hints, unless the table is STRICT.")
l(6, "Alter adds, renames and drops columns. / Anything else is a rebuild.", "ALTER adds, renames and drops columns. Anything else is a rebuild.")
l(6, "If exists, and a transaction, make migrations safe to rerun. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "IF EXISTS and a transaction make migrations safe to rerun. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
