# Lesson video sql-03 · ORDER BY / LIMIT. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson three. / Order by, and limit.", "Lesson 3: ORDER BY / LIMIT.")
l(0, "In this lesson: / sorting and cutting, / ties, / where nulls sort, / what a top three costs, / and fast deep pages.",
  "In this lesson: sorting and cutting, ties, where NULLs sort, what a top 3 costs, and fast deep pages.", hold=1)

l(1, "Order by, and limit. / Sort the result, then keep the first few rows.", "ORDER BY and LIMIT. Sort the result, then keep the first few rows.")
l(1, "Order by salary, descending, / limit three.", "ORDER BY salary DESC LIMIT 3;")
l(1, "The rows re-stack from highest to lowest, / and everything after the third is cut.", hold=2)
l(1, "Without order by, row order is not guaranteed. / Never rely on it.", "Without ORDER BY, row order is not guaranteed. Never rely on it.")

l(2, "Ties. / Ben and Cara both earn one twenty.", "Ties. Ben and Cara both earn 120.")
l(2, "Sorted by salary alone, / their order can swap between runs. / Page one shows Cara, / and page two shows Cara again. / Ben is never seen.",
  "Sorted by salary alone, their order can swap between runs. Page 1 shows Cara, and page 2 shows Cara again. Ben is never seen.", hold=1.5)
l(2, "Add a second key. / Comma, name ascending, / only breaks ties in the first. / End with a unique column, like I D, / and the order is fixed.",
  "Add a second key: ORDER BY salary DESC, name ASC only breaks ties in the first. End with a unique column like id, and the order is fixed.", hold=1.5)

l(3, "Where nulls sort. / In sequel lite, null counts as smaller than any value, / so ascending puts nulls first.",
  "Where NULLs sort. In SQLite, NULL counts as smaller than any value, so ASC puts NULLs first.", hold=1)
l(3, "Postgres puts them last. / Write nulls last, or nulls first, / and every database agrees.",
  "PostgreSQL puts them last. Write NULLS LAST or NULLS FIRST, and every database agrees.", hold=1.5)

l(4, "What a top three costs. / Order by runs after select, so it can sort by an alias. / Limit runs after that, so you get a true top three.",
  "What a top 3 costs. ORDER BY runs after SELECT, so it can sort by an alias. LIMIT runs after that: a true top 3.")
l(4, "With no index on salary, / every row must still be looked at.", "With no index on salary, every row must still be looked at.")
l(4, "But the engine keeps only the best three as it goes. / That is about n log three, / not a full sort of n log n.",
  "But the engine keeps only the best 3 as it goes: about O(n log 3), not a full O(n log n) sort.", hold=2)

l(5, "Paging far down. / Limit twenty, offset a hundred thousand, / still reads a hundred thousand rows, / and throws them away.",
  "Paging far down. LIMIT 20 OFFSET 100000 still reads 100,000 rows, and throws them away.", hold=1.5)
l(5, "Keyset pagination remembers the last row you showed: / salary ninety, I D forty two. / Where salary and I D come after it, / limit twenty.",
  "Keyset pagination remembers the last row shown: WHERE (salary, id) < (90, 42) ORDER BY salary DESC, id DESC LIMIT 20", hold=1.5)
l(5, "With an index on salary and I D, / it jumps straight to the page. / No offset, and the same speed on page five thousand.",
  "With an index on (salary, id), it jumps straight to the page. No OFFSET, and the same speed on page 5,000.", hold=1.5)

l(6, "Recap. / Order by, then limit. / Add keys to break ties, and end with a unique one.",
  "Recap. ORDER BY, then LIMIT. Add keys to break ties, and end with a unique one.")
l(6, "Say nulls first or last, / and remember a top three still looks at every row.", "Say NULLS FIRST or LAST, and remember a top 3 still looks at every row.")
l(6, "For deep pages, use a keyset, not offset. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "For deep pages, use a keyset, not OFFSET. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
