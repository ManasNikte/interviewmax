# Lesson video sql-02 · WHERE. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson two. / Where.", "Lesson 2: WHERE.")
l(0, "In this lesson: / filtering rows, / only true survives, / null traps, / and before or, / and filters an index can use.",
  "In this lesson: filtering rows, only TRUE survives, NULL traps, AND before OR, and filters an index can use.", hold=1)

l(1, "Where. / Keep only the rows that match a condition.", "WHERE. Keep only the rows that match a condition.")
l(1, "Select star from employees, where salary is greater than eighty five.", "SELECT * FROM employees WHERE salary > 85;")
l(1, "Each row is tested. / Rows that fail drop out, before anything else happens.", hold=2)
l(1, "Where works on single rows, before grouping. / To filter groups, you'll need having.", "WHERE works on single rows, before grouping. To filter groups, you'll need HAVING.")

l(2, "Only true survives. / A test is true, false, or null, meaning unknown. / Where keeps only true.",
  "Only TRUE survives. A test can be TRUE, FALSE, or NULL (unknown). WHERE keeps only TRUE.", hold=1)
l(2, "Where manager I D equals null. / Any comparison with null is null, / so zero rows come back.",
  "WHERE manager_id = NULL: any comparison with NULL is NULL, so 0 rows come back.", hold=1.5)
l(2, "Write is null, or is not null, instead. / Is null returns Ada, who has no manager.",
  "Write IS NULL, or IS NOT NULL, instead. IS NULL returns Ada, who has no manager.", hold=1)

l(3, "Two null traps. / Jay is a contractor with no department.", "Two NULL traps. Jay is a contractor with no department.")
l(3, "Department I D not equal to one / is null for Jay, so he silently drops out. / Add, or department I D is null, in brackets.",
  "dept_id <> 1 is NULL for Jay, so he silently drops out. Add (… OR dept_id IS NULL).", hold=1.5)
l(3, "Not in has the same trap. / The manager I D list holds Ada's null, / so not in means not equal to each, and not equal to null.",
  "id NOT IN (1, 2, 4, 6, NULL) means id <> 1 AND … AND id <> NULL.", hold=1)
l(3, "That is never true, so nothing comes back. / Use not exists instead.", "That is never TRUE, so nothing comes back. Use NOT EXISTS instead.", hold=1.5)

l(4, "And binds tighter than or. / Department one, or department two and salary over a hundred,",
  "AND binds tighter than OR:  dept_id = 1 OR dept_id = 2 AND salary > 100", hold=0.5)
l(4, "is read as department one, / or, department two with salary over a hundred. / So Ben passes on ninety five.",
  "… is read as dept_id = 1 OR (dept_id = 2 AND salary > 100). Ben passes on 95.", hold=1.5)
l(4, "Brackets fix it. / And between includes both ends: ninety and a hundred twenty pass.",
  "Parentheses fix it. BETWEEN 90 AND 120 includes both ends: 90 and 120 both pass.", hold=1.5)
l(4, "And like ignores case in sequel lite, / but not in Postgres.", "LIKE ignores ASCII case in SQLite, but not in PostgreSQL.")

l(5, "Keep the column bare. / An index is a sorted copy of a column, / so it can jump to a range.",
  "Keep the column bare. An index is a sorted copy of a column, so the database can jump to a range.")
l(5, "Hired at from twenty twenty two, up to twenty twenty three, / is a range on the bare column: / the index jumps there.",
  "hired_at >= '2022-01-01' AND hired_at < '2023-01-01' is a range on the bare column. The index jumps there.", hold=1.5)
l(5, "Wrap it in a function, like the year, / and every row must be computed and checked.",
  "strftime('%Y', hired_at) = '2022' hides the column: every row must be computed and checked.", hold=2)

l(6, "Recap. / Where keeps only true rows, / and comparing with null is unknown: use is null.", "Recap. WHERE keeps only TRUE rows, and comparing with NULL is unknown: use IS NULL.")
l(6, "Watch not equal and not in for nulls, / and bracket mixed and, or.", "Watch <> and NOT IN for NULLs, and parenthesise mixed AND / OR.")
l(6, "Keep the column bare, so an index can help. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Keep the column bare, so an index can help. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
