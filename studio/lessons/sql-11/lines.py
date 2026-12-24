# Lesson video sql-11 · LEFT / RIGHT / FULL JOIN. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson eleven. / Outer joins.", "Lesson 11: LEFT / RIGHT / FULL JOIN.")
l(0, "In this lesson: / unmatched rows, / the anti-join, / on versus where, / counting, / and full join.",
  "In this lesson: unmatched rows, the anti-join, ON versus WHERE, counting, and FULL JOIN.", hold=0.5)

# beat 1: the film's scene 11, lines verbatim
l(1, "Outer joins keep the rows that don't match.")
l(1, "Left join keeps every row from the left table. / Missing values on the right become null.", "LEFT JOIN keeps every row from the left table. Missing values on the right become NULL.")
l(1, "Departments left join employees, / where employee I D is null: / the departments with no one in them.", "departments d LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL", hold=1.5)
l(1, "Right join is the mirror. / Full join keeps everything from both sides.", "RIGHT JOIN is the mirror. FULL JOIN keeps everything from both sides.")

l(2, "The anti-join: / rows with no match.", "The anti-join: rows with no match.")
l(2, "After the left join, / matched rows carry an employee I D. / Legal carries null. / Keep that row.",
  "After the LEFT JOIN, matched rows carry an employee id. Legal carries NULL. Keep that row: WHERE e.id IS NULL.", hold=1)
l(2, "Test the primary key: / it's never null in a real row.", "Test the primary key: it's never NULL in a real row.")
l(2, "Not exists gives the same answer.", "NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id) gives the same answer.", hold=0.5)
l(2, "Avoid not in. / Jay has no department, / so a null lands in the list, / and not in returns nothing.",
  "Avoid NOT IN: Jay has no department, so NULL lands in the list. 4 <> NULL is unknown, so NOT IN returns nothing.", hold=1)

l(3, "Filter in on, not in where.", "Filter in ON, not in WHERE.")
l(3, "Employees left join orders. / Cy has no orders, / so Cy gets a null.", "employees LEFT JOIN orders: Ada has two orders, Ben one, and Cy none, so Cy gets a NULL.", hold=0.5)
l(3, "Add, where amount is over a thousand. / Null over a thousand is not true, / so Cy is thrown out.",
  "Add WHERE o.amount > 1000. For Cy, NULL > 1000 is not true, so Cy is thrown out.", hold=1)
l(3, "The left join just became an inner join.", "The LEFT JOIN just became an INNER JOIN.")
l(3, "Move the test into on. / It only limits which orders match, / and Cy stays.", "Move it into ON: … ON o.emp_id = e.id AND o.amount > 1000. It only limits which orders match, and Cy stays.", hold=1)

l(4, "Count the right side's key.", "Count the right side's key.")
l(4, "Left join, then group by department: / one row each.", "LEFT JOIN, then GROUP BY d.name: one row per department.", hold=1)
l(4, "Count star counts Legal's null row: / one. / Wrong.", "COUNT(*) counts Legal's NULL-filled row: 1. Wrong.", hold=0.5)
l(4, "Count e dot I D skips the null: / zero. / Right.", "COUNT(e.id) skips the NULL: 0. Right.", hold=0.5)

l(5, "Full join keeps orphans from both sides. / A right join is a left join, swapped.", "FULL JOIN keeps orphans from both sides. A RIGHT JOIN is a LEFT JOIN with the tables swapped.")
l(5, "Full join employees and departments: / Jay has no department, / Legal has no employees.", "employees e FULL OUTER JOIN departments d: Jay has no department, Legal has no employees.", hold=0.5)
l(5, "Keep rows where either I D is null: / just the orphans.", "WHERE e.id IS NULL OR d.id IS NULL: just the orphans, Jay and Legal.", hold=1)
l(5, "To reconcile two lists, / case labels each row: / both, left only, or right only.",
  "To reconcile two lists, CASE labels each row by which side is NULL: both, left only or right only.", hold=0.5)
l(5, "Sequel lite has full join since three point three nine. / Otherwise, / left join, / then union all the right side's orphans.",
  "SQLite has FULL JOIN since 3.39. Otherwise: a LEFT JOIN, then UNION ALL the right side's orphans.", hold=0.5)

l(6, "Recap. / Outer joins keep unmatched rows, / filled with nulls.", "Recap. Outer joins keep unmatched rows, filled with NULLs.")
l(6, "Find orphans by a null key, or not exists. / Filter the optional side in on, / and count its key.", "Find orphans by a NULL key or NOT EXISTS. Filter the optional side in ON, and count its key.")
l(6, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
