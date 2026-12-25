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


def A(title, brief, deliverables, rubric, *, steps=None, minutes=None, template=None):
    a = {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}
    if steps: a["steps"] = steps
    if minutes: a["minutes"] = minutes
    if template: a["template"] = template
    return a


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
     A("Plan the scaling path for a growing photo app",
       "A photo-sharing app runs on one VM that hosts the web app, keeps uploads on local disk and runs Postgres. You'll plan how it grows from today's 400 requests/s at peak to 10 times that, with the server counts worked out. Write everything in the answer box: plain-text diagrams are fine.",
       ["Two text diagrams: stage 1 (today) and stage 3 (4,000 requests/s)",
        "Server counts for 400 and 4,000 requests/s, each step shown, plus today's VM utilisation",
        "A table: local state, where it moves",
        "The database plan, one line per stage",
        "Three failure modes of stage 3, each with a mitigation"],
       ["Usable capacity is 500 × 60% = 300 requests/s per server, so 4,000 requests/s needs ceil(13.3) = 14 active + 1 spare = 15 servers",
        "400 requests/s needs 2 active + 1 spare = 3 servers, and today's single VM runs at 400 / 500 = 80%, above the 60% target",
        "Sessions, uploads and the feed cache all leave the app servers (for example Redis or signed cookies, object storage, a shared cache), so any server can take any request",
        "The database plan is separate from the app tier: its own bigger machine first, read replicas for reads, sharding only when writes or data outgrow one machine",
        "Each failure mode names a mitigation; losing one app server still leaves 14 × 300 = 4,200 requests/s, enough for the peak"],
       minutes=35,
       steps=[
           "**Read the facts.** Today: one VM, 400 requests/s at peak. In a year: 4,000 requests/s at peak. Each app server (today's VM included) handles 500 requests/s at 100% CPU. Plan every server to run at 60% at peak and keep 1 spare (N+1). The app keeps user sessions in process memory, writes uploaded photos to local disk, and keeps each user's feed in an in-process cache. Stage 1 is today; stage 2 is the first move (scale up, database on its own machine, app made stateless); stage 3 is the 4,000 requests/s design.",
           "**Draw two text diagrams**, one box per component with arrows for requests: stage 1 (the single VM) and stage 3 (load balancer, app servers, the shared stores the state moved to, and the database).",
           "**Size the app tier.** Usable capacity per server = 500 × 60%. Active servers = peak ÷ usable capacity, rounded up; total = active + 1 spare. Do it for 400 and for 4,000 requests/s and show each step. Also say how busy today's VM is at 400 requests/s.",
           "**List the local state** that stops you adding a second server (sessions, uploads, feed cache) and, for each, where it moves and why that makes the servers interchangeable.",
           "**Write the database plan** separately, one line per stage, and say what would make you shard later.",
           "**Name three failure modes** of the stage-3 design (for example an app server dies, the load balancer dies, the database primary dies) and give one mitigation for each.",
       ],
       template="""Stage 1 diagram:

Stage 3 diagram:

App tier sizing
usable per server = 500 x 60% =
400 rps:   active =        total =
4,000 rps: active =        total =
Today's VM utilisation at 400 rps =

Local state      | moves to | why
sessions         |          |
uploaded photos  |          |
feed cache       |          |

Database plan
stage 1:
stage 2:
stage 3:
shard later when:

Failure modes (failure -> mitigation)
1.
2.
3.
""")),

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
     A("Design the load-balancing layer for checkout",
       "Checkout runs on 12 servers. Most requests take 50 ms, but payment confirmation can take 8 s while it waits on the payment provider, and you deploy 10 times a day. You'll choose the balancer and its algorithm, set the health check, write the deploy procedure and decide which requests may be retried. Answer in the box.",
       ["The layer and algorithm, with reasons, and how the balancer itself is made redundant",
        "The detection time and the number of requests sent to a dead server",
        "The deploy steps for one server and the total deploy time",
        "The four requests sorted into safe or not safe to retry, plus the idempotency key explanation",
        "What the user sees when their server is drained and when it dies"],
       ["Least connections, because 8 s confirmations pile up on whichever server round robin gave them to; layer 7 so the balancer can check `/health` and retry only chosen routes; a standby balancer with a floating IP, or a managed balancer",
        "Detection takes up to 5 s × 3 = 15 s; at 600 / 12 = 50 requests/s per server, about 750 requests reach the dead server",
        "The drain timeout is longer than 8 s so a confirmation in flight can finish; one at a time, the deploy takes 12 × (10 + 20) = 360 s = 6 minutes",
        "`GET /cart` and `PUT /cart/items/42` are safe to retry; `POST /payments/confirm` and `POST /orders` are not retried blindly. With an idempotency key, the server returns the first result instead of charging or ordering again",
        "Drained: the confirmation finishes normally on the old server. Died: the request fails or times out, and the client checks the payment status or retries with the same idempotency key"],
       minutes=30,
       steps=[
           "**Choose layer 4 or layer 7, and round robin or least connections.** In two or three sentences, say why, using the 50 ms versus 8 s request times. Then say how the balancer avoids being a single point of failure.",
           "**Set the health check**: path `/health`, every 5 s, a server is removed after 3 failed checks in a row. Compute the worst-case detection time (interval × failures). Checkout gets 600 requests/s spread evenly over the 12 servers: estimate how many requests are sent to a server that dies just after a passing check, before it is removed.",
           "**Write the deploy procedure** for one server as numbered steps: stop new traffic, drain, update, pass the health check, return to the pool. Pick a drain timeout and say why it must be longer than 8 s. With a 10 s drain and 20 s to restart and pass health checks, how long does deploying all 12 servers one at a time take?",
           "**Decide what may be retried.** A request is safe to retry if doing it twice has the same effect as doing it once. Sort these: `GET /cart`, `PUT /cart/items/42` (sets the quantity to 2), `POST /payments/confirm`, `POST /orders`. In two sentences, explain how an idempotency key makes a retry of the unsafe ones safe.",
           "**Explain what the user sees** in two cases: their server is drained during an 8 s payment confirmation, and their server dies during one.",
       ],
       template="""Layer and algorithm (and why):
Balancer redundancy:

Health check
detection time = 5 s x 3 =
requests sent to the dead server =

Deploy steps (one server)
1.
2.
3.
4.
5.
drain timeout =        because
total deploy time =

Retry
GET /cart                 ->
PUT /cart/items/42        ->
POST /payments/confirm    ->
POST /orders              ->
idempotency key:

User sees
server drained:
server dies:
""")),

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
     A("Size a cache for a slow product catalogue",
       "A product API is overloading its database. You'll size a cache in front of it: the hit ratio you need, how much of the catalogue to keep, the memory and nodes, and how reads, writes, a stampede and a lost node behave. Answer in the box and show every calculation.",
       ["The minimum hit ratio, with the arithmetic",
        "The hit ratio and database load when caching the hot 10% and the hot 20%",
        "Memory needed and the node count",
        "The read and write paths as numbered steps, with the key format and TTL",
        "The stampede answer and the node-loss estimate with its fix"],
       ["Misses may be at most 2,000 − 50 = 1,950/s, so the hit ratio must be at least 1 − 1,950 / 20,000 = 90.25%",
        "The hot 10% gives 90%: 2,000 misses + 50 writes = 2,050 queries/s, too many. The hot 20% gives 90% + 10% × 10/90 ≈ 91.1%, about 1,830 queries/s",
        "1,000,000 keys × 2 KB = 2 GB, plus 50% = 3 GB, so 2 nodes of 2 GB",
        "A write updates the database, then deletes the key (never sets it), and a TTL bounds staleness",
        "In a stampede one request refills the key (a lock or request coalescing) while the rest wait or get the stale copy",
        "Losing 1 of 2 nodes halves the hits to about 45.6%, sending about 10,900 queries/s to the database, over 5 times its limit: each node needs a replica, not just more nodes"],
       minutes=35,
       steps=[
           "**Use these numbers.** 20,000 reads/s and 50 writes/s. The database can take 2,000 queries/s in total, and the 50 writes/s count toward that. There are 5 million products of 2 KB each (1 KB = 1,000 bytes, 1 GB = 10^9 bytes). The hottest 10% of products get 90% of reads; the other 10% of reads spread evenly over the remaining 90% of products. The pattern is cache-aside: every miss is one database query.",
           "**Compute the minimum hit ratio.** The misses per second may be at most 2,000 − 50. Divide by 20,000 reads/s to get the largest miss ratio, then subtract it from 1.",
           "**Check whether caching only the hot 10% is enough.** Its hit ratio is 90%: compare it with step 2 and compute the database load. Then compute the hit ratio and database load if you cache the hottest 20% instead (the extra products are 10 of the remaining 90 parts, so they add 10/90 of the other 10% of reads).",
           "**Size the memory and nodes** for the set you chose: keys × 2 KB, plus 50% for keys and data structures. Each cache node has 2 GB of usable memory; round the node count up.",
           "**Write the read path and the write path** as numbered steps, with the key format (for example `product:{id}`) and a TTL. On a write, say whether you delete the key or set it, and why.",
           "**Handle two failures.** (a) A hot product's key expires and 5,000 requests miss at once: what stops them all reaching the database? (b) One cache node dies and its keys are gone: assuming the cached keys were spread evenly over the nodes, estimate the database load, and say how you would avoid it.",
       ],
       template="""Minimum hit ratio
max misses/s = 2,000 - 50 =
max miss ratio =
min hit ratio =

               hit ratio | DB queries/s (misses + writes)
hot 10% cached |          |
hot 20% cached |          |

Memory and nodes
keys cached =
raw memory =
with 50% overhead =
nodes (2 GB each) =

Read path
1.
Write path
1.
Key format and TTL:

Stampede:
Node loss (DB load and fix):
""")),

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
       "A social app caches three kinds of data with very different needs. You'll pick a cache strategy for each, work out what the like counter's choice saves and risks, and write the wallet's read and write paths. Answer in the box.",
       ["A table with one row per data type: strategy, TTL, write handling, crash impact",
        "Database writes/s for write-back and write-through, and the like counter's loss window",
        "Numbered read and write paths for wallet balances",
        "One trade-off sentence per data type"],
       ["Likes use write-back; profiles use cache-aside with delete on write (or read-through); wallets use write-through or cache-aside, with the database as the source of truth",
        "Write-back flushes 20,000 dirty posts every 5 s = 4,000 database writes/s, against 50,000/s with write-through",
        "A crash loses at most 5 s of likes: up to 250,000 like updates",
        "The wallet write commits to the database before the purchase is acknowledged; money never uses write-back",
        "Each trade-off names what is given up (for example write latency for wallets, freshness up to the TTL for profiles)"],
       minutes=25,
       steps=[
           "**Use these facts.** (1) Like counts: 50,000 like updates/s; in any 5 s they touch 20,000 distinct posts. (2) User profiles: read 100 times more often than written. (3) Wallet balances: used to pay for purchases. The strategies are cache-aside, read-through, write-through, write-back and write-around.",
           "**Fill in the table**, one row per data type: strategy, TTL, what a write does (delete the key, write both, or mark dirty and flush later), and what a cache-node crash does to that data.",
           "**Work out the like counter's numbers** with write-back flushing every 5 s. A flush writes each dirty post once, however many times it changed. Give the database writes per second, the same figure for write-through, and the most like updates one crash can lose.",
           "**Write the wallet's read path and write path** as numbered steps. Say which store is the source of truth and at which step the purchase is acknowledged.",
           "**Name the trade-off** each choice accepts, one sentence per data type (for example 'fastest writes, but a crash loses up to 5 s of likes').",
       ],
       template="""Data      | strategy | TTL | on write | cache-node crash
likes     |          |     |          |
profiles  |          |     |          |
wallets   |          |     |          |

Like counter
write-back DB writes/s =
write-through DB writes/s =
most updates lost in a crash =

Wallet read path
1.
Wallet write path
1.

Trade-offs
likes:
profiles:
wallets:
""")),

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
       "A video-learning site serves users on four continents from one origin in Mumbai. You'll decide what the CDN caches and with which headers, estimate how much traffic it takes off the origin, and plan for a bad deploy and an origin outage. Answer in the box.",
       ["A table: content type, file naming, Cache-Control header, reason",
        "Origin egress per day and as average Mbps, before and after the CDN",
        "Numbered rollback steps for the bad JS deploy",
        "Origin shield and 30-minute outage behaviour"],
       ["Account pages and `/api/me` are `private` or `no-store`, never cached at a shared edge",
        "JS and CSS use content-hashed names with a one-year `max-age` (and `immutable`); HTML gets a short `s-maxage` so a new deploy is picked up quickly",
        "Before: 2,000 + 50 = 2,050 GB/day (about 190 Mbps). After: 5% of that = 102.5 GB/day (about 9.5 Mbps)",
        "The rollback deploys HTML that points to the previous hashed file name; at most the HTML is purged, and hashed files never need purging",
        "The shield sends one request per object to the origin when many edges miss; with `stale-if-error`, cached copies keep being served during the outage, while uncached and private content fails"],
       minutes=30,
       steps=[
           "**Use these numbers.** Per day the site serves 2 TB of video segments and 50 GB of JS, CSS and images (1 TB = 1,000 GB). A video segment file never changes once published. JS and CSS change on every deploy. HTML pages change a few times a day. The `/account` pages and `/api/me` show one logged-in user's data.",
           "**Fill in a table** with one row per content type (video segments, JS/CSS, images, HTML pages, `/account` and `/api/me`): file naming, the `Cache-Control` header, and why. Use `max-age`, `s-maxage`, `stale-while-revalidate`, `stale-if-error`, `immutable`, `private` or `no-store` as needed.",
           "**Estimate origin egress** per day without a CDN and with a 95% edge hit ratio (by bytes, for all content). Give each also as an average in Mbps (1 day = 86,400 s, 1 byte = 8 bits).",
           "**Plan the fix for a bad JS deploy**: users report that the new `app.3f9a.js` breaks the site. Write numbered steps to roll back, and say what, if anything, you purge.",
           "**Describe origin protection and an outage** in a few sentences: how an origin shield cuts origin requests when many edges miss at once, and what users see, given your headers, if the origin is down for 30 minutes.",
       ],
       template="""Content           | file naming | Cache-Control | why
video segments    |             |               |
JS / CSS          |             |               |
images            |             |               |
HTML pages        |             |               |
/account, /api/me |             |               |

Origin egress   | GB/day | average Mbps
without CDN     |        |
95% edge hits   |        |

Bad JS deploy rollback
1.
2.
purge:

Origin shield:
Origin down for 30 minutes:
""")),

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
       "A food-delivery app has three kinds of data with very different needs. You'll pick a store type for each, sketch its schema or document, compute the courier GPS load, and say how data moves between the stores. Answer in the box.",
       ["A table: data, store type, why, main access pattern as one query",
        "The orders and payments schema, and the order transaction as numbered steps",
        "The menu document and what it copies",
        "GPS writes/s, pings/day and storage, with the partition key",
        "One or two sentences on moving data between stores"],
       ["Orders and payments live in a relational database and are written in one ACID transaction",
        "A menu is one document fetched in one lookup by restaurant id",
        "GPS: 100,000 ÷ 5 = 20,000 writes/s, 1.728 billion pings/day, 172.8 GB/day per copy, about 3.6 TB for 7 days with 3 replicas, in a wide-column or time-series store partitioned by courier id",
        "Each store choice is justified by its access pattern, not by scale alone",
        "Copied data is updated from one event or change-data-capture stream, not by hand in several places"],
       minutes=30,
       steps=[
           "**Use these facts.** Orders and payments: an order and its payment must be saved together or not at all. Menus: each restaurant's menu (sections, items, prices) changes a few times a week, is read on every restaurant page view, and is always read whole. Courier GPS: 100,000 active couriers each send a ping (courier id, time, latitude, longitude) every 5 s; reads ask for one courier's pings over a time range.",
           "**Fill in a table**: data, store type (relational, document, key-value or wide-column), why, and the main access pattern written as one query (for example 'get menu by restaurant_id').",
           "**Write the relational schema** for orders and payments (tables, columns, keys), then the steps of placing an order as one transaction.",
           "**Write one restaurant's menu as a JSON document** with two sections of two items each. Say which data in it is copied from elsewhere (for example the restaurant's name) and what must update those copies when the source changes.",
           "**Compute the GPS load**: writes per second, pings per day, and storage at 100 bytes per ping, per day for one copy and for 7 days with 3 replicas (1 GB = 10^9 bytes, 1 TB = 10^12 bytes). Name the partition key that keeps one courier's time range in one place.",
           "**Write one or two sentences** on how a change in one store reaches the copies in another, naming the mechanism (an event published from the same transaction, or change data capture) with one example from this app.",
       ],
       template="""Data            | store type | why | main query
orders/payments |            |     |
menus           |            |     |
courier GPS     |            |     |

Orders and payments schema:

Place an order (one transaction)
1.

Menu document:

Copied fields and how they are updated:

GPS
writes/s =
pings/day =
GB/day (one copy) =
7 days x 3 replicas =
partition key:

Moving data between stores:
""")),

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
       "An orders table with 200 million rows has three slow queries. You'll design an index for each, check the column order against the leftmost-prefix rule, and count what the indexes cost on every insert. Answer in the box; if you have Postgres or SQLite you can run `EXPLAIN`, otherwise write the plan you expect.",
       ["Three CREATE INDEX statements, each with its column-order reason",
        "Covering or not, for each index",
        "B-tree levels for 200 million rows, and B-trees updated per insert and per second",
        "One rejected index with the reason",
        "The expected EXPLAIN result for each query"],
       ["Q1: `(user_id, created_at)`, the equality column first and the sort column second; adding `status, total` makes it covering",
        "Q2: `(status, created_at)`, or a partial index on `(created_at) WHERE status = 'pending'`, which is tiny because only 0.1% of rows qualify",
        "Q3: `(created_at, total)` serves the date range and is covering, so the table is never read",
        "4 levels (500^3 = 125 million is too few; 500^4 is enough); each insert updates 4 B-trees (table + 3 indexes), so 4,000 B-tree updates/s",
        "The rejected index is justified by low selectivity or by no query using it",
        "EXPLAIN shows each query using its index (an index-only scan for the covering ones), with no sequential scan of the table"],
       minutes=35,
       steps=[
           "**Use this table**: `orders(id PRIMARY KEY, user_id, status, created_at, total)`, 200 million rows, 1,000 inserts/s. `status` is 'pending', 'paid', 'shipped' or 'cancelled'; about 0.1% of rows are 'pending'. Q1: `SELECT id, status, created_at, total FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`. Q2: `SELECT id FROM orders WHERE status = 'pending' AND created_at < now() - interval '15 minutes'`. Q3: `SELECT date(created_at), SUM(total) FROM orders WHERE created_at >= ? AND created_at < ? GROUP BY date(created_at)`.",
           "**Write one `CREATE INDEX` per query** and justify its column order in one sentence with the leftmost-prefix rule. A partial index (`... WHERE status = 'pending'`), which holds only the matching rows, is allowed.",
           "**Mark each index covering or not.** Covering means every column the query reads is in the index, so the table is never touched.",
           "**Estimate depth and write cost.** With 500 keys per B-tree page, the index needs the smallest number of levels L with 500^L ≥ 200 million. Then count the B-trees each insert must update (the table itself plus each index) and how many updates that is per second at 1,000 inserts/s.",
           "**Name one index you will not add** (for example one on `total` alone, or one on `status` alone) and say why.",
           "**Say how you would verify** with `EXPLAIN`: for each query, what the plan should show.",
       ],
       template="""Q1: CREATE INDEX
    column order because:
    covering?
Q2: CREATE INDEX
    column order because:
    covering?
Q3: CREATE INDEX
    column order because:
    covering?

Depth: 500^3 =          500^4 =          levels =
B-trees updated per insert =       per second =

Index I will not add:

Expected EXPLAIN
Q1:
Q2:
Q3:
""")),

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
       "Your Postgres primary is in us-east and your users are in the US, Europe and India. Reads are 90% of traffic, and an acknowledged write must not be lost if the primary dies. You'll place replicas, price synchronous replication in write latency, route reads, and write the failover plan with its RPO and RTO. Answer in the box.",
       ["A text topology diagram with the mode of each link",
        "Write latency per commit and per checkout for the three setups, and your choice",
        "Read-routing rules, including read-your-writes",
        "Numbered failover steps, including how split brain is prevented",
        "RPO and RTO as numbers, and the RPO with async only"],
       ["Commit: async 5 ms, semi-sync to the us-east standby 7 ms, sync to Frankfurt 85 ms; a checkout of 4 writes: 20, 28 and 340 ms. A semi-sync standby in another us-east zone protects writes cheaply",
        "At least one synchronous or semi-sync copy, so an acknowledged write survives a primary crash; the distant replicas are async",
        "Reads go to the nearest replica, except that a user's reads go to the primary for N seconds after they write, with N above the usual replication lag",
        "RTO = 3 × 5 s + 20 s + 10 s = 45 s; the old primary is fenced (a new leader gets a higher token and storage rejects older ones)",
        "RPO is 0 with the sync copy; with async only it is up to the replication lag, and acknowledged writes can be lost"],
       minutes=35,
       steps=[
           "**Use these round-trip times** from the primary: another zone in us-east 2 ms, Frankfurt 80 ms, Mumbai 190 ms. A commit on the primary alone takes 5 ms, and each synchronous (or semi-sync) replica it waits for adds that replica's round trip. A checkout makes 4 writes one after another.",
           "**Draw the topology** as a text diagram: every replica, where it is, and the mode of each link (sync, semi-sync or async).",
           "**Compute write latency** per commit and per checkout for three setups: async only; semi-sync to a standby in another us-east zone; sync to Frankfurt. Say which you choose and why.",
           "**Write the read-routing rules**: which reads go to which replica, and how a user sees their own write right after making it (for example: route that user's reads to the primary for N seconds after a write; pick N and say why).",
           "**Write the failover procedure** as numbered steps: detect, elect, fence the old primary, redirect clients. Use a health check every 5 s, 3 misses in a row to declare the primary dead, 20 s to elect and promote, and 10 s to update the endpoint clients use. Compute the RTO.",
           "**State your RPO and RTO** as numbers, and what the RPO would be with async replication only.",
       ],
       template="""Topology:

Write latency       | per commit | per checkout (4 writes)
async only          |            |
semi-sync us-east   |            |
sync Frankfurt      |            |
choice and why:

Read routing
rules:
read-your-writes (N = ):

Failover
1.
2.
3.
4.
RTO =

RPO =        RTO =
RPO with async only:
""")),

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
       "A URL shortener has outgrown one database. You'll size the shard count from storage and traffic limits, pick a shard key, design the router, and plan growth from 20 to 25 machines without moving most of the data. Answer in the box.",
       ["Shard counts by storage, lookups and writes, and the final count",
        "The shard key and partitioning, with reasons",
        "The router design and logical shards per machine",
        "Share of data moved under mod N and with logical shards, plus the steps to move one logical shard"],
       ["5 TB in total: 10 shards by storage, 20 by lookups, 2 by writes, so 20 shards, driven by redirects",
        "The shard key is the short code, hash-partitioned, so a redirect is one lookup on one shard; partitioning by creation time would send every new link to one hot shard",
        "1,024 = 20 × 51 + 4: 16 machines hold 51 logical shards and 4 hold 52, and the mapping table lives in a config store that routers cache and watch",
        "Going from mod 20 to mod 25 keeps only about 20% of keys, so about 80% move; moving whole logical shards moves about 20% (about 205 of 1,024)",
        "Moving a logical shard copies it, catches up recent writes, then flips its entry in the table; no key is rehashed"],
       minutes=35,
       steps=[
           "**Use these numbers.** 10 billion links of 500 bytes each (1 GB = 10^9 bytes, 1 TB = 10^12 bytes). 100,000 redirects/s, each looking up one short code, and 2,000 new links/s. One shard machine can store 500 GB, serve 5,000 lookups/s and take 1,000 writes/s.",
           "**Compute the shard count** three ways, each rounded up: by storage, by redirect lookups and by writes. You need the largest of the three; say which limit drives it.",
           "**Choose the shard key and the partitioning** (hash or range). In two sentences, say why a redirect touches exactly one shard, and why range partitioning by creation time would be a bad idea.",
           "**Design the router.** Use 1,024 fixed logical shards: logical shard = `fnv1a(code) mod 1024`, and a table maps each logical shard to a machine. Say where the table lives and how routers learn about changes. How many logical shards does each of the 20 machines hold?",
           "**Plan growth to 25 machines.** If you had used `fnv1a(code) mod 20` directly, a key stays put only when its remainder mod 20 equals its remainder mod 25: what share of keys moves? With logical shards, the least that can move is the 5/25 of data the new machines take over: what share and how many logical shards is that? Write the steps to move one logical shard without downtime.",
       ],
       template="""Shard count
total data =
by storage =
by lookups =
by writes =
shards needed =          driven by:

Shard key and partitioning:
Why a redirect hits one shard:
Why not range by creation time:

Router
where the table lives:
how routers get updates:
logical shards per machine:

Growth to 25 machines
mod 20 -> mod 25 moves:
logical shards move:
Move one logical shard
1.
""")),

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
     A("Design a session cache cluster with consistent hashing",
       "You run a memcached-style cluster that stores user sessions. You'll place keys with consistent hashing, work out how much data moves when a node joins or dies and what that does to the hit ratio, and say how clients learn about changes. Answer in the box.",
       ["A small text ring with two key lookups",
        "Share and GB moved on a join and lost on a failure, the hit ratio after, and the mod N comparison",
        "Two or three sentences on virtual nodes and weights",
        "Membership and replication notes"],
       ["A key's owner is the first virtual node clockwise from the key's position, wrapping to the start of the ring",
        "A join moves about 1/21 ≈ 4.8% of keys (about 95 GB), taken from many nodes, not one neighbour",
        "A failure loses about 1/20 = 5% of keys (100 GB); the hit ratio drops to about 0.98 × 0.95 ≈ 93.1% until those sessions are rebuilt. With mod N, going from 20 to 21 nodes moves about 95% of keys",
        "One point per node gives uneven arcs; 150 points average them out and spread a dead node's keys over many survivors; a node with twice the memory gets 300 virtual nodes",
        "Clients follow one source of truth for the ring and do not drop a node after a single timeout; with each session on the next 2 distinct nodes clockwise, one node failure loses no sessions"],
       minutes=35,
       steps=[
           "**Use these numbers.** 20 nodes hold 2 TB of sessions, spread evenly (1 TB = 1,000 GB). The steady hit ratio is 98%. As in this lesson's code problem, each node is placed on the ring 150 times at `fnv1a(node + \"#\" + i)`, and a key belongs to the first virtual node clockwise from `fnv1a(key)`.",
           "**Draw a small ring** as text: 3 nodes with 3 virtual nodes each, listed in clockwise order, and show which node owns two example keys, one of them past the last position. Positions can be made up; the order is what matters.",
           "**Compute what moves.** A 21st node joins: what share of keys, and how many GB, move, and from where? One of the 20 nodes dies: what share and GB are lost, and what is the hit ratio right after (sessions on the dead node miss until they are recreated)? For comparison, with `hash mod N` going from 20 to 21 nodes a key stays only if both remainders match: what share moves?",
           "**Justify virtual nodes** in two or three sentences: what goes wrong with one point per node, and how many virtual nodes a node with twice the memory should get.",
           "**Describe membership and replication**: how clients learn the current ring (for example by watching a config service), what a client does when a node does not answer, why it should not drop the node from its ring after one timeout, and how you would store each session on 2 nodes using the ring.",
       ],
       template="""Small ring (clockwise order of positions):

Key lookups
key 1 ->
key 2 (past the last position) ->

What moves
join: share =        GB =        from:
failure: share =     GB =        hit ratio after =
mod N, 20 -> 21 nodes: share moved =

Virtual nodes and weights:

Membership:
Replication:
""")),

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
     A("Choose CP or AP for three e-commerce features",
       "An e-commerce platform stores every item on replicas in two data centres. You'll choose CP or AP for three features, pick quorum settings, work out what users see during a partition, and price consistency when there is no partition. Answer in the box.",
       ["A table: feature, CP or AP, N/W/R, whether R + W > N",
        "Partition behaviour per feature, for a client in A and a client in B",
        "The conflict rule for each AP feature, with the cart example",
        "Inventory write latency from A and from B"],
       ["Inventory is CP with W = 2 and R = 2 (2 + 2 > 3), so it never oversells; reviews and the cart are AP, for example W = 1 and R = 1",
        "During the partition, inventory writes from B are rejected (1 reachable replica < W = 2) and the user sees 'try again'; from A they succeed. AP writes succeed on both sides and are reconciled when the partition heals",
        "The cart merges by union (or a CRDT), so both the socks and the hat survive; last write wins would drop one",
        "Inventory writes take 2 ms from A (A1 and A2 answer) and 80 ms from B (it needs a replica in A), even with no partition"],
       minutes=30,
       steps=[
           "**Use this setup.** Each item is stored on N = 3 replicas: A1 and A2 in data centre A, B1 in data centre B. A round trip inside a data centre takes 2 ms; between them, 80 ms. A write waits for W acknowledgements and a read for R replies, so a write takes as long as the W-th fastest replica. The features: (1) inventory for a limited drop of 500 sneakers, (2) product reviews, (3) the shopping cart.",
           "**Fill in a table**: feature, CP or AP, N/W/R, and whether R + W > N.",
           "**Describe a partition** that cuts B off from A. For each feature, say what happens to a write from a client in B (it reaches only B1) and from a client in A (it reaches A1 and A2): ok, accepted on fewer replicas and repaired later, or rejected; and what the user sees.",
           "**Pick the conflict rule** for each AP feature: last write wins, merge (union) or a CRDT. Say what your rule does to a cart where one side added socks and the other added a hat during the partition.",
           "**Price the CP choice without a partition** (PACELC): the write latency for your inventory W, for a client in A and for one in B.",
       ],
       template="""Feature   | CP/AP | N | W | R | R + W > N?
inventory |       |   |   |   |
reviews   |       |   |   |   |
cart      |       |   |   |   |

Partition    | write from B | write from A | user sees
inventory    |              |              |
reviews      |              |              |
cart         |              |              |

Conflict rules
reviews:
cart (socks + hat):

Inventory write latency
from A =
from B =
""")),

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
       "Users of a social feed report three bugs, and all three come from reading lagging replicas. You'll name each anomaly, choose the guarantee and the cheapest mechanism that fixes it, and estimate the extra load on the leader. Answer in the box.",
       ["A table: symptom, anomaly, guarantee, mechanism",
        "The session state: what is stored, where, and how a read uses it",
        "Leader reads/s and share of all reads for the time-window and version fixes",
        "One cost sentence per fix"],
       ["(a) is a missing read-your-writes guarantee, (b) breaks monotonic reads, (c) breaks causal consistency",
        "(a) store the session's last-write version and read from a replica that has it, else the leader; (b) pin each session to one replica; (c) the reply carries the version of the post it answers, and a replica shows it only once it has that post",
        "Time window: 1,000 × 10 × 3 = 30,000 leader reads/s, 30% of all reads. Version check: at most 1,000 × 0.2 × 3 = 600 reads/s, 0.6%",
        "No fix sends every read to the leader",
        "Each fix states its cost, for example pinning loses its guarantee when the pinned replica dies"],
       minutes=30,
       steps=[
           "**Use this setup.** One leader and 4 async replicas behind a random read balancer; replicas lag the leader by up to 200 ms. 100,000 reads/s in total; 1,000 users write per second, and a user who has just written makes 3 reads per second. The symptoms: (a) a user's own post is missing right after they post; (b) a like count shows 12, then 10, then 12; (c) a reply appears before the post it answers.",
           "**Fill in a table**: symptom, anomaly, the guarantee that fixes it, and the mechanism.",
           "**Specify the session state** you add: what is stored (for example the version of the user's last write, or a pinned replica), where it lives (a cookie or a session store), and how a read uses it.",
           "**Estimate the leader load** for two read-your-writes fixes. (1) Time window: every read a user makes in the 10 s after writing goes to the leader. (2) Version check: a read goes to the leader only until some replica has the user's write, which takes up to 200 ms. Users inside the window at any moment = writes/s × window length. Give leader reads/s and the share of all reads for each.",
           "**State the cost of each fix** in one sentence: what it adds (leader load, latency, state) and what it still allows.",
       ],
       template="""Symptom               | anomaly | guarantee | mechanism
(a) own post missing  |         |           |
(b) likes 12, 10, 12  |         |           |
(c) reply before post |         |           |

Session state
stored:
where:
how a read uses it:

Leader load            | users in window | leader reads/s | share of reads
time window (10 s)     |                 |                |
version check (200 ms) |                 |                |

Costs
(a):
(b):
(c):
""")),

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
       "Users upload images that must be resized into thumbnails. You'll put a queue between the upload API and the workers, size the worker pool, work out a backlog, and set the retry, dead-letter and idempotency rules. Answer in the box.",
       ["A text architecture diagram and the message contents",
        "Workers needed at peak",
        "Backlog numbers with half the pool: rate, growth, size, wait and drain time",
        "Visibility timeout, max receives, and time to the DLQ",
        "How a job delivered twice avoids duplicate thumbnails"],
       ["500/s × 2 s = 1,000 workers busy at peak",
        "500 workers finish 250 jobs/s, so the backlog grows 250/s to 150,000 jobs after 600 s; the last job of the peak waits about 600 s (10 minutes); draining at 250 − 50 = 200/s takes 750 s (12.5 minutes)",
        "The visibility timeout is above the 12 s slowest job (for example 30 s), and max receives is small (for example 3)",
        "A corrupt file reaches the DLQ after timeout × max receives (90 s with 30 s and 3)",
        "Thumbnails are written to keys derived from the image id and size, so a repeat overwrites the same files (or the job checks a done marker first)"],
       minutes=35,
       steps=[
           "**Use these numbers.** Uploads: 50/s on average and 500/s at peak, and a peak lasts 10 minutes. A resize job takes 2 s of one worker; the slowest 1% take up to 6 s and the slowest ever seen took 12 s. About 1 upload in 10,000 is a corrupt file that crashes the worker every time.",
           "**Draw the architecture** as a text diagram: upload API, original-image storage, queue, workers, thumbnail storage, dead-letter queue (DLQ). Say what a message contains.",
           "**Size the worker pool for peak** with Little's law: busy workers = arrival rate × job time.",
           "**Work out the backlog with half that pool**: the rate it finishes jobs, how fast the backlog grows during the 10-minute peak, its size when the peak ends, how long the last job of the peak waits, and how long the backlog takes to drain once arrivals fall back to 50/s.",
           "**Set the visibility timeout and max receives**, and justify both with the job times above. Then work out how long a corrupt file takes to reach the DLQ: it is received, crashes the worker, becomes visible again when the timeout runs out, and is moved to the DLQ when it is due for a receive beyond the maximum.",
           "**Make the job idempotent**: in two or three sentences, explain how a job delivered twice does not produce duplicate thumbnails.",
       ],
       template="""Architecture:
Message contains:

Workers at peak = 500/s x 2 s =

Backlog with half the pool
jobs finished/s =
growth during peak =
backlog when the peak ends =
wait of the last job of the peak =
drain time at 50/s arrivals =

Visibility timeout =        because
Max receives =              because
Corrupt file reaches the DLQ after =

Idempotency:
""")),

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
       "Checkout calls inventory, email, loyalty points and analytics synchronously, so any one being down fails the order. You'll redesign it around events with an outbox, then work out what happens when the email service is down for an hour. Answer in the box.",
       ["An event catalogue table: name, fields, producer, consumers",
        "The order flow as numbered steps, showing the outbox",
        "The partition key and the ordering it does and does not give",
        "The email backlog, catch-up time, and what the user sees",
        "How each consumer handles a duplicate event"],
       ["The order commits with no downstream call: the event is written to the outbox in the same transaction and a relay publishes it afterwards",
        "Events are past-tense facts with an event id, a version and a correlation id",
        "The partition key is the order id, so each order's events stay in order; there is no ordering across different orders",
        "20/s × 3,600 s = 72,000 events wait; catching up at 100 − 20 = 80/s takes 900 s (15 minutes). The order succeeds and only the receipt email is late",
        "Each consumer dedupes by event id (for example loyalty records processed ids in the same transaction as the points)"],
       minutes=35,
       steps=[
           "**Write the event catalogue** as a table: event name (a past-tense fact such as `OrderPlaced`), fields (include an event id, a schema version and a correlation id), producer, consumers. Cover at least an order being placed, a payment being captured and an order being cancelled.",
           "**Write the order flow** as numbered steps, from the user clicking 'Place order' to email, loyalty and analytics reacting. Show where the outbox row is written, in which transaction, and what the relay does.",
           "**Choose the partition key** for the order events, and say what ordering it guarantees and what it does not.",
           "**Work out an email outage.** Orders arrive at 20/s. The email service is down for 1 hour; when it comes back it can send 100 emails/s while new orders keep arriving. The broker keeps a log, so email resumes from its offset. Compute the backlog when it returns and how long it takes to catch up. Say what the user sees during the outage.",
           "**Handle a duplicate event**: the relay publishes the same `OrderPlaced` twice. For each consumer (email, loyalty points, analytics), say how it avoids acting twice.",
       ],
       template="""Event | fields | producer | consumers
      |        |          |

Order flow
1.
2.

Partition key:
Guarantees:
Does not guarantee:

Email outage
backlog when it returns =
catch-up time =
user sees:

Duplicate OrderPlaced
email:
loyalty:
analytics:
""")),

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
       "Your public API has a free plan and a pro plan, 30 gateway nodes and a Redis cluster. You'll set token-bucket parameters, trace a few requests, design the Redis keys and the atomic update, and decide what happens when Redis is down. Answer in the box.",
       ["Capacity, refill per second and time to fill, per plan",
        "The trace: how many requests pass at each time",
        "The Redis key, its TTL, and the operations for one request",
        "Status codes and headers for allowed and rejected requests",
        "The Redis-down decision, with numbers"],
       ["Free: capacity 10, refill 1/s, full in 10 s. Pro: capacity 500, refill 100/s, full in 5 s",
        "Free: 10 of 15 pass at 0 ms; the 999 ms request is rejected (0.999 tokens); the 1,000 ms request passes. Pro: 500 of 800 pass at 0 ms, and 200 of 300 at 2,000 ms",
        "The read, refill, spend and write run atomically in one Lua script, on a key per plan and API key, with a TTL of at least the time to fill",
        "Rejected requests get 429 with Retry-After (about 1 s for an empty free bucket), never a 5xx",
        "The Redis-down behaviour is an explicit, justified choice; a per-node fallback gives each node about 3.3 tokens/s and a burst of about 16.7 for pro"],
       minutes=35,
       steps=[
           "**Set the parameters.** Free: 60 requests/min sustained, bursts up to 10. Pro: 6,000 requests/min sustained, bursts up to 500. Convert each to a token bucket (capacity and refill per second) and give how long an empty bucket takes to fill.",
           "**Trace these requests** with the rules of this lesson's code problem: a new key starts with a full bucket; on each request add elapsed seconds × refill rate, cap at capacity, then spend 1 token if at least 1 is there. Free key: 15 requests at t = 0 ms, one at t = 999 ms, one at t = 1,000 ms. Pro key: 800 requests at t = 0 ms, then 300 at t = 2,000 ms. Count how many pass at each time.",
           "**Design the Redis storage**: the key format, what it stores, and its TTL. Then write the operations for one request in order, and say how you make them atomic.",
           "**Write the responses**: the status code and the headers for an allowed and for a rejected request, and how you compute `Retry-After`.",
           "**Decide what happens when Redis is unavailable**: fail open, fail closed, or each gateway node enforces its own share. For the per-node option, compute each of the 30 nodes' share of a pro key's refill rate and burst. Justify your choice in two sentences.",
       ],
       template="""Plan | capacity | refill/s | time to fill
free |          |          |
pro  |          |          |

Trace                | sent | passed
free, t = 0 ms       | 15   |
free, t = 999 ms     | 1    |
free, t = 1,000 ms   | 1    |
pro,  t = 0 ms       | 800  |
pro,  t = 2,000 ms   | 300  |

Redis key:          stores:          TTL:
Operations for one request
1.
Atomic because:

Allowed: status       headers
Rejected: status      headers
Retry-After =

Redis down:
""")),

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
       "You have 12 services behind one domain, a web app and a mobile app, OAuth tokens and per-customer rate limits. You'll check a routing table against real paths, then decide what the gateway handles, its timeouts and retries, and how it stays up. Answer in the box.",
       ["The upstream and forwarded path for each of the six paths, plus the no-root case",
        "Gateway versus service concerns, and how identity reaches services",
        "Timeout and retry policy for reads and for payment and order writes",
        "The HA deployment: instances, zones, health checks, config rollout"],
       ["`/api/users/42` -> users `/42`; `/api/userspace` -> api-core `/userspace`; `/api/orders` -> orders `/`; `/apiary` -> web `/apiary`; `/m/home` -> mobile-bff `/home`; `/api/payments/charge` -> payments `/charge`; without the `/` route, `/apiary` gets a 404",
        "TLS, token checks, rate limits, CORS and request logging sit at the gateway; business rules stay in services; the verified identity is forwarded as a header or token claims",
        "GET routes may retry; POSTs to payments and orders are not retried (or only with an idempotency key)",
        "At least 2 instances across zones behind health checks, with route changes rolled out gradually, so the gateway is not a single point of failure"],
       minutes=30,
       steps=[
           "**Use this routing table** (prefix -> upstream, strip or not): `/` -> web (no strip); `/api` -> api-core (strip); `/api/users` -> users (strip); `/api/orders` -> orders (strip); `/api/payments` -> payments (strip); `/m` -> mobile-bff (strip). Matching follows this lesson's code problem: the longest matching prefix wins, a prefix matches only whole path segments, and stripping leaves `/` if nothing is left.",
           "**Route these paths**, giving the upstream and the forwarded path for each: `/api/users/42`, `/api/userspace`, `/api/orders`, `/apiary`, `/m/home`, `/api/payments/charge`. Then say what `/apiary` gets if the `/` route is removed.",
           "**Split the concerns**: list what the gateway does (for example TLS, token checks, per-customer rate limits, CORS, request logging) and what stays in the services, and say how the user's identity reaches a service after the gateway has checked the token.",
           "**Set timeouts and retries** for two route types: reads (GET) and writes to payments and orders (POST). Give a timeout, the number of retries and the reason for each.",
           "**Describe the HA deployment**: how many gateway instances, in how many zones, which health check, and how a routing-table change is rolled out without taking everything down at once.",
       ],
       template="""Path                  | upstream | forwarded path
/api/users/42         |          |
/api/userspace        |          |
/api/orders           |          |
/apiary               |          |
/m/home               |          |
/api/payments/charge  |          |
/apiary with no / route:

At the gateway:
In the services:
Identity reaches services by:

Route type     | timeout | retries | why
GET            |         |         |
POST payments  |         |         |
POST orders    |         |         |

HA deployment:
""")),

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
       "A payments API must reach 99.95% availability. You'll compute today's availability, redesign it with redundancy across zones, recompute, and deal with the payment provider that caps you below the target. Answer in the box: the numbers are what matter.",
       ["Today's availability and downtime, for the whole path and for your own parts",
        "A text diagram of the multi-zone design",
        "Availability and downtime after the redesign, own parts and whole path, against the target",
        "The provider options with numbers, and your choice",
        "Two correlated failures with mitigations"],
       ["Today: about 99.690% (about 1,628 minutes a year); own parts about 99.790% (1,103 minutes)",
        "After: own parts about 99.990% (about 53 minutes); with the single provider about 99.890% (about 578 minutes), below the 99.95% target",
        "Two providers in parallel give about 99.990% (about 53 minutes), meeting the target; charging later also takes the provider out of the request path",
        "Series parts multiply availabilities; each parallel group is 1 − the product of unavailabilities",
        "Correlated failures such as one zone, one power feed or one bad deploy are named, each with a mitigation"],
       minutes=35,
       steps=[
           "**Use these availabilities**, all independent: DNS 99.99%, load balancer 99.95%, API server 99.9%, Postgres 99.95%, payment provider 99.9%. Today a request passes through one of each, in series. A year has 525,600 minutes; downtime = (1 − availability) × 525,600. The 99.95% target allows 262.8 minutes a year.",
           "**Compute today's availability** and yearly downtime for the whole path, and for your own parts only (everything except the provider).",
           "**Draw the redundant design** as text across 3 zones: 2 load balancers, 3 API servers, a Postgres primary plus a standby with automatic failover, DNS unchanged. Each redundant group counts as parallel.",
           "**Recompute** availability and downtime for your own parts, and for the whole path with the single provider. Compare both with the target.",
           "**Handle the provider**: compute the whole path with a second, independent 99.9% provider in parallel, and describe the alternative of accepting the payment and charging it later (retry and degrade gracefully). Say which you would choose.",
           "**Name two correlated failures** that would make the parallel math too optimistic, and how you avoid each.",
       ],
       template="""Today
whole path:      availability =         downtime =        min/year
own parts:       availability =         downtime =        min/year

Multi-zone design:

After the redesign
own parts:       availability =         downtime =
whole path:      availability =         downtime =
meets 99.95%?

Provider
two providers:   availability =         downtime =
charge later:
choice:

Correlated failures
1.
2.
""")),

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
       "After a launch, a service's median latency is unchanged but its p99 has jumped, and CPU went from 55% to 85%. You'll compute percentiles from a sample, use Little's law to check the thread pool and fan-out to explain the tail, then write a ranked investigation plan with fixes. Answer in the box.",
       ["p50, p90, p95, p99, mean and max for the sample",
        "Requests in flight before and after, against the pool",
        "The share of requests that hit a slow dependency",
        "Four ranked hypotheses, each with the signal that confirms or rules it out",
        "Two fixes for the tail with their costs"],
       ["p50 = 40, p90 = 900, p95 = 1,750, p99 = 1,800 ms; mean 267.2 ms; max 1,800 ms. The mean matches no real request",
        "In flight: 2,000 × 0.06 = 120 before (60% of the pool), 2,000 × 0.18 = 360 after, so 160 requests wait for a thread and queueing adds latency",
        "1 − 0.99^3 ≈ 3.0% of requests hit at least one slow dependency",
        "The plan reads percentiles, not averages, and links 85% CPU to queueing delay",
        "Each fix names its trade-off (for example hedged requests add load, timeouts add errors, capacity adds cost)"],
       minutes=35,
       steps=[
           "**Compute percentiles** for these 20 latencies in ms with the nearest-rank rule from this lesson's code problem (sort ascending; the p-th percentile is the value at 1-based rank ceil(p × n / 100)): `38, 40, 41, 39, 42, 40, 37, 43, 40, 40, 39, 44, 40, 42, 38, 41, 250, 900, 1800, 1750`. Give p50, p90, p95, p99, the mean and the max.",
           "**Apply Little's law** (in flight = arrival rate × time in system). Peak is 2,000 requests/s. The mean latency was 60 ms before the launch and 180 ms after. The service has 200 worker threads. Compute requests in flight before and after, and say what happens when it exceeds the pool.",
           "**Compute the fan-out effect.** Each request calls 3 dependencies in parallel and waits for all of them. If each is slow 1% of the time, independently, what share of requests hits at least one slow call?",
           "**Rank four hypotheses**, most likely first: queueing from high utilisation, garbage-collection pauses, a slow dependency, lock contention. For each, name the metric or trace that confirms or rules it out.",
           "**Propose two fixes for the tail** (for example more capacity, tight timeouts, hedged requests) and the cost of each.",
       ],
       template="""Percentiles (n = 20)
p | rank | value (ms)
50|      |
90|      |
95|      |
99|      |
mean =        max =

Little's law
before: 2,000 x 0.060 s =        in flight (pool 200)
after:  2,000 x 0.180 s =        in flight (pool 200)
what happens:

Fan-out share =

Hypotheses (rank, hypothesis, confirming signal)
1.
2.
3.
4.

Fixes and costs
1.
2.
""")),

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
       "Design-interview style: you'll turn product numbers for a photo-sharing service into QPS, storage, bandwidth and cache size. Carry the units through every step and show the arithmetic in the answer box.",
       ["A table of every assumption",
        "Read and write QPS, average and peak",
        "Bytes per photo, storage per day and per year",
        "Peak egress in Gbps, and the cache size",
        "A 3 to 4 sentence conclusion"],
       ["Reads ≈ 115,741/s average and ≈ 347,222/s peak; writes ≈ 1,157/s average and ≈ 3,472/s peak",
        "2.15 MB per photo; 100 million uploads/day × 2.15 MB × 3 = 645 TB/day, about 235 PB/year",
        "250 KB per view on average, so peak egress ≈ 694 Gbps",
        "Cache: 20 million photos × 2.15 MB = 43 TB",
        "Peak and average are both given, results are rounded sensibly, and the conclusion names storage growth (and egress) as the main cost"],
       minutes=30,
       steps=[
           "**Write the assumptions** as a table: 200 million daily active users; each views 50 photos and uploads 0.5 photos a day; a photo is stored as a 2 MB original plus 3 thumbnails of 50 KB; photos are kept forever, with 3 replicas; peak traffic is 3 times the average. Use 86,400 s per day, 365 days per year, 1 KB = 1,000 bytes, 1 MB = 10^6, 1 TB = 10^12 and 1 PB = 10^15 bytes.",
           "**Compute QPS**: reads (photo views) and writes (uploads) per second, average and peak.",
           "**Compute storage**: bytes per uploaded photo (original plus thumbnails), new storage per day with 3 replicas, and per year.",
           "**Compute peak egress** in Gbps, assuming every view downloads one 50 KB thumbnail and 1 view in 10 also downloads the 2 MB original (1 byte = 8 bits).",
           "**Size a cache** for the hottest 20% of one day's uploads, originals plus thumbnails, one copy.",
           "**Write a conclusion** of 3 to 4 sentences: which number dominates cost, and one way to reduce it.",
       ],
       template="""Assumption              | value
daily active users      | 200,000,000
views per user per day  | 50
...

QPS          | average | peak
reads        |         |
writes       |         |

Storage
bytes per photo =
per day (3 replicas) =
per year =

Egress
average bytes per view =
peak egress =        Gbps

Cache for the hottest 20% of a day's uploads =

Conclusion:
""")),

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
       "An order service has an HTTP API, a Postgres database and a queue consumer. You'll define its SLOs and error budget, the metrics it exports, three alert rules, and trace one rule over sample data, then walk from a page to the root cause. Answer in the box.",
       ["Two SLIs with SLOs, and the error budget in minutes and in failed requests",
        "The metric list with labels, and where high-cardinality ids go",
        "Three alert rules with window, threshold, for count, severity and runbook action",
        "The trace table and when the traced rule fires and resolves",
        "The page-to-root-cause walkthrough as numbered steps"],
       ["Error budget for 99.9% over 30 days: 0.1% of 43,200 minutes = 43.2 minutes, and 0.1% of 518.4 million requests = 518,400 failed requests",
        "No user id or order id is a metric label; those go in logs and traces, tagged with the trace id",
        "Alerts are on user-facing symptoms, have a for count above 1, and each has a runbook action",
        "Averages from t = 2: 4.5, 4.5, 1, 4, 8, 8.5, 5, 1.5, 1. The spike at t = 2 never fires; pending at t = 6, FIRING at t = 7, RESOLVED at t = 8 (5 is not above 5)",
        "The walkthrough goes from the alert to the RED dashboard, to a trace of a failing or slow request, to the logs with that trace id"],
       minutes=40,
       steps=[
           "**Define two SLIs and their SLOs**, each as 'X% of Y over 30 days', for example '99.9% of requests return a non-5xx response in under 300 ms'. The API serves 200 requests/s on average. For a 99.9% SLO, compute the error budget in minutes of full outage per 30 days and in failed requests per 30 days.",
           "**List the metrics** for the API, the database connection pool and the queue consumer, grouped as RED (rate, errors, duration) or USE (utilisation, saturation, errors), with their labels. Keep labels low-cardinality, and say where user ids and order ids go instead.",
           "**Write three alert rules**, each with: the metric, the window (how many samples are averaged), the threshold, the for count (breaching evaluations in a row before it fires), the severity (page or ticket) and the first runbook action.",
           "**Trace one rule** with this lesson's code problem's rules: window 2 samples, threshold 5 (% errors), for count 2; a breach means the average is strictly above the threshold. The samples at t = 1 to 10 are `1, 8, 1, 1, 7, 9, 8, 2, 1, 1`. For each t from 2 on, give the average, whether it breaches, and the state (inactive, pending, firing). Say when it fires and when it resolves.",
           "**Write the page-to-root-cause walkthrough** as numbered steps: from the alert, to the dashboard, to a trace of a failing or slow request, to the logs for that trace id.",
       ],
       template="""SLIs and SLOs
1.
2.
Error budget (99.9%, 30 days): minutes =        failed requests =

Metrics (name | RED/USE | labels)

High-cardinality ids go in:

Alert | metric | window | threshold | for | severity | runbook action
1     |        |        |           |     |          |
2     |        |        |           |     |          |
3     |        |        |           |     |          |

Trace (window 2, threshold 5, for 2)
t  | value | average | breach? | state
1  | 1     | -       | -       | inactive
2  | 8     |         |         |
3  | 1     |         |         |
...
Fires at t =        Resolves at t =

Page to root cause
1.
""")),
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
