# Lesson video sql-19 · CASE / COALESCE. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson nineteen. / Case, and coalesce.", "Lesson 19: CASE / COALESCE.")
l(0, 'In this lesson: / logic in a query, / branch order, / nulls and defaults, / pivots, / and safe division.', 'In this lesson: logic in a query, branch order, NULLs and defaults, pivots, and safe division and sorting.', hold=0.5)

# beat 1: the film's scene 19, lines verbatim
l(1, "Case, and coalesce. / Logic inside a query.", "CASE and COALESCE. Logic inside a query.")
l(1, "Case when salary is at least a hundred, then high, / when at least eighty, then mid, / else low.", "CASE WHEN salary >= 100 THEN 'high' WHEN salary >= 80 THEN 'mid' ELSE 'low' END", hold=1)
l(1, "Coalesce returns the first value that isn't null. / Ada's empty manager becomes, none.", "COALESCE returns the first non-NULL value. Ada's empty manager becomes 'none'.", hold=1)
l(1, "Null is not equal to anything, not even null. / Test it with is null.", "NULL is not equal to anything, not even NULL. Test it with IS NULL.")

l(2, "The first true branch wins.", "The first true branch wins.")
l(2, "Case checks branches top to bottom, / and stops at the first true one.", "CASE checks its branches top to bottom, and stops at the first one that is true.")
l(2, "Put mid first: / salary at least ninety. / Then senior: / at least one twenty. / Ada earns one fifty.", "WHEN salary >= 90 THEN 'mid' first, WHEN salary >= 120 THEN 'senior' second. Ada earns 150.", hold=0.5)
l(2, "One fifty is at least ninety, / so Ada gets mid. / Senior is never reached.", "150 >= 90 is true, so Ada is labelled 'mid', and the senior branch is never reached.", hold=0.5)
l(2, "Put the highest threshold first. / And without an else, / no match gives null.", "Order branches from the highest threshold down. Without ELSE, a row that matches nothing gets NULL.", hold=0.5)

l(3, "Nulls, and defaults.", "NULLs and defaults.")
l(3, "Case manager I D, when null, / never matches: / it tests equals null, / which is unknown.", "CASE manager_id WHEN NULL THEN … never matches: it tests manager_id = NULL, which is unknown.", hold=0.5)
l(3, "Instead, use: / when manager I D is null.", "Write CASE WHEN manager_id IS NULL THEN … instead.", hold=0.5)
l(3, "Coalesce returns its first non null argument: / null, null, x, y, gives x.", "COALESCE(NULL, NULL, 'x', 'y') returns 'x': the first non-NULL argument.", hold=0.5)
l(3, "With no department, / coalesce the name to Unassigned, / and group by that expression.", "For people with no department: COALESCE(d.name, 'Unassigned'), and GROUP BY that same expression.", hold=0.5)

l(4, "Pivots, with conditional aggregation.", "Pivots, with conditional aggregation.")
l(4, "Count each salary band as its own column, / one row per department.", "Count each salary band as its own column, one row per department.")
l(4, "Sum of, case when salary is at least one twenty, then one, else zero. / Each senior adds one.", "SUM(CASE WHEN salary >= 120 THEN 1 ELSE 0 END) AS senior: each senior adds 1.", hold=0.5)
l(4, "Mid is at least ninety, and below one twenty. / Junior is below ninety. / Engineering: two senior, one mid, no junior.", "mid: salary >= 90 AND salary < 120. junior: salary < 90. Eng: 2 senior, 1 mid, 0 junior.", hold=0.5)
l(4, "One pass over the table, / each boundary counted once.", "One pass over the table, and every boundary is counted exactly once.")

l(5, "Safe division, and custom order.", "Safe division, and custom order.")
l(5, "Revenue divided by last month's revenue / breaks when last month was zero.", "revenue / prev_revenue breaks when prev_revenue is 0.")
l(5, "Null if, of prev revenue and zero, / turns zero into null, / so you get null, not an error. / Times one point zero avoids integer division.", "revenue * 1.0 / NULLIF(prev_revenue, 0): NULLIF turns 0 into NULL, so the result is NULL. * 1.0 avoids integer division.", hold=0.5)
l(5, "And case can sort: / order by case status, when urgent then zero, / when normal then one, else two.", "ORDER BY CASE status WHEN 'urgent' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END", hold=0.5)

l(6, 'Recap. / Case returns the first true branch: / most specific first. / No else means null.', 'Recap. CASE returns the first true branch, so put the most specific first. No ELSE means NULL.')
l(6, 'Test with is null. / Coalesce gives defaults, / sum of case pivots, / and null if stops division by zero.', 'Test with IS NULL. COALESCE gives defaults, SUM(CASE …) pivots, and NULLIF stops division by zero.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
