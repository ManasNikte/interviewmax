"""Python test harness: the same file runs in the browser (Pyodide worker) and in tools/validate.py.
run(problem_json, code, tests_json) -> JSON list of {ok, got, expected, error, ms, stdout}.
Comparison rules mirror harness.js: exact | unordered | nested-unordered | float."""
import io
import json
import math
import sys
import time
import traceback


def canon(x):
    if x is None:
        return None
    if isinstance(x, bool):
        return x
    if isinstance(x, float):
        if x == 0:
            return 0
        if x.is_integer():
            return int(x)
        return x
    if isinstance(x, int):
        return x
    if isinstance(x, (list, tuple)):
        return [canon(v) for v in x]
    if isinstance(x, (set, frozenset)):
        return [canon(v) for v in x]
    if isinstance(x, dict):
        return {str(k): canon(v) for k, v in sorted(x.items(), key=lambda kv: str(kv[0]))}
    return x


def _key(x):
    return json.dumps(x, sort_keys=True, separators=(",", ":"))


def _sort_deep(x, inner=False):
    if not isinstance(x, list):
        return x
    y = [_sort_deep(v, True) if inner else v for v in x]
    return sorted(y, key=_key)


def _deep_eq(a, b, tol):
    num = (int, float)
    if isinstance(a, num) and isinstance(b, num) and not isinstance(a, bool) and not isinstance(b, bool):
        return abs(a - b) <= tol * max(1, abs(b)) if tol else a == b
    if isinstance(a, list) or isinstance(b, list):
        return isinstance(a, list) and isinstance(b, list) and len(a) == len(b) and all(_deep_eq(p, q, tol) for p, q in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_deep_eq(a[k], b[k], tol) for k in a)
    if isinstance(a, bool) != isinstance(b, bool):
        return False
    return a == b


def equal(a, b, mode="exact", tol=1e-6):
    a, b = canon(a), canon(b)
    if mode == "unordered" and isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and (sorted(map(_key, a)) == sorted(map(_key, b)) or _deep_eq(_sort_deep(a), _sort_deep(b), tol))
    if mode == "nested-unordered":
        return _deep_eq(_sort_deep(a, True), _sort_deep(b, True), tol)
    return _deep_eq(a, b, tol if mode == "float" else 0)


def run(problem_json, code, tests_json):
    problem = json.loads(problem_json)
    tests = json.loads(tests_json)
    out_buf = io.StringIO()
    old = sys.stdout
    sys.stdout = out_buf
    results = []
    try:
        ns = {"__name__": "solution"}
        try:
            exec(compile(code, "solution.py", "exec"), ns)
        except BaseException as e:  # syntax, top-level error, or sys.exit(): every test fails with it
            msg = "".join(traceback.format_exception_only(type(e), e)).strip()
            return json.dumps([{"ok": False, "error": msg, "expected": t.get("expected")} for t in tests])
        kind = problem.get("kind", "function")
        name = problem["class"]["python"] if kind == "class" else problem["function"]["python"]
        target = ns.get(name)
        if target is None:
            return json.dumps([{"ok": False, "error": f"Define {name} in your code.", "expected": t.get("expected")} for t in tests])
        for t in tests:
            t0 = time.perf_counter()
            try:
                if kind == "class":
                    ops = json.loads(json.dumps(t["ops"]))
                    inst = target(*ops[0][1:])
                    got = [None]
                    for op in ops[1:]:
                        m = getattr(inst, op[0], None)
                        if not callable(m):
                            raise AttributeError(f"{name} has no method {op[0]}()")
                        got.append(m(*op[1:]))
                else:
                    got = target(*json.loads(json.dumps(t["args"])))
                got = canon(got)
                ok = equal(got, t["expected"], problem.get("compare", "exact"))
                results.append({"ok": bool(ok), "got": got, "expected": t["expected"], "ms": round((time.perf_counter() - t0) * 1000, 2)})
            except BaseException as e:  # includes SystemExit / KeyboardInterrupt raised by the learner's code
                tb = traceback.format_exc().strip().splitlines()
                results.append({"ok": False, "error": tb[-1] if tb else str(e), "expected": t.get("expected"), "ms": 0})
    finally:
        sys.stdout = old
    for r in results:
        r["stdout"] = ""
    if results:
        results[0]["stdout"] = out_buf.getvalue()[-4000:]
    try:
        return json.dumps(results, allow_nan=False)
    except (TypeError, ValueError):  # unserialisable or NaN/Infinity results: show them as text
        for r in results:
            try:
                json.dumps(r.get("got"), allow_nan=False)
            except (TypeError, ValueError):
                r["got"] = repr(r.get("got"))
        return json.dumps(results, allow_nan=False)


if __name__ == "__main__":  # quick self-test
    p = json.dumps({"kind": "function", "function": {"python": "add"}})
    print(run(p, "def add(a, b):\n    return a + b\n", json.dumps([{"args": [1, 2], "expected": 3}])))
