# Narration for the SQL film. say = what Kokoro speaks ("/" = short pause); cap = the caption (defaults to say).
# One dataset throughout (salaries in thousands):
#   departments: 1 Eng, 2 Sales, 3 Ops, 4 Legal (no employees)
#   employees: 1 Ada Eng 150 mgr -, 2 Ben Eng 95 mgr 1, 3 Cy Eng 120 mgr 2, 4 Dee Sales 70 mgr 1,
#              5 Eve Sales 90 mgr 4, 6 Finn Ops 80 mgr 1, 7 Gus Ops 60 mgr 6       (avg 95)
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("sequel", "SQL"), "hold": hold})

l(0, "Most of the sequel you will ever write / comes down to about twenty commands.", "Most of the SQL you will ever write comes down to about 20 commands.")
l(0, "We'll use one small company the whole way: / an employees table, and a departments table.")
l(0, "Watch what each command does to the rows. / That picture is the whole skill.")

l(1, "Select and from. / Every query starts by naming a table, and the columns you want.", "SELECT and FROM. Every query starts by naming a table, and the columns you want.")
l(1, "Select name, salary, from employees.", "SELECT name, salary FROM employees;")
l(1, "The table is read row by row, / and only the two columns you asked for come out.", hold=1.5)
l(1, "Select star returns every column. / Fine for exploring, but name your columns in real code.", "SELECT * returns every column. Fine for exploring, but name your columns in real code.")

l(2, "Where. / Keep only the rows that match a condition.", "WHERE. Keep only the rows that match a condition.")
l(2, "Select star from employees, where salary is greater than eighty five.", "SELECT * FROM employees WHERE salary > 85;")
l(2, "Each row is tested. / Rows that fail drop out, before anything else happens.", hold=2)
l(2, "Where works on single rows, before grouping. / To filter groups, you'll need having.", "WHERE works on single rows, before grouping. To filter groups, you'll need HAVING.")

l(3, "Order by, and limit. / Sort the result, then keep the first few rows.", "ORDER BY and LIMIT. Sort the result, then keep the first few rows.")
l(3, "Order by salary, descending, / limit three.", "ORDER BY salary DESC LIMIT 3;")
l(3, "The rows re-stack from highest to lowest, / and everything after the third is cut.", hold=2)
l(3, "Without order by, row order is not guaranteed. / Never rely on it.", "Without ORDER BY, row order is not guaranteed. Never rely on it.")

l(4, "Distinct. / Remove duplicate rows from the result.", "DISTINCT. Remove duplicate rows from the result.")
l(4, "Select distinct department I D, from employees.", "SELECT DISTINCT dept_id FROM employees;")
l(4, "Seven rows carry only three different values. / The copies merge into one each.", hold=2)
l(4, "Distinct applies to the whole selected row, / not just the first column.", "DISTINCT applies to the whole selected row, not just the first column.")

l(5, "Insert. / Add new rows to a table.", "INSERT. Add new rows to a table.")
l(5, "Insert into employees, / the values eight, Ivy, sales, eighty five.", "INSERT INTO employees (id, name, dept_id, salary) VALUES (8, 'Ivy', 2, 85);")
l(5, "A new row slides into the table. / Every column gets a value, or its default.", hold=1.5)
l(5, "Always list the column names. / Then the insert won't break when the table changes.", "Always list the column names. Then the INSERT won't break when the table changes.")

l(6, "Update. / Change values in rows that already exist.", "UPDATE. Change values in rows that already exist.")
l(6, "Update employees, set salary to salary times one point one, / where department is ops.", "UPDATE employees SET salary = salary * 1.1 WHERE dept_id = 3;")
l(6, "Only the two matching rows change. / The rest are untouched.", hold=2)
l(6, "Forget the where, / and every salary in the company changes.", "Forget the WHERE, and every salary in the company changes.")

l(7, "Delete. / Remove rows from a table.", "DELETE. Remove rows from a table.")
l(7, "Delete from employees, where I D equals five.", "DELETE FROM employees WHERE id = 5;")
l(7, "One row is lifted out, / and the table closes the gap.", hold=1.5)
l(7, "Without a where, it empties the whole table. / Run it as a select first, to see what you'll hit.", "Without a WHERE, it empties the whole table. Run it as a SELECT first, to see what you'll hit.")

l(8, "Create, alter, and drop. / These change the shape of a table, not its rows.", "CREATE, ALTER and DROP. These change the shape of a table, not its rows.")
l(8, "Create table builds the columns, / each with a type.", "CREATE TABLE builds the columns, each with a type.")
l(8, "Alter table adds or removes a column later. / Drop table deletes the table, and all its data.", "ALTER TABLE adds or removes a column later. DROP TABLE deletes the table, and all its data.", hold=1.5)
l(8, "Drop has no undo. / Treat it with respect.", "DROP has no undo. Treat it with respect.")

l(9, "Constraints. / Rules the database enforces for you.", "Constraints. Rules the database enforces for you.")
l(9, "Primary key: / every row has a unique, non empty I D.", "PRIMARY KEY: every row has a unique, non-empty id.")
l(9, "Foreign key: / department I D must point at a real department. / Unique, not null, and check guard single values.", "FOREIGN KEY: dept_id must point at a real department. UNIQUE, NOT NULL and CHECK guard single values.", hold=1)
l(9, "A bad row is rejected at the door, / so bad data never gets in.")

l(10, "Inner join. / Combine rows from two tables where a key matches.", "INNER JOIN. Combine rows from two tables where a key matches.")
l(10, "Join departments on employee department I D equals department I D.", "SELECT e.name, d.name FROM employees e JOIN departments d ON e.dept_id = d.id;")
l(10, "Each employee is wired to its department, / and the two halves fuse into one wider row.", hold=2)
l(10, "Rows without a match on either side are dropped. / Legal has no employees, so it vanishes.", "Rows without a match on either side are dropped. Legal has no employees, so it vanishes.")

l(11, "Outer joins keep the rows that don't match.")
l(11, "Left join keeps every row from the left table. / Missing values on the right become null.", "LEFT JOIN keeps every row from the left table. Missing values on the right become NULL.")
l(11, "Departments left join employees, / where employee I D is null: / the departments with no one in them.", "departments d LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL", hold=1.5)
l(11, "Right join is the mirror. / Full join keeps everything from both sides.", "RIGHT JOIN is the mirror. FULL JOIN keeps everything from both sides.")

l(12, "Self join. / Join a table to itself, under two names.", "Self join. Join a table to itself, under two names.")
l(12, "Employees as E, join employees as M, / on E's manager I D equals M's I D.", "FROM employees e JOIN employees m ON e.manager_id = m.id")
l(12, "Every employee is wired up to their manager's row.", hold=2)
l(12, "Ada has no manager, so an inner join drops her. / Use a left join to keep her.", "Ada has no manager, so an INNER JOIN drops her. Use a LEFT JOIN to keep her.")

l(13, "Aggregates. / Collapse many rows into one number.", "Aggregates. Collapse many rows into one number.")
l(13, "Count, sum, average, minimum, and maximum.", "COUNT, SUM, AVG, MIN and MAX.")
l(13, "Seven salaries fold down into a single row. / The average is ninety five.", "7 salaries fold down into a single row. The average is 95.", hold=1.5)
l(13, "Count star counts rows. / Count of a column skips nulls, and so do the others.", "COUNT(*) counts rows. COUNT(column) skips NULLs, and so do the others.")

l(14, "Group by. / Run the aggregate once per group, instead of once overall.", "GROUP BY. Run the aggregate once per group, instead of once overall.")
l(14, "Select department, count, and average salary, / group by department.", "SELECT dept_id, COUNT(*), AVG(salary) FROM employees GROUP BY dept_id;")
l(14, "Rows gather into piles, / and each pile collapses into one row.", hold=2.5)
l(14, "Every selected column must be grouped, / or wrapped in an aggregate.")

l(15, "Having. / Filter the groups, after they're formed.", "HAVING. Filter the groups, after they're formed.")
l(15, "Group by department, / having average salary greater than seventy five.", "GROUP BY dept_id HAVING AVG(salary) > 75;")
l(15, "Ops averages seventy, / so that whole group drops out.", "Ops averages 70, so that whole group drops out.", hold=1.5)
l(15, "Where filters rows, before grouping. / Having filters groups, after.", "WHERE filters rows, before grouping. HAVING filters groups, after.")

l(16, "A sub query / is a query inside another query.", "Subqueries: a query inside another query.")
l(16, "Who earns more than average? / Salary greater than, select average salary from employees.", "Who earns more than average? WHERE salary > (SELECT AVG(salary) FROM employees)")
l(16, "The inner query runs first, and returns ninety five. / The outer query compares every row to it.", "The inner query runs first, and returns 95. The outer query compares every row to it.", hold=1.5)
l(16, "Only Ada and Cy clear the bar. / Ben earns exactly ninety five, which is not greater. / Sub queries also work with in, and with exists.", "Only Ada and Cy clear the bar. Ben earns exactly 95, which is not greater. Subqueries also work with IN and EXISTS.")

l(17, "Common table expressions. / Name a subquery with with, and use it like a table.", "Common table expressions. Name a subquery with WITH, and use it like a table.")
l(17, "With department averages as a query, / select from it, as if it were real.", "WITH dept_avg AS (SELECT ...) SELECT * FROM dept_avg ...")
l(17, "A recursive C T E can walk a hierarchy: / start at Ada, then repeatedly add each person's reports.", "A recursive CTE can walk a hierarchy: start at Ada, then repeatedly add each person's reports.", hold=2)
l(17, "C T Es make long queries readable, / one named step at a time.", "CTEs make long queries readable, one named step at a time.")

l(18, "Window functions. / Compute across related rows, without collapsing them.", "Window functions. Compute across related rows, without collapsing them.")
l(18, "Rank, over, partition by department, order by salary descending.", "RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)")
l(18, "Every row stays, / and a new rank column appears inside each department.", hold=2)
l(18, "Lag reads the previous row. / Sum over gives a running total.", "LAG() reads the previous row. SUM() OVER (ORDER BY …) gives a running total.")

l(19, "Case, and coalesce. / Logic inside a query.", "CASE and COALESCE. Logic inside a query.")
l(19, "Case when salary is at least a hundred, then high, / when at least eighty, then mid, / else low.", "CASE WHEN salary >= 100 THEN 'high' WHEN salary >= 80 THEN 'mid' ELSE 'low' END", hold=1)
l(19, "Coalesce returns the first value that isn't null. / Ada's empty manager becomes, none.", "COALESCE returns the first non-NULL value. Ada's empty manager becomes 'none'.", hold=1)
l(19, "Null is not equal to anything, not even null. / Test it with is null.", "NULL is not equal to anything, not even NULL. Test it with IS NULL.")

l(20, "Indexes, and transactions.", "Indexes and transactions.")
l(20, "An index is a sorted lookup structure. / Instead of scanning every row, the database jumps straight to the match.", "An index is a sorted lookup structure. Instead of scanning every row, the database jumps straight to the match.", hold=1)
l(20, "A transaction groups changes. / Begin, make them, then commit, and they all stick.", "A transaction groups changes. BEGIN, make them, then COMMIT, and they all stick.", hold=1)
l(20, "Or roll back, and it's as if nothing happened. / All, or nothing.", "Or ROLLBACK, and it's as if nothing happened. All or nothing.")

l(21, "Twenty commands. / And one order to remember: / from, where, group by, having, select, order by, limit.", "20 commands. And one order to remember: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.")
l(21, "That is the order the database runs a query in. / Write every query thinking in that order.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
