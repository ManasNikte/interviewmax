"""Build content for the `apis` course (APIs: 20 concepts).

    python3 tools/content/apis_build.py

Writes content/lessons/apis.json and content/problems/apis.json. Test `expected` values are computed by running the
Python reference solution through the browser's own harness, and the script refuses to write if any starter passes
every test. JavaScript solutions are then checked by `node tools/validate.mjs apis`.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "assets/js/runner"))
import harness  # noqa: E402

PROBLEMS = []


def show(x):
    return json.dumps(x, separators=(", ", ": "))


def problem(num, slug, title, difficulty, statement, *, fn=None, cls=None, params=None, js, py, tests,
            constraints=(), hints=(), compare="exact", starter_js=None, starter_py=None, explain=()):
    """tests: list of args lists (function) or ops lists (class); the first 1-2 are samples unless marked."""
    pid = f"apis-{num:02d}-{slug}"
    p = {"id": pid, "lesson": f"apis-{num:02d}", "title": title, "difficulty": difficulty}
    if cls:
        p["kind"] = "class"
        p["class"] = {"javascript": cls, "python": cls}
    else:
        p["kind"] = "function"
        p["function"] = {"javascript": fn[0], "python": fn[1]}
        p["params"] = params
    p["statement"] = statement.strip()
    p["constraints"] = list(constraints)
    p["hints"] = list(hints)
    if starter_js is None:
        starter_js = f"function {fn[0]}({', '.join(params)}) {{\n  // your code\n}}\n"
    if starter_py is None:
        starter_py = f"def {fn[1]}({', '.join(params)}):\n    # your code\n    pass\n"
    p["starter"] = {"javascript": starter_js, "python": starter_py}
    p["solution"] = {"javascript": js.strip() + "\n", "python": py.strip() + "\n"}
    p["compare"] = compare
    built = []
    for i, t in enumerate(tests):
        sample = t.get("sample", False) if isinstance(t, dict) else i < 2
        body = t["t"] if isinstance(t, dict) else t
        built.append({("ops" if cls else "args"): body, "sample": sample})
    # compute expected with the Python reference solution
    res = json.loads(harness.run(json.dumps(p), p["solution"]["python"],
                                 json.dumps([{k: v for k, v in t.items() if k != "sample"} | {"expected": None} for t in built])))
    for t, r in zip(built, res):
        if "error" in r:
            raise SystemExit(f"{pid}: reference raised {r['error']} on {t}")
        t["expected"] = r["got"]
    p["tests"] = [{k: t[k] for k in (("ops" if cls else "args"), "expected", "sample")} for t in built]
    # starter must fail at least one test
    sres = json.loads(harness.run(json.dumps(p), starter_py, json.dumps(p["tests"])))
    if all(r["ok"] for r in sres):
        raise SystemExit(f"{pid}: python starter passes every test")
    # examples from sample tests
    ex = []
    for i, t in enumerate(x for x in p["tests"] if x["sample"]):
        if cls:
            inp = " → ".join(f"{op[0]}({', '.join(show(a) for a in op[1:])})" for op in t["ops"])
        else:
            inp = ", ".join(f"{n} = {show(a)}" for n, a in zip(params, t["args"]))
        e = {"input": inp, "output": show(t["expected"])}
        if i < len(explain) and explain[i]:
            e["explain"] = explain[i]
        ex.append(e)
    p["examples"] = ex
    n = len(p["tests"])
    ns = sum(1 for t in p["tests"] if t["sample"])
    assert 6 <= n <= 12 and 1 <= ns <= 3, (pid, n, ns)
    order = ["id", "lesson", "title", "difficulty", "kind", "function", "class", "params", "statement", "examples",
             "constraints", "hints", "starter", "solution", "compare", "tests"]
    PROBLEMS.append({k: p[k] for k in order if k in p})
    return pid


# ---------------------------------------------------------------------------------------------------------------
# 01 What an API is
problem(1, "contract-check", "Validate a request against its contract", "Easy", """
An API is a contract: the server promises a behaviour if the client sends a request of an agreed shape. Before any business logic runs, a good server checks the request against that contract and reports **every** violation at once, so the client can fix them in one round trip.

Write `validateRequest(contract, request)` returning a list of error strings, in this order:

- `method: expected <METHOD>` if `request.method` (compared case-insensitively) differs from `contract.method` (always uppercase).
- `path: expected <path>` if `request.path` is not exactly `contract.path`.
- `missing: <field>` for each name in `contract.required` (in that order) that is not a key of `request.body`.
- `type: <field> should be <type>` for each entry of `contract.types` (in key order) whose field is present in the body but has the wrong type. Types are `string`, `number` (any JSON number, not a boolean), `boolean`, `array`, `object` (a JSON object, not an array or null).

`request.body` may be `null` (treat it as `{}`); `required` and `types` may be absent. Return `[]` if the request conforms.
""", fn=("validateRequest", "validate_request"), params=["contract", "request"],
    constraints=["Field names are plain ASCII strings", "The body is a JSON object or null"],
    hints=["Do the four checks in order and append to one list; never stop at the first error.",
           "In Python, `True` is an `int`: exclude booleans explicitly from `number`."],
    js=r"""
function validateRequest(contract, request) {
  const errs = [];
  const isType = (v, t) => {
    if (t === "string") return typeof v === "string";
    if (t === "number") return typeof v === "number";
    if (t === "boolean") return typeof v === "boolean";
    if (t === "array") return Array.isArray(v);
    if (t === "object") return v !== null && typeof v === "object" && !Array.isArray(v);
    return false;
  };
  if (String(request.method).toUpperCase() !== contract.method) errs.push(`method: expected ${contract.method}`);
  if (request.path !== contract.path) errs.push(`path: expected ${contract.path}`);
  const body = request.body || {};
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k);
  for (const f of contract.required || []) if (!has(f)) errs.push(`missing: ${f}`);
  for (const [f, t] of Object.entries(contract.types || {})) if (has(f) && !isType(body[f], t)) errs.push(`type: ${f} should be ${t}`);
  return errs;
}
""", py=r"""
def validate_request(contract, request):
    def is_type(v, t):
        if t == "string":
            return isinstance(v, str)
        if t == "number":
            return isinstance(v, (int, float)) and not isinstance(v, bool)
        if t == "boolean":
            return isinstance(v, bool)
        if t == "array":
            return isinstance(v, list)
        if t == "object":
            return isinstance(v, dict)
        return False

    errs = []
    if str(request["method"]).upper() != contract["method"]:
        errs.append(f"method: expected {contract['method']}")
    if request["path"] != contract["path"]:
        errs.append(f"path: expected {contract['path']}")
    body = request.get("body") or {}
    for f in contract.get("required", []):
        if f not in body:
            errs.append(f"missing: {f}")
    for f, t in contract.get("types", {}).items():
        if f in body and not is_type(body[f], t):
            errs.append(f"type: {f} should be {t}")
    return errs
""", tests=[
        [{"method": "POST", "path": "/orders", "required": ["sku", "qty"], "types": {"sku": "string", "qty": "number"}},
         {"method": "post", "path": "/orders", "body": {"sku": "A-1", "qty": 2}}],
        [{"method": "POST", "path": "/orders", "required": ["sku", "qty"], "types": {"sku": "string", "qty": "number"}},
         {"method": "PUT", "path": "/order", "body": {"qty": "2"}}],
        [{"method": "GET", "path": "/health"}, {"method": "GET", "path": "/health", "body": None}],
        [{"method": "POST", "path": "/users", "required": ["email"], "types": {"email": "string"}},
         {"method": "POST", "path": "/users", "body": None}],
        [{"method": "PATCH", "path": "/users/7", "types": {"active": "boolean", "age": "number"}},
         {"method": "PATCH", "path": "/users/7", "body": {"active": 1, "age": True}}],
        [{"method": "POST", "path": "/tags", "required": ["tags", "meta"], "types": {"tags": "array", "meta": "object"}},
         {"method": "POST", "path": "/tags", "body": {"tags": {"a": 1}, "meta": []}}],
        [{"method": "POST", "path": "/tags", "required": ["tags", "meta"], "types": {"tags": "array", "meta": "object"}},
         {"method": "POST", "path": "/tags", "body": {"tags": [], "meta": None}}],
        [{"method": "DELETE", "path": "/items/1", "required": ["reason"]},
         {"method": "delete", "path": "/items/1", "body": {"reason": None}}],
    ], explain=["Method matches case-insensitively and every field is present with the right type."])

# ---------------------------------------------------------------------------------------------------------------
# 02 Request lifecycle
problem(2, "parse-http", "Parse a raw HTTP/1.1 request", "Medium", """
Every API call eventually reaches a server as bytes. An HTTP/1.1 request is a request line, header lines, an empty line, then an optional body, all separated by `\\r\\n`.

Write `parseRequest(raw)` that returns an object with keys `method`, `path`, `query`, `version`, `headers`, `body`:

- The request line is `METHOD SP target SP VERSION`. Split the target at the first `?`: before is `path`; after is the query string.
- `query` maps each `key=value` pair (split on `&`) to its value. A pair with no `=` maps to `""`. Empty pairs are ignored; if a key repeats, the last one wins. Do not percent-decode.
- Each header line is `Name: value`. Split at the first `:`, lowercase the name and trim both parts. If a header appears more than once, join the values with `", "` in order.
- The head ends at the first `\\r\\n\\r\\n`; everything after it is `body` (`""` if there is none).
""", fn=("parseRequest", "parse_request"), params=["raw"],
    constraints=["The request line always has exactly three space-separated parts", "Header names are ASCII"],
    hints=["Split head from body first, at the first blank line, so a body containing `:` or `\\r\\n` is left intact.",
           "Use split-at-first (`indexOf` / `partition`) for `?`, `=` and `:`, because values may contain them too."],
    js=r"""
function parseRequest(raw) {
  const cut = raw.indexOf("\r\n\r\n");
  const head = cut < 0 ? raw : raw.slice(0, cut);
  const body = cut < 0 ? "" : raw.slice(cut + 4);
  const lines = head.split("\r\n");
  const [method, target, version] = lines[0].split(" ");
  const qi = target.indexOf("?");
  const path = qi < 0 ? target : target.slice(0, qi);
  const qs = qi < 0 ? "" : target.slice(qi + 1);
  const query = {};
  for (const pair of qs.split("&")) {
    if (!pair) continue;
    const e = pair.indexOf("=");
    if (e < 0) query[pair] = "";
    else query[pair.slice(0, e)] = pair.slice(e + 1);
  }
  const headers = {};
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const c = line.indexOf(":");
    const name = (c < 0 ? line : line.slice(0, c)).trim().toLowerCase();
    const value = c < 0 ? "" : line.slice(c + 1).trim();
    headers[name] = Object.prototype.hasOwnProperty.call(headers, name) ? headers[name] + ", " + value : value;
  }
  return { method, path, query, version, headers, body };
}
""", py=r"""
def parse_request(raw):
    head, sep, body = raw.partition("\r\n\r\n")
    lines = head.split("\r\n")
    method, target, version = lines[0].split(" ")
    path, _, qs = target.partition("?")
    query = {}
    for pair in qs.split("&"):
        if not pair:
            continue
        k, _, v = pair.partition("=")
        query[k] = v
    headers = {}
    for line in lines[1:]:
        if not line:
            continue
        name, _, value = line.partition(":")
        name, value = name.strip().lower(), value.strip()
        headers[name] = headers[name] + ", " + value if name in headers else value
    return {"method": method, "path": path, "query": query, "version": version, "headers": headers, "body": body}
""", tests=[
        ["GET /users?page=2&limit=10 HTTP/1.1\r\nHost: api.example.com\r\nAccept: application/json\r\n\r\n"],
        ["POST /orders HTTP/1.1\r\nHost: api.example.com\r\nContent-Type: application/json\r\nContent-Length: 13\r\n\r\n{\"qty\": 2}"],
        ["GET / HTTP/1.1\r\nHost: x\r\n\r\n"],
        ["GET /search?q=a=b&flag&&q2= HTTP/1.1\r\nHost: x\r\n\r\n"],
        ["GET /a?x=1&x=2 HTTP/1.1\r\nCache-Control: no-cache\r\ncache-control: no-store\r\nACCEPT:   text/html  \r\n\r\n"],
        ["PUT /files/1 HTTP/1.1\r\nHost: x\r\n\r\nline1\r\n\r\nline2: not a header"],
        ["DELETE /items/9 HTTP/2\r\nAuthorization: Bearer a:b:c\r\n\r\n"],
        ["OPTIONS * HTTP/1.1\r\nHost: x"],
    ])

# ---------------------------------------------------------------------------------------------------------------
# 03 HTTP methods
problem(3, "method-semantics", "Safe and idempotent methods", "Easy", """
HTTP method semantics drive caching, retries and proxies. A **safe** method has no intended side effects (a crawler may call it freely). An **idempotent** method has the same effect on the server whether it is sent once or many times, so a client may retry it after a timeout.

Write `classifyMethods(methods)` that sorts method names into four buckets and returns `{safe, idempotent, neither, unknown}`:

- `safe`: GET, HEAD, OPTIONS, TRACE (all safe methods are also idempotent).
- `idempotent`: idempotent but **not** safe: PUT, DELETE.
- `neither`: POST, PATCH, CONNECT.
- `unknown`: anything else.

Normalise each name to uppercase before classifying. Keep the input order inside each bucket and drop repeats (after normalising).
""", fn=("classifyMethods", "classify_methods"), params=["methods"],
    constraints=["0 <= methods.length <= 20"],
    hints=["Two sets (safe, idempotent-not-safe, neither) and a `seen` set are all you need."],
    js=r"""
function classifyMethods(methods) {
  const SAFE = new Set(["GET", "HEAD", "OPTIONS", "TRACE"]);
  const IDEM = new Set(["PUT", "DELETE"]);
  const NEITHER = new Set(["POST", "PATCH", "CONNECT"]);
  const out = { safe: [], idempotent: [], neither: [], unknown: [] };
  const seen = new Set();
  for (const m of methods) {
    const u = m.toUpperCase();
    if (seen.has(u)) continue;
    seen.add(u);
    if (SAFE.has(u)) out.safe.push(u);
    else if (IDEM.has(u)) out.idempotent.push(u);
    else if (NEITHER.has(u)) out.neither.push(u);
    else out.unknown.push(u);
  }
  return out;
}
""", py=r"""
def classify_methods(methods):
    safe = {"GET", "HEAD", "OPTIONS", "TRACE"}
    idem = {"PUT", "DELETE"}
    neither = {"POST", "PATCH", "CONNECT"}
    out = {"safe": [], "idempotent": [], "neither": [], "unknown": []}
    seen = set()
    for m in methods:
        u = m.upper()
        if u in seen:
            continue
        seen.add(u)
        if u in safe:
            out["safe"].append(u)
        elif u in idem:
            out["idempotent"].append(u)
        elif u in neither:
            out["neither"].append(u)
        else:
            out["unknown"].append(u)
    return out
""", tests=[
        [["GET", "POST", "PUT", "DELETE", "PATCH"]],
        [["get", "Get", "HEAD", "purge"]],
        [[]],
        [["OPTIONS", "TRACE", "CONNECT", "LINK"]],
        [["delete", "put", "post", "patch", "head"]],
        [["PATCH", "patch", "PATCH"]],
        [["FETCH", "QUERY", "get"]],
    ])

# ---------------------------------------------------------------------------------------------------------------
# 04 Status codes
problem(4, "pick-status", "Pick the right status code", "Easy", """
Status codes are the first thing every client, proxy and dashboard reads. Write `pickStatus(s)` that maps a scenario object to the single best status code. Check the rules **in this order** and return the first that applies:

- `rateLimited` is true → `429`
- `malformedBody` is true (unparseable JSON) → `400`
- `authenticated` is false (no or bad credentials) → `401`
- `authorized` is false (known caller, not allowed) → `403`
- `found` is false → `404`
- `methodAllowed` is false → `405`
- `conflict` is true (version or state conflict) → `409`
- `invalid` is true (well-formed but fails validation) → `422`

Otherwise the request succeeded:

- `async` is true (work queued, not done) → `202`
- `method` is `POST` and `created` is true → `201`
- `method` is `DELETE`, or `noContent` is true → `204`
- otherwise → `200`

Missing boolean keys take their "happy" default: `authenticated`, `authorized`, `found`, `methodAllowed` default to true; the others to false.
""", fn=("pickStatus", "pick_status"), params=["s"],
    hints=["Write the rules as an ordered list of (condition, code) and return on the first hit.",
           "Be careful with defaults: a missing `authenticated` means true, not false."],
    js=r"""
function pickStatus(s) {
  if (s.rateLimited === true) return 429;
  if (s.malformedBody === true) return 400;
  if (s.authenticated === false) return 401;
  if (s.authorized === false) return 403;
  if (s.found === false) return 404;
  if (s.methodAllowed === false) return 405;
  if (s.conflict === true) return 409;
  if (s.invalid === true) return 422;
  if (s.async === true) return 202;
  if (s.method === "POST" && s.created === true) return 201;
  if (s.method === "DELETE" || s.noContent === true) return 204;
  return 200;
}
""", py=r"""
def pick_status(s):
    if s.get("rateLimited") is True:
        return 429
    if s.get("malformedBody") is True:
        return 400
    if s.get("authenticated") is False:
        return 401
    if s.get("authorized") is False:
        return 403
    if s.get("found") is False:
        return 404
    if s.get("methodAllowed") is False:
        return 405
    if s.get("conflict") is True:
        return 409
    if s.get("invalid") is True:
        return 422
    if s.get("async") is True:
        return 202
    if s.get("method") == "POST" and s.get("created") is True:
        return 201
    if s.get("method") == "DELETE" or s.get("noContent") is True:
        return 204
    return 200
""", tests=[
        [{"method": "POST", "created": True}],
        [{"method": "GET", "authenticated": True, "authorized": False}],
        [{"method": "GET"}],
        [{"method": "POST", "authenticated": False, "malformedBody": True}],
        [{"method": "DELETE"}],
        [{"method": "PUT", "conflict": True, "invalid": True}],
        [{"method": "POST", "invalid": True}],
        [{"method": "POST", "async": True, "created": True}],
        [{"method": "GET", "found": False, "authorized": False}],
        [{"method": "PATCH", "methodAllowed": False}],
        [{"method": "GET", "rateLimited": True, "authenticated": False}],
        [{"method": "PUT", "noContent": True}],
    ], explain=["A POST that created a resource: 201 Created (with a Location header in real life).",
                "Authenticated but not permitted: 403, not 401."])

# ---------------------------------------------------------------------------------------------------------------
# 05 Headers
problem(5, "content-negotiation", "Content negotiation with Accept", "Medium", """
Header names are case-insensitive and a header may be sent more than once. The `Accept` header lists media ranges the client can handle, each with an optional quality `q` (default 1).

Write `negotiate(headers, available)` where `headers` is a list of `[name, value]` pairs and `available` is the server's list of media types in preference order. Return the type to send, or `null` (the server then answers `406 Not Acceptable`).

- Combine all `Accept` headers (any case) by joining their values with `","`. If there is none, return `available[0]` (or `null` if `available` is empty).
- Split on `,`; each range is `type/subtype` followed by `;`-separated parameters. Compare types case-insensitively. A `q` that is not a number counts as 0.
- For each available type, use the `q` of the **most specific** range that matches it: exact `type/subtype` beats `type/*`, which beats `*/*`. If two ranges are equally specific, the first one wins.
- Return the available type with the highest `q` that is greater than 0; ties go to the earlier type in `available`. Return it spelled exactly as in `available`.
""", fn=("negotiate", "negotiate"), params=["headers", "available"],
    constraints=["q values are decimal numbers between 0 and 1 when valid"],
    hints=["Parse the ranges once into (range, q) pairs, then score each available type.",
           "Specificity is 2 for exact, 1 for `type/*`, 0 for `*/*`; keep the q of the highest specificity seen.",
           "`text/html;q=0` explicitly refuses html even if `*/*` is present, because the exact range is more specific."],
    js=r"""
function negotiate(headers, available) {
  const accept = headers.filter(([n]) => n.toLowerCase() === "accept").map(([, v]) => v);
  if (accept.length === 0) return available.length ? available[0] : null;
  const ranges = [];
  for (let part of accept.join(",").split(",")) {
    part = part.trim();
    if (!part) continue;
    const bits = part.split(";").map((b) => b.trim());
    let q = 1;
    for (const b of bits.slice(1)) {
      const e = b.indexOf("=");
      const k = (e < 0 ? b : b.slice(0, e)).trim().toLowerCase();
      if (k === "q") {
        const v = e < 0 ? "" : b.slice(e + 1).trim();
        const n = v === "" ? NaN : Number(v);
        q = Number.isNaN(n) ? 0 : n;
      }
    }
    ranges.push([bits[0].toLowerCase(), q]);
  }
  let best = null, bestQ = 0;
  for (const t of available) {
    const lt = t.toLowerCase();
    const tt = lt.split("/")[0];
    let spec = -1, q = 0;
    for (const [mt, rq] of ranges) {
      const slash = mt.indexOf("/");
      const rt = slash < 0 ? mt : mt.slice(0, slash), rs = slash < 0 ? "" : mt.slice(slash + 1);
      let s;
      if (mt === lt) s = 2;
      else if (rs === "*" && rt === tt) s = 1;
      else if (mt === "*/*") s = 0;
      else continue;
      if (s > spec) { spec = s; q = rq; }
    }
    if (q > bestQ) { best = t; bestQ = q; }
  }
  return best;
}
""", py=r"""
def negotiate(headers, available):
    accept = [v for n, v in headers if n.lower() == "accept"]
    if not accept:
        return available[0] if available else None
    ranges = []
    for part in ",".join(accept).split(","):
        part = part.strip()
        if not part:
            continue
        bits = [b.strip() for b in part.split(";")]
        q = 1.0
        for b in bits[1:]:
            k, _, v = b.partition("=")
            if k.strip().lower() == "q":
                try:
                    q = float(v.strip())
                except ValueError:
                    q = 0.0
        ranges.append((bits[0].lower(), q))
    best, best_q = None, 0.0
    for t in available:
        lt = t.lower()
        tt = lt.split("/")[0]
        spec, q = -1, 0.0
        for mt, rq in ranges:
            rt, _, rs = mt.partition("/")
            if mt == lt:
                s = 2
            elif rs == "*" and rt == tt:
                s = 1
            elif mt == "*/*":
                s = 0
            else:
                continue
            if s > spec:
                spec, q = s, rq
        if q > best_q:
            best, best_q = t, q
    return best
""", tests=[
        [[["Accept", "text/html;q=0.5, application/json"]], ["text/html", "application/json"]],
        [[["Host", "x"]], ["application/json", "text/csv"]],
        [[["accept", "image/png"]], ["application/json", "text/html"]],
        [[["ACCEPT", "*/*;q=0.1"], ["Accept", "text/*;q=0.8"]], ["application/json", "text/csv"]],
        [[["Accept", "*/*, text/html;q=0"]], ["text/html", "application/xml"]],
        [[["Accept", "application/json;q=0.9, application/xml;q=0.9"]], ["application/xml", "application/json"]],
        [[["Accept", "Application/JSON"]], ["application/json"]],
        [[["Accept", "text/csv;q=abc, text/plain;q=0.3"]], ["text/csv", "text/plain"]],
        [[["Accept", "application/json"]], []],
        [[["Accept", "text/html;level=1;q=0.7, */*;q=0.2"]], ["application/json", "text/html"]],
    ], explain=["json has q=1, html q=0.5.", "No Accept header: the server's first choice."])

# ---------------------------------------------------------------------------------------------------------------
# 06 REST principles
problem(6, "route-matcher", "REST route matcher with 404 vs 405", "Medium", """
REST models the API as resources addressed by URIs, with the method saying what to do. A router turns `(method, path)` into a handler and must distinguish two failure modes: no resource at that URI (`404 Not Found`) and a resource that exists but does not support that method (`405 Method Not Allowed`, which must list the allowed methods).

Write `matchRoute(routes, method, path)`. `routes` is a list of `[METHOD, pattern, name]`; a pattern segment starting with `:` captures that path segment as a parameter.

- Ignore anything after `?` in `path`, and ignore empty segments (so `/users/` equals `/users` and `//a` equals `/a`).
- A pattern matches when it has the same number of segments and every literal segment is equal (case-sensitive).
- Routes are tried in order; the first route whose pattern matches **and** whose method equals the request method (uppercased) wins: return `{status: 200, route: name, params}`.
- If some patterns matched but none with that method, return `{status: 405, allow: [...]}` with the distinct allowed methods sorted alphabetically.
- Otherwise return `{status: 404}`.
""", fn=("matchRoute", "match_route"), params=["routes", "method", "path"],
    hints=["Split both into non-empty segments, then compare segment by segment.",
           "Collect methods of path-matching routes in a set while you scan; only use it if no route fully matches."],
    js=r"""
function matchRoute(routes, method, path) {
  const segs = path.split("?")[0].split("/").filter(Boolean);
  const want = method.toUpperCase();
  const allow = new Set();
  for (const [m, pattern, name] of routes) {
    const ps = pattern.split("/").filter(Boolean);
    if (ps.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < ps.length; i++) {
      if (ps[i].startsWith(":")) params[ps[i].slice(1)] = segs[i];
      else if (ps[i] !== segs[i]) { ok = false; break; }
    }
    if (!ok) continue;
    if (m === want) return { status: 200, route: name, params };
    allow.add(m);
  }
  if (allow.size) return { status: 405, allow: [...allow].sort() };
  return { status: 404 };
}
""", py=r"""
def match_route(routes, method, path):
    segs = [s for s in path.split("?")[0].split("/") if s]
    want = method.upper()
    allow = set()
    for m, pattern, name in routes:
        ps = [s for s in pattern.split("/") if s]
        if len(ps) != len(segs):
            continue
        params = {}
        ok = True
        for p, s in zip(ps, segs):
            if p.startswith(":"):
                params[p[1:]] = s
            elif p != s:
                ok = False
                break
        if not ok:
            continue
        if m == want:
            return {"status": 200, "route": name, "params": params}
        allow.add(m)
    if allow:
        return {"status": 405, "allow": sorted(allow)}
    return {"status": 404}
""", tests=[
        [[["GET", "/users", "listUsers"], ["POST", "/users", "createUser"], ["GET", "/users/:id", "getUser"]], "GET", "/users/42"],
        [[["GET", "/users", "listUsers"], ["POST", "/users", "createUser"], ["GET", "/users/:id", "getUser"]], "DELETE", "/users"],
        [[["GET", "/users", "listUsers"]], "GET", "/orders"],
        [[["GET", "/users/:uid/orders/:oid", "getOrder"]], "get", "/users/7/orders/99?expand=items"],
        [[["GET", "/users/me", "me"], ["GET", "/users/:id", "getUser"]], "GET", "/users/me"],
        [[["GET", "/users/:id", "getUser"], ["GET", "/users/me", "me"]], "GET", "/users/me/"],
        [[["PUT", "/items/:id", "put"], ["PATCH", "/items/:id", "patch"], ["DELETE", "/items/:id", "del"], ["PUT", "/items/:id", "put2"]], "POST", "/items/3"],
        [[["GET", "/", "root"]], "GET", "/"],
        [[["GET", "/Users", "upper"]], "GET", "/users"],
        [[["GET", "/a/:x", "ax"], ["POST", "/a/b", "ab"]], "POST", "//a//b"],
    ])

# ---------------------------------------------------------------------------------------------------------------
# 07 Idempotency
problem(7, "idempotency-store", "Idempotency-Key store", "Medium", """
POST is not idempotent, yet a client whose request timed out needs to retry it without charging a card twice. The standard fix (used by Stripe and in the IETF `Idempotency-Key` draft) is: the client sends a unique key with the request; the server stores the response under that key and **replays** it for any retry.

Implement class `IdempotencyStore`:

- `new IdempotencyStore(ttl)`: keys are remembered for `ttl` seconds.
- `handle(key, payload, t)` processes a "create" request at time `t` (seconds, non-decreasing) and returns a response object:
  - If `key` is `null`, always create: return `{status: 201, id, replayed: false}`. Ids are 1, 2, 3, … across the whole store.
  - If `key` was stored at time `t0` with `t - t0 < ttl`: if `payload` equals the stored payload, replay `{status: 201, id: <same id>, replayed: true}`; if it differs, return `{status: 422, error: "key reused with different payload"}` (nothing is created).
  - Otherwise (new or expired key) create a resource and store `(t, payload, id)` under the key.

Payloads are strings (think: a hash of the body).
""", cls="IdempotencyStore",
    starter_js="class IdempotencyStore {\n  constructor(ttl) {\n    // your code\n  }\n  handle(key, payload, t) {\n    // your code\n  }\n}\n",
    starter_py="class IdempotencyStore:\n    def __init__(self, ttl):\n        # your code\n        pass\n\n    def handle(self, key, payload, t):\n        # your code\n        pass\n",
    hints=["A map from key to {t, payload, id} plus a single counter is enough.",
           "Only successful creations are stored; a 422 does not refresh the key's timestamp."],
    js=r"""
class IdempotencyStore {
  constructor(ttl) { this.ttl = ttl; this.saved = new Map(); this.nextId = 1; }
  handle(key, payload, t) {
    if (key !== null && key !== undefined) {
      const hit = this.saved.get(key);
      if (hit && t - hit.t < this.ttl) {
        if (hit.payload !== payload) return { status: 422, error: "key reused with different payload" };
        return { status: 201, id: hit.id, replayed: true };
      }
    }
    const id = this.nextId++;
    if (key !== null && key !== undefined) this.saved.set(key, { t, payload, id });
    return { status: 201, id, replayed: false };
  }
}
""", py=r"""
class IdempotencyStore:
    def __init__(self, ttl):
        self.ttl = ttl
        self.saved = {}
        self.next_id = 1

    def handle(self, key, payload, t):
        if key is not None:
            hit = self.saved.get(key)
            if hit and t - hit["t"] < self.ttl:
                if hit["payload"] != payload:
                    return {"status": 422, "error": "key reused with different payload"}
                return {"status": 201, "id": hit["id"], "replayed": True}
        rid = self.next_id
        self.next_id += 1
        if key is not None:
            self.saved[key] = {"t": t, "payload": payload, "id": rid}
        return {"status": 201, "id": rid, "replayed": False}
""", tests=[
        [["IdempotencyStore", 60], ["handle", "k1", "pay $10", 0], ["handle", "k1", "pay $10", 5], ["handle", "k2", "pay $10", 6]],
        [["IdempotencyStore", 60], ["handle", "k1", "pay $10", 0], ["handle", "k1", "pay $99", 1], ["handle", "k1", "pay $10", 2]],
        [["IdempotencyStore", 10], ["handle", None, "a", 0], ["handle", None, "a", 0], ["handle", None, "a", 1]],
        [["IdempotencyStore", 10], ["handle", "k", "a", 0], ["handle", "k", "a", 9], ["handle", "k", "a", 10], ["handle", "k", "a", 15]],
        [["IdempotencyStore", 30], ["handle", "a", "x", 0], ["handle", "b", "y", 1], ["handle", "a", "x", 2], ["handle", "b", "x", 3], ["handle", None, "x", 4]],
        [["IdempotencyStore", 5], ["handle", "k", "p", 0], ["handle", "k", "q", 6], ["handle", "k", "p", 7]],
        [["IdempotencyStore", 1], ["handle", "z", "p", 100], ["handle", "z", "p", 100]],
    ])

# ---------------------------------------------------------------------------------------------------------------
# 08 Statelessness
problem(8, "stateless-token", "Verify a stateless signed token", "Medium", """
A stateless server keeps no session table: every request carries everything needed to authenticate it. Signed tokens (JWT is the famous one) make that safe: the server can verify the token with a secret and trust the claims inside without a database lookup.

Our toy token is `user|role|exp.sig`:

- `payload` is `user|role|exp`, where `exp` is a Unix time (digits only).
- `sig` is the decimal string of `checksum(payload + "." + secret)`, where `checksum(s)` is the sum over every character of `(index + 1) * charCode`, taken modulo `1000003`. (Real systems use HMAC-SHA256; the protocol is the same.)

Write `verifyToken(token, secret, now)` returning:

- `{valid: false, reason: "malformed"}` if the token has no `.`, the part before the **last** `.` does not split on `|` into exactly 3 parts, or `exp` or `sig` is not a non-empty string of digits `0-9`.
- `{valid: false, reason: "bad signature"}` if the signature does not match. Check this **before** expiry: never trust a claim you have not verified.
- `{valid: false, reason: "expired"}` if `now >= exp`.
- otherwise `{valid: true, user, role}`.
""", fn=("verifyToken", "verify_token"), params=["token", "secret", "now"],
    constraints=["Tokens and secrets are ASCII", "0 <= now < 10^10"],
    hints=["Split at the last `.` (`lastIndexOf` / `rpartition`): the user name may contain dots.",
           "Compare the signature as a number or as a canonical string, consistently; `0042` is not the same as `42` if you compare strings."],
    js=r"""
function verifyToken(token, secret, now) {
  const checksum = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h + (i + 1) * s.charCodeAt(i)) % 1000003; return h; };
  const bad = (reason) => ({ valid: false, reason });
  const dot = token.lastIndexOf(".");
  if (dot < 0) return bad("malformed");
  const payload = token.slice(0, dot), sig = token.slice(dot + 1);
  const parts = payload.split("|");
  const digits = /^[0-9]+$/;
  if (parts.length !== 3 || !digits.test(parts[2]) || !digits.test(sig)) return bad("malformed");
  if (String(checksum(payload + "." + secret)) !== sig) return bad("bad signature");
  if (now >= Number(parts[2])) return bad("expired");
  return { valid: true, user: parts[0], role: parts[1] };
}
""", py=r"""
import re


def verify_token(token, secret, now):
    def checksum(s):
        h = 0
        for i, ch in enumerate(s):
            h = (h + (i + 1) * ord(ch)) % 1000003
        return h

    def bad(reason):
        return {"valid": False, "reason": reason}

    payload, dot, sig = token.rpartition(".")
    if not dot:
        return bad("malformed")
    parts = payload.split("|")
    digits = re.compile(r"[0-9]+")
    if len(parts) != 3 or not digits.fullmatch(parts[2]) or not digits.fullmatch(sig):
        return bad("malformed")
    if str(checksum(payload + "." + secret)) != sig:
        return bad("bad signature")
    if now >= int(parts[2]):
        return bad("expired")
    return {"valid": True, "user": parts[0], "role": parts[1]}
""", tests=(lambda: (lambda sign: [
        [sign("alice|admin|2000"), "s3cret", 1500],
        [sign("alice|admin|2000"), "s3cret", 2000],
        [sign("alice|admin|2000").replace("admin", "root"), "s3cret", 1500],
        [sign("bob|viewer|99"), "wrong-secret", 10],
        ["no-dot-here", "s3cret", 0],
        ["a|b.123", "s3cret", 0],
        ["a|b|12x." + "5", "s3cret", 0],
        [sign("j.doe|editor|1700000000"), "s3cret", 1699999999],
        [sign("carol|admin|50") + "0", "s3cret", 1],
        ["a|b|5.", "s3cret", 1],
        [sign("dave||10"), "s3cret", 9],
    ])(lambda payload, secret="s3cret": payload + "." + str(sum((i + 1) * ord(c) for i, c in enumerate(payload + "." + secret)) % 1000003)))(),
    explain=["Signature checks out and now < exp.", "Expiry is exclusive: at `now == exp` the token is dead."])

# ---------------------------------------------------------------------------------------------------------------
# 09 JSON and serialisation
problem(9, "schema-lite", "JSON schema-lite validator", "Hard", """
JSON has six value types, and a serialised payload is only useful if both sides agree on its shape. Write `validateJson(schema, value)` implementing a small subset of JSON Schema and return a list of error strings (empty if valid).

Schema keywords:

- `type`: one of `object`, `array`, `string`, `number`, `integer`, `boolean`, `null`. `number` is any number (not a boolean); `integer` is a whole number (JSON values like `3.5` are not integers).
- `enum`: a list of allowed values (strings or numbers).
- `required` (objects): list of keys that must be present.
- `properties` (objects): map from key to sub-schema, applied to keys that are present.
- `additionalProperties: false` (objects): keys not listed in `properties` are errors.
- `items` (arrays): sub-schema applied to every element.

Paths start at `$`; object keys append `.key`, array indexes append `[i]`. Errors, in this order for each node:

- `<path>: expected <type>` if the type is wrong; then stop checking this node.
- `<path>: not in enum` if `enum` is given and the value is not in it.
- objects: `<path>.<key>: required` for each missing required key (in `required` order); then, for each key of `properties` in order that is present, the errors of that child; then `<path>.<key>: not allowed` for each extra key, in the value's key order (only if `additionalProperties` is `false`).
- arrays: the errors of each element, in index order.

A schema with no `type` accepts any type but still applies the other keywords that fit the value.
""", fn=("validateJson", "validate_json"), params=["schema", "value"],
    constraints=["Depth <= 6", "Object keys are non-numeric ASCII strings"],
    hints=["Write a recursive `walk(schema, value, path, errors)`.",
           "Decide the value's JSON type once (`array` vs `object` vs `null` need care in JS; `bool` vs `int` in Python).",
           "Only descend into `properties` / `items` when the value really is an object / array."],
    js=r"""
function validateJson(schema, value) {
  const errors = [];
  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const ok = (t, v) => {
    switch (t) {
      case "object": return isObj(v);
      case "array": return Array.isArray(v);
      case "string": return typeof v === "string";
      case "number": return typeof v === "number";
      case "integer": return typeof v === "number" && Number.isInteger(v);
      case "boolean": return typeof v === "boolean";
      case "null": return v === null;
      default: return false;
    }
  };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function walk(s, v, path) {
    if (s.type !== undefined && !ok(s.type, v)) { errors.push(`${path}: expected ${s.type}`); return; }
    if (Array.isArray(s.enum) && !s.enum.includes(v)) errors.push(`${path}: not in enum`);
    if (isObj(v)) {
      for (const k of s.required || []) if (!has(v, k)) errors.push(`${path}.${k}: required`);
      const props = s.properties || {};
      for (const k of Object.keys(props)) if (has(v, k)) walk(props[k], v[k], `${path}.${k}`);
      if (s.additionalProperties === false) for (const k of Object.keys(v)) if (!has(props, k)) errors.push(`${path}.${k}: not allowed`);
    } else if (Array.isArray(v) && s.items) {
      v.forEach((x, i) => walk(s.items, x, `${path}[${i}]`));
    }
  }
  walk(schema, value, "$");
  return errors;
}
""", py=r"""
def validate_json(schema, value):
    errors = []

    def ok(t, v):
        if t == "object":
            return isinstance(v, dict)
        if t == "array":
            return isinstance(v, list)
        if t == "string":
            return isinstance(v, str)
        if t == "number":
            return isinstance(v, (int, float)) and not isinstance(v, bool)
        if t == "integer":
            return (isinstance(v, int) and not isinstance(v, bool)) or (isinstance(v, float) and v.is_integer())
        if t == "boolean":
            return isinstance(v, bool)
        if t == "null":
            return v is None
        return False

    def walk(s, v, path):
        if "type" in s and not ok(s["type"], v):
            errors.append(f"{path}: expected {s['type']}")
            return
        if isinstance(s.get("enum"), list) and not any(v == e and type(v) is type(e) for e in s["enum"]):
            errors.append(f"{path}: not in enum")
        if isinstance(v, dict):
            for k in s.get("required", []):
                if k not in v:
                    errors.append(f"{path}.{k}: required")
            props = s.get("properties", {})
            for k in props:
                if k in v:
                    walk(props[k], v[k], f"{path}.{k}")
            if s.get("additionalProperties") is False:
                for k in v:
                    if k not in props:
                        errors.append(f"{path}.{k}: not allowed")
        elif isinstance(v, list) and "items" in s:
            for i, x in enumerate(v):
                walk(s["items"], x, f"{path}[{i}]")

    walk(schema, value, "$")
    return errors
""", tests=[
        [{"type": "object", "required": ["id", "email"], "properties": {"id": {"type": "integer"}, "email": {"type": "string"}}},
         {"id": 7, "email": "a@b.co"}],
        [{"type": "object", "required": ["id", "email"], "properties": {"id": {"type": "integer"}, "email": {"type": "string"}}},
         {"id": 7.5}],
        [{"type": "array", "items": {"type": "string"}}, ["a", 1, "c", None]],
        [{"type": "object", "properties": {"user": {"type": "object", "required": ["name"],
                                                    "properties": {"age": {"type": "integer"}, "tags": {"type": "array", "items": {"enum": ["a", "b"]}}}}}},
         {"user": {"age": "9", "tags": ["a", "z", "b", "q"]}}],
        [{"type": "object", "additionalProperties": False, "properties": {"a": {"type": "number"}}}, {"b": 1, "a": True, "c": 2}],
        [{"type": "string", "enum": ["draft", "live"]}, "archived"],
        [{"type": "null"}, None],
        [{"type": "boolean"}, 0],
        [{"enum": [1, 2, 3]}, 4],
        [{"type": "object", "required": ["x"]}, [1, 2]],
        [{"type": "array", "items": {"type": "array", "items": {"type": "integer"}}}, [[1, 2], [3, "4"], [], [5.5]]],
        [{}, {"anything": [1, {"goes": None}]}],
    ], explain=["Valid payload: no errors.", "`7.5` is not an integer, and `email` is missing (required errors come first)."])

# ---------------------------------------------------------------------------------------------------------------
# 10 Authentication
problem(10, "authorization-header", "Parse the Authorization header", "Easy", """
Most APIs authenticate through the `Authorization` header: `Authorization: <scheme> <credentials>`. Two schemes dominate: `Basic` (base64 of `user:password`, only safe over TLS) and `Bearer` (an opaque or signed token, as in OAuth 2.0).

Write `parseAuthorization(header)`:

- `null`, empty or all-whitespace → `{error: "missing"}`.
- Trim the header, then split at the first space into scheme and credentials; trim the credentials. The scheme is case-insensitive.
- `Bearer`: credentials must be non-empty and contain no spaces → `{scheme: "bearer", token}`; otherwise `{error: "malformed"}`.
- `Basic`: credentials must be non-empty, match `[A-Za-z0-9+/]*={0,2}` and have a length that is a multiple of 4; decode the base64; the result must contain a `:`. Split at the **first** `:` (passwords may contain colons) → `{scheme: "basic", user, password}`. Any failure → `{error: "malformed"}`.
- Any other scheme → `{error: "unsupported scheme"}`.

You may use `atob` (JavaScript) or the `base64` module (Python). Test credentials are ASCII.
""", fn=("parseAuthorization", "parse_authorization"), params=["header"],
    hints=["Validate the base64 alphabet and length yourself first; decoders differ in how forgiving they are.",
           "`'a:b:c'` → user `a`, password `b:c`."],
    js=r"""
function parseAuthorization(header) {
  if (header === null || header === undefined || header.trim() === "") return { error: "missing" };
  const h = header.trim();
  const sp = h.indexOf(" ");
  const scheme = (sp < 0 ? h : h.slice(0, sp)).toLowerCase();
  const cred = sp < 0 ? "" : h.slice(sp + 1).trim();
  if (scheme === "bearer") {
    if (!cred || cred.includes(" ")) return { error: "malformed" };
    return { scheme: "bearer", token: cred };
  }
  if (scheme === "basic") {
    if (!cred || !/^[A-Za-z0-9+/]*={0,2}$/.test(cred) || cred.length % 4 !== 0) return { error: "malformed" };
    let decoded;
    try { decoded = atob(cred); } catch (e) { return { error: "malformed" }; }
    const c = decoded.indexOf(":");
    if (c < 0) return { error: "malformed" };
    return { scheme: "basic", user: decoded.slice(0, c), password: decoded.slice(c + 1) };
  }
  return { error: "unsupported scheme" };
}
""", py=r"""
import base64
import re


def parse_authorization(header):
    if header is None or header.strip() == "":
        return {"error": "missing"}
    scheme, _, cred = header.strip().partition(" ")
    scheme, cred = scheme.lower(), cred.strip()
    if scheme == "bearer":
        if not cred or " " in cred:
            return {"error": "malformed"}
        return {"scheme": "bearer", "token": cred}
    if scheme == "basic":
        if not cred or not re.fullmatch(r"[A-Za-z0-9+/]*={0,2}", cred) or len(cred) % 4:
            return {"error": "malformed"}
        try:
            decoded = base64.b64decode(cred, validate=True).decode("latin-1")
        except Exception:
            return {"error": "malformed"}
        if ":" not in decoded:
            return {"error": "malformed"}
        user, _, password = decoded.partition(":")
        return {"scheme": "basic", "user": user, "password": password}
    return {"error": "unsupported scheme"}
""", tests=[
        ["Basic YWxpY2U6czNjcmV0"],
        ["Bearer eyJhbGciOi.abc.def"],
        [None],
        ["   "],
        ["bearer    tok123   "],
        ["Bearer"],
        ["Bearer a b"],
        ["BASIC dXNlcjpwYTpzczp3b3Jk"],
        ["Basic !!!!"],
        ["Basic YWJj"],
        ["Digest username=alice"],
        ["Basic OnNlY3JldA=="],
    ], explain=["`YWxpY2U6czNjcmV0` decodes to `alice:s3cret`."])

# ---------------------------------------------------------------------------------------------------------------
# 11 Authorisation and OAuth 2.0
problem(11, "scope-check", "OAuth scope check", "Easy", """
Authentication says **who** is calling; authorisation says **what they may do**. In OAuth 2.0 an access token carries a space-separated `scope` string, and each endpoint declares the scopes it needs.

Our scopes are hierarchical with `:` — a granted scope `S` satisfies a required scope `R` if `R == S` or `R` starts with `S + ":"`. So `repo` covers `repo:read` and `repo:write:hooks`, but `repo:read` does not cover `repo`, and `rep` does not cover `repo:read`.

Write `checkScopes(granted, required)`:

- `granted` is `null` (no valid token) → `{status: 401, error: "invalid_token"}`.
- If any required scopes are not satisfied → `{status: 403, error: "insufficient_scope", missing: [...]}` listing them in `required` order.
- Otherwise `{status: 200}`.

`granted` may contain extra spaces between scopes.
""", fn=("checkScopes", "check_scopes"), params=["granted", "required"],
    hints=["Split on whitespace and drop empty strings.", "Use the `S + \":\"` prefix rule so `rep` does not satisfy `repo`."],
    js=r"""
function checkScopes(granted, required) {
  if (granted === null || granted === undefined) return { status: 401, error: "invalid_token" };
  const have = granted.split(/\s+/).filter(Boolean);
  const missing = required.filter((r) => !have.some((g) => r === g || r.startsWith(g + ":")));
  if (missing.length) return { status: 403, error: "insufficient_scope", missing };
  return { status: 200 };
}
""", py=r"""
def check_scopes(granted, required):
    if granted is None:
        return {"status": 401, "error": "invalid_token"}
    have = granted.split()
    missing = [r for r in required if not any(r == g or r.startswith(g + ":") for g in have)]
    if missing:
        return {"status": 403, "error": "insufficient_scope", "missing": missing}
    return {"status": 200}
""", tests=[
        ["repo user:email", ["repo:read", "user:email"]],
        ["repo:read", ["repo:write", "repo:read"]],
        [None, ["repo"]],
        ["", []],
        ["", ["profile"]],
        ["rep  repo:read ", ["repo", "repo:read:issues"]],
        ["admin", ["admin:org:write", "billing"]],
        ["orders:read orders:write", ["orders:read", "orders:write", "orders"]],
    ])

# ---------------------------------------------------------------------------------------------------------------
# 12 HTTPS / TLS
problem(12, "cert-hostname", "TLS certificate hostname match", "Medium", """
During the TLS handshake the client checks that the server's certificate was issued for the host it dialled; without this check, encryption protects you only from everyone *except* the attacker in the middle. Certificates list DNS names (Subject Alternative Names), possibly with a wildcard.

Write `matchCertificate(names, host)` that returns the first name in `names` that covers `host`, spelled as given, or `null`. Rules (a simplified RFC 6125):

- Comparison is case-insensitive, and trailing dots are ignored on both sides.
- A name without `*` matches only the identical host.
- A wildcard is allowed only as the **entire left-most label** (`*.example.com`). It matches exactly one non-empty label: `a.example.com` yes; `example.com` and `a.b.example.com` no.
- A wildcard name needs at least two labels after the `*` (`*.com` matches nothing).
- Any other use of `*` (e.g. `f*.example.com`, `a.*.example.com`) never matches.
""", fn=("matchCertificate", "match_certificate"), params=["names", "host"],
    hints=["Normalise first (lowercase, strip trailing dots), then compare label arrays.",
           "For a wildcard, the host must have the same number of labels and all labels but the first must be equal."],
    js=r"""
function matchCertificate(names, host) {
  const norm = (s) => s.toLowerCase().replace(/\.+$/, "");
  const h = norm(host);
  const hl = h.split(".");
  for (const n of names) {
    const p = norm(n);
    if (!p.includes("*")) { if (p === h) return n; continue; }
    const pl = p.split(".");
    const rest = pl.slice(1);
    if (pl[0] !== "*" || rest.some((l) => l.includes("*")) || rest.length < 2) continue;
    if (hl.length === pl.length && hl[0] !== "" && rest.every((l, i) => l === hl[i + 1])) return n;
  }
  return null;
}
""", py=r"""
def match_certificate(names, host):
    def norm(s):
        return s.lower().rstrip(".")

    h = norm(host)
    hl = h.split(".")
    for n in names:
        p = norm(n)
        if "*" not in p:
            if p == h:
                return n
            continue
        pl = p.split(".")
        rest = pl[1:]
        if pl[0] != "*" or any("*" in l for l in rest) or len(rest) < 2:
            continue
        if len(hl) == len(pl) and hl[0] != "" and hl[1:] == rest:
            return n
    return None
""", tests=[
        [["example.com", "*.example.com"], "api.example.com"],
        [["*.example.com"], "example.com"],
        [["*.example.com"], "a.b.example.com"],
        [["API.Example.COM."], "api.example.com"],
        [["*.com"], "example.com"],
        [["f*.example.com", "a.*.example.com"], "foo.example.com"],
        [["www.example.com", "*.example.com"], "WWW.example.com."],
        [[], "x.com"],
        [["*.example.com"], ".example.com"],
        [["*.api.example.co.uk", "api.example.co.uk"], "eu.api.example.co.uk"],
    ])

# ---------------------------------------------------------------------------------------------------------------
# 13 CORS
problem(13, "cors-preflight", "CORS preflight decision", "Medium", """
Browsers enforce the same-origin policy. Before a cross-origin request with a non-simple method or custom headers, the browser sends a preflight `OPTIONS` request with `Origin`, `Access-Control-Request-Method` and `Access-Control-Request-Headers`; the server's answer decides whether the real request is sent.

Write `preflight(config, req)`. `config` has `origins` (list; `"*"` means any), `methods`, `headers` (allowed request headers), optional `credentials` (bool) and optional `maxAge` (seconds). `req` has `origin`, `method`, and `headers` (list of requested header names).

Reject with `{status: 403}` if `origin` is missing/empty, the origin is not allowed (exact string match, or `"*"` in `origins`), the method is not in `methods` (exact), or any requested header is not in `headers` (case-insensitive).

Otherwise return `{status: 204, headers: {...}}` with:

- `Access-Control-Allow-Origin`: `"*"` only if `origins` contains `"*"` and credentials are off; otherwise echo the request origin and also set `Vary: "Origin"` (so caches do not serve one origin's answer to another). Browsers reject `*` with credentials.
- `Access-Control-Allow-Methods`: `config.methods` joined with `", "`.
- `Access-Control-Allow-Headers`: the requested headers, trimmed and lowercased, joined with `", "` (omit if none were requested).
- `Access-Control-Allow-Credentials: "true"` only if credentials are on.
- `Access-Control-Max-Age`: `maxAge` as a string, only if given.
""", fn=("preflight", "preflight"), params=["config", "req"],
    hints=["Do all four rejection checks first; build the header object only for an accepted preflight.",
           "The `*` + credentials rule is the classic CORS bug: echo the origin and add `Vary: Origin` instead."],
    js=r"""
function preflight(config, req) {
  const origin = req.origin;
  if (!origin) return { status: 403 };
  const any = config.origins.includes("*");
  if (!any && !config.origins.includes(origin)) return { status: 403 };
  if (!config.methods.includes(req.method)) return { status: 403 };
  const allowedH = config.headers.map((h) => h.toLowerCase());
  const reqH = (req.headers || []).map((h) => h.trim().toLowerCase());
  if (reqH.some((h) => !allowedH.includes(h))) return { status: 403 };
  const creds = config.credentials === true;
  const headers = {};
  if (any && !creds) headers["Access-Control-Allow-Origin"] = "*";
  else { headers["Access-Control-Allow-Origin"] = origin; headers["Vary"] = "Origin"; }
  headers["Access-Control-Allow-Methods"] = config.methods.join(", ");
  if (reqH.length) headers["Access-Control-Allow-Headers"] = reqH.join(", ");
  if (creds) headers["Access-Control-Allow-Credentials"] = "true";
  if (config.maxAge !== undefined && config.maxAge !== null) headers["Access-Control-Max-Age"] = String(config.maxAge);
  return { status: 204, headers };
}
""", py=r"""
def preflight(config, req):
    origin = req.get("origin")
    if not origin:
        return {"status": 403}
    any_origin = "*" in config["origins"]
    if not any_origin and origin not in config["origins"]:
        return {"status": 403}
    if req.get("method") not in config["methods"]:
        return {"status": 403}
    allowed_h = [h.lower() for h in config["headers"]]
    req_h = [h.strip().lower() for h in req.get("headers") or []]
    if any(h not in allowed_h for h in req_h):
        return {"status": 403}
    creds = config.get("credentials") is True
    headers = {}
    if any_origin and not creds:
        headers["Access-Control-Allow-Origin"] = "*"
    else:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Vary"] = "Origin"
    headers["Access-Control-Allow-Methods"] = ", ".join(config["methods"])
    if req_h:
        headers["Access-Control-Allow-Headers"] = ", ".join(req_h)
    if creds:
        headers["Access-Control-Allow-Credentials"] = "true"
    if config.get("maxAge") is not None:
        headers["Access-Control-Max-Age"] = str(config["maxAge"])
    return {"status": 204, "headers": headers}
""", tests=[
        [{"origins": ["https://app.example.com"], "methods": ["GET", "PUT"], "headers": ["Content-Type", "Authorization"], "credentials": True, "maxAge": 600},
         {"origin": "https://app.example.com", "method": "PUT", "headers": ["content-type"]}],
        [{"origins": ["https://app.example.com"], "methods": ["GET"], "headers": []},
         {"origin": "https://evil.example", "method": "GET", "headers": []}],
        [{"origins": ["*"], "methods": ["GET", "POST"], "headers": ["X-Trace-Id"]},
         {"origin": "https://anyone.dev", "method": "POST", "headers": [" X-Trace-Id "]}],
        [{"origins": ["*"], "methods": ["GET"], "headers": [], "credentials": True},
         {"origin": "https://a.dev", "method": "GET", "headers": []}],
        [{"origins": ["*"], "methods": ["GET"], "headers": []}, {"origin": "", "method": "GET", "headers": []}],
        [{"origins": ["*"], "methods": ["GET", "POST"], "headers": []}, {"origin": "https://a.dev", "method": "DELETE", "headers": []}],
        [{"origins": ["*"], "methods": ["GET"], "headers": ["X-A"]}, {"origin": "https://a.dev", "method": "GET", "headers": ["x-a", "x-b"]}],
        [{"origins": ["https://a.dev", "https://b.dev"], "methods": ["PATCH"], "headers": ["If-Match"], "maxAge": 0},
         {"origin": "https://b.dev", "method": "PATCH", "headers": ["If-Match"]}],
        [{"origins": ["https://a.dev"], "methods": ["GET"], "headers": []}, {"origin": "https://A.dev", "method": "GET", "headers": []}],
    ], explain=["Specific origin with credentials: echo it, add Vary, allow credentials, cache 600s."])

# ---------------------------------------------------------------------------------------------------------------
# 14 Pagination
problem(14, "cursor-pagination", "Keyset cursor pagination", "Medium", """
Offset pagination (`?page=500`) gets slower as the offset grows and skips or repeats rows when items are inserted between requests. Cursor (keyset) pagination instead says "give me the next `limit` items **after this one**", which is stable and uses an index.

`items` is a feed sorted newest first: by `created_at` descending, ties broken by `id` descending (`id` is unique). Write `paginate(items, limit, cursor)` returning `{ids, next_cursor}`:

- Clamp `limit` into `[1, 100]`.
- `cursor` is `null` for the first page, or the string `"<created_at>_<id>"` of the last item already seen. The page starts at the first item that sorts strictly **after** the cursor position: `created_at < c`, or `created_at == c` and `id < cid`. The cursor item itself may have been deleted since; that must not matter.
- `ids` are the ids of the page's items, in feed order.
- `next_cursor` is the cursor of the page's last item if more items follow it, else `null`.
""", fn=("paginate", "paginate"), params=["items", "limit", "cursor"],
    constraints=["0 <= items.length <= 200", "created_at and id are non-negative integers"],
    hints=["Compare the tuple (created_at, id) against the cursor tuple; never search for the cursor item by id.",
           "There are more items exactly when the remaining list is longer than the page."],
    js=r"""
function paginate(items, limit, cursor) {
  limit = Math.max(1, Math.min(100, limit));
  let rest = items;
  if (cursor !== null && cursor !== undefined) {
    const [c, cid] = cursor.split("_").map(Number);
    rest = items.filter((x) => x.created_at < c || (x.created_at === c && x.id < cid));
  }
  const page = rest.slice(0, limit);
  const last = page[page.length - 1];
  return { ids: page.map((x) => x.id), next_cursor: rest.length > limit ? `${last.created_at}_${last.id}` : null };
}
""", py=r"""
def paginate(items, limit, cursor):
    limit = max(1, min(100, limit))
    rest = items
    if cursor is not None:
        c, cid = (int(x) for x in cursor.split("_"))
        rest = [x for x in items if x["created_at"] < c or (x["created_at"] == c and x["id"] < cid)]
    page = rest[:limit]
    nxt = None
    if len(rest) > limit:
        nxt = f"{page[-1]['created_at']}_{page[-1]['id']}"
    return {"ids": [x["id"] for x in page], "next_cursor": nxt}
""", tests=(lambda feed: [
        [feed, 3, None],
        [feed, 3, "100_8"],
        [feed, 3, "90_4"],
        [feed, 10, None],
        [[], 5, None],
        [feed, 0, None],
        [feed, 2, "100_7"],
        [feed, 500, "95_1"],
        [feed, 2, "50_1"],
        [[{"id": 1, "created_at": 5}], 1, None],
    ])([{"id": 9, "created_at": 100}, {"id": 8, "created_at": 100}, {"id": 5, "created_at": 100},
        {"id": 7, "created_at": 95}, {"id": 6, "created_at": 90}, {"id": 4, "created_at": 90},
        {"id": 3, "created_at": 80}, {"id": 2, "created_at": 70}]),
    explain=["First page: three newest, and a cursor pointing at the third.",
             "Continue after (100, 8): id 5 shares the timestamp but sorts after it."])

# ---------------------------------------------------------------------------------------------------------------
# 15 Filtering, sorting, searching
problem(15, "query-filters", "Apply filter, sort and search", "Hard", """
Collection endpoints usually accept a query string such as `?status=active&min_price=10&sort=-price,name&q=lap`. Write `applyQuery(items, query)` that applies one to a list of flat objects (values are strings or integers, every item has an integer `id` and a string `name`) and returns the resulting `id`s.

Parse `query` by splitting on `&` (skip empty parts) and each part at the first `=` (no `=` means the value is `""`). Do not percent-decode. Then, in the order the parameters appear:

- `q=<text>`: keep items whose `name` contains `text`, case-insensitively.
- `min_<field>=<n>` / `max_<field>=<n>`: keep items whose `field` is a number `>= n` / `<= n` (items without a numeric value are dropped).
- `sort=<spec>`: comma-separated fields, each optionally prefixed with `-` for descending. Sorting is applied **after** all filters, regardless of where `sort` appears; it is stable, and earlier fields take priority. Strings compare by character code, numbers numerically. Every item has every sort field. If `sort` repeats, the last wins.
- any other `<field>=<value>`: keep items that have `field` and whose value, converted to a string, equals `value` exactly.

Without `sort`, keep the input order.
""", fn=("applyQuery", "apply_query"), params=["items", "query"],
    constraints=["0 <= items.length <= 100", "Numbers in the query are integers"],
    hints=["Filters first, in order; remember the sort spec and apply it at the end.",
           "Multi-key stable sort: sort by the last key first, then the one before, … (or one comparator that walks the keys)."],
    js=r"""
function applyQuery(items, query) {
  let rows = items.slice();
  let sortSpec = null;
  for (const part of query.split("&")) {
    if (!part) continue;
    const e = part.indexOf("=");
    const k = e < 0 ? part : part.slice(0, e);
    const v = e < 0 ? "" : part.slice(e + 1);
    if (k === "q") {
      const needle = v.toLowerCase();
      rows = rows.filter((r) => String(r.name).toLowerCase().includes(needle));
    } else if (k === "sort") {
      sortSpec = v.split(",").filter(Boolean);
    } else if (k.startsWith("min_") || k.startsWith("max_")) {
      const f = k.slice(4), b = Number(v), isMin = k.startsWith("min_");
      rows = rows.filter((r) => typeof r[f] === "number" && (isMin ? r[f] >= b : r[f] <= b));
    } else {
      rows = rows.filter((r) => Object.prototype.hasOwnProperty.call(r, k) && String(r[k]) === v);
    }
  }
  if (sortSpec) {
    rows.sort((a, b) => {
      for (const key of sortSpec) {
        const desc = key.startsWith("-");
        const f = desc ? key.slice(1) : key;
        if (a[f] < b[f]) return desc ? 1 : -1;
        if (a[f] > b[f]) return desc ? -1 : 1;
      }
      return 0;
    });
  }
  return rows.map((r) => r.id);
}
""", py=r"""
def apply_query(items, query):
    rows = list(items)
    sort_spec = None
    for part in query.split("&"):
        if not part:
            continue
        k, _, v = part.partition("=")
        if k == "q":
            needle = v.lower()
            rows = [r for r in rows if needle in str(r.get("name", "")).lower()]
        elif k == "sort":
            sort_spec = [s for s in v.split(",") if s]
        elif k.startswith("min_") or k.startswith("max_"):
            f, b, is_min = k[4:], float(v), k.startswith("min_")
            rows = [r for r in rows
                    if isinstance(r.get(f), (int, float)) and not isinstance(r.get(f), bool)
                    and (r[f] >= b if is_min else r[f] <= b)]
        else:
            rows = [r for r in rows if k in r and str(r[k]) == v]
    if sort_spec:
        for key in reversed(sort_spec):
            desc = key.startswith("-")
            f = key[1:] if desc else key
            rows.sort(key=lambda r: r[f], reverse=desc)
    return [r["id"] for r in rows]
""", tests=(lambda cat: [
        [cat, "status=active&sort=-price"],
        [cat, "q=LAP&min_price=500"],
        [cat, ""],
        [cat, "sort=brand,-price,name"],
        [cat, "sort=name&status=active&sort=price"],
        [cat, "max_price=99&min_price=20&sort=id"],
        [cat, "brand=acme&status=archived"],
        [cat, "stock=0"],
        [cat, "color=red"],
        [cat, "q=&&sort=-stock,id"],
        [cat, "min_brand=1"],
    ])([{"id": 1, "name": "Laptop Pro", "price": 1500, "brand": "acme", "status": "active", "stock": 3},
        {"id": 2, "name": "Lap desk", "price": 40, "brand": "zen", "status": "active", "stock": 0},
        {"id": 3, "name": "USB cable", "price": 9, "brand": "acme", "status": "archived", "stock": 120},
        {"id": 4, "name": "laptop Air", "price": 999, "brand": "acme", "status": "active", "stock": 0},
        {"id": 5, "name": "Mouse", "price": 25, "brand": "zen", "status": "draft", "stock": 50},
        {"id": 6, "name": "Monitor", "price": 300, "brand": "acme", "status": "active", "stock": 3}]),
    explain=["Active items, most expensive first.", "Case-insensitive search, then a numeric lower bound."])

# ---------------------------------------------------------------------------------------------------------------
# 16 Versioning
problem(16, "version-resolution", "Resolve the API version", "Medium", """
APIs evolve, and clients pin a version in one of several places. Write `resolveVersion(request, supported, deprecated, fallback)` that picks the version for a request. `request` has `path`, `headers` (object; header names in any case) and `query` (object).

Look in this order and use the **first source present**:

1. `path`: the path starts with `/v<digits>` followed by `/` or the end (e.g. `/v2/users`). Source `"path"`.
2. header `api-version` (any case). Source `"header"`.
3. header `accept` (any case) containing `application/vnd.acme.v<digits>+json`. Source `"accept"`.
4. query parameter `version`. Source `"query"`.
5. none of these → `fallback`, source `"default"`.

For sources 2 and 4 the value must match `v?<digits>` (e.g. `3` or `v3`); otherwise return `{status: 400, error: "invalid version"}`. If the version is not in `supported`, return `{status: 400, error: "unsupported version <n>"}`. Otherwise return `{version: n, source, deprecated: <n is in deprecated>}` (a real server would then add `Deprecation` and `Sunset` headers).
""", fn=("resolveVersion", "resolve_version"), params=["request", "supported", "deprecated", "fallback"],
    hints=["Lowercase the header names into a new object first.", "Regexes: `^/v(\\d+)(/|$)`, `^v?(\\d+)$`, `application/vnd\\.acme\\.v(\\d+)\\+json`."],
    js=r"""
function resolveVersion(request, supported, deprecated, fallback) {
  const headers = {};
  for (const [k, v] of Object.entries(request.headers || {})) headers[k.toLowerCase()] = v;
  const query = request.query || {};
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  let v, source;
  const pm = /^\/v(\d+)(\/|$)/.exec(request.path || "");
  const am = has(headers, "accept") ? /application\/vnd\.acme\.v(\d+)\+json/.exec(headers["accept"]) : null;
  if (pm) { v = Number(pm[1]); source = "path"; }
  else if (has(headers, "api-version") || (!am && has(query, "version"))) {
    const isHeader = has(headers, "api-version");
    const raw = String(isHeader ? headers["api-version"] : query.version);
    const m = /^v?(\d+)$/.exec(raw);
    if (!m) return { status: 400, error: "invalid version" };
    v = Number(m[1]); source = isHeader ? "header" : "query";
  } else if (am) { v = Number(am[1]); source = "accept"; }
  else { v = fallback; source = "default"; }
  if (!supported.includes(v)) return { status: 400, error: `unsupported version ${v}` };
  return { version: v, source, deprecated: deprecated.includes(v) };
}
""", py=r"""
import re


def resolve_version(request, supported, deprecated, fallback):
    headers = {k.lower(): v for k, v in (request.get("headers") or {}).items()}
    query = request.get("query") or {}
    pm = re.match(r"/v(\d+)(/|$)", request.get("path") or "")
    am = re.search(r"application/vnd\.acme\.v(\d+)\+json", headers["accept"]) if "accept" in headers else None

    def parse(raw):
        m = re.fullmatch(r"v?(\d+)", str(raw))
        return int(m.group(1)) if m else None

    if pm:
        v, source = int(pm.group(1)), "path"
    elif "api-version" in headers:
        v, source = parse(headers["api-version"]), "header"
    elif am:
        v, source = int(am.group(1)), "accept"
    elif "version" in query:
        v, source = parse(query["version"]), "query"
    else:
        v, source = fallback, "default"
    if v is None:
        return {"status": 400, "error": "invalid version"}
    if v not in supported:
        return {"status": 400, "error": f"unsupported version {v}"}
    return {"version": v, "source": source, "deprecated": v in deprecated}
""", tests=[
        [{"path": "/v2/users", "headers": {}, "query": {}}, [1, 2, 3], [1], 3],
        [{"path": "/users", "headers": {"API-Version": "v1"}, "query": {"version": "3"}}, [1, 2, 3], [1], 3],
        [{"path": "/users", "headers": {}, "query": {}}, [1, 2, 3], [1], 3],
        [{"path": "/users", "headers": {"Accept": "application/vnd.acme.v2+json"}, "query": {"version": "1"}}, [1, 2, 3], [], 3],
        [{"path": "/users", "headers": {"accept": "application/json"}, "query": {"version": "v1"}}, [1, 2, 3], [1], 3],
        [{"path": "/v9/users", "headers": {}, "query": {}}, [1, 2, 3], [], 3],
        [{"path": "/users", "headers": {"Api-Version": "latest"}, "query": {}}, [1, 2], [], 2],
        [{"path": "/v2", "headers": {"api-version": "1"}, "query": {}}, [1, 2], [], 1],
        [{"path": "/v2beta/users", "headers": {}, "query": {"version": "2"}}, [1, 2], [2], 1],
        [{"path": "/users", "headers": {}, "query": {"version": "two"}}, [1, 2], [], 1],
        [{"path": "/users", "headers": {}, "query": {}}, [2, 3], [], 1],
    ], explain=["The URL wins over everything else.", "Header beats query; v1 is still served but deprecated."])

# ---------------------------------------------------------------------------------------------------------------
# 17 Rate limiting
problem(17, "sliding-window", "Sliding-window rate limiter", "Hard", """
A rate limiter protects an API from abuse and noisy neighbours. The **sliding-window log** algorithm is exact: remember the timestamps of each client's accepted requests and allow a new one only if fewer than `limit` of them fall inside the last `window` seconds.

Implement class `SlidingWindowLimiter`:

- `new SlidingWindowLimiter(limit, window)`.
- `allow(client, t)` at integer time `t` (non-decreasing per client):
  - Discard that client's timestamps `<= t - window` (they have left the window).
  - If fewer than `limit` remain, record `t` and return `{allowed: true, remaining: limit - count}` where `count` includes this request.
  - Otherwise return `{allowed: false, retry_after: oldest + window - t}`: the seconds until the oldest request leaves the window (send it as the `Retry-After` header with `429 Too Many Requests`). Rejected requests are not recorded.

Clients are independent.
""", cls="SlidingWindowLimiter",
    starter_js="class SlidingWindowLimiter {\n  constructor(limit, window) {\n    // your code\n  }\n  allow(client, t) {\n    // your code\n  }\n}\n",
    starter_py="class SlidingWindowLimiter:\n    def __init__(self, limit, window):\n        # your code\n        pass\n\n    def allow(self, client, t):\n        # your code\n        pass\n",
    constraints=["1 <= limit <= 100", "1 <= window <= 3600"],
    hints=["Keep a queue (deque) of timestamps per client; evict from the front.",
           "A timestamp equal to `t - window` is already outside the window."],
    js=r"""
class SlidingWindowLimiter {
  constructor(limit, window) { this.limit = limit; this.window = window; this.logs = new Map(); }
  allow(client, t) {
    if (!this.logs.has(client)) this.logs.set(client, []);
    const log = this.logs.get(client);
    while (log.length && log[0] <= t - this.window) log.shift();
    if (log.length < this.limit) {
      log.push(t);
      return { allowed: true, remaining: this.limit - log.length };
    }
    return { allowed: false, retry_after: log[0] + this.window - t };
  }
}
""", py=r"""
from collections import deque


class SlidingWindowLimiter:
    def __init__(self, limit, window):
        self.limit = limit
        self.window = window
        self.logs = {}

    def allow(self, client, t):
        log = self.logs.setdefault(client, deque())
        while log and log[0] <= t - self.window:
            log.popleft()
        if len(log) < self.limit:
            log.append(t)
            return {"allowed": True, "remaining": self.limit - len(log)}
        return {"allowed": False, "retry_after": log[0] + self.window - t}
""", tests=[
        [["SlidingWindowLimiter", 3, 10], ["allow", "a", 0], ["allow", "a", 1], ["allow", "a", 2], ["allow", "a", 3], ["allow", "a", 10], ["allow", "a", 11]],
        [["SlidingWindowLimiter", 1, 5], ["allow", "a", 0], ["allow", "b", 0], ["allow", "a", 4], ["allow", "a", 5]],
        [["SlidingWindowLimiter", 2, 60], ["allow", "x", 0], ["allow", "x", 30], ["allow", "x", 59], ["allow", "x", 60], ["allow", "x", 61], ["allow", "x", 89], ["allow", "x", 90]],
        [["SlidingWindowLimiter", 5, 1], ["allow", "c", 7], ["allow", "c", 7], ["allow", "c", 7], ["allow", "c", 7], ["allow", "c", 7], ["allow", "c", 7], ["allow", "c", 8]],
        [["SlidingWindowLimiter", 2, 10], ["allow", "a", 0], ["allow", "a", 5], ["allow", "a", 6], ["allow", "a", 7], ["allow", "a", 10], ["allow", "a", 14], ["allow", "a", 15]],
        [["SlidingWindowLimiter", 1, 100], ["allow", "k", 1000]],
        [["SlidingWindowLimiter", 3, 10], ["allow", "a", 0], ["allow", "b", 1], ["allow", "a", 2], ["allow", "a", 3], ["allow", "a", 4], ["allow", "b", 4], ["allow", "a", 12]],
    ], explain=["Three allowed, the fourth waits until t=10 when the request from t=0 expires."])

# ---------------------------------------------------------------------------------------------------------------
# 18 REST vs GraphQL vs gRPC
problem(18, "field-projection", "GraphQL-style field projection", "Hard", """
REST endpoints return fixed shapes, which leads to over-fetching. GraphQL lets the client name exactly the fields it wants. Write `project(data, selection)` that applies a GraphQL-like selection set to nested JSON.

Selection grammar: `{ field field { subfield ... } alias: field ... }`. Tokens are `{`, `}`, `:` and names (`[A-Za-z_][A-Za-z0-9_]*`); whitespace and commas are ignored. A field may be written `alias: name`, which reads `name` but outputs it under `alias`. A field followed by `{ ... }` has a sub-selection.

Applying a selection to a value:

- `null` → `null`.
- a list → the selection applied to each element.
- an object → a new object with exactly the selected output keys, in selection order. A missing field is `null`. A field with a sub-selection is projected recursively; a field without one is copied as is.
- any other value (number, string, boolean) → returned unchanged.
""", fn=("project", "project"), params=["data", "selection"],
    constraints=["Selections are well-formed", "Depth <= 6"],
    hints=["Tokenise with one regex, then write a recursive-descent `parseSet()` that returns a list of (outKey, field, sub).",
           "After reading a name, peek: `:` means it was an alias; `{` means a sub-selection follows."],
    js=r"""
function project(data, selection) {
  const tokens = selection.match(/[{}:]|[A-Za-z_][A-Za-z0-9_]*/g) || [];
  let pos = 0;
  function parseSet() {
    pos++; // skip "{"
    const fields = [];
    while (tokens[pos] !== "}") {
      let out = tokens[pos++], name = out;
      if (tokens[pos] === ":") { pos++; name = tokens[pos++]; }
      let sub = null;
      if (tokens[pos] === "{") sub = parseSet();
      fields.push([out, name, sub]);
    }
    pos++; // skip "}"
    return fields;
  }
  const tree = parseSet();
  function apply(v, fields) {
    if (v === null || v === undefined) return null;
    if (Array.isArray(v)) return v.map((x) => apply(x, fields));
    if (typeof v !== "object") return v;
    const o = {};
    for (const [out, name, sub] of fields) {
      const x = Object.prototype.hasOwnProperty.call(v, name) ? v[name] : null;
      o[out] = sub ? apply(x, sub) : x;
    }
    return o;
  }
  return apply(data, tree);
}
""", py=r"""
import re


def project(data, selection):
    tokens = re.findall(r"[{}:]|[A-Za-z_][A-Za-z0-9_]*", selection)
    pos = 0

    def parse_set():
        nonlocal pos
        pos += 1  # skip "{"
        fields = []
        while tokens[pos] != "}":
            out = name = tokens[pos]
            pos += 1
            if pos < len(tokens) and tokens[pos] == ":":
                name = tokens[pos + 1]
                pos += 2
            sub = None
            if pos < len(tokens) and tokens[pos] == "{":
                sub = parse_set()
            fields.append((out, name, sub))
        pos += 1  # skip "}"
        return fields

    tree = parse_set()

    def apply(v, fields):
        if v is None:
            return None
        if isinstance(v, list):
            return [apply(x, fields) for x in v]
        if not isinstance(v, dict):
            return v
        o = {}
        for out, name, sub in fields:
            x = v.get(name)
            o[out] = apply(x, sub) if sub is not None else x
        return o

    return apply(data, tree)
""", tests=(lambda user: [
        [user, "{ id name }"],
        [user, "{ name posts { title } }"],
        [user, "{ handle: name, posts { headline: title comments { by } } }"],
        [user, "{ id email manager { name } }"],
        [[user, {"id": 2, "name": "Bo", "posts": []}], "{ id posts { id } }"],
        [user, "{ address { city geo { lat } } }"],
        [None, "{ id }"],
        [user, "{ id { x } name }"],
        [user, "{a:id,b:id}"],
    ])({"id": 1, "name": "Ada", "email": "ada@example.com", "manager": None,
        "address": {"city": "London", "zip": "N1", "geo": {"lat": 51, "lng": 0}},
        "posts": [{"id": 10, "title": "Engines", "comments": [{"by": "Bo", "text": "nice"}]},
                  {"id": 11, "title": "Notes", "comments": []}]}),
    explain=["Only the two requested fields come back.", "The sub-selection is applied to every post in the list."])

# ---------------------------------------------------------------------------------------------------------------
# 19 Webhooks and real-time
problem(19, "webhook-retries", "Webhook retry schedule", "Medium", """
A webhook is an HTTP callback: when an event happens, your server POSTs it to the subscriber's URL. Networks and receivers fail, so delivery is **at-least-once** with exponential backoff, and the response code decides what to do next.

Write `deliveryPlan(statuses, base, cap, maxAttempts)` that simulates delivery of one event. Attempt `n` (0-based) happens at time `times[n]`; the first attempt is at `0`. `statuses[n]` is the receiver's answer to attempt `n` (`0` means timeout/connection error); if `statuses` runs out, treat further answers as `503`.

After each attempt:

- `2xx` → stop, outcome `"delivered"`.
- `410 Gone` → stop, outcome `"unsubscribed"` (the receiver asked to remove the endpoint).
- any other `4xx` except `408` and `429` → stop, outcome `"failed"` (a permanent error; retrying will not help).
- anything else (`0`, `408`, `429`, `5xx`, …) → retry after `min(cap, base * 2^n)` seconds.

Stop after `maxAttempts` attempts with outcome `"exhausted"`. Return `{attempts: times, outcome}`.
""", fn=("deliveryPlan", "delivery_plan"), params=["statuses", "base", "cap", "maxAttempts"],
    constraints=["1 <= maxAttempts <= 20", "1 <= base <= cap <= 86400"],
    hints=["Loop `n` from 0 to maxAttempts-1, record the time, classify the status, then add the backoff."],
    js=r"""
function deliveryPlan(statuses, base, cap, maxAttempts) {
  const times = [];
  let t = 0;
  for (let n = 0; n < maxAttempts; n++) {
    times.push(t);
    const s = n < statuses.length ? statuses[n] : 503;
    if (s >= 200 && s < 300) return { attempts: times, outcome: "delivered" };
    if (s === 410) return { attempts: times, outcome: "unsubscribed" };
    if (s >= 400 && s < 500 && s !== 408 && s !== 429) return { attempts: times, outcome: "failed" };
    t += Math.min(cap, base * 2 ** n);
  }
  return { attempts: times, outcome: "exhausted" };
}
""", py=r"""
def delivery_plan(statuses, base, cap, max_attempts):
    times = []
    t = 0
    for n in range(max_attempts):
        times.append(t)
        s = statuses[n] if n < len(statuses) else 503
        if 200 <= s < 300:
            return {"attempts": times, "outcome": "delivered"}
        if s == 410:
            return {"attempts": times, "outcome": "unsubscribed"}
        if 400 <= s < 500 and s not in (408, 429):
            return {"attempts": times, "outcome": "failed"}
        t += min(cap, base * 2 ** n)
    return {"attempts": times, "outcome": "exhausted"}
""", tests=[
        [[500, 0, 200], 10, 3600, 8],
        [[], 1, 4, 5],
        [[204], 30, 60, 3],
        [[503, 410, 200], 5, 100, 5],
        [[429, 408, 404], 2, 100, 10],
        [[500, 500, 500, 500, 500, 500, 500, 500, 500, 500], 60, 3600, 10],
        [[401], 1, 1, 1],
        [[502, 299], 7, 7, 2],
        [[0], 3, 1000, 1],
    ], explain=["Retries after 10s then 20s; the third attempt succeeds.", "Backoff 1, 2, 4, then capped at 4."])

# ---------------------------------------------------------------------------------------------------------------
# 20 Documentation and error design
problem(20, "error-envelope", "Consistent error envelope", "Medium", """
Good APIs return every error in one predictable shape (RFC 9457 "Problem Details" is the standard), with a stable machine-readable `code`, a human `detail`, and a request id to quote to support.

Different layers of a request report raw errors: `{kind, ...}` with kind `validation` (`field`, `message`), `unauthenticated`, `forbidden`, `not_found` (`resource`, `id`), `conflict` (`message`) or `internal` (`message`). An unknown kind counts as `internal`.

Write `errorEnvelope(errors, requestId)` (`errors` is non-empty). Pick the winning kind by priority `internal > unauthenticated > forbidden > not_found > conflict > validation`, then return `{status, body}` where `body` has:

- `type`: `"https://errors.example.com/" + code`; `title`, `status`, `code`:
  - internal → 500, `Internal Server Error`, `internal_error`
  - unauthenticated → 401, `Unauthorized`, `unauthenticated`
  - forbidden → 403, `Forbidden`, `forbidden`
  - not_found → 404, `Not Found`, `not_found`
  - conflict → 409, `Conflict`, `conflict`
  - validation → 422, `Unprocessable Content`, `validation_failed`
- `detail`:
  - internal: always `"An unexpected error occurred"` (never leak internal messages)
  - not_found: `"<resource> <id> was not found"` from the first not_found error
  - validation: `"<n> validation error"` or `"<n> validation errors"` (n = number of validation errors; singular when n is 1)
  - others: the first error of that kind's `message`, or the title if it has none
- `request_id`: `requestId`
- for validation only, `errors`: `[{field, message}]` for every validation error, sorted by field then message.
""", fn=("errorEnvelope", "error_envelope"), params=["errors", "requestId"],
    hints=["A table from kind to (status, title, code) plus a priority list keeps this short.",
           "Normalise unknown kinds to `internal` before choosing the winner."],
    js=r"""
function errorEnvelope(errors, requestId) {
  const META = {
    internal: [500, "Internal Server Error", "internal_error"],
    unauthenticated: [401, "Unauthorized", "unauthenticated"],
    forbidden: [403, "Forbidden", "forbidden"],
    not_found: [404, "Not Found", "not_found"],
    conflict: [409, "Conflict", "conflict"],
    validation: [422, "Unprocessable Content", "validation_failed"],
  };
  const ORDER = ["internal", "unauthenticated", "forbidden", "not_found", "conflict", "validation"];
  const norm = errors.map((e) => ({ ...e, kind: Object.prototype.hasOwnProperty.call(META, e.kind) ? e.kind : "internal" }));
  const kind = ORDER.find((k) => norm.some((e) => e.kind === k));
  const [status, title, code] = META[kind];
  const mine = norm.filter((e) => e.kind === kind);
  let detail;
  if (kind === "internal") detail = "An unexpected error occurred";
  else if (kind === "not_found") detail = `${mine[0].resource} ${mine[0].id} was not found`;
  else if (kind === "validation") detail = `${mine.length} validation error${mine.length === 1 ? "" : "s"}`;
  else detail = typeof mine[0].message === "string" ? mine[0].message : title;
  const body = { type: "https://errors.example.com/" + code, title, status, code, detail, request_id: requestId };
  if (kind === "validation") {
    body.errors = mine.map((e) => ({ field: e.field, message: e.message }))
      .sort((a, b) => (a.field < b.field ? -1 : a.field > b.field ? 1 : a.message < b.message ? -1 : a.message > b.message ? 1 : 0));
  }
  return { status, body };
}
""", py=r"""
def error_envelope(errors, request_id):
    meta = {
        "internal": (500, "Internal Server Error", "internal_error"),
        "unauthenticated": (401, "Unauthorized", "unauthenticated"),
        "forbidden": (403, "Forbidden", "forbidden"),
        "not_found": (404, "Not Found", "not_found"),
        "conflict": (409, "Conflict", "conflict"),
        "validation": (422, "Unprocessable Content", "validation_failed"),
    }
    order = ["internal", "unauthenticated", "forbidden", "not_found", "conflict", "validation"]
    norm = [dict(e, kind=e.get("kind") if e.get("kind") in meta else "internal") for e in errors]
    kind = next(k for k in order if any(e["kind"] == k for e in norm))
    status, title, code = meta[kind]
    mine = [e for e in norm if e["kind"] == kind]
    if kind == "internal":
        detail = "An unexpected error occurred"
    elif kind == "not_found":
        detail = f"{mine[0]['resource']} {mine[0]['id']} was not found"
    elif kind == "validation":
        detail = f"{len(mine)} validation error{'' if len(mine) == 1 else 's'}"
    else:
        detail = mine[0]["message"] if isinstance(mine[0].get("message"), str) else title
    body = {"type": "https://errors.example.com/" + code, "title": title, "status": status, "code": code,
            "detail": detail, "request_id": request_id}
    if kind == "validation":
        body["errors"] = sorted(({"field": e["field"], "message": e["message"]} for e in mine),
                                key=lambda x: (x["field"], x["message"]))
    return {"status": status, "body": body}
""", tests=[
        [[{"kind": "validation", "field": "email", "message": "must be an email"},
          {"kind": "validation", "field": "age", "message": "must be >= 18"}], "req_1"],
        [[{"kind": "not_found", "resource": "order", "id": "42"}, {"kind": "validation", "field": "x", "message": "bad"}], "req_2"],
        [[{"kind": "validation", "field": "a", "message": "m"}, {"kind": "internal", "message": "NullPointerException at Db.java:42"}], "req_3"],
        [[{"kind": "forbidden"}], "req_4"],
        [[{"kind": "conflict", "message": "version mismatch: expected 3, got 2"}, {"kind": "forbidden", "message": "not your order"}], "req_5"],
        [[{"kind": "validation", "field": "name", "message": "too long"}], "req_6"],
        [[{"kind": "teapot", "message": "secret stack"}], "req_7"],
        [[{"kind": "unauthenticated", "message": "token expired"}, {"kind": "not_found", "resource": "user", "id": "7"}], "req_8"],
        [[{"kind": "validation", "field": "b", "message": "z"}, {"kind": "validation", "field": "a", "message": "y"},
          {"kind": "validation", "field": "b", "message": "a"}], "req_9"],
        [[{"kind": "conflict"}], "req_10"],
    ], explain=["Two validation errors, sorted by field."])




# =================================================================================================================
# Lessons
LESSONS = []


def Q(q, options, answer, why):
    return {"q": q, "options": options, "answer": answer, "why": why}


def lesson(title, summary, key_points, quiz, a_title, brief, deliverables, rubric):
    n = len(LESSONS) + 1
    pid = next(p["id"] for p in PROBLEMS if p["lesson"] == f"apis-{n:02d}")
    # spread the right answer across positions deterministically (the source lists are easier to write answer-first)
    for j, q in enumerate(quiz):
        opts = list(q["options"])
        right = opts.pop(q["answer"])
        target = (n * 3 + j * 5 + 1) % (len(opts) + 1)
        opts.insert(target, right)
        q["options"], q["answer"] = opts, target
    LESSONS.append({"id": f"apis-{n:02d}", "title": title, "summary": summary, "keyPoints": key_points, "quiz": quiz,
                    "assignment": {"title": a_title, "brief": brief, "deliverables": deliverables, "rubric": rubric},
                    "problem": pid})


lesson("What an API is",
       "An API (application programming interface) is a contract that lets one program use another's capabilities without knowing how they are implemented. For web APIs the contract is the set of URLs, methods, request and response shapes, status codes and error formats a server promises to honour. Good APIs hide internals, stay stable as the implementation changes, and validate input at the boundary so bad requests fail fast and clearly.",
       ["An API is a contract between a client and a provider: what you may ask, how to ask it, and what you get back.",
        "The implementation behind the contract can change freely as long as the contract holds; breaking it breaks every client.",
        "Web APIs are usually HTTP + JSON, but libraries, OS syscalls and message queues are APIs too.",
        "Validate requests at the boundary and report all violations at once, so clients fix them in one round trip.",
        "Design from the consumer's use cases (outside-in), not from your database tables (inside-out)."],
       [Q("A team rewrites its order service from Python to Go and keeps every endpoint, field and status code identical. What happens to existing clients?",
          ["They must upgrade their SDKs", "Nothing: the contract did not change", "They must switch to a new API version", "They lose their cached data"], 1,
          "Clients depend on the contract, not the implementation. Changing language, database or hosting is invisible if requests and responses are unchanged."),
        Q("Which of these is NOT part of a web API's contract?",
          ["The JSON field names in responses", "The status code returned when a resource is missing", "The name of the database table that stores orders", "The required request headers"], 2,
          "Storage details are implementation. Leaking table names into the contract couples clients to your internals and makes refactoring a breaking change."),
        Q("Why should a server report every validation error at once rather than the first one?",
          ["It is required by HTTP", "It lets the client fix all problems in one round trip", "It makes responses smaller", "It avoids authentication"], 1,
          "Returning only the first error forces a fix-resubmit loop per field. Aggregated errors are friendlier and cheaper for both sides."),
        Q("A mobile app team asks for an endpoint that returns exactly what one screen needs. The backend team proposes exposing each table as a CRUD endpoint instead. What is the main risk of the backend proposal?",
          ["CRUD endpoints cannot be secured", "Clients make many round trips and become coupled to the schema", "JSON cannot represent tables", "It needs GraphQL"], 1,
          "Inside-out, table-shaped APIs leak the schema and push joins to the client (chatty calls). Designing from use cases keeps the contract stable and efficient.")],
       "Write the contract for a library-loans API",
       "A city library wants a public API so third-party apps can let members search books, place holds and see their loans. Write the contract before any code: resources, endpoints, request and response shapes, and the errors a client must handle. Keep internals (database, services) out of it. Assume JSON over HTTPS.",
       ["A list of 6-10 endpoints (method + path + one-line purpose)",
        "Request and response JSON examples for 'place a hold' and 'list my loans'",
        "A table of the error cases a client must handle, with the status code for each",
        "Three things you deliberately left out of the contract and why"],
       ["Endpoints are named after resources and use cases, not tables", "Every endpoint has a success and at least one failure example",
        "No internal details (table names, service names, stack traces) appear in responses", "A newcomer could build a client from the document alone"])

lesson("Request lifecycle",
       "A single API call travels a long path: DNS resolution, a TCP connection, a TLS handshake, then the HTTP request through load balancers, gateways and middleware to a handler, and the response all the way back. Each hop adds latency and a place to fail, which is why connection reuse, timeouts and observability (request ids, tracing) matter. Knowing the lifecycle lets you explain where time goes and where to look when something breaks.",
       ["Client side: DNS lookup → TCP handshake (1 RTT) → TLS handshake (1 RTT with TLS 1.3) → send request.",
        "Keep-alive and HTTP/2 connection reuse skip the handshakes for later requests; cold starts pay them all.",
        "Server side: load balancer → API gateway (auth, rate limit) → middleware (logging, parsing) → handler → data stores.",
        "An HTTP/1.1 message is a start line, headers, an empty line, then an optional body.",
        "Propagate a request id (e.g. `X-Request-Id` or W3C `traceparent`) through every hop so one call can be traced end to end.",
        "Set timeouts at every hop, each shorter than the caller's, or slow dependencies pile up requests."],
       [Q("With TLS 1.3 over TCP and no connection reuse, how many round trips pass before the client can send its first HTTP request byte (ignoring DNS)?",
          ["0", "1", "2", "4"], 2,
          "One RTT for the TCP handshake and one for the TLS 1.3 handshake. TLS 1.2 needed two RTTs, making it three in total; HTTP/3 over QUIC merges them."),
        Q("Users report that only the first request after opening the app is slow. What is the most likely cause?",
          ["The database is overloaded", "Connection setup (DNS, TCP, TLS) on a cold connection", "The JSON is too large", "The server uses the wrong status code"], 1,
          "Later requests reuse the warm connection. Pre-connecting, keep-alive and session resumption hide that one-time cost."),
        Q("Where is authentication and rate limiting usually enforced in a well-structured API stack?",
          ["Inside each handler", "In the database", "At the API gateway / middleware, before the handler", "In the client SDK"], 2,
          "Cross-cutting concerns belong at the edge so every route gets them consistently and bad traffic is rejected before it costs anything."),
        Q("Service A (timeout 2s) calls B, which calls C. B's call to C has a 5s timeout. What goes wrong when C is slow?",
          ["Nothing", "B keeps working on requests A has already abandoned, wasting resources", "A retries faster", "C speeds up"], 1,
          "Inner timeouts should be shorter than outer ones (deadline propagation); otherwise work continues for callers who have already given up.")],
       "Trace one request end to end",
       "Pick a real API call you use (for example, loading a profile in an app). Draw its full lifecycle from the client to the database and back, naming every hop: DNS, TCP, TLS, CDN or load balancer, gateway, middleware, handler, caches and stores. Estimate the latency of each hop, mark where a request id is created and forwarded, and choose a timeout per hop.",
       ["A sequence diagram of the request with every hop", "A latency budget table (hop, estimated ms, cold vs warm)",
        "Timeout values per hop with a one-line justification", "The raw HTTP request and response as text"],
       ["Handshake costs are separated from per-request costs", "Inner timeouts are shorter than outer ones",
        "A request id flows through every hop", "The raw HTTP message has a valid start line, headers and blank line"])

lesson("HTTP methods",
       "HTTP methods tell the server what to do with a resource: GET reads, POST creates or triggers, PUT replaces, PATCH partially updates, DELETE removes. Their semantics are a contract with every cache, proxy and retry library in between: safe methods have no side effects, and idempotent methods can be repeated without changing the result. Using the wrong method breaks caching, prefetching and safe retries.",
       ["Safe (read-only): GET, HEAD, OPTIONS, TRACE. Crawlers and prefetchers may call them freely.",
        "Idempotent (same effect once or many times): all safe methods plus PUT and DELETE.",
        "POST and PATCH are neither by default; make them retry-safe with an Idempotency-Key.",
        "PUT replaces the whole resource at a known URI; POST creates under a collection and the server picks the id.",
        "GET responses are cacheable by default; never change state on GET (think of a link prefetcher deleting rows)."],
       [Q("Which method should a client use to replace a user's whole profile document at `/users/42`?",
          ["POST", "PATCH", "PUT", "GET"], 2,
          "PUT sends the full new representation to a known URI and is idempotent. PATCH sends only changes; POST is for creating in a collection."),
        Q("Is `DELETE /orders/7` idempotent if the second call returns 404?",
          ["No, because the status code changed", "Yes: idempotency is about server state, not identical responses", "Only if it returns 204 both times", "Only over HTTP/2"], 1,
          "After one or many DELETEs, the order is gone. The response may differ; the effect on the server is the same."),
        Q("A web app exposes `GET /emails/9/delete`. What can go wrong?",
          ["Nothing", "Browsers, crawlers or link prefetchers may delete emails just by following links", "GET cannot have a path parameter", "It will always return 405"], 1,
          "GET is promised to be safe, so agents call it freely and caches may replay it. State changes belong in POST/DELETE."),
        Q("A network timeout hits during `POST /payments`. Why is blind retrying dangerous, and what fixes it?",
          ["POST is cacheable; disable caching", "POST is not idempotent; send an Idempotency-Key so the server can dedupe", "POST is safe; it is fine", "Switch to GET"], 1,
          "The first request may have succeeded. With an idempotency key, the server replays the original response instead of charging twice.")],
       "Map methods for a ride-sharing API",
       "Design the method and path for every operation of a ride-sharing API: request a ride, cancel it, update the pickup point, rate the driver, list past rides, and replace saved payment preferences. For each, state whether it is safe and idempotent, and how a client should retry after a timeout.",
       ["A table: operation, method, path, safe?, idempotent?", "Retry strategy for each non-idempotent call",
        "One example request/response pair for PATCH vs PUT on the same resource"],
       ["No state change happens on GET", "PUT vs PATCH is used correctly", "Every non-idempotent call has a dedupe plan"])

lesson("Status codes",
       "Status codes are the machine-readable verdict of a request: 2xx success, 3xx redirection, 4xx the client's fault, 5xx the server's fault. Clients, proxies, retry libraries and dashboards act on them before reading any body, so the precise code matters: 401 vs 403, 404 vs 405, 400 vs 422, 429 vs 503. A small, consistent set used precisely beats a creative one.",
       ["2xx: 200 OK, 201 Created (+ Location), 202 Accepted (async), 204 No Content.",
        "4xx are client errors and should not be retried unchanged; 5xx are server errors and often can be (with backoff).",
        "401 = not authenticated (who are you?); 403 = authenticated but not allowed.",
        "400 = malformed request; 422 = well-formed but semantically invalid; 409 = conflicts with current state.",
        "429 Too Many Requests and 503 Service Unavailable should carry Retry-After.",
        "Never return 200 with an error in the body: it hides failures from every tool in the chain."],
       [Q("A logged-in user requests another customer's invoice. Which status is most appropriate (assuming you do not need to hide its existence)?",
          ["401", "403", "404", "400"], 1,
          "They are authenticated (so not 401) but not permitted. Returning 404 instead is a valid choice when you want to hide that the resource exists."),
        Q("A client POSTs syntactically valid JSON, but `end_date` is before `start_date`. Which code fits best?",
          ["400", "409", "422", "500"], 2,
          "The body parses, so it is not malformed (400); it fails semantic validation, which is what 422 means."),
        Q("A report is queued for generation and will be ready in a few minutes. What should the POST return?",
          ["200 with the report", "201 Created", "202 Accepted with a status URL", "204 No Content"], 2,
          "202 says the request was accepted for processing but is not done; return a link the client can poll or a webhook it will receive."),
        Q("Which pair should a generic HTTP client typically retry automatically (with backoff)?",
          ["400 and 404", "401 and 403", "503 and 429", "201 and 204"], 2,
          "Both signal a temporary condition and can carry Retry-After. Retrying 4xx validation or auth errors unchanged just fails again.")],
       "Build the status-code playbook for your team",
       "Your team keeps arguing about status codes. Write a one-page playbook for a typical CRUD + payments API: list the codes you will use, when to use each, and which the client should retry. Cover at least: create, read missing item, update with stale version, invalid input, expired token, insufficient role, rate limit, dependency outage.",
       ["A table: scenario → status code → retryable? → body example", "A decision flowchart (text or drawing) for choosing a 4xx",
        "Three anti-patterns you will forbid, with reasons"],
       ["401 and 403 are used correctly", "400, 409 and 422 are distinguished", "Every retryable code mentions Retry-After or backoff"])

lesson("Headers",
       "Headers carry metadata about a request or response: content type, authentication, caching rules, content negotiation, tracing and more. Names are case-insensitive and may repeat, which matters when you parse them. Many API features (conditional requests, compression, CORS, rate-limit info) are implemented purely with headers, keeping the body for the resource itself.",
       ["Header names are case-insensitive; HTTP/2 and HTTP/3 send them lowercase.",
        "Content-Type describes the body you send; Accept says what you can receive (with q-values for preference).",
        "Caching: Cache-Control, ETag + If-None-Match (304 Not Modified), Last-Modified + If-Modified-Since.",
        "Optimistic concurrency: send If-Match with the ETag you read; the server answers 412 if it changed.",
        "Use standard headers before inventing X- headers; the X- prefix is deprecated for new headers (RFC 6648)."],
       [Q("A client sends `Accept: application/json` but the endpoint can only produce CSV. What should the server return?",
          ["200 with CSV", "406 Not Acceptable", "415 Unsupported Media Type", "400 Bad Request"], 1,
          "406 is for unacceptable response formats. 415 is the other direction: the request body's Content-Type is unsupported."),
        Q("Two users edit the same document. How do you stop the second save from silently overwriting the first?",
          ["Use POST instead of PUT", "Send If-Match with the ETag read; the server returns 412 if it changed", "Add Cache-Control: no-store", "Use a longer timeout"], 1,
          "Conditional requests implement optimistic locking without server-side locks."),
        Q("A client re-fetches a large unchanged resource every minute. Which headers save bandwidth?",
          ["Authorization", "If-None-Match with the ETag, answered by 304", "Content-Length", "Accept-Language"], 1,
          "A 304 response has no body, so only headers travel when nothing changed."),
        Q("Your header parser does `headers['Content-Type']` and fails for some clients. Why?",
          ["Clients send invalid JSON", "Header names are case-insensitive; HTTP/2 clients send `content-type`", "Content-Type is optional in HTTP/1.1", "The value has q-parameters"], 1,
          "Always normalise header names (usually to lowercase) before lookups.")],
       "Design the header set for a document API",
       "You are building a collaborative documents API. Decide which headers clients and servers exchange for: authentication, content negotiation (JSON and Markdown), caching of reads, safe concurrent edits, tracing, and rate-limit feedback. Write two full example exchanges (a conditional GET and a conflicting PUT).",
       ["A table of headers: name, direction, purpose, example value", "A full conditional GET exchange that returns 304",
        "A full PUT exchange that returns 412 and how the client recovers"],
       ["Uses standard headers (ETag, If-Match, Cache-Control) instead of custom ones", "Shows the 304 and 412 flows correctly",
        "Header names are treated as case-insensitive"])

lesson("REST principles",
       "REST (Representational State Transfer) is an architectural style: model the domain as resources identified by URIs, manipulate them through a uniform interface (standard methods and status codes), keep interactions stateless, and make responses cacheable. In practice 'RESTful' means nouns in paths, methods for verbs, sensible status codes and predictable collections. It trades some flexibility for an API that every HTTP tool already understands.",
       ["Resources are nouns: `/orders/42/items`, not `/getOrderItems?id=42`.",
        "Use plural collections (`/orders`) and item URIs (`/orders/{id}`); nest only for real containment, at most 1-2 levels.",
        "The uniform interface (GET/POST/PUT/PATCH/DELETE + status codes) is what lets caches and tools work without custom knowledge.",
        "Return 404 for an unknown URI and 405 + Allow for a known URI with an unsupported method.",
        "For actions that are not CRUD, model a sub-resource (`POST /orders/42/cancellation`) or accept a pragmatic verb endpoint."],
       [Q("Which URI is the most RESTful way to fetch the items of order 42?",
          ["GET /getOrderItems?order=42", "GET /orders/42/items", "POST /orders/items/fetch", "GET /order-items-42"], 1,
          "A nested collection under the parent resource, read with GET."),
        Q("`DELETE /users` is sent to an API where `/users` only supports GET and POST. What is the correct response?",
          ["404 Not Found", "405 Method Not Allowed with an Allow header", "400 Bad Request", "501 Not Implemented"], 1,
          "The resource exists, the method does not apply to it. 405 must list what is allowed."),
        Q("How should you model 'cancel an order' in a resource-oriented way?",
          ["GET /orders/42/cancel", "POST /orders/42/cancellation (or PATCH status)", "DELETE /orders (with id in body)", "PUT /cancel"], 1,
          "Either create a cancellation sub-resource or update the order's status. A state change must never be a GET."),
        Q("What does statelessness buy a REST API?",
          ["Smaller JSON", "Any server instance can handle any request, so horizontal scaling and failover are simple", "No need for authentication", "Automatic versioning"], 1,
          "When every request carries its own context, load balancers can route freely and servers can be replaced at will.")],
       "Design the REST surface for a food-delivery product",
       "Model restaurants, menus, carts, orders, deliveries and reviews as resources. Write every endpoint path and method, including at least two non-CRUD actions (for example, checkout and courier assignment). Explain where you nested resources and where you did not.",
       ["A resource tree diagram", "An endpoint table with method, path, success code and main error codes",
        "Your modelling of two non-CRUD actions with justification"],
       ["Paths are nouns; verbs appear only via methods or explicit action sub-resources", "Nesting is at most two levels deep",
        "404 vs 405 behaviour is specified"])

lesson("Idempotency",
       "An operation is idempotent if doing it many times has the same effect as doing it once. Networks lose responses, so clients must retry, and only idempotent operations are safe to retry blindly. GET, PUT and DELETE are idempotent by definition; for POST and PATCH, APIs add an Idempotency-Key header and store the first response so retries replay it instead of repeating the side effect.",
       ["Idempotency concerns server state, not identical responses (a second DELETE may return 404).",
        "Timeouts are ambiguous: the request may or may not have been processed, so the client must be able to retry safely.",
        "Idempotency-Key: client generates a UUID per logical operation; server stores (key → request fingerprint, response) for a TTL (often 24h).",
        "Same key + different payload is a client bug: reject it (422 or 409) rather than guess.",
        "Store the key and the side effect atomically (same transaction), or two concurrent retries can both execute."],
       [Q("A client retries `POST /charges` with the same Idempotency-Key after a timeout. The first attempt succeeded. What should the server return?",
          ["A new charge", "The stored response of the first attempt", "409 Conflict always", "500"], 1,
          "Replaying the original response makes the retry invisible: one charge, and the client learns its id."),
        Q("Which is the best source for an idempotency key?",
          ["A timestamp in seconds", "A UUID generated by the client per logical operation and reused across its retries", "The server's request id", "The user's id"], 1,
          "It must be unique per operation but identical across retries of that operation. A timestamp collides; a server id changes per attempt."),
        Q("Is `PATCH /counter {\"op\": \"increment\"}` idempotent?",
          ["Yes, PATCH always is", "No: each call increments again", "Only over HTTPS", "Only with ETags"], 1,
          "Relative updates are not idempotent. `{\"value\": 5}` would be; or add an idempotency key."),
        Q("Two retries with the same key arrive at the same moment on different servers. What prevents a double charge?",
          ["Nothing is needed", "A unique constraint / atomic insert of the key before doing the side effect", "A longer TTL", "Returning 202"], 1,
          "Claim the key atomically (insert-if-absent with a lock or unique index); the loser waits for or replays the winner's result.")],
       "Make a payments endpoint retry-safe",
       "Your `POST /payments` endpoint sometimes double-charges when mobile clients retry on flaky networks. Design the idempotency mechanism: header, storage schema, TTL, concurrency handling, and what each retry scenario returns. Include a failure-in-the-middle case (charge succeeded, storing the response failed).",
       ["Storage schema for idempotency records", "A sequence diagram for: first call, retry after success, concurrent duplicate, key reuse with different body",
        "Your answer for the failure-in-the-middle case", "Client-side retry policy (when to retry, backoff, key reuse)"],
       ["Key claim and side effect are atomic or recoverable", "Different payload with the same key is rejected",
        "Records expire after a stated TTL", "The client reuses the key only for the same logical operation"])

lesson("Statelessness",
       "In a stateless API the server keeps no client session between requests: each request carries everything needed to process it (credentials, ids, cursors). That lets any instance serve any request, so scaling out, rolling deploys and failover become trivial. State still exists, but it lives in the client (tokens, cursors) or in shared stores (database, cache), never in one server's memory.",
       ["Every request is self-contained: auth token, resource ids, pagination cursor, idempotency key.",
        "Stateless servers can be added, removed or restarted at will behind a load balancer: no sticky sessions.",
        "Signed tokens (e.g. JWT) let a server verify identity without a session lookup: verify the signature, then trust the claims.",
        "Trade-off: self-contained tokens are hard to revoke before expiry; keep them short-lived and use refresh tokens or a denylist.",
        "Verify the signature before reading any claim, and compare signatures in constant time."],
       [Q("Why do sticky sessions hurt scalability?",
          ["They use more bandwidth", "A user is pinned to one instance, so load spreads unevenly and that instance's failure loses sessions", "They require HTTPS", "They disable caching"], 1,
          "Server-held session state ties clients to instances. Stateless designs move that state to tokens or shared storage."),
        Q("A server receives a signed token whose payload says `role=admin`. What must it do before trusting that claim?",
          ["Nothing, the token is from the client", "Verify the signature with its key, then check expiry", "Look up the role in the token's header", "Base64-decode it"], 1,
          "Anyone can craft a payload. Only a valid signature proves the server (or its auth provider) issued it unchanged."),
        Q("What is the main drawback of long-lived stateless access tokens?",
          ["They are slow to verify", "They cannot be revoked easily before they expire", "They need sticky sessions", "They cannot carry claims"], 1,
          "There is no session to delete. Use short expiry plus refresh tokens, or a revocation list (which reintroduces some state)."),
        Q("Which of these is still a stateless design?",
          ["Storing the user's shopping cart in the web server's memory", "Storing the cart in Redis keyed by user id, sent with each request's token", "Using a load balancer with session affinity", "Keeping a WebSocket per user on one host for all REST calls"], 1,
          "State lives in a shared store, not in the serving instance, so any instance can handle the next request.")],
       "Remove sticky sessions from a legacy API",
       "A legacy API keeps logged-in users, carts and multi-step checkout progress in server memory, so the load balancer uses sticky sessions and deploys log everyone out. Redesign it to be stateless. Decide what goes into a token, what goes into a shared store, and how revocation and logout work.",
       ["A table of each piece of state and where it moves (token, client, shared store)", "Token format and lifetime, plus refresh flow",
        "How logout and admin revocation work", "A deploy scenario showing no user is affected"],
       ["No request depends on hitting a particular instance", "Tokens are verified before claims are used",
        "Revocation is addressed explicitly", "Token lifetime is justified"])

lesson("JSON and serialisation",
       "Serialisation turns in-memory objects into bytes on the wire and back. JSON dominates web APIs because it is human-readable and universal, but it has only six types (object, array, string, number, boolean, null), no dates, no integers beyond 2^53 in JavaScript, and no schema of its own. Good APIs pin down formats explicitly (ISO 8601 dates, string ids, consistent casing) and validate payloads against a schema.",
       ["JSON types: object, array, string, number, boolean, null. Dates, decimals and binary need conventions.",
        "JavaScript numbers are doubles: ids above 2^53 lose precision, so send large ids as strings.",
        "Use ISO 8601 / RFC 3339 timestamps in UTC (`2026-12-21T10:00:00Z`) and integer minor units for money (`amount: 1999`, `currency: \"EUR\"`).",
        "Pick one field casing (snake_case or camelCase) and keep it everywhere; distinguish null from absent on purpose.",
        "JSON Schema / OpenAPI let you validate payloads and generate docs and clients; binary formats (Protobuf, Avro) trade readability for size and speed."],
       [Q("Your API returns `\"id\": 9007199254740993` and JavaScript clients see `9007199254740992`. What happened and what is the fix?",
          ["A server bug; use floats", "Doubles cannot represent integers above 2^53 exactly; send ids as strings", "JSON forbids large numbers; use XML", "The client must use BigInt in JSON.parse automatically"], 1,
          "JSON.parse produces doubles, and integers beyond 2^53 round. Twitter famously added `id_str` for this reason."),
        Q("Which is the most robust way to represent a price in JSON?",
          ["`\"price\": 19.99`", "`\"price\": \"$19.99\"`", "`\"amount\": 1999, \"currency\": \"USD\"`", "`\"price\": [19, 99]`"], 2,
          "Integer minor units avoid floating-point rounding, and an explicit currency avoids ambiguity."),
        Q("In a PATCH body, what is the practical difference between omitting `nickname` and sending `\"nickname\": null`?",
          ["None", "Omitted means 'leave unchanged'; null means 'clear the value'", "null is invalid JSON", "Omitted means delete the user"], 1,
          "Absent and null carry different intent in partial updates (JSON Merge Patch, RFC 7396, uses exactly this rule)."),
        Q("When would you choose Protobuf over JSON for an API?",
          ["For a public browser API that third parties explore by hand", "For high-volume internal service-to-service calls where size, speed and a strict schema matter", "When you need human-readable logs", "Never; JSON is always faster"], 1,
          "Binary schema formats are smaller and faster to parse and enforce contracts, at the cost of readability and tooling for humans.")],
       "Design the payload format for an events API",
       "Define the JSON representation of a ticketing platform's Event resource: ids, title, venue, start/end times across time zones, ticket prices in several currencies, optional fields and a nested list of ticket tiers. Write a JSON Schema for it and three example payloads, including one that must fail validation.",
       ["The JSON Schema", "Two valid and one invalid example payload, with the expected validation errors",
        "A conventions list: casing, ids, timestamps, money, null vs absent"],
       ["Timestamps are ISO 8601 with offset or Z", "Money uses integer minor units plus currency", "Large ids are strings",
        "The invalid example produces the errors you listed"])

lesson("Authentication",
       "Authentication proves who is calling. APIs use API keys (identify an application), HTTP Basic (username and password, only over TLS), bearer tokens (opaque or signed, usually from OAuth 2.0 / OpenID Connect), and mutual TLS for service-to-service calls. Credentials travel in the Authorization header, never in URLs, and the server answers 401 with a WWW-Authenticate header when they are missing or invalid.",
       ["Authentication = who you are; authorisation = what you may do. 401 is for the first, 403 for the second.",
        "Send credentials in `Authorization: <scheme> <credentials>`; never in query strings (they end up in logs, history and Referer).",
        "Basic auth is only base64, not encryption: use it only over TLS, and prefer tokens.",
        "API keys identify a client application; rotate them, scope them, and hash them at rest like passwords.",
        "Bearer tokens: whoever holds them can use them, so keep them short-lived; refresh tokens get new ones.",
        "mTLS authenticates both sides with certificates and suits internal service-to-service traffic."],
       [Q("Why is `GET /data?api_key=abc123` a bad idea?",
          ["Query strings are limited to 100 chars", "URLs are logged by servers, proxies and browsers, leaking the key", "API keys must be numeric", "GET cannot carry credentials"], 1,
          "Headers are not routinely logged or put in Referer headers; URLs are."),
        Q("`Authorization: Basic YWxpY2U6czNjcmV0` is captured on plain HTTP. What can the attacker do?",
          ["Nothing, it is encrypted", "Base64-decode it to `alice:s3cret` and log in", "Only replay it once", "Brute-force it in a few years"], 1,
          "Base64 is an encoding, not encryption. Basic auth is only acceptable over TLS."),
        Q("A request has no token at all. What should the API return?",
          ["403 Forbidden", "401 Unauthorized with WWW-Authenticate", "404 Not Found", "400 Bad Request"], 1,
          "Missing or invalid credentials mean the caller is unauthenticated: 401, and say which scheme to use."),
        Q("How should a server store API keys it issues?",
          ["Plain text for fast lookup", "Hashed, showing the full key to the user only once at creation", "Base64-encoded", "In the client's cookie"], 1,
          "A leaked database then does not leak usable keys. Keep a short prefix in clear text to identify keys in the UI.")],
       "Choose authentication for three kinds of client",
       "A fitness platform has three kinds of API client: its own mobile app, third-party apps that read users' workouts, and internal microservices. Choose an authentication method for each, describe the credential lifecycle (issue, store, rotate, revoke), and write example requests with the right headers.",
       ["A comparison table: client type, method, where the credential lives, lifetime, revocation",
        "Example requests for each client, including a 401 response with WWW-Authenticate", "A key-rotation procedure with no downtime"],
       ["No credentials in URLs", "Third-party apps never see user passwords", "Every credential type has a revocation path"])

lesson("Authorisation and OAuth 2.0",
       "Authorisation decides what an authenticated caller may do. OAuth 2.0 is the standard for delegated authorisation: a user lets an app act on their behalf with limited scopes, without giving it their password. The app gets an access token from an authorization server (Authorization Code flow with PKCE for user-facing apps, Client Credentials for machine-to-machine) and resource servers check the token's scopes on every request.",
       ["OAuth 2.0 delegates access; OpenID Connect adds an ID token on top for login (identity).",
        "Authorization Code + PKCE is the flow for web, mobile and SPA apps; the Implicit and Password grants are deprecated.",
        "Client Credentials: a service gets a token for itself, with no user involved.",
        "Scopes limit what a token may do (least privilege); the API returns 403 `insufficient_scope` when one is missing.",
        "Check object-level permissions too: a valid `orders:read` scope does not mean this user may read order 42 (BOLA, OWASP API #1)."],
       [Q("Which OAuth flow should a single-page or mobile app use to act on behalf of a user?",
          ["Implicit grant", "Resource Owner Password Credentials", "Authorization Code with PKCE", "Client Credentials"], 2,
          "PKCE protects public clients that cannot keep a secret. Implicit and Password grants are deprecated in OAuth 2.1."),
        Q("A token has scope `orders:read`. The user calls `GET /orders/99`, an order belonging to someone else. What should happen?",
          ["200, the scope matches", "403 or 404: scope allows the operation type, but object-level checks deny this order", "401", "500"], 1,
          "Scopes are coarse. Broken object-level authorisation (BOLA) is the top API vulnerability; always check ownership."),
        Q("A nightly billing job calls the invoices API. No user is involved. Which grant fits?",
          ["Authorization Code", "Client Credentials", "Device Code", "Refresh token only"], 1,
          "Client Credentials issues a token to the service itself."),
        Q("What does PKCE protect against?",
          ["Token expiry", "An attacker who intercepts the authorization code exchanging it for a token", "CORS errors", "Weak passwords"], 1,
          "The client proves it started the flow by presenting the code_verifier matching the code_challenge it sent.")],
       "Design OAuth scopes and checks for a photo-sharing API",
       "Third-party apps want to read users' albums, upload photos and manage followers. Define the scopes, which flow each kind of client uses, and the authorisation checks each endpoint performs (scope check plus object-level rules such as private albums and shared albums).",
       ["A scope list with descriptions shown on the consent screen", "An endpoint table: method, path, required scopes, object-level rule",
        "A sequence diagram of the Authorization Code + PKCE flow", "Two attack scenarios and how your checks stop them"],
       ["Scopes follow least privilege (read separate from write)", "Every endpoint has an object-level rule, not just a scope",
        "No deprecated grant is used for user-facing clients"])

lesson("HTTPS / TLS",
       "HTTPS is HTTP over TLS, which gives three guarantees: confidentiality (encryption), integrity (tamper detection) and authentication (the server proves its identity with a certificate chained to a trusted CA). The handshake negotiates keys with forward secrecy; the client must verify the certificate chain, validity dates and that the certificate's names cover the hostname. Every API should be HTTPS-only, with HSTS and modern TLS versions.",
       ["TLS gives confidentiality, integrity and server authentication; mTLS adds client authentication.",
        "TLS 1.3 handshake: 1 RTT (0-RTT resumption is possible but replayable, so only for idempotent requests).",
        "Certificate checks: chain to a trusted root, not expired/revoked, and Subject Alternative Name matches the host.",
        "Wildcards cover exactly one label: `*.example.com` matches `api.example.com`, not `example.com` or `a.b.example.com`.",
        "Never disable certificate verification in clients, not even 'temporarily'; it removes the authentication guarantee.",
        "Redirect HTTP to HTTPS for browsers, send HSTS, and for APIs simply refuse plain HTTP."],
       [Q("A developer sets `verify=False` in their HTTP client to fix a certificate error. What do they lose?",
          ["Nothing important; traffic is still encrypted", "Server authentication: an attacker in the middle can present any certificate", "Compression", "HTTP/2"], 1,
          "Encryption to an unverified party is encryption to the attacker. Fix the trust store or hostname instead."),
        Q("Does a certificate for `*.example.com` cover `example.com`?",
          ["Yes", "No, the wildcard needs exactly one label", "Only with TLS 1.3", "Only on port 443"], 1,
          "The apex must be listed separately as its own SAN entry."),
        Q("Why is TLS 1.3 0-RTT data only safe for idempotent requests?",
          ["It is unencrypted", "It can be replayed by an attacker", "It has no headers", "It is slower"], 1,
          "Early data is not protected against replay, so a replayed POST could execute twice."),
        Q("What does forward secrecy (ephemeral key exchange) protect?",
          ["Future sessions after a key leak", "Past recorded sessions if the server's private key leaks later", "Against expired certificates", "Against DNS spoofing"], 1,
          "Session keys are ephemeral, so a stolen long-term key cannot decrypt previously captured traffic.")],
       "Harden the TLS setup of a public API",
       "Your public API is served at `api.example.com` and `eu.api.example.com`, with an internal admin API. Specify the certificate names you need, TLS versions and settings, HTTP-to-HTTPS policy, HSTS, certificate rotation and monitoring, and whether internal calls use mTLS.",
       ["A certificate plan (names, wildcard or not, issuer, renewal)", "A TLS configuration checklist with justifications",
        "An incident runbook for an expired certificate"],
       ["Every hostname is covered correctly by a SAN", "TLS 1.0/1.1 are disabled", "Renewal is automated and monitored"])

lesson("CORS",
       "Browsers block a page from reading responses from another origin unless the server opts in with CORS headers. For 'non-simple' requests (methods other than GET/HEAD/POST, custom headers, JSON content type) the browser first sends a preflight OPTIONS request, and the server's Access-Control-Allow-* headers decide whether the real request goes out. CORS protects users' browsers, not your server: curl and backends ignore it.",
       ["An origin is scheme + host + port: `https://app.example.com` ≠ `http://app.example.com` ≠ `https://app.example.com:8443`.",
        "Preflight: OPTIONS with Origin, Access-Control-Request-Method and -Headers; answer with Allow-Origin, -Methods, -Headers, -Max-Age.",
        "`Access-Control-Allow-Origin: *` cannot be combined with credentials (cookies); echo the specific allowed origin and add `Vary: Origin`.",
        "CORS is not authentication: non-browser clients ignore it, so still authenticate every request.",
        "Max-Age caches the preflight and removes a round trip for repeated calls."],
       [Q("A SPA at `https://app.example.com` calls `https://api.example.com` with cookies. The API responds `Access-Control-Allow-Origin: *` and `Allow-Credentials: true`. What happens?",
          ["It works", "The browser blocks the response: `*` is not allowed with credentials", "The browser drops the cookies but shows the data", "The server returns 401"], 1,
          "With credentials, the server must echo the exact origin (and add Vary: Origin)."),
        Q("Which request triggers a preflight?",
          ["GET with no custom headers", "POST with Content-Type: application/json", "HEAD", "POST with a form-urlencoded body"], 1,
          "application/json is not a CORS-safelisted content type, so the browser asks first."),
        Q("Why add `Vary: Origin` when echoing the origin?",
          ["It is required by TLS", "So shared caches do not serve one origin's CORS response to another origin", "It speeds up preflights", "It enables cookies"], 1,
          "The response differs per Origin; Vary tells caches to key on it."),
        Q("A teammate says 'CORS protects our API from attackers'. What is wrong?",
          ["Nothing", "CORS is enforced by browsers only; attackers using curl or a server ignore it", "CORS only applies to GraphQL", "CORS replaces CSRF tokens"], 1,
          "CORS relaxes the browser's same-origin policy for chosen origins; server-side auth is still essential.")],
       "Write the CORS policy for a multi-frontend API",
       "Your API serves a production SPA, a staging SPA, partner widgets embedded on unknown sites (read-only, no cookies), and local development. Write the CORS policy: which origins, methods, headers and credentials per route group, and preflight caching. Show the preflight exchanges for two cases.",
       ["A policy table per route group", "Two complete preflight request/response exchanges (one allowed, one rejected)",
        "An explanation of why the public widget routes may use `*` and the account routes may not"],
       ["No `*` with credentials", "Vary: Origin is set when echoing origins", "Local development does not weaken production rules"])

lesson("Pagination",
       "Collections must be returned in pages to bound response size and latency. Offset/limit pagination is simple and allows jumping to page N, but deep offsets are slow (the database still walks skipped rows) and concurrent inserts cause duplicates or gaps. Cursor (keyset) pagination encodes the position of the last item seen, uses an index seek, and stays consistent under writes, which is why large APIs prefer it.",
       ["Offset: `?limit=20&offset=40`; cost grows with offset, and inserts shift pages (duplicates or skipped items).",
        "Keyset/cursor: `WHERE (created_at, id) < (:c, :id) ORDER BY created_at DESC, id DESC LIMIT 20`, an index seek at any depth.",
        "The sort key must be unique: add the id as a tie-breaker.",
        "Return an opaque `next_cursor` (often base64-encoded) and `null` when done; clients should not build cursors.",
        "Always cap `limit` server-side; total counts are expensive on large tables, so make them optional."],
       [Q("Why does `OFFSET 1000000 LIMIT 20` get slow?",
          ["Network latency", "The database must still read and discard a million rows", "JSON encoding", "TLS overhead"], 1,
          "Offsets are not seeks. Keyset pagination jumps straight to the position via the index."),
        Q("While a user pages through a feed with offset pagination, 5 new items are inserted at the top. What do they see on the next page?",
          ["Exactly the next items", "5 items they already saw, repeated", "An error", "5 items skipped"], 1,
          "Everything shifts down by 5, so the next offset window overlaps the previous page."),
        Q("Why add `id` to a cursor sorted by `created_at`?",
          ["To make cursors longer", "created_at is not unique; without a tie-breaker, items with equal timestamps can be skipped or repeated", "IDs are required by HTTP", "For security"], 1,
          "The ordering must be total for 'strictly after the cursor' to be well-defined."),
        Q("What is a real downside of cursor pagination?",
          ["It is slower for deep pages", "You cannot jump directly to page 50", "It needs offsets", "It breaks under concurrent writes"], 1,
          "Cursors give next/previous navigation, not random access. That is usually fine for feeds and APIs.")],
       "Paginate an activity feed",
       "An activity feed has 500 million rows and new events every second. Design the pagination API: parameters, response envelope, cursor format and encoding, default and maximum page size, and the SQL query with the index it needs. Explain how clients detect the end and how you would support 'newer than' polling.",
       ["Request/response examples for the first, middle and last page", "Cursor format and why it is opaque",
        "The SQL query and the index", "How 'load newer items' works"],
       ["Sort key is total (has a tie-breaker)", "limit is capped server-side", "Deep pages use an index seek, not OFFSET"])

lesson("Filtering, sorting, searching",
       "Collection endpoints let clients narrow and order results with query parameters: equality filters (`?status=active`), ranges (`?min_price=10`), sorting (`?sort=-created_at,name`) and free-text search (`?q=laptop`). Conventions should be consistent across every endpoint, validated against an allow-list of fields, and backed by indexes, because every new filter is a new query plan you must support.",
       ["Common conventions: `field=value`, `min_`/`max_` or `field[gte]=`, `sort=-a,b` (minus = descending), `q=` for search.",
        "Allow-list filterable and sortable fields; reject unknown ones with 400 instead of silently ignoring them.",
        "Apply filters before sorting and pagination; make the sort stable and total (add id as the last key).",
        "Each filter/sort combination needs index support; full-text search usually belongs in a search engine (Elasticsearch, Postgres tsvector).",
        "Never build SQL by concatenating query parameters: map them to parameterised queries."],
       [Q("A client sends `?sort=password_hash`. What should the API do?",
          ["Sort by it", "Reject with 400: only allow-listed fields are sortable", "Ignore it silently", "Return 500"], 1,
          "Allow-lists prevent leaking data through ordering and stop unindexed, expensive sorts."),
        Q("`?sort=-price,name` means:",
          ["price ascending, then name descending", "price descending, then name ascending for ties", "only name", "price descending only"], 1,
          "The minus applies to its own field; later fields break ties."),
        Q("Search with `WHERE name LIKE '%lap%'` is slow on a large table. Why, and what helps?",
          ["LIKE is deprecated", "A leading wildcard cannot use a B-tree index; use full-text or trigram indexes or a search engine", "Too many columns", "It needs HTTPS"], 1,
          "Prefix matches can use indexes; substring matches need specialised ones."),
        Q("Why should filters be applied before pagination?",
          ["They should not", "Otherwise pages would contain fewer items than limit and cursors would point into the unfiltered set", "For caching", "For CORS"], 1,
          "Pagination must walk the filtered, sorted result, or pages become inconsistent.")],
       "Design the query language for a product catalogue",
       "A marketplace catalogue needs filtering by category, brand, price range, rating and availability, sorting by price, rating and newest, and text search on titles. Define the query parameters, validation rules and error responses, and the indexes or search infrastructure needed.",
       ["The query-parameter specification with examples", "Validation rules and the 400 error body for a bad parameter",
        "Indexes or search engine fields needed for the top 3 queries"],
       ["Unknown fields are rejected, not ignored", "Sorting is stable with a tie-breaker", "Text search is not a leading-wildcard LIKE"])

lesson("Versioning",
       "APIs change, but clients upgrade slowly, so breaking changes need a new version while old ones keep working for a deprecation period. Versions are carried in the URL path (`/v2/...`, simplest and most common), a header (`Api-Version: 2`), a media type (`application/vnd.acme.v2+json`) or a date-based header (Stripe). Most changes should be additive and non-breaking so new versions are rare.",
       ["Non-breaking: add an optional field, a new endpoint, a new optional parameter. Breaking: remove/rename fields, change types or semantics, add a required field.",
        "Clients must ignore unknown fields (the tolerant reader), or every addition becomes breaking.",
        "URL versioning is visible and cache-friendly; header/media-type versioning keeps URLs stable but is easier to forget.",
        "Announce deprecation with `Deprecation` and `Sunset` headers, docs and emails, and track usage per version before removal.",
        "Stripe-style date versions pin each account to the API as of its signup and translate responses through version 'gates'."],
       [Q("Which change is NOT breaking for well-behaved clients?",
          ["Renaming `user_name` to `username`", "Adding an optional `nickname` field to responses", "Changing `price` from number to string", "Making `phone` required on create"], 1,
          "Additions are safe as long as clients ignore unknown fields."),
        Q("What is the main argument for URL path versioning?",
          ["It is the only one HTTP allows", "It is explicit, easy to route, test in a browser and cache", "It avoids all breaking changes", "It needs no documentation"], 1,
          "Visibility and simple routing are why most public APIs use `/v1/`."),
        Q("How do you know when it is safe to remove v1?",
          ["After one week", "When metrics show traffic has dropped to an agreed threshold after the announced Sunset date", "When v3 ships", "Never remove versions"], 1,
          "Measure per-version usage, contact remaining clients, and honour the published sunset date."),
        Q("Why version the API instead of just changing it and telling everyone?",
          ["Versions are faster", "Clients deploy on their own schedule (mobile apps live for years); a silent change breaks them in production", "HTTP requires it", "To avoid HTTPS"], 1,
          "You do not control when clients upgrade, especially installed mobile apps.")],
       "Plan a breaking change",
       "Your v1 Orders API returns `total` as a float in dollars and `customer` as a name string. You need integer cents and a nested customer object. Plan v2: what changes, how both versions are served from one codebase, how clients are told, and when v1 is removed.",
       ["A v1 vs v2 response diff", "How requests are routed and translated between versions",
        "A deprecation timeline with Deprecation/Sunset headers and communication steps", "The metric that gates v1 removal"],
       ["Only truly breaking changes go into v2; additive ones also go to v1", "Old clients keep working until the sunset date",
        "Removal is gated by measured usage"])

lesson("Rate limiting and throttling",
       "Rate limiting caps how many requests a client may make in a period, protecting the service from abuse, runaway scripts and noisy neighbours, and enforcing plan quotas. Common algorithms are fixed window, sliding window (log or counter), token bucket and leaky bucket, each trading accuracy, burst tolerance and memory. Limited requests get 429 Too Many Requests with Retry-After, and well-behaved clients back off with jitter.",
       ["Fixed window is cheap but allows 2x bursts at window edges; sliding windows fix that.",
        "Token bucket: tokens refill at rate r up to capacity b, which allows bursts of b and an average rate of r. The most common choice.",
        "Limit per API key / user / IP, and per endpoint for expensive operations; distributed limits need a shared store (Redis + atomic scripts).",
        "Respond 429 with `Retry-After`; expose `RateLimit-Limit` / `-Remaining` / `-Reset` so clients can pace themselves.",
        "Clients: exponential backoff with jitter, honour Retry-After, and never retry in a tight loop."],
       [Q("A fixed-window limiter allows 100 requests per minute. How many can a client send in 2 seconds around a window boundary?",
          ["100", "200", "50", "Unlimited"], 1,
          "100 at 0:59 and 100 at 1:00. Sliding windows or token buckets avoid this edge burst."),
        Q("Which algorithm explicitly allows short bursts while enforcing an average rate?",
          ["Fixed window", "Token bucket", "Round robin", "Sliding log with limit 1"], 1,
          "The bucket capacity is the burst; the refill rate is the sustained rate."),
        Q("Your API runs on 20 instances, each with an in-memory limit of 100/min. What is the effective limit per client?",
          ["100/min", "Up to 2000/min, depending on load balancing", "5/min", "Exactly 20/min"], 1,
          "Per-instance limits multiply. Use a shared counter store or divide the budget per instance."),
        Q("Why add random jitter to client retry backoff?",
          ["To make retries faster", "So many clients that failed together do not retry in synchronised waves (thundering herd)", "It is required by HTTP", "To bypass the limiter"], 1,
          "Synchronised retries recreate the overload that caused the failures.")],
       "Design rate limits for a public API with paid plans",
       "A public API has free, pro and enterprise plans, an expensive search endpoint, and occasional abusive scrapers. Choose algorithms, limits and keys (per key, per IP, per endpoint), where the limiter runs, how state is shared across instances, and what clients see when limited.",
       ["A limits table per plan and endpoint", "Algorithm choice with burst behaviour explained",
        "Architecture of the distributed limiter (store, atomicity, failure mode if the store is down)", "Example 429 response with headers"],
       ["429 includes Retry-After", "Limits are shared correctly across instances", "The fail-open vs fail-closed decision is justified"])

lesson("REST vs GraphQL vs gRPC",
       "REST, GraphQL and gRPC are three API styles with different trade-offs. REST exposes resources over plain HTTP and gets caching and tooling for free; GraphQL exposes one endpoint and a typed schema where clients select exactly the fields they need; gRPC uses Protobuf over HTTP/2 for fast, strongly typed, streaming service-to-service calls. The right choice depends on who the clients are and what they need.",
       ["REST: resource URLs, HTTP caching, simplest for public APIs; risk of over/under-fetching.",
        "GraphQL: client-chosen fields, one round trip for nested data, strong schema; harder HTTP caching, needs query cost limits and DataLoader to avoid N+1.",
        "gRPC: Protobuf + HTTP/2, small and fast, bidirectional streaming, generated clients; poor native browser support (needs gRPC-Web).",
        "Common combination: gRPC between internal services, REST or GraphQL at the edge (BFF).",
        "Pick by client: third parties → REST; many varied UIs → GraphQL; internal low-latency → gRPC."],
       [Q("A mobile screen needs a user, their last 5 orders and each order's items; the REST API needs 7 calls. Which style helps most?",
          ["gRPC", "GraphQL", "SOAP", "Webhooks"], 1,
          "GraphQL fetches the nested selection in one round trip with exactly the needed fields."),
        Q("What is a classic GraphQL server performance trap?",
          ["Too few endpoints", "N+1 queries when resolvers fetch children one by one; fixed with batching (DataLoader)", "No schema", "It cannot use JSON"], 1,
          "Each resolver runs per parent; batching collapses them into one query per level."),
        Q("Why is gRPC popular between internal microservices?",
          ["It is human-readable", "Compact binary encoding, HTTP/2 multiplexing, streaming and generated typed clients", "Browsers support it natively", "It needs no schema"], 1,
          "Performance and contract-first code generation matter most inside the data centre."),
        Q("Which is hardest with GraphQL compared with REST?",
          ["Strong typing", "Standard HTTP/CDN caching of responses", "Fetching nested data", "Introspection"], 1,
          "Most queries are POSTs to one URL with varying bodies; caching needs persisted queries or client-side caches.")],
       "Choose API styles for a streaming platform",
       "A video platform has a public partner API, a web and TV app with many screens, and 40 internal services (recommendations, billing, playback). Choose an API style for each boundary and justify it. Sketch one REST endpoint, one GraphQL query, and one gRPC service definition for the same 'video details' data.",
       ["An architecture diagram labelling each boundary's style", "The three sketches for 'video details'",
        "A trade-off table (caching, typing, performance, tooling, browser support)"],
       ["Each choice is justified by its clients' needs", "GraphQL's N+1 and caching costs are addressed", "Browser constraints for gRPC are noted"])

lesson("Webhooks and real-time",
       "APIs push events to clients in several ways: webhooks (the server POSTs events to a URL the client registered), Server-Sent Events (a one-way stream over HTTP), WebSockets (bidirectional), and long polling. Webhooks are the standard for server-to-server notifications, and they need signatures, retries with backoff, idempotent receivers and ordering-tolerant handling because delivery is at-least-once.",
       ["Polling wastes requests; webhooks push events as they happen.",
        "Sign every webhook (HMAC of timestamp + body with a shared secret); receivers verify with constant-time comparison and reject old timestamps.",
        "Delivery is at-least-once: retry on timeouts/5xx with exponential backoff; receivers dedupe by event id.",
        "Receivers should return 2xx fast and process asynchronously; 410 Gone means unsubscribe.",
        "For browsers: SSE for server→client streams (auto-reconnect over plain HTTP), WebSockets for bidirectional chat or collaboration."],
       [Q("Why include a timestamp in the signed part of a webhook?",
          ["For sorting", "To prevent replay of an old, validly signed request", "HTTP requires it", "To compress the body"], 1,
          "Receivers reject signatures older than a few minutes, so captured requests cannot be replayed later."),
        Q("A receiver gets the same `payment.succeeded` event twice. What is the right behaviour?",
          ["Process it twice", "Dedupe by event id and acknowledge the duplicate with 2xx", "Return 500 so it stops", "Return 410"], 1,
          "At-least-once delivery means duplicates are normal; idempotent handling makes them harmless."),
        Q("A receiver does 30 seconds of work before responding, and the sender times out at 10s. What happens?",
          ["Nothing", "The sender retries, causing duplicate processing and wasted load", "The event is lost forever", "The sender switches to SSE"], 1,
          "Acknowledge quickly, enqueue the work, and process asynchronously."),
        Q("A live sports score page only needs updates from server to browser. Which is the simplest fit?",
          ["Webhooks", "Server-Sent Events", "gRPC", "Polling every 100 ms"], 1,
          "SSE is one-way, works over normal HTTP and reconnects automatically. Webhooks target servers, not browsers.")],
       "Design a webhook system for an e-commerce platform",
       "Merchants want notifications for order created, paid, shipped and refunded. Design registration, event payloads, signing, the retry schedule, dead-lettering, ordering guarantees (or the lack of them), and a receiver checklist for merchants.",
       ["Event payload schema with id, type, created time and data", "Signature scheme and verification pseudo-code",
        "Retry schedule table and when an endpoint is disabled", "A merchant-facing receiver checklist"],
       ["Signatures cover a timestamp and use constant-time compare", "Retries use capped exponential backoff",
        "Receivers are told to dedupe by event id and ack fast", "Out-of-order delivery is addressed"])

lesson("Documentation and error design",
       "An API is only as good as its documentation and its errors. Describe the contract in a machine-readable spec (OpenAPI for REST) so docs, mocks, SDKs and contract tests are generated from one source, and add guides, quick starts and runnable examples. Errors should share one predictable shape (RFC 9457 Problem Details) with a stable code, a helpful message, field-level details and a request id, and never leak internals.",
       ["Spec-first with OpenAPI: generate reference docs, client SDKs, mock servers and contract tests from one file.",
        "Great docs have a 5-minute quick start, copy-paste examples in several languages, and every error documented.",
        "One error envelope everywhere: `type`, `title`, `status`, `detail`, stable machine `code`, `request_id`, field `errors`.",
        "Clients branch on the stable `code`, never on the human message text.",
        "500s must not leak stack traces, SQL or hostnames; log them server-side under the request id."],
       [Q("Why should errors include a stable machine-readable `code` in addition to a message?",
          ["Messages are too long", "Clients can branch on the code while messages are reworded or translated freely", "HTTP requires it", "It replaces the status code"], 1,
          "Human text is for humans. Parsing it couples clients to wording that will change."),
        Q("A 500 response body contains `NullPointerException at OrderRepo.java:88`. What is wrong?",
          ["Nothing; it helps debugging", "It leaks internals useful to attackers; return a generic message plus a request id and log the details", "It should be 400", "It should be XML"], 1,
          "Details belong in server logs, found via the request id the client quotes to support."),
        Q("What is the main benefit of spec-first API design with OpenAPI?",
          ["Faster servers", "One source of truth that generates docs, SDKs, mocks and contract tests, and can be reviewed before code exists", "No need for tests", "Automatic authentication"], 1,
          "Teams agree on the contract early and tooling keeps docs and code in sync."),
        Q("A form submission has three invalid fields. What is the best response?",
          ["Three separate requests", "One 422 with an `errors` array listing each field and message", "200 with `success: false`", "500"], 1,
          "Field-level errors in one response let the UI highlight every problem at once.")],
       "Write the error catalogue and docs page for one endpoint",
       "Take `POST /v1/transfers` from a banking API. Write its OpenAPI-style reference (request, responses, examples) and an error catalogue: every error code, status, when it happens, and what the client should do. Then write a short quick start that gets a developer from zero to a successful sandbox transfer.",
       ["The endpoint reference with request and response schemas and examples", "An error catalogue table (code, status, cause, client action)",
        "A quick start of no more than 10 steps"],
       ["All errors share one envelope with a stable code and request id", "No error exposes internals",
        "Every error has a documented client action", "The quick start can be followed without other pages"])


def main():
    titles = ["What an API is", "Request lifecycle", "HTTP methods", "Status codes", "Headers", "REST principles", "Idempotency",
              "Statelessness", "JSON and serialisation", "Authentication", "Authorisation and OAuth 2.0", "HTTPS / TLS", "CORS",
              "Pagination", "Filtering, sorting, searching", "Versioning", "Rate limiting and throttling",
              "REST vs GraphQL vs gRPC", "Webhooks and real-time", "Documentation and error design"]
    assert [l["title"] for l in LESSONS] == titles
    assert len(PROBLEMS) == 20
    for l in LESSONS:
        assert 4 <= len(l["keyPoints"]) <= 6, l["id"]
        assert len(l["quiz"]) == 4, l["id"]
    (ROOT / "content/lessons").mkdir(parents=True, exist_ok=True)
    (ROOT / "content/problems").mkdir(parents=True, exist_ok=True)
    (ROOT / "content/lessons/apis.json").write_text(json.dumps(LESSONS, indent=2, ensure_ascii=False) + "\n")
    (ROOT / "content/problems/apis.json").write_text(json.dumps(PROBLEMS, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {len(LESSONS)} lessons and {len(PROBLEMS)} problems")


if __name__ == "__main__":
    main()
