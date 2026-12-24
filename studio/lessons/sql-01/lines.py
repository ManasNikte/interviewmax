# Lesson video sql-01 · SELECT / FROM. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson one. / Select and from.", "Lesson 1: SELECT / FROM.")
l(0, "In this lesson: / picking columns, / expressions and aliases, / how null spreads, / the order a query runs in, / and two habits.",
  "In this lesson: picking columns, expressions and aliases, how NULL spreads, the order a query runs in, and two habits.", hold=1)

l(1, "Select and from. / Every query starts by naming a table, and the columns you want.", "SELECT and FROM. Every query starts by naming a table, and the columns you want.")
l(1, "Select name, salary, from employees.", "SELECT name, salary FROM employees;")
l(1, "The table is read row by row, / and only the two columns you asked for come out.", hold=1.5)
l(1, "Select star returns every column. / Fine for exploring, but name your columns in real code.", "SELECT * returns every column. Fine for exploring, but name your columns in real code.")

l(2, "Expressions. / Salary over twelve, as monthly. / Lower case name, then at corp dot I O, as email.",
  "Expressions: salary / 12 AS monthly, lower(name) || '@corp.io' AS email", hold=1.5)
l(2, "As names each new column. / The double bar joins text in sequel lite and Postgres; / My sequel uses con cat.",
  "AS names each new column. || joins text in SQLite and PostgreSQL; MySQL uses CONCAT().")
l(2, "One fifty over twelve gives twelve: / both sides are whole numbers. / Divide by twelve point oh to get twelve point five.",
  "150 / 12 gives 12: both sides are integers. Divide by 12.0 to get 12.5.", hold=1.5)
l(2, "A literal works too: / active, as status, on every row.", "A literal works too: 'active' AS status, on every row.", hold=1)

l(3, "Null spreads. / Arithmetic or joining text with null gives null.", "NULL spreads. Arithmetic or concatenation with NULL gives NULL.")
l(3, "Ada has no manager, / so manager I D plus one is null for her. / And hi, joined to null, is null.",
  "Ada has no manager, so manager_id + 1 is NULL for her. And 'Hi ' || NULL is NULL.", hold=1)
l(3, "Null means unknown. / Coalesce supplies a fallback.", "NULL means unknown. COALESCE(manager_id, 0) supplies a fallback.", hold=1.5)

l(4, "The order a query runs in: / from, where, group by, having, / then select, distinct, order by, limit.",
  "Run order: FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT", hold=1.5)
l(4, "Where runs before select, / so where annual is above fifteen hundred fails in Postgres. / The alias doesn't exist yet.",
  "WHERE runs before SELECT, so WHERE annual > 1500 fails in PostgreSQL. The alias doesn't exist yet.", hold=1)
l(4, "Repeat the expression, / or wrap the query in a sub query. / Sequel lite allows the alias, but don't rely on it.",
  "Repeat the expression, or wrap the query in a subquery. SQLite allows the alias, but don't rely on it.", hold=1)
l(4, "Order by runs after select, / so it can use the alias.", "ORDER BY runs after SELECT, so ORDER BY annual works.", hold=1)

l(5, "Two habits. / First: without order by, row order is not guaranteed.", "Two habits. First: without ORDER BY, row order is not guaranteed.")
l(5, "The same query can return a new order next time, / after a parallel scan or a page change. / Only order by promises one.",
  "The same query can return a new order next time, after a parallel scan or a page change. Only ORDER BY promises one.", hold=1.5)
l(5, "Second: name your columns. / Select star breaks when columns change, / and ships data nobody reads.",
  "Second: name your columns. SELECT * breaks when columns change, and ships data nobody reads.", hold=1)
l(5, "And an index holding every column you ask for can answer alone. / Select star asks for all of them.",
  "An index holding every column you ask for (a covering index) can answer alone. SELECT * asks for all of them.", hold=1)

l(6, "Recap. / Select picks and computes columns, and as names them. / Null in, null out.", "Recap. SELECT picks and computes columns, and AS names them. NULL in, NULL out.")
l(6, "Where can't see an alias; / order by can.", "WHERE can't see an alias; ORDER BY can.")
l(6, "Only order by fixes the order. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Only ORDER BY fixes the order. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
