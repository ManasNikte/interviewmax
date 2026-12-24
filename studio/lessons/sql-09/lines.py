# Lesson video sql-09 · Constraints. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson nine. / Constraints.", "Lesson 9: Constraints.")
l(0, "In this lesson: / rules at the door, / check and null, / unique and pairs, / the signup race, / and keys in sequel lite.",
  "In this lesson: rules at the door, CHECK and NULL, UNIQUE and pairs, the signup race, and keys in SQLite.", hold=1)

l(1, "Constraints. / Rules the database enforces for you.", "Constraints. Rules the database enforces for you.")
l(1, "Primary key: / every row has a unique, non empty I D.", "PRIMARY KEY: every row has a unique, non-empty id.")
l(1, "Foreign key: / department I D must point at a real department. / Unique, not null, and check guard single values.", "FOREIGN KEY: dept_id must point at a real department. UNIQUE, NOT NULL and CHECK guard single values.", hold=1)
l(1, "A bad row is rejected at the door, / so bad data never gets in.")

l(2, "Check and null. / Level must be between one and five.", "CHECK and NULL: level INTEGER CHECK (level BETWEEN 1 AND 5)", hold=0.5)
l(2, "Level seven makes the check false, / so the row is rejected.", "level = 7 makes the CHECK false, so the row is rejected.", hold=1.5)
l(2, "But a null level makes the check null, not false, / and a check only fails on false. / The row gets in.",
  "But level NULL makes the CHECK NULL, not FALSE, and a CHECK only fails on FALSE. The row gets in.", hold=1.5)
l(2, "Pair check with not null, / when the value is required.", "Pair CHECK with NOT NULL when the value is required.", hold=1.5)

l(3, "Unique, and pairs. / A unique column accepts many nulls, / because null never equals null.",
  "UNIQUE, and pairs. A UNIQUE column accepts many NULLs, because NULL never equals NULL.", hold=1)
l(3, "Unique of employee I D and skill guards the pair. / Employee two can list sequel and python, / but not sequel twice.",
  "UNIQUE (employee_id, skill) guards the pair: employee 2 can list sql and python, but not sql twice.", hold=1)
l(3, "Insert or ignore loads the raw rows, / and quietly skips each one that breaks a rule.",
  "INSERT OR IGNORE loads the raw rows, and quietly skips each one that breaks a rule.", hold=2.5)

l(4, "The signup race. / Two requests ask, does this email exist? / Both are told no.", "The signup race. Two requests ask: does this email exist? Both are told no.", hold=1)
l(4, "Both insert, / and the app's check lets a duplicate through.", "Both insert, and the app's check lets a duplicate through.", hold=1.5)
l(4, "A unique constraint is checked inside the write itself, / so the second insert fails. / It costs one index, / almost always worth it.",
  "A UNIQUE constraint is checked inside the write itself, so the second INSERT fails. It costs one index, almost always worth it.", hold=1.5)

l(5, "Keys in sequel lite. / Only an integer primary key is guaranteed not null. / For any other key type, add not null yourself.",
  "Keys in SQLite. Only INTEGER PRIMARY KEY is guaranteed NOT NULL. For any other key type, add NOT NULL yourself.", hold=1.5)
l(5, "And foreign keys are enforced only after pragma foreign keys on. / Then department nine is rejected: / no such department.",
  "And FOREIGN KEYs are enforced only after PRAGMA foreign_keys = ON. Then dept_id 9 is rejected: no such department.", hold=1.5)

l(6, "Recap. / A check passes on null, so pair it with not null. / Unique allows many nulls, and can guard a pair.",
  "Recap. A CHECK passes on NULL, so pair it with NOT NULL. UNIQUE allows many NULLs, and can guard a pair.")
l(6, "Only a unique constraint stops the signup race.", "Only a UNIQUE constraint stops the signup race.")
l(6, "In sequel lite, add not null to keys, and turn foreign keys on. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "In SQLite, add NOT NULL to keys, and turn foreign keys on. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
