# Lesson video sql-06 · UPDATE. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson six. / Update.", "Lesson 6: UPDATE.")
l(0, "In this lesson: / changing rows, / preview then commit, / finding rows by name, / and how set reads the row.",
  "In this lesson: changing rows, preview then commit, finding rows by name, and how SET reads the row.", hold=1)

l(1, "Update. / Change values in rows that already exist.", "UPDATE. Change values in rows that already exist.")
l(1, "Update employees, set salary to salary times one point one, / where department is ops.", "UPDATE employees SET salary = salary * 1.1 WHERE dept_id = 3;")
l(1, "Only the two matching rows change. / The rest are untouched.", hold=2)
l(1, "Forget the where, / and every salary in the company changes.", "Forget the WHERE, and every salary in the company changes.")

l(2, "Preview, then commit. / Run the same where as a select first, / and count the rows: two.",
  "Preview, then commit. Run the same WHERE as a SELECT first, and count the rows: 2.", hold=1.5)
l(2, "Then begin a transaction, and update. / Two rows changed, / matching the preview, so commit.",
  "BEGIN; UPDATE …;  → 2 rows changed. It matches the preview, so COMMIT.", hold=2)
l(2, "If it says seven, / the where went missing. / Roll back, and every old value returns.",
  "If it says 7, the WHERE went missing. ROLLBACK, and every old value returns.", hold=2.5)

l(3, "Find rows by name. / Raise Sales and Ops, for people hired before twenty twenty three.",
  "Find rows by name: raise Sales and Ops staff hired before 2023.")
l(3, "Department I D in a sub query, / select I D from departments where name is Sales or Ops, / returns two and three, / and survives renumbering.",
  "dept_id IN (SELECT id FROM departments WHERE name IN ('Sales', 'Ops')) returns 2 and 3, and survives renumbering.", hold=1.5)
l(3, "Dates stored as year, month, day text / sort in date order, / so hired at before twenty twenty three, January first, is a correct text comparison.",
  "ISO dates (YYYY-MM-DD) sort as text in date order, so hired_at < '2023-01-01' is a correct comparison.", hold=1.5)
l(3, "Three people match: / Dee, Eve, and Finn. / Each gets times eleven, over ten.", "Three people match: Dee, Eve and Finn. Each gets salary * 11 / 10.", hold=1.5)

l(4, "Set reads the old row. / Every expression sees the values from before the update.",
  "SET reads the old row. Every expression sees the values from before the update.")
l(4, "So set a to b, and b to a, / swaps them in sequel lite and Postgres. / My sequel goes left to right, and copies instead.",
  "SET a = b, b = a swaps them in SQLite and PostgreSQL. MySQL goes left to right, and copies instead.", hold=1.5)
l(4, "Keep salaries whole. / Ninety five times eleven, over ten, is one oh four. / Times one point one gives a float, with a rounding error.",
  "Keep salaries whole: 95 * 11 / 10 = 104, an integer. 95 * 1.1 = 104.50000000000001, a float.", hold=1.5)
l(4, "And changing an indexed column rewrites the index too. / Changing a primary key can cascade.",
  "Changing an indexed column rewrites the index too. Changing a primary key can cascade to other tables.", hold=1)

l(5, "Recap. / Preview the where as a select, / then update inside a transaction, ready to roll back.",
  "Recap. Preview the WHERE as a SELECT, then UPDATE inside a transaction, ready to ROLLBACK.")
l(5, "Look ids up by name, / and compare I S O dates as text.", "Look ids up by name, and compare ISO dates as text.")
l(5, "Set reads the old row, and times eleven over ten stays whole. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "SET reads the old row, and * 11 / 10 stays whole. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
