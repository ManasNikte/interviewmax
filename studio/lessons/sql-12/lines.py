# Lesson video sql-12 · Self join. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson twelve. / Self join.", "Lesson 12: Self join.")
l(0, 'In this lesson: / two names, / beating your manager, / pairs, / direction, / and levels.', 'In this lesson: two names, beating your manager, pairs, join direction, and one level per join.', hold=0.5)

# beat 1: the film's scene 12, lines verbatim
l(1, "Self join. / Join a table to itself, under two names.", "Self join. Join a table to itself, under two names.")
l(1, "Employees as E, join employees as M, / on E's manager I D equals M's I D.", "FROM employees e JOIN employees m ON e.manager_id = m.id")
l(1, "Every employee is wired up to their manager's row.", hold=2)
l(1, "Ada has no manager, so an inner join drops her. / Use a left join to keep her.", "Ada has no manager, so an INNER JOIN drops her. Use a LEFT JOIN to keep her.")

l(2, "Who earns more than their manager?", "Who earns more than their manager?")
l(2, "After the self join, / each row holds the employee's salary, / and the manager's salary, side by side.", "After the self join, each row holds e.salary and m.salary side by side.", hold=0.5)
l(2, "Keep the rows where e dot salary is greater than m dot salary. / Cy earns one twenty, over Ben's ninety five. / Eve earns ninety, over Dee's seventy.",
  "WHERE e.salary > m.salary. Cy earns 120, over Ben's 95. Eve earns 90, over Dee's 70.", hold=1)
l(2, "Greater than is strict. / If Cy earned exactly ninety five, / a tie, / Cy would not count.", "Greater than is strict. If Cy earned exactly 95, a tie with Ben, Cy would not count.", hold=0.5)

l(3, "Pairs, without duplicates.", "Pairs, without duplicates.")
l(3, "Join employees as A, to employees as B, / on the same department I D.", "FROM employees a JOIN employees b ON a.dept_id = b.dept_id", hold=0.5)
l(3, "Engineering has Ada, Ben, and Cy: / nine pairs, / including Ada with Ada.", "Engineering has Ada, Ben and Cy. The join pairs each with all three: 9 rows, including Ada with Ada.", hold=1)
l(3, "Not equal removes the self pairs, / but keeps Ada, Ben, and Ben, Ada. / Six rows.", "a.id <> b.id removes the self-pairs, but keeps (Ada, Ben) and (Ben, Ada). 6 rows.", hold=1)
l(3, "Less than keeps one order of each pair. / Three rows, each pair once.", "a.id < b.id keeps one order of each pair: 3 rows, each pair once.", hold=1)

l(4, "Which way does the join point?", "Which way does the join point?")
l(4, "On m dot I D equals e dot manager I D, / each row finds its manager. / Upward.", "ON m.id = e.manager_id: each row finds its manager. Upward.", hold=0.5)
l(4, "Flip it, / and m dot manager I D equals e dot I D / finds each person's reports instead. / Downward.", "Flip it: ON m.manager_id = e.id finds each person's reports instead. Downward.", hold=0.5)
l(4, "Group by manager, and count: / Ada has three direct reports, / the others one each.", "GROUP BY manager, COUNT(*): Ada has 3 direct reports; Ben, Dee and Finn have 1 each.", hold=1)
l(4, "Index manager I D, / so who reports to X is a quick lookup.", "Index manager_id, so 'who reports to X' is a quick lookup, not a full scan.")

l(5, "One level per join.", "One level per join.")
l(5, "Gus reports to Finn, / and Finn reports to Ada. / One self join finds Finn.", "Gus reports to Finn, and Finn reports to Ada. One self join finds Finn.", hold=0.5)
l(5, "A second self join, on the manager's manager, / finds the skip-level boss: Ada.", "A second join, m2.id = m.manager_id, finds the skip-level manager: Ada.", hold=1.5)
l(5, "Each join climbs one level. / For unknown depth, / use a recursive C T E, / in lesson seventeen.", "Each join climbs exactly one level. For unknown depth, you need a recursive CTE (lesson 17).", hold=1)

l(6, 'Recap. / A self join reads one table under two aliases. / Left join keeps people with no manager.', 'Recap. A self join reads one table under two aliases. LEFT JOIN keeps people with no manager.')
l(6, 'Compare with a strict greater than, / list pairs with less than, / and add one join per level.', 'Compare with a strict >, list pairs with a.id < b.id, and add one join per level.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
