# Lesson video sql-17 · CTE (WITH). Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson seventeen. / Common table expressions.", "Lesson 17: CTE (WITH).")
l(0, 'In this lesson: / naming a step, / chaining steps, / recursion with depth, / cycles, / and the life of a C T E.', 'In this lesson: naming a step, chaining steps, recursion with depth, cycles, and the life of a CTE.', hold=0.5)

# beat 1: the film's scene 17, lines verbatim
l(1, "Common table expressions. / Name a subquery with with, and use it like a table.", "Common table expressions. Name a subquery with WITH, and use it like a table.")
l(1, "With department averages as a query, / select from it, as if it were real.", "WITH dept_avg AS (SELECT ...) SELECT * FROM dept_avg ...")
l(1, "A recursive C T E can walk a hierarchy: / start at Ada, then repeatedly add each person's reports.", "A recursive CTE can walk a hierarchy: start at Ada, then repeatedly add each person's reports.", hold=2)
l(1, "C T Es make long queries readable, / one named step at a time.", "CTEs make long queries readable, one named step at a time.")

l(2, "Chaining steps. / Each C T E can read the ones before it.", "Chaining steps. Each CTE can read the ones before it.")
l(2, "Step one, dept pay: / payroll per department: / three sixty five, one sixty, one forty.", "Step 1, dept_pay: payroll per department. Eng 365, Sales 160, Ops 140.", hold=0.5)
l(2, "Step two, total: / read dept pay, and add it up. / Six sixty five.", "Step 2, total: SELECT SUM(pay) FROM dept_pay → 665.", hold=0.5)
l(2, "The final select uses both: / Engineering's share is about fifty five percent.", "The final SELECT uses both: Eng's share is 365 / 665, about 55%.", hold=1)
l(2, "Nested, it reads inside out. / Named steps read top to bottom, / just as fast.", "Nested, the same logic reads inside out. Named steps read top to bottom, and run about as fast.")

l(3, "A recursive walk, with depth.", "A recursive walk, with depth.")
l(3, "The anchor finds Ada, at depth zero.", "The anchor: SELECT id, name, 0 FROM employees WHERE name = 'Ada'.", hold=0.5)
l(3, "Union all, the recursive part: / join employees to the rows found so far, / on manager I D, / and add one to the depth.", "UNION ALL the recursive part: JOIN tree t ON e.manager_id = t.id, with t.depth + 1.", hold=0.5)
l(3, "Round one adds Ben, Dee, and Finn, at depth one. / Round two adds Cy, Eve, and Gus, at depth two.", "Round 1 adds Ben, Dee and Finn at depth 1. Round 2 adds Cy, Eve and Gus at depth 2.", hold=0.5)
l(3, "Round three adds nothing, / so the recursion stops.", "Round 3 adds no rows, so the recursion stops.", hold=0.5)

l(4, "Stopping cycles.", "Stopping cycles.")
l(4, "Now a data mistake: / Cy manages Ben, / and Ben manages Cy.", "Now a data mistake: Cy manages Ben, and Ben manages Cy.", hold=0.5)
l(4, "Every round finds the same two people again. / With union all, it never stops.", "Every round finds the same two people again. With UNION ALL, it never stops.", hold=1)
l(4, "Guard it. / Cap the depth, / say, where depth is less than ten. / Or, without a depth column, / use union, which drops rows already seen.", "Guard it: cap the depth (WHERE t.depth < 10). Or, with no depth column, use UNION: it drops rows already seen.", hold=1)

l(5, "The life of a C T E.", "The life of a CTE.")
l(5, "A C T E lives only for its own statement. / To reuse it, / create a view.", "A CTE exists only for the statement that defines it. To reuse it in other queries, CREATE VIEW.", hold=1)
l(5, "The engine may inline it, like a sub query, / or materialise it once.", "The engine may inline it like a subquery, or materialise it once, as a temporary result.", hold=0.5)
l(5, "Postgres twelve and up inlines by default. / Sequel lite decides, / and since three point three five, / you can say materialized, or not.", "PostgreSQL 12+ inlines by default. SQLite decides itself; since 3.35 you can write AS MATERIALIZED or AS NOT MATERIALIZED.", hold=1)

l(6, 'Recap. / With names a step, / and later steps read earlier ones.', 'Recap. WITH names a step, and later steps read earlier ones.')
l(6, 'A recursive C T E: an anchor, / union all a part that joins itself, / until a round adds no rows. / Guard against cycles.', 'A recursive CTE: an anchor, UNION ALL a part that joins itself, until a round adds no rows. Guard against cycles.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
