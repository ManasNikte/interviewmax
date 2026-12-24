# Lesson video sql-10 · INNER JOIN. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson ten. / The inner join.", "Lesson 10: INNER JOIN.")
l(0, "In this lesson: / matching rows, / keys that never match, / one to many, / double counting, / and indexing the join key.",
  "In this lesson: matching rows, keys that never match, one-to-many, double counting, and indexing the join key.", hold=1)

l(1, "Inner join. / Combine rows from two tables where a key matches.", "INNER JOIN. Combine rows from two tables where a key matches.")
l(1, "Join departments on employee department I D equals department I D.", "SELECT e.name, d.name FROM employees e JOIN departments d ON e.dept_id = d.id;")
l(1, "Each employee is wired to its department, / and the two halves fuse into one wider row.", hold=2)
l(1, "Rows without a match on either side are dropped. / Legal has no employees, so it vanishes.", "Rows without a match on either side are dropped. Legal has no employees, so it vanishes.")

l(2, "Keys that never match. / Jay's department I D is null. / Null equals anything is never true, so Jay is dropped.",
  "Keys that never match. Jay's dept_id is NULL. NULL = anything is never TRUE, so Jay is dropped.", hold=1)
l(2, "Kim's department I D is nine, / and there is no department nine. / No match, so Kim is dropped too.",
  "Kim's dept_id is 9, and there is no department 9. No match, so Kim is dropped too.", hold=1.5)
l(2, "For an inner join, / a condition in on or in where gives the same rows. / For outer joins, it does not.",
  "For an INNER JOIN, a condition in ON or in WHERE gives the same rows. For outer joins, it does not.", hold=1.5)

l(3, "One to many. / Join employees to orders, / and each employee appears once per order.", "One-to-many: join employees to orders, and each employee appears once per order.")
l(3, "Ten employees, / eight orders from three people. / The join returns eight rows: / one per matching pair.",
  "10 employees, 8 orders from 3 people: the join returns 8 rows, one per matching pair.", hold=2.5)

l(4, "Double counting. / Sum the salaries after that join, / and Ada's one fifty is counted three times.",
  "Double counting: SUM(e.salary) after that join counts Ada's 150 three times.", hold=1.5)
l(4, "The total says a thousand. / The real payroll for those three is three sixty five.", "The total says 1000. The real payroll for those three is 365.", hold=1.5)
l(4, "Aggregate the orders per employee first, / then join. / One row each, and nothing repeats.",
  "Aggregate orders per employee first (subquery or CTE), then join: one row each, nothing repeats.", hold=2)

l(5, "Index the join key. / Department I D is the primary key of departments, / so it is indexed already.",
  "Index the join key. departments.id is the PRIMARY KEY, so it is indexed already.")
l(5, "Add an index on the employees' department I D. / Find Sales by name, / then jump straight to its employees, / in log n steps.",
  "CREATE INDEX ON employees (dept_id): find Sales by name, then jump straight to its employees, in O(log n).", hold=1.5)
l(5, "Without it, every employee row is scanned. / The same index keeps deleting a department fast.",
  "Without it, every employee row is scanned. The same index keeps deletes on departments fast.", hold=2)

l(6, "Recap. / Inner join keeps matching pairs only. / Null and dangling keys drop out.", "Recap. INNER JOIN keeps matching pairs only. NULL and dangling keys drop out.")
l(6, "One to many multiplies rows, / so aggregate before you join.", "One-to-many multiplies rows, so aggregate before you join.")
l(6, "Index the foreign key, and qualify every column with its alias. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Index the foreign key, and qualify every column with its alias. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
