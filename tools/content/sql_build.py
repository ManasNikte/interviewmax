"""python3 tools/content/sql_build.py

Builds content/lessons/sql.json and content/problems/sql.json for the SQL course.
Every `expected` value is computed by running the reference solution with sqlite3 using the same
statement splitter as tools/validate.py, then a few results are asserted against hand-computed values.
The script also fails if any starter already produces the expected rows of any test.
"""
import json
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


def A(title, brief, deliverables, rubric):
    return {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}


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
     A("Write a read-only report by hand",
       "Using the course schema, write three SELECT queries: a directory (name, hire date, generated email), a payroll view "
       "(name, salary, monthly pay as `salary / 12.0`), and a query that returns each employee's name next to the literal text 'active'. "
       "For each, write down the logical evaluation order of its clauses and predict the first two rows before running it. "
       "Then run them and explain any surprise (integer versus real division is a common one).",
       ["Three queries with aliases on every computed column", "Predicted versus actual output for each",
        "One paragraph on integer division: `salary / 12` versus `salary / 12.0`"],
       ["Every computed column has a meaningful alias", "No query uses SELECT *",
        "You can explain why an alias cannot be used in WHERE in standard SQL"])),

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
     A("Hunt the NULL bugs",
       "Write WHERE clauses for four requests against the employees table: people outside Engineering, people without a manager, "
       "people hired in 2022, and people in Sales or Marketing earning over 100000. For each, write the naive version first, "
       "then add a row to the data that makes the naive version wrong, and fix it. Explain each failure in one sentence.",
       ["Four naive queries and four corrected queries", "One INSERT per pair that exposes the bug", "A one-line explanation per bug"],
       ["At least one bug is caused by NULL and three-valued logic", "Mixed AND/OR conditions are parenthesised",
        "The 2022 filter is a range on the bare column, not a function call"])),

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
     A("Design a leaderboard page",
       "You are building a 'top earners' admin page that shows 20 employees per page, highest salary first. Write the query for "
       "page 1 and page 3 with OFFSET, then rewrite page 3 using keyset pagination. Insert three employees with identical salaries "
       "and show how a missing tie-breaker can make a row appear on two pages. Recommend an index for the keyset version.",
       ["OFFSET queries for pages 1 and 3", "Keyset version of page 3 with the values it needs from page 2",
        "A tie scenario that breaks the naive version", "The index you would create, and why"],
       ["Every ORDER BY ends in a unique column", "The keyset query has no OFFSET",
        "You can state the cost difference between OFFSET and keyset pagination"])),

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
     A("Second, third, Nth",
       "Write a query returning the Nth highest distinct salary for N = 2, then generalise it so N comes from a parameter. "
       "Solve it three ways: DISTINCT with LIMIT/OFFSET, a correlated COUNT(DISTINCT) subquery, and DENSE_RANK (preview of lesson 18). "
       "Test each one with a tie at the top, with a single employee, and with all salaries equal.",
       ["Three working queries", "A table of results for the three edge cases",
        "A short note on which version you would ship and why"],
       ["Every version returns NULL (one row) when the Nth salary does not exist", "Ties at the top are handled",
        "You can explain the cost of each approach"])),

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
     A("Seed a new department",
       "Create the data for a new 'Platform' department: insert the department, then three employees reporting to Ben, using subqueries "
       "to find every id you need. Write it once as three single-row INSERTs and once as a single multi-row INSERT. Then make the "
       "script safe to run twice using `INSERT OR IGNORE` or `ON CONFLICT`, and explain what happens on the second run.",
       ["The seed script in both forms", "An idempotent version", "A short note on what each run changes"],
       ["No id is hard-coded except the new employee ids", "Every INSERT lists its columns",
        "Running the idempotent script twice leaves the same data"])),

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
     A("Run a safe salary adjustment",
       "Finance wants: everyone in Sales below the company median gets +5000, and Marketing gets +3%. Write each change as a SELECT "
       "preview, then as an UPDATE, all inside one transaction. Show the before and after salaries, and write the ROLLBACK you would "
       "run if the preview counts look wrong. Explain how you computed the median in SQLite.",
       ["Preview SELECTs with expected row counts", "The two UPDATE statements inside BEGIN ... COMMIT",
        "A before/after table", "The rollback plan"],
       ["Each UPDATE has a WHERE you previewed", "Department ids are looked up by name",
        "Salaries stay integers"])),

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
     A("Clean up a messy import",
       "Insert ten duplicate rows into employees (some exact copies, some with the same name but a different hire date). Write the "
       "query that lists duplicate groups, then the DELETE that keeps the lowest id per group, preview it, and run it in a transaction. "
       "Finally, redo the cleanup with `ROW_NUMBER() OVER (PARTITION BY ...)` and compare.",
       ["The duplicate-finding query and its output", "The DELETE plus its preview", "The ROW_NUMBER version"],
       ["People with the same name but a different hire date survive", "The DELETE ran inside a transaction",
        "Both versions delete exactly the same rows"])),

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
     A("Write a reversible migration",
       "Write migration 002 for the course schema: create `projects`, add `title` to employees, and rename `hired_at` to `start_date`. "
       "Write the matching down-migration that undoes it. Make both idempotent where SQLite allows, and run up, down, up to prove it.",
       ["The up-migration script", "The down-migration script", "Output of running up, down, up"],
       ["Both scripts run inside a transaction", "Re-running the up-migration does not fail",
        "You explain which SQLite ALTER operations you could not express directly"])),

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
     A("Design the rules into the schema",
       "Design a `time_off` table: employee, start date, end date, type (vacation, sick, parental), and status. Write every rule you can as a "
       "constraint: required fields, allowed types, end on or after start, and no two requests for the same employee starting on the same day. "
       "Then write five INSERTs that each break exactly one rule and show the error each one gets.",
       ["CREATE TABLE with all constraints", "Five failing INSERTs and their errors", "A list of rules you could NOT express as constraints"],
       ["Every required column is NOT NULL", "CHECKs are paired with NOT NULL where needed",
        "Foreign keys are enforced in your test session"])),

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
     A("Explain a join by drawing it",
       "Take the employees and departments tables and, by hand, draw the result of an INNER JOIN on dept_id: list each output row and "
       "cross out the rows that disappear. Then add orders and predict the row count of employees JOIN orders before running it. "
       "Finally write the correct query for 'total order amount per department name'.",
       ["Hand-drawn join result", "Predicted versus actual row counts", "The per-department revenue query"],
       ["You identified every row the INNER JOIN drops and why", "Your revenue query does not double count",
        "Every column reference is qualified with a table alias"])),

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
     A("Reconcile two systems",
       "HR exports a list of employees and payroll exports a list of who got paid. Model them as two tables with an overlapping, "
       "imperfect set of employee ids. Write one query that shows: people in both, people only in HR, and people only in payroll, "
       "with a status column. Do it with FULL OUTER JOIN, then again with LEFT JOIN + UNION ALL for databases without FULL JOIN.",
       ["Both tables with sample data", "The FULL OUTER JOIN version", "The LEFT JOIN + UNION ALL version", "The result of each"],
       ["Both versions return the same rows", "Status is computed with CASE on which side is NULL",
        "No filter on the optional side sits in WHERE by mistake"])),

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
     A("Map the org chart by hand",
       "Draw the org chart of the course dataset from manager_id. Then write queries for: each employee with their manager and skip-level "
       "manager (two self joins), managers with their number of direct reports, and pairs of colleagues in the same department hired within a year of each other.",
       ["The drawn org chart", "Three queries with their output", "A note on which joins must be LEFT and why"],
       ["Ava and Jay still appear in the manager query", "Colleague pairs are not duplicated", "Aliases make each role clear"])),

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
     A("Build a KPI tile row",
       "Write one query that returns, for the whole company: headcount, how many have a manager, number of departments covered, "
       "total payroll, average salary rounded to the nearest 100, and the newest hire date. Run it on the full table and on an empty copy "
       "of employees, and make every value sensible in both cases.",
       ["The KPI query", "Output on the real and empty tables", "Notes on each NULL you had to handle"],
       ["Counts use the right COUNT form", "The empty-table run returns one row with 0 counts",
        "You know why AVG returns a REAL"])),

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
     A("Department scorecard",
       "Produce a scorecard with one row per department, including empty ones: headcount, payroll, average salary, earliest hire date, "
       "and number of managers in the department. Then produce the same per hire year. Explain every place where an empty group "
       "would have shown NULL and how you handled it.",
       ["Per-department scorecard query and output", "Per-hire-year query and output", "A list of NULL edge cases handled"],
       ["Legal appears with zeros", "Grouping uses ids, not only names", "No bare, ungrouped columns"])),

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
     A("Write the WHERE versus HAVING decision table",
       "For six business questions about the dataset (e.g. 'managers with three or more reports', 'months with revenue over 3000', "
       "'departments where everyone was hired after 2020'), decide for each condition whether it belongs in WHERE or HAVING, then "
       "write and run the query. For one of them, write a version with the condition in the wrong clause and explain what changes.",
       ["A table: question, WHERE part, HAVING part", "Six working queries", "One deliberately wrong version with explanation"],
       ["No aggregate appears in WHERE", "No plain row filter sits in HAVING without reason",
        "'Everyone hired after 2020' is expressed with MIN(hired_at) in HAVING"])),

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
     A("Three ways to the same answer",
       "Answer 'employees paid above their department average' three ways: a correlated subquery, a derived table joined back, and "
       "AVG() OVER (PARTITION BY dept_id). Confirm all three return the same rows, then run EXPLAIN QUERY PLAN on each and describe "
       "how SQLite executes them.",
       ["Three queries", "Proof they return the same rows", "EXPLAIN QUERY PLAN output with a two-line reading of each"],
       ["Employees with no department are excluded in every version", "You can say which version you would ship and why",
        "You can name the NULL trap in NOT IN"])),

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
     A("Refactor a monster query",
       "Write a single query that, per department, shows payroll, the top earner, and the payroll's share of the company total. First "
       "write it with nested subqueries, then refactor it into named CTEs (one per step). Finally, add a recursive CTE that prints Ava's "
       "org chart with indentation (`substr('        ', 1, depth * 2) || name`).",
       ["The nested version", "The CTE version", "The indented org chart"],
       ["Both versions return identical rows", "Each CTE has a name that says what it holds",
        "The recursive CTE has a safeguard against cycles"])),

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
     A("Build a sales analytics view",
       "Using orders, produce: each order with the employee's running total and rank within their month; monthly revenue with "
       "month-over-month change and percent change; and the top 2 orders per employee. Explain where you used ROWS versus the default frame and why.",
       ["Three queries with outputs", "Percent change computed safely (NULLIF to avoid dividing by zero)", "A note on frame choices"],
       ["Filtering on a window result happens in an outer query", "Ties are handled deliberately",
        "The first month's change is NULL, not 0, unless you chose a default on purpose"])),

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
     A("Build a compensation report",
       "Write one query that returns, per department (with 'Unassigned' for people without one): headcount per salary band as columns, "
       "the share of senior staff as a percentage, and a 'risk' label from CASE (e.g. 'thin' if headcount < 3). Sort departments by a "
       "custom order you define with CASE. Hand-compute the Engineering row before running the query.",
       ["The query", "Your hand-computed Engineering row versus the actual one", "A note on every NULL the query had to handle"],
       ["Band thresholds are inclusive and exclusive exactly as specified", "No division by zero is possible",
        "CASE branches are ordered from most to least specific"])),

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
     A("Tune and protect a workload",
       "Take three slow-looking queries on the dataset (filter by department and salary, find reports of a manager, monthly revenue). "
       "Run EXPLAIN QUERY PLAN before and after adding the indexes you choose, and justify each index. Then write a payroll-change script "
       "that moves two employees between departments atomically and a second script that deliberately fails halfway, showing the rollback.",
       ["Before and after query plans", "Your CREATE INDEX statements with one-line justifications", "The atomic script and the failing script with outputs"],
       ["Every index matches a real query predicate", "The failing script leaves the data unchanged",
        "You can explain the leftmost-prefix rule with your own index"])),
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
