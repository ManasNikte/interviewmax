# Lesson video sql-13 · Aggregates. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson thirteen. / Aggregates.", "Lesson 13: Aggregates.")
l(0, 'In this lesson: / many rows to one, / three counts, / nulls, / empty input, / and bare columns.', 'In this lesson: many rows to one value, three kinds of COUNT, NULLs, an empty input, and bare columns.', hold=0.5)

# beat 1: the film's scene 13, lines verbatim
l(1, "Aggregates. / Collapse many rows into one number.", "Aggregates. Collapse many rows into one number.")
l(1, "Count, sum, average, minimum, and maximum.", "COUNT, SUM, AVG, MIN and MAX.")
l(1, "Seven salaries fold down into a single row. / The average is ninety five.", "7 salaries fold down into a single row. The average is 95.", hold=1.5)
l(1, "Count star counts rows. / Count of a column skips nulls, and so do the others.", "COUNT(*) counts rows. COUNT(column) skips NULLs, and so do the others.")

l(2, "Three kinds of count.", "Three kinds of COUNT.")
l(2, "Count star counts rows: / seven.", "COUNT(*) counts rows: 7.", hold=1)
l(2, "Count manager I D counts values that are not null. / Ada has no manager, / so six.", "COUNT(manager_id) counts non-NULL values. Ada has no manager, so 6.", hold=1)
l(2, "Count distinct department I D counts different values: / one, two, and three. / Three.", "COUNT(DISTINCT dept_id) counts different non-NULL values: 1, 2 and 3. So 3.", hold=1)
l(2, "Who has a manager? / Count the column, not the rows.", "How many people have a manager? COUNT(manager_id), not COUNT(*).")

l(3, "Nulls are skipped, not counted as zero.", "NULLs are skipped, not counted as zero.")
l(3, "Three salaries: / one hundred, / null, / and two hundred.", "Three salaries: 100, NULL and 200.", hold=0.5)
l(3, "Average skips the null. / Three hundred, divided by two values, / is one fifty.", "AVG skips the NULL: 300 / 2 values = 150.", hold=1)
l(3, "If null should count as zero, / say so: / coalesce it to zero, / and the average is one hundred.", "If NULL should count as 0, say so: AVG(COALESCE(salary, 0)) = 300 / 3 = 100.", hold=1.5)
l(3, "In sequel lite, / average always returns a real: / one fifty point zero.", "In SQLite, AVG always returns a REAL: 150.0, even over integers.", hold=1)

l(4, "An empty input still gives one row.", "An empty input still gives one row.")
l(4, "Sum the salaries in Legal. / Legal has no one, / so zero rows go in.", "SELECT SUM(salary) FROM employees WHERE dept_id = 4;  Legal has no one: zero rows go in.", hold=1)
l(4, "With no group by, / the whole input is one group, / so you still get exactly one row.", "With no GROUP BY, the whole input is one group, so you still get exactly one row.", hold=1)
l(4, "Count says zero. / But the sum, the average, the minimum, and the maximum / all say null, not zero.", "COUNT says 0. But SUM, AVG, MIN and MAX say NULL, not 0.", hold=1)
l(4, "Wrap it in coalesce, with zero, / or use sequel lite's total, / which gives zero point zero.", "Wrap it: COALESCE(SUM(salary), 0). Or SQLite's TOTAL(salary), which returns 0.0.", hold=1)

l(5, "Bare columns. / Who earns the most?", "Bare columns. Who earns the most?")
l(5, "Select name, and max salary. / Name is not aggregated, and not grouped, / so which name should it show?", "SELECT name, MAX(salary) FROM employees;  name is neither aggregated nor grouped. Which name?", hold=1)
l(5, "Postgres rejects it. / Sequel lite allows it, / and takes the name from the max row: Ada.", "PostgreSQL rejects it. SQLite allows it: with MAX it takes the name from the max row, Ada.", hold=1)
l(5, "The portable way: / order by salary, descending, / limit one.", "Portable: SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 1;", hold=1)

l(6, 'Recap. / Count star counts rows, / count of a column skips nulls, / and count distinct counts different values.', 'Recap. COUNT(*) counts rows, COUNT(col) skips NULLs, COUNT(DISTINCT col) counts different values.')
l(6, 'The others skip nulls, / return null over no rows, / and want coalesce. / No bare columns beside them.', 'The others skip NULLs and return NULL over no rows: wrap them in COALESCE. No bare columns beside them.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
