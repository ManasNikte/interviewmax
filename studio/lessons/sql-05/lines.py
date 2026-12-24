# Lesson video sql-05 · INSERT. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson five. / Insert.", "Lesson 5: INSERT.")
l(0, "In this lesson: / adding a row, / looking ids up, / many rows at once, / and inserts that are safe to run twice.",
  "In this lesson: adding a row, looking ids up, many rows at once, and inserts that are safe to run twice.", hold=1)

l(1, "Insert. / Add new rows to a table.", "INSERT. Add new rows to a table.")
l(1, "Insert into employees, / the values eight, Ivy, sales, eighty five.", "INSERT INTO employees (id, name, dept_id, salary) VALUES (8, 'Ivy', 2, 85);")
l(1, "A new row slides into the table. / Every column gets a value, or its default.", hold=1.5)
l(1, "Always list the column names. / Then the insert won't break when the table changes.", "Always list the column names. Then the INSERT won't break when the table changes.")

l(2, "Look ids up. / Kai joins Legal, but Legal's I D could change, / so never type the number.",
  "Look ids up. Kai joins Legal, but Legal's id could change, so never type the number.")
l(2, "Inside values, a sub query in brackets, / select I D from departments where name is Legal, / returns one value: four.",
  "Inside VALUES, (SELECT id FROM departments WHERE name = 'Legal') returns one value: 4.", hold=1.5)
l(2, "Leave out the integer primary key, / and sequel lite assigns the next number, eight. / Returning I D hands it back, with no second query.",
  "Leave out the INTEGER PRIMARY KEY and SQLite assigns the next number, 8. RETURNING id hands it back, with no second query.", hold=1)
l(2, "To check, join each employee to the department with the matching I D, / and keep the rows where the name is Legal.",
  "To check: … FROM employees e JOIN departments d ON d.id = e.dept_id WHERE d.name = 'Legal'", hold=1.5)

l(3, "Many rows at once. / Outside a transaction, every insert is its own commit, / with its own flush to disk.",
  "Many rows at once. Outside a transaction, every INSERT is its own commit, with its own flush to disk.", hold=1)
l(3, "Wrap fifty thousand inserts in one transaction, / or send many rows in one values list, / and there is one flush. / Often a hundred times faster.",
  "Wrap 50,000 INSERTs in one transaction, or send many rows in one VALUES list: one flush. Often 100× faster.", hold=1.5)
l(3, "Insert, select, inserts every row a query returns. / All three engineers copy into alumni, in one statement.",
  "INSERT INTO alumni (id, name) SELECT id, name FROM employees WHERE dept_id = 1;", hold=1.5)

l(4, "Safe to run twice. / Email is unique, and that address is already there.", "Safe to run twice. email is UNIQUE, and 'a@x.io' is already there.")
l(4, "A plain insert fails on the conflict. / On conflict, do nothing, / skips the row, with no error.",
  "A plain INSERT fails on the conflict. ON CONFLICT (email) DO NOTHING skips the row, with no error.", hold=1)
l(4, "Do update, set, changes the existing row instead. / Sequel lite also has insert or ignore.",
  "ON CONFLICT (email) DO UPDATE SET name = excluded.name changes the existing row. SQLite also has INSERT OR IGNORE.", hold=1.5)
l(4, "Run the script a second time, / and nothing changes.", "Run the script a second time, and nothing changes.", hold=1.5)

l(5, "Recap. / List your columns, / and look ids up with a sub query.", "Recap. List your columns, and look ids up with a subquery.")
l(5, "Batch rows in one transaction or one values list, / and copy query results with insert, select.",
  "Batch rows in one transaction or one VALUES list, and copy query results with INSERT … SELECT.")
l(5, "On conflict makes a script safe to rerun. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "ON CONFLICT makes a script safe to rerun. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
