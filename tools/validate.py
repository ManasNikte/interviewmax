"""python3 tools/validate.py [course]   Run every Python reference solution (and compile every starter) with the
browser's own harness.py, and every SQL solution against its setup with sqlite3 (sql.js is SQLite too)."""
import json, sqlite3, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "assets/js/runner"))
import harness  # noqa: E402

only = sys.argv[1] if len(sys.argv) > 1 else None
errors = checked = 0


def err(w, m):
    global errors
    errors += 1
    print(f"✗ {w}: {m}")


def sql_rows(setup, extra, query):
    db = sqlite3.connect(":memory:")
    db.executescript(setup + "\n" + (extra or ""))
    cur = None
    for stmt in split_sql(query):
        cur = db.execute(stmt)
    rows = cur.fetchall() if cur and cur.description else []
    cols = [d[0] for d in cur.description] if cur and cur.description else []
    return cols, [list(r) for r in rows]


def split_sql(q):
    out, buf, quote = [], "", None
    for ch in q:
        if quote:
            buf += ch
            if ch == quote:
                quote = None
        elif ch in "'\"":
            quote = ch; buf += ch
        elif ch == ";":
            if buf.strip(): out.append(buf.strip())
            buf = ""
        else:
            buf += ch
    if buf.strip(): out.append(buf.strip())
    return out


def rows_equal(got, want, ordered):
    def norm(rows):
        return [[round(v, 6) if isinstance(v, float) else v for v in r] for r in rows]
    g, w = norm(got), norm(want)
    if len(g) != len(w) or any(len(r) != len(w[0]) for r in g):
        return False
    if ordered:
        return all(harness._deep_eq(a, b, 1e-6) for a, b in zip(g, w))
    k = lambda r: json.dumps(r)
    return sorted(map(k, g)) == sorted(map(k, w))


for c in ["dsa", "sysdesign", "sql", "apis", "micro", "ai", "prod"]:
    if only and c != only:
        continue
    pf = ROOT / f"content/problems/{c}.json"
    if not pf.exists():
        err(c, "missing problems file"); continue
    for p in json.loads(pf.read_text()):
        w = f"{c}/{p['id']}"; checked += 1
        if p.get("kind") == "sql":
            for i, t in enumerate(p.get("tests", [])):
                try:
                    cols, rows = sql_rows(p["setup"], t.get("setup"), p["solution"]["sql"])
                except Exception as e:
                    err(w, f"SQL solution errors on test {i + 1}: {e}"); continue
                exp = t.get("expected", {})
                if not rows_equal(rows, exp.get("rows", []), p.get("ordered", False)):
                    err(w, f"SQL solution fails test {i + 1}: got {rows} expected {exp.get('rows')}")
                if exp.get("columns") and len(exp["columns"]) != len(cols):
                    err(w, f"test {i + 1}: expected {len(exp['columns'])} columns, solution returns {len(cols)}")
            try:
                sql_rows(p["setup"], None, p["starter"]["sql"])
            except Exception as e:
                err(w, f"SQL starter errors: {e}")
            continue
        try:
            compile(p["starter"]["python"], "starter.py", "exec")
        except SyntaxError as e:
            err(w, f"starter.python has a syntax error: {e}")
        res = json.loads(harness.run(json.dumps(p), p["solution"]["python"], json.dumps(p["tests"])))
        for i, r in enumerate(res):
            if not r["ok"]:
                err(w, f"Python solution fails test {i + 1}: {r.get('error') or ('got ' + json.dumps(r.get('got')) + ' expected ' + json.dumps(r.get('expected')))}")
print(f"{'✗' if errors else '✓'} {checked} problems checked, {errors} errors")
sys.exit(1 if errors else 0)
