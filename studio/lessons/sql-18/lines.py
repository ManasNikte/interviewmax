# Lesson video sql-18 · Window functions. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Lesson eighteen. / Window functions.", "Lesson 18: Window functions.")
l(0, 'In this lesson: / keeping every row, / ranking ties, / top N per group, / lag, / and running totals.', 'In this lesson: keeping every row, ranking ties, top N per group, LAG, and running totals.', hold=0.5)

# beat 1: the film's scene 18, lines verbatim
l(1, "Window functions. / Compute across related rows, without collapsing them.", "Window functions. Compute across related rows, without collapsing them.")
l(1, "Rank, over, partition by department, order by salary descending.", "RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)")
l(1, "Every row stays, / and a new rank column appears inside each department.", hold=2)
l(1, "Lag reads the previous row. / Sum over gives a running total.", "LAG() reads the previous row. SUM() OVER (ORDER BY …) gives a running total.")

l(2, "Three ways to rank a tie.", "Three ways to rank a tie.")
l(2, "Salaries one fifty, one twenty, one twenty, ninety five, / in descending order.", "Salaries 150, 120, 120, 95, ordered descending.", hold=0.5)
l(2, "Row number never ties: / one, two, three, four.", "ROW_NUMBER never ties: 1, 2, 3, 4.", hold=0.5)
l(2, "Rank gives ties the same number, / then skips: / one, two, two, four.", "RANK gives ties the same number, then skips: 1, 2, 2, 4.", hold=0.5)
l(2, "Dense rank ties, without a gap: / one, two, two, three.", "DENSE_RANK ties without a gap: 1, 2, 2, 3.", hold=0.5)

l(3, "Top N per group.", "Top N per group.")
l(3, "Top two earners per department: / number the rows in each department, / highest salary first.", "Top 2 earners per department: ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn.", hold=0.5)
l(3, "You can't filter r n in where: / windows are computed after where runs.", "You can't write WHERE rn <= 2 here: windows are computed after WHERE has already run.", hold=0.5)
l(3, "So compute them in a C T E, / then filter outside. / Ben, number three in Engineering, drops out.", "So compute rn in a CTE, then filter outside: WHERE rn <= 2. Ben, number 3 in Eng, drops out.", hold=0.5)
l(3, "If ties should all stay, / use dense rank instead.", "If ties should all stay, use DENSE_RANK instead.")

l(4, "Lag, and month over month change.", "LAG, and month-over-month change.")
l(4, "First, total orders per month, in a C T E: / January two thousand, / February thirty nine hundred, / then April and May.", "First, SUM the orders per month in a CTE: Jan 2000, Feb 3900, then Apr and May.", hold=0.5)
l(4, "Revenue minus lag of revenue, / is the change from the previous row.", "revenue - LAG(revenue) OVER (ORDER BY month) is the change from the previous row.", hold=0.5)
l(4, "January has no previous row, / so its change is null, not zero, / unless you give lag a default.", "January has no previous row, so its change is NULL, not 0, unless you give a default: LAG(revenue, 1, 0).", hold=0.5)
l(4, "March had no orders, / so April is compared with February: / minus nineteen hundred.", "March had no orders, so April is compared with February: -1900.", hold=0.5)

l(5, "Running totals, and frames.", "Running totals, and frames.")
l(5, "Sum of revenue, over, order by month, / adds each month to all the months before it.", "SUM(revenue) OVER (ORDER BY month) adds each month to all the months before it.", hold=1)
l(5, "Careful with ties. / By default, rows with the same order by value / share one running total.", "Careful with ties: the default RANGE frame includes every peer, so two orders on the same day share one total.", hold=1)
l(5, "Rows between unbounded preceding and current row / adds strictly one row at a time. / Sequel lite has windows since three point two five.", "ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW adds one row at a time. SQLite has windows since 3.25.", hold=1)

l(6, 'Recap. / A window computes across related rows, / and keeps every row. / The three rankings differ only on ties.', 'Recap. A window computes across related rows and keeps every row. The three rankings differ only on ties.')
l(6, 'Filter windows in an outer query. / Lag starts with null, / and the default frame groups ties.', 'Filter windows in an outer query. LAG starts with NULL, and the default frame groups ties.')
l(6, 'Now: the quiz, the exercises, the assignment, and the code problem.', 'Now: quiz, exercises, assignment and the code problem.')

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
