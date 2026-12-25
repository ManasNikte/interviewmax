"""python3 tools/content/sql_build.py

Builds content/lessons/sql.json and content/problems/sql.json for the SQL course.
Every `expected` value is computed by running the reference solution with sqlite3 using the same
statement splitter as tools/validate.py, then a few results are asserted against hand-computed values.
The script also fails if any starter already produces the expected rows of any test.
"""
import json
import re
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# ---------------------------------------------------------------------------------------------------
# Shared dataset (identical in every problem)
# ---------------------------------------------------------------------------------------------------
BASE_SETUP = """CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  dept_id INTEGER REFERENCES departments(id),
  salary INTEGER NOT NULL,
  manager_id INTEGER REFERENCES employees(id),
  hired_at TEXT NOT NULL
);
INSERT INTO departments (id, name) VALUES
  (1, 'Engineering'), (2, 'Sales'), (3, 'Marketing'), (4, 'Legal');
INSERT INTO employees (id, name, dept_id, salary, manager_id, hired_at) VALUES
  (1, 'Ava', 1, 150000, NULL, '2019-03-01'),
  (2, 'Ben', 1, 120000, 1, '2020-06-15'),
  (3, 'Cara', 1, 120000, 2, '2021-01-10'),
  (4, 'Dan', 1, 95000, 2, '2022-08-01'),
  (5, 'Eve', 2, 110000, 1, '2019-11-20'),
  (6, 'Finn', 2, 70000, 5, '2023-02-14'),
  (7, 'Gia', 2, 115000, 5, '2021-09-05'),
  (8, 'Hal', 3, 85000, 1, '2020-04-01'),
  (9, 'Ivy', 3, 90000, 8, '2022-05-30'),
  (10, 'Jay', NULL, 60000, NULL, '2024-01-08');
"""

SCHEMA_NOTE = (
    "Schema (same in every problem):\n"
    "- `departments(id, name)`: Engineering (1), Sales (2), Marketing (3), Legal (4). Legal has nobody.\n"
    "- `employees(id, name, dept_id, salary, manager_id, hired_at)`: 10 people. Ava (the CEO) and Jay (a contractor) "
    "have no manager; Jay has no department; Ben and Cara both earn 120000. `hired_at` is an ISO date string."
)

DML_NOTE = (
    "Write several statements separated by `;`. Only the rows of your LAST statement are compared, "
    "so finish with the SELECT described above."
)

ORDERS_SETUP = """CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  amount INTEGER NOT NULL,
  ordered_at TEXT NOT NULL
);
INSERT INTO orders (id, employee_id, amount, ordered_at) VALUES
  (1, 5, 1200, '2026-01-05'),
  (2, 6, 800, '2026-01-20'),
  (3, 7, 1500, '2026-02-03'),
  (4, 5, 400, '2026-02-17'),
  (5, 7, 2000, '2026-02-28'),
  (6, 6, 700, '2026-04-02'),
  (7, 5, 1300, '2026-04-15'),
  (8, 7, 900, '2026-05-09');
"""

STAGING_SETUP = """CREATE TABLE staging_skills (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER,
  skill TEXT,
  level INTEGER
);
INSERT INTO staging_skills (id, employee_id, skill, level) VALUES
  (1, 2, 'sql', 4),
  (2, 2, 'python', 5),
  (3, 3, 'sql', 3),
  (4, 2, 'sql', 2),
  (5, 4, NULL, 3),
  (6, 5, 'negotiation', 6),
  (7, 6, 'excel', 0),
  (8, NULL, 'sql', 3);
"""

LEGACY_SETUP = """CREATE TABLE legacy_staff (id INTEGER, full_name TEXT);
INSERT INTO legacy_staff VALUES (1, 'Old Timer');
"""


# ---------------------------------------------------------------------------------------------------
# Same statement splitter and comparison as tools/validate.py
# ---------------------------------------------------------------------------------------------------
def split_sql(q):
    out, buf, quote = [], "", None
    for ch in q:
        if quote:
            buf += ch
            if ch == quote:
                quote = None
        elif ch in "'\"":
            quote = ch
            buf += ch
        elif ch == ";":
            if buf.strip():
                out.append(buf.strip())
            buf = ""
        else:
            buf += ch
    if buf.strip():
        out.append(buf.strip())
    return out


def run(setup, extra, query):
    db = sqlite3.connect(":memory:")
    db.executescript(setup + "\n" + (extra or ""))
    cur = None
    for stmt in split_sql(query):
        cur = db.execute(stmt)
    cols = [d[0] for d in cur.description] if cur and cur.description else []
    rows = [list(r) for r in cur.fetchall()] if cur and cur.description else []
    return cols, rows


def same(got, want, ordered):
    if len(got) != len(want):
        return False
    if ordered:
        return got == want
    k = lambda r: json.dumps(r)
    return sorted(map(k, got)) == sorted(map(k, want))


def table_text(cols, rows, limit=12):
    def cell(v):
        return "NULL" if v is None else str(v)
    lines = [" | ".join(cols)]
    for r in rows[:limit]:
        lines.append(" | ".join(cell(v) for v in r))
    if len(rows) > limit:
        lines.append(f"... ({len(rows)} rows)")
    if not rows:
        lines.append("(no rows)")
    return "\n".join(lines)


PROBLEMS = []


def problem(num, slug, title, difficulty, statement, hints, starter, solution, tests,
            extra_setup="", ordered=False, dml=False, explain=None):
    setup = BASE_SETUP + extra_setup
    stmt = statement.strip()
    if dml:
        stmt += "\n\n" + DML_NOTE
    stmt += "\n\n" + SCHEMA_NOTE
    built = []
    for t in tests:
        t_setup, sample = t
        cols, rows = run(setup, t_setup, solution)
        test = {"sample": sample, "expected": {"columns": cols, "rows": rows}}
        if t_setup:
            test["setup"] = t_setup
        built.append(test)
        # the starter must not already pass this test
        try:
            _, srows = run(setup, t_setup, starter)
        except Exception as e:  # noqa: BLE001
            raise SystemExit(f"{slug}: starter errors: {e}")
        if same(srows, rows, ordered):
            raise SystemExit(f"{slug}: starter already produces the expected rows of a test ({t_setup!r})")
    first = built[0]
    examples = [{
        "input": "The base dataset" + (" plus: " + tests[0][0].strip() if tests[0][0] else ""),
        "output": table_text(first["expected"]["columns"], first["expected"]["rows"]),
    }]
    if explain:
        examples[0]["explain"] = explain
    pid = f"sql-{num:02d}-{slug}"
    PROBLEMS.append({
        "id": pid, "lesson": f"sql-{num:02d}", "title": title, "difficulty": difficulty, "kind": "sql",
        "statement": stmt, "examples": examples, "hints": hints, "setup": setup,
        "starter": {"sql": starter}, "solution": {"sql": solution}, "ordered": ordered, "tests": built,
    })
    return pid


def emp(*rows):
    vals = ",\n  ".join(
        "(" + ", ".join("NULL" if v is None else (f"'{v}'" if isinstance(v, str) else str(v)) for v in r) + ")"
        for r in rows)
    return f"INSERT INTO employees (id, name, dept_id, salary, manager_id, hired_at) VALUES\n  {vals};"


# ---------------------------------------------------------------------------------------------------
# Problems
# ---------------------------------------------------------------------------------------------------
problem(1, "employee-directory", "Employee directory", "Easy",
        """Build the company directory. Return one row per employee with three columns:

- `employee`: the employee's name
- `start_date`: their `hired_at` value
- `email`: the name in lower case followed by `@corp.io` (Ava becomes `ava@corp.io`)

Row order does not matter.""",
        ["Rename a column with `AS`.", "SQLite concatenates strings with `||`; `lower()` lower-cases text."],
        "SELECT\n  *  -- choose the three columns and alias them\nFROM employees;",
        "SELECT name AS employee,\n       hired_at AS start_date,\n       lower(name) || '@corp.io' AS email\nFROM employees;",
        [("", True),
         (emp((11, "McKay", 2, 72000, 5, "2025-03-03")), False),
         ("DELETE FROM employees WHERE id > 3;", False),
         (emp((12, "Zoe", None, 50000, None, "2025-07-07")), False)])

problem(2, "non-engineering-mid-band", "Mid-band salaries outside Engineering", "Easy",
        """Return `name` and `salary` of every employee who is NOT in Engineering (`dept_id = 1`) and earns between
80000 and 115000, both ends included.

Employees with no department (`dept_id` is NULL) are not in Engineering, so they count. Row order does not matter.""",
        ["`BETWEEN a AND b` includes both ends.",
         "`dept_id <> 1` is NULL (not true) when `dept_id` is NULL, so it silently drops those rows.",
         "Combine `dept_id <> 1 OR dept_id IS NULL` in parentheses, then AND the salary range."],
        "SELECT name, salary\nFROM employees\nWHERE salary > 0;",
        "SELECT name, salary\nFROM employees\nWHERE (dept_id <> 1 OR dept_id IS NULL)\n  AND salary BETWEEN 80000 AND 115000;",
        [("", True),
         (emp((11, "Kai", None, 100000, None, "2025-01-01")), False),
         (emp((12, "Lou", 3, 80000, 8, "2025-02-02"), (13, "Max", 2, 115001, 5, "2025-02-03")), False),
         (emp((14, "Ned", 1, 100000, 1, "2025-04-04"), (15, "Oli", None, 79999, None, "2025-04-05")), False)])

problem(3, "top-three-earners", "Top three earners", "Easy",
        """Return the `name` and `salary` of the three highest-paid employees, highest first. When two people earn
the same, order them by name A to Z. If there are fewer than three employees, return them all.

The order of rows matters.""",
        ["Sort by more than one column: `ORDER BY salary DESC, name ASC`.", "`LIMIT 3` is applied after sorting."],
        "SELECT name, salary\nFROM employees;",
        "SELECT name, salary\nFROM employees\nORDER BY salary DESC, name ASC\nLIMIT 3;",
        [("", True),
         (emp((11, "Abe", 1, 120000, 1, "2025-01-01")), False),
         (emp((12, "Zed", 2, 200000, 1, "2025-01-01")), False),
         ("DELETE FROM employees WHERE id NOT IN (4, 7);", False)],
        ordered=True)

problem(4, "second-highest-salary", "Second-highest salary", "Medium",
        """Return a single row with one column, `second_highest`: the second-highest DISTINCT salary in the company.

If there is no second-highest salary (one employee, or everyone earns the same), return one row whose value is NULL.
Two people tied for the top salary do not make that salary the second-highest.""",
        ["Remove duplicate salaries before you skip the first one.",
         "`ORDER BY salary DESC LIMIT 1 OFFSET 1` skips one row.",
         "Wrap the query in a scalar subquery: `SELECT (subquery) AS second_highest` returns NULL instead of no rows."],
        "SELECT MAX(salary) AS second_highest\nFROM employees;",
        "SELECT (\n  SELECT DISTINCT salary\n  FROM employees\n  ORDER BY salary DESC\n  LIMIT 1 OFFSET 1\n) AS second_highest;",
        [("", True),
         (emp((11, "Kai", 1, 150000, 1, "2025-01-01")), False),
         ("DELETE FROM employees WHERE id > 1;", False),
         ("UPDATE employees SET salary = 100000;", False),
         (emp((12, "Lia", 2, 130000, 1, "2025-01-01")), False)])

problem(5, "hire-into-legal", "Staff the Legal team", "Medium",
        """Legal is hiring its first two people. Add both rows to `employees`:

- Kai: id 11, salary 98000, manager_id 1, hired_at '2026-01-05'
- Lena: id 12, salary 91000, manager_id 11 (she reports to Kai), hired_at '2026-02-01'

Both go in the department NAMED 'Legal'. Look its id up by name: do not hard-code 4, because some tests renumber the
departments. Then return `name`, `salary` and `manager_id` of everyone in Legal (including anyone already there).
Row order does not matter.""",
        ["List the columns explicitly in `INSERT INTO employees (id, name, ...)`.",
         "A scalar subquery works inside VALUES: `(SELECT id FROM departments WHERE name = 'Legal')`.",
         "For the final SELECT, join departments and filter on `d.name = 'Legal'`."],
        "-- 1) INSERT Kai and Lena into Legal\n-- 2) finish with a SELECT of everyone in Legal\nSELECT name, salary, manager_id\nFROM employees\nLIMIT 0;",
        "INSERT INTO employees (id, name, dept_id, salary, manager_id, hired_at) VALUES\n"
        "  (11, 'Kai', (SELECT id FROM departments WHERE name = 'Legal'), 98000, 1, '2026-01-05'),\n"
        "  (12, 'Lena', (SELECT id FROM departments WHERE name = 'Legal'), 91000, 11, '2026-02-01');\n"
        "SELECT e.name, e.salary, e.manager_id\nFROM employees AS e\nJOIN departments AS d ON d.id = e.dept_id\nWHERE d.name = 'Legal';",
        [("", True),
         ("UPDATE departments SET id = 40 WHERE name = 'Legal';", False),
         (emp((20, "Omar", 4, 105000, 1, "2025-05-05")), False),
         ("INSERT INTO departments (id, name) VALUES (5, 'Legal Ops');\n" + emp((21, "Pia", 5, 99000, 1, "2025-06-06")), False)],
        dml=True)

problem(6, "tenure-raise", "Tenure raise for Sales and Marketing", "Easy",
        """Give a 10% raise to every employee in the Sales or Marketing department who was hired BEFORE 2022-01-01.
Compute the new salary as `salary * 11 / 10` (integer arithmetic, so salaries stay whole numbers). Find the departments
by name, because some tests renumber them. Nobody else changes, including employees with no department.

Then return `name` and `salary` of every employee. Row order does not matter.""",
        ["ISO date strings compare correctly as text: `hired_at < '2022-01-01'`.",
         "Filter departments with `dept_id IN (SELECT id FROM departments WHERE name IN ('Sales', 'Marketing'))`.",
         "Run the WHERE clause as a SELECT first to see exactly which rows will change."],
        "-- UPDATE first, then show everyone\nSELECT name, salary\nFROM employees;",
        "UPDATE employees\nSET salary = salary * 11 / 10\nWHERE hired_at < '2022-01-01'\n"
        "  AND dept_id IN (SELECT id FROM departments WHERE name IN ('Sales', 'Marketing'));\n"
        "SELECT name, salary\nFROM employees;",
        [("", True),
         (emp((11, "Kai", 2, 80000, 5, "2022-01-01"), (12, "Lou", None, 50000, None, "2018-01-01")), False),
         ("UPDATE departments SET id = 30 WHERE name = 'Marketing';\nUPDATE employees SET dept_id = 30 WHERE dept_id = 3;", False),
         (emp((13, "Mo", 1, 90000, 1, "2018-05-05")), False)],
        dml=True)

problem(7, "delete-duplicates", "Delete duplicate employees", "Medium",
        """A buggy import inserted some employees twice. Two rows are duplicates when they have the same `name` AND the
same `hired_at`. Delete the duplicates, keeping only the row with the LOWEST id in each group. Rows with the same name
but a different hire date are different people and must stay.

Then return `id` and `name` of every remaining employee. Row order does not matter.""",
        ["Group by the columns that define a duplicate and keep `MIN(id)` from each group.",
         "`DELETE FROM employees WHERE id NOT IN (SELECT MIN(id) FROM employees GROUP BY name, hired_at)`.",
         "The kept row is not always the original: if a duplicate has a smaller id, it is the one that stays."],
        "-- DELETE the duplicates, then list who is left\nSELECT id, name\nFROM employees;",
        "DELETE FROM employees\nWHERE id NOT IN (\n  SELECT MIN(id)\n  FROM employees\n  GROUP BY name, hired_at\n);\n"
        "SELECT id, name\nFROM employees;",
        [(emp((11, "Ben", 1, 120000, 1, "2020-06-15"), (12, "Finn", 2, 70000, 5, "2023-02-14"),
              (13, "Finn", 2, 70000, 5, "2023-02-14")), True),
         (emp((11, "Dan", 1, 95000, 2, "2025-01-01"), (14, "Ava", 1, 150000, None, "2019-03-01")), False),
         (emp((0, "Gia", 2, 115000, 5, "2021-09-05")), False),
         (emp((15, "Ivy", 3, 1, 8, "2022-05-30"), (16, "Ivy", 3, 2, 8, "2022-05-30")), False)],
        dml=True,
        explain="Ben (id 11) and the two extra Finn rows (12, 13) are deleted; ids 1 to 10 stay.")

SCHEMA_QUERY = ("SELECT m.name AS table_name, p.name AS column_name, p.type AS column_type\n"
                "FROM sqlite_master AS m\nJOIN pragma_table_info(m.name) AS p\n"
                "WHERE m.type = 'table'\nORDER BY m.name, p.cid;")
problem(8, "schema-migration", "Run a schema migration", "Medium",
        """Write a small migration:

- Create a table `projects` with columns `id INTEGER PRIMARY KEY`, `name TEXT NOT NULL` and
  `dept_id INTEGER REFERENCES departments(id)`, declared with exactly those types.
- Add a column `title` of type `TEXT` to `employees`, NOT NULL with default 'Staff'.
- Drop the old table `legacy_staff`, but only if it exists: some databases never had it, and the migration must not fail there.

Finish with this query, which lists every table and its columns:

`SELECT m.name AS table_name, p.name AS column_name, p.type AS column_type FROM sqlite_master AS m JOIN pragma_table_info(m.name) AS p WHERE m.type = 'table' ORDER BY m.name, p.cid;`""",
        ["`ALTER TABLE ... ADD COLUMN` needs a non-NULL DEFAULT when the column is NOT NULL and the table has rows.",
         "`DROP TABLE IF EXISTS` never fails on a missing table.",
         "In SQLite the column type is whatever text you declare, so write exactly `INTEGER` and `TEXT`."],
        "-- 1) CREATE TABLE projects\n-- 2) ALTER TABLE employees: add title\n-- 3) DROP legacy_staff (only if it exists)\n" + SCHEMA_QUERY,
        "CREATE TABLE projects (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL,\n  dept_id INTEGER REFERENCES departments(id)\n);\n"
        "ALTER TABLE employees ADD COLUMN title TEXT NOT NULL DEFAULT 'Staff';\n"
        "DROP TABLE IF EXISTS legacy_staff;\n" + SCHEMA_QUERY,
        [("", True),
         ("DROP TABLE legacy_staff;", False),
         ("CREATE TABLE audit_log (id INTEGER, note TEXT);", False),
         ("DROP TABLE legacy_staff;\nCREATE TABLE audit_log (id INTEGER, note TEXT);", False)],
        extra_setup=LEGACY_SETUP, dml=True)

SKILLS_REST = ("INSERT OR IGNORE INTO skills (employee_id, skill, level)\n"
               "SELECT employee_id, skill, level FROM staging_skills ORDER BY id;\n"
               "SELECT employee_id, skill, level\nFROM skills;")
problem(9, "skills-constraints", "Let constraints reject bad rows", "Medium",
        """An extra table `staging_skills(id, employee_id, skill, level)` holds raw, partly broken data. Create a table
`skills(id, employee_id, skill, level)` whose constraints reject the bad rows on their own:

- `employee_id` and `skill` are required (NOT NULL)
- `level` is required and must be between 1 and 5
- an employee can list each skill only once (the pair `employee_id, skill` is unique)

The starter already loads the data with `INSERT OR IGNORE` (which skips any row that breaks a constraint, keeping the
first of two duplicates because rows go in by id) and selects the result. Only change the CREATE TABLE.
Row order does not matter.""",
        ["`CHECK (level BETWEEN 1 AND 5)` on the column.",
         "A table-level `UNIQUE (employee_id, skill)` covers the pair.",
         "A CHECK on a NULL value passes (NULL is not false), so `level` also needs NOT NULL."],
        "CREATE TABLE skills (\n  id INTEGER PRIMARY KEY,\n  employee_id INTEGER,\n  skill TEXT,\n  level INTEGER\n  -- add the constraints\n);\n" + SKILLS_REST,
        "CREATE TABLE skills (\n  id INTEGER PRIMARY KEY,\n  employee_id INTEGER NOT NULL,\n  skill TEXT NOT NULL,\n"
        "  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 5),\n  UNIQUE (employee_id, skill)\n);\n" + SKILLS_REST,
        [("", True),
         ("INSERT INTO staging_skills VALUES (9, 7, 'sql', 1), (10, 7, 'sql', 5);", False),
         ("INSERT INTO staging_skills VALUES (11, 8, 'excel', 5), (12, 9, 'excel', 1), (13, 9, 'go', NULL);", False),
         ("DELETE FROM staging_skills WHERE id IN (4, 6);\nINSERT INTO staging_skills VALUES (14, 5, 'negotiation', 5);", False)],
        extra_setup=STAGING_SETUP, dml=True)

problem(10, "employee-departments", "Who works where", "Easy",
        """Return one row per employee who belongs to an existing department, with two columns: `employee` (the
employee's name) and `department` (the department's name). Employees without a department, or whose `dept_id` points
at a department that does not exist, are left out. Row order does not matter.""",
        ["Join `employees` to `departments` on `departments.id = employees.dept_id`.",
         "An INNER JOIN drops rows with no match on either side, which is exactly what is asked."],
        "SELECT e.name AS employee, e.dept_id AS department\nFROM employees AS e;",
        "SELECT e.name AS employee, d.name AS department\nFROM employees AS e\nJOIN departments AS d ON d.id = e.dept_id;",
        [("", True),
         (emp((11, "Kai", 99, 80000, 1, "2025-01-01")), False),
         ("INSERT INTO departments (id, name) VALUES (5, 'Ops');\n" + emp((12, "Lou", 5, 65000, 1, "2025-02-02")), False),
         ("DELETE FROM departments WHERE id IN (1, 2);", False)])

problem(11, "unmatched-both-sides", "Orphans on both sides", "Medium",
        """HR wants to clean up the data. Return every row that has NO partner on the other side, with two columns:

- `department`: the department's name, or NULL
- `employee`: the employee's name, or NULL

That means departments with no employees (employee is NULL) AND employees whose `dept_id` is NULL or points at a
department that does not exist (department is NULL). Row order does not matter.""",
        ["A FULL OUTER JOIN keeps unmatched rows from both tables (SQLite 3.39+).",
         "Keep only the rows where one side is missing: `WHERE e.id IS NULL OR d.id IS NULL`.",
         "Test for missing with the primary key, which is never NULL in a real row."],
        "SELECT d.name AS department, e.name AS employee\nFROM employees AS e\nJOIN departments AS d ON d.id = e.dept_id;",
        "SELECT d.name AS department, e.name AS employee\nFROM employees AS e\nFULL OUTER JOIN departments AS d ON d.id = e.dept_id\nWHERE e.id IS NULL OR d.id IS NULL;",
        [("", True),
         (emp((11, "Kai", 99, 80000, 1, "2025-01-01")), False),
         ("UPDATE employees SET dept_id = 4 WHERE id = 10;", False),
         ("INSERT INTO departments (id, name) VALUES (5, 'Ops');\nUPDATE employees SET dept_id = 1 WHERE id = 10;", False)])

problem(12, "earns-more-than-manager", "Earns more than their manager", "Easy",
        """Return every employee who earns strictly more than their direct manager, with two columns: `employee` (their
name) and `manager` (the manager's name). Equal salaries do not count. Row order does not matter.""",
        ["Join `employees` to itself: one alias for the employee, one for the manager.",
         "`JOIN employees AS m ON m.id = e.manager_id`, then compare `e.salary > m.salary`."],
        "SELECT e.name AS employee, e.manager_id AS manager\nFROM employees AS e;",
        "SELECT e.name AS employee, m.name AS manager\nFROM employees AS e\nJOIN employees AS m ON m.id = e.manager_id\nWHERE e.salary > m.salary;",
        [("", True),
         ("UPDATE employees SET salary = 120001 WHERE name = 'Dan';", False),
         ("UPDATE employees SET manager_id = NULL;", False),
         (emp((11, "Kai", 4, 999999, 77, "2025-01-01")), False),
         ("UPDATE employees SET salary = 110000 WHERE name = 'Gia';", False)])

problem(13, "payroll-summary", "Payroll summary", "Easy",
        """Return exactly one row describing the whole company, with these columns:

- `headcount`: number of employees
- `with_manager`: number of employees who have a manager
- `departments_covered`: number of different departments that have at least one employee
- `total_payroll`, `highest`, `lowest`: sum, maximum and minimum salary

If the table is empty, still return one row (counts are 0, the others NULL).""",
        ["`COUNT(*)` counts rows; `COUNT(column)` counts non-NULL values; `COUNT(DISTINCT column)` counts different non-NULL values.",
         "An aggregate query with no GROUP BY always returns exactly one row."],
        "SELECT COUNT(*) AS headcount\nFROM employees;",
        "SELECT COUNT(*) AS headcount,\n       COUNT(manager_id) AS with_manager,\n       COUNT(DISTINCT dept_id) AS departments_covered,\n"
        "       SUM(salary) AS total_payroll,\n       MAX(salary) AS highest,\n       MIN(salary) AS lowest\nFROM employees;",
        [("", True),
         ("DELETE FROM employees;", False),
         (emp((11, "Kai", None, 40000, None, "2025-01-01"), (12, "Lou", None, 200000, None, "2025-01-02")), False),
         ("UPDATE employees SET dept_id = 2;", False)])

problem(14, "headcount-by-department", "Headcount by department", "Medium",
        """Return one row for EVERY department, including departments with nobody in them, with three columns:

- `department`: the department's name
- `headcount`: how many employees it has (0 if none)
- `payroll`: the sum of their salaries (0, not NULL, if none)

Employees with no department are not counted anywhere. Row order does not matter.""",
        ["Start FROM departments and LEFT JOIN employees so empty departments survive.",
         "`COUNT(e.id)` counts 0 for an empty department; `COUNT(*)` would count 1.",
         "`COALESCE(SUM(e.salary), 0)` turns the NULL sum of an empty group into 0."],
        "SELECT dept_id, COUNT(*) AS headcount\nFROM employees\nGROUP BY dept_id;",
        "SELECT d.name AS department,\n       COUNT(e.id) AS headcount,\n       COALESCE(SUM(e.salary), 0) AS payroll\n"
        "FROM departments AS d\nLEFT JOIN employees AS e ON e.dept_id = d.id\nGROUP BY d.id, d.name;",
        [("", True),
         ("INSERT INTO departments (id, name) VALUES (5, 'Ops');", False),
         ("UPDATE employees SET dept_id = 2 WHERE dept_id = 3;", False),
         ("DELETE FROM employees;", False)],
        explain="Legal appears with headcount 0 and payroll 0; Jay (no department) is not counted.")

problem(15, "high-earner-departments", "Departments with several high earners", "Medium",
        """A "high earner" makes 100000 or more. Return every department that has AT LEAST TWO high earners, with two
columns: `department` (its name) and `high_earners` (how many it has). Employees with no department are ignored.
Row order does not matter.""",
        ["Filter rows (salary >= 100000) with WHERE, before grouping.",
         "Filter groups (count >= 2) with HAVING, after grouping."],
        "SELECT d.name AS department, COUNT(*) AS high_earners\nFROM employees AS e\nJOIN departments AS d ON d.id = e.dept_id\nGROUP BY d.id, d.name;",
        "SELECT d.name AS department, COUNT(*) AS high_earners\nFROM employees AS e\nJOIN departments AS d ON d.id = e.dept_id\n"
        "WHERE e.salary >= 100000\nGROUP BY d.id, d.name\nHAVING COUNT(*) >= 2;",
        [("", True),
         ("UPDATE employees SET salary = 99999 WHERE name = 'Gia';", False),
         ("UPDATE employees SET salary = 100000 WHERE name IN ('Hal', 'Ivy');", False),
         (emp((11, "Kai", 4, 200000, 1, "2025-01-01"), (12, "Lou", None, 200000, None, "2025-01-01"),
              (13, "Mo", None, 300000, None, "2025-01-01")), False)])

problem(16, "above-department-average", "Paid above their department average", "Medium",
        """Return `name` and `salary` of every employee who earns strictly more than the average salary of THEIR OWN
department. Employees with no department never qualify. Row order does not matter.""",
        ["A correlated subquery can compute the average for the current row's department.",
         "`WHERE e.salary > (SELECT AVG(x.salary) FROM employees AS x WHERE x.dept_id = e.dept_id)`.",
         "When `e.dept_id` is NULL the subquery finds no rows, AVG is NULL, and the comparison is not true."],
        "SELECT name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees);",
        "SELECT e.name, e.salary\nFROM employees AS e\nWHERE e.salary > (\n  SELECT AVG(x.salary)\n  FROM employees AS x\n  WHERE x.dept_id = e.dept_id\n);",
        [("", True),
         ("UPDATE employees SET salary = 90000 WHERE dept_id = 3;", False),
         (emp((11, "Kai", None, 500000, None, "2025-01-01")), False),
         (emp((12, "Lou", 4, 80000, 1, "2025-01-01")), False)],
        explain="Engineering averages 121250 (Ava), Sales 98333.33 (Eve, Gia), Marketing 87500 (Ivy).")

problem(17, "reporting-tree", "Ava's reporting tree", "Hard",
        """Return everyone in Ava's organisation, directly or indirectly, with two columns: `name` and `depth`. Ava
herself has depth 0, her direct reports depth 1, their reports depth 2, and so on. Find Ava by name. People outside her
tree (for example Jay, who has no manager) are not returned. Row order does not matter.""",
        ["Use `WITH RECURSIVE`: an anchor row for Ava, plus a recursive part that adds the reports of rows already found.",
         "The recursive part joins `employees AS e` to the CTE on `e.manager_id = tree.id` and adds 1 to the depth.",
         "Combine the two parts with UNION ALL."],
        "WITH direct AS (\n  SELECT id, name FROM employees WHERE manager_id = 1\n)\nSELECT name, 1 AS depth\nFROM direct;",
        "WITH RECURSIVE tree (id, name, depth) AS (\n  SELECT id, name, 0 FROM employees WHERE name = 'Ava'\n  UNION ALL\n"
        "  SELECT e.id, e.name, t.depth + 1\n  FROM employees AS e\n  JOIN tree AS t ON e.manager_id = t.id\n)\nSELECT name, depth\nFROM tree;",
        [("", True),
         (emp((11, "Kai", 1, 80000, 3, "2025-01-01")), False),
         ("UPDATE employees SET manager_id = 9 WHERE name = 'Jay';", False),
         (emp((12, "Zed", 1, 300000, None, "2018-01-01")) + "\nUPDATE employees SET manager_id = 12 WHERE name = 'Ava';", False),
         ("UPDATE employees SET id = 100 WHERE name = 'Ava';\nUPDATE employees SET manager_id = 100 WHERE manager_id = 1;", False)])

problem(18, "monthly-revenue-trend", "Monthly revenue trend", "Hard",
        """An extra table `orders(id, employee_id, amount, ordered_at)` records sales; `ordered_at` is an ISO date or
date-time string. For every calendar month that has at least one order, return:

- `month`: formatted `YYYY-MM`
- `revenue`: total order amount in that month
- `running_total`: revenue of this month plus all earlier months
- `change`: this month's revenue minus the previous month in the result (NULL for the first month)

Months with no orders do not appear, so "previous month" means the previous row. Order the rows by month, oldest first.""",
        ["First aggregate per month in a CTE: `strftime('%Y-%m', ordered_at)`.",
         "`SUM(revenue) OVER (ORDER BY month)` gives the running total.",
         "`revenue - LAG(revenue) OVER (ORDER BY month)` gives the change; LAG returns NULL on the first row."],
        "SELECT strftime('%Y-%m', ordered_at) AS month, amount AS revenue\nFROM orders;",
        "WITH monthly AS (\n  SELECT strftime('%Y-%m', ordered_at) AS month, SUM(amount) AS revenue\n  FROM orders\n  GROUP BY 1\n)\n"
        "SELECT month,\n       revenue,\n       SUM(revenue) OVER (ORDER BY month) AS running_total,\n"
        "       revenue - LAG(revenue) OVER (ORDER BY month) AS change\nFROM monthly\nORDER BY month;",
        [("", True),
         ("INSERT INTO orders VALUES (9, 5, 500, '2025-12-31');", False),
         ("INSERT INTO orders VALUES (10, 6, 250, '2026-05-31 23:59:59'), (11, 7, 4000, '2026-03-15');", False),
         ("DELETE FROM orders WHERE ordered_at >= '2026-02-01';", False)],
        extra_setup=ORDERS_SETUP, ordered=True,
        explain="March has no orders, so April's change is measured against February.")

problem(19, "salary-bands-pivot", "Salary bands per department", "Medium",
        """Bands: Senior earns 120000 or more, Mid earns at least 90000 but less than 120000, Junior earns less than
90000. Return one row per department that has employees, with columns `department`, `senior`, `mid`, `junior` (the
number of employees in each band).

Employees with no department, or whose department does not exist, are grouped together under the department name
'Unassigned'. Departments with no employees are not returned. Row order does not matter.""",
        ["Conditional aggregation: `SUM(CASE WHEN salary >= 120000 THEN 1 ELSE 0 END)`.",
         "LEFT JOIN departments so employees without one survive, then `COALESCE(d.name, 'Unassigned')`.",
         "Group by the same COALESCE expression so both kinds of orphans land in one group."],
        "SELECT dept_id AS department, COUNT(*) AS senior, 0 AS mid, 0 AS junior\nFROM employees\nGROUP BY dept_id;",
        "SELECT COALESCE(d.name, 'Unassigned') AS department,\n"
        "       SUM(CASE WHEN e.salary >= 120000 THEN 1 ELSE 0 END) AS senior,\n"
        "       SUM(CASE WHEN e.salary >= 90000 AND e.salary < 120000 THEN 1 ELSE 0 END) AS mid,\n"
        "       SUM(CASE WHEN e.salary < 90000 THEN 1 ELSE 0 END) AS junior\n"
        "FROM employees AS e\nLEFT JOIN departments AS d ON d.id = e.dept_id\nGROUP BY COALESCE(d.name, 'Unassigned');",
        [("", True),
         (emp((11, "Kai", 4, 90000, 1, "2025-01-01"), (12, "Lou", 4, 119999, 1, "2025-01-01")), False),
         (emp((13, "Mo", 99, 125000, 1, "2025-01-01")), False),
         ("UPDATE employees SET dept_id = NULL WHERE dept_id = 3;", False)])

TX_QUERY = ("SELECT 'index' AS item, name AS value FROM sqlite_master WHERE type = 'index' AND tbl_name = 'employees'\n"
            "UNION ALL\nSELECT 'finn_department', d.name FROM employees AS e JOIN departments AS d ON d.id = e.dept_id WHERE e.name = 'Finn'\n"
            "UNION ALL\nSELECT 'finn_manager', m.name FROM employees AS e JOIN employees AS m ON m.id = e.manager_id WHERE e.name = 'Finn'\n"
            "UNION ALL\nSELECT 'sales_headcount', COUNT(*) FROM employees AS e JOIN departments AS d ON d.id = e.dept_id WHERE d.name = 'Sales';")
problem(20, "index-and-transactions", "Index, transfer, and a rollback", "Medium",
        """Do three things, in this order:

- Create an index named `idx_employees_dept_salary` on `employees(dept_id, salary)`.
- In ONE transaction (`BEGIN` ... `COMMIT`), move Finn to the Marketing department and make Hal his manager. Look up
  both ids by name; some tests renumber things.
- Start a second transaction that deletes every Sales employee, then change your mind and `ROLLBACK`, so nobody is deleted.

Finish with this query:

`SELECT 'index' AS item, name AS value FROM sqlite_master WHERE type = 'index' AND tbl_name = 'employees' UNION ALL SELECT 'finn_department', d.name FROM employees AS e JOIN departments AS d ON d.id = e.dept_id WHERE e.name = 'Finn' UNION ALL SELECT 'finn_manager', m.name FROM employees AS e JOIN employees AS m ON m.id = e.manager_id WHERE e.name = 'Finn' UNION ALL SELECT 'sales_headcount', COUNT(*) FROM employees AS e JOIN departments AS d ON d.id = e.dept_id WHERE d.name = 'Sales';`""",
        ["`CREATE INDEX name ON table (col1, col2);`",
         "One UPDATE can set two columns: `SET dept_id = (SELECT ...), manager_id = (SELECT ...)`.",
         "Everything between BEGIN and ROLLBACK is undone."],
        "-- 1) CREATE INDEX\n-- 2) BEGIN, move Finn, COMMIT\n-- 3) BEGIN, delete Sales, ROLLBACK\n" + TX_QUERY,
        "CREATE INDEX idx_employees_dept_salary ON employees (dept_id, salary);\n"
        "BEGIN;\nUPDATE employees\nSET dept_id = (SELECT id FROM departments WHERE name = 'Marketing'),\n"
        "    manager_id = (SELECT id FROM employees WHERE name = 'Hal')\nWHERE name = 'Finn';\nCOMMIT;\n"
        "BEGIN;\nDELETE FROM employees\nWHERE dept_id = (SELECT id FROM departments WHERE name = 'Sales');\nROLLBACK;\n" + TX_QUERY,
        [("", True),
         (emp((11, "Kai", 2, 80000, 5, "2025-01-01")), False),
         ("CREATE INDEX idx_employees_hired ON employees (hired_at);", False),
         ("UPDATE departments SET id = 30 WHERE name = 'Marketing';\nUPDATE employees SET dept_id = 30 WHERE dept_id = 3;\n"
          "UPDATE employees SET id = 80 WHERE name = 'Hal';\nUPDATE employees SET manager_id = 80 WHERE manager_id = 8;", False)],
        dml=True)


# ---------------------------------------------------------------------------------------------------
# Hand checks: a few results computed by hand from the dataset
# ---------------------------------------------------------------------------------------------------
def rows_of(pid, i=0):
    p = next(p for p in PROBLEMS if p["id"] == pid)
    return p["tests"][i]["expected"]["rows"]


def check(cond, msg):
    if not cond:
        raise SystemExit("hand check failed: " + msg)


check(rows_of("sql-03-top-three-earners") == [["Ava", 150000], ["Ben", 120000], ["Cara", 120000]], "top 3")
check(rows_of("sql-03-top-three-earners", 1) == [["Ava", 150000], ["Abe", 120000], ["Ben", 120000]], "top 3 tie")
check(rows_of("sql-04-second-highest-salary") == [[120000]], "second highest")
check(rows_of("sql-04-second-highest-salary", 1) == [[120000]], "second highest with top tie")
check(rows_of("sql-04-second-highest-salary", 2) == [[None]], "second highest none")
check(sorted(rows_of("sql-02-non-engineering-mid-band")) == [["Eve", 110000], ["Gia", 115000], ["Hal", 85000], ["Ivy", 90000]], "where")
check(["Kai", 100000] in rows_of("sql-02-non-engineering-mid-band", 1), "where null dept")
check(sorted(rows_of("sql-06-tenure-raise"))[4] == ["Eve", 121000] and ["Gia", 126500] in rows_of("sql-06-tenure-raise")
      and ["Hal", 93500] in rows_of("sql-06-tenure-raise") and ["Ivy", 90000] in rows_of("sql-06-tenure-raise"), "raise")
check(["Kai", 80000] in rows_of("sql-06-tenure-raise", 1) and ["Lou", 50000] in rows_of("sql-06-tenure-raise", 1), "raise edges")
check(sorted(r[0] for r in rows_of("sql-07-delete-duplicates")) == list(range(1, 11)), "dedupe")
check(sorted(r[0] for r in rows_of("sql-07-delete-duplicates", 2)) == [0, 1, 2, 3, 4, 5, 6, 8, 9, 10], "dedupe keeps lowest")
check(sorted(rows_of("sql-09-skills-constraints")) == [[2, "python", 5], [2, "sql", 4], [3, "sql", 3]], "constraints")
check(sorted(rows_of("sql-11-unmatched-both-sides"), key=str) == sorted([["Legal", None], [None, "Jay"]], key=str), "full join")
check(rows_of("sql-11-unmatched-both-sides", 2) == [] and sorted(rows_of("sql-11-unmatched-both-sides", 3)) == [["Legal", None], ["Ops", None]], "full join edge")
check(sorted(rows_of("sql-12-earns-more-than-manager")) == [["Gia", "Eve"], ["Ivy", "Hal"]], "self join")
check(rows_of("sql-13-payroll-summary") == [[10, 8, 3, 1015000, 150000, 60000]], "aggregates")
check(rows_of("sql-13-payroll-summary", 1) == [[0, 0, 0, None, None, None]], "aggregates empty")
check(sorted(rows_of("sql-14-headcount-by-department")) == [["Engineering", 4, 485000], ["Legal", 0, 0],
                                                            ["Marketing", 2, 175000], ["Sales", 3, 295000]], "group by")
check(sorted(rows_of("sql-15-high-earner-departments")) == [["Engineering", 3], ["Sales", 2]], "having")
check(sorted(rows_of("sql-16-above-department-average")) == [["Ava", 150000], ["Eve", 110000], ["Gia", 115000], ["Ivy", 90000]], "correlated")
check(sorted(rows_of("sql-17-reporting-tree")) == sorted([["Ava", 0], ["Ben", 1], ["Eve", 1], ["Hal", 1], ["Cara", 2], ["Dan", 2],
                                                          ["Finn", 2], ["Gia", 2], ["Ivy", 2]]), "recursive")
check(rows_of("sql-18-monthly-revenue-trend") == [["2026-01", 2000, 2000, None], ["2026-02", 3900, 5900, 1900],
                                                  ["2026-04", 2000, 7900, -1900], ["2026-05", 900, 8800, -1100]], "window")
check(sorted(rows_of("sql-19-salary-bands-pivot")) == [["Engineering", 3, 1, 0], ["Marketing", 0, 1, 1], ["Sales", 0, 2, 1],
                                                       ["Unassigned", 0, 0, 1]], "pivot")
check(rows_of("sql-20-index-and-transactions") == [["index", "idx_employees_dept_salary"], ["finn_department", "Marketing"],
                                                   ["finn_manager", "Hal"], ["sales_headcount", 2]], "transactions")
check(sorted(rows_of("sql-05-hire-into-legal")) == [["Kai", 98000, 1], ["Lena", 91000, 11]], "insert")
check(sorted(rows_of("sql-05-hire-into-legal", 3)) == [["Kai", 98000, 1], ["Lena", 91000, 11]], "insert not LIKE")


# ---------------------------------------------------------------------------------------------------
# Lessons
# ---------------------------------------------------------------------------------------------------
def Q(q, options, answer, why):
    return {"q": q, "options": options, "answer": answer, "why": why}


# ---------------------------------------------------------------------------------------------------
# Assignments. Every number, row and error message stated below was computed with sqlite3 on the course
# dataset (BASE_SETUP, plus ORDERS_SETUP where orders are used).
# ---------------------------------------------------------------------------------------------------
def A(title, brief, deliverables, rubric, *, steps=None, minutes=None, template=None):
    a = {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}
    if steps: a["steps"] = steps
    if minutes: a["minutes"] = minutes
    if template: a["template"] = template
    return a


ORDERS_INLINE = re.sub(r"\(\s+", "(", re.sub(r"\s+\)", ")", " ".join(ORDERS_SETUP.split())))
RUN = "Run each query with the **Run** button in this lesson's code problem: it has the same tables and shows the result of your last statement."

ASSIGNMENTS = {
    1: A("Write three read-only reports",
         "You'll write three SELECT queries on the `employees` table, predict what they return, then explain two things the lesson covers: "
         "integer division, and why WHERE can't use a SELECT alias. " + RUN + " Write the queries and results in the answer box.",
         ["The three queries, with an alias on every computed column and no `SELECT *`",
          "Predicted versus actual: the directory's first two rows, and Ava's and Dan's monthly values",
          "Two or three sentences on `salary / 12` versus `salary / 12.0`",
          "The payroll query's clause order, the one-sentence alias explanation and a working rewrite"],
         ["The directory starts with `Ava | 2019-03-01 | ava@corp.io`, then `Ben | 2020-06-15 | ben@corp.io`",
          "Ava: `monthly_int` 12500 and `monthly` 12500.0. Dan: `monthly_int` 7916 and `monthly` 7916.666666666667",
          "The division note says `salary / 12` divides two integers, so the fraction is cut off, and `12.0` makes it real division. "
          "Ava shows no difference only because 150000 divides by 12 exactly",
          "Clause order: FROM, then SELECT, then ORDER BY. WHERE runs before SELECT, so `annual` does not exist yet; the rewrite repeats "
          "`salary * 12` in WHERE (or wraps the query in a subquery)",
          "No query uses `SELECT *`, and every computed column has a name"],
         minutes=25,
         steps=[
             "**Write the directory query.** Return `employee` (the name), `start_date` (`hired_at`) and `email` (`lower(name) || '@corp.io'`), "
             "and end with `ORDER BY id` so the row order is fixed. Before you run it, write down the first two rows you expect.",
             "**Write the payroll query.** Return `name`, `salary`, `monthly_int` as `salary / 12` and `monthly` as `salary / 12.0`, ordered by `id`. "
             "Before you run it, predict both monthly columns for Ava (salary 150000) and Dan (salary 95000).",
             "**Write the status query.** Return each `name` next to the literal text `'active'` in a column named `status`, ordered by `id`.",
             "**Run all three and compare.** Next to each prediction, write the actual value. Then explain in two or three sentences why "
             "`monthly_int` and `monthly` differ for Dan but not for Ava.",
             "**Explain the alias rule.** Write the logical order of the clauses in your payroll query. Then say in one sentence why "
             "`SELECT salary * 12 AS annual FROM employees WHERE annual > 1000000` fails in PostgreSQL, and write a version that works everywhere.",
         ],
         template="""Directory query:

Predicted first two rows:
Actual first two rows:

Payroll query:

      predicted               actual
      monthly_int | monthly   monthly_int | monthly
Ava               |                       |
Dan               |                       |

Status query:

Integer versus real division:

Clause order of the payroll query:
Why WHERE annual > 1000000 fails in PostgreSQL:
Version that works everywhere:
"""),

    2: A("Hunt the NULL bugs in four filters",
         "Each of four requests has a tempting WHERE clause that returns the wrong rows. You'll run the naive version, find the row it gets "
         "wrong, fix it, and name the rule behind each bug. " + RUN + " Record the queries and names in the answer box.",
         ["A table with one row per request: naive WHERE, its names, fixed WHERE, its names",
          "One sentence per request explaining the bug",
          "One sentence on why the range beats `strftime` for the 2022 filter"],
         ["Outside Engineering: the naive version returns 5 names (Eve, Finn, Gia, Hal, Ivy); `(dept_id <> 1 OR dept_id IS NULL)` returns 6, adding Jay",
          "No manager: `manager_id = NULL` returns no rows; `manager_id IS NULL` returns Ava and Jay",
          "Hired in 2022, with Kai added: BETWEEN returns only Dan and Ivy, because `'2022-12-31 09:00'` sorts after `'2022-12-31'`; "
          "the half-open range returns Dan, Ivy and Kai",
          "Sales or Marketing over 100000: the naive version returns Eve, Finn and Gia (Finn earns 70000 and slips in because AND binds "
          "tighter than OR); `(dept_id = 2 OR dept_id = 3) AND salary > 100000` returns Eve and Gia",
          "The `strftime` note says wrapping `hired_at` in a function hides it from an index, so every row has to be computed and checked"],
         minutes=25,
         steps=[
             "**Fix 'outside Engineering'.** Naive: `WHERE dept_id <> 1`. Run it and list the names. Then fix it so employees with no "
             "department (`dept_id` is NULL) are included, and run it again.",
             "**Fix 'no manager'.** Naive: `WHERE manager_id = NULL`. Run it, then fix it with the right NULL test.",
             "**Fix 'hired in 2022'.** Naive: `WHERE hired_at BETWEEN '2022-01-01' AND '2022-12-31'`. Fixed: a half-open range on the bare column, "
             "`hired_at >= '2022-01-01' AND hired_at < '2023-01-01'`. Both give the same names on the course data, so put this row first to "
             "expose the bug, then run each version after it: `INSERT INTO employees VALUES (11, 'Kai', 1, 80000, 2, '2022-12-31 09:00');` "
             "(a hire date with a time).",
             "**Fix 'Sales or Marketing earning over 100000'.** Sales is `dept_id = 2`, Marketing is `dept_id = 3`. Naive: "
             "`WHERE dept_id = 2 OR dept_id = 3 AND salary > 100000`. Run it, then fix it with parentheses.",
             "**Explain each bug** in one sentence: which row was wrong, and which rule caused it (three-valued logic, AND/OR precedence, "
             "or how text dates compare).",
             "**Compare with a function filter.** With Kai added, `WHERE strftime('%Y', hired_at) = '2022'` also returns Dan, Ivy and Kai. "
             "Say in one sentence why the range on the bare column is still the better fix.",
         ],
         template="""request              | naive WHERE | naive names | fixed WHERE | fixed names
outside Engineering  |             |             |             |
no manager           |             |             |             |
hired in 2022 (+Kai) |             |             |             |
Sales/Mkt > 100000   |             |             |             |

Why each naive version was wrong:
1.
2.
3.
4.

Range versus strftime:
"""),

    3: A("Design a leaderboard page",
         "You'll build the queries behind a 'top earners' admin page that shows 3 employees per page, highest salary first: OFFSET pages, "
         "a keyset page, a tie that breaks the naive sort, and the index that makes the keyset fast. " + RUN +
         " Write the queries and rows in the answer box.",
         ["The OFFSET queries for pages 1 and 3, with their rows",
          "The keyset query for page 3, with the values it took from page 2",
          "The positions of the four 95000 earners, and how the naive sort can repeat or skip one of them",
          "The CREATE INDEX statement and its one-sentence reason",
          "Two sentences on OFFSET versus keyset cost"],
         ["Page 1 is Ava (150000), Cara (120000), Ben (120000). Page 3 uses OFFSET 6 and is Ivy (90000), Hal (85000), Finn (70000)",
          "The keyset uses the last row of page 2, Dan `(95000, 4)`, and returns Ivy, Hal and Finn with no OFFSET",
          "The four 95000 earners hold positions 6 to 9, across the page 2/3 boundary (page 2 ends at position 6). Without `id` in the "
          "ORDER BY the database may put a different one at position 6 on each request, so one person can show on both pages and another on neither",
          "The index is on `(salary, id)`, matching the ORDER BY, so the engine can jump to the last-seen pair and read the next 3 rows",
          "OFFSET reads and throws away every skipped row (6 here, 14,997 on page 5,000); keyset reads only the rows it returns on any page"],
         minutes=30,
         steps=[
             "**Write pages 1 and 3 with OFFSET.** Page size is 3. Return `id, name, salary`, sorted by `salary DESC, id DESC` so `id` breaks "
             "ties. Page 1 is `LIMIT 3 OFFSET 0`; work out the OFFSET for page 3. Write down the rows of each page.",
             "**Write page 3 with keyset pagination.** Take the `salary` and `id` of the last row of page 2 and use "
             "`WHERE (salary, id) < (last_salary, last_id) ORDER BY salary DESC, id DESC LIMIT 3`, with no OFFSET. Check that it returns the same rows as step 1.",
             "**Break the naive sort.** Put these rows first: `INSERT INTO employees VALUES (11, 'Kai', 2, 95000, 5, '2025-01-01'), "
             "(12, 'Lou', 2, 95000, 5, '2025-01-02'), (13, 'Mo', 3, 95000, 8, '2025-01-03');`. Four people now earn 95000. Write the positions "
             "(counting from 1) they hold in the sorted list, and explain how `ORDER BY salary DESC` alone, with no `id`, could show one of "
             "them on both page 2 and page 3 and skip another.",
             "**Pick an index.** Write the CREATE INDEX that lets the keyset query jump straight to its page, and say in one sentence why its "
             "columns are in that order.",
             "**Compare the cost.** In two sentences, say how many rows the database reads and throws away to serve page 3 with OFFSET, and "
             "how many it would throw away on page 5,000, versus keyset.",
         ],
         template="""Page 1 (OFFSET 0)
id | name | salary

Page 3 (OFFSET   )
id | name | salary

Keyset page 3
values taken from:
query:

Four 95000 earners, positions:
How the naive sort can repeat or skip a row:

Index:
Why this column order:

OFFSET versus keyset cost:
"""),

    4: A("Find the second and third highest salary",
         "You'll write the classic 'Nth highest distinct salary' query in the two ways this lesson teaches (DISTINCT, and GROUP BY with no "
         "aggregates), break it on purpose by leaving DISTINCT out, and test the versions on three edge cases. " + RUN +
         " Any setup statement you put before the query runs first. Record the results in the answer box.",
         ["The DISTINCT, GROUP BY and broken queries",
          "Results on the course data: second highest from each version, third highest from the DISTINCT and broken versions",
          "An edge-case table: case, DISTINCT result, broken result",
          "Two sentences on which version you would ship"],
         ["On the course data the second highest is 120000 from all three versions. The third highest is 115000 with DISTINCT but "
          "120000 without it, because Ben and Cara both earn 120000",
          "The OFFSET for the Nth highest is N - 1",
          "Tie at the top: DISTINCT gives 120000, broken gives 150000. Single employee: both give NULL. Everyone equal: DISTINCT gives NULL, broken gives 100000",
          "Every result is one row: a missing answer shows as NULL because of the outer `SELECT (...)`, not as an empty result",
          "The choice is the DISTINCT or the GROUP BY version, and the cost note says both sort or hash the salaries"],
         minutes=25,
         steps=[
             "**Write the DISTINCT version for N = 2:** `SELECT (SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1) AS second_highest;`, "
             "exactly like this lesson's code problem. Run it on the course data.",
             "**Generalise it.** Say what the OFFSET must be for the Nth highest salary, then run it for N = 3 with the column named `third_highest`.",
             "**Write the GROUP BY version.** Replace `DISTINCT` with `GROUP BY salary` (no aggregates) and run it for N = 2.",
             "**Write the broken version.** Remove `DISTINCT` from step 1, change nothing else, and run it for N = 2 and N = 3.",
             "**Test three edge cases** with the DISTINCT and broken versions, N = 2, putting the setup statement before the query. "
             "Tie at the top: `INSERT INTO employees VALUES (11, 'Kai', 1, 150000, 1, '2025-01-01');`. Single employee: "
             "`DELETE FROM employees WHERE id > 1;`. Everyone equal: `UPDATE employees SET salary = 100000;`.",
             "**Choose one to ship** and say why in two sentences: what it costs (DISTINCT and GROUP BY both sort or hash the salaries) and "
             "why the outer `SELECT (...)` wrapper matters.",
         ],
         template="""DISTINCT version:
GROUP BY version:
Broken version (no DISTINCT):

Course data     | DISTINCT | GROUP BY | broken
second highest  |          |          |
third highest   |          |    -     |

OFFSET for the Nth highest:

Edge case (N = 2) | DISTINCT | broken
tie at the top    |          |
single employee   |          |
everyone equal    |          |

Which I would ship, and why:
"""),

    5: A("Seed a new department safely",
         "You'll write the seed script for a new Platform department and its first three employees, look up every id with a subquery, and "
         "make the script safe to run twice. " + RUN + " Nothing is saved between runs. Paste the scripts and results in the answer box.",
         ["The single-row script and the rows its check returns",
          "The multi-row version",
          "The error from running the plain script twice",
          "The idempotent script, its counts after two runs, and one sentence on what the second run changed"],
         ["The check returns 3 rows: Kai, Lena and Omar, each with `dept_id` 5, department Platform and `manager_id` 2",
          "Every INSERT lists its columns, and the only ids typed as numbers are 11, 12 and 13",
          "Running the plain script twice fails with `UNIQUE constraint failed: departments.name`",
          "After two runs of the idempotent script there are 5 departments and 13 employees: the second run changed nothing"],
         minutes=25,
         steps=[
             "**Insert the department:** `INSERT INTO departments (name) VALUES ('Platform');`. Leave out `id`: SQLite gives an "
             "INTEGER PRIMARY KEY the next number.",
             "**Insert three employees as three single-row INSERTs:** Kai (id 11, salary 105000, hired '2026-01-05'), Lena (id 12, 98000, "
             "'2026-01-12') and Omar (id 13, 92000, '2026-02-02'). List all six columns. Set `dept_id` with "
             "`(SELECT id FROM departments WHERE name = 'Platform')` and `manager_id` with `(SELECT id FROM employees WHERE name = 'Ben')`.",
             "**Check it.** End the script with `SELECT e.id, e.name, d.id AS dept_id, d.name AS department, e.manager_id FROM employees AS e "
             "JOIN departments AS d ON d.id = e.dept_id WHERE d.name = 'Platform';` and record the rows.",
             "**Rewrite the employees as one multi-row INSERT** (one `VALUES` list with three rows) and check that it gives the same rows.",
             "**Run the plain script twice.** Paste the whole script a second time below the first, run it, and record the error.",
             "**Make it idempotent.** Use `INSERT OR IGNORE` for the department (its name is UNIQUE) and `ON CONFLICT (id) DO NOTHING` for the "
             "employees. Paste it twice in a row, end with `SELECT (SELECT COUNT(*) FROM departments) AS departments, "
             "(SELECT COUNT(*) FROM employees) AS employees;`, and say what the second run changed.",
         ],
         template="""Single-row script:

Check rows
id | name | dept_id | department | manager_id

Multi-row version:

Error on the second run:

Idempotent script:

Counts after two runs: departments =     employees =
What the second run changed:
"""),

    6: A("Run a safe salary adjustment",
         "Finance wants two raises: Sales staff earning below the company median get +5000, and everyone in Marketing gets +3%. You'll "
         "preview each change as a SELECT, apply both in one transaction, and plan the rollback. " + RUN +
         " Nothing is saved between runs. Write it all in the answer box.",
         ["The median and the two values it came from",
          "Both preview SELECTs with their row counts",
          "The transaction script",
          "A before and after table for every Sales and Marketing employee",
          "The rollback plan, in two sentences"],
         ["The 5th and 6th lowest salaries are 95000 and 110000, so the median is 102500",
          "The Sales preview returns 1 row (Finn, 70000) and the Marketing preview 2 rows (Hal 85000 to 87550, Ivy 90000 to 92700)",
          "After the transaction: Eve 110000 and Gia 115000 unchanged, Finn 75000, Hal 87550, Ivy 92700, all whole numbers",
          "Both UPDATEs look the department up by name and use exactly the WHERE of their preview",
          "The plan compares the changed-row count with the preview count and runs `ROLLBACK` instead of `COMMIT` when they differ"],
         minutes=25,
         steps=[
             "**Find the median.** There are 10 salaries, so the median is the average of the 5th and 6th lowest. Run "
             "`SELECT salary FROM employees ORDER BY salary LIMIT 2 OFFSET 4;` and write both values and their average.",
             "**Preview the Sales raise.** SELECT `name, salary` of employees in Sales whose salary is below the median. Look the department up "
             "by name: `dept_id = (SELECT id FROM departments WHERE name = 'Sales')`. Write down the row count.",
             "**Preview the Marketing raise.** Do the same for Marketing (every salary), adding the new salary as `salary * 103 / 100`: multiply "
             "first, then divide, so it stays a whole number. Write down the row count.",
             "**Apply both in one transaction:** `BEGIN;`, the two UPDATEs with exactly the WHERE clauses you previewed, `COMMIT;`, then "
             "`SELECT name, salary FROM employees WHERE dept_id IN (SELECT id FROM departments WHERE name IN ('Sales', 'Marketing'));`.",
             "**Fill in a before and after table** for every Sales and Marketing employee.",
             "**Write the rollback plan.** In two sentences, say how you would notice that an UPDATE changed a different number of rows than its "
             "preview (for example `SELECT changes();` right after it) and what you would run instead of `COMMIT`.",
         ],
         template="""Median: 5th lowest =        6th lowest =        median =

Sales preview:
rows:
Marketing preview:
rows:

Transaction script:

name | before | after

Rollback plan:
"""),

    7: A("Clean up a messy import",
         "A buggy import added duplicate employees. You'll add them, preview which rows a dedupe would delete, delete them in a transaction "
         "keeping the lowest id per group, then repeat the cleanup with ROW_NUMBER and check both remove the same rows. " + RUN +
         " Record the results in the answer box.",
         ["The preview query and the ids it lists",
          "The transaction script and the ids left after it",
          "The ROW_NUMBER script and the ids left after it",
          "Two sentences comparing the versions and explaining Ava 14 and Gia 15"],
         ["The preview lists ids 11, 12, 13 and 15",
          "Both versions leave 11 rows: ids 1 to 10 and 14",
          "The DELETE sits between `BEGIN` and `COMMIT` and uses the same WHERE as the preview",
          "Ava 14 stays because her `hired_at` (2024-02-01) differs from Ava 1's, so she is a different person; Gia 15 has the same name and "
          "hire date as Gia 7, so it is a duplicate even though its salary differs"],
         minutes=25,
         steps=[
             "**Add the messy rows.** Start every run with `INSERT INTO employees (id, name, dept_id, salary, manager_id, hired_at) VALUES "
             "(11, 'Ben', 1, 120000, 1, '2020-06-15'), (12, 'Finn', 2, 70000, 5, '2023-02-14'), (13, 'Finn', 2, 70000, 5, '2023-02-14'), "
             "(14, 'Ava', 1, 150000, NULL, '2024-02-01'), (15, 'Gia', 2, 118000, 5, '2021-09-05');`. As in this lesson's code problem, two rows "
             "are duplicates when they have the same `name` and the same `hired_at`, whatever their other columns.",
             "**Preview the delete:** `SELECT id, name, hired_at FROM employees WHERE id NOT IN (SELECT MIN(id) FROM employees GROUP BY name, hired_at);`. "
             "Record the ids it lists.",
             "**Delete in a transaction:** `BEGIN;`, a DELETE with the same WHERE as the preview, `COMMIT;`, then "
             "`SELECT id, name FROM employees ORDER BY id;`. Record the ids left.",
             "**Redo it with ROW_NUMBER.** In a fresh run (with the INSERT again), number the rows of each duplicate group and delete every row "
             "numbered above 1: `DELETE FROM employees WHERE id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY name, hired_at "
             "ORDER BY id) AS rn FROM employees) WHERE rn > 1);`. Record the ids left.",
             "**Compare** in two sentences: do both versions delete the same ids, and why does Ava's row 14 survive while Gia's row 15 does not?",
         ],
         template="""Preview ids to delete:

Transaction script:

Ids left (NOT IN version):

ROW_NUMBER script:

Ids left (ROW_NUMBER version):

Comparison, and why Ava 14 stays and Gia 15 goes:
"""),

    8: A("Write a reversible migration",
         "You'll write migration 002 for the course schema and the down-migration that undoes it, run up, down, up to prove they match, and "
         "find out which steps SQLite can make safe to re-run. " + RUN + " Each run starts from a fresh database. Paste the scripts and "
         "results in the answer box.",
         ["The up-migration script",
          "The down-migration script",
          "The table columns after up then down, and after up, down, up",
          "The errors from running up twice and from a NOT NULL column with no default",
          "The re-runnable table for the six statements"],
         ["After up, down: `employees` has id, name, dept_id, salary, manager_id, hired_at, and there is no `projects` table",
          "After up, down, up: `employees` ends with start_date and title, and `projects` has id, name, dept_id",
          "Running up twice fails with `duplicate column name: title`; adding `title TEXT NOT NULL` with no default fails with "
          "`Cannot add a NOT NULL column with default value NULL`",
          "Only CREATE TABLE and DROP TABLE have IF NOT EXISTS / IF EXISTS forms; ADD COLUMN, DROP COLUMN and RENAME COLUMN do not, so "
          "the ADD COLUMN is what makes the second run fail",
          "Each script is wrapped in `BEGIN;` ... `COMMIT;`"],
         minutes=30,
         steps=[
             "**Write the up-migration** inside `BEGIN;` ... `COMMIT;`: create `projects (id INTEGER PRIMARY KEY, name TEXT NOT NULL, "
             "dept_id INTEGER REFERENCES departments(id))` with `CREATE TABLE IF NOT EXISTS`; add `title TEXT NOT NULL DEFAULT 'Staff'` to "
             "`employees`; rename `hired_at` to `start_date`.",
             "**Write the down-migration** inside its own transaction, undoing the steps in reverse: rename `start_date` back to `hired_at`, "
             "drop the `title` column, and drop `projects` with `DROP TABLE IF EXISTS`.",
             "**Prove they match.** End each run with `SELECT m.name AS table_name, p.name AS column_name FROM sqlite_master AS m JOIN "
             "pragma_table_info(m.name) AS p WHERE m.type = 'table' ORDER BY m.name, p.cid;`. Run up then down, and record the columns. "
             "Then run up, down, up, and record them again.",
             "**Find the failures.** Paste the up-migration twice in one run and record the error. Then run only "
             "`ALTER TABLE employees ADD COLUMN title TEXT NOT NULL;` and record that error.",
             "**Fill in the re-runnable table:** for each of the six statements, say whether SQLite has an `IF EXISTS` or `IF NOT EXISTS` form "
             "for it, and say which statement made the second run of up fail.",
         ],
         template="""Up-migration:

Down-migration:

After up, down:     employees columns:
                    projects table:
After up, down, up: employees columns:
                    projects columns:

Error running up twice:
Error adding NOT NULL with no default:

statement               | has IF [NOT] EXISTS?
CREATE TABLE projects   |
ADD COLUMN title        |
RENAME hired_at         |
RENAME start_date back  |
DROP COLUMN title       |
DROP TABLE projects     |
Statement that failed on the second run:
"""),

    9: A("Design the rules into a time_off table",
         "You'll design a `time_off` table where the database itself enforces the business rules, then prove each rule by writing an INSERT "
         "that breaks exactly that rule. " + RUN + " An error stops the run, so try one failing INSERT per run. Record the errors in the answer box.",
         ["The CREATE TABLE statement",
          "The valid row, as `SELECT * FROM time_off` shows it",
          "Five failing INSERTs, each with its exact error",
          "One sentence on CHECK and NULL",
          "Two rules you could not express as constraints, and where they would be enforced"],
         ["The valid row shows status `pending`, filled in by the DEFAULT",
          "The errors are `NOT NULL constraint failed: time_off.employee_id`, `CHECK constraint failed: valid_type`, "
          "`CHECK constraint failed: dates_in_order`, `FOREIGN KEY constraint failed` and "
          "`UNIQUE constraint failed: time_off.employee_id, time_off.start_date`",
          "Each failing INSERT breaks only one rule: all its other values are valid",
          "The CHECK note says a CHECK on NULL is NULL, not false, so without NOT NULL the row would be accepted",
          "The script starts with `PRAGMA foreign_keys = ON`; without it the employee 99 insert succeeds"],
         minutes=35,
         steps=[
             "**Write the CREATE TABLE.** Columns: `id INTEGER PRIMARY KEY`, `employee_id` (references `employees(id)`), `start_date`, "
             "`end_date`, `type`, `status`. Rules: every column except `id` is required; `type` is one of 'vacation', 'sick', 'parental'; "
             "`status` is one of 'pending', 'approved', 'rejected' and defaults to 'pending'; `end_date` is on or after `start_date`; one "
             "employee cannot have two requests starting on the same day. Name each CHECK (`CONSTRAINT valid_type CHECK (...)`, `valid_status`, "
             "`dates_in_order`) so the error says which rule failed.",
             "**Turn foreign keys on and add one valid row.** Start the script with `PRAGMA foreign_keys = ON;`. After the CREATE TABLE, insert "
             "Ben's vacation, `INSERT INTO time_off (employee_id, start_date, end_date, type) VALUES (2, '2026-07-06', '2026-07-10', 'vacation');`, "
             "and end with `SELECT * FROM time_off;`.",
             "**Write five failing INSERTs**, each breaking exactly one rule: no employee (NULL), a type of 'holiday', an end date before the "
             "start date, employee 99 (who does not exist), and a second request for Ben starting on '2026-07-06'. Run each one after the valid "
             "row, one per run, and copy the exact error.",
             "**Explain CHECK and NULL** in one sentence: what would happen to an INSERT with `type` NULL if `type` had its CHECK but no NOT NULL?",
             "**Name two rules you could not express** as a constraint on this table (for example, two requests whose date ranges overlap), "
             "and say in one sentence where they would have to be enforced instead.",
         ],
         template="""CREATE TABLE:

Valid row (SELECT * FROM time_off):

failing INSERT | rule broken | exact error
1.
2.
3.
4.
5.

CHECK and NULL:

Rules I could not express as constraints:
1.
2.
"""),

    10: A("Trace an inner join by hand",
          "You'll work out by hand which rows an INNER JOIN keeps and drops, predict the size of a one-to-many join, see that join double "
          "count salaries, and write a three-table join. Write the rows and queries in the answer box. To run them, use the **Run** button "
          "in this lesson's code problem: it has the same `employees` and `departments` tables but no `orders`, so paste the `orders` setup "
          "from step 2 before your query.",
          ["The join rows written by hand, and the dropped rows with reasons",
           "Predicted versus actual row count, and how often each employee appears",
           "The joined salary sum, the real sum, and two sentences on the difference",
           "The three-table query, its result and the one-sentence reason it does not double count"],
          ["The join has 9 rows. Jay is dropped (his NULL `dept_id` never equals anything) and Legal is dropped (no employee points at it)",
           "The orders join returns 8 rows: Eve 3 times, Finn 2, Gia 3",
           "The joined sum is 815000, but the real payroll of Eve, Finn and Gia is 295000: each salary repeats once per order",
           "`sales_orders` is 8800, and every column reference uses a table alias such as `o.amount` or `d.name`",
           "The reason says each order matches exactly one employee and each employee one department, so no order is repeated"],
          minutes=30,
          steps=[
              "**Join employees to departments by hand.** For `FROM employees AS e JOIN departments AS d ON d.id = e.dept_id`, write one line per "
              "output row (`employee | department`), then list every employee and department that does not appear, and why. The data: "
              "Engineering (1) has Ava, Ben, Cara, Dan; Sales (2) has Eve, Finn, Gia; Marketing (3) has Hal, Ivy; Legal (4) has nobody; "
              "Jay's `dept_id` is NULL.",
              "**Predict a one-to-many join.** The `orders` table has 8 rows: `" + ORDERS_INLINE + "`. Before running anything, predict how many "
              "rows `SELECT e.name, o.amount FROM employees AS e JOIN orders AS o ON o.employee_id = e.id;` returns and how many times each "
              "employee appears. Then run it and record the actual numbers.",
              "**See the double count.** Run `SELECT SUM(e.salary) FROM employees AS e JOIN orders AS o ON o.employee_id = e.id;` (SUM adds up a "
              "column over all returned rows) and compare it with the real total salary of the people who have orders. Explain the difference in two sentences.",
              "**Write a three-table join** that returns one number, `sales_orders`: the total `amount` of the orders placed by employees of the "
              "department named 'Sales'. Join `orders` to `employees` to `departments`, filter with `WHERE d.name = 'Sales'`, use `SUM(o.amount)`, "
              "and qualify every column with its table alias.",
              "**Explain why step 4 does not double count** in one sentence, using how many rows each join can match.",
          ],
          template="""employees JOIN departments
employee | department
Ava      | Engineering

Dropped, and why:

employees JOIN orders: predicted rows =     actual rows =
appearances: Eve =     Finn =     Gia =

SUM(e.salary) after the join =         real total =
Why they differ:

Sales orders query:
Result:
Why it does not double count:
"""),

    11: A("Reconcile two lists with outer joins",
          "HR and payroll each export a list of employee ids, and the lists don't fully agree. You'll label who is in both, only in HR and only "
          "in payroll, first with FULL OUTER JOIN and then with LEFT JOIN plus UNION ALL for databases without FULL JOIN. " + RUN +
          " Put the setup from step 1 first in every run. Record the results in the answer box.",
          ["The FULL OUTER JOIN query and its rows",
           "The LEFT JOIN + UNION ALL query and its rows",
           "The ON and WHERE versions from step 4, with their results",
           "Two sentences explaining why they differ"],
          ["Both versions return the same 5 rows: Ava hr_only; Ben, Cara and Dan both; emp_id 5 (amount 9100) payroll_only",
           "Missing sides are detected on the key, with `h.emp_id IS NULL` and `p.emp_id IS NULL`",
           "The ON version keeps all four HR people: Ava NULL, Ben 10000, Cara 10000, Dan NULL. The WHERE version returns only Ben and Cara",
           "The explanation says the WHERE test is not true for Ava (amount NULL) or Dan (7900), so WHERE throws those rows away and the "
           "LEFT JOIN acts like an INNER JOIN; in ON it only decides which payroll rows match"],
          minutes=30,
          steps=[
              "**Create the two lists.** Put this first in every run: `CREATE TABLE hr (emp_id INTEGER PRIMARY KEY, name TEXT NOT NULL); "
              "INSERT INTO hr VALUES (1, 'Ava'), (2, 'Ben'), (3, 'Cara'), (4, 'Dan'); CREATE TABLE payroll (emp_id INTEGER PRIMARY KEY, "
              "amount INTEGER NOT NULL); INSERT INTO payroll VALUES (2, 10000), (3, 10000), (4, 7900), (5, 9100);`",
              "**Write the FULL OUTER JOIN version.** Use `FROM hr AS h FULL OUTER JOIN payroll AS p ON p.emp_id = h.emp_id` and return "
              "`hr_id` (`h.emp_id`), `name`, `payroll_id` (`p.emp_id`), `amount` and `status`, where status is "
              "`CASE WHEN p.emp_id IS NULL THEN 'hr_only' WHEN h.emp_id IS NULL THEN 'payroll_only' ELSE 'both' END` (CASE returns the first "
              "branch whose test is true). Record the rows.",
              "**Write the LEFT JOIN + UNION ALL version.** First `hr LEFT JOIN payroll` with status 'hr_only' or 'both'. Then `UNION ALL` the "
              "payroll rows that have no HR match (`payroll AS p LEFT JOIN hr AS h ... WHERE h.emp_id IS NULL`), with NULL for `hr_id` and `name` "
              "and status 'payroll_only'. Check it returns the same rows as step 2.",
              "**Put the filter in the right place.** List every HR person with their payroll amount, showing the amount only when it is above "
              "9500. Write it once with `AND p.amount > 9500` in the ON clause and once with `WHERE p.amount > 9500`, and record both results.",
              "**Explain the difference** between the two step 4 results in two sentences.",
          ],
          template="""FULL OUTER JOIN query:

hr_id | name | payroll_id | amount | status

LEFT JOIN + UNION ALL query:

Same rows as the FULL OUTER JOIN?

Filter in ON
name | amount

Filter in WHERE
name | amount

Why they differ:
"""),

    12: A("Map the org chart with self joins",
          "You'll draw the reporting chart stored in `manager_id`, then write three self joins: each employee with their manager and "
          "skip-level manager, each manager's number of direct reports, and every pair of colleagues in the same department. " + RUN +
          " Record the results in the answer box.",
          ["The org chart",
           "The manager and skip-level query with its 10 rows",
           "The row count with inner joins, and two sentences on who it lost",
           "The direct-reports query and its rows",
           "The colleague-pairs query, its pair count and the count with `<>`"],
          ["Chart: Ava manages Ben, Eve and Hal; Ben manages Cara and Dan; Eve manages Finn and Gia; Hal manages Ivy; Jay stands alone",
           "With LEFT joins: Ava and Jay have NULL manager and skip level; Ben, Eve and Hal have manager Ava and NULL skip level; Cara and Dan "
           "have Ben then Ava; Finn and Gia have Eve then Ava; Ivy has Hal then Ava",
           "The inner version returns 5 rows: it loses Ava and Jay (no manager) and Ben, Eve and Hal (their manager has no manager)",
           "Direct reports: Ava 3, Ben 2, Eve 2, Hal 1",
           "There are 10 pairs (6 in Engineering, 3 in Sales, 1 in Marketing); `a.id <> b.id` gives 20 rows because each pair appears in both "
           "orders. Jay has no department and is in no pair"],
          minutes=30,
          steps=[
              "**Draw the org chart** as an indented list, one name per line, each person under their manager (`manager_id` holds the manager's `id`). "
              "Put people with no manager at the left edge.",
              "**Write the manager query.** Return `employee`, `manager` and `skip_level` (the manager's manager) for all 10 employees, ordered "
              "by `e.id`. Use three aliases: `employees AS e`, `employees AS m ON m.id = e.manager_id`, and `employees AS s ON s.id = m.manager_id`.",
              "**Decide which joins must be LEFT.** Run step 2 with two inner JOINs and count the rows, then use LEFT JOIN so all 10 employees "
              "appear. Say in two sentences who the inner version lost and why.",
              "**Count direct reports.** Return `manager` and `direct_reports` for everyone who manages someone: join each employee to their "
              "manager (`m`), then `GROUP BY m.id, m.name` with `COUNT(*)`, which gives one row per manager counting their reports.",
              "**List colleague pairs.** Return `a.name` and `b.name` for every pair of employees in the same department, each pair once and "
              "nobody paired with themselves: `employees AS a JOIN employees AS b ON a.dept_id = b.dept_id AND a.id < b.id`. Record how many "
              "pairs there are, and how many rows you get with `a.id <> b.id` instead.",
          ],
          template="""Org chart:
Ava
  ...

Manager query:
employee | manager | skip_level

Rows with inner joins:
Who the inner version lost, and why:

Direct reports query:
manager | direct_reports

Colleague pairs query:
pairs with a.id < b.id =       rows with a.id <> b.id =
"""),

    13: A("Build a KPI tile row",
          "You'll write one query that returns six company-wide numbers for a dashboard, run it on the real table and on an empty one, and "
          "make every value sensible in both cases. " + RUN + " Record the results in the answer box.",
          ["The final KPI query",
           "Its output row on the real table and on the empty table",
           "One line per NULL you handled, and one sentence on why AVG returns a REAL"],
          ["Real table: headcount 10, with_manager 8, departments_covered 3, total_payroll 1015000, avg_salary 101500.0, newest_hire 2024-01-08",
           "Empty table: one row with 0, 0, 0, 0, NULL, NULL",
           "The counts use `COUNT(*)`, `COUNT(manager_id)` and `COUNT(DISTINCT dept_id)`",
           "`total_payroll` is `COALESCE(SUM(salary), 0)` (or `TOTAL(salary)`, which gives 0.0); without it the empty table shows NULL",
           "The REAL note says SQLite's AVG always returns a floating-point value, even over integers"],
          minutes=20,
          steps=[
              "**Write the KPI query**, with no GROUP BY, returning: `headcount` (all employees), `with_manager` (employees who have a manager), "
              "`departments_covered` (different departments with at least one employee), `total_payroll` (sum of salaries), `avg_salary` "
              "(average salary rounded to the nearest 100: `ROUND(AVG(salary) / 100) * 100`) and `newest_hire` (latest `hired_at`).",
              "**Run it on the real table** and record the row.",
              "**Run it on an empty table.** Put `DELETE FROM employees;` before the query and record the row.",
              "**Fix the empty case.** With no employees, the counts and `total_payroll` should be 0, while `avg_salary` and `newest_hire` "
              "stay NULL (with no employees there is no average and no newest hire). Change only what needs changing, and run both cases again.",
              "**Explain the NULLs** in one line per column that was NULL on the empty table, and say in one sentence why `avg_salary` shows "
              "a decimal point.",
          ],
          template="""KPI query:

      | headcount | with_manager | departments_covered | total_payroll | avg_salary | newest_hire
real  |           |              |                     |               |            |
empty |           |              |                     |               |            |

NULLs handled:

Why avg_salary is a REAL:
"""),

    14: A("Build a department scorecard",
          "You'll build a scorecard with one row for every department, the empty one included, and a second one per hire year, handling every "
          "place an empty group would show NULL. " + RUN + " Record the results in the answer box.",
          ["The scorecard query and its 4 rows",
           "Legal's headcount with `COUNT(*)`, and why",
           "The per-year query and its rows",
           "A list of NULL edge cases and how each was handled"],
          ["Scorecard: Engineering 4, 485000, 121250.0, 2019-03-01, 2; Sales 3, 295000, 98333.0, 2019-11-20, 2; Marketing 2, 175000, "
           "87500.0, 2020-04-01, 2; Legal 0, 0, NULL, NULL, 0",
           "With `COUNT(*)` Legal shows 1, because the LEFT JOIN gives it one row filled with NULLs",
           "Per year: 2019 2 hires, 260000; 2020 2, 205000; 2021 2, 235000; 2022 2, 185000; 2023 1, 70000; 2024 1, 60000",
           "The NULL list says SUM, AVG and MIN return NULL over no rows, and `payroll` uses `COALESCE(SUM(e.salary), 0)`",
           "Grouping uses `d.id`, and every selected column is grouped or aggregated"],
          minutes=30,
          steps=[
              "**Start from the key table:** `FROM departments AS d LEFT JOIN employees AS e ON e.dept_id = d.id` with `GROUP BY d.id, d.name`, "
              "so Legal (no employees) still gets a row and two departments with the same name would stay apart.",
              "**Add the columns:** `department` (`d.name`), `headcount` (`COUNT(e.id)`), `payroll` (sum of salaries, 0 when empty), `avg_salary` "
              "(`ROUND(AVG(e.salary))`, left NULL when empty), `first_hire` (earliest `hired_at`) and `managers` (`COUNT(DISTINCT e.manager_id)`: "
              "how many different people manage this department's staff). Order by `d.id`.",
              "**Check the empty group.** Run it once with `COUNT(*)` instead of `COUNT(e.id)` and record Legal's headcount.",
              "**Write the per-year version:** from `employees` only, return `hire_year` (`strftime('%Y', hired_at)`), `hires` and `payroll`, "
              "grouped by the same expression and ordered by year.",
              "**List the NULL edge cases:** for each scorecard column, say what an empty department would show without special handling, and what you did about it.",
          ],
          template="""Scorecard query:

department | headcount | payroll | avg_salary | first_hire | managers

Legal headcount with COUNT(*):        why:

Per-year query:

hire_year | hires | payroll

NULL edge cases
column | without handling | what I did
"""),

    15: A("Decide WHERE versus HAVING",
          "For six questions about the course data, you'll decide which condition filters rows (WHERE) and which filters groups (HAVING), "
          "then write and run each query. " + RUN + " Question 2 needs the `orders` setup from step 2 pasted first. Record the results in the answer box.",
          ["The decision table: question, WHERE part, HAVING part",
           "Six queries with their results",
           "One sentence on MIN for 'everyone'",
           "The wrong-clause query, its error and a one-sentence explanation"],
          ["Results: (1) manager 1 with 3, manager 2 with 2, manager 5 with 2; (2) 2026-02 with 3900; (3) Marketing; (4) Engineering; "
           "(5) Engineering 3, Sales 2; (6) 120000, earned by 2",
           "Only questions 1 and 5 have a WHERE part (`manager_id IS NOT NULL`, `hired_at < '2022-01-01'`). Without the first, the NULL group "
           "(Ava and Jay) shows up as a manager with 2 reports",
           "No aggregate appears in WHERE, and no plain row filter sits in HAVING",
           "'Everyone hired in 2020 or later' is `HAVING MIN(e.hired_at) >= '2020-01-01'`: if the earliest hire passes, everyone does",
           "The wrong version fails with `misuse of aggregate: AVG()`, because WHERE looks at one row at a time, before any group exists"],
          minutes=35,
          steps=[
              "**Fill in the decision table** before writing any SQL. The questions: (1) managers (`manager_id`) with two or more direct reports; "
              "(2) months with order revenue over 3000; (3) departments where everyone was hired in 2020 or later; (4) departments with an "
              "average salary over 100000; (5) departments with at least two employees hired before 2022-01-01; (6) salaries that more than one "
              "employee earns. For each, write the WHERE part (or 'none') and the HAVING part.",
              "**Write and run the six queries.** For department questions, join `departments`, group by `d.id, d.name` and return the name. For "
              "question 1 return `manager_id` and the count. For question 2 paste this setup first, `" + ORDERS_INLINE + "`, and group by "
              "`strftime('%Y-%m', ordered_at)`.",
              "**Explain MIN for 'everyone'.** In one sentence, say why `HAVING MIN(e.hired_at) >= '2020-01-01'` answers question 3.",
              "**Break one on purpose.** Write question 4 with `WHERE AVG(e.salary) > 100000` instead of HAVING, run it, record the error, and "
              "explain it in one sentence.",
          ],
          template="""#  | question                          | WHERE part | HAVING part
1  | managers with 2+ direct reports   |            |
2  | months with revenue over 3000     |            |
3  | everyone hired in 2020 or later   |            |
4  | average salary over 100000        |            |
5  | 2+ hired before 2022-01-01        |            |
6  | salaries earned by more than one  |            |

Queries and results:
1.
2.
3.
4.
5.
6.

Why MIN means everyone:

Wrong-clause query:
Error:
Why:
"""),

    16: A("Answer one question three ways",
          "You'll find the employees paid above their own department's average with a correlated subquery, a derived table joined back and a "
          "window function, prove the three agree, and read how SQLite runs each. " + RUN + " Putting `EXPLAIN QUERY PLAN` before a query "
          "returns its plan as rows. Record the results in the answer box.",
          ["The three queries",
           "Results on the course data and with Kai added (four runs with Kai)",
           "The three query plans, each with a two-line reading",
           "Two sentences on which version you would ship"],
          ["All three return Ava 150000, Eve 110000, Gia 115000, Ivy 90000 (department averages: Engineering 121250, Sales 98333.33, Marketing 87500)",
           "With Kai added, all three still return those four rows; the window version without `dept_id IS NOT NULL` adds Kai, because "
           "PARTITION BY puts Jay and Kai in one NULL group whose average is 75000",
           "The correlated plan shows a `CORRELATED SCALAR SUBQUERY` that scans the table again for every outer row; the derived-table plan "
           "groups once and looks each average up; the window plan sorts the rows by `dept_id` once",
           "The choice is argued from cost (one pass versus one subquery per row) or readability, since the results are identical"],
          minutes=35,
          steps=[
              "**Write the correlated version:** return `name` and `salary` ordered by `name`, with "
              "`WHERE e.salary > (SELECT AVG(x.salary) FROM employees AS x WHERE x.dept_id = e.dept_id)`.",
              "**Write the derived-table version.** Compute each department's average once in "
              "`FROM (SELECT dept_id, AVG(salary) AS avg_salary FROM employees GROUP BY dept_id) AS a`, join it back on `a.dept_id = e.dept_id`, "
              "and keep `e.salary > a.avg_salary`.",
              "**Write the window version.** In a subquery, add `AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg` to every row; outside it, "
              "keep `salary > dept_avg AND dept_id IS NOT NULL`.",
              "**Prove they agree, including the NULL case.** Run all three on the course data. Then put "
              "`INSERT INTO employees VALUES (11, 'Kai', NULL, 90000, NULL, '2025-01-01');` first and run all three again, plus the window version "
              "without `dept_id IS NOT NULL`. Employees with no department must never qualify.",
              "**Read the plans.** Put `EXPLAIN QUERY PLAN` before each of the three queries and copy the `detail` column. Under each, write two "
              "lines: what SQLite does, and roughly how many times it reads the table.",
              "**Pick one to ship** and say why in two sentences.",
          ],
          template="""Correlated:

Derived table:

Window:

results     | correlated | derived | window | window without IS NOT NULL
course data |            |         |        |   -
with Kai    |            |         |        |

Plan, correlated:
  reading:
Plan, derived table:
  reading:
Plan, window:
  reading:

Which I would ship, and why:
"""),

    17: A("Refactor a nested query into CTEs",
          "You'll write a per-department payroll report as one nested query, refactor it into named CTEs that read top to bottom, and print "
          "Ava's org chart with a recursive CTE that cannot loop forever. " + RUN + " Record the results in the answer box.",
          ["The nested query",
           "The CTE query, and the rows both versions return",
           "The org chart output",
           "The cycle test's row count and maximum depth, and one sentence on what happens without the guard"],
          ["Both versions return Engineering 485000, Ava, 47.8; Sales 295000, Gia, 29.1; Marketing 175000, Ivy, 17.2",
           "Each CTE's name says what it holds, and later CTEs read earlier ones",
           "The org chart has 9 rows: Ava (depth 0); Ben, Eve and Hal indented 2 spaces (depth 1); Cara, Dan, Finn, Gia and Ivy indented 4 "
           "spaces (depth 2). Jay is not in it",
           "With the cycle and the guard: 31 rows and maximum depth 10. Without the guard, every round finds Ava's team again and the query never stops"],
          minutes=40,
          steps=[
              "**Read the report spec.** One row per department that has employees, with `department`, `payroll` (sum of its salaries), `top_earner` "
              "(name of its highest-paid employee) and `pct_of_total` (`ROUND(100.0 * payroll / company_total, 1)`, where `company_total` is the "
              "sum of all 10 salaries, Jay's included). Order by `payroll` descending.",
              "**Write it nested**, using only subqueries inside the select list and WHERE, with no WITH.",
              "**Refactor it into CTEs**, one per step: `dept_pay` (payroll and top salary per `dept_id`), `company` (the total), `top_earner` "
              "(the employee whose salary equals their department's top salary), then a final SELECT that joins them. Check it returns exactly the same rows.",
              "**Print the org chart** with `WITH RECURSIVE tree (id, name, depth)`: the anchor selects Ava with depth 0; the recursive part joins "
              "`employees AS e` to `tree AS t` on `e.manager_id = t.id` with `t.depth + 1`; combine them with `UNION ALL`. Return "
              "`substr('        ', 1, depth * 2) || name AS org_chart` and `depth`, ordered by `depth, name`.",
              "**Guard against cycles.** Add `WHERE t.depth < 10` to the recursive part. To test it, put `UPDATE employees SET manager_id = 9 "
              "WHERE name = 'Ava';` first (Ava now reports to Ivy, who reports to Hal, who reports to Ava), end with "
              "`SELECT COUNT(*), MAX(depth) FROM tree`, and record both numbers. Say in one sentence what would happen without the guard.",
          ],
          template="""Nested query:

CTE query:

department | payroll | top_earner | pct_of_total

Org chart output:

Cycle test: rows =       max depth =
Without the guard:
"""),

    18: A("Build sales analytics with window functions",
          "Using the `orders` table, you'll write three window-function queries: each employee's running total with a rank inside each month, "
          "month-over-month revenue change, and the top 2 orders per employee. This lesson's code problem already has the `orders` table, so "
          "you can run each query there with **Run**. Record the results in the answer box.",
          ["The running-total query and its 8 rows",
           "The monthly query and its 4 rows",
           "The top-2 query and its 6 rows",
           "Two or three sentences on frames and on where the filter goes"],
          ["Running totals, in order id order: 1200, 800, 1500, 1600, 3500, 1500, 2900, 4400. Month ranks, same order: 1, 2, 2, 3, 1, 2, 1, 1",
           "Monthly: 2026-01 2000, NULL, NULL; 2026-02 3900, 1900, 95.0; 2026-04 2000, -1900, -48.7; 2026-05 900, -1100, -55.0. March has "
           "no orders, so April is compared with February",
           "The first month's change is NULL, not 0",
           "Top 2: employee 5 orders 7 (1300) and 1 (1200); employee 6 orders 2 (800) and 6 (700); employee 7 orders 5 (2000) and 3 (1500)",
           "The frame note says the default RANGE frame gives orders with the same date one shared total, ROWS adds one row at a time, and "
           "windows are computed after WHERE, so `rn <= 2` has to be filtered in an outer query"],
          minutes=40,
          steps=[
              "**Running total and monthly rank.** For every order return `id`, `employee_id`, `amount`, `running_total` (the employee's total "
              "so far: `SUM(amount) OVER (PARTITION BY employee_id ORDER BY ordered_at, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`) "
              "and `month_rank` (`RANK() OVER (PARTITION BY strftime('%Y-%m', ordered_at) ORDER BY amount DESC)`). Order by `id`.",
              "**Month-over-month change.** In a CTE, sum `amount` per month (`strftime('%Y-%m', ordered_at)`). Then return `month`, `revenue`, "
              "`change` (`revenue - LAG(revenue) OVER (ORDER BY month)`) and `pct_change` (`ROUND(100.0 * change / NULLIF(previous revenue, 0), 1)`; "
              "`NULLIF(x, 0)` turns a 0 into NULL so you never divide by zero). Order by month.",
              "**Top 2 orders per employee.** In a CTE, number each employee's orders with "
              "`ROW_NUMBER() OVER (PARTITION BY employee_id ORDER BY amount DESC, id) AS rn`; outside it keep `rn <= 2`. Return `employee_id`, "
              "`id` and `amount`, ordered by `employee_id, rn`.",
              "**Explain your frames** in two or three sentences: why step 1 uses a ROWS frame and adds `id` to the ORDER BY, what the default "
              "RANGE frame would do with two orders on the same date, and why the filter in step 3 sits outside the CTE.",
          ],
          template="""Running total and monthly rank
id | employee_id | amount | running_total | month_rank

Monthly change
month | revenue | change | pct_change

Top 2 per employee
employee_id | id | amount

Frames and filtering:
"""),

    19: A("Build a compensation report with CASE",
          "You'll write one query that turns `employees` into a compensation report: band counts as columns, the share of senior staff, a risk "
          "label and a custom sort order, after working out the Engineering row by hand. " + RUN + " Record the results in the answer box.",
          ["Your hand-computed Engineering row",
           "The query and its 4 rows",
           "The hand versus actual comparison, and one line per NULL or division you handled"],
          ["Engineering: headcount 4, senior 3, mid 1, junior 0, senior_pct 75.0, risk ok",
           "Rows in this order: Engineering (4, 3, 1, 0, 75.0, ok), Marketing (2, 0, 1, 1, 0.0, thin), Sales (3, 0, 2, 1, 0.0, ok), "
           "Unassigned (1, 0, 0, 1, 0.0, thin)",
           "Ben and Cara (exactly 120000) count as Senior and Ivy (exactly 90000) as Mid: each band includes its lower bound and excludes its upper one",
           "The list includes `COALESCE` for Jay's missing department and `NULLIF` guarding the percentage against division by zero"],
          minutes=30,
          steps=[
              "**Use these bands**, the same as this lesson's code problem: Senior earns 120000 or more; Mid earns at least 90000 and less than "
              "120000; Junior earns less than 90000. People with no department go in a group named 'Unassigned': use `employees AS e LEFT JOIN "
              "departments AS d`, `COALESCE(d.name, 'Unassigned') AS department`, and group by that same expression.",
              "**Compute the Engineering row by hand** first, from Ava 150000, Ben 120000, Cara 120000 and Dan 95000: `headcount`, `senior`, "
              "`mid`, `junior`, `senior_pct` and `risk` as defined in step 3.",
              "**Write the query.** Columns: `department`, `headcount` (`COUNT(*)`), `senior`, `mid` and `junior` (each "
              "`SUM(CASE WHEN ... THEN 1 ELSE 0 END)`), `senior_pct` (`ROUND(100.0 * senior / NULLIF(headcount, 0), 1)`, written out with the "
              "expressions) and `risk` ('thin' when headcount is below 3, otherwise 'ok').",
              "**Sort with CASE:** 'Unassigned' last and the other departments by name, with "
              "`ORDER BY CASE WHEN department = 'Unassigned' THEN 1 ELSE 0 END, department`.",
              "**Compare and explain.** Put your hand-computed Engineering row next to the query's, then list each place the query handles a "
              "NULL or a possible division by zero, one line each.",
          ],
          template="""Engineering by hand
headcount | senior | mid | junior | senior_pct | risk

Query:

department | headcount | senior | mid | junior | senior_pct | risk

Hand versus actual (Engineering):

NULLs and division handled:
"""),

    20: A("Tune three queries and protect a change",
          "You'll read the plans of three queries before and after adding indexes, justify each index, then move two employees in one "
          "transaction and show a rolled-back change leaving the data untouched. " + RUN + " Putting `EXPLAIN QUERY PLAN` before a query "
          "returns its plan as rows. Record the results in the answer box.",
          ["Before and after plans for the three queries",
           "The three CREATE INDEX statements with one-sentence reasons",
           "The two leftmost-prefix plans and the one-sentence explanation",
           "The script with both transactions, and the final SELECT's rows",
           "One sentence on a crash before COMMIT"],
          ["Before: all three plans say `SCAN` (a full table scan). After: each says `SEARCH ... USING INDEX`, for example "
           "`SEARCH employees USING INDEX idx_employees_dept_salary (dept_id=? AND salary>?)`",
           "The indexes are on `employees (dept_id, salary)`, `employees (manager_id)` and `orders (employee_id, ordered_at)`: each matches "
           "its query's WHERE, with the equality column first",
           "`WHERE salary > 100000` still scans, because `salary` is not the leftmost column of `(dept_id, salary)`; `WHERE dept_id = 2` "
           "searches using the index",
           "Final rows: Marketing: Finn (manager Hal), Gia (Hal), Hal (Ava), Ivy (Hal); Sales: Eve (Ava). Ivy is still in Marketing because "
           "her move was rolled back",
           "A crash before COMMIT leaves neither change applied: the unfinished transaction is rolled back on restart"],
          minutes=40,
          steps=[
              "**Get the plans before indexing.** Paste this setup first: `" + ORDERS_INLINE + "`. Then put `EXPLAIN QUERY PLAN` before each "
              "query and copy the `detail` column: (a) `SELECT name, salary FROM employees WHERE dept_id = 2 AND salary > 100000;` "
              "(b) `SELECT name FROM employees WHERE manager_id = 5;` (c) `SELECT id, amount FROM orders WHERE employee_id = 5 AND ordered_at >= '2026-02-01';`",
              "**Add one index per query** and get the three plans again. Name them `idx_employees_dept_salary` (on `employees (dept_id, salary)`), "
              "`idx_employees_manager` and `idx_orders_employee_date`, choosing the columns of the last two yourself. Write one sentence per index "
              "saying which part of the WHERE it serves.",
              "**Test the leftmost-prefix rule.** With your indexes in place, get the plans of `SELECT name FROM employees WHERE salary > 100000;` "
              "and `SELECT name FROM employees WHERE dept_id = 2;`, and explain the difference in one sentence.",
              "**Move two people atomically.** In one `BEGIN;` ... `COMMIT;`, move Finn and Gia to Marketing with Hal as their manager, using a "
              "single UPDATE that looks both ids up by name.",
              "**Show a rollback.** After that COMMIT, start a second transaction that moves Ivy to Sales, decide it was a mistake, and run "
              "`ROLLBACK;`. End the run with `SELECT e.name, d.name AS department, m.name AS manager FROM employees AS e JOIN departments AS d "
              "ON d.id = e.dept_id LEFT JOIN employees AS m ON m.id = e.manager_id WHERE d.name IN ('Sales', 'Marketing') ORDER BY d.name, e.name;`.",
              "**Explain atomicity** in one sentence: what would the data look like if the server crashed after the first UPDATE of a transaction but before COMMIT?",
          ],
          template="""query | plan before | plan after
(a)   |             |
(b)   |             |
(c)   |             |

Indexes, and why:
(a)
(b)
(c)

Plan for WHERE salary > 100000:
Plan for WHERE dept_id = 2:
Why they differ:

Transaction script:

Final rows
name | department | manager

Crash before COMMIT:
"""),
}

for n, a in ASSIGNMENTS.items():
    assert 3 <= len(a["steps"]) <= 7 and 2 <= len(a["deliverables"]) <= 6 and 3 <= len(a["rubric"]) <= 6, n
    assert 15 <= a["minutes"] <= 60, n
    assert "\u2014" not in json.dumps(a, ensure_ascii=False), n
    assert all(s.startswith("**") for s in a["steps"]), n


LESSONS = [
    ("SELECT / FROM",
     "SELECT chooses which columns and computed expressions come back; FROM names the table (or join) they come from. "
     "Reach for it whenever you need to read data, and shape the output with aliases and expressions instead of post-processing in code. "
     "The cost is driven by how many rows FROM has to scan, not by how many columns you list, but listing only what you need keeps "
     "results small and lets covering indexes help.",
     ["Logical order of evaluation: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. That is why standard SQL "
      "(and PostgreSQL) will not let WHERE use a SELECT alias; SQLite tolerates it as an extension.",
      "`AS` renames a column or table; aliases make joins readable and give computed columns real names.",
      "Expressions are allowed in the select list: `salary / 12`, `lower(name) || '@corp.io'`. `||` concatenates in SQLite and "
      "PostgreSQL; MySQL uses CONCAT().",
      "Any arithmetic or concatenation involving NULL produces NULL.",
      "Without ORDER BY, row order is unspecified, even if it looks stable today.",
      "Prefer explicit columns over `SELECT *` in application code: it survives schema changes and transfers less data."],
     [Q("Why does `SELECT salary * 12 AS annual FROM employees WHERE annual > 100000` fail in PostgreSQL?",
        ["WHERE is evaluated before SELECT, so the alias does not exist yet", "Aliases must be quoted",
         "Arithmetic is not allowed in the select list", "WHERE can only compare columns with literals"], 0,
        "Logically WHERE runs before the select list is computed. Repeat the expression or wrap the query in a subquery/CTE."),
      Q("You run `SELECT name FROM employees` twice and get the rows in the same order. What is guaranteed about the order?",
        ["Primary-key order", "Insertion order", "Nothing: without ORDER BY the engine may return any order", "Alphabetical order"], 2,
        "Order is an implementation detail (scan path, parallelism, page layout). Only ORDER BY guarantees it."),
      Q("What does `SELECT 'Hi ' || NULL` return in SQLite?",
        ["'Hi '", "NULL", "'Hi NULL'", "An error"], 1,
        "NULL means unknown, so concatenating with it gives unknown. Use COALESCE to supply a fallback."),
      Q("Which is the strongest reason to avoid `SELECT *` in production queries?",
        ["It is slower to parse", "It cannot be used with joins", "SQLite does not support it inside views",
         "It couples code to column order and count, over-fetches, and defeats covering indexes"], 3,
        "Parsing cost is negligible; the real costs are fragility when columns change and needless I/O.")],
     ASSIGNMENTS[1]),

    ("WHERE",
     "WHERE keeps only the rows whose condition is TRUE; rows where it is FALSE or NULL (unknown) are dropped. "
     "Use it to filter before any grouping or sorting happens. SQL uses three-valued logic, so most WHERE bugs are NULL bugs. "
     "A predicate on an indexed column without functions wrapped around it (a sargable predicate) can use an index; otherwise it scans.",
     ["Comparisons with NULL yield NULL: `x = NULL` is never true. Use `IS NULL` / `IS NOT NULL`.",
      "`dept_id <> 1` silently drops rows where dept_id is NULL; add `OR dept_id IS NULL` if those rows belong.",
      "`NOT IN (subquery)` returns no rows at all if the subquery yields a NULL; prefer NOT EXISTS.",
      "AND binds tighter than OR: always parenthesise mixed conditions.",
      "`BETWEEN a AND b` is inclusive at both ends; `LIKE` is case-insensitive for ASCII in SQLite but case-sensitive in PostgreSQL.",
      "Keep columns bare: `hired_at >= '2022-01-01'` can use an index, `strftime('%Y', hired_at) = '2022'` cannot."],
     [Q("How many rows does `SELECT * FROM employees WHERE manager_id = NULL` return?",
        ["The rows with no manager", "Zero", "All rows", "It raises an error"], 1,
        "`manager_id = NULL` evaluates to NULL for every row, and WHERE only keeps TRUE. Use `IS NULL`."),
      Q("`WHERE dept_id = 1 OR dept_id = 2 AND salary > 100000` is read as:",
        ["(dept_id = 1 OR dept_id = 2) AND salary > 100000", "dept_id = 1 OR (dept_id = 2 AND salary > 100000)",
         "An error: mixing AND and OR needs parentheses", "dept_id IN (1, 2, 100000)"], 1,
        "AND has higher precedence than OR, so every Engineering employee passes regardless of salary."),
      Q("`SELECT name FROM employees WHERE id NOT IN (SELECT manager_id FROM employees)` returns nothing. Why?",
        ["NOT IN cannot use subqueries", "Every employee is somebody's manager",
         "manager_id contains NULLs, so `id NOT IN (..., NULL)` is never TRUE", "The subquery needs DISTINCT"], 2,
        "`x NOT IN (a, NULL)` means `x <> a AND x <> NULL`, which is at best NULL. Filter NULLs or use NOT EXISTS."),
      Q("Which predicate lets an index on `hired_at` be used?",
        ["`WHERE substr(hired_at, 1, 4) = '2022'`", "`WHERE strftime('%Y', hired_at) = '2022'`",
         "`WHERE hired_at || '' = '2022-05-30'`", "`WHERE hired_at >= '2022-01-01' AND hired_at < '2023-01-01'`"], 3,
        "Wrapping the column in a function hides it from the index; a range on the bare column is sargable.")],
     ASSIGNMENTS[2]),

    ("ORDER BY / LIMIT",
     "ORDER BY sorts the final result and LIMIT/OFFSET cut a window out of it; both run last, after SELECT. "
     "Use them for top-N lists and pagination, and always add a unique tie-breaker so the order is deterministic. "
     "Sorting costs O(n log n) unless an index already delivers rows in order, and a large OFFSET still reads and throws away every skipped row.",
     ["Sort by several keys: `ORDER BY salary DESC, name ASC`; the second key only breaks ties in the first.",
      "Without a unique tie-breaker, rows with equal keys can swap between runs and pages can repeat or skip rows.",
      "SQLite sorts NULLs first in ascending order (PostgreSQL sorts them last); `NULLS FIRST/LAST` makes it explicit.",
      "LIMIT is applied after ORDER BY, so `ORDER BY salary DESC LIMIT 3` is a true top 3.",
      "OFFSET pagination is O(offset); keyset pagination (`WHERE (salary, id) < (?, ?) ORDER BY salary DESC, id DESC LIMIT 20`) stays fast.",
      "ORDER BY may use a select-list alias or expression, because it runs after SELECT."],
     [Q("Why is `ORDER BY salary DESC LIMIT 10 OFFSET 10` risky for paging through employees?",
        ["OFFSET is not supported in SQLite", "LIMIT runs before ORDER BY",
         "Salary ties have no defined order, so a row can appear on two pages or on none", "It returns 20 rows"], 2,
        "Equal salaries can come back in any order each time; add a unique key such as id to the ORDER BY."),
      Q("Page 5,000 of a feed with `LIMIT 20 OFFSET 100000` is slow. What is the standard fix?",
        ["Add DISTINCT", "Keyset pagination: filter by the last seen sort key and keep LIMIT 20",
         "Increase the page size", "Remove ORDER BY"], 1,
        "OFFSET still reads and discards 100000 rows; a WHERE on an indexed sort key jumps straight to the page."),
      Q("In SQLite, where do NULL salaries appear with `ORDER BY salary ASC`?",
        ["First", "Last", "They are excluded", "In random positions"], 0,
        "SQLite treats NULL as smaller than any value. Write `NULLS LAST` if you want them at the end."),
      Q("What is the time complexity of `ORDER BY salary DESC LIMIT 3` when there is no index on salary?",
        ["O(1)", "O(log n)", "O(n): the engine still has to look at every row, though it can keep only the best 3",
         "O(n^2)"], 2,
        "Every row must be examined to find the top 3; engines use a bounded heap so it is about O(n log k).")],
     ASSIGNMENTS[3]),

    ("DISTINCT",
     "DISTINCT removes duplicate rows from the result, comparing every selected column together. "
     "Use it when you genuinely want the set of different values, such as the list of departments that have staff. "
     "It costs a sort or hash over the result, and using it to hide duplicates created by a bad join is a classic code smell.",
     ["DISTINCT applies to the whole row, not to the first column: `SELECT DISTINCT dept_id, salary` dedupes pairs.",
      "For DISTINCT, NULLs are treated as equal, so all NULLs collapse into one row.",
      "`COUNT(DISTINCT col)` counts different non-NULL values.",
      "Second-highest salary: `SELECT (SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1)` returns NULL, not an empty result, when it does not exist.",
      "If a join creates duplicates you did not expect, fix the join (or use EXISTS) instead of adding DISTINCT.",
      "`GROUP BY col` with no aggregates produces the same rows as `SELECT DISTINCT col`."],
     [Q("`SELECT DISTINCT dept_id, manager_id FROM employees` removes rows that are duplicates in...",
        ["dept_id only", "manager_id only", "both columns together", "the primary key"], 2,
        "DISTINCT compares entire output rows; two rows are duplicates only if every selected column matches."),
      Q("Salaries are 150, 150, 120. What does `ORDER BY salary DESC LIMIT 1 OFFSET 1` return without DISTINCT?",
        ["150", "120", "NULL", "No row"], 0,
        "The second row is the other 150. You need DISTINCT so the tie at the top counts once."),
      Q("A query joining employees to orders returns each employee several times; a teammate adds DISTINCT. What is the better fix?",
        ["Add ORDER BY", "Use EXISTS (or aggregate orders first) so the join does not multiply employee rows",
         "Use LIMIT 1", "Use UNION ALL"], 1,
        "DISTINCT hides the fan-out but still pays for it, and breaks as soon as a selected column differs."),
      Q("dept_id values are 1, 1, 2, NULL, NULL. What do `COUNT(DISTINCT dept_id)` and `SELECT DISTINCT dept_id` give?",
        ["3 and 3 rows", "2 and 2 rows", "3 and 4 rows", "2 and 3 rows"], 3,
        "COUNT ignores NULLs (2), but DISTINCT keeps one NULL row (1, 2, NULL = 3 rows).")],
     ASSIGNMENTS[4]),

    ("INSERT",
     "INSERT adds rows, either from literal VALUES or from the result of a SELECT. "
     "Always list the target columns so the statement survives schema changes, and batch many rows in one statement or one transaction. "
     "Each row must satisfy every constraint, so INSERT is also where bad data gets stopped.",
     ["Name the columns: `INSERT INTO employees (id, name, ...) VALUES (...)`; omitted columns get their DEFAULT or NULL.",
      "Multi-row VALUES and `INSERT INTO ... SELECT ...` are far faster than one statement per row.",
      "A scalar subquery can supply a value: `(SELECT id FROM departments WHERE name = 'Legal')`; never hard-code ids you can look up.",
      "Upsert: `INSERT ... ON CONFLICT (col) DO UPDATE SET ...` (SQLite 3.24+, PostgreSQL); `INSERT OR IGNORE` skips conflicting rows in SQLite.",
      "`RETURNING` (SQLite 3.35+, PostgreSQL) gives back generated ids without a second query.",
      "In SQLite an INTEGER PRIMARY KEY gets the next rowid automatically when you insert NULL or omit it."],
     [Q("Why list columns explicitly in an INSERT?",
        ["It is required by SQLite", "So the statement keeps working, and stays correct, when columns are added or reordered",
         "It makes the insert run faster", "It disables constraints"], 1,
        "`INSERT INTO t VALUES (...)` depends on the current column order and count; a migration breaks it or, worse, shifts values silently."),
      Q("You need to insert 50,000 rows into SQLite from a script. What gives the biggest speed-up?",
        ["Wrap all inserts in a single transaction (or use multi-row INSERT)", "Add an index first",
         "Insert in random order", "Use SELECT * before each insert"], 0,
        "Without an explicit transaction each INSERT is its own transaction with its own fsync; one transaction is often 100x faster."),
      Q("What does `INSERT INTO users (email) VALUES ('a@x.io') ON CONFLICT (email) DO NOTHING` do when the email exists?",
        ["Raises a UNIQUE constraint error", "Inserts a duplicate", "Skips that row without an error", "Updates the existing row"], 2,
        "DO NOTHING turns the conflict into a no-op; DO UPDATE would modify the existing row instead."),
      Q("Which statement copies every Engineering employee into an `alumni(id, name)` table?",
        ["`INSERT INTO alumni VALUES (SELECT id, name FROM employees WHERE dept_id = 1)`",
         "`COPY employees TO alumni WHERE dept_id = 1`", "`SELECT id, name INTO alumni FROM employees`",
         "`INSERT INTO alumni (id, name) SELECT id, name FROM employees WHERE dept_id = 1`"], 3,
        "INSERT ... SELECT inserts every row the query returns; VALUES expects literal rows, and SELECT INTO is not SQLite syntax.")],
     ASSIGNMENTS[5]),

    ("UPDATE",
     "UPDATE changes column values in the rows that match its WHERE clause. "
     "It is the statement most likely to do real damage: forget the WHERE and every row changes. Preview the WHERE as a SELECT first, "
     "and do it inside a transaction when the change matters. Cost is finding the rows (index on the WHERE columns) plus rewriting them and every index that covers the changed columns.",
     ["No WHERE means every row: always run `SELECT ... WHERE <same condition>` first.",
      "All SET expressions read the OLD row values, so `SET a = b, b = a` swaps in SQLite and PostgreSQL (MySQL evaluates left to right).",
      "Use subqueries to look up related ids: `WHERE dept_id IN (SELECT id FROM departments WHERE name = 'Sales')`; SQLite 3.33+ also supports `UPDATE ... FROM`.",
      "Integer arithmetic truncates: `salary * 11 / 10` stays whole, `salary * 1.1` produces a REAL with float error.",
      "Updating an indexed column costs an index write too; updating a primary key can cascade."],
     [Q("What is the safest habit before running `UPDATE employees SET salary = salary * 2 WHERE ...` on production?",
        ["Run the same WHERE as a SELECT and check the row count, then update inside a transaction", "Add LIMIT 1",
         "Drop the indexes first", "Run it twice to be sure"], 0,
        "Previewing tells you exactly which rows change; a transaction lets you ROLLBACK if the count is wrong."),
      Q("In SQLite, what does `UPDATE t SET a = b, b = a` do?",
        ["Sets both to the old b", "Swaps a and b", "Raises an error", "Sets both to the old a"], 1,
        "Every SET expression sees the row as it was before the update, so the values swap."),
      Q("You want to raise salaries by 10% and keep them integers. Which expression is right in SQLite?",
        ["`salary * 1.1`", "`salary + salary / 10.0`", "`salary * 11 / 10`", "`ROUND(salary) * 1.1`"], 2,
        "Multiplying first then integer-dividing keeps an INTEGER; anything with a REAL literal produces a float."),
      Q("An UPDATE has `WHERE hired_at < '2022-01-01'` and hired_at is an ISO date string. Is the comparison correct?",
        ["No, strings cannot be compared with <", "Only if you cast to DATE first",
         "No, SQLite compares strings by length", "Yes: ISO-8601 strings sort lexicographically in date order"], 3,
        "YYYY-MM-DD strings compare correctly as text, which is why SQLite stores dates that way.")],
     ASSIGNMENTS[6]),

    ("DELETE",
     "DELETE removes the rows that match its WHERE clause; without WHERE it empties the table. "
     "Use it with the same care as UPDATE: preview, then delete inside a transaction. Many systems soft-delete (a deleted_at column) "
     "instead, because a hard delete cannot be undone once committed and may cascade through foreign keys.",
     ["DELETE removes rows; DROP TABLE removes the table; TRUNCATE (not in SQLite) empties it quickly. SQLite optimises `DELETE FROM t` with no WHERE.",
      "Dedupe pattern: `DELETE FROM t WHERE id NOT IN (SELECT MIN(id) FROM t GROUP BY <duplicate key>)`.",
      "`NOT IN` with a subquery that can return NULL deletes nothing; make sure the subquery column is non-NULL or use NOT EXISTS.",
      "`ON DELETE CASCADE` deletes child rows too; SQLite only enforces foreign keys after `PRAGMA foreign_keys = ON`.",
      "Soft delete keeps history and makes undo trivial, at the cost of a filter on every query."],
     [Q("Which statement deletes duplicates (same email) and keeps the oldest row?",
        ["`DELETE FROM users WHERE id IN (SELECT MIN(id) FROM users GROUP BY email)`",
         "`DELETE FROM users WHERE id NOT IN (SELECT MIN(id) FROM users GROUP BY email)`",
         "`DELETE DISTINCT FROM users`", "`DELETE FROM users GROUP BY email HAVING COUNT(*) > 1`"], 1,
        "Keep the MIN(id) of each group and delete everything else; the first option deletes the keepers."),
      Q("You run `DELETE FROM orders WHERE employee_id NOT IN (SELECT id FROM former_staff)` and nothing is deleted. Most likely cause?",
        ["former_staff.id contains a NULL", "NOT IN is not allowed in DELETE", "orders has no primary key", "DELETE needs a JOIN"], 0,
        "One NULL in the list makes every NOT IN comparison unknown; use NOT EXISTS or filter the NULL."),
      Q("In SQLite, departments has `ON DELETE CASCADE` on employees.dept_id, but deleting a department leaves its employees. Why?",
        ["CASCADE only works with DROP", "The employees table needs an index first",
         "Foreign keys are not enforced until `PRAGMA foreign_keys = ON` is run on the connection", "CASCADE requires a trigger"], 2,
        "SQLite parses foreign keys but enforces them only when the pragma is on, per connection."),
      Q("What is the main trade-off of soft deletes (`deleted_at` column) versus DELETE?",
        ["Soft deletes are irreversible", "Soft deletes free disk space faster",
         "Soft deletes cannot be indexed", "Easy undo and audit history, but every query must filter deleted rows and the table keeps growing"], 3,
        "Forgetting `WHERE deleted_at IS NULL` is the classic soft-delete bug; partial indexes help.")],
     ASSIGNMENTS[7]),

    ("CREATE / ALTER / DROP TABLE",
     "DDL defines structure: CREATE TABLE declares columns, types and constraints; ALTER TABLE changes an existing table; DROP TABLE removes it. "
     "Write DDL as versioned, repeatable migrations (IF NOT EXISTS / IF EXISTS) rather than one-off edits. "
     "In SQLite, ALTER is limited and some changes rewrite the whole table, so plan schemas up front.",
     ["SQLite uses type affinity: the declared type is a hint and any value can be stored unless the table is STRICT (3.37+).",
      "SQLite ALTER TABLE supports ADD COLUMN, RENAME TO, RENAME COLUMN (3.25+) and DROP COLUMN (3.35+); anything else needs the create-copy-drop-rename rebuild.",
      "`ADD COLUMN ... NOT NULL` requires a non-NULL DEFAULT, because existing rows need a value.",
      "`CREATE TABLE IF NOT EXISTS` and `DROP TABLE IF EXISTS` make migrations safe to re-run.",
      "SQLite and PostgreSQL run DDL inside transactions; MySQL commits implicitly on DDL, so a failed migration can be half-applied."],
     [Q("Why does `ALTER TABLE employees ADD COLUMN title TEXT NOT NULL` fail on a table that has rows?",
        ["TEXT cannot be NOT NULL", "Existing rows would have NULL in a NOT NULL column; add a DEFAULT",
         "ALTER TABLE cannot add columns in SQLite", "The table must be empty for any ALTER"], 1,
        "Give it `DEFAULT 'Staff'` so existing rows get a valid value."),
      Q("A migration runs `DROP TABLE legacy_staff;` and fails on a fresh database. What is the fix?",
        ["`DROP TABLE IF EXISTS legacy_staff;`", "`DELETE FROM legacy_staff;`", "Wrap it in a SELECT", "Use TRUNCATE"], 0,
        "IF EXISTS makes the drop a no-op when the table is missing, so the migration is idempotent."),
      Q("In a non-STRICT SQLite table, what happens when you insert 'abc' into an INTEGER column?",
        ["An error", "It is stored as 0", "It is stored as the text 'abc'", "It is stored as NULL"], 2,
        "Affinity tries to convert; when it cannot, SQLite keeps the text. STRICT tables reject it."),
      Q("Why is running DDL inside a transaction valuable in PostgreSQL and SQLite?",
        ["It makes DDL faster", "It locks fewer rows", "It is required for CREATE INDEX",
         "A failing step rolls back the whole migration instead of leaving a half-applied schema"], 3,
        "Transactional DDL means a migration is all-or-nothing; MySQL lacks this.")],
     ASSIGNMENTS[8]),

    ("Constraints",
     "Constraints are rules the database enforces on every write: PRIMARY KEY, NOT NULL, UNIQUE, CHECK, FOREIGN KEY and DEFAULT. "
     "They are the last line of defence when application validation is skipped or races, so put every business invariant you can in the schema. "
     "Checking them costs a little on each write (UNIQUE and PRIMARY KEY need an index), which is almost always worth it.",
     ["PRIMARY KEY = unique + not null (in SQLite only INTEGER PRIMARY KEY is guaranteed NOT NULL; other PK types allow NULL for legacy reasons, so add NOT NULL).",
      "UNIQUE allows several NULLs in SQLite and PostgreSQL, because NULL is not equal to NULL.",
      "A CHECK passes when its expression is NULL, so pair CHECK with NOT NULL if the value is required.",
      "Composite constraints: `UNIQUE (employee_id, skill)` enforces uniqueness of the pair.",
      "SQLite enforces FOREIGN KEY only with `PRAGMA foreign_keys = ON`.",
      "App-level 'check then insert' races under concurrency; a UNIQUE constraint does not."],
     [Q("Two requests sign up the same email at the same moment. The app checks 'email exists?' before inserting. What prevents the duplicate?",
        ["The app check", "A UNIQUE constraint on email", "An index on name", "Sorting by email"], 1,
        "Both requests can pass the check before either inserts; only the database constraint is atomic."),
      Q("`level INTEGER CHECK (level BETWEEN 1 AND 5)`: what happens when you insert NULL into level?",
        ["The insert is rejected", "level becomes 1", "The insert succeeds, because the CHECK is NULL, not false", "level becomes 0"], 2,
        "A CHECK constraint only fails when it is FALSE. Add NOT NULL to require a value."),
      Q("A UNIQUE column in SQLite gets three rows with NULL. What happens?",
        ["All three are accepted", "The second insert fails", "Only one NULL is kept", "NULLs are converted to ''"], 0,
        "NULLs are distinct from each other for UNIQUE purposes (PostgreSQL 15 adds NULLS NOT DISTINCT to change that)."),
      Q("Which constraint stops an employee row pointing at a department that does not exist?",
        ["CHECK (dept_id > 0)", "UNIQUE (dept_id)", "NOT NULL", "FOREIGN KEY (dept_id) REFERENCES departments(id), with enforcement on"], 3,
        "Only a foreign key checks another table; in SQLite remember the pragma.")],
     ASSIGNMENTS[9]),

    ("INNER JOIN",
     "An INNER JOIN combines rows from two tables where the ON condition is true and drops rows with no match on either side. "
     "Use it to look up related data (an employee's department name). Cardinality matters: joining a one-to-many relationship repeats the "
     "'one' side once per match. With an index on the join key, each lookup is O(log n); without one the engine may scan or build a temporary index.",
     ["`FROM employees AS e JOIN departments AS d ON d.id = e.dept_id`: JOIN means INNER JOIN.",
      "Rows whose join key is NULL never match, because NULL = anything is not true.",
      "For INNER joins, a condition in ON or in WHERE gives the same result; for outer joins it does not.",
      "Joining one-to-many multiplies rows; aggregating after the join can double count.",
      "Index the foreign key column (`employees.dept_id`) so joins and deletes on the parent stay fast."],
     [Q("Jay has dept_id NULL. In `employees JOIN departments ON d.id = e.dept_id`, Jay is...",
        ["Returned with a NULL department", "Dropped from the result", "Returned once per department", "An error"], 1,
        "NULL never equals anything, so Jay has no match and an INNER JOIN drops him."),
      Q("employees has 10 rows, orders has 8 rows all belonging to 3 employees. How many rows does `employees JOIN orders ON o.employee_id = e.id` return?",
        ["8", "10", "3", "80"], 0,
        "One row per matching (employee, order) pair: each order matches exactly one employee, so 8."),
      Q("You sum salaries after joining employees to orders. Why is the total too high?",
        ["SUM ignores NULLs", "The join is missing an index", "Each employee's salary repeats once per order", "SUM needs DISTINCT"], 2,
        "Fan-out: aggregate orders per employee first (subquery or CTE), then join."),
      Q("Which index best supports `SELECT ... FROM employees e JOIN departments d ON d.id = e.dept_id WHERE d.name = 'Sales'`?",
        ["An index on employees.salary", "An index on employees.name", "No index helps joins",
         "An index on employees.dept_id (departments.id is already the primary key)"], 3,
        "The engine finds Sales by name, then looks up employees by dept_id.")],
     ASSIGNMENTS[10]),

    ("LEFT / RIGHT / FULL JOIN",
     "Outer joins keep unmatched rows and fill the missing side with NULLs: LEFT keeps every left row, RIGHT every right row, FULL both. "
     "Use them when 'no match' is information you need, such as departments with no employees. "
     "The classic bug is filtering the right-hand table in WHERE, which throws away the NULL rows and quietly turns the LEFT JOIN back into an INNER JOIN.",
     ["Anti-join: `LEFT JOIN ... WHERE right.id IS NULL` finds rows with no match (or use NOT EXISTS).",
      "Put conditions on the optional table in ON, not in WHERE: `LEFT JOIN orders o ON o.employee_id = e.id AND o.amount > 1000`.",
      "Count the right side's key, not `*`: `COUNT(e.id)` gives 0 for an empty department.",
      "RIGHT JOIN is LEFT JOIN with the tables swapped; FULL OUTER JOIN keeps both sides. SQLite supports both since 3.39.",
      "Test for 'missing' with a column that is never NULL in real rows, such as the primary key."],
     [Q("Which query lists departments with no employees?",
        ["`SELECT d.name FROM departments d JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL`",
         "`SELECT d.name FROM departments d LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL`",
         "`SELECT d.name FROM departments d LEFT JOIN employees e ON e.dept_id = d.id WHERE e.dept_id = d.id`",
         "`SELECT d.name FROM departments d WHERE d.id NOT IN (SELECT dept_id FROM employees)`"], 1,
        "The anti-join keeps unmatched departments and selects them. The NOT IN version fails because Jay's dept_id is NULL."),
      Q("`FROM employees e LEFT JOIN orders o ON o.employee_id = e.id WHERE o.amount > 1000` returns no employees without orders. Why?",
        ["LEFT JOIN does not keep unmatched rows", "orders needs an index",
         "The WHERE condition is NULL for unmatched rows, so they are filtered out; move it into ON", "amount must be cast"], 2,
        "Unmatched rows have o.amount NULL; `NULL > 1000` is not true. In ON, the condition limits which orders match instead."),
      Q("Legal has no employees. What does `SELECT d.name, COUNT(*) FROM departments d LEFT JOIN employees e ON e.dept_id = d.id GROUP BY d.name` show for Legal?",
        ["1", "0", "NULL", "Legal is missing"], 0,
        "COUNT(*) counts the one NULL-filled row. COUNT(e.id) would give 0."),
      Q("When is FULL OUTER JOIN the right tool?",
        ["To speed up an INNER JOIN", "To remove duplicates", "When either table could be empty",
         "When you need unmatched rows from both sides, such as reconciling two lists"], 3,
        "FULL keeps orphans on both sides, which is what a reconciliation report needs.")],
     ASSIGNMENTS[11]),

    ("Self join",
     "A self join joins a table to itself using two aliases, so one row can be compared with another row of the same table. "
     "It is the tool for hierarchies stored as a parent pointer (employee to manager) and for pairwise comparisons. "
     "One level of the hierarchy per join; for arbitrary depth you need a recursive CTE (lesson 17).",
     ["Two aliases, two roles: `employees AS e JOIN employees AS m ON m.id = e.manager_id`.",
      "Use LEFT JOIN to keep people with no manager (their manager columns are NULL).",
      "Pairs without mirror duplicates or self-pairs: `ON a.id < b.id`.",
      "Classic interview: employees earning more than their manager, `WHERE e.salary > m.salary`.",
      "Index the parent pointer (manager_id) so 'who reports to X' is fast."],
     [Q("Which query lists every employee with their manager's name, including Ava who has none?",
        ["`FROM employees e JOIN employees m ON m.id = e.manager_id`", "`FROM employees e LEFT JOIN employees m ON m.id = e.manager_id`",
         "`FROM employees e, employees m`", "`FROM employees e LEFT JOIN employees m ON e.id = m.manager_id`"], 1,
        "LEFT JOIN keeps rows with NULL manager_id; the last option joins in the wrong direction (finds reports, not managers)."),
      Q("To list each pair of employees in the same department exactly once, which condition do you add?",
        ["`a.id <> b.id`", "`a.id = b.id`", "`a.id < b.id`", "`a.name <> b.name`"], 2,
        "`<>` gives both (A, B) and (B, A); `<` keeps one ordering and excludes self-pairs."),
      Q("Cara and her manager Ben both earn 120000. Does `WHERE e.salary > m.salary` return Cara?",
        ["No: equal is not strictly greater", "Yes", "Only if Ben has no manager", "It raises an error"], 0,
        "Strictly greater excludes ties; read the requirement carefully when ties exist."),
      Q("Why can a self join not find all of Ava's indirect reports at any depth?",
        ["Self joins are not allowed on primary keys", "Self joins only work with LEFT JOIN",
         "It would need an index", "Each join adds exactly one level; unknown depth needs a recursive CTE"], 3,
        "Three levels need three joins; for arbitrary depth, use WITH RECURSIVE.")],
     ASSIGNMENTS[12]),

    ("Aggregates",
     "Aggregate functions (COUNT, SUM, AVG, MIN, MAX) collapse many rows into one value. Without GROUP BY, the whole input is one group and you always get exactly one row. "
     "Their NULL rules are the source of most bugs: everything except COUNT(*) ignores NULLs, and SUM over zero rows is NULL, not 0.",
     ["COUNT(*) counts rows; COUNT(col) counts non-NULL values; COUNT(DISTINCT col) counts different non-NULL values.",
      "SUM/AVG/MIN/MAX ignore NULLs; over an empty input they return NULL. Wrap with COALESCE(..., 0); SQLite's TOTAL() returns 0.0.",
      "AVG in SQLite always returns a REAL, even over integers.",
      "An aggregate query with no GROUP BY returns one row even for an empty table.",
      "Standard SQL rejects bare columns next to aggregates; SQLite allows them (with MIN/MAX it takes the value from the extreme row), PostgreSQL errors."],
     [Q("manager_id has 2 NULLs among 10 rows. What are COUNT(*) and COUNT(manager_id)?",
        ["10 and 10", "8 and 10", "10 and 8", "8 and 8"], 2,
        "COUNT(*) counts rows; COUNT(column) skips NULLs."),
      Q("What does `SELECT SUM(salary) FROM employees WHERE dept_id = 4` return when Legal is empty?",
        ["A single row containing NULL", "A single row containing 0", "No rows", "An error"], 0,
        "One row (no GROUP BY) whose SUM over zero inputs is NULL; use COALESCE(SUM(salary), 0)."),
      Q("Salaries are 100, NULL, 200. What is AVG(salary)?",
        ["100", "150", "NULL", "300"], 1,
        "AVG ignores the NULL: (100 + 200) / 2 = 150. If NULL should count as 0, use AVG(COALESCE(salary, 0))."),
      Q("Why does PostgreSQL reject `SELECT name, MAX(salary) FROM employees`?",
        ["MAX needs DISTINCT", "name must be quoted", "MAX only works on integers",
         "name is neither aggregated nor grouped, so its value is ambiguous"], 3,
        "SQLite accepts it as an extension (returning the name from the max row); portable SQL uses ORDER BY ... LIMIT 1 or a window.")],
     ASSIGNMENTS[13]),

    ("GROUP BY",
     "GROUP BY splits rows into groups by one or more keys and runs the aggregates once per group, giving one output row per group. "
     "Use it for 'per X' questions: headcount per department, revenue per month. It costs a sort or hash over the input. "
     "Groups only exist for keys that appear in the data, so to report empty groups you must start from the table that lists every key and LEFT JOIN.",
     ["Every selected column must be grouped or aggregated (standard SQL; SQLite is lenient).",
      "Group by the key, not just the label: `GROUP BY d.id, d.name` stays correct if two departments share a name.",
      "All NULL keys form a single group.",
      "Empty groups: `FROM departments LEFT JOIN employees` + `COUNT(e.id)` + `COALESCE(SUM(...), 0)`.",
      "You can group by an expression: `GROUP BY strftime('%Y-%m', ordered_at)`."],
     [Q("`SELECT dept_id, COUNT(*) FROM employees GROUP BY dept_id` on our data returns how many rows?",
        ["3", "4", "5", "10"], 1,
        "Engineering, Sales, Marketing and one group for NULL (Jay). Legal has no rows, so no group."),
      Q("How do you make Legal appear with headcount 0?",
        ["Add `HAVING COUNT(*) >= 0`", "Use `GROUP BY dept_id WITH ZERO`",
         "Start FROM departments, LEFT JOIN employees, and COUNT(e.id)", "Use `COUNT(*) + 0`"], 2,
        "Groups come from rows that exist; departments supplies every key, the LEFT JOIN keeps Legal, and COUNT(e.id) counts 0 for it."),
      Q("Why prefer `GROUP BY d.id, d.name` over `GROUP BY d.name`?",
        ["Names may not be unique, so grouping by name could merge different departments", "It is required by SQLite",
         "It sorts the output", "It makes COUNT faster"], 0,
        "Group by the identity; include the label for display."),
      Q("What is the typical cost of GROUP BY on n rows without a helpful index?",
        ["O(1)", "O(log n)", "O(n^2)", "O(n log n) for a sort, or O(n) expected with a hash aggregate"], 3,
        "Engines either sort by the group key or hash it; an index on the key can deliver rows already grouped.")],
     ASSIGNMENTS[14]),

    ("HAVING",
     "HAVING filters groups after aggregation, the way WHERE filters rows before it. "
     "Use it whenever the condition depends on an aggregate: departments with at least two high earners, customers with more than five orders. "
     "Put every condition that does not need an aggregate in WHERE instead, so fewer rows reach the grouping step.",
     ["WHERE runs before GROUP BY (on rows); HAVING runs after (on groups).",
      "Aggregates are not allowed in WHERE: `WHERE COUNT(*) > 2` is an error.",
      "Row filter + group filter together: `WHERE salary >= 100000 GROUP BY dept_id HAVING COUNT(*) >= 2`.",
      "Find duplicates: `GROUP BY email HAVING COUNT(*) > 1`.",
      "HAVING without GROUP BY treats the whole table as one group."],
     [Q("Which query returns departments with an average salary over 100000?",
        ["`... WHERE AVG(salary) > 100000 GROUP BY dept_id`", "`... GROUP BY dept_id HAVING AVG(salary) > 100000`",
         "`... GROUP BY dept_id WHERE AVG(salary) > 100000`", "`... HAVING salary > 100000`"], 1,
        "Conditions on aggregates go in HAVING, after GROUP BY."),
      Q("'Departments with at least two employees earning 100000 or more.' Where does `salary >= 100000` go?",
        ["In HAVING", "In ORDER BY", "In WHERE, with COUNT(*) >= 2 in HAVING", "In the GROUP BY"], 2,
        "The salary test is per row (WHERE); the count test is per group (HAVING)."),
      Q("`... GROUP BY dept_id HAVING dept_id = 2` works but is not ideal. Why?",
        ["It filters after grouping every department; WHERE dept_id = 2 would discard rows before the work", "HAVING cannot use columns",
         "It returns the wrong rows", "It disables indexes on dept_id permanently"], 0,
        "Correct result, wasted work: non-aggregate filters belong in WHERE."),
      Q("Which query finds emails that appear more than once in users?",
        ["`SELECT DISTINCT email FROM users`", "`SELECT email FROM users WHERE COUNT(*) > 1`",
         "`SELECT email FROM users ORDER BY email`", "`SELECT email FROM users GROUP BY email HAVING COUNT(*) > 1`"], 3,
        "Group by the value and keep groups with more than one row.")],
     ASSIGNMENTS[15]),

    ("Subqueries",
     "A subquery is a query inside another: a scalar subquery returns one value, IN/EXISTS subqueries test membership, and a subquery in "
     "FROM acts as a temporary table. A correlated subquery refers to the outer row and is conceptually re-run for each row; optimizers often "
     "rewrite it as a join, but not always. Use them when a question has a natural 'compared with what?' step.",
     ["Scalar subquery: `WHERE salary > (SELECT AVG(salary) FROM employees)`; it must return at most one row.",
      "Correlated: `WHERE e.salary > (SELECT AVG(x.salary) FROM employees x WHERE x.dept_id = e.dept_id)`.",
      "EXISTS stops at the first match and is NULL-safe; NOT IN breaks if the subquery returns a NULL.",
      "A scalar subquery with no rows yields NULL; with several rows, PostgreSQL errors and SQLite silently uses the first.",
      "Derived table: `FROM (SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id) AS a` then join; often clearer as a CTE."],
     [Q("What does a correlated subquery reference that an ordinary one does not?",
        ["A column of the outer query's current row", "An index", "A CTE", "A window function"], 0,
        "That reference is why it is (conceptually) evaluated once per outer row."),
      Q("Which is the NULL-safe way to find departments with no employees?",
        ["`WHERE id NOT IN (SELECT dept_id FROM employees)`",
         "`WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id)`",
         "`WHERE id <> ALL (SELECT dept_id FROM employees)`", "`WHERE id NOT LIKE (SELECT dept_id FROM employees)`"], 1,
        "Jay's NULL dept_id makes NOT IN and <> ALL return no rows; NOT EXISTS ignores it."),
      Q("For an employee with dept_id NULL, what does `(SELECT AVG(x.salary) FROM employees x WHERE x.dept_id = e.dept_id)` return?",
        ["The company average", "0", "NULL, because `x.dept_id = NULL` matches no rows", "Jay's own salary"], 2,
        "No rows match, AVG of nothing is NULL, and `salary > NULL` is not true, so the row is excluded."),
      Q("A correlated subquery over 1 million rows is slow. What is the usual rewrite?",
        ["Add DISTINCT", "Use LIMIT", "Move it to ORDER BY",
         "Pre-aggregate once per group (CTE or derived table) and join, or use a window function"], 3,
        "Computing each department average once and joining is O(n) instead of potentially O(n^2).")],
     ASSIGNMENTS[16]),

    ("CTE (WITH)",
     "A common table expression (WITH name AS (...)) names a subquery so the main query can read like a series of steps. "
     "Use it to break complex logic into readable stages or to reuse one result several times. WITH RECURSIVE adds a second power: "
     "walking hierarchies and graphs of unknown depth, such as an org chart, from an anchor row outward.",
     ["`WITH a AS (...), b AS (SELECT ... FROM a) SELECT ... FROM b`: later CTEs can use earlier ones.",
      "Recursive CTE = anchor member UNION ALL recursive member that joins the CTE itself; it stops when an iteration adds no rows.",
      "UNION (instead of UNION ALL) removes duplicates and can stop cycles; or track a depth / path and cap it.",
      "Materialisation: PostgreSQL 12+ inlines CTEs by default, SQLite may inline or materialise; `AS MATERIALIZED` / `NOT MATERIALIZED` (SQLite 3.35+) let you choose.",
      "A CTE lives only for the statement that defines it; for reuse across queries, use a view."],
     [Q("What are the two parts of a recursive CTE?",
        ["A SELECT and a GROUP BY", "An anchor query and a recursive query that references the CTE, joined by UNION ALL",
         "Two CTEs with the same name", "A view and a trigger"], 1,
        "The anchor seeds the result; the recursive part runs repeatedly on the newly added rows until none are added."),
      Q("A recursive org-chart CTE never finishes. What is the most likely cause?",
        ["A cycle in manager_id (A manages B manages A)", "Missing ORDER BY", "Using UNION ALL with an index", "Too few rows"], 0,
        "With a cycle, every iteration adds rows. Guard with a depth limit or a path check, or use UNION."),
      Q("When is a CTE better than a nested subquery?",
        ["Always faster", "Never; they are identical in every way",
         "When the logic has several steps or one result is used more than once, for readability", "Only with window functions"], 2,
        "Performance is usually similar; the win is readability and reuse within the statement."),
      Q("In `WITH RECURSIVE tree AS (SELECT id, 0 AS depth FROM employees WHERE name = 'Ava' UNION ALL SELECT e.id, t.depth + 1 FROM employees e JOIN tree t ON e.manager_id = t.id) SELECT * FROM tree`, what depth does Cara get?",
        ["0", "1", "3", "2"], 3,
        "Ava is 0, Ben (reports to Ava) is 1, Cara (reports to Ben) is 2.")],
     ASSIGNMENTS[17]),

    ("Window functions",
     "A window function computes a value across a set of related rows (the window) without collapsing them, so you keep every row and gain "
     "ranks, running totals or neighbouring values. Use it for top-N per group, running totals, and period-over-period change. "
     "Windows run after WHERE/GROUP BY/HAVING, so you filter on their results in an outer query or CTE. Supported in SQLite since 3.25.",
     ["`fn() OVER (PARTITION BY key ORDER BY col)`: PARTITION BY restarts per group, ORDER BY orders within it.",
      "ROW_NUMBER gives 1,2,3,4; RANK gives 1,2,2,4; DENSE_RANK gives 1,2,2,3 on a tie.",
      "LAG(x) / LEAD(x) read the previous / next row; the first row's LAG is NULL.",
      "`SUM(x) OVER (ORDER BY d)` is a running total; the default frame is RANGE ... CURRENT ROW, so tied d values share one total. Use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` for strict row-by-row.",
      "You cannot use a window in WHERE: compute it in a CTE, then `WHERE rn <= 3`."],
     [Q("Salaries 150, 120, 120, 95 ordered descending. What does DENSE_RANK give 95?",
        ["4", "3", "2", "1"], 1,
        "DENSE_RANK does not leave gaps: 1, 2, 2, 3. RANK would give 4, ROW_NUMBER 4."),
      Q("Which query returns the top 2 earners per department?",
        ["`SELECT ... WHERE ROW_NUMBER() OVER (...) <= 2`",
         "`SELECT ... GROUP BY dept_id LIMIT 2`",
         "`WITH r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn FROM employees) SELECT * FROM r WHERE rn <= 2`",
         "`SELECT TOP 2 PER dept_id ...`"], 2,
        "Windows are computed after WHERE, so filter in an outer query. Use DENSE_RANK if ties should all be kept."),
      Q("What does `revenue - LAG(revenue) OVER (ORDER BY month)` return on the first month?",
        ["NULL", "0", "The first month's revenue", "An error"], 0,
        "LAG has no previous row, returns NULL, and anything minus NULL is NULL. `LAG(revenue, 1, 0)` supplies a default."),
      Q("Two orders share the same date and you compute `SUM(amount) OVER (ORDER BY ordered_at)`. What do those two rows show?",
        ["Each shows its own partial sum", "NULL", "An error", "The same running total, including both orders"], 3,
        "The default RANGE frame includes all peers with an equal ORDER BY value. Add a tie-breaker or use a ROWS frame.")],
     ASSIGNMENTS[18]),

    ("CASE / COALESCE",
     "CASE is SQL's if/else expression: it returns the result of the first WHEN that is true, else the ELSE value (or NULL without one). "
     "COALESCE returns its first non-NULL argument and is the standard way to supply defaults. Together they power bucketing, custom sort orders "
     "and conditional aggregation (pivots), all in one pass over the data.",
     ["Searched CASE checks conditions top to bottom and stops at the first true one: order the branches from most to least specific.",
      "No ELSE means NULL for rows that match nothing.",
      "`CASE x WHEN NULL THEN ...` never matches; use `CASE WHEN x IS NULL THEN ...`.",
      "Pivot with conditional aggregation: `SUM(CASE WHEN salary >= 120000 THEN 1 ELSE 0 END) AS senior` (or `COUNT(CASE WHEN ... THEN 1 END)`).",
      "`COALESCE(d.name, 'Unassigned')` for display; `x / NULLIF(y, 0)` to avoid division by zero.",
      "Custom order: `ORDER BY CASE status WHEN 'urgent' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END`."],
     [Q("`CASE WHEN salary >= 90000 THEN 'Mid' WHEN salary >= 120000 THEN 'Senior' ELSE 'Junior' END`: what does a 150000 salary get?",
        ["'Senior'", "'Mid'", "'Junior'", "NULL"], 1,
        "The first true branch wins; 150000 >= 90000 is true, so Senior is never reached. Order branches from the highest threshold down."),
      Q("What does `COALESCE(NULL, NULL, 'x', 'y')` return?",
        ["NULL", "'y'", "'x'", "An error"], 2,
        "COALESCE returns the first non-NULL argument."),
      Q("How do you count Senior, Mid and Junior employees per department as three columns in one query?",
        ["Conditional aggregation: SUM(CASE WHEN ... THEN 1 ELSE 0 END) per band, GROUP BY department",
         "Three separate queries joined with UNION", "GROUP BY band", "A window function per band"], 0,
        "One pass, one row per department, one column per band: a pivot."),
      Q("`SELECT revenue / prev_revenue` fails or misbehaves when prev_revenue is 0. Safest fix?",
        ["Add WHERE revenue > 0", "Use CAST", "Wrap it in COALESCE", "`revenue * 1.0 / NULLIF(prev_revenue, 0)`"], 3,
        "NULLIF turns 0 into NULL so the division yields NULL instead of an error (or SQLite's silent NULL); `* 1.0` avoids integer division.")],
     ASSIGNMENTS[19]),

    ("Indexes and transactions",
     "An index is a sorted B-tree over one or more columns that lets the engine find rows in O(log n) instead of scanning the table; every "
     "index also slows writes and uses space. A transaction groups statements into one atomic unit: either all of them commit or none do. "
     "Use indexes for the columns you filter, join and sort on, and transactions for any change that must not be half-applied.",
     ["Composite index (dept_id, salary) serves `WHERE dept_id = ?`, `WHERE dept_id = ? AND salary > ?`, and `ORDER BY salary` within a dept, but not `WHERE salary > ?` alone (leftmost prefix rule).",
      "A covering index contains every column the query needs, so the table is never read.",
      "Check with `EXPLAIN QUERY PLAN`: SEARCH ... USING INDEX is good, SCAN is a full table scan.",
      "ACID: atomicity (all or nothing), consistency (constraints hold), isolation (concurrent transactions do not see half-done work), durability (committed survives a crash).",
      "`BEGIN; ... COMMIT;` or `ROLLBACK;`. SQLite allows one writer at a time; WAL mode lets readers proceed during a write.",
      "Isolation levels trade anomalies (dirty, non-repeatable, phantom reads, write skew) for concurrency; PostgreSQL defaults to READ COMMITTED, SQLite is serializable."],
     [Q("With an index on (dept_id, salary), which query can NOT use it efficiently?",
        ["`WHERE dept_id = 2`", "`WHERE dept_id = 2 AND salary > 100000`", "`WHERE salary > 100000`",
         "`WHERE dept_id = 2 ORDER BY salary`"], 2,
        "B-tree composite indexes are sorted by dept_id first; salary alone is not a leftmost prefix."),
      Q("A transfer debits one account and credits another. The server crashes between the two UPDATEs inside BEGIN ... COMMIT. After restart?",
        ["Neither change is applied", "Only the debit is applied", "Only the credit is applied", "Both are applied"], 0,
        "Atomicity: an uncommitted transaction is rolled back during recovery."),
      Q("Why not index every column?",
        ["Indexes make SELECT slower", "Each index costs storage and must be updated on every INSERT, UPDATE and DELETE",
         "SQLite allows only one index per table", "Indexes disable transactions"], 1,
        "Indexes are a read/write trade-off; low-selectivity columns (e.g. a boolean) rarely help reads anyway."),
      Q("EXPLAIN QUERY PLAN shows `SCAN employees` for `WHERE lower(name) = 'ava'` despite an index on name. Why?",
        ["The table is too small", "Indexes do not work on TEXT", "The index is corrupt",
         "The function call hides the column from the index; use an expression index on lower(name) or compare the bare column"], 3,
        "The index stores name, not lower(name). SQLite supports indexes on expressions.")],
     ASSIGNMENTS[20]),
]

TITLES = ["SELECT / FROM", "WHERE", "ORDER BY / LIMIT", "DISTINCT", "INSERT", "UPDATE", "DELETE", "CREATE / ALTER / DROP TABLE",
          "Constraints", "INNER JOIN", "LEFT / RIGHT / FULL JOIN", "Self join", "Aggregates", "GROUP BY", "HAVING", "Subqueries",
          "CTE (WITH)", "Window functions", "CASE / COALESCE", "Indexes and transactions"]
assert [l[0] for l in LESSONS] == TITLES
assert len(PROBLEMS) == 20

lessons_out = []
for i, (title, summary, keypoints, quiz, assignment) in enumerate(LESSONS, start=1):
    assert 4 <= len(keypoints) <= 6, title
    assert len(quiz) == 4, title
    for q in quiz:
        assert len(set(q["options"])) == len(q["options"]) and 0 <= q["answer"] < len(q["options"]), q["q"]
    lessons_out.append({
        "id": f"sql-{i:02d}", "title": title, "summary": summary, "keyPoints": keypoints, "quiz": quiz,
        "assignment": assignment, "problem": PROBLEMS[i - 1]["id"],
    })

(ROOT / "content/lessons").mkdir(parents=True, exist_ok=True)
(ROOT / "content/problems").mkdir(parents=True, exist_ok=True)
(ROOT / "content/lessons/sql.json").write_text(json.dumps(lessons_out, indent=2, ensure_ascii=False) + "\n")
(ROOT / "content/problems/sql.json").write_text(json.dumps(PROBLEMS, indent=2, ensure_ascii=False) + "\n")
print(f"wrote {len(lessons_out)} lessons and {len(PROBLEMS)} problems")
for p in PROBLEMS:
    print(f"  {p['id']:<40} {p['difficulty']:<6} {len(p['tests'])} tests  {p['title']}")
