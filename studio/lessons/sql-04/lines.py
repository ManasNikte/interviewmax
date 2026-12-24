# Lesson video sql-04 · DISTINCT. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson four. / Distinct.", "Lesson 4: DISTINCT.")
l(0, "In this lesson: / what distinct removes, / how it treats nulls, / the second highest salary, / and when distinct is hiding a bug.",
  "In this lesson: what DISTINCT removes, how it treats NULLs, the second-highest salary, and when DISTINCT is hiding a bug.", hold=1)

l(1, "Distinct. / Remove duplicate rows from the result.", "DISTINCT. Remove duplicate rows from the result.")
l(1, "Select distinct department I D, from employees.", "SELECT DISTINCT dept_id FROM employees;")
l(1, "Seven rows carry only three different values. / The copies merge into one each.", hold=2)
l(1, "Distinct applies to the whole selected row, / not just the first column.", "DISTINCT applies to the whole selected row, not just the first column.")

l(2, "Whole rows, and nulls. / Two rows are duplicates only if every selected column matches.", "Whole rows, and NULLs. Two rows are duplicates only if every selected column matches.")
l(2, "Select distinct department I D, and manager I D. / Every pair is different, so all seven rows stay.", "SELECT DISTINCT dept_id, manager_id FROM employees;  → all 7 rows stay", hold=1.5)
l(2, "Nulls are a special case. / For distinct, two nulls count as the same value.", "NULLs are a special case. For DISTINCT, two NULLs count as the same value.")
l(2, "So one, one, two, null, null, / becomes three rows: / one, two, and null.", "So 1, 1, 2, NULL, NULL becomes three rows: 1, 2 and NULL.", hold=1.5)
l(2, "But count distinct skips nulls. / It returns two.", "But COUNT(DISTINCT dept_id) skips NULLs. It returns 2.", hold=1)

l(3, "The second highest salary. / A classic interview question.", "The second-highest salary. A classic interview question.")
l(3, "Say two people earn one fifty, / then one twenty, / then ninety five.", "Say two people earn 150, then 120, then 95.")
l(3, "Order by salary descending, / limit one, offset one. / It returns one fifty again. / The tie fooled us.", "ORDER BY salary DESC LIMIT 1 OFFSET 1 returns 150 again. The tie fooled us.", hold=1.5)
l(3, "Add distinct first. / The copies merge, / and offset one lands on one twenty.", "Add DISTINCT first. The copies merge, and OFFSET 1 lands on 120.", hold=1.5)
l(3, "Wrap it in a sub query. / If there is no second salary, / you get one row holding null, / not an empty result.", "Wrap it in a subquery: SELECT (…) AS second_highest. If there is no second salary, you get one row holding NULL, not an empty result.", hold=1)

l(4, "Distinct can hide a bug.", "DISTINCT can hide a bug.")
l(4, "Join employees to their orders, / and each employee appears once per order.", "Join employees to their orders, and each employee appears once per order.", hold=1.5)
l(4, "Distinct squeezes them back to one row each, / but the database still built every copy, / then threw them away.", "DISTINCT squeezes them back to one row each, but the database still built every copy, then threw them away.", hold=1)
l(4, "Fix the query instead. / Exists asks whether an order exists, / without multiplying rows.", "Fix the query instead: WHERE EXISTS (SELECT 1 FROM orders o WHERE o.emp_id = e.id) never multiplies rows.", hold=1)
l(4, "One more equivalence. / Group by a column, with no aggregates, / gives the same rows as select distinct.", "GROUP BY dept_id with no aggregates gives the same rows as SELECT DISTINCT dept_id.", hold=1)

l(5, "Recap. / Distinct removes duplicate rows, / comparing every selected column.", "Recap. DISTINCT removes duplicate rows, comparing every selected column.")
l(5, "Nulls collapse into one row, / but count distinct skips them.", "NULLs collapse into one row, but COUNT(DISTINCT) skips them.")
l(5, "Merge ties with distinct before you skip rows, / and wrap the query, so a missing answer is null.", "Merge ties with DISTINCT before you skip rows, and wrap the query so a missing answer is NULL.")
l(5, "If a join made the duplicates, fix the join. / Now: the quiz, the exercises, the assignment, and the code problem.", "If a join made the duplicates, fix the join. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
