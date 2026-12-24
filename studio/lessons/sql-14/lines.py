# Lesson video sql-14 · GROUP BY. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson fourteen. / Group by.", "Lesson 14: GROUP BY.")
l(0, 'In this lesson: / one row per group, / where groups come from, / empty groups, / the key, / and expressions.', 'In this lesson: one row per group, where groups come from, empty groups, grouping by the key, and expressions.', hold=0.5)

# beat 1: the film's scene 14, lines verbatim
l(1, "Group by. / Run the aggregate once per group, instead of once overall.", "GROUP BY. Run the aggregate once per group, instead of once overall.")
l(1, "Select department, count, and average salary, / group by department.", "SELECT dept_id, COUNT(*), AVG(salary) FROM employees GROUP BY dept_id;")
l(1, "Rows gather into piles, / and each pile collapses into one row.", hold=2.5)
l(1, "Every selected column must be grouped, / or wrapped in an aggregate.")

l(2, "Groups come from rows that exist.", "Groups come from rows that exist.")
l(2, "Add Jay, a contractor with no department. / His department I D is null.", "Add Jay, a contractor with no department. His dept_id is NULL.", hold=1)
l(2, "All the null keys form one group of their own. / So we get four rows: / one, two, three, and null.", "All NULL keys form one group of their own. So: 4 rows, for 1, 2, 3 and NULL.", hold=1.5)
l(2, "And Legal? / No employee has department four, / so no row makes a group. / Legal is missing.", "And Legal? No employee has dept_id 4, so there is no row to make a group. Legal is missing.", hold=1)

l(3, "Showing empty groups.", "Showing empty groups.")
l(3, "Start from departments, / the table with every key. / Left join employees, / so Legal survives.", "Start FROM departments, the table with every key, and LEFT JOIN employees, so Legal survives, with NULLs.", hold=1)
l(3, "Count e dot I D, not star. / Legal's one null row counts zero.", "COUNT(e.id), not COUNT(*): Legal's one NULL-filled row counts 0.", hold=1)
l(3, "Sum of no salaries is null. / Coalesce it with zero, / so Legal's payroll reads zero.", "SUM over no salaries is NULL. COALESCE(SUM(e.salary), 0) makes Legal's payroll 0.", hold=1.5)
l(3, "And Jay? / He belongs to no department, / so he is not counted anywhere.", "And Jay? He belongs to no department, so he is not counted anywhere.", hold=0.5)

l(4, "Group by the key, not just the label.", "Group by the key, not just the label.")
l(4, "Say the company opens a second Sales team, / department five, / also named Sales.", "Say the company opens a second Sales team: department 5, also named Sales.", hold=1)
l(4, "Group by name, / and both teams merge into one row: / Sales, three people.", "GROUP BY d.name: both teams merge into one row, Sales with 3 people.", hold=1.5)
l(4, "Group by department I D, and name. / The I D keeps them apart, / and the name is there to read.", "GROUP BY d.id, d.name: the id keeps them apart, and the name is there to read.", hold=1.5)

l(5, "Grouping by an expression.", "Grouping by an expression.")
l(5, "Group by the year of the hire date, / and you get one row per hiring year.", "GROUP BY strftime('%Y', hired_at): one row per hiring year.", hold=1.5)
l(5, "Twenty twenty two had two hires. / Every other year had one.", "2022 had two hires. Every other year had one.", hold=1)
l(5, "Use year and month the same way, / for revenue per month.", "Use '%Y-%m' the same way, for revenue per month.")
l(5, "To build the groups, / the database sorts the rows, in n log n, / or hashes them, in about linear time.", "To build groups the database sorts the rows, O(n log n), or hashes them, about O(n).", hold=1)

l(6, 'Recap. / One row per group; / every selected column is grouped or aggregated. / Null keys form one group.', 'Recap. One row per group; every selected column is grouped or aggregated. NULL keys form one group.')
l(6, 'For empty groups, / start from the key table, left join, / count the key, and coalesce the sum. / Group by the I D.', 'Empty groups: start from the key table, LEFT JOIN, COUNT the key, COALESCE the sum. GROUP BY the id.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
