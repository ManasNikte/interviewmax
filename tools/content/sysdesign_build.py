"""Build the System design course content.

    python3 tools/content/sysdesign_build.py

Writes content/lessons/sysdesign.json and content/problems/sysdesign.json. Every test's `expected` value is
computed by running the Python reference solution, so the tests can never drift from the solution; the
validators (tools/validate.mjs, tools/validate.py) then check the JavaScript solution against the same values.
The script also checks that every Python starter fails at least one test.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
COURSE = "sysdesign"

# ---------------------------------------------------------------------------------------------------------------
# Shared snippets
# ---------------------------------------------------------------------------------------------------------------
FNV_JS = """function fnv1a(s) {
  // 32-bit FNV-1a: the hash every test uses
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
"""
FNV_PY = """def fnv1a(s):
    # 32-bit FNV-1a: the hash every test uses
    h = 2166136261
    for ch in s:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h
"""
FNV_TEXT = """The hash is 32-bit FNV-1a over the characters of the string (keys are ASCII). It is already in the starter code, identical in both languages:

- start with `h = 2166136261`
- for each character: `h = h XOR charCode`, then `h = (h * 16777619) mod 2^32`
- the result is an unsigned 32-bit integer, for example `fnv1a("a") = 3826002220`"""


def _canon(x):
    import sys
    sys.path.insert(0, str(ROOT / "assets/js/runner"))
    import harness
    return harness.canon(x)


def run_py(code, kind, name, test):
    ns = {"__name__": "solution"}
    exec(compile(code, "solution.py", "exec"), ns)
    target = ns[name]
    if kind == "class":
        ops = json.loads(json.dumps(test["ops"]))
        inst = target(*ops[0][1:])
        got = [None]
        for op in ops[1:]:
            got.append(getattr(inst, op[0])(*op[1:]))
        return _canon(got)
    return _canon(target(*json.loads(json.dumps(test["args"]))))


def js_stub_fn(name, params):
    return f"function {name}({', '.join(params)}) {{\n  // your code\n}}\n"


def py_stub_fn(name, params):
    return f"def {name}({', '.join(params)}):\n    # your code\n    pass\n"


def js_stub_class(name, ctor, methods):
    body = f"class {name} {{\n  constructor({', '.join(ctor)}) {{\n    // your code\n  }}\n"
    for m, ps in methods:
        body += f"\n  {m}({', '.join(ps)}) {{\n    // your code\n  }}\n"
    return body + "}\n"


def py_stub_class(name, ctor, methods):
    body = f"class {name}:\n    def __init__(self{''.join(', ' + p for p in ctor)}):\n        # your code\n        pass\n"
    for m, ps in methods:
        body += f"\n    def {m}(self{''.join(', ' + p for p in ps)}):\n        # your code\n        pass\n"
    return body


PROBLEMS = []


def problem(n, slug, title, difficulty, statement, sol_js, sol_py, tests, *, fn=None, params=None, cls=None,
            ctor=None, methods=None, constraints=(), hints=(), compare="exact", prelude_js="", prelude_py="",
            explain=None):
    """fn = (jsName, pyName) for functions; cls = name for classes. tests: list of (args_or_ops, sample)."""
    lesson = f"{COURSE}-{n:02d}"
    p = {"id": f"{lesson}-{slug}", "lesson": lesson, "title": title, "difficulty": difficulty}
    if cls:
        p["kind"] = "class"
        p["class"] = {"javascript": cls, "python": cls}
        starter = {"javascript": prelude_js + ("\n" if prelude_js else "") + js_stub_class(cls, ctor, methods),
                   "python": prelude_py + ("\n\n" if prelude_py else "") + py_stub_class(cls, ctor, methods)}
    else:
        p["kind"] = "function"
        p["function"] = {"javascript": fn[0], "python": fn[1]}
        p["params"] = params
        py_params = [_snake(x) for x in params]
        starter = {"javascript": prelude_js + ("\n" if prelude_js else "") + js_stub_fn(fn[0], params),
                   "python": prelude_py + ("\n\n" if prelude_py else "") + py_stub_fn(fn[1], py_params)}
    p["statement"] = statement.strip()
    p["examples"] = []
    p["constraints"] = list(constraints)
    p["hints"] = list(hints)
    p["starter"] = starter
    p["solution"] = {"javascript": sol_js.strip() + "\n", "python": sol_py.strip() + "\n"}
    p["compare"] = compare
    name_py = cls if cls else fn[1]
    out = []
    for body, sample in tests:
        t = {"ops": body} if cls else {"args": body}
        t["expected"] = run_py(p["solution"]["python"], p["kind"], name_py, t)
        if sample:
            t["sample"] = True
        out.append(t)
    p["tests"] = out
    # examples from the sample tests
    for i, t in enumerate(x for x in out if x.get("sample")):
        if cls:
            inp = " → ".join(f"{op[0]}({', '.join(json.dumps(a) for a in op[1:])})" for op in t["ops"])
        else:
            inp = ", ".join(f"{params[j]} = {json.dumps(a)}" for j, a in enumerate(t["args"]))
        ex = {"input": inp, "output": json.dumps(t["expected"])}
        if explain and i < len(explain) and explain[i]:
            ex["explain"] = explain[i]
        p["examples"].append(ex)
    # the starter must fail at least one test
    try:
        import sys
        sys.path.insert(0, str(ROOT / "assets/js/runner"))
        import harness
        res = json.loads(harness.run(json.dumps(p), starter["python"], json.dumps(out)))
        assert not all(r["ok"] for r in res), f"{p['id']}: Python starter passes every test"
    except AssertionError:
        raise
    assert 6 <= len(out) <= 12, f"{p['id']}: {len(out)} tests"
    assert 1 <= sum(1 for t in out if t.get("sample")) <= 3, p["id"]
    PROBLEMS.append(p)
    return p["id"]


def _snake(s):
    return "".join("_" + c.lower() if c.isupper() else c for c in s)


# ---------------------------------------------------------------------------------------------------------------
# 01 Vertical vs horizontal scaling
# ---------------------------------------------------------------------------------------------------------------
problem(1, "servers-needed", "Servers needed for peak load", "Easy", """
You are sizing a stateless web tier that scales horizontally. Each server can sustain `perServerRps` requests per second at 100% CPU, but you never want servers to run hotter than `targetUtilPct` percent at peak. On top of that you keep `spares` extra servers so the tier survives losing that many machines (N+1, N+2 ...).

Return the total number of servers to provision:

- active servers = the smallest whole number of servers whose combined capacity at `targetUtilPct`% covers `peakRps`
- always run at least 1 active server, even when `peakRps` is 0
- total = active servers + `spares`

All inputs are integers. Avoid floating-point surprises: `ceil(a / b)` for integers can be written as integer arithmetic.
""", """
function serversNeeded(peakRps, perServerRps, targetUtilPct, spares) {
  const capacityX100 = perServerRps * targetUtilPct; // capacity of one server, in units of rps/100
  const active = Math.max(1, Math.ceil((peakRps * 100) / capacityX100));
  return active + spares;
}
""", """
def servers_needed(peak_rps, per_server_rps, target_util_pct, spares):
    capacity_x100 = per_server_rps * target_util_pct  # one server's capacity, in units of rps/100
    active = max(1, -(-(peak_rps * 100) // capacity_x100))  # ceiling division on integers
    return active + spares
""", [
    ([1000, 100, 70, 1], True),
    ([700, 100, 70, 0], True),
    ([0, 50, 80, 2], False),
    ([1, 1000, 50, 0], False),
    ([5000, 250, 100, 1], False),
    ([12345, 300, 65, 2], False),
    ([100, 100, 100, 0], False),
    ([1000000, 2000, 75, 3], False),
], fn=("serversNeeded", "servers_needed"), params=["peakRps", "perServerRps", "targetUtilPct", "spares"],
    constraints=["0 <= peakRps <= 10^7", "1 <= perServerRps <= 10^5", "1 <= targetUtilPct <= 100", "0 <= spares <= 10"],
    hints=["Each server contributes perServerRps * targetUtilPct / 100 requests per second of usable capacity.",
           "Multiply both sides by 100 so everything stays an integer, then take a ceiling.",
           "Apply the max(1, ...) floor before adding the spares."],
    explain=["Usable capacity per server is 70 rps, so 1000/70 = 14.3 → 15 active, plus 1 spare.",
             "Exactly 10 servers at 70 rps each; no rounding up needed."])

# ---------------------------------------------------------------------------------------------------------------
# 02 Load balancing
# ---------------------------------------------------------------------------------------------------------------
problem(2, "load-balancer", "Round-robin and least-connections balancer", "Medium", """
Implement a layer-7 load balancer that supports two strategies.

`LoadBalancer(servers, strategy)` takes a list of server names (distinct) and a strategy, `"rr"` or `"lc"`. Every server starts healthy with 0 active connections.

- `pick()` chooses a server for a new connection, adds 1 to its active count and returns its name. If no server is healthy it returns `null` (Python `None`).
  - `"rr"` (round robin): keep a cursor that starts at the first server. Starting at the cursor, walk the list (wrapping around) to the first healthy server, return it and move the cursor to the position just after it.
  - `"lc"` (least connections): return the healthy server with the fewest active connections; ties go to the server that comes first in the list.
- `release(server)` closes one connection on that server (active count goes down by 1, never below 0).
- `down(server)` marks a server unhealthy (a failed health check); `up(server)` marks it healthy again. Active counts are kept.

`release`, `down` and `up` return nothing.
""", """
class LoadBalancer {
  constructor(servers, strategy) {
    this.servers = servers.slice();
    this.strategy = strategy;
    this.active = {};
    this.healthy = {};
    for (const s of servers) { this.active[s] = 0; this.healthy[s] = true; }
    this.cursor = 0;
  }
  pick() {
    const n = this.servers.length;
    if (this.strategy === "rr") {
      for (let k = 0; k < n; k++) {
        const i = (this.cursor + k) % n;
        const s = this.servers[i];
        if (this.healthy[s]) { this.cursor = (i + 1) % n; this.active[s]++; return s; }
      }
      return null;
    }
    let best = null;
    for (const s of this.servers) {
      if (this.healthy[s] && (best === null || this.active[s] < this.active[best])) best = s;
    }
    if (best !== null) this.active[best]++;
    return best;
  }
  release(server) { if (this.active[server] > 0) this.active[server]--; }
  down(server) { this.healthy[server] = false; }
  up(server) { this.healthy[server] = true; }
}
""", """
class LoadBalancer:
    def __init__(self, servers, strategy):
        self.servers = list(servers)
        self.strategy = strategy
        self.active = {s: 0 for s in servers}
        self.healthy = {s: True for s in servers}
        self.cursor = 0

    def pick(self):
        n = len(self.servers)
        if self.strategy == "rr":
            for k in range(n):
                i = (self.cursor + k) % n
                s = self.servers[i]
                if self.healthy[s]:
                    self.cursor = (i + 1) % n
                    self.active[s] += 1
                    return s
            return None
        best = None
        for s in self.servers:
            if self.healthy[s] and (best is None or self.active[s] < self.active[best]):
                best = s
        if best is not None:
            self.active[best] += 1
        return best

    def release(self, server):
        if self.active.get(server, 0) > 0:
            self.active[server] -= 1

    def down(self, server):
        self.healthy[server] = False

    def up(self, server):
        self.healthy[server] = True
""", [
    ([["LoadBalancer", ["a", "b", "c"], "rr"], ["pick"], ["pick"], ["pick"], ["pick"]], True),
    ([["LoadBalancer", ["a", "b", "c"], "lc"], ["pick"], ["pick"], ["release", "a"], ["pick"], ["pick"]], True),
    ([["LoadBalancer", ["a", "b", "c"], "rr"], ["pick"], ["down", "b"], ["pick"], ["pick"], ["up", "b"], ["pick"], ["pick"]], False),
    ([["LoadBalancer", ["a", "b"], "rr"], ["down", "a"], ["down", "b"], ["pick"], ["up", "a"], ["pick"], ["pick"]], False),
    ([["LoadBalancer", ["x", "y", "z"], "lc"], ["pick"], ["pick"], ["pick"], ["pick"], ["release", "y"], ["release", "y"], ["pick"], ["pick"]], False),
    ([["LoadBalancer", ["x", "y"], "lc"], ["down", "x"], ["pick"], ["pick"], ["up", "x"], ["pick"], ["pick"], ["pick"]], False),
    ([["LoadBalancer", ["solo"], "rr"], ["pick"], ["pick"], ["down", "solo"], ["pick"]], False),
    ([["LoadBalancer", ["a", "b", "c", "d"], "lc"], ["release", "a"], ["pick"], ["pick"], ["release", "a"], ["release", "a"], ["pick"], ["pick"], ["pick"]], False),
], cls="LoadBalancer", ctor=["servers", "strategy"],
    methods=[("pick", []), ("release", ["server"]), ("down", ["server"]), ("up", ["server"])],
    constraints=["1 <= servers.length <= 20", "at most 200 operations", "release/down/up are only called with known servers"],
    hints=["Keep two maps: active connection count and health, keyed by server name.",
           "For round robin, the cursor moves to the slot after the server you returned, not just one step forward.",
           "For least connections, a strict < comparison while scanning in list order gives the first-in-list tie-break."])

# ---------------------------------------------------------------------------------------------------------------
# 03 Caching
# ---------------------------------------------------------------------------------------------------------------
problem(3, "lru-cache", "LRU cache with hit statistics", "Medium", """
Implement a fixed-size in-memory cache with least-recently-used (LRU) eviction, the policy behind most application caches.

`LRUCache(capacity)` creates an empty cache that holds at most `capacity` keys.

- `get(key)` returns the value for `key` and marks it most recently used. If the key is absent it returns `-1`. Every `get` counts as a hit or a miss.
- `put(key, value)` inserts or updates `key` and marks it most recently used. If inserting a new key would exceed `capacity`, first evict the least recently used key. `put` returns nothing and does not count as a hit or a miss.
- `stats()` returns `[hits, misses]` so far.

Both `get` and `put` must run in O(1) average time.
""", """
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map(); // insertion order = recency order, oldest first
    this.hits = 0;
    this.misses = 0;
  }
  get(key) {
    if (!this.map.has(key)) { this.misses++; return -1; }
    const v = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, v);
    this.hits++;
    return v;
  }
  put(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.capacity) this.map.delete(this.map.keys().next().value);
    this.map.set(key, value);
  }
  stats() { return [this.hits, this.misses]; }
}
""", """
from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()  # oldest first
        self.hits = 0
        self.misses = 0

    def get(self, key):
        if key not in self.data:
            self.misses += 1
            return -1
        self.data.move_to_end(key)
        self.hits += 1
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        elif len(self.data) >= self.capacity:
            self.data.popitem(last=False)
        self.data[key] = value

    def stats(self):
        return [self.hits, self.misses]
""", [
    ([["LRUCache", 2], ["put", 1, 1], ["put", 2, 2], ["get", 1], ["put", 3, 3], ["get", 2], ["get", 3], ["stats"]], True),
    ([["LRUCache", 1], ["put", 1, 10], ["put", 2, 20], ["get", 1], ["get", 2], ["stats"]], True),
    ([["LRUCache", 2], ["put", 1, 1], ["put", 1, 5], ["put", 2, 2], ["put", 3, 3], ["get", 1], ["get", 2], ["get", 3]], False),
    ([["LRUCache", 3], ["get", 7], ["stats"]], False),
    ([["LRUCache", 2], ["put", 1, 1], ["put", 2, 2], ["put", 1, 11], ["put", 3, 3], ["get", 2], ["get", 1], ["get", 3], ["stats"]], False),
    ([["LRUCache", 3], ["put", 1, 1], ["put", 2, 2], ["put", 3, 3], ["get", 1], ["get", 2], ["put", 4, 4], ["get", 3], ["get", 1], ["get", 4], ["stats"]], False),
    ([["LRUCache", 2], ["put", 5, 0], ["get", 5], ["get", 5], ["get", 6], ["stats"]], False),
    ([["LRUCache", 2], ["put", 1, 1], ["put", 2, 2], ["get", 2], ["get", 1], ["put", 3, 3], ["get", 2], ["get", 1], ["stats"]], False),
], cls="LRUCache", ctor=["capacity"], methods=[("get", ["key"]), ("put", ["key", "value"]), ("stats", [])],
    constraints=["1 <= capacity <= 1000", "keys and values are integers", "at most 2000 operations"],
    hints=["A hash map gives O(1) lookup; you also need O(1) 'move to most recent' and 'drop least recent'.",
           "JavaScript Map and Python OrderedDict both remember insertion order: delete and re-insert (or move_to_end) to mark a key as recent.",
           "Updating an existing key never evicts anything."])

# ---------------------------------------------------------------------------------------------------------------
# 04 Cache strategies
# ---------------------------------------------------------------------------------------------------------------
problem(4, "write-policies", "Write-through vs write-back simulator", "Hard", """
Simulate a cache in front of a database under two write policies and report what happened.

`policy` is `"through"` (write-through) or `"back"` (write-back). The cache has no size limit and starts empty; the database starts empty. `ops` is a list of operations, applied in order:

- `["write", key, value]`: store `value` in the cache. Write-through also writes it to the database immediately (one database write). Write-back only marks the key dirty.
- `["read", key]`: if the key is in the cache it is a hit and returns the cached value. Otherwise it is a miss: if the database has the key, its value is loaded into the cache and returned; if not, the read returns `null` (nothing is cached).
- `["evict", key]`: remove the key from the cache. If it is dirty, write it to the database first (one database write). Evicting a key that is not cached does nothing.
- `["flush"]`: write every dirty key to the database (one database write each) and clear the dirty set.
- `["crash"]`: the cache node dies. The cache is emptied; every dirty key is lost (not written).

Return an object with:

- `reads`: the list of values returned by the reads, in order (`null` for a read that found nothing)
- `hits`, `misses`: read counts
- `dbWrites`: number of database writes
- `lost`: number of dirty keys lost in crashes
- `db`: the final database contents as an object (key → value)
""", """
function simulateCache(policy, ops) {
  const cache = new Map(), dirty = new Set(), db = {};
  const res = { reads: [], hits: 0, misses: 0, dbWrites: 0, lost: 0, db };
  const persist = (k) => { db[k] = cache.get(k); res.dbWrites++; };
  for (const [op, key, value] of ops) {
    if (op === "write") {
      cache.set(key, value);
      if (policy === "through") persist(key); else dirty.add(key);
    } else if (op === "read") {
      if (cache.has(key)) { res.hits++; res.reads.push(cache.get(key)); }
      else {
        res.misses++;
        if (Object.prototype.hasOwnProperty.call(db, key)) { cache.set(key, db[key]); res.reads.push(db[key]); }
        else res.reads.push(null);
      }
    } else if (op === "evict") {
      if (cache.has(key)) {
        if (dirty.has(key)) { persist(key); dirty.delete(key); }
        cache.delete(key);
      }
    } else if (op === "flush") {
      for (const k of dirty) persist(k);
      dirty.clear();
    } else if (op === "crash") {
      res.lost += dirty.size;
      dirty.clear();
      cache.clear();
    }
  }
  return res;
}
""", """
def simulate_cache(policy, ops):
    cache, dirty, db = {}, set(), {}
    res = {"reads": [], "hits": 0, "misses": 0, "dbWrites": 0, "lost": 0, "db": db}

    def persist(k):
        db[k] = cache[k]
        res["dbWrites"] += 1

    for op in ops:
        kind = op[0]
        if kind == "write":
            key, value = op[1], op[2]
            cache[key] = value
            if policy == "through":
                persist(key)
            else:
                dirty.add(key)
        elif kind == "read":
            key = op[1]
            if key in cache:
                res["hits"] += 1
                res["reads"].append(cache[key])
            else:
                res["misses"] += 1
                if key in db:
                    cache[key] = db[key]
                    res["reads"].append(db[key])
                else:
                    res["reads"].append(None)
        elif kind == "evict":
            key = op[1]
            if key in cache:
                if key in dirty:
                    persist(key)
                    dirty.discard(key)
                del cache[key]
        elif kind == "flush":
            for k in sorted(dirty):
                persist(k)
            dirty.clear()
        elif kind == "crash":
            res["lost"] += len(dirty)
            dirty.clear()
            cache.clear()
    return res
""", [
    (["through", [["write", "a", 1], ["write", "a", 2], ["read", "a"], ["crash"], ["read", "a"]]], True),
    (["back", [["write", "a", 1], ["write", "a", 2], ["read", "a"], ["crash"], ["read", "a"]]], True),
    (["back", [["write", "a", 1], ["write", "b", 2], ["flush"], ["write", "a", 3], ["evict", "a"], ["read", "a"], ["read", "b"]]], False),
    (["through", [["read", "x"], ["write", "x", 5], ["evict", "x"], ["read", "x"], ["read", "x"]]], False),
    (["back", [["read", "nope"], ["evict", "nope"], ["flush"]]], False),
    (["back", [["write", "k", 1], ["write", "k", 2], ["write", "k", 3], ["flush"], ["flush"]]], False),
    (["through", [["write", "k", 1], ["write", "k", 2], ["write", "k", 3], ["flush"]]], False),
    (["back", [["write", "a", 1], ["write", "b", 2], ["write", "c", 3], ["evict", "b"], ["crash"], ["read", "a"], ["read", "b"], ["read", "c"]]], False),
    (["back", [["write", "u", 9], ["flush"], ["crash"], ["read", "u"], ["read", "u"], ["write", "u", 10], ["crash"], ["read", "u"]]], False),
], fn=("simulateCache", "simulate_cache"), params=["policy", "ops"],
    constraints=["policy is \"through\" or \"back\"", "keys are strings, values are integers", "at most 500 operations"],
    hints=["Keep three structures: the cache map, a set of dirty keys, and the database map.",
           "Write-back defers the database write until flush, eviction of a dirty key, or never (crash).",
           "Rewriting the same dirty key many times costs only one database write when it is finally flushed: that is write-back's whole point."],
    explain=["Write-through: 2 database writes, the crash loses nothing, and the second read is a miss served from the database.",
             "Write-back: 0 database writes, the crash loses the dirty key, and the second read finds nothing."])

# ---------------------------------------------------------------------------------------------------------------
# 05 CDN
# ---------------------------------------------------------------------------------------------------------------
problem(5, "nearest-edge", "Route users to the nearest CDN edge", "Easy", """
A CDN steers each user to a nearby healthy edge server (point of presence). Distances are modelled on a flat map.

`users` is a list of `[x, y]` positions. `edges` is a list of `[name, x, y, healthy]` entries. For each user, return the name of the healthy edge with the smallest straight-line distance. Ties go to the alphabetically smaller name. If no edge is healthy, return `"origin"` for that user (the request falls back to the origin server).

Return the list of chosen names, one per user, in order.

Compare squared distances: they order the same way as distances and stay exact integers.
""", """
function nearestEdges(users, edges) {
  return users.map(([ux, uy]) => {
    let best = null, bestD = Infinity;
    for (const [name, x, y, healthy] of edges) {
      if (!healthy) continue;
      const d = (x - ux) ** 2 + (y - uy) ** 2;
      if (d < bestD || (d === bestD && name < best)) { best = name; bestD = d; }
    }
    return best === null ? "origin" : best;
  });
}
""", """
def nearest_edges(users, edges):
    out = []
    for ux, uy in users:
        best, best_d = None, None
        for name, x, y, healthy in edges:
            if not healthy:
                continue
            d = (x - ux) ** 2 + (y - uy) ** 2
            if best is None or d < best_d or (d == best_d and name < best):
                best, best_d = name, d
        out.append("origin" if best is None else best)
    return out
""", [
    ([[[0, 0], [10, 10]], [["fra", 1, 1, True], ["nyc", 9, 8, True]]], True),
    ([[[5, 5]], [["ams", 4, 4, False], ["lon", 8, 8, True], ["par", 1, 1, True]]], True),
    ([[[0, 0]], [["b", 1, 0, True], ["a", 0, 1, True]]], False),
    ([[[3, 3], [0, 0]], [["x", 0, 0, False]]], False),
    ([[], [["x", 0, 0, True]]], False),
    ([[[-5, -5], [100, -100]], [["sao", -6, -4, True], ["syd", 90, -95, True], ["sin", 80, -80, True]]], False),
    ([[[2, 2]], []], False),
    ([[[0, 0], [0, 0], [7, 0]], [["e1", 3, 4, True], ["e2", -3, -4, True], ["e3", 7, 1, True]]], False),
], fn=("nearestEdges", "nearest_edges"), params=["users", "edges"],
    constraints=["0 <= users.length <= 1000", "0 <= edges.length <= 100", "coordinates are integers in [-10^4, 10^4]", "edge names are distinct"],
    hints=["Skip unhealthy edges before comparing distances.",
           "Track the best distance and the best name together; break ties with a string comparison."])

# ---------------------------------------------------------------------------------------------------------------
# 06 SQL vs NoSQL
# ---------------------------------------------------------------------------------------------------------------
problem(6, "denormalize-orders", "Denormalise rows into documents", "Easy", """
You are moving a user profile page from a relational store (two tables joined at read time) to a document store (one document per user, read in a single lookup).

`users` is a list of `{id, name}` rows. `orders` is a list of `{id, userId, total}` rows. Build one document per user, in the same order as `users`:

- `id`, `name`: copied from the user row
- `orders`: that user's orders as `{id, total}` objects, sorted by order `id` ascending (empty list if none)
- `spent`: the sum of that user's order totals (0 if none)

Orders whose `userId` matches no user are orphans: leave them out.
""", """
function embedOrders(users, orders) {
  const byUser = new Map();
  for (const u of users) byUser.set(u.id, []);
  for (const o of orders) if (byUser.has(o.userId)) byUser.get(o.userId).push({ id: o.id, total: o.total });
  return users.map((u) => {
    const list = byUser.get(u.id).slice().sort((a, b) => a.id - b.id);
    return { id: u.id, name: u.name, orders: list, spent: list.reduce((s, o) => s + o.total, 0) };
  });
}
""", """
def embed_orders(users, orders):
    by_user = {u["id"]: [] for u in users}
    for o in orders:
        if o["userId"] in by_user:
            by_user[o["userId"]].append({"id": o["id"], "total": o["total"]})
    out = []
    for u in users:
        lst = sorted(by_user[u["id"]], key=lambda o: o["id"])
        out.append({"id": u["id"], "name": u["name"], "orders": lst, "spent": sum(o["total"] for o in lst)})
    return out
""", [
    ([[{"id": 1, "name": "Ada"}, {"id": 2, "name": "Lin"}],
      [{"id": 11, "userId": 1, "total": 30}, {"id": 10, "userId": 1, "total": 5}, {"id": 12, "userId": 2, "total": 7}]], True),
    ([[{"id": 1, "name": "Ada"}], []], True),
    ([[], [{"id": 1, "userId": 1, "total": 3}]], False),
    ([[{"id": 3, "name": "Kim"}, {"id": 1, "name": "Ada"}],
      [{"id": 5, "userId": 9, "total": 100}, {"id": 4, "userId": 1, "total": 2}]], False),
    ([[{"id": 7, "name": "Raj"}],
      [{"id": 3, "userId": 7, "total": 10}, {"id": 1, "userId": 7, "total": 20}, {"id": 2, "userId": 7, "total": 30}]], False),
    ([[{"id": 1, "name": "A"}, {"id": 2, "name": "B"}, {"id": 3, "name": "C"}],
      [{"id": 100, "userId": 2, "total": 0}, {"id": 99, "userId": 3, "total": -5}, {"id": 98, "userId": 3, "total": 15}]], False),
], fn=("embedOrders", "embed_orders"), params=["users", "orders"],
    constraints=["0 <= users.length, orders.length <= 10^4", "user ids are distinct, order ids are distinct", "totals are integers"],
    hints=["Group orders by userId in one pass with a hash map, instead of scanning all orders for every user.",
           "Initialise the map from the users so orphan orders are easy to drop."])

# ---------------------------------------------------------------------------------------------------------------
# 07 Database indexing
# ---------------------------------------------------------------------------------------------------------------
problem(7, "index-range-scan", "Range scan over a sorted index", "Easy", """
A B-tree index is, at its leaves, a sorted list of `(key, rowId)` entries. A query like `WHERE price BETWEEN lo AND hi` uses the index by seeking to the first entry with `key >= lo` (a binary search) and then scanning forward until `key > hi`.

`index` is a list of `[key, rowId]` pairs sorted by `key`, then by `rowId`. Return the `rowId`s of every entry with `lo <= key <= hi`, in index order. If `lo > hi` the result is empty.

Your seek must be a binary search (O(log n)); the scan then costs O(matches). A full scan of the list is the "no index" plan this exercise replaces.
""", """
function rangeLookup(index, lo, hi) {
  let a = 0, b = index.length; // first position with key >= lo
  while (a < b) {
    const m = (a + b) >> 1;
    if (index[m][0] < lo) a = m + 1; else b = m;
  }
  const out = [];
  for (let i = a; i < index.length && index[i][0] <= hi; i++) out.push(index[i][1]);
  return out;
}
""", """
def range_lookup(index, lo, hi):
    a, b = 0, len(index)  # first position with key >= lo
    while a < b:
        m = (a + b) // 2
        if index[m][0] < lo:
            a = m + 1
        else:
            b = m
    out = []
    i = a
    while i < len(index) and index[i][0] <= hi:
        out.append(index[i][1])
        i += 1
    return out
""", [
    ([[[3, 10], [5, 11], [5, 14], [8, 12], [9, 13]], 4, 8], True),
    ([[[1, 1], [2, 2]], 5, 9], True),
    ([[], 0, 100], False),
    ([[[1, 7], [1, 8], [1, 9]], 1, 1], False),
    ([[[-5, 1], [-2, 2], [0, 3], [4, 4]], -3, 0], False),
    ([[[1, 1], [2, 2], [3, 3]], 3, 1], False),
    ([[[10, 5]], 10, 10], False),
    ([[[i * 2, 100 + i] for i in range(50)], 17, 31], False),
    ([[[1, 1], [2, 2], [3, 3]], -100, 100], False),
], fn=("rangeLookup", "range_lookup"), params=["index", "lo", "hi"],
    constraints=["0 <= index.length <= 10^5", "keys and rowIds are integers", "index is sorted by key, then rowId"],
    hints=["Write a lower-bound binary search: the first position whose key is >= lo.",
           "From there, walk forward while key <= hi. Duplicated keys are adjacent, so they come out together."])

# ---------------------------------------------------------------------------------------------------------------
# 08 Replication
# ---------------------------------------------------------------------------------------------------------------
problem(8, "replica-lag", "Which replica reads are stale?", "Medium", """
A primary database ships every write to its read replicas asynchronously. Replica `r` applies a write made at time `t` at time `t + lags[r]`.

- `writes` is a list of `[t, key, value]`, sorted by `t` (ties keep list order: the later entry wins).
- `lags` maps replica name → replication lag (an integer ≥ 0).
- `reads` is a list of `[t, replica, key]`. The replica name `"primary"` means reading the primary itself (lag 0).

A node "has" a write once `t_write + lag <= t_read`. For each read return `[value, stale]`:

- `value`: the value of `key` on that node at the read's time (the latest write it has for that key), or `null` if it has none
- `stale`: `true` if that value differs from what the primary returns for the same key at the same time, else `false`
""", """
function replicaReads(writes, lags, reads) {
  const valueAt = (t, key, lag) => {
    let v = null;
    for (const [tw, k, val] of writes) if (k === key && tw + lag <= t) v = val;
    return v;
  };
  return reads.map(([t, replica, key]) => {
    const lag = replica === "primary" ? 0 : lags[replica];
    const v = valueAt(t, key, lag);
    return [v, v !== valueAt(t, key, 0)];
  });
}
""", """
def replica_reads(writes, lags, reads):
    def value_at(t, key, lag):
        v = None
        for tw, k, val in writes:
            if k == key and tw + lag <= t:
                v = val
        return v

    out = []
    for t, replica, key in reads:
        lag = 0 if replica == "primary" else lags[replica]
        v = value_at(t, key, lag)
        out.append([v, v != value_at(t, key, 0)])
    return out
""", [
    ([[[0, "x", 1], [10, "x", 2]], {"r1": 5}, [[12, "r1", "x"], [15, "r1", "x"], [12, "primary", "x"]]], True),
    ([[[5, "bal", 100]], {"eu": 3, "us": 0}, [[6, "eu", "bal"], [6, "us", "bal"], [8, "eu", "bal"]]], True),
    ([[], {"r": 2}, [[1, "r", "k"]]], False),
    ([[[1, "a", "v1"], [1, "a", "v2"]], {"r": 0}, [[1, "r", "a"], [0, "primary", "a"]]], False),
    ([[[0, "a", 1], [3, "b", 2], [4, "a", 3]], {"slow": 10, "fast": 1},
      [[4, "fast", "a"], [5, "fast", "a"], [9, "slow", "a"], [13, "slow", "b"], [14, "slow", "a"]]], False),
    ([[[2, "k", 7], [4, "k", 7]], {"r": 100}, [[3, "r", "k"], [50, "r", "k"], [104, "r", "k"]]], False),
    ([[[0, "p", 1], [1, "q", 2], [2, "p", 3]], {"a": 1, "b": 2},
      [[2, "a", "p"], [2, "b", "p"], [3, "a", "p"], [3, "b", "q"], [3, "primary", "q"]]], False),
], fn=("replicaReads", "replica_reads"), params=["writes", "lags", "reads"],
    constraints=["0 <= writes.length, reads.length <= 500", "times are non-negative integers", "every replica named in reads is in lags (or is \"primary\")"],
    hints=["Write one helper: the value of key on a node with lag L at time t.",
           "The primary is just a node with lag 0, so staleness is a comparison of two helper calls.",
           "Two writes of the same value mean a lagging replica can be behind but still not stale."])

# ---------------------------------------------------------------------------------------------------------------
# 09 Sharding
# ---------------------------------------------------------------------------------------------------------------
problem(9, "shard-router", "Hash and range shard router", "Easy", """
Write the routing function a sharded database client uses to decide which shard owns each key.

`config` is one of:

- `{"mode": "hash", "shards": N}`: shard = `fnv1a(key) mod N`
- `{"mode": "range", "bounds": [b1, b2, ...]}`: bounds are sorted strings that split the key space. Shard 0 holds keys `< b1`, shard 1 holds `b1 <= key < b2`, and so on; the last shard holds keys `>= ` the last bound. In other words, the shard is the number of bounds that are `<= key`. With no bounds there is one shard (0).

Return the list of shard numbers, one per key, in order. Compare strings by plain character order (`<` in both languages).

""" + FNV_TEXT, FNV_JS + """
function routeKeys(keys, config) {
  if (config.mode === "hash") return keys.map((k) => fnv1a(k) % config.shards);
  return keys.map((k) => config.bounds.filter((b) => b <= k).length);
}
""", FNV_PY + """

def route_keys(keys, config):
    if config["mode"] == "hash":
        return [fnv1a(k) % config["shards"] for k in keys]
    return [sum(1 for b in config["bounds"] if b <= k) for k in keys]
""", [
    ([["user:1", "user:2", "user:3"], {"mode": "hash", "shards": 4}], True),
    ([["apple", "mango", "zebra", "g"], {"mode": "range", "bounds": ["g", "n", "t"]}], True),
    ([[], {"mode": "hash", "shards": 3}], False),
    ([["a", "b", "c"], {"mode": "hash", "shards": 1}], False),
    ([["alpha", "omega"], {"mode": "range", "bounds": []}], False),
    ([["order:1001", "order:1002", "order:1003", "order:1004", "order:1005"], {"mode": "hash", "shards": 7}], False),
    ([["A", "a", "m", "n", "nz", "~"], {"mode": "range", "bounds": ["a", "n"]}], False),
    ([["", "x"], {"mode": "hash", "shards": 5}], False),
], fn=("routeKeys", "route_keys"), params=["keys", "config"], prelude_js=FNV_JS, prelude_py=FNV_PY,
    constraints=["0 <= keys.length <= 1000", "keys are ASCII strings", "1 <= shards <= 1024", "bounds are sorted and distinct"],
    hints=["Hash mode is one line once fnv1a works: hash then take the remainder.",
           "Range mode: count how many bounds are <= the key (or binary search with bisect_right)."])

# ---------------------------------------------------------------------------------------------------------------
# 10 Consistent hashing
# ---------------------------------------------------------------------------------------------------------------
problem(10, "hash-ring", "Consistent hash ring with virtual nodes", "Hard", """
Implement a consistent-hashing ring, the structure used by Dynamo-style stores and distributed caches to place keys on nodes so that adding or removing a node moves only a small share of the keys.

`HashRing(vnodes)` creates an empty ring. Each physical node is placed on the ring `vnodes` times.

- `add(node)`: place virtual nodes at positions `fnv1a(node + "#" + i)` for `i = 0 .. vnodes-1` (for example `"cache-a#0"`, `"cache-a#1"`). Adding a node that is already on the ring does nothing.
- `remove(node)`: remove all of that node's virtual nodes. Removing an unknown node does nothing.
- `get(key)`: let `h = fnv1a(key)`. Walk clockwise: return the node owning the first virtual node whose position is `>= h`; if there is none, wrap around to the virtual node with the smallest position. If two virtual nodes share a position, the one whose node name is alphabetically smaller comes first. Return `null` if the ring is empty.

`add` and `remove` return nothing. `get` should be O(log V) with a sorted array and binary search (V = number of virtual nodes).

""" + FNV_TEXT, FNV_JS + """
class HashRing {
  constructor(vnodes) {
    this.vnodes = vnodes;
    this.ring = []; // sorted [position, node]
    this.nodes = new Set();
  }
  add(node) {
    if (this.nodes.has(node)) return;
    this.nodes.add(node);
    for (let i = 0; i < this.vnodes; i++) this.ring.push([fnv1a(node + "#" + i), node]);
    this.ring.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  }
  remove(node) {
    if (!this.nodes.delete(node)) return;
    this.ring = this.ring.filter((e) => e[1] !== node);
  }
  get(key) {
    if (this.ring.length === 0) return null;
    const h = fnv1a(key);
    let a = 0, b = this.ring.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (this.ring[m][0] < h) a = m + 1; else b = m;
    }
    return this.ring[a === this.ring.length ? 0 : a][1];
  }
}
""", FNV_PY + """

class HashRing:
    def __init__(self, vnodes):
        self.vnodes = vnodes
        self.ring = []  # sorted (position, node)
        self.nodes = set()

    def add(self, node):
        if node in self.nodes:
            return
        self.nodes.add(node)
        for i in range(self.vnodes):
            self.ring.append((fnv1a(node + "#" + str(i)), node))
        self.ring.sort()

    def remove(self, node):
        if node not in self.nodes:
            return
        self.nodes.discard(node)
        self.ring = [e for e in self.ring if e[1] != node]

    def get(self, key):
        if not self.ring:
            return None
        h = fnv1a(key)
        a, b = 0, len(self.ring)
        while a < b:
            m = (a + b) // 2
            if self.ring[m][0] < h:
                a = m + 1
            else:
                b = m
        return self.ring[0 if a == len(self.ring) else a][1]
""", [
    ([["HashRing", 3], ["add", "cache-a"], ["add", "cache-b"], ["add", "cache-c"],
      ["get", "user:1"], ["get", "user:2"], ["get", "user:3"], ["get", "user:4"]], True),
    ([["HashRing", 2], ["get", "k"], ["add", "solo"], ["get", "k"], ["get", "other"], ["remove", "solo"], ["get", "k"]], True),
    ([["HashRing", 4], ["add", "n1"], ["add", "n2"], ["add", "n3"], ["get", "alpha"], ["get", "beta"], ["get", "gamma"],
      ["get", "delta"], ["remove", "n2"], ["get", "alpha"], ["get", "beta"], ["get", "gamma"], ["get", "delta"]], False),
    ([["HashRing", 1], ["add", "a"], ["add", "a"], ["add", "b"], ["remove", "zzz"], ["get", "x"], ["get", "y"], ["get", "z"]], False),
    ([["HashRing", 8], ["add", "s1"], ["add", "s2"], ["get", "session:42"], ["add", "s3"], ["get", "session:42"],
      ["get", "session:43"], ["get", "session:44"], ["get", "session:45"]], False),
    ([["HashRing", 5], ["add", "east"], ["add", "west"], ["remove", "east"], ["get", "a"], ["get", "b"], ["add", "east"],
      ["get", "a"], ["get", "b"]], False),
    ([["HashRing", 10], ["add", "node-1"], ["add", "node-2"], ["add", "node-3"], ["add", "node-4"],
      ["get", "img/1.png"], ["get", "img/2.png"], ["get", "img/3.png"], ["get", "img/4.png"], ["get", "img/5.png"]], False),
], cls="HashRing", ctor=["vnodes"], methods=[("add", ["node"]), ("remove", ["node"]), ("get", ["key"])],
    prelude_js=FNV_JS, prelude_py=FNV_PY,
    constraints=["1 <= vnodes <= 100", "at most 20 physical nodes", "node names and keys are ASCII strings", "at most 300 operations"],
    hints=["Store the ring as a sorted list of (position, node) pairs; sort by position, then by node name.",
           "get is a lower-bound binary search for fnv1a(key); if it runs off the end, wrap to index 0.",
           "Removing a node only deletes its own entries, so keys owned by other nodes do not move."])

# ---------------------------------------------------------------------------------------------------------------
# 11 CAP theorem
# ---------------------------------------------------------------------------------------------------------------
problem(11, "quorum-decisions", "Quorums under a partition: CP vs AP", "Medium", """
A key is replicated on `n` nodes. A write must be acknowledged by `w` replicas and a read must hear from `r` replicas. During a network partition the coordinator can reach only some replicas.

`requests` is a list of `[op, reachable]` where `op` is `"read"` or `"write"` and `reachable` is how many replicas the coordinator can currently reach (0..n). The quorum needed is `w` for writes and `r` for reads. Decide each request according to `mode`:

- `"CP"` (choose consistency): `"ok"` if `reachable >= quorum`, otherwise `"reject"`.
- `"AP"` (choose availability): `"ok"` if `reachable >= quorum`; `"sloppy"` if `1 <= reachable < quorum` (accept it on fewer replicas and repair later, accepting possible stale reads or conflicts); `"reject"` only if `reachable == 0`.

Return an object `{"strong": bool, "decisions": [...]}` where `strong` is `true` when the read and write quorums must overlap (`r + w > n`), so every quorum read sees the latest quorum write.
""", """
function quorum(n, w, r, mode, requests) {
  const decisions = requests.map(([op, reachable]) => {
    const need = op === "write" ? w : r;
    if (reachable >= need) return "ok";
    if (mode === "AP" && reachable >= 1) return "sloppy";
    return "reject";
  });
  return { strong: r + w > n, decisions };
}
""", """
def quorum(n, w, r, mode, requests):
    decisions = []
    for op, reachable in requests:
        need = w if op == "write" else r
        if reachable >= need:
            decisions.append("ok")
        elif mode == "AP" and reachable >= 1:
            decisions.append("sloppy")
        else:
            decisions.append("reject")
    return {"strong": r + w > n, "decisions": decisions}
""", [
    ([3, 2, 2, "CP", [["write", 3], ["read", 2], ["write", 1]]], True),
    ([3, 2, 2, "AP", [["write", 1], ["read", 0], ["read", 2]]], True),
    ([3, 1, 1, "CP", [["write", 1], ["read", 1]]], False),
    ([5, 3, 3, "CP", [["write", 2], ["read", 3], ["write", 5], ["read", 0]]], False),
    ([5, 5, 1, "AP", [["write", 4], ["read", 1], ["write", 5], ["write", 0]]], False),
    ([1, 1, 1, "CP", [["read", 0], ["read", 1]]], False),
    ([4, 2, 2, "AP", [["read", 1], ["write", 2]]], False),
    ([3, 3, 1, "CP", []], False),
], fn=("quorum", "quorum"), params=["n", "w", "r", "mode", "requests"],
    constraints=["1 <= n <= 15", "1 <= w, r <= n", "0 <= reachable <= n", "mode is \"CP\" or \"AP\""],
    hints=["Pick the quorum size from the operation, then compare with reachable.",
           "Overlap is the pigeonhole principle: if r + w > n, any read set and write set share at least one replica.",
           "Note r + w = n (for example 4, 2, 2) is not enough for overlap."])

# ---------------------------------------------------------------------------------------------------------------
# 12 Consistency models
# ---------------------------------------------------------------------------------------------------------------
problem(12, "read-your-writes", "Read-your-writes session routing", "Medium", """
Replicas are eventually consistent, but users must always see their own writes. A common fix is to track, per session, the version of the user's last write and only read from a replica that has caught up to it.

`SessionRouter(replicas)` takes replica names in preference order. The primary's version starts at 0 and every replica has applied version 0.

- `write(user)`: the user writes to the primary. The primary's version goes up by 1; remember it as that user's last-write version and return it.
- `sync(replica, version)`: replication progress: the replica has now applied everything up to `version`. A replica never goes backwards and can never be ahead of the primary, so set its applied version to `max(current, min(version, primaryVersion))`. Returns nothing.
- `read(user)`: return the first replica (in preference order) whose applied version is `>=` the user's last-write version (0 for a user who never wrote). If no replica qualifies, return `"primary"`.
""", """
class SessionRouter {
  constructor(replicas) {
    this.replicas = replicas.slice();
    this.applied = {};
    for (const r of replicas) this.applied[r] = 0;
    this.version = 0;
    this.lastWrite = {};
  }
  write(user) {
    this.version++;
    this.lastWrite[user] = this.version;
    return this.version;
  }
  sync(replica, version) {
    this.applied[replica] = Math.max(this.applied[replica], Math.min(version, this.version));
  }
  read(user) {
    const need = this.lastWrite[user] || 0;
    for (const r of this.replicas) if (this.applied[r] >= need) return r;
    return "primary";
  }
}
""", """
class SessionRouter:
    def __init__(self, replicas):
        self.replicas = list(replicas)
        self.applied = {r: 0 for r in replicas}
        self.version = 0
        self.last_write = {}

    def write(self, user):
        self.version += 1
        self.last_write[user] = self.version
        return self.version

    def sync(self, replica, version):
        self.applied[replica] = max(self.applied[replica], min(version, self.version))

    def read(self, user):
        need = self.last_write.get(user, 0)
        for r in self.replicas:
            if self.applied[r] >= need:
                return r
        return "primary"
""", [
    ([["SessionRouter", ["r1", "r2"]], ["write", "ana"], ["read", "ana"], ["read", "bob"], ["sync", "r2", 1], ["read", "ana"]], True),
    ([["SessionRouter", ["r1"]], ["write", "u"], ["write", "u"], ["sync", "r1", 1], ["read", "u"], ["sync", "r1", 2], ["read", "u"]], True),
    ([["SessionRouter", []], ["read", "x"], ["write", "x"], ["read", "x"]], False),
    ([["SessionRouter", ["a", "b"]], ["write", "p"], ["write", "q"], ["sync", "a", 1], ["sync", "b", 2], ["read", "p"], ["read", "q"], ["sync", "a", 1], ["read", "q"]], False),
    ([["SessionRouter", ["a"]], ["write", "u"], ["sync", "a", 99], ["write", "u"], ["read", "u"], ["sync", "a", 2], ["read", "u"]], False),
    ([["SessionRouter", ["a", "b"]], ["write", "u"], ["sync", "b", 1], ["sync", "b", 0], ["read", "u"], ["write", "v"], ["read", "u"], ["read", "v"]], False),
    ([["SessionRouter", ["near", "far"]], ["read", "anon"], ["write", "w"], ["sync", "far", 1], ["read", "w"], ["read", "anon"]], False),
], cls="SessionRouter", ctor=["replicas"], methods=[("write", ["user"]), ("sync", ["replica", "version"]), ("read", ["user"])],
    constraints=["0 <= replicas.length <= 10", "at most 300 operations", "sync is only called with known replicas"],
    hints=["Three pieces of state: the primary version, each replica's applied version, each user's last-write version.",
           "Clamp sync to the primary's version and never let a replica's version decrease.",
           "A user who never wrote has nothing to wait for: any replica will do."])

# ---------------------------------------------------------------------------------------------------------------
# 13 Message queues
# ---------------------------------------------------------------------------------------------------------------
problem(13, "visibility-queue", "Queue with acks, visibility timeout and a dead-letter queue", "Hard", """
Implement the delivery semantics of an SQS-style message queue: at-least-once delivery with a visibility timeout and a dead-letter queue (DLQ). Time is passed in as an integer argument.

`Queue(visibilityTimeout, maxReceives)` creates an empty queue.

- `send(body, t)`: enqueue a message and return its id. Ids are 1, 2, 3, ... in send order.
- `receive(t)`: deliver the oldest (lowest id) message that is visible at time `t`, as `[id, body]`, or `null` if there is none. A message is visible if it has never been received, or its in-flight deadline is `<= t`. Receiving a message makes it in flight until `t + visibilityTimeout` and counts one receive.
  - Before delivering, check the receive count: a visible message that has already been received `maxReceives` times is moved to the DLQ instead (it is removed from the queue) and the scan continues with the next message.
- `ack(id, t)`: the consumer finished processing. If message `id` is still in the queue, in flight, and `t` is before its deadline (`t < deadline`), delete it and return `true`. Otherwise return `false` (the lease expired, the message was never received, or it is already gone).
- `dlq()`: return the ids in the DLQ, in the order they were moved there.
""", """
class Queue {
  constructor(visibilityTimeout, maxReceives) {
    this.vt = visibilityTimeout;
    this.max = maxReceives;
    this.msgs = new Map(); // id -> {body, deadline, receives}; insertion order = id order
    this.nextId = 1;
    this.dead = [];
  }
  send(body, t) {
    const id = this.nextId++;
    this.msgs.set(id, { body, deadline: null, receives: 0 });
    return id;
  }
  receive(t) {
    for (const [id, m] of this.msgs) {
      if (m.deadline !== null && m.deadline > t) continue; // in flight
      if (m.receives >= this.max) { this.msgs.delete(id); this.dead.push(id); continue; }
      m.receives++;
      m.deadline = t + this.vt;
      return [id, m.body];
    }
    return null;
  }
  ack(id, t) {
    const m = this.msgs.get(id);
    if (!m || m.deadline === null || t >= m.deadline) return false;
    this.msgs.delete(id);
    return true;
  }
  dlq() { return this.dead.slice(); }
}
""", """
class Queue:
    def __init__(self, visibilityTimeout, maxReceives):
        self.vt = visibilityTimeout
        self.max = maxReceives
        self.msgs = {}  # id -> [body, deadline, receives]; dicts keep insertion (id) order
        self.next_id = 1
        self.dead = []

    def send(self, body, t):
        i = self.next_id
        self.next_id += 1
        self.msgs[i] = [body, None, 0]
        return i

    def receive(self, t):
        for i in list(self.msgs):
            body, deadline, receives = self.msgs[i]
            if deadline is not None and deadline > t:
                continue  # in flight
            if receives >= self.max:
                del self.msgs[i]
                self.dead.append(i)
                continue
            self.msgs[i] = [body, t + self.vt, receives + 1]
            return [i, body]
        return None

    def ack(self, i, t):
        m = self.msgs.get(i)
        if m is None or m[1] is None or t >= m[1]:
            return False
        del self.msgs[i]
        return True

    def dlq(self):
        return list(self.dead)
""", [
    ([["Queue", 30, 3], ["send", "a", 0], ["send", "b", 0], ["receive", 1], ["receive", 2], ["ack", 1, 10], ["receive", 3], ["receive", 40]], True),
    ([["Queue", 10, 2], ["send", "job", 0], ["receive", 0], ["receive", 10], ["receive", 20], ["dlq"], ["ack", 1, 21]], True),
    ([["Queue", 5, 5], ["receive", 0], ["ack", 1, 0], ["send", "x", 0], ["ack", 1, 0], ["receive", 1], ["ack", 1, 6], ["receive", 6], ["ack", 1, 7], ["ack", 1, 8], ["receive", 100]], False),
    ([["Queue", 10, 1], ["send", "a", 0], ["send", "b", 0], ["send", "c", 0], ["receive", 0], ["receive", 0], ["ack", 2, 5],
      ["receive", 20], ["dlq"]], False),
    ([["Queue", 3, 3], ["send", "m1", 0], ["receive", 0], ["receive", 2], ["receive", 3], ["ack", 1, 3], ["ack", 1, 5], ["receive", 6], ["receive", 9], ["receive", 12], ["dlq"]], False),
    ([["Queue", 100, 2], ["send", "p", 0], ["send", "q", 1], ["send", "r", 2], ["receive", 3], ["receive", 4], ["receive", 5], ["receive", 6],
      ["ack", 2, 50], ["receive", 103], ["receive", 104], ["receive", 105]], False),
    ([["Queue", 1, 1], ["send", "z", 0], ["dlq"], ["receive", 0], ["receive", 0], ["receive", 1], ["receive", 1], ["dlq"]], False),
], cls="Queue", ctor=["visibilityTimeout", "maxReceives"],
    methods=[("send", ["body", "t"]), ("receive", ["t"]), ("ack", ["id", "t"]), ("dlq", [])],
    constraints=["1 <= visibilityTimeout <= 10^4", "1 <= maxReceives <= 10", "t never decreases between calls", "at most 300 operations"],
    hints=["Store per message: body, in-flight deadline (or none) and receive count, in id order.",
           "receive scans in id order and skips messages whose deadline is still in the future.",
           "A message is dead-lettered lazily: only when a receive finds it visible again with its receive budget used up."])

# ---------------------------------------------------------------------------------------------------------------
# 14 Pub/sub
# ---------------------------------------------------------------------------------------------------------------
problem(14, "topic-broker", "Pub/sub broker with topic wildcards", "Medium", """
Implement an in-memory publish/subscribe broker with AMQP-style topic patterns. Topics are dot-separated words such as `orders.eu.created`.

A subscription pattern is also dot-separated, where `*` matches exactly one word and `#` matches zero or more words. So `orders.*.created` matches `orders.eu.created`; `orders.#` matches `orders`, `orders.eu` and `orders.eu.created`; `#` matches everything.

`Broker()` creates an empty broker.

- `subscribe(sub, pattern)`: subscriber `sub` starts receiving messages whose topic matches `pattern`. Subscribing to the same pattern twice changes nothing.
- `unsubscribe(sub, pattern)`: remove that one subscription (unknown ones are ignored). Messages already delivered stay in the inbox.
- `publish(topic, msg)`: deliver `msg` to the inbox of every subscriber with at least one matching pattern, once per subscriber even if several of its patterns match. Return the number of subscribers it was delivered to (fan-out).
- `poll(sub)`: return and clear the subscriber's inbox, oldest message first. An unknown subscriber gets `[]`.
""", """
function topicMatch(p, t, i = 0, j = 0) {
  if (i === p.length) return j === t.length;
  if (p[i] === "#") {
    for (let k = j; k <= t.length; k++) if (topicMatch(p, t, i + 1, k)) return true;
    return false;
  }
  if (j === t.length) return false;
  return (p[i] === "*" || p[i] === t[j]) && topicMatch(p, t, i + 1, j + 1);
}
class Broker {
  constructor() {
    this.subs = new Map();   // sub -> Set of patterns
    this.inbox = new Map();  // sub -> list of messages
  }
  subscribe(sub, pattern) {
    if (!this.subs.has(sub)) this.subs.set(sub, new Set());
    this.subs.get(sub).add(pattern);
  }
  unsubscribe(sub, pattern) {
    if (this.subs.has(sub)) this.subs.get(sub).delete(pattern);
  }
  publish(topic, msg) {
    const t = topic.split(".");
    let count = 0;
    for (const [sub, patterns] of this.subs) {
      for (const p of patterns) {
        if (topicMatch(p.split("."), t)) {
          if (!this.inbox.has(sub)) this.inbox.set(sub, []);
          this.inbox.get(sub).push(msg);
          count++;
          break;
        }
      }
    }
    return count;
  }
  poll(sub) {
    const out = this.inbox.get(sub) || [];
    this.inbox.set(sub, []);
    return out;
  }
}
""", """
def topic_match(p, t, i=0, j=0):
    if i == len(p):
        return j == len(t)
    if p[i] == "#":
        return any(topic_match(p, t, i + 1, k) for k in range(j, len(t) + 1))
    if j == len(t):
        return False
    return (p[i] == "*" or p[i] == t[j]) and topic_match(p, t, i + 1, j + 1)


class Broker:
    def __init__(self):
        self.subs = {}   # sub -> set of patterns
        self.inbox = {}  # sub -> list of messages

    def subscribe(self, sub, pattern):
        self.subs.setdefault(sub, set()).add(pattern)

    def unsubscribe(self, sub, pattern):
        self.subs.get(sub, set()).discard(pattern)

    def publish(self, topic, msg):
        t = topic.split(".")
        count = 0
        for sub, patterns in self.subs.items():
            if any(topic_match(p.split("."), t) for p in patterns):
                self.inbox.setdefault(sub, []).append(msg)
                count += 1
        return count

    def poll(self, sub):
        out = self.inbox.get(sub, [])
        self.inbox[sub] = []
        return out
""", [
    ([["Broker"], ["subscribe", "billing", "orders.*.created"], ["subscribe", "audit", "#"],
      ["publish", "orders.eu.created", "o1"], ["publish", "users.signup", "u1"], ["poll", "billing"], ["poll", "audit"]], True),
    ([["Broker"], ["subscribe", "s", "orders.#"], ["publish", "orders", "a"], ["publish", "orders.eu.paid", "b"], ["publish", "ordersx", "c"], ["poll", "s"], ["poll", "s"]], True),
    ([["Broker"], ["publish", "nobody.listens", "m"], ["poll", "ghost"]], False),
    ([["Broker"], ["subscribe", "s", "a.*"], ["subscribe", "s", "a.b"], ["subscribe", "s", "a.b"], ["publish", "a.b", "once"], ["poll", "s"]], False),
    ([["Broker"], ["subscribe", "s", "x.y"], ["publish", "x.y", 1], ["unsubscribe", "s", "x.y"], ["publish", "x.y", 2], ["poll", "s"], ["unsubscribe", "nope", "q"]], False),
    ([["Broker"], ["subscribe", "a", "*.created"], ["subscribe", "b", "*.*"], ["subscribe", "c", "*"],
      ["publish", "user.created", "m1"], ["publish", "user", "m2"], ["publish", "user.eu.created", "m3"], ["poll", "a"], ["poll", "b"], ["poll", "c"]], False),
    ([["Broker"], ["subscribe", "s", "#.error"], ["subscribe", "t", "app.#.error"], ["publish", "error", "e0"],
      ["publish", "app.error", "e1"], ["publish", "app.db.pool.error", "e2"], ["publish", "app.db.warn", "w"], ["poll", "s"], ["poll", "t"]], False),
    ([["Broker"], ["subscribe", "s", "#"], ["publish", "a", 1], ["publish", "a.b", 2], ["poll", "s"], ["publish", "c", 3], ["poll", "s"]], False),
], cls="Broker", ctor=[], methods=[("subscribe", ["sub", "pattern"]), ("unsubscribe", ["sub", "pattern"]),
                                    ("publish", ["topic", "msg"]), ("poll", ["sub"])],
    constraints=["at most 50 subscribers and 300 operations", "topics and patterns have at most 8 words", "messages are strings or integers"],
    hints=["Split pattern and topic on '.' and match word by word with recursion over two indices.",
           "'#' is the only tricky token: try letting it swallow 0, 1, 2, ... words.",
           "Stop checking a subscriber's patterns at the first match so it gets the message only once."])

# ---------------------------------------------------------------------------------------------------------------
# 15 Rate limiting
# ---------------------------------------------------------------------------------------------------------------
problem(15, "token-bucket", "Per-client token bucket rate limiter", "Medium", """
Implement a token-bucket rate limiter, the algorithm behind most API gateway limits. Each client key has its own bucket.

`RateLimiter(capacity, refillPerSec)`: every bucket holds at most `capacity` tokens and gains `refillPerSec` tokens per second, continuously (fractions count).

`allow(key, t)` is called for each request, with `t` in milliseconds (non-decreasing per key):

- A key seen for the first time gets a full bucket (`capacity` tokens) at time `t`.
- Otherwise first refill: `tokens = min(capacity, tokens + (t - last) * refillPerSec / 1000)`, then set `last = t`. Compute it in exactly that order.
- If `tokens >= 1`, spend one token and return `true`; otherwise return `false` (HTTP 429). A rejected request costs nothing.

Burst size is `capacity`; the long-run rate is `refillPerSec`.
""", """
class RateLimiter {
  constructor(capacity, refillPerSec) {
    this.capacity = capacity;
    this.rate = refillPerSec;
    this.buckets = new Map(); // key -> {tokens, last}
  }
  allow(key, t) {
    let b = this.buckets.get(key);
    if (!b) { b = { tokens: this.capacity, last: t }; this.buckets.set(key, b); }
    else {
      b.tokens = Math.min(this.capacity, b.tokens + ((t - b.last) * this.rate) / 1000);
      b.last = t;
    }
    if (b.tokens >= 1) { b.tokens -= 1; return true; }
    return false;
  }
}
""", """
class RateLimiter:
    def __init__(self, capacity, refillPerSec):
        self.capacity = capacity
        self.rate = refillPerSec
        self.buckets = {}  # key -> [tokens, last]

    def allow(self, key, t):
        b = self.buckets.get(key)
        if b is None:
            b = [self.capacity, t]
            self.buckets[key] = b
        else:
            b[0] = min(self.capacity, b[0] + ((t - b[1]) * self.rate) / 1000)
            b[1] = t
        if b[0] >= 1:
            b[0] -= 1
            return True
        return False
""", [
    ([["RateLimiter", 2, 1], ["allow", "u", 0], ["allow", "u", 0], ["allow", "u", 0], ["allow", "u", 999], ["allow", "u", 1000]], True),
    ([["RateLimiter", 1, 10], ["allow", "a", 0], ["allow", "b", 0], ["allow", "a", 50], ["allow", "a", 100]], True),
    ([["RateLimiter", 3, 1], ["allow", "k", 0], ["allow", "k", 0], ["allow", "k", 0], ["allow", "k", 0], ["allow", "k", 60000],
      ["allow", "k", 60000], ["allow", "k", 60000], ["allow", "k", 60000]], False),
    ([["RateLimiter", 5, 2], ["allow", "x", 0], ["allow", "x", 100], ["allow", "x", 200], ["allow", "x", 300], ["allow", "x", 400],
      ["allow", "x", 500], ["allow", "x", 600], ["allow", "x", 700], ["allow", "x", 800], ["allow", "x", 900], ["allow", "x", 1000]], False),
    ([["RateLimiter", 1, 3], ["allow", "q", 0], ["allow", "q", 333], ["allow", "q", 334], ["allow", "q", 667], ["allow", "q", 1000]], False),
    ([["RateLimiter", 0, 100], ["allow", "z", 0], ["allow", "z", 5000]], False),
    ([["RateLimiter", 2, 1], ["allow", "a", 0], ["allow", "a", 0], ["allow", "b", 10], ["allow", "a", 10], ["allow", "b", 10],
      ["allow", "b", 10], ["allow", "a", 1010]], False),
], cls="RateLimiter", ctor=["capacity", "refillPerSec"], methods=[("allow", ["key", "t"])],
    constraints=["0 <= capacity <= 1000", "1 <= refillPerSec <= 1000", "0 <= t <= 10^9, non-decreasing per key", "at most 500 operations"],
    hints=["You do not need a timer: refill lazily from the elapsed time on each call.",
           "Cap the bucket at capacity, so a long idle period never allows more than one burst.",
           "Keep fractional tokens; only spend when at least one whole token is available."])

# ---------------------------------------------------------------------------------------------------------------
# 16 Proxies and API gateway
# ---------------------------------------------------------------------------------------------------------------
problem(16, "gateway-routing", "API gateway path routing", "Medium", """
An API gateway (a reverse proxy) maps each incoming path to an upstream service by longest matching prefix, optionally stripping the prefix before forwarding.

`routes` is a list of `[prefix, upstream, strip]`. A prefix is `"/"` or starts with `/` and has no trailing slash. A prefix matches a path when:

- the prefix is `"/"` (matches every path), or
- the path equals the prefix, or the path starts with the prefix followed by `/`. So `/api` matches `/api` and `/api/users`, but not `/apiary`.

For each path, pick the matching route with the longest prefix and return `[upstream, forwardedPath]`:

- if `strip` is true and the prefix is not `"/"`, the forwarded path is the path with the prefix removed, or `"/"` if nothing is left
- otherwise the forwarded path is the original path

If no route matches, return `["404", path]`.
""", """
function routeRequests(routes, paths) {
  return paths.map((path) => {
    let best = null;
    for (const r of routes) {
      const p = r[0];
      const ok = p === "/" || path === p || path.startsWith(p + "/");
      if (ok && (best === null || p.length > best[0].length)) best = r;
    }
    if (best === null) return ["404", path];
    const [p, upstream, strip] = best;
    if (strip && p !== "/") return [upstream, path.slice(p.length) || "/"];
    return [upstream, path];
  });
}
""", """
def route_requests(routes, paths):
    out = []
    for path in paths:
        best = None
        for r in routes:
            p = r[0]
            ok = p == "/" or path == p or path.startswith(p + "/")
            if ok and (best is None or len(p) > len(best[0])):
                best = r
        if best is None:
            out.append(["404", path])
            continue
        p, upstream, strip = best
        if strip and p != "/":
            out.append([upstream, path[len(p):] or "/"])
        else:
            out.append([upstream, path])
    return out
""", [
    ([[["/api", "api-svc", True], ["/api/users", "user-svc", False], ["/", "web", False]],
      ["/api/orders/7", "/api/users/42", "/about"]], True),
    ([[["/api", "api-svc", True]], ["/apiary", "/api", "/"]], True),
    ([[], ["/x"]], False),
    ([[["/", "web", True]], ["/", "/a/b"]], False),
    ([[["/v1", "old", True], ["/v1/pay", "pay", True], ["/v1/pay/refunds", "refunds", False]],
      ["/v1/pay/refunds/9", "/v1/pay", "/v1/payx", "/v1/pay/charge"]], False),
    ([[["/static", "cdn", True]], ["/static/img/logo.png", "/static/", "/Static/a"]], False),
    ([[["/a", "A", False], ["/a/b", "B", True]], ["/a/b/c", "/a/bc", "/a"]], False),
], fn=("routeRequests", "route_requests"), params=["routes", "paths"],
    constraints=["0 <= routes.length <= 100", "1 <= paths.length <= 500", "prefixes are distinct", "matching is case-sensitive"],
    hints=["Check the segment boundary: prefix + '/' is what stops /api from matching /apiary.",
           "Among matching routes keep the one with the longest prefix.",
           "Stripping /static from /static/ leaves '/', and stripping /v1/pay from /v1/pay leaves '' which becomes '/'."])

# ---------------------------------------------------------------------------------------------------------------
# 17 Availability and redundancy
# ---------------------------------------------------------------------------------------------------------------
problem(17, "availability-math", "Availability of series and parallel systems", "Medium", """
Compute the availability of a system built from independent components.

A system is a nested object:

- `{"type": "component", "a": 0.999}`: a single component with availability `a`
- `{"type": "series", "parts": [...]}`: every part must be up (a request passes through all of them). Availability = product of the parts.
- `{"type": "parallel", "parts": [...]}`: at least one part must be up (redundant copies with failover). Availability = 1 − product of (1 − part).

Return `[availability, downtimeMinutesPerYear]`, where a year is 365 days, so downtime = `(1 − availability) × 525600`. Results are compared with a small tolerance.
""", """
function availability(system) {
  const a = (s) => {
    if (s.type === "component") return s.a;
    if (s.type === "series") return s.parts.reduce((p, x) => p * a(x), 1);
    return 1 - s.parts.reduce((p, x) => p * (1 - a(x)), 1);
  };
  const v = a(system);
  return [v, (1 - v) * 525600];
}
""", """
def availability(system):
    def a(s):
        if s["type"] == "component":
            return s["a"]
        if s["type"] == "series":
            p = 1.0
            for x in s["parts"]:
                p *= a(x)
            return p
        q = 1.0
        for x in s["parts"]:
            q *= 1 - a(x)
        return 1 - q

    v = a(system)
    return [v, (1 - v) * 525600]
""", [
    ([{"type": "series", "parts": [{"type": "component", "a": 0.99}, {"type": "component", "a": 0.99}]}], True),
    ([{"type": "parallel", "parts": [{"type": "component", "a": 0.99}, {"type": "component", "a": 0.99}]}], True),
    ([{"type": "component", "a": 0.9999}], False),
    ([{"type": "component", "a": 1}], False),
    ([{"type": "series", "parts": [
        {"type": "component", "a": 0.9999},
        {"type": "parallel", "parts": [{"type": "component", "a": 0.995}, {"type": "component", "a": 0.995}, {"type": "component", "a": 0.995}]},
        {"type": "parallel", "parts": [{"type": "component", "a": 0.999}, {"type": "component", "a": 0.99}]}]}], False),
    ([{"type": "parallel", "parts": [
        {"type": "series", "parts": [{"type": "component", "a": 0.99}, {"type": "component", "a": 0.98}]},
        {"type": "series", "parts": [{"type": "component", "a": 0.99}, {"type": "component", "a": 0.98}]}]}], False),
    ([{"type": "series", "parts": [{"type": "component", "a": 0.999}] * 10}], False),
    ([{"type": "parallel", "parts": [{"type": "component", "a": 0.5}, {"type": "component", "a": 0}]}], False),
], fn=("availability", "availability"), params=["system"], compare="float",
    constraints=["0 <= a <= 1", "nesting depth <= 6", "every series/parallel has at least one part"],
    hints=["Recurse: a component is a leaf, series multiplies availabilities, parallel multiplies unavailabilities.",
           "Two 99% parts in series give 98.01%; in parallel they give 99.99%.",
           "525600 = 365 × 24 × 60 minutes."])

# ---------------------------------------------------------------------------------------------------------------
# 18 Latency vs throughput
# ---------------------------------------------------------------------------------------------------------------
problem(18, "latency-percentiles", "Latency percentiles (nearest rank)", "Easy", """
Summarise a batch of request latencies the way a dashboard does: mean, max and tail percentiles.

`latencies` is a list of latencies in milliseconds (integers). `percentiles` is a list of integers `p` with `1 <= p <= 100`.

Use the **nearest-rank** definition: sort the latencies ascending; the p-th percentile is the value at 1-based rank `ceil(p × n / 100)`. Compute the rank with integers (for example `(p * n + 99) // 100`) so no floating-point rounding can move it.

Return `{"count": n, "mean": ..., "max": ..., "p": [...]}`, where `p` holds one value per requested percentile, in order. If `latencies` is empty, return `null`. `mean` is compared with a small tolerance.
""", """
function latencyReport(latencies, percentiles) {
  const n = latencies.length;
  if (n === 0) return null;
  const s = latencies.slice().sort((a, b) => a - b);
  let sum = 0;
  for (const x of s) sum += x;
  const p = percentiles.map((q) => s[Math.floor((q * n + 99) / 100) - 1]);
  return { count: n, mean: sum / n, max: s[n - 1], p };
}
""", """
def latency_report(latencies, percentiles):
    n = len(latencies)
    if n == 0:
        return None
    s = sorted(latencies)
    p = [s[(q * n + 99) // 100 - 1] for q in percentiles]
    return {"count": n, "mean": sum(s) / n, "max": s[-1], "p": p}
""", [
    ([[10, 20, 30, 40, 50, 60, 70, 80, 90, 1000], [50, 90, 99]], True),
    ([[5], [1, 50, 100]], True),
    ([[], [50]], False),
    ([[3, 1, 2], [33, 34, 67, 100]], False),
    ([[100] * 99 + [5000], [50, 99, 100]], False),
    ([[12, 7, 7, 30, 12, 9, 250, 8], [25, 50, 75, 95]], False),
    ([list(range(1, 201)), [1, 50, 90, 99, 100]], False),
    ([[40, 41], []], False),
], fn=("latencyReport", "latency_report"), params=["latencies", "percentiles"], compare="float",
    constraints=["0 <= latencies.length <= 10^4", "0 <= latency <= 10^6", "1 <= p <= 100"],
    hints=["Sort a copy; JavaScript's default sort is lexicographic, so pass a numeric comparator.",
           "Nearest rank is 1-based: subtract 1 to index the sorted array.",
           "Notice how one slow request in ten moves p99 but barely moves p50: that is why we watch tails."])

# ---------------------------------------------------------------------------------------------------------------
# 19 Back-of-the-envelope estimation
# ---------------------------------------------------------------------------------------------------------------
problem(19, "capacity-estimate", "Back-of-the-envelope estimator", "Easy", """
Turn product numbers into the capacity numbers an interviewer expects. `inputs` is an object with:

- `dau`: daily active users
- `writesPerUser`: writes (posts, messages ...) per user per day
- `readsPerWrite`: read/write ratio (reads per write)
- `bytesPerWrite`: stored bytes per write
- `retentionDays`: how long data is kept
- `replication`: number of stored copies
- `peakFactor`: peak traffic ÷ average traffic

Compute, using 86,400 seconds per day and 1 TB = 10^12 bytes:

- `writeQps` = dau × writesPerUser ÷ 86400
- `readQps` = writeQps × readsPerWrite
- `peakWriteQps` = writeQps × peakFactor, `peakReadQps` = readQps × peakFactor
- `storageTB` = dau × writesPerUser × bytesPerWrite × retentionDays × replication ÷ 10^12

Return an object with those five keys. Values are compared with a small relative tolerance.
""", """
function estimate(inputs) {
  const { dau, writesPerUser, readsPerWrite, bytesPerWrite, retentionDays, replication, peakFactor } = inputs;
  const writesPerDay = dau * writesPerUser;
  const writeQps = writesPerDay / 86400;
  const readQps = writeQps * readsPerWrite;
  return {
    writeQps,
    readQps,
    peakWriteQps: writeQps * peakFactor,
    peakReadQps: readQps * peakFactor,
    storageTB: (writesPerDay * bytesPerWrite * retentionDays * replication) / 1e12,
  };
}
""", """
def estimate(inputs):
    writes_per_day = inputs["dau"] * inputs["writesPerUser"]
    write_qps = writes_per_day / 86400
    read_qps = write_qps * inputs["readsPerWrite"]
    return {
        "writeQps": write_qps,
        "readQps": read_qps,
        "peakWriteQps": write_qps * inputs["peakFactor"],
        "peakReadQps": read_qps * inputs["peakFactor"],
        "storageTB": writes_per_day * inputs["bytesPerWrite"] * inputs["retentionDays"] * inputs["replication"] / 1e12,
    }
""", [
    ([{"dau": 100000000, "writesPerUser": 2, "readsPerWrite": 100, "bytesPerWrite": 1000, "retentionDays": 1825, "replication": 3, "peakFactor": 2}], True),
    ([{"dau": 86400, "writesPerUser": 1, "readsPerWrite": 10, "bytesPerWrite": 500, "retentionDays": 365, "replication": 1, "peakFactor": 3}], True),
    ([{"dau": 0, "writesPerUser": 5, "readsPerWrite": 10, "bytesPerWrite": 100, "retentionDays": 30, "replication": 3, "peakFactor": 2}], False),
    ([{"dau": 500000000, "writesPerUser": 40, "readsPerWrite": 1, "bytesPerWrite": 100, "retentionDays": 3650, "replication": 3, "peakFactor": 5}], False),
    ([{"dau": 1000000, "writesPerUser": 0.1, "readsPerWrite": 1000, "bytesPerWrite": 2000000, "retentionDays": 3650, "replication": 3, "peakFactor": 1.5}], False),
    ([{"dau": 10000, "writesPerUser": 20, "readsPerWrite": 0.5, "bytesPerWrite": 250, "retentionDays": 7, "replication": 2, "peakFactor": 10}], False),
], fn=("estimate", "estimate"), params=["inputs"], compare="float",
    constraints=["all inputs are non-negative numbers", "dau <= 10^10"],
    hints=["Compute writes per day once and reuse it.",
           "A handy rule: 1 million requests per day is about 12 requests per second on average."],
    explain=["2e8 writes/day ≈ 2,315 writes/s, 231k reads/s, and 1,095 TB for 5 years with 3 copies.", None])

# ---------------------------------------------------------------------------------------------------------------
# 20 Observability
# ---------------------------------------------------------------------------------------------------------------
problem(20, "alert-rule", "Evaluate an alert rule over a metrics window", "Medium", """
Implement the evaluation loop of a Prometheus-style alert such as "error rate averaged over the last `window` samples is above `threshold` for `forCount` consecutive evaluations".

`samples` is a list of `[t, value]`, one per scrape, sorted by `t`. The rule is evaluated at every sample once `window` samples are available (from the `window`-th sample on):

- `avg` = the sum of the last `window` values (added oldest to newest) divided by `window`. The evaluation is **breaching** when `avg > threshold`.
- The alert has three states: inactive, pending, firing. A breaching evaluation increases a streak counter; a non-breaching one resets it to 0.
- When the streak reaches `forCount` and the alert is not firing, it starts firing: emit `[t, "FIRING"]`.
- When a non-breaching evaluation happens while firing, it resolves: emit `[t, "RESOLVED"]`.

Return the list of events in time order. `forCount >= 1` avoids paging on a single noisy spike.
""", """
function evaluateAlerts(samples, threshold, window, forCount) {
  const events = [];
  let streak = 0, firing = false;
  for (let i = window - 1; i < samples.length; i++) {
    let sum = 0;
    for (let j = i - window + 1; j <= i; j++) sum += samples[j][1];
    const t = samples[i][0];
    if (sum / window > threshold) {
      streak++;
      if (!firing && streak >= forCount) { firing = true; events.push([t, "FIRING"]); }
    } else {
      streak = 0;
      if (firing) { firing = false; events.push([t, "RESOLVED"]); }
    }
  }
  return events;
}
""", """
def evaluate_alerts(samples, threshold, window, for_count):
    events = []
    streak, firing = 0, False
    for i in range(window - 1, len(samples)):
        total = 0
        for j in range(i - window + 1, i + 1):
            total += samples[j][1]
        t = samples[i][0]
        if total / window > threshold:
            streak += 1
            if not firing and streak >= for_count:
                firing = True
                events.append([t, "FIRING"])
        else:
            streak = 0
            if firing:
                firing = False
                events.append([t, "RESOLVED"])
    return events
""", [
    ([[[0, 1], [1, 9], [2, 9], [3, 9], [4, 1], [5, 1]], 5, 2, 2], True),
    ([[[0, 10], [1, 0], [2, 10], [3, 0]], 5, 1, 1], True),
    ([[], 1, 1, 1], False),
    ([[[0, 100], [1, 100]], 5, 3, 1], False),
    ([[[0, 6], [1, 6], [2, 4], [3, 6], [4, 6], [5, 6]], 5, 1, 3], False),
    ([[[0, 5], [1, 5], [2, 5]], 5, 1, 1], False),
    ([[[10, 0], [20, 30], [30, 0], [40, 0], [50, 30], [60, 30], [70, 30], [80, 0], [90, 0], [100, 0]], 10, 3, 2], False),
    ([[[0, 2.5], [1, 2.5], [2, 2.6], [3, 2.4], [4, 2.4]], 2.5, 2, 1], False),
], fn=("evaluateAlerts", "evaluate_alerts"), params=["samples", "threshold", "window", "forCount"],
    constraints=["0 <= samples.length <= 2000", "1 <= window <= 100", "1 <= forCount <= 100"],
    hints=["The first evaluation is at index window - 1.",
           "Keep two variables: the breach streak and whether the alert is firing.",
           "A single spike shorter than forCount evaluations never fires: that is the 'for' clause doing its job."])


# ---------------------------------------------------------------------------------------------------------------
# Lessons
# ---------------------------------------------------------------------------------------------------------------
def Q(q, options, answer, why):
    return {"q": q, "options": options, "answer": answer, "why": why}


def A(title, brief, deliverables, rubric):
    return {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}


LESSONS = [
    ("Vertical vs horizontal scaling",
     "Vertical scaling (scale up) buys a bigger machine; horizontal scaling (scale out) adds more machines behind a load balancer. Scale up first because it is simple and keeps everything on one box, then scale out when you hit the largest instance, need fault tolerance, or need elastic capacity. Scaling out only works cleanly for stateless tiers, so the real cost is moving state (sessions, files, locks) into shared stores.",
     ["Vertical: no code changes, but a hard ceiling, a single point of failure and downtime to resize.",
      "Horizontal: near-linear capacity and redundancy, but needs a load balancer and stateless servers.",
      "Make the app tier stateless: sessions in Redis or signed cookies, files in object storage.",
      "Size for peak at a target utilisation (often 60–70%) plus N+1 spares, never for the average.",
      "Databases are the hard part: scale reads with replicas and writes with sharding, later."],
     [Q("Your single API server is at 90% CPU and the largest instance type is already in use. What is the next step?",
        ["Upgrade to a bigger instance", "Add servers behind a load balancer and move session state to a shared store",
         "Add more RAM to the server", "Lower the request timeout"], 1,
        "There is no bigger box left, so you must scale out, and that only works once no request depends on local in-memory state."),
      Q("Which is a genuine advantage of vertical scaling?",
        ["It removes the single point of failure", "It has no upper limit",
         "It needs no changes to application code or data layout", "It can be done with zero downtime on every platform"], 2,
        "Scale-up keeps the architecture unchanged; it does not add redundancy, it has a ceiling, and resizing often needs a restart."),
      Q("A service handles 3,000 rps; one server does 500 rps flat out; you target 60% utilisation and N+1. How many servers?",
        ["6", "7", "10", "11"], 3,
        "Usable capacity is 300 rps per server, so 3,000 / 300 = 10 active plus 1 spare = 11."),
      Q("Why must servers behind a round-robin load balancer be stateless?",
        ["Stateless servers use less memory", "A user's next request may land on a different server that has not seen their state",
         "Load balancers cannot forward cookies", "Stateful servers cannot use HTTPS"], 1,
        "Without sticky sessions any server may receive the next request, so per-user state must live in a shared store.")],
     A("Plan the scaling path for a growing web app",
       "A photo-sharing app runs on one 8-vCPU VM hosting the web app, uploads on local disk and Postgres. Traffic is 400 rps at peak and expected to grow 10x in a year. Write the staged plan: what you scale up first, what you must change before scaling out, and what the database does at each stage. Include capacity numbers for the 10x stage.",
       ["A diagram of the stage-1 (today) and stage-3 (10x) architectures",
        "The server-count calculation for 4,000 rps peak with a stated per-server capacity, utilisation target and spares",
        "A list of every piece of local state and where it moves", "Three failure modes of the final design and their mitigations"],
       ["Session, upload and cache state all leave the app servers", "The server count uses peak, a utilisation target and N+1",
        "The database plan is separate from the app-tier plan", "Each failure mode names a mitigation"])),

    ("Load balancing",
     "A load balancer spreads requests over a pool of healthy servers and hides individual servers from clients. It works at layer 4 (TCP connections, fast, content-blind) or layer 7 (HTTP: can route by path, header or cookie, terminate TLS, retry). The algorithm matters when requests differ in cost: round robin assumes equal work, least connections adapts to slow requests, and consistent hashing gives affinity.",
     ["L4 balances connections; L7 understands HTTP and can route, retry and terminate TLS.",
      "Round robin is simple and fair for uniform requests; least connections suits long or uneven requests.",
      "Health checks remove failed servers; connection draining lets in-flight requests finish on deploy.",
      "Sticky sessions trade even load for affinity; prefer stateless servers instead.",
      "The balancer itself must be redundant (active-passive pair, DNS, or anycast)."],
     [Q("Requests to your service vary from 5 ms to 30 s (report exports). Which algorithm keeps servers evenly busy?",
        ["Round robin", "Random", "Least connections", "IP hash"], 2,
        "Long requests pile up on whichever server got them; least connections steers new work away from busy servers."),
      Q("What can an L7 load balancer do that an L4 one cannot?",
        ["Route /api/* and /static/* to different pools", "Balance TCP connections", "Run health checks", "Use round robin"], 0,
        "Routing by URL path needs to parse HTTP; L4 sees only IPs and ports."),
      Q("A server fails its health checks. What should the balancer do with requests already in flight on it?",
        ["Retry every one of them on another server immediately", "Stop sending new requests; let in-flight ones finish or time out",
         "Restart the server", "Drop the whole pool"], 1,
        "Removing it from rotation stops new traffic; blindly retrying non-idempotent requests (like payments) can duplicate them."),
      Q("Your balancer is a single VM. What is the main risk?",
        ["It will be too slow", "It is a single point of failure", "It cannot do TLS", "It breaks round robin"], 1,
        "Every request goes through it, so it needs its own redundancy, such as a floating IP with a standby or a managed LB.")],
     A("Design the load-balancing layer for a checkout service",
       "Checkout runs on 12 servers; most requests take 50 ms but payment confirmation can take 8 s while waiting on a provider. Deploys happen 10 times a day. Choose L4 or L7, the algorithm, health check settings, and the deploy procedure. Explain what happens to a user's in-flight payment when a server is drained or dies.",
       ["A one-page design with the chosen algorithm and why", "Health check config: path, interval, failure threshold, and the detection time it implies",
        "A deploy procedure using connection draining", "A note on which requests are safe to retry and how idempotency keys help"],
       ["The algorithm choice is justified by the uneven request durations", "Detection time is computed (interval × threshold)",
        "Non-idempotent requests are not retried blindly", "The balancer itself is redundant"])),

    ("Caching",
     "A cache keeps a copy of hot data in fast storage (memory) so most reads skip the slow source. It pays off when reads dominate, the working set fits, and some staleness is acceptable. Caches exist at every layer (browser, CDN, application, database), and their hard parts are invalidation, eviction and protecting the database when the cache misses.",
     ["Hit ratio is the key metric: at 95% hits only 1 in 20 reads reaches the database.",
      "Eviction: LRU for recency, LFU for frequency, TTL to bound staleness.",
      "Cache-aside (lazy loading) is the default: read the cache, on a miss load from the DB and populate.",
      "Invalidate on write (delete the key) rather than updating it, to avoid racing writers.",
      "Thundering herd: when a hot key expires, use request coalescing or a lock so one caller refills it."],
     [Q("Hit ratio goes from 90% to 99%. By how much does load on the database drop?",
        ["About 9%", "About 50%", "About 90% (10x fewer reads)", "No change"], 2,
        "Misses fall from 10% to 1% of reads, a 10x reduction; small hit-ratio gains at the top are worth a lot."),
      Q("A celebrity's profile key expires and 50,000 requests miss at once. What is this, and the fix?",
        ["Cache penetration; add a Bloom filter", "Thundering herd; let one request refill while others wait or serve stale",
         "Cache poisoning; use HTTPS", "Write amplification; batch writes"], 1,
        "Simultaneous misses on one hot key stampede the database; coalescing or a refill lock turns 50,000 queries into one."),
      Q("Why is deleting the cache key on write usually safer than writing the new value into the cache?",
        ["Deleting is faster", "Two concurrent writers can set the cache in the wrong order and leave a stale value for good",
         "Caches cannot be updated", "It saves memory"], 1,
        "With delete, the next read reloads the committed value; with set, an older writer can land last and stick until TTL."),
      Q("Which workload benefits least from a cache?",
        ["Product pages read 1,000x per update", "Session lookups", "A write-heavy audit log that is rarely read", "Feature-flag config"], 2,
        "Caching helps repeated reads; data written once and seldom read just churns the cache.")],
     A("Add a cache to a slow product catalogue",
       "A product API serves 20,000 reads/s and 50 writes/s; the database handles 2,000 queries/s comfortably. 10% of products get 90% of traffic, each product is 2 KB, and there are 5 million products. Design the cache: pattern, key format, TTL, eviction, sizing and how writes invalidate. Estimate the hit ratio you need and the memory required.",
       ["The minimum hit ratio so the DB stays under 2,000 qps, with the arithmetic", "Cache memory for the hot set (with overhead) and the node count",
        "The read and write paths as numbered steps", "How you handle a stampede on a hot key and a cache-node failure"],
       ["The hit ratio calculation is correct (at least 90%)", "Memory is sized from the hot set, not the whole catalogue",
        "Writes invalidate rather than blindly set", "Stampede and node-loss behaviour are both covered"])),

    ("Cache strategies",
     "The strategy decides who talks to the database and when. Cache-aside puts the application in charge; read-through and write-through hide the database behind the cache; write-back (write-behind) acknowledges writes from the cache and flushes later; write-around skips the cache on writes. Each trades write latency, read freshness and the risk of losing data differently.",
     ["Cache-aside: app reads the cache, falls back to the DB and fills the cache; simplest and most common.",
      "Write-through: every write goes to cache and DB synchronously; consistent but slower writes.",
      "Write-back: writes hit only the cache and are flushed later; fastest writes, coalesces repeats, can lose data on a crash.",
      "Write-around: writes go to the DB only; good for data that is not read back soon.",
      "Match the strategy to the data: counters and metrics tolerate write-back, money never does."],
     [Q("Which strategy can lose acknowledged writes if a cache node crashes?",
        ["Write-through", "Write-around", "Write-back", "Cache-aside"], 2,
        "Write-back acknowledges before persisting; dirty entries die with the node unless the cache is replicated or journaled."),
      Q("A key is written 1,000 times per second (a view counter). Which strategy minimises database writes?",
        ["Write-through", "Write-back with periodic flush", "Write-around", "Cache-aside with delete on write"], 1,
        "Write-back coalesces the 1,000 updates into one flush; the others write every update to the DB."),
      Q("You upload many log files that are almost never read again. Which write strategy avoids polluting the cache?",
        ["Write-around", "Write-through", "Write-back", "Read-through"], 0,
        "Write-around sends writes straight to storage so one-off data does not evict genuinely hot entries."),
      Q("What is the main cost of write-through?",
        ["Stale reads", "Higher write latency since each write waits for both cache and database", "Data loss on crash", "Lower hit ratio for recent writes"], 1,
        "Write-through keeps cache and DB in sync, so a write is as slow as the slower of the two.")],
     A("Choose cache strategies for three kinds of data",
       "A social app has (1) like counts updated 50k times/s, (2) user profiles read 100x more than written, (3) wallet balances used for purchases. For each, choose a strategy, a TTL and an invalidation rule, and say what a cache-node crash does to each. Then write the read and write paths for the wallet.",
       ["A table: data type, strategy, TTL, invalidation, crash impact", "Numbered read/write steps for wallet balances",
        "The maximum data loss window for the like counter, in seconds, given your flush interval"],
       ["Money never uses write-back", "The like counter uses coalescing writes and its loss window is stated",
        "Every choice names the trade-off it accepts"])),

    ("CDN",
     "A content delivery network caches content on edge servers (points of presence) close to users, so requests travel tens of kilometres instead of thousands. It cuts latency, offloads the origin and absorbs traffic spikes and DDoS attacks. Static assets are the classic use; dynamic responses can be cached briefly with the right headers, and versioned file names make invalidation trivial.",
     ["Users are steered to a nearby edge by DNS (GeoDNS) or anycast routing.",
      "Cache-Control (max-age, s-maxage, stale-while-revalidate) controls what the edge keeps and for how long.",
      "Use content-hashed file names (app.3f9a.js) with long TTLs instead of purging.",
      "Push CDNs upload content ahead of time; pull CDNs fetch from the origin on the first miss.",
      "Origin shield: a mid-tier cache that collapses misses from many edges into one origin request."],
     [Q("You deploy a new app.js but users still get the old one for hours. What is the robust fix?",
        ["Lower the TTL to 1 second", "Ship it as app.<contenthash>.js and reference the new name from the HTML", "Disable the CDN for JavaScript", "Ask users to clear their cache"], 1,
        "A new name is a new cache key, so it is fetched immediately while old pages keep working; tiny TTLs throw away the CDN's benefit."),
      Q("What does an origin shield reduce?",
        ["Latency to users", "The number of requests reaching the origin when many edges miss at once", "TLS handshake cost", "DNS lookups"], 1,
        "Edges miss through one shield, which fetches each object from the origin once."),
      Q("Which response should usually not be cached at a shared CDN edge?",
        ["A logo image", "A versioned CSS bundle", "A logged-in user's account page", "A public product image"], 2,
        "Personalised responses must be Cache-Control: private (or no-store), or one user's data can be served to another."),
      Q("How does anycast route a user to a nearby edge?",
        ["The browser measures latency to all edges", "Many edges announce the same IP and BGP delivers packets to the topologically nearest",
         "The origin redirects with HTTP 302", "DNS always returns every edge IP"], 1,
        "With anycast one address exists in many places and the network picks the closest path.")],
     A("Put a CDN in front of a video-learning site",
       "Your site serves 2 TB/day of video segments and 50 GB/day of JS/CSS/images to users on four continents, from one origin in Mumbai. Design the CDN setup: what is cached, TTLs and headers per content type, file naming, purge strategy and origin protection. Estimate origin egress before and after with a 95% edge hit ratio.",
       ["A table of content types with Cache-Control headers", "Before/after origin egress per day",
        "The invalidation plan for a bad JS deploy", "What happens when the origin is down (stale-if-error)"],
       ["Personalised responses are never cached at the edge", "Static assets use hashed names and long TTLs",
        "Egress arithmetic is shown", "An origin outage plan is included"])),

    ("SQL vs NoSQL",
     "Relational databases store normalised tables, join at query time and give ACID transactions and flexible ad-hoc queries. NoSQL stores (document, key-value, wide-column, graph) shape data around known access patterns, usually denormalised, and scale out by partitioning, often with weaker transactions. Choose by access pattern, consistency needs and scale, not fashion.",
     ["SQL: strong schema, joins, multi-row ACID transactions; the safe default.",
      "Document stores: one read returns a whole aggregate (user + orders); great when you always read it together.",
      "Key-value and wide-column stores: massive write throughput and simple lookups by key.",
      "Denormalising trades write complexity (update many copies) for fast reads.",
      "Modern SQL scales far (replicas, partitioning); many systems use both, each where it fits."],
     [Q("A banking ledger needs multi-account transfers that must never half-apply. Which store fits best?",
        ["A key-value cache", "A relational database with transactions", "A wide-column store with eventual consistency", "A search index"], 1,
        "Atomic multi-row updates are exactly what ACID transactions give you."),
      Q("A profile page always loads a user with their last 20 orders. What does a document model buy?",
        ["Better ad-hoc analytics", "One lookup instead of a join, because the aggregate is stored together", "Stronger consistency", "Smaller storage"], 1,
        "Embedding the orders in the user document matches the access pattern and avoids the join."),
      Q("What is the main cost of denormalising a user's name into every comment?",
        ["Slower reads", "A rename must update many copies, and they can drift", "No indexing is possible", "It needs joins"], 1,
        "Duplicated data makes writes fan out and needs a plan for keeping copies in sync."),
      Q("You must store 1 million sensor readings per second, always queried by device and time range. A good fit?",
        ["A single relational primary", "A wide-column or time-series store partitioned by device", "A graph database", "A document store with joins"], 1,
        "Huge append-only writes with key-plus-range reads are the sweet spot for wide-column and time-series stores.")],
     A("Choose data stores for a food-delivery app",
       "The app needs: orders and payments, restaurant menus that change rarely but are read constantly, courier GPS pings every 5 seconds from 100k couriers, and a 'restaurants near me' search. Pick a store for each, write the schema or document shape, and list the main query each must serve fast.",
       ["A table: data, store type, why, main access pattern", "A schema for orders/payments and a document shape for menus",
        "The write rate for GPS pings and where they live", "One sentence on how data moves between the stores (events or CDC)"],
       ["Payments use a transactional store", "Each choice is justified by an access pattern",
        "GPS write rate is computed (20k writes/s)", "Cross-store consistency is addressed"])),

    ("Database indexing",
     "An index is a separate sorted structure (usually a B-tree) that maps column values to rows, turning a full table scan (O(n)) into a seek (O(log n)) plus a short range scan. Indexes speed reads but slow every write and use space, so you add them for real query patterns. Composite indexes follow the leftmost-prefix rule, and a covering index answers a query without touching the table.",
     ["B-tree indexes support equality, range and ORDER BY; hash indexes only equality.",
      "Composite index (a, b) serves WHERE a = ? and WHERE a = ? AND b > ?, but not WHERE b = ? alone.",
      "Every insert/update/delete must also update each index: write cost grows with index count.",
      "Low-selectivity columns (a boolean) rarely benefit; the planner may scan anyway.",
      "Use EXPLAIN to confirm the plan, and index foreign keys used in joins."],
     [Q("You have an index on (country, created_at). Which query can use it efficiently?",
        ["WHERE created_at > '2026-01-01'", "WHERE country = 'IN' AND created_at > '2026-01-01'", "WHERE lower(country) = 'in'", "WHERE created_at = now() OR country = 'IN'"], 1,
        "The leftmost-prefix rule: the index is sorted by country first, so it helps only when country is constrained."),
      Q("A table gets 50k inserts/s and has 9 indexes. Inserts are slow. Why?",
        ["Indexes slow reads", "Each insert also updates 9 B-trees", "B-trees do not support inserts", "The primary key is missing"], 1,
        "Write amplification: every index is another structure to modify, with its own I/O and locking."),
      Q("What makes an index 'covering' for a query?",
        ["It is on the primary key", "It contains every column the query needs, so the table is never read", "It covers the whole table", "It is a hash index"], 1,
        "With all needed columns in the index, the database answers from the index alone (an index-only scan)."),
      Q("Finding a key in a B-tree index of 1 billion rows costs roughly:",
        ["1 billion comparisons", "A few page reads, since the tree is only about 3–5 levels deep", "1 page read always", "It depends only on RAM"], 1,
        "High fan-out keeps B-trees shallow, so a lookup is a handful of page reads, most of them cached.")],
     A("Index a slow orders table",
       "An orders table has 200 million rows: (id, user_id, status, created_at, total). The three hot queries are: a user's orders newest first; all 'pending' orders older than 15 minutes; daily revenue for a date range. Design the indexes, explain the order of columns in each, and estimate the write cost you are adding.",
       ["The CREATE INDEX statements with column order justified", "Which query each index serves and whether it is covering",
        "One index you deliberately did not add, and why", "How you would verify with EXPLAIN"],
       ["Column order follows the leftmost-prefix rule for each query", "Write amplification is acknowledged",
        "At least one covering or partial index is considered"])),

    ("Replication",
     "Replication keeps copies of data on several nodes, for availability, read scaling and geographic locality. In leader-follower replication all writes go to the leader, which streams changes to followers; reads can go to followers but may be stale by the replication lag. Synchronous replication avoids losing acknowledged writes at the cost of latency; asynchronous is faster but can lose the tail on failover.",
     ["Leader-follower: one writer, many readers; the most common setup.",
      "Async replication: low write latency, but replicas lag and a failover can lose recent writes.",
      "Sync (or semi-sync) replication: a write waits for at least one replica, so it survives a leader crash.",
      "Multi-leader and leaderless setups accept writes in many places and must resolve conflicts.",
      "Failover needs leader election and fencing to avoid two leaders (split brain)."],
     [Q("A user updates their bio and the next page load shows the old one. The likely cause?",
        ["A cache bug", "The read went to an async replica that had not applied the write yet", "The write failed", "Clock skew"], 1,
        "Replication lag: the read hit a follower behind the leader. Read-your-writes routing fixes it."),
      Q("The leader crashes with async replication. What can happen?",
        ["Nothing is lost", "Writes acknowledged to clients but not yet replicated are lost", "All replicas become leaders", "Reads stop forever"], 1,
        "The promoted follower never received the tail of the log, so those acknowledged writes disappear."),
      Q("Why add read replicas?",
        ["To increase write throughput", "To scale read throughput and keep a warm standby", "To reduce storage", "To make writes consistent"], 1,
        "Replicas multiply read capacity; every write still goes through the single leader."),
      Q("Two nodes both believe they are leader after a network split. This is:",
        ["Replication lag", "Split brain; prevent it with quorum-based election and fencing tokens", "Read repair", "Sharding"], 1,
        "Two writers diverge the data; consensus and fencing ensure only one leader can write.")],
     A("Design replication for a global SaaS database",
       "Your Postgres primary is in us-east, with users in the US, Europe and India. Reads are 90% of traffic; writes must not be lost if the primary dies. Design the replica topology, sync vs async choices, read routing and failover. Quantify the write-latency cost of synchronous replication to a replica 80 ms away.",
       ["A topology diagram with replica placement and replication mode per link", "Read routing rules, including how a user sees their own writes",
        "The failover procedure and how split brain is prevented", "The RPO and RTO you are promising"],
       ["At least one synchronous (or semi-sync) copy protects acknowledged writes", "Replication lag is handled for read-your-writes",
        "RPO/RTO are explicit numbers"])),

    ("Sharding",
     "Sharding (horizontal partitioning) splits one dataset across many databases so each holds a slice of the rows and takes a slice of the load. The shard key decides everything: a good key spreads data and traffic evenly and keeps most queries on one shard. Hash partitioning spreads load evenly but breaks range scans; range partitioning keeps ranges together but risks hot spots.",
     ["Shard when one machine cannot hold the data or absorb the write rate; replicas do not scale writes.",
      "Hash sharding: even distribution, but range queries hit every shard.",
      "Range sharding: efficient range scans, but sequential keys (timestamps) create a hot shard.",
      "Cross-shard joins and transactions are expensive; choose a key so most work stays on one shard.",
      "hash mod N moves almost every key when N changes; use consistent hashing or many fixed logical shards."],
     [Q("You shard an events table by event timestamp using ranges. What goes wrong?",
        ["Range queries become impossible", "All new writes land on the newest shard (a hot spot)", "Data cannot be deleted", "Hashing is slower"], 1,
        "Monotonic keys send every insert to the last range; hash or compound keys spread them."),
      Q("For a chat app, which shard key keeps a conversation's messages together?",
        ["message_id", "conversation_id", "timestamp", "sender's country"], 1,
        "Reads fetch one conversation's messages, so co-locating them by conversation_id keeps queries single-shard."),
      Q("With shard = hash(key) mod N, going from 4 to 5 shards moves roughly what share of keys?",
        ["20%", "About 80%", "0%", "50%"], 1,
        "A key stays only if hash mod 4 equals hash mod 5, roughly 1 in 5; consistent hashing would move only about 1/5."),
      Q("A celebrity's posts make one shard 10x hotter than the rest. A reasonable mitigation?",
        ["Add a global lock", "Split hot keys with a suffix (key#0..key#9) and cache their reads", "Switch to range sharding", "Remove indexes"], 1,
        "Spreading one hot key over several sub-keys, plus caching, divides its load across shards.")],
     A("Shard a URL shortener's database",
       "The shortener stores 10 billion links (500 bytes each) and serves 100k redirects/s and 2k creates/s. Choose the shard key and strategy, the number of shards and the routing mechanism, and plan how to add shards later without downtime.",
       ["Storage per shard and shard count, with arithmetic", "The shard key and why it keeps redirects single-shard",
        "How a router finds the shard (library, proxy or lookup table)", "A resharding plan (logical shards or consistent hashing)"],
       ["Shard count follows from storage and throughput limits", "Redirect lookups touch one shard",
        "The resharding plan does not move most keys"])),

    ("Consistent hashing",
     "Consistent hashing places both nodes and keys on a ring of hash values; each key belongs to the first node clockwise from it. When a node joins or leaves, only the keys between it and its neighbour move, about K/N keys instead of almost all of them. Virtual nodes (many points per server) smooth out the uneven arcs and let bigger machines take more load.",
     ["Ring: hash keys and nodes into the same space; a key belongs to the next node clockwise.",
      "Adding or removing a node moves only about 1/N of the keys.",
      "Virtual nodes (100–200 per server) even out load and spread a failed node's keys over many servers.",
      "Weight a server by giving it more virtual nodes.",
      "Used by Dynamo, Cassandra, Riak, memcached clients and many load balancers for affinity."],
     [Q("A 10-node cache cluster using consistent hashing loses one node. Roughly what share of keys must move?",
        ["100%", "About 10% (the failed node's keys)", "50%", "None"], 1,
        "Only keys owned by the failed node are reassigned; with mod N almost everything would move."),
      Q("Why use virtual nodes?",
        ["To encrypt keys", "With few points per server, arcs are uneven and one server gets far more keys", "To make lookups O(1)", "To avoid hashing"], 1,
        "Many points per server average out the random arc sizes and spread a failed server's load across many others."),
      Q("How do you find the owner of a key efficiently?",
        ["Scan all nodes", "Binary search the sorted list of virtual-node positions for the first position >= hash(key)", "Hash mod N", "Ask every node"], 1,
        "A sorted array of positions gives O(log V) lookup with wraparound at the end."),
      Q("One server has twice the RAM of the others. How should the ring account for it?",
        ["It cannot", "Give it twice as many virtual nodes", "Put it first on the ring", "Use a different hash function for it"], 1,
        "Ownership is proportional to the number of points, so doubling the virtual nodes roughly doubles its share.")],
     A("Design a distributed cache cluster",
       "You run a 20-node memcached-style cluster storing 2 TB of sessions. Nodes are added during sales and fail occasionally. Design the key placement with consistent hashing: hash function, virtual nodes per server, how clients learn the ring, and what happens to hit ratio when a node is added or lost.",
       ["A ring diagram with virtual nodes", "The expected share of keys that move on one join or one failure",
        "How clients get ring updates and handle a node that is down", "Where you would add replication (next k nodes on the ring)"],
       ["Movement is quantified as about 1/N", "Virtual nodes are justified for balance",
        "Membership changes reach clients safely"])),

    ("CAP theorem",
     "CAP says that during a network partition a distributed store must choose between consistency (every read sees the latest write or fails) and availability (every request gets a non-error answer). Partitions are not optional in real networks, so the real choice is what to give up while one lasts. PACELC adds the everyday trade-off: even without partitions you trade latency against consistency.",
     ["C in CAP means linearizability, not the C in ACID.",
      "CP systems refuse some requests during a partition (etcd, ZooKeeper, HBase).",
      "AP systems keep answering and reconcile later (Dynamo-style, Cassandra at low consistency levels).",
      "Quorums: with N replicas, R + W > N makes reads overlap the latest write.",
      "PACELC: else (no partition), choose latency or consistency."],
     [Q("During a partition, a CP database's minority side receives a write. What happens?",
        ["It accepts the write and merges later", "It rejects or times out the write", "It writes to a cache", "It becomes leader"], 1,
        "Without a quorum it cannot guarantee consistency, so it gives up availability for that request."),
      Q("N = 3, W = 2, R = 2. Why are quorum reads guaranteed to see the latest acknowledged write?",
        ["Because N is odd", "Any 2 readers and 2 writers out of 3 must share at least one replica", "Because W > R", "They are not"], 1,
        "R + W = 4 > 3, so every read set overlaps every write set (pigeonhole)."),
      Q("Which system is a reasonable fit for an AP design?",
        ["A seat-booking system that must never double-sell", "A shopping cart that must always accept 'add to cart'", "A distributed lock service", "Bank transfers"], 1,
        "Amazon's Dynamo chose AP for carts: lost availability costs sales, and merges can be resolved later."),
      Q("What does PACELC add to CAP?",
        ["Partitions never happen", "Even without a partition, you trade latency for consistency", "Availability is impossible", "Consensus is unnecessary"], 1,
        "Waiting for remote replicas costs latency all the time, not only during partitions.")],
     A("Choose CP or AP for three features",
       "An e-commerce platform has (1) inventory for limited drops, (2) product reviews, (3) the shopping cart. For each, choose CP or AP, a quorum setting (N, W, R) and the behaviour users see during a partition between two data centres. Explain how AP conflicts are resolved.",
       ["A table: feature, CP/AP, N/W/R, partition behaviour", "The conflict-resolution rule for the AP features (LWW, merge, CRDT)",
        "The latency cost of your CP choice in the no-partition case"],
       ["Inventory never oversells", "Quorum numbers match the stated choice", "PACELC latency is discussed"])),

    ("Consistency models",
     "A consistency model is the contract a store makes about what reads can return. Strong models (linearizability, sequential) make a distributed system behave like one copy but cost coordination and latency; weak models (eventual) are fast and available but expose staleness. Between them sit session guarantees: read-your-writes, monotonic reads and causal consistency, which fix the anomalies users actually notice.",
     ["Linearizable: every operation appears to take effect at one instant between its start and end.",
      "Eventual: replicas converge if writes stop; reads may be stale meanwhile.",
      "Read-your-writes: a user always sees their own updates (route by session version or to the leader).",
      "Monotonic reads: a user never sees time go backwards (pin the session to one replica).",
      "Causal: if A caused B, everyone sees A before B; the strongest model that stays available under partition."],
     [Q("A user posts a comment, refreshes and it is gone, then it appears again. Which guarantee is missing?",
        ["Linearizability only", "Read-your-writes (and monotonic reads)", "Durability", "Atomicity"], 1,
        "Reads hit different lagging replicas; session guarantees route the user to replicas that have their write."),
      Q("Which model is strongest?",
        ["Eventual", "Causal", "Linearizable", "Monotonic reads"], 2,
        "Linearizability implies the others; causal is weaker but stays available under partitions."),
      Q("Someone replies to a post, and a reader sees the reply but not the original. What is violated?",
        ["Causal consistency", "Durability", "Read-your-writes", "Availability"], 0,
        "The reply depends on the post; causal consistency forbids showing an effect before its cause."),
      Q("A cheap way to get read-your-writes on async replicas:",
        ["Make all replicas synchronous", "Track the user's last write version and read only from a replica that has applied it",
         "Disable caching", "Use a CDN"], 1,
        "Per-session version tracking keeps most reads on replicas while guaranteeing users see their own writes.")],
     A("Fix consistency anomalies in a social feed",
       "Users report: their own post missing after posting; likes count jumping back and forth; replies appearing before the post they answer. The backend has one leader and 4 async replicas behind a random read balancer. For each symptom name the anomaly, the guarantee that fixes it, and the cheapest mechanism.",
       ["A table: symptom, anomaly, guarantee, mechanism", "The session state you add (and where it is stored)",
        "The extra load on the leader your fix causes, estimated"],
       ["All three anomalies are named correctly", "Fixes do not make every read go to the leader",
        "The cost of each fix is stated"])),

    ("Message queues",
     "A message queue decouples producers from consumers: producers enqueue work and return immediately, consumers process at their own pace. Queues absorb traffic spikes, let you scale workers independently and survive consumer crashes. Most give at-least-once delivery, so consumers must be idempotent, and you need a dead-letter queue for poison messages.",
     ["Visibility timeout / ack: a message is redelivered if not acknowledged in time.",
      "At-least-once is the norm; make handlers idempotent (dedupe by message id or idempotency key).",
      "Dead-letter queue: after N failed attempts, park the message for inspection instead of retrying forever.",
      "Queue depth and age of oldest message are the key health metrics; autoscale workers on them.",
      "Ordering is usually per-partition or FIFO group, not global."],
     [Q("A worker crashes after charging a card but before acking. What happens, and what protects the customer?",
        ["The message is lost; nothing is needed", "The message is redelivered; an idempotency key prevents a second charge", "The queue rolls back the charge", "The broker refunds it"], 1,
        "At-least-once delivery retries unacked work, so the side effect must be idempotent."),
      Q("A malformed message crashes every consumer that reads it. What prevents it blocking the queue forever?",
        ["A longer visibility timeout", "A dead-letter queue after max receive attempts", "More consumers", "FIFO ordering"], 1,
        "After N failed receives the poison message moves to the DLQ and the rest of the queue flows."),
      Q("The visibility timeout is 30 s but jobs take 60 s. What goes wrong?",
        ["Nothing", "Messages become visible again mid-processing and are handled twice", "Jobs speed up", "The queue drops messages"], 1,
        "The lease expires before the ack, so another worker receives the same message; extend the lease or raise the timeout."),
      Q("Which metric best tells you to add workers?",
        ["CPU of the broker", "Age of the oldest message (or queue depth) growing", "Number of producers", "Message size"], 1,
        "A growing backlog means consumers are slower than producers.")],
     A("Design an image-processing pipeline with a queue",
       "Users upload 500 images/s at peak (50/s average); each resize job takes 2 s of CPU and sometimes fails on corrupt files. Design the queue, worker pool, retry and DLQ policy, and idempotency. Size the worker pool for peak and compute how long a 10-minute spike takes to drain with a smaller pool.",
       ["Architecture: upload API, queue, workers, storage, DLQ", "Worker count for peak and the drain time with half that",
        "Visibility timeout and max receives, justified", "How a job avoids producing duplicate thumbnails"],
       ["Timeout exceeds the p99 job time", "Idempotency is explicit", "Backlog arithmetic is shown"])),

    ("Pub/sub and event-driven design",
     "In publish/subscribe, producers publish events to a topic and every interested subscriber gets its own copy, so producers do not know who consumes. Event-driven systems use this to add features without touching the producer (emails, analytics, search indexing all react to OrderPlaced). The price is eventual consistency, harder debugging and the need for schemas, idempotent consumers and replay.",
     ["Queue = each message to one consumer; pub/sub = each event to every subscription (fan-out).",
      "Events are facts in the past tense (OrderPlaced), with a schema and version.",
      "Log-based brokers (Kafka) keep events for replay; consumers track their own offsets.",
      "Outbox pattern: write the event in the same DB transaction as the state change, then publish.",
      "Ordering holds per partition key; choose keys like order_id to keep an entity's events ordered."],
     [Q("You need emails, analytics and search to all react to every new order. Which pattern?",
        ["A single work queue", "Pub/sub topic with one subscription per consumer", "Synchronous calls from the order service", "A shared database table"], 1,
        "Each consumer gets every event independently, and new consumers can be added without changing the producer."),
      Q("The service commits an order then crashes before publishing OrderPlaced. Which pattern fixes this?",
        ["Two-phase commit with the broker", "Transactional outbox", "Retry the HTTP call", "Bigger broker"], 1,
        "The event row is committed with the order, and a relay publishes it later, so neither can happen without the other."),
      Q("Why can a log-based broker rebuild a new search index from scratch?",
        ["It stores events durably and consumers can replay from offset 0", "It caches queries", "It is synchronous", "It uses SQL"], 0,
        "Retained, ordered events let a new consumer reprocess history."),
      Q("A main risk of event-driven design?",
        ["Tight coupling", "Flows are harder to trace and the system is eventually consistent", "No scaling", "Producers must know all consumers"], 1,
        "Behaviour emerges from many subscribers; you need tracing, correlation ids and idempotency.")],
     A("Turn a checkout monolith into event-driven services",
       "Checkout currently calls inventory, email, loyalty points and analytics synchronously, so any one being down fails the order. Redesign it around events: define the events and their schemas, topics, partition keys, consumers and the outbox. Describe what the user sees if the email service is down for an hour.",
       ["An event catalogue (name, fields, producer, consumers)", "A sequence diagram of a successful order",
        "Partition keys and the ordering they guarantee", "Failure behaviour for a down consumer and for a duplicated event"],
       ["The order commit no longer depends on downstream services", "Outbox (or equivalent) is used",
        "Consumers are idempotent"])),

    ("Rate limiting",
     "Rate limiting caps how many requests a client may make in a period, protecting services from abuse, runaway clients and overload, and enforcing fair use. The main algorithms are token bucket (allows bursts up to a capacity with a steady refill rate), leaky bucket (smooths to a constant rate), and fixed or sliding windows (count requests per window). In a distributed system the counters live in a shared store or are approximated per node.",
     ["Token bucket: capacity = burst size, refill rate = sustained rate; the most common choice.",
      "Fixed window counters are simple but allow 2x bursts at window edges; sliding windows fix that.",
      "Rate limit by API key, user or IP, and return HTTP 429 with Retry-After.",
      "Distributed limits: atomic counters in Redis (Lua or INCR + EXPIRE), or per-node limits that sum up.",
      "Limit early (at the gateway) and shed load before expensive work."],
     [Q("A limit of 100 requests per minute with a fixed window lets a client send how many in 2 seconds around a window boundary?",
        ["100", "Up to 200", "50", "1"], 1,
        "100 at 0:59 and 100 at 1:00 both pass; sliding windows or token buckets prevent this."),
      Q("Token bucket with capacity 10 and refill 1/s. After 60 s idle, how many requests pass instantly?",
        ["60", "10", "1", "0"], 1,
        "The bucket is capped at capacity, so idle time never buys more than one burst of 10."),
      Q("What should a rate-limited response include?",
        ["HTTP 500", "HTTP 429 with Retry-After (and limit headers)", "HTTP 200 with an empty body", "A redirect"], 1,
        "429 tells clients it is their fault and when to retry; 5xx would trigger retries that worsen the overload."),
      Q("20 gateway nodes enforce a global 1,000 rps limit for one API key. A simple approach?",
        ["Each node allows 1,000 rps", "A shared Redis counter per key and window (or each node allows about 50 rps)", "No limit", "Sticky sessions"], 1,
        "Either centralise the count atomically or split the budget per node and accept some imprecision.")],
     A("Design rate limits for a public API",
       "Your public API has free (60 req/min) and pro (6,000 req/min, bursts allowed) plans, 30 gateway nodes and a Redis cluster. Design the algorithm, keys, storage, headers and the behaviour when Redis is unavailable. Show the Redis operations for one request.",
       ["The algorithm and parameters for each plan (capacity, refill)", "Key design and TTLs in Redis",
        "Response headers and status codes", "Fail-open vs fail-closed decision when Redis is down, with reasoning"],
       ["Burst and sustained rates are both specified", "The counter update is atomic",
        "The Redis-down behaviour is an explicit, justified choice"])),

    ("Proxies and API gateway",
     "A forward proxy acts for clients (egress control, caching); a reverse proxy sits in front of servers and receives requests for them (TLS termination, load balancing, caching, compression). An API gateway is a reverse proxy specialised for APIs: one entry point that routes to services and centralises cross-cutting concerns like auth, rate limiting, request validation and observability.",
     ["Reverse proxy: clients see one address; servers are hidden and replaceable.",
      "Gateway routing: longest-prefix path match, host and header rules, optional prefix stripping.",
      "Centralise auth, rate limits, CORS, TLS and request logging at the edge, not in every service.",
      "Backend-for-frontend (BFF): a gateway per client type (web, mobile) that aggregates calls.",
      "Keep business logic out of the gateway, and run it redundantly: it is on every request path."],
     [Q("Which is a reverse proxy's job, not a forward proxy's?",
        ["Letting employees reach the internet through one egress IP", "Terminating TLS in front of your web servers", "Bypassing geo-blocks", "Filtering outbound URLs"], 1,
        "A reverse proxy represents the servers; a forward proxy represents the clients."),
      Q("Routes /api → api-svc and /api/users → user-svc. Where does /api/users/7 go?",
        ["api-svc", "user-svc (longest prefix wins)", "Both", "404"], 1,
        "Gateways pick the most specific matching route."),
      Q("Why is putting business logic in the gateway a smell?",
        ["Gateways cannot run code", "It couples every team to one shared deployable and makes the edge a bottleneck", "It is slower to parse JSON", "Gateways cannot call services"], 1,
        "The gateway should handle cross-cutting concerns; domain rules belong to the owning service."),
      Q("A mobile app needs data from 5 services for one screen over a slow network. A good pattern?",
        ["Five calls from the phone", "A backend-for-frontend that aggregates them into one response", "A forward proxy", "Bigger timeouts"], 1,
        "One round trip from the device and a response shaped for that client.")],
     A("Design the API gateway for a microservice platform",
       "You have 12 services behind one domain, a web app and a mobile app, OAuth tokens, and per-customer rate limits. Design the gateway: routing table, which concerns it handles, how auth context is passed to services, timeouts and retries, and how the gateway is deployed for high availability.",
       ["A routing table with prefixes, upstreams and strip rules", "The list of cross-cutting concerns handled at the gateway vs in services",
        "Timeout and retry policy per route type (idempotent vs not)", "The HA deployment (instances, health checks, config rollout)"],
       ["Routes are unambiguous (longest prefix)", "Non-idempotent routes are not retried",
        "The gateway is not a single point of failure"])),

    ("Availability and redundancy",
     "Availability is the share of time a system serves requests correctly, usually stated in nines: 99.9% allows about 8.8 hours of downtime a year, 99.99% about 53 minutes. Components in series multiply availabilities (every hop is a new way to fail); redundant components in parallel multiply unavailabilities. Redundancy only helps if failures are independent and failover is detected and executed quickly.",
     ["Series: A = A1 × A2 × ...; parallel: A = 1 − (1 − A1)(1 − A2)...",
      "99.9% ≈ 8.8 h/year, 99.99% ≈ 53 min/year, 99.999% ≈ 5 min/year.",
      "Eliminate single points of failure: redundant instances, zones, regions, power, network.",
      "Correlated failures (same zone, same bad deploy) break the independence the math assumes.",
      "Availability ≈ MTBF / (MTBF + MTTR): faster detection and recovery is as valuable as fewer failures."],
     [Q("A request passes through a load balancer (99.99%), app (99.9%) and database (99.95%). Availability is about:",
        ["99.99%", "99.84%", "99.95%", "99.9%"], 1,
        "Series multiply: 0.9999 × 0.999 × 0.9995 ≈ 0.9984, lower than the weakest part."),
      Q("Two independent 99% servers behind a perfect failover give:",
        ["99%", "99.5%", "99.99%", "100%"], 2,
        "Both must fail together: 1 − 0.01 × 0.01 = 0.9999."),
      Q("Your two 'redundant' servers are in the same rack on one power feed. What is wrong?",
        ["Nothing", "Their failures are correlated, so the parallel formula overstates availability", "Too many servers", "They need different OSes"], 1,
        "Redundancy assumes independent failures; a shared power feed takes both down."),
      Q("Which change most directly reduces MTTR?",
        ["Buying more reliable disks", "Automated health checks with fast failover and one-click rollback", "Adding features", "Longer deploy cycles"], 1,
        "MTTR is detection plus recovery time; automation shrinks both.")],
     A("Reach 99.95% for a payments API",
       "The API path is DNS → load balancer → API servers → Postgres → a payment provider (99.9% SLA). Today everything is single-instance in one zone. Compute current availability, propose a redundant design across zones, recompute, and decide what to do about the provider, which caps you below target.",
       ["Availability before and after, with the series/parallel math", "A multi-zone diagram",
        "The strategy for the provider's 99.9% (second provider, async retry, degrade gracefully)", "Downtime minutes per year at each stage"],
       ["Math uses series and parallel correctly", "Correlated failures are discussed",
        "The external dependency is handled explicitly"])),

    ("Latency vs throughput",
     "Latency is how long one request takes; throughput is how many requests complete per unit of time. They are linked by Little's law (concurrency = throughput × latency) and diverge under load: as utilisation approaches 100%, queues form and latency rises sharply. Measure latency as percentiles, not averages, because users and fan-out calls feel the tail.",
     ["Report p50, p95, p99 and max; the mean hides the tail.",
      "Little's law: L = λ × W (in-flight requests = arrival rate × time in system).",
      "Queueing: latency climbs steeply above roughly 70–80% utilisation.",
      "Fan-out amplifies tails: a page calling 100 services almost always hits someone's p99.",
      "Batching and pipelining raise throughput at the cost of per-request latency."],
     [Q("A service handles 2,000 rps with 50 ms average latency. How many requests are in flight on average?",
        ["40", "100", "2,000", "50"], 1,
        "Little's law: 2,000/s × 0.05 s = 100 concurrent requests."),
      Q("Why is p99 more useful than the mean for user experience?",
        ["It is easier to compute", "The mean hides slow requests that 1 in 100 users (and most multi-call pages) actually hit", "p99 is always lower", "Means cannot be graphed"], 1,
        "A few very slow requests barely move the mean but define the experience at the tail."),
      Q("A page fans out to 100 backends in parallel; each is slow (above its p99) 1% of the time. How often is the page slow?",
        ["1%", "About 63%", "10%", "100%"], 1,
        "1 − 0.99^100 ≈ 0.63: fan-out turns rare tails into the common case."),
      Q("You batch database writes 100 at a time. What usually happens?",
        ["Throughput up, latency of individual writes up a little", "Both get worse", "Latency down, throughput down", "No change"], 0,
        "Batching amortises overhead (more throughput) but each write waits for its batch.")],
     A("Diagnose a latency regression",
       "After a launch, p50 is unchanged at 40 ms but p99 jumped from 200 ms to 1.8 s, and CPU went from 55% to 85%. The service fans out to 3 dependencies. Write the investigation plan, the hypotheses (queueing, GC pauses, a slow dependency, lock contention), and the fixes, with the Little's-law numbers for your thread pool.",
       ["A ranked list of hypotheses with the metric that confirms or rules out each", "The Little's-law calculation for required concurrency at peak",
        "Two fixes for the tail (hedged requests, timeouts, capacity) and their costs"],
       ["The plan uses percentiles, not averages", "Utilisation is connected to queueing delay",
        "Fixes name their trade-offs"])),

    ("Back-of-the-envelope estimation",
     "Back-of-the-envelope estimation turns product numbers (users, actions, sizes) into engineering numbers (QPS, storage, bandwidth, servers) with rounded arithmetic. It tells you early whether a design needs one database or a hundred, and it is a standard interview step. Being within a factor of two and stating assumptions matters more than precision.",
     ["1 day ≈ 86,400 s ≈ 10^5 s; 1M requests/day ≈ 12 rps.",
      "QPS = DAU × actions per user ÷ 86,400; peak ≈ 2–5× average.",
      "Storage = writes/day × bytes × retention × replication.",
      "Know latency orders: memory ~100 ns, SSD read ~100 µs, same-region round trip ~0.5 ms, cross-continent ~100 ms.",
      "Write assumptions down and round aggressively (powers of ten)."],
     [Q("10 million DAU each make 10 requests a day. Average QPS is about:",
        ["100", "1,000", "10,000", "100,000"], 1,
        "10^8 requests / ~10^5 s ≈ 1,000 rps (1,157 exactly)."),
      Q("100M new 1 KB records a day, kept 5 years, 3 replicas. Storage is about:",
        ["550 GB", "55 TB", "550 TB", "5.5 PB"], 2,
        "10^11 bytes/day × 1,825 days × 3 ≈ 5.5 × 10^14 bytes ≈ 550 TB."),
      Q("Which is roughly the slowest?",
        ["Reading 1 MB from memory", "One round trip from Mumbai to California", "A random SSD read", "A same-datacentre round trip"], 1,
        "A cross-continent round trip is about 150–250 ms, orders of magnitude slower than the others."),
      Q("Why multiply average QPS by a peak factor?",
        ["To make numbers look bigger", "Traffic is uneven through the day, and capacity must cover the peak", "Because of replication", "To account for retries only"], 1,
        "Systems fail at peak; sizing for the average guarantees an outage at the busiest hour.")],
     A("Estimate a photo-sharing service",
       "Design-interview style: 200M DAU, each views 50 photos and uploads 0.5 photos a day; a photo is 2 MB stored plus 3 thumbnails of 50 KB; keep forever, 3 replicas; peak factor 3. Estimate read and write QPS (average and peak), storage growth per day and per year, egress bandwidth, and the cache size for the hottest 20% of a day's photos.",
       ["A table of every assumption", "QPS, storage/day, storage/year, peak egress in Gbps",
        "A one-paragraph conclusion about which component dominates cost"],
       ["Units are carried through every step", "Peak and average are both given", "Results are rounded sensibly and sanity-checked"])),

    ("Observability",
     "Observability is the ability to explain what a system is doing from its outputs: metrics (cheap aggregated numbers), logs (detailed events) and traces (a request's path across services). Good teams alert on user-facing symptoms against SLOs, not on every cause, and use dashboards, traces and logs to find the cause. An alert must be actionable, or it trains people to ignore pages.",
     ["Metrics: RED (rate, errors, duration) for services; USE (utilisation, saturation, errors) for resources.",
      "Structured logs with a request or trace id; distributed traces show where time goes across services.",
      "SLI → SLO → error budget: e.g. 99.9% of requests under 300 ms over 30 days.",
      "Alert on symptoms over a window with a 'for' duration to avoid flapping; page only on what needs a human now.",
      "Beware high-cardinality labels (user id) in metrics; put them in logs and traces instead."],
     [Q("Which alert is most actionable?",
        ["CPU above 80% on one host", "Checkout error rate above 2% for 5 minutes", "A single 500 error", "Disk 50% full"], 1,
        "It is a user-facing symptom with a window and duration; host CPU may be harmless."),
      Q("Why add a 'for 5m' clause to an alert rule?",
        ["To slow down incident response", "To avoid paging on short spikes that recover by themselves", "It reduces storage", "It is required syntax"], 1,
        "Requiring the condition to persist filters noise and prevents flapping alerts."),
      Q("A request is slow, and it crosses 6 services. What tells you which hop is slow?",
        ["A CPU dashboard", "A distributed trace with spans per service", "An uptime check", "Log volume"], 1,
        "Traces record timed spans per hop along one request's path."),
      Q("Your SLO is 99.9% success over 30 days. How much failure is the error budget?",
        ["0.01% of requests", "0.1% of requests (about 43 minutes of full outage)", "1% of requests", "None"], 1,
        "1 − 0.999 = 0.1%; 30 days × 1,440 min × 0.001 ≈ 43 minutes.")],
     A("Instrument and alert for an order service",
       "An order service has an HTTP API, a Postgres database and a queue consumer. Define its SLIs and SLOs, the metrics (with labels) you export, the log format, trace spans, and three alerts with exact rules (expression, window, for duration, severity). Explain how an on-call engineer goes from a page to the root cause.",
       ["SLIs and SLOs with targets and windows", "The metric list with label sets (no high-cardinality labels)",
        "Three alert rules written precisely", "A page-to-root-cause walkthrough using metrics, traces and logs"],
       ["Alerts are symptom-based and have a 'for' duration", "Each alert has a runbook action",
        "Cardinality is kept under control"])),
]

TITLES = ["Vertical vs horizontal scaling", "Load balancing", "Caching", "Cache strategies", "CDN", "SQL vs NoSQL",
          "Database indexing", "Replication", "Sharding", "Consistent hashing", "CAP theorem", "Consistency models",
          "Message queues", "Pub/sub and event-driven design", "Rate limiting", "Proxies and API gateway",
          "Availability and redundancy", "Latency vs throughput", "Back-of-the-envelope estimation", "Observability"]


def _place(q, target):
    """Move the right answer to position `target` (swap), so answers are spread over A-D. Numeric option lists
    keep their ascending order instead."""
    if all(o[:1].isdigit() for o in q["options"]):
        return q
    opts = list(q["options"])
    a = q["answer"]
    opts[a], opts[target] = opts[target], opts[a]
    return dict(q, options=opts, answer=target)


def build_lessons():
    assert [l[0] for l in LESSONS] == TITLES
    out = []
    for i, (title, summary, kps, quiz, assignment) in enumerate(LESSONS, 1):
        lid = f"{COURSE}-{i:02d}"
        pid = next(p["id"] for p in PROBLEMS if p["lesson"] == lid)
        assert 4 <= len(kps) <= 6 and len(quiz) == 4, lid
        quiz = [_place(q, (i + j) % len(q["options"])) for j, q in enumerate(quiz)]
        out.append({"id": lid, "title": title, "summary": summary, "keyPoints": kps, "quiz": quiz,
                    "assignment": assignment, "problem": pid})
    return out


if __name__ == "__main__":
    lessons = build_lessons()
    (ROOT / "content/lessons").mkdir(parents=True, exist_ok=True)
    (ROOT / "content/problems").mkdir(parents=True, exist_ok=True)
    (ROOT / f"content/lessons/{COURSE}.json").write_text(json.dumps(lessons, indent=2, ensure_ascii=False) + "\n")
    (ROOT / f"content/problems/{COURSE}.json").write_text(json.dumps(PROBLEMS, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {len(lessons)} lessons and {len(PROBLEMS)} problems")
