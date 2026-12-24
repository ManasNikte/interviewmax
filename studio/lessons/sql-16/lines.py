# Lesson video sql-16 · Subqueries. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson sixteen. / Queries inside queries.", "Lesson 16: Subqueries.")
l(0, 'In this lesson: / correlated queries, / the one row rule, / exists, / and derived tables.', 'In this lesson: a query in a query, correlated subqueries, the one-row rule, EXISTS vs NOT IN, and derived tables.', hold=0.5)

# beat 1: the film's scene 16, lines verbatim
l(1, "A sub query / is a query inside another query.", "Subqueries: a query inside another query.")
l(1, "Who earns more than average? / Salary greater than, select average salary from employees.", "Who earns more than average? WHERE salary > (SELECT AVG(salary) FROM employees)")
l(1, "The inner query runs first, and returns ninety five. / The outer query compares every row to it.", "The inner query runs first, and returns 95. The outer query compares every row to it.", hold=1.5)
l(1, "Only Ada and Cy clear the bar. / Ben earns exactly ninety five, which is not greater. / Sub queries also work with in, and with exists.", "Only Ada and Cy clear the bar. Ben earns exactly 95, which is not greater. Subqueries also work with IN and EXISTS.")

l(2, "Correlated sub queries. / Who earns more than their own department's average?", "Correlated subqueries. Who earns more than their own department's average?")
l(2, "The inner query uses the outer row's department, / so in effect, it re-runs for every row.", "Inner: … WHERE x.dept_id = e.dept_id. It uses the outer row, so it is, in effect, re-run for every row.", hold=1)
l(2, "Engineering averages about one twenty two, / Sales eighty, / and Ops seventy.", "Eng averages about 121.7, Sales 80, and Ops 70.", hold=0.5)
l(2, "Ada, Eve, and Finn beat their own department. / Cy's one twenty is just below Engineering's.", "Ada, Eve and Finn beat their own department's average. Cy's 120 is just below Eng's.", hold=0.5)
l(2, "Jay has no department. / Nothing matches null, / so his average is null, / and he's left out.", "And Jay, with dept_id NULL? x.dept_id = NULL matches nothing, the AVG is NULL, and he is left out.", hold=1)

l(3, "The one row rule.", "The one-row rule.")
l(3, "A sub query used as a value / must return at most one row.", "A subquery used as a value must return at most one row.")
l(3, "If it returns no rows, / the value is null.", "No rows → the value is NULL.", hold=0.5)
l(3, "If it returns several, / Postgres raises an error, / but sequel lite silently takes the first one. / That hides bugs.", "Several rows → PostgreSQL raises an error; SQLite silently takes the first. That hides bugs.", hold=1)

l(4, "Exists, and not in.", "EXISTS and NOT IN.")
l(4, "In tests membership in a list. / Exists asks if any row matches, / and stops at the first one.", "IN tests membership in a list. EXISTS asks if the inner query finds any row, and stops at the first match.", hold=1)
l(4, "Departments with no employees: / not exists finds Legal.", "Departments with no employees: WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id) → Legal.", hold=1)
l(4, "Not in fails. / Jay's null department lands in the list, / and comparing with null is never true, / so it returns nothing.", "NOT IN fails: Jay's NULL lands in the list, comparing with NULL is never true, so it returns nothing.", hold=1)

l(5, "Derived tables, and faster rewrites.", "Derived tables, and faster rewrites.")
l(5, "A sub query in from acts like a table. / Compute each department's average once, / then join it back.", "A subquery in FROM acts like a table: compute each department's average once, then join it back.", hold=1)
l(5, "Same three people, / but three averages, not one per row: / linear work, instead of up to n squared.", "Same three people, but 3 averages instead of one per row: O(n), where a correlated subquery can approach O(n²).", hold=1)
l(5, "A C T E or a window function says it more clearly. / Explain query plan shows what sequel lite does.", "A CTE or AVG() OVER (PARTITION BY dept_id) says it more clearly. EXPLAIN QUERY PLAN shows what SQLite does.", hold=1)

l(6, 'Recap. / As a value, a sub query returns at most one row. / A correlated one uses the outer row, / and runs once per row.', 'Recap. As a value, a subquery returns at most one row. A correlated one uses the outer row and runs per row.')
l(6, 'Use not exists, not not in. / For speed, compute once per group, and join.', 'Use NOT EXISTS, not NOT IN. For speed, compute once per group and join.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
