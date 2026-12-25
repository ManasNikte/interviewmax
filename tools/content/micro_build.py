"""Build the Microservices course content.

    python3 tools/content/micro_build.py

Writes content/lessons/micro.json and content/problems/micro.json. Expected values for every test are computed by
running the Python reference solution, and every starter is checked to fail at least one test (the JavaScript
reference is then checked against the same expectations by `node tools/validate.mjs micro`).
"""
import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "assets/js/runner"))
import harness  # noqa: E402

PROBLEMS = []


def problem(**kw):
    PROBLEMS.append(kw)


# ---------------------------------------------------------------------------------------------------------------
# 01  Monolith vs microservices: deploy order and blast radius
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-01-deploy-order", lesson="micro-01", title="Deploy order and blast radius", difficulty="Medium",
    kind="function", function={"javascript": "deployPlan", "python": "deploy_plan"},
    params=["services", "deps", "failed"],
    statement="""Splitting a monolith turns function calls into a dependency graph between services. Two questions come up on day one: in what order can we deploy everything from scratch, and if one service goes down, who else is affected?

You are given `services` (unique names), `deps` (pairs `[a, b]` meaning **a depends on b**, so b must be deployed before a) and the name of a `failed` service.

Return an object `{"order": ..., "impacted": ...}` where:
- `order` is a deploy order in which every service comes after everything it depends on. When several services are ready at the same time, pick the alphabetically smallest first (so the answer is unique). If the graph has a cycle, `order` is `null`.
- `impacted` is the alphabetically sorted list of services that depend on `failed` directly or transitively (the blast radius). It never contains `failed` itself.""",
    constraints=["1 <= services.length <= 50", "every name in deps appears in services", "deps may contain duplicate edges"],
    hints=["This is Kahn's topological sort: count incoming dependencies, start from services with none.",
           "Keep the ready set sorted (or use a min-heap) to break ties alphabetically.",
           "For the blast radius, build the reverse graph (b -> services that depend on b) and run a DFS from `failed`."],
    starter={"javascript": "function deployPlan(services, deps, failed) {\n  // your code\n  return { order: [], impacted: [] };\n}\n",
             "python": "def deploy_plan(services, deps, failed):\n    # your code\n    return {\"order\": [], \"impacted\": []}\n"},
    solution={"javascript": r'''function deployPlan(services, deps, failed) {
  const indeg = {}, users = {};
  for (const s of services) { indeg[s] = 0; users[s] = []; }
  for (const [a, b] of deps) { indeg[a]++; users[b].push(a); }
  const ready = services.filter((s) => indeg[s] === 0);
  const order = [];
  while (ready.length) {
    ready.sort();
    const s = ready.shift();
    order.push(s);
    for (const u of users[s]) if (--indeg[u] === 0) ready.push(u);
  }
  const seen = new Set(), stack = [failed];
  while (stack.length) {
    const s = stack.pop();
    for (const u of users[s] || []) if (!seen.has(u)) { seen.add(u); stack.push(u); }
  }
  seen.delete(failed);
  return { order: order.length === services.length ? order : null, impacted: [...seen].sort() };
}
''', "python": r'''import heapq


def deploy_plan(services, deps, failed):
    indeg = {s: 0 for s in services}
    users = {s: [] for s in services}  # b -> services that depend on b
    for a, b in deps:
        indeg[a] += 1
        users[b].append(a)
    heap = [s for s in services if indeg[s] == 0]
    heapq.heapify(heap)
    order = []
    while heap:
        s = heapq.heappop(heap)
        order.append(s)
        for u in users[s]:
            indeg[u] -= 1
            if indeg[u] == 0:
                heapq.heappush(heap, u)
    seen, stack = set(), [failed]
    while stack:
        s = stack.pop()
        for u in users.get(s, []):
            if u not in seen:
                seen.add(u)
                stack.append(u)
    seen.discard(failed)
    return {"order": order if len(order) == len(services) else None, "impacted": sorted(seen)}
'''},
    tests=[
        ([["web", "orders", "payments", "db"], [["web", "orders"], ["orders", "payments"], ["orders", "db"], ["payments", "db"]], "payments"], True),
        ([["auth", "cart", "catalog", "search"], [["cart", "catalog"], ["search", "catalog"]], "catalog"], True),
        ([["solo"], [], "solo"], False),
        ([["a", "b", "c"], [["a", "b"], ["b", "c"], ["c", "a"]], "a"], False),
        ([["z", "y", "x"], [], "x"], False),
        ([["api", "users", "db"], [["api", "users"], ["api", "users"], ["users", "db"]], "db"], False),
        ([["gw", "a", "b", "c", "d"], [["gw", "a"], ["gw", "b"], ["a", "c"], ["b", "c"], ["c", "d"]], "c"], False),
        ([["gw", "a", "b", "c", "d"], [["gw", "a"], ["gw", "b"], ["a", "c"], ["b", "c"], ["c", "d"]], "gw"], False),
        ([["m", "n", "o", "p"], [["n", "m"], ["o", "p"], ["p", "o"]], "m"], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 02  Service boundaries: bounded contexts as connected components
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-02-bounded-contexts", lesson="micro-02", title="Find candidate bounded contexts", difficulty="Medium",
    kind="function", function={"javascript": "boundedContexts", "python": "bounded_contexts"},
    params=["modules", "calls", "threshold"],
    statement="""A good service boundary keeps chatty modules together. You profiled a monolith and recorded how often its modules call each other.

`calls` is a list of `[a, b, count]` (module a called module b `count` times). Calls in both directions between the same pair add up, and self-calls are ignored. Two modules are **coupled** when their total call count is at least `threshold`. Coupling is transitive: if A is coupled to B and B to C, all three belong to the same context.

Return the candidate bounded contexts: a list of groups, each group sorted alphabetically, and the groups sorted by their first module. Modules with no strong coupling form a group of one.""",
    constraints=["1 <= modules.length <= 100", "0 <= count <= 10^6", "1 <= threshold"],
    hints=["Sum the weights per unordered pair first; only then compare with the threshold.",
           "Union-find (or BFS over the coupled edges) gives the connected components."],
    starter={"javascript": "function boundedContexts(modules, calls, threshold) {\n  // your code\n  return [];\n}\n",
             "python": "def bounded_contexts(modules, calls, threshold):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function boundedContexts(modules, calls, threshold) {
  const weight = new Map();
  for (const [a, b, n] of calls) {
    if (a === b) continue;
    const k = a < b ? a + "|" + b : b + "|" + a;
    weight.set(k, (weight.get(k) || 0) + n);
  }
  const parent = new Map(modules.map((m) => [m, m]));
  const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  for (const [k, n] of weight) if (n >= threshold) { const [a, b] = k.split("|"); parent.set(find(a), find(b)); }
  const groups = new Map();
  for (const m of modules) { const r = find(m); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(m); }
  return [...groups.values()].map((g) => g.sort()).sort((p, q) => (p[0] < q[0] ? -1 : 1));
}
''', "python": r'''def bounded_contexts(modules, calls, threshold):
    weight = {}
    for a, b, n in calls:
        if a == b:
            continue
        k = (min(a, b), max(a, b))
        weight[k] = weight.get(k, 0) + n
    parent = {m: m for m in modules}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for (a, b), n in weight.items():
        if n >= threshold:
            parent[find(a)] = find(b)
    groups = {}
    for m in modules:
        groups.setdefault(find(m), []).append(m)
    return sorted(sorted(g) for g in groups.values())
'''},
    tests=[
        ([["billing", "cart", "catalog", "invoice", "pricing"], [["cart", "pricing", 900], ["billing", "invoice", 500], ["cart", "catalog", 3], ["pricing", "catalog", 40]], 50], True),
        ([["a", "b", "c"], [["a", "b", 30], ["b", "a", 30], ["b", "c", 59]], 60], True),
        ([["x"], [], 1], False),
        ([["a", "b"], [["a", "a", 1000]], 10], False),
        ([["d", "c", "b", "a"], [["a", "b", 5], ["c", "d", 5], ["b", "c", 5]], 5], False),
        ([["u", "v", "w", "x", "y"], [["u", "v", 10], ["w", "x", 10], ["y", "u", 9]], 10], False),
        ([["orders", "ship", "stock", "users", "auth", "profile"], [["orders", "stock", 120], ["ship", "orders", 80], ["users", "auth", 300], ["profile", "users", 75], ["orders", "users", 20]], 50], False),
        ([["p", "q", "r"], [["p", "q", 0], ["q", "r", 1]], 1], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 03  Database per service: shared table detector
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-03-shared-tables", lesson="micro-03", title="Detect shared tables", difficulty="Easy",
    kind="function", function={"javascript": "sharedTables", "python": "shared_tables"},
    params=["access"],
    statement="""Database-per-service means no two services touch the same table. You scanned every service's queries and got `access`: an object mapping a service name to a list of `[table, mode]` pairs, where mode is `"r"` (read) or `"w"` (write). A service that both reads and writes a table counts as a writer.

Report every table used by two or more services as `[table, services, kind]`:
- `services` is the sorted list of services touching the table.
- `kind` is `"write-write"` if two or more of them write it (the worst case: no single owner), `"read-write"` if exactly one writes it (one owner, others should go through its API or events), or `"read-only"` if nobody writes it.

Sort the result by table name.""",
    constraints=["0 <= number of services <= 50", "pairs may repeat"],
    hints=["Build table -> {service: strongest mode} first.",
           "Only then count writers per table."],
    starter={"javascript": "function sharedTables(access) {\n  // your code\n  return [];\n}\n",
             "python": "def shared_tables(access):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function sharedTables(access) {
  const use = new Map();
  for (const [svc, items] of Object.entries(access)) {
    for (const [table, mode] of items) {
      if (!use.has(table)) use.set(table, new Map());
      const u = use.get(table);
      u.set(svc, mode === "w" || u.get(svc) === "w" ? "w" : "r");
    }
  }
  const out = [];
  for (const table of [...use.keys()].sort()) {
    const u = use.get(table);
    if (u.size < 2) continue;
    const writers = [...u.values()].filter((m) => m === "w").length;
    const kind = writers >= 2 ? "write-write" : writers === 1 ? "read-write" : "read-only";
    out.push([table, [...u.keys()].sort(), kind]);
  }
  return out;
}
''', "python": r'''def shared_tables(access):
    use = {}
    for svc, items in access.items():
        for table, mode in items:
            u = use.setdefault(table, {})
            u[svc] = "w" if mode == "w" or u.get(svc) == "w" else "r"
    out = []
    for table in sorted(use):
        u = use[table]
        if len(u) < 2:
            continue
        writers = sum(1 for m in u.values() if m == "w")
        kind = "write-write" if writers >= 2 else ("read-write" if writers == 1 else "read-only")
        out.append([table, sorted(u), kind])
    return out
'''},
    tests=[
        ([{"orders": [["orders", "w"], ["customers", "r"]], "billing": [["invoices", "w"], ["orders", "r"]], "crm": [["customers", "w"]]}], True),
        ([{"a": [["t", "w"]], "b": [["t", "w"]]}], True),
        ([{}], False),
        ([{"solo": [["x", "w"], ["y", "r"]]}], False),
        ([{"a": [["t", "r"], ["t", "w"]], "b": [["t", "r"]]}], False),
        ([{"a": [["ref", "r"]], "b": [["ref", "r"]], "c": [["ref", "r"], ["own", "w"]]}], False),
        ([{"s1": [["users", "w"]], "s2": [["users", "w"], ["audit", "w"]], "s3": [["users", "r"], ["audit", "r"]], "s4": [["zeta", "r"]]}], False),
        ([{"a": [["t", "r"], ["t", "r"]], "b": [["u", "w"]]}], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 04  Synchronous communication: availability and latency of a call chain
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-04-call-chain", lesson="micro-04", title="End-to-end SLO of a call chain", difficulty="Easy",
    kind="function", function={"javascript": "chainHealth", "python": "chain_health"},
    params=["stages"],
    statement="""A request that fans out over synchronous calls is only as healthy as all of its dependencies together.

`stages` is a list of stages executed one after another. Each stage is a list of calls made **in parallel**, and each call is `[availability, latencyMs]` (availability between 0 and 1). The request succeeds only if every call succeeds, and each stage takes as long as its slowest call.

Return `[availability, latencyMs]` for the whole request: the product of every call's availability, and the sum over stages of the slowest call in that stage. With no stages the answer is `[1, 0]`.

(Results are compared with a 1e-6 tolerance.)""",
    constraints=["0 <= stages.length <= 20", "every stage has at least one call"],
    hints=["Availabilities multiply: five 99.9% dependencies give about 99.5%.",
           "Parallel calls add their failure chances but not their latencies."],
    starter={"javascript": "function chainHealth(stages) {\n  // your code\n  return [0, 0];\n}\n",
             "python": "def chain_health(stages):\n    # your code\n    return [0, 0]\n"},
    solution={"javascript": r'''function chainHealth(stages) {
  let availability = 1, latency = 0;
  for (const stage of stages) {
    let slowest = 0;
    for (const [a, ms] of stage) { availability *= a; slowest = Math.max(slowest, ms); }
    latency += slowest;
  }
  return [availability, latency];
}
''', "python": r'''def chain_health(stages):
    availability, latency = 1.0, 0
    for stage in stages:
        slowest = 0
        for a, ms in stage:
            availability *= a
            slowest = max(slowest, ms)
        latency += slowest
    return [availability, latency]
'''},
    compare="float",
    tests=[
        ([[[[0.999, 20]], [[0.999, 35], [0.995, 50]], [[0.9999, 5]]]], True),
        ([[[[0.99, 100]]]], True),
        ([[]], False),
        ([[[[1, 10]], [[1, 10]], [[1, 10]]]], False),
        ([[[[0.9, 5], [0.9, 7], [0.9, 6]]]], False),
        ([[[[0.999, 10]], [[0.999, 10]], [[0.999, 10]], [[0.999, 10]], [[0.999, 10]]]], False),
        ([[[[0.5, 0]], [[0, 300]]]], False),
        ([[[[0.9995, 12], [0.9990, 80], [0.9999, 15]], [[0.998, 40]]]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 05  Asynchronous communication: in-memory event bus
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-05-event-bus", lesson="micro-05", title="In-memory event bus with topic wildcards", difficulty="Medium",
    kind="class", **{"class": {"javascript": "EventBus", "python": "EventBus"}},
    statement="""Build the core of a publish/subscribe broker. Publishers never know who listens; each subscriber has its own queue and reads at its own pace.

Implement `EventBus` with:
- `subscribe(subscriber, pattern)` adds a subscription and returns `true`, or `false` if that subscriber already has that exact pattern.
- `unsubscribe(subscriber, pattern)` removes it; returns `true` if it existed, else `false`. Messages already queued stay queued.
- `publish(topic, payload)` appends `payload` to the queue of every subscriber with at least one matching pattern (once per subscriber, even if several patterns match) and returns the sorted list of those subscribers.
- `poll(subscriber)` returns and clears that subscriber's queue, oldest first (`[]` for an unknown subscriber).

Patterns: an exact topic such as `orders.created`; a prefix wildcard such as `orders.*`, which matches any topic that starts with `orders.` (at any depth); or `*`, which matches everything. Messages published before a subscription are not delivered to it.""",
    constraints=["at most 200 operations", "payloads are any JSON values"],
    hints=["Store subscriber -> list of patterns, and subscriber -> queue.",
           "`orders.*` matches when topic starts with `orders.` (pattern minus the final `*`)."],
    starter={"javascript": "class EventBus {\n  constructor() {}\n  subscribe(subscriber, pattern) {}\n  unsubscribe(subscriber, pattern) {}\n  publish(topic, payload) {}\n  poll(subscriber) {}\n}\n",
             "python": "class EventBus:\n    def __init__(self):\n        pass\n\n    def subscribe(self, subscriber, pattern):\n        pass\n\n    def unsubscribe(self, subscriber, pattern):\n        pass\n\n    def publish(self, topic, payload):\n        pass\n\n    def poll(self, subscriber):\n        pass\n"},
    solution={"javascript": r'''class EventBus {
  constructor() { this.subs = new Map(); this.queues = new Map(); }
  subscribe(subscriber, pattern) {
    if (!this.subs.has(subscriber)) { this.subs.set(subscriber, []); }
    if (!this.queues.has(subscriber)) this.queues.set(subscriber, []);
    const pats = this.subs.get(subscriber);
    if (pats.includes(pattern)) return false;
    pats.push(pattern);
    return true;
  }
  unsubscribe(subscriber, pattern) {
    const pats = this.subs.get(subscriber) || [];
    const i = pats.indexOf(pattern);
    if (i < 0) return false;
    pats.splice(i, 1);
    return true;
  }
  static match(pattern, topic) {
    if (pattern === "*") return true;
    if (pattern.endsWith(".*")) return topic.startsWith(pattern.slice(0, -1));
    return pattern === topic;
  }
  publish(topic, payload) {
    const hit = [...this.subs.entries()].filter(([, pats]) => pats.some((p) => EventBus.match(p, topic))).map(([s]) => s).sort();
    for (const s of hit) this.queues.get(s).push(payload);
    return hit;
  }
  poll(subscriber) {
    const q = this.queues.get(subscriber) || [];
    if (this.queues.has(subscriber)) this.queues.set(subscriber, []);
    return q;
  }
}
''', "python": r'''class EventBus:
    def __init__(self):
        self.subs = {}
        self.queues = {}

    def subscribe(self, subscriber, pattern):
        pats = self.subs.setdefault(subscriber, [])
        self.queues.setdefault(subscriber, [])
        if pattern in pats:
            return False
        pats.append(pattern)
        return True

    def unsubscribe(self, subscriber, pattern):
        pats = self.subs.get(subscriber, [])
        if pattern not in pats:
            return False
        pats.remove(pattern)
        return True

    @staticmethod
    def _match(pattern, topic):
        if pattern == "*":
            return True
        if pattern.endswith(".*"):
            return topic.startswith(pattern[:-1])
        return pattern == topic

    def publish(self, topic, payload):
        hit = sorted(s for s, pats in self.subs.items() if any(self._match(p, topic) for p in pats))
        for s in hit:
            self.queues[s].append(payload)
        return hit

    def poll(self, subscriber):
        q = self.queues.get(subscriber, [])
        if subscriber in self.queues:
            self.queues[subscriber] = []
        return q
'''},
    tests=[
        ([["EventBus"], ["subscribe", "billing", "orders.created"], ["subscribe", "audit", "*"], ["publish", "orders.created", {"id": 1}], ["publish", "users.signup", "u7"], ["poll", "billing"], ["poll", "audit"]], True),
        ([["EventBus"], ["subscribe", "ship", "orders.*"], ["publish", "orders", "x"], ["publish", "orders.paid", "p1"], ["publish", "orders.eu.paid", "p2"], ["poll", "ship"], ["poll", "ship"]], True),
        ([["EventBus"], ["publish", "a", 1], ["subscribe", "s", "a"], ["publish", "a", 2], ["poll", "s"]], False),
        ([["EventBus"], ["subscribe", "s", "a"], ["subscribe", "s", "a"], ["subscribe", "s", "*"], ["publish", "a", "once"], ["poll", "s"]], False),
        ([["EventBus"], ["subscribe", "s", "t"], ["publish", "t", 1], ["unsubscribe", "s", "t"], ["unsubscribe", "s", "t"], ["publish", "t", 2], ["poll", "s"]], False),
        ([["EventBus"], ["poll", "ghost"], ["unsubscribe", "ghost", "x"], ["publish", "x", 1]], False),
        ([["EventBus"], ["subscribe", "zeta", "pay.*"], ["subscribe", "alpha", "pay.done"], ["subscribe", "mid", "payx"], ["publish", "pay.done", [1, 2]], ["publish", "payx", "no-dot"], ["poll", "zeta"], ["poll", "mid"], ["poll", "alpha"]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 06  API gateway: route matching and response aggregation
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-06-gateway", lesson="micro-06", title="Gateway routing and response aggregation", difficulty="Hard",
    kind="function", function={"javascript": "handle", "python": "handle"},
    params=["routes", "request", "backends"],
    statement="""Write the request handler of a small API gateway.

`routes` is a list of `[method, pattern, services]`. A pattern is a path such as `/users/:id/orders`, where a segment starting with `:` captures that segment as a parameter. `request` is `[method, path]`. Paths may carry a query string (`?...`, ignored) and empty segments (from `//` or a trailing `/`) are ignored on both sides. `backends` maps a service name to its JSON object response, or to `null` when the service is down (a missing service is also down).

Return `{"status", "params", "body", "missing"}`:
- Take the **first** route whose method and pattern both match. Call its services in order, merge their response objects into `body` (later services overwrite earlier keys) and list the services that are down in `missing` (in route order).
- Status is `200` when nothing is missing, `206` (partial content, graceful degradation) when some but not all are missing, and `503` with `body: null` when every service is down. A route with no services returns `200` with an empty body.
- If no route matches the path at all, return status `404`; if some route matches the path but none with this method, return `405`. Both use `params: {}`, `body: null`, `missing: []`.""",
    constraints=["0 <= routes.length <= 50", "methods are upper-case strings"],
    hints=["Split both pattern and path on `/` and drop empty segments; lengths must be equal.",
           "Remember whether any route matched the path so you can tell 404 from 405.",
           "Use `== null` in JavaScript (or `.get()` in Python) so both a missing key and `null` mean down."],
    starter={"javascript": "function handle(routes, request, backends) {\n  // your code\n  return { status: 404, params: {}, body: null, missing: [] };\n}\n",
             "python": "def handle(routes, request, backends):\n    # your code\n    return {\"status\": 404, \"params\": {}, \"body\": None, \"missing\": []}\n"},
    solution={"javascript": r'''function handle(routes, request, backends) {
  const [method, path] = request;
  const segs = path.split("?")[0].split("/").filter((s) => s);
  let pathMatched = false;
  for (const [rMethod, pattern, services] of routes) {
    const psegs = pattern.split("/").filter((s) => s);
    if (psegs.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < psegs.length; i++) {
      if (psegs[i].startsWith(":")) params[psegs[i].slice(1)] = segs[i];
      else if (psegs[i] !== segs[i]) { ok = false; break; }
    }
    if (!ok) continue;
    pathMatched = true;
    if (rMethod !== method) continue;
    const body = {}, missing = [];
    for (const svc of services) {
      const resp = Object.prototype.hasOwnProperty.call(backends, svc) ? backends[svc] : null;
      if (resp == null) missing.push(svc); else Object.assign(body, resp);
    }
    if (missing.length && missing.length === services.length) return { status: 503, params, body: null, missing };
    return { status: missing.length ? 206 : 200, params, body, missing };
  }
  return { status: pathMatched ? 405 : 404, params: {}, body: null, missing: [] };
}
''', "python": r'''def handle(routes, request, backends):
    method, path = request
    segs = [s for s in path.split("?")[0].split("/") if s]
    path_matched = False
    for r_method, pattern, services in routes:
        psegs = [s for s in pattern.split("/") if s]
        if len(psegs) != len(segs):
            continue
        params, ok = {}, True
        for p, s in zip(psegs, segs):
            if p.startswith(":"):
                params[p[1:]] = s
            elif p != s:
                ok = False
                break
        if not ok:
            continue
        path_matched = True
        if r_method != method:
            continue
        body, missing = {}, []
        for svc in services:
            resp = backends.get(svc)
            if resp is None:
                missing.append(svc)
            else:
                body.update(resp)
        if missing and len(missing) == len(services):
            return {"status": 503, "params": params, "body": None, "missing": missing}
        return {"status": 206 if missing else 200, "params": params, "body": body, "missing": missing}
    return {"status": 405 if path_matched else 404, "params": {}, "body": None, "missing": []}
'''},
    tests=[
        ([[["GET", "/users/:id", ["users", "orders"]]], ["GET", "/users/42"], {"users": {"name": "Ada"}, "orders": {"orders": 3}}], True),
        ([[["GET", "/users/:id", ["users", "recs"]]], ["GET", "/users/7?expand=1"], {"users": {"name": "Lin"}, "recs": None}], True),
        ([[["GET", "/users/:id", ["users"]]], ["DELETE", "/users/7"], {"users": {"x": 1}}], True),
        ([[["GET", "/users/:id", ["users"]]], ["GET", "/products/7"], {}], False),
        ([[["GET", "/a", ["s1", "s2"]]], ["GET", "/a"], {"s1": None}], False),
        ([[["POST", "/orders", ["orders"]], ["GET", "/orders/:oid/items/:iid", ["orders", "catalog"]]], ["GET", "//orders/9/items/12/"], {"orders": {"qty": 2, "src": "orders"}, "catalog": {"title": "Pen", "src": "catalog"}}], False),
        ([[["GET", "/x/:id", ["a"]], ["GET", "/x/me", ["b"]]], ["GET", "/x/me"], {"a": {"who": "a"}, "b": {"who": "b"}}], False),
        ([[["GET", "/health", []]], ["GET", "/health"], {}], False),
        ([[], ["GET", "/"], {}], False),
        ([[["PUT", "/cfg", ["c"]], ["GET", "/cfg", ["c"]]], ["GET", "/cfg"], {"c": {}}], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 07  Service discovery: registry with heartbeats and TTL
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-07-service-registry", lesson="micro-07", title="Service registry with heartbeats", difficulty="Medium",
    kind="class", **{"class": {"javascript": "ServiceRegistry", "python": "ServiceRegistry"}},
    statement="""Implement a client-side discovery registry in the style of Eureka or Consul. Instances register, keep themselves alive with heartbeats, and silently disappear when they stop.

`ServiceRegistry(ttl)`; an instance last seen at time `s` is **alive** at time `t` while `t - s < ttl`. Time is always passed in.
- `register(service, instance, t)` registers (or re-registers, possibly under a new service) the instance as seen at `t`. Returns `true`.
- `heartbeat(instance, t)`: if the instance is registered and still alive, record `t` as its last-seen time and return `true`. If it has already expired, remove it and return `false` (it must register again). Unknown instances return `false`.
- `lookup(service, t)` returns the sorted list of alive instance ids of that service (expired ones are removed).
- `deregister(instance)` removes the instance (graceful shutdown); returns `true` if it was registered, else `false`.

Instance ids are unique across all services.""",
    constraints=["1 <= ttl <= 10^6", "times never go backwards", "at most 200 operations"],
    hints=["Store instance -> [service, lastSeen].",
           "An instance seen at s with ttl 10 is alive at s+9 and dead at s+10."],
    starter={"javascript": "class ServiceRegistry {\n  constructor(ttl) {}\n  register(service, instance, t) {}\n  heartbeat(instance, t) {}\n  lookup(service, t) {}\n  deregister(instance) {}\n}\n",
             "python": "class ServiceRegistry:\n    def __init__(self, ttl):\n        pass\n\n    def register(self, service, instance, t):\n        pass\n\n    def heartbeat(self, instance, t):\n        pass\n\n    def lookup(self, service, t):\n        pass\n\n    def deregister(self, instance):\n        pass\n"},
    solution={"javascript": r'''class ServiceRegistry {
  constructor(ttl) { this.ttl = ttl; this.inst = new Map(); }
  register(service, instance, t) { this.inst.set(instance, [service, t]); return true; }
  heartbeat(instance, t) {
    const rec = this.inst.get(instance);
    if (!rec) return false;
    if (t - rec[1] >= this.ttl) { this.inst.delete(instance); return false; }
    rec[1] = t;
    return true;
  }
  lookup(service, t) {
    const out = [];
    for (const [id, [svc, seen]] of [...this.inst]) {
      if (t - seen >= this.ttl) { this.inst.delete(id); continue; }
      if (svc === service) out.push(id);
    }
    return out.sort();
  }
  deregister(instance) { return this.inst.delete(instance); }
}
''', "python": r'''class ServiceRegistry:
    def __init__(self, ttl):
        self.ttl = ttl
        self.inst = {}

    def register(self, service, instance, t):
        self.inst[instance] = [service, t]
        return True

    def heartbeat(self, instance, t):
        rec = self.inst.get(instance)
        if rec is None:
            return False
        if t - rec[1] >= self.ttl:
            del self.inst[instance]
            return False
        rec[1] = t
        return True

    def lookup(self, service, t):
        out = []
        for iid, (svc, seen) in list(self.inst.items()):
            if t - seen >= self.ttl:
                del self.inst[iid]
                continue
            if svc == service:
                out.append(iid)
        return sorted(out)

    def deregister(self, instance):
        return self.inst.pop(instance, None) is not None
'''},
    tests=[
        ([["ServiceRegistry", 30], ["register", "orders", "orders-2", 0], ["register", "orders", "orders-1", 5], ["lookup", "orders", 10], ["heartbeat", "orders-1", 25], ["lookup", "orders", 31], ["lookup", "orders", 55]], True),
        ([["ServiceRegistry", 10], ["register", "a", "a1", 0], ["heartbeat", "a1", 9], ["heartbeat", "a1", 19], ["heartbeat", "a1", 29], ["lookup", "a", 29]], True),
        ([["ServiceRegistry", 5], ["heartbeat", "ghost", 0], ["deregister", "ghost"], ["lookup", "x", 0]], False),
        ([["ServiceRegistry", 10], ["register", "a", "a1", 0], ["heartbeat", "a1", 10], ["heartbeat", "a1", 11], ["register", "a", "a1", 12], ["lookup", "a", 12]], False),
        ([["ServiceRegistry", 100], ["register", "a", "a1", 0], ["register", "b", "b1", 0], ["deregister", "a1"], ["deregister", "a1"], ["lookup", "a", 1], ["lookup", "b", 1]], False),
        ([["ServiceRegistry", 20], ["register", "a", "x1", 0], ["register", "b", "x1", 5], ["lookup", "a", 6], ["lookup", "b", 6]], False),
        ([["ServiceRegistry", 1], ["register", "s", "s1", 3], ["lookup", "s", 3], ["lookup", "s", 4], ["heartbeat", "s1", 4]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 08  Load balancing: smooth weighted round robin
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-08-weighted-round-robin", lesson="micro-08", title="Smooth weighted round robin", difficulty="Medium",
    kind="function", function={"javascript": "weightedRoundRobin", "python": "weighted_round_robin"},
    params=["servers", "n"],
    statement="""Plain weighted round robin sends bursts (`a a a a a b c`). NGINX's **smooth** weighted round robin spreads them out (`a a b a c a a`). Implement it.

`servers` is a list of `[name, weight]`. Every server keeps a `current` value, starting at 0. For each of the `n` requests:
- add each server's weight to its `current`;
- pick the server with the largest `current` (on a tie, the one earliest in the list);
- subtract the total weight of all servers from the picked server's `current`.

Servers with weight 0 (drained) never receive traffic and take no part. Return the list of picked names. If every weight is 0, return `[]`.""",
    constraints=["1 <= servers.length <= 20", "0 <= weight <= 100", "0 <= n <= 200"],
    hints=["Total weight is the sum of positive weights only.",
           "Over any window of `sum(weights)` requests, each server is picked exactly `weight` times."],
    starter={"javascript": "function weightedRoundRobin(servers, n) {\n  // your code\n  return [];\n}\n",
             "python": "def weighted_round_robin(servers, n):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function weightedRoundRobin(servers, n) {
  const current = servers.map(() => 0);
  const total = servers.reduce((s, [, w]) => s + Math.max(w, 0), 0);
  const out = [];
  if (total <= 0) return out;
  for (let r = 0; r < n; r++) {
    let best = -1;
    servers.forEach(([, w], i) => {
      if (w <= 0) return;
      current[i] += w;
      if (best === -1 || current[i] > current[best]) best = i;
    });
    current[best] -= total;
    out.push(servers[best][0]);
  }
  return out;
}
''', "python": r'''def weighted_round_robin(servers, n):
    current = [0] * len(servers)
    total = sum(max(w, 0) for _, w in servers)
    out = []
    if total <= 0:
        return out
    for _ in range(n):
        best = -1
        for i, (_, w) in enumerate(servers):
            if w <= 0:
                continue
            current[i] += w
            if best == -1 or current[i] > current[best]:
                best = i
        current[best] -= total
        out.append(servers[best][0])
    return out
'''},
    tests=[
        ([[["a", 5], ["b", 1], ["c", 1]], 7], True),
        ([[["blue", 1], ["green", 1]], 4], True),
        ([[["a", 3]], 3], False),
        ([[["a", 0], ["b", 0]], 5], False),
        ([[["old", 0], ["new", 2], ["mid", 1]], 6], False),
        ([[["x", 4], ["y", 3], ["z", 2]], 9], False),
        ([[["a", 1], ["b", 2]], 0], False),
        ([[["canary", 1], ["stable", 9]], 20], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 09  Circuit breaker
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-09-circuit-breaker", lesson="micro-09", title="Circuit breaker state machine", difficulty="Hard",
    kind="class", **{"class": {"javascript": "CircuitBreaker", "python": "CircuitBreaker"}},
    statement="""Implement a circuit breaker with the three classic states. Time is passed into every call.

`CircuitBreaker(threshold, cooldown)`:
- **closed**: every call is allowed. A recorded failure increases a consecutive-failure counter; a success resets it to 0. When the counter reaches `threshold`, the breaker becomes **open** and remembers the time it opened.
- **open**: calls are rejected. Once `t - openedAt >= cooldown`, the breaker becomes **half-open** (this happens lazily, inside whichever method is called).
- **half-open**: exactly one trial call is allowed; further `allow` calls return `false` until a result is recorded. A recorded success closes the breaker (counter 0); a recorded failure opens it again with `openedAt = t`.

Methods:
- `allow(t)` returns whether the call may proceed.
- `record(ok, t)` records a result (`ok` is a boolean) and returns the state name afterwards. Results recorded while the breaker is open are ignored.
- `state(t)` returns `"closed"`, `"open"` or `"half-open"`.""",
    constraints=["1 <= threshold <= 100", "0 <= cooldown <= 10^6", "times never go backwards"],
    hints=["Write one private `tick(t)` that moves open -> half-open when the cooldown has passed, and call it first in every method.",
           "Keep a `trialInFlight` flag for half-open; reset it whenever you leave half-open."],
    starter={"javascript": "class CircuitBreaker {\n  constructor(threshold, cooldown) {}\n  allow(t) {}\n  record(ok, t) {}\n  state(t) {}\n}\n",
             "python": "class CircuitBreaker:\n    def __init__(self, threshold, cooldown):\n        pass\n\n    def allow(self, t):\n        pass\n\n    def record(self, ok, t):\n        pass\n\n    def state(self, t):\n        pass\n"},
    solution={"javascript": r'''class CircuitBreaker {
  constructor(threshold, cooldown) {
    this.threshold = threshold; this.cooldown = cooldown;
    this.st = "closed"; this.fails = 0; this.openedAt = 0; this.trial = false;
  }
  tick(t) {
    if (this.st === "open" && t - this.openedAt >= this.cooldown) { this.st = "half-open"; this.trial = false; }
  }
  state(t) { this.tick(t); return this.st; }
  allow(t) {
    this.tick(t);
    if (this.st === "closed") return true;
    if (this.st === "half-open" && !this.trial) { this.trial = true; return true; }
    return false;
  }
  record(ok, t) {
    this.tick(t);
    if (this.st === "closed") {
      if (ok) this.fails = 0;
      else if (++this.fails >= this.threshold) { this.st = "open"; this.openedAt = t; }
    } else if (this.st === "half-open") {
      if (ok) { this.st = "closed"; this.fails = 0; } else { this.st = "open"; this.openedAt = t; }
      this.trial = false;
    }
    return this.st;
  }
}
''', "python": r'''class CircuitBreaker:
    def __init__(self, threshold, cooldown):
        self.threshold = threshold
        self.cooldown = cooldown
        self.st = "closed"
        self.fails = 0
        self.opened_at = 0
        self.trial = False

    def _tick(self, t):
        if self.st == "open" and t - self.opened_at >= self.cooldown:
            self.st = "half-open"
            self.trial = False

    def state(self, t):
        self._tick(t)
        return self.st

    def allow(self, t):
        self._tick(t)
        if self.st == "closed":
            return True
        if self.st == "half-open" and not self.trial:
            self.trial = True
            return True
        return False

    def record(self, ok, t):
        self._tick(t)
        if self.st == "closed":
            if ok:
                self.fails = 0
            else:
                self.fails += 1
                if self.fails >= self.threshold:
                    self.st = "open"
                    self.opened_at = t
        elif self.st == "half-open":
            if ok:
                self.st = "closed"
                self.fails = 0
            else:
                self.st = "open"
                self.opened_at = t
            self.trial = False
        return self.st
'''},
    tests=[
        ([["CircuitBreaker", 3, 10], ["record", False, 1], ["record", False, 2], ["record", False, 3], ["allow", 5], ["state", 12], ["allow", 13], ["allow", 13], ["record", True, 14], ["allow", 15]], True),
        ([["CircuitBreaker", 2, 5], ["record", False, 0], ["record", True, 1], ["record", False, 2], ["state", 2], ["record", False, 3], ["state", 3]], True),
        ([["CircuitBreaker", 1, 10], ["record", False, 0], ["allow", 10], ["record", False, 11], ["allow", 20], ["state", 21], ["allow", 21]], False),
        ([["CircuitBreaker", 1, 0], ["record", False, 4], ["state", 4], ["allow", 4], ["allow", 4]], False),
        ([["CircuitBreaker", 2, 100], ["record", False, 0], ["record", False, 1], ["record", True, 2], ["record", False, 3], ["state", 50], ["state", 101]], False),
        ([["CircuitBreaker", 3, 10], ["allow", 0], ["record", True, 0], ["state", 0], ["record", False, 1], ["record", False, 2], ["record", True, 3], ["record", False, 4], ["record", False, 5], ["state", 6]], False),
        ([["CircuitBreaker", 2, 10], ["record", False, 0], ["record", False, 0], ["state", 9], ["record", True, 15], ["state", 15], ["allow", 16]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 10  Retries, timeouts, backoff
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-10-backoff-schedule", lesson="micro-10", title="Capped exponential backoff with jitter", difficulty="Easy",
    kind="function", function={"javascript": "backoffSchedule", "python": "backoff_schedule"},
    params=["base", "factor", "cap", "retries", "jitters", "budget"],
    statement="""Compute the waits before each retry using **full jitter** backoff, with the random numbers passed in so the result is deterministic.

For retry `i` (0-based, at most `retries` of them):
- the ceiling is `min(cap, base * factor^i)`;
- the wait is `floor(ceiling * jitters[i])`, where each jitter is in `[0, 1]`; if `jitters` has no value for `i`, use `1`.

A retry budget (the caller's deadline) limits the total: stop as soon as adding the next wait would make the sum of waits exceed `budget`, and do not include that wait. Return the list of waits in milliseconds.""",
    constraints=["1 <= base <= 10^4", "1 <= factor <= 4", "0 <= retries <= 30", "0 <= budget <= 10^9"],
    hints=["Cap before multiplying by the jitter, otherwise the cap does not bound the wait.",
           "Stop at the first wait that does not fit the budget; later, smaller waits are not tried."],
    starter={"javascript": "function backoffSchedule(base, factor, cap, retries, jitters, budget) {\n  // your code\n  return [];\n}\n",
             "python": "def backoff_schedule(base, factor, cap, retries, jitters, budget):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function backoffSchedule(base, factor, cap, retries, jitters, budget) {
  const out = [];
  let spent = 0;
  for (let i = 0; i < retries; i++) {
    const ceiling = Math.min(cap, base * Math.pow(factor, i));
    const j = i < jitters.length ? jitters[i] : 1;
    const wait = Math.floor(ceiling * j);
    if (spent + wait > budget) break;
    spent += wait;
    out.push(wait);
  }
  return out;
}
''', "python": r'''import math


def backoff_schedule(base, factor, cap, retries, jitters, budget):
    out, spent = [], 0
    for i in range(retries):
        ceiling = min(cap, base * factor ** i)
        j = jitters[i] if i < len(jitters) else 1
        wait = math.floor(ceiling * j)
        if spent + wait > budget:
            break
        spent += wait
        out.append(wait)
    return out
'''},
    tests=[
        ([100, 2, 1000, 5, [], 100000], True),
        ([100, 2, 1000, 5, [0.5, 0.25, 1, 0.1, 0.9], 100000], True),
        ([100, 2, 1000, 6, [], 1500], False),
        ([50, 3, 2000, 0, [], 1000], False),
        ([200, 2, 300, 4, [1, 1, 0, 0.5], 10000], False),
        ([10, 1, 1000, 4, [0.33, 0.66], 1000], False),
        ([100, 2, 100000, 10, [], 0], False),
        ([1000, 2, 30000, 8, [0.3, 0.7, 0.1, 0.95, 0.5, 0.2, 0.8, 0.6], 60000], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 11  Saga pattern: orchestrator with compensations
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-11-saga-orchestrator", lesson="micro-11", title="Saga orchestrator with compensations", difficulty="Medium",
    kind="function", function={"javascript": "runSaga", "python": "run_saga"},
    params=["steps", "failAt", "compFailures"],
    statement="""An orchestrated saga runs local transactions one by one. If one fails, it undoes the completed ones by running their **compensating** actions in reverse order.

`steps` is a list of `[name, compensation]`; `compensation` is `null` for steps that need no undo (for example a read or a notification). `failAt` is the name of the step that fails, or `null` if all succeed. `compFailures` maps a compensation name to how many times it fails transiently before it succeeds (compensations must eventually succeed, so the orchestrator retries them).

Return `{"status", "log"}` where the log records, in order:
- `"do:<name>"` for each step that completes;
- `"fail:<name>"` for the failing step (it did not complete, so it is not compensated);
- then for each completed step in reverse order that has a compensation: one `"retry:<comp>"` per transient failure, then `"undo:<comp>"`.

`status` is `"committed"` if every step completed, otherwise `"compensated"`.""",
    constraints=["0 <= steps.length <= 20", "step names are unique", "0 <= compFailures values <= 5"],
    hints=["Keep a stack of completed steps; on failure, pop it.",
           "A `failAt` that names no step means the saga commits."],
    starter={"javascript": "function runSaga(steps, failAt, compFailures) {\n  // your code\n  return { status: \"committed\", log: [] };\n}\n",
             "python": "def run_saga(steps, fail_at, comp_failures):\n    # your code\n    return {\"status\": \"committed\", \"log\": []}\n"},
    solution={"javascript": r'''function runSaga(steps, failAt, compFailures) {
  const log = [], done = [];
  for (const [name, comp] of steps) {
    if (name === failAt) {
      log.push("fail:" + name);
      for (let i = done.length - 1; i >= 0; i--) {
        const c = done[i][1];
        if (c === null) continue;
        for (let k = 0; k < (compFailures[c] || 0); k++) log.push("retry:" + c);
        log.push("undo:" + c);
      }
      return { status: "compensated", log };
    }
    log.push("do:" + name);
    done.push([name, comp]);
  }
  return { status: "committed", log };
}
''', "python": r'''def run_saga(steps, fail_at, comp_failures):
    log, done = [], []
    for name, comp in steps:
        if name == fail_at:
            log.append("fail:" + name)
            for _, c in reversed(done):
                if c is None:
                    continue
                log.extend(["retry:" + c] * comp_failures.get(c, 0))
                log.append("undo:" + c)
            return {"status": "compensated", "log": log}
        log.append("do:" + name)
        done.append((name, comp))
    return {"status": "committed", "log": log}
'''},
    tests=[
        ([[["createOrder", "cancelOrder"], ["reserveStock", "releaseStock"], ["chargeCard", "refundCard"], ["shipOrder", None]], "chargeCard", {}], True),
        ([[["createOrder", "cancelOrder"], ["reserveStock", "releaseStock"], ["chargeCard", "refundCard"]], None, {}], True),
        ([[["a", "undoA"], ["b", "undoB"], ["c", "undoC"]], "c", {"undoA": 2}], False),
        ([[["a", "undoA"]], "a", {}], False),
        ([[], None, {}], False),
        ([[["a", "undoA"], ["notify", None], ["b", "undoB"], ["c", "undoC"]], "c", {"undoB": 1}], False),
        ([[["a", "undoA"], ["b", "undoB"]], "zzz", {"undoA": 3}], False),
        ([[["book", "unbook"], ["pay", "refund"], ["email", None], ["confirm", "unconfirm"]], "confirm", {"refund": 2, "unbook": 1}], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 12  Event sourcing: replay events into state
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-12-event-replay", lesson="micro-12", title="Rebuild account state from events", difficulty="Medium",
    kind="function", function={"javascript": "replay", "python": "replay"},
    params=["events", "upTo"],
    statement="""In an event-sourced system the event log is the source of truth and current state is a left fold over it. Rebuild bank accounts from their events.

Each event is `[seq, account, type, amount]`. Events may arrive out of order and may be duplicated (at-least-once delivery): apply them in increasing `seq`, and apply each `seq` only once (keep the first occurrence). If `upTo` is not `null`, ignore events with `seq > upTo` (time travel: the state as of that point).

Rules (an event that breaks a rule is skipped and does not count):
- `Opened`: creates the account with balance 0, open. Ignored if the account already exists (even if closed).
- `Deposited`: adds `amount` to an open account.
- `Withdrawn`: subtracts `amount` from an open account if the balance is at least `amount`.
- `Closed`: closes an open account whose balance is exactly 0.

Return an object mapping each account to `{"balance", "open", "version"}`, where `version` is the number of events applied to that account.""",
    constraints=["0 <= events.length <= 200", "seq values are positive integers", "amount is 0 for Opened and Closed"],
    hints=["Sort by seq (a stable sort keeps the first duplicate first), then skip seqs you have already seen.",
           "Events for an account that was never opened are skipped."],
    starter={"javascript": "function replay(events, upTo) {\n  // your code\n  return {};\n}\n",
             "python": "def replay(events, up_to):\n    # your code\n    return {}\n"},
    solution={"javascript": r'''function replay(events, upTo) {
  const sorted = events.slice().sort((a, b) => a[0] - b[0]);
  const seen = new Set(), acc = {};
  for (const [seq, id, type, amount] of sorted) {
    if (seen.has(seq) || (upTo !== null && seq > upTo)) continue;
    seen.add(seq);
    const a = acc[id];
    let applied = false;
    if (type === "Opened") { if (!a) { acc[id] = { balance: 0, open: true, version: 1 }; } continue; }
    if (!a || !a.open) continue;
    if (type === "Deposited") { a.balance += amount; applied = true; }
    else if (type === "Withdrawn") { if (a.balance >= amount) { a.balance -= amount; applied = true; } }
    else if (type === "Closed") { if (a.balance === 0) { a.open = false; applied = true; } }
    if (applied) a.version++;
  }
  return acc;
}
''', "python": r'''def replay(events, up_to):
    seen, acc = set(), {}
    for seq, aid, typ, amount in sorted(events, key=lambda e: e[0]):
        if seq in seen or (up_to is not None and seq > up_to):
            continue
        seen.add(seq)
        a = acc.get(aid)
        if typ == "Opened":
            if a is None:
                acc[aid] = {"balance": 0, "open": True, "version": 1}
            continue
        if a is None or not a["open"]:
            continue
        applied = False
        if typ == "Deposited":
            a["balance"] += amount
            applied = True
        elif typ == "Withdrawn" and a["balance"] >= amount:
            a["balance"] -= amount
            applied = True
        elif typ == "Closed" and a["balance"] == 0:
            a["open"] = False
            applied = True
        if applied:
            a["version"] += 1
    return acc
'''},
    tests=[
        ([[[1, "A", "Opened", 0], [2, "A", "Deposited", 100], [3, "A", "Withdrawn", 30]], None], True),
        ([[[3, "A", "Withdrawn", 30], [1, "A", "Opened", 0], [2, "A", "Deposited", 100], [2, "A", "Deposited", 100]], None], True),
        ([[], None], False),
        ([[[1, "A", "Opened", 0], [2, "A", "Deposited", 100], [3, "A", "Withdrawn", 30]], 2], False),
        ([[[1, "B", "Deposited", 50], [2, "B", "Opened", 0], [3, "B", "Withdrawn", 10]], None], False),
        ([[[1, "C", "Opened", 0], [2, "C", "Deposited", 5], [3, "C", "Closed", 0], [4, "C", "Withdrawn", 5], [5, "C", "Closed", 0], [6, "C", "Deposited", 9]], None], False),
        ([[[1, "D", "Opened", 0], [2, "D", "Closed", 0], [3, "D", "Opened", 0], [4, "D", "Deposited", 10]], None], False),
        ([[[10, "X", "Opened", 0], [20, "Y", "Opened", 0], [30, "X", "Deposited", 70], [40, "Y", "Deposited", 5], [50, "X", "Withdrawn", 70], [60, "Y", "Withdrawn", 6], [70, "X", "Closed", 0]], 65], False),
        ([[[1, "E", "Opened", 0], [2, "E", "Deposited", 0], [3, "E", "Withdrawn", 0]], 0], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 13  CQRS: read-model projection
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-13-cqrs-projection", lesson="micro-13", title="CQRS read model: top customers", difficulty="Medium",
    kind="function", function={"javascript": "project", "python": "project"},
    params=["events", "top"],
    statement="""In CQRS the write side emits events and a projector folds them into a denormalised read model that answers one query fast. Build the "top customers" read model from order events.

Events are lists:
- `["OrderPlaced", orderId, customer, amount]` (ignored if that order id already exists, so redelivery is idempotent);
- `["OrderAmended", orderId, newAmount]` (ignored if the order is unknown or cancelled);
- `["OrderCancelled", orderId]` (ignored if the order is unknown or already cancelled).

Return rows `[customer, activeOrders, totalAmount]` over orders that are not cancelled, only for customers with at least one active order, sorted by total descending, then customer name ascending. If `top` is not `null`, return only the first `top` rows.""",
    constraints=["0 <= events.length <= 500", "amounts are non-negative integers"],
    hints=["Keep the order table (id -> customer, amount, cancelled) as projector state, then aggregate.",
           "Sort by a compound key: (-total, customer)."],
    starter={"javascript": "function project(events, top) {\n  // your code\n  return [];\n}\n",
             "python": "def project(events, top):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function project(events, top) {
  const orders = new Map();
  for (const e of events) {
    const [type, id] = e;
    const o = orders.get(id);
    if (type === "OrderPlaced") { if (!o) orders.set(id, { customer: e[2], amount: e[3], cancelled: false }); }
    else if (type === "OrderAmended") { if (o && !o.cancelled) o.amount = e[2]; }
    else if (type === "OrderCancelled") { if (o) o.cancelled = true; }
  }
  const agg = new Map();
  for (const o of orders.values()) {
    if (o.cancelled) continue;
    const r = agg.get(o.customer) || [o.customer, 0, 0];
    r[1] += 1; r[2] += o.amount;
    agg.set(o.customer, r);
  }
  const rows = [...agg.values()].sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return top === null ? rows : rows.slice(0, top);
}
''', "python": r'''def project(events, top):
    orders = {}
    for e in events:
        typ, oid = e[0], e[1]
        o = orders.get(oid)
        if typ == "OrderPlaced":
            if o is None:
                orders[oid] = {"customer": e[2], "amount": e[3], "cancelled": False}
        elif typ == "OrderAmended":
            if o is not None and not o["cancelled"]:
                o["amount"] = e[2]
        elif typ == "OrderCancelled":
            if o is not None:
                o["cancelled"] = True
    agg = {}
    for o in orders.values():
        if o["cancelled"]:
            continue
        r = agg.setdefault(o["customer"], [o["customer"], 0, 0])
        r[1] += 1
        r[2] += o["amount"]
    rows = sorted(agg.values(), key=lambda r: (-r[2], r[0]))
    return rows if top is None else rows[:top]
'''},
    tests=[
        ([[["OrderPlaced", "o1", "ana", 50], ["OrderPlaced", "o2", "bo", 80], ["OrderPlaced", "o3", "ana", 40], ["OrderCancelled", "o2"]], None], True),
        ([[["OrderPlaced", "o1", "ana", 10], ["OrderAmended", "o1", 99], ["OrderPlaced", "o1", "ana", 10]], None], True),
        ([[], None], False),
        ([[["OrderPlaced", "o1", "cy", 30], ["OrderPlaced", "o2", "al", 30], ["OrderPlaced", "o3", "bo", 30]], 2], False),
        ([[["OrderCancelled", "ghost"], ["OrderAmended", "ghost", 5], ["OrderPlaced", "o1", "a", 1], ["OrderCancelled", "o1"], ["OrderAmended", "o1", 500]], None], False),
        ([[["OrderPlaced", "1", "x", 5], ["OrderPlaced", "2", "y", 7], ["OrderPlaced", "3", "x", 3], ["OrderAmended", "2", 1], ["OrderPlaced", "4", "z", 0]], None], False),
        ([[["OrderPlaced", "1", "x", 5], ["OrderPlaced", "2", "y", 7]], 0], False),
        ([[["OrderPlaced", "a", "m", 100], ["OrderPlaced", "b", "n", 60], ["OrderPlaced", "c", "n", 60], ["OrderCancelled", "c"], ["OrderCancelled", "c"], ["OrderPlaced", "d", "o", 100]], 5], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 14  Outbox pattern: relay with at-least-once delivery
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-14-outbox-relay", lesson="micro-14", title="Transactional outbox relay", difficulty="Hard",
    kind="class", **{"class": {"javascript": "Outbox", "python": "Outbox"}},
    statement="""The outbox pattern writes the business row and an outbox row in one local transaction; a relay later publishes unsent outbox rows to the broker and marks them sent. A crash between "publish" and "mark sent" causes a redelivery, so delivery is **at-least-once** and consumers must be idempotent.

Implement `Outbox()` with an idempotent consumer attached:
- `write(id)` inserts an unsent message (ids are unique) and returns the number of unsent messages.
- `relay(batch, crashAfter)` takes up to `batch` unsent messages, oldest first. For each one it publishes it to the consumer, then marks it sent. If `crashAfter` is a number `k`, the relay crashes right after publishing its k-th message of this call, **before** marking it sent, and stops. Returns the list of ids published in this call. (`crashAfter` is `null` for no crash; if fewer than `k` messages are relayed, no crash happens.)
- `pending()` returns the ids of unsent messages, oldest first.
- `delivered()` returns the ids the consumer has processed, each once, in first-receipt order.
- `duplicates()` returns how many deliveries the consumer dropped as duplicates.""",
    constraints=["at most 200 operations", "1 <= batch <= 100", "crashAfter is null or >= 1"],
    hints=["Keep a list of ids plus a sent flag (or a set of sent ids).",
           "The consumer is a set of processed ids plus a list for the order and a duplicate counter."],
    starter={"javascript": "class Outbox {\n  constructor() {}\n  write(id) {}\n  relay(batch, crashAfter) {}\n  pending() {}\n  delivered() {}\n  duplicates() {}\n}\n",
             "python": "class Outbox:\n    def __init__(self):\n        pass\n\n    def write(self, id):\n        pass\n\n    def relay(self, batch, crash_after):\n        pass\n\n    def pending(self):\n        pass\n\n    def delivered(self):\n        pass\n\n    def duplicates(self):\n        pass\n"},
    solution={"javascript": r'''class Outbox {
  constructor() { this.rows = []; this.sent = new Set(); this.seen = new Set(); this.order = []; this.dups = 0; }
  write(id) { this.rows.push(id); return this.pending().length; }
  consume(id) {
    if (this.seen.has(id)) { this.dups++; return; }
    this.seen.add(id); this.order.push(id);
  }
  relay(batch, crashAfter) {
    const out = [];
    for (const id of this.pending().slice(0, batch)) {
      this.consume(id);
      out.push(id);
      if (crashAfter !== null && out.length === crashAfter) break;
      this.sent.add(id);
    }
    return out;
  }
  pending() { return this.rows.filter((id) => !this.sent.has(id)); }
  delivered() { return this.order.slice(); }
  duplicates() { return this.dups; }
}
''', "python": r'''class Outbox:
    def __init__(self):
        self.rows = []
        self.sent = set()
        self.seen = set()
        self.order = []
        self.dups = 0

    def write(self, id):
        self.rows.append(id)
        return len(self.pending())

    def _consume(self, id):
        if id in self.seen:
            self.dups += 1
            return
        self.seen.add(id)
        self.order.append(id)

    def relay(self, batch, crash_after):
        out = []
        for id in self.pending()[:batch]:
            self._consume(id)
            out.append(id)
            if crash_after is not None and len(out) == crash_after:
                break
            self.sent.add(id)
        return out

    def pending(self):
        return [i for i in self.rows if i not in self.sent]

    def delivered(self):
        return list(self.order)

    def duplicates(self):
        return self.dups
'''},
    tests=[
        ([["Outbox"], ["write", "m1"], ["write", "m2"], ["write", "m3"], ["relay", 2, None], ["pending"], ["relay", 10, None], ["delivered"], ["duplicates"]], True),
        ([["Outbox"], ["write", "a"], ["write", "b"], ["relay", 5, 1], ["pending"], ["relay", 5, None], ["delivered"], ["duplicates"]], True),
        ([["Outbox"], ["relay", 3, None], ["pending"], ["delivered"], ["duplicates"]], False),
        ([["Outbox"], ["write", "x"], ["relay", 1, 2], ["pending"], ["duplicates"]], False),
        ([["Outbox"], ["write", "a"], ["write", "b"], ["write", "c"], ["relay", 3, 2], ["relay", 3, 1], ["relay", 3, 1], ["relay", 3, None], ["pending"], ["delivered"], ["duplicates"]], False),
        ([["Outbox"], ["write", "a"], ["relay", 1, None], ["write", "b"], ["write", "c"], ["relay", 1, None], ["pending"], ["delivered"]], False),
        ([["Outbox"], ["write", "p"], ["relay", 1, 1], ["relay", 1, 1], ["relay", 1, 1], ["pending"], ["duplicates"], ["relay", 1, None], ["pending"], ["delivered"]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 15  Containers: Docker layer cache
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-15-docker-layer-cache", lesson="micro-15", title="Which Docker layers rebuild?", difficulty="Easy",
    kind="function", function={"javascript": "rebuiltLayers", "python": "rebuilt_layers"},
    params=["layers", "changed", "ignore"],
    statement="""Docker caches each image layer and reuses it until something it depends on changes; once one layer is rebuilt, **every layer after it** is rebuilt too. That is why `COPY package.json` + `RUN npm ci` comes before `COPY . .`.

`layers` is a list of `[instruction, inputs]`, where `inputs` lists the build-context paths the layer copies: an exact file (`package.json`), a directory prefix ending in `/` (`src/`), or `.` for the whole context. `changed` is the list of changed files. `ignore` is the `.dockerignore`: exact files or directory prefixes ending in `/`; ignored files never invalidate anything.

Return the 0-based indices of the layers that are rebuilt, in order (an empty list when the whole build is cached).""",
    constraints=["1 <= layers.length <= 30", "0 <= changed.length <= 100"],
    hints=["First drop the ignored files from `changed`.",
           "Find the first layer whose inputs match any remaining changed file; everything from there on is rebuilt."],
    starter={"javascript": "function rebuiltLayers(layers, changed, ignore) {\n  // your code\n  return [];\n}\n",
             "python": "def rebuilt_layers(layers, changed, ignore):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function rebuiltLayers(layers, changed, ignore) {
  const hit = (rule, f) => (rule.endsWith("/") ? f.startsWith(rule) : f === rule);
  const files = changed.filter((f) => !ignore.some((r) => hit(r, f)));
  const touches = (inputs) => files.some((f) => inputs.some((p) => p === "." || hit(p, f)));
  const first = layers.findIndex(([, inputs]) => touches(inputs));
  if (first < 0) return [];
  return layers.map((_, i) => i).slice(first);
}
''', "python": r'''def rebuilt_layers(layers, changed, ignore):
    def hit(rule, f):
        return f.startswith(rule) if rule.endswith("/") else f == rule

    files = [f for f in changed if not any(hit(r, f) for r in ignore)]
    for i, (_, inputs) in enumerate(layers):
        if any(p == "." or hit(p, f) for f in files for p in inputs):
            return list(range(i, len(layers)))
    return []
'''},
    tests=[
        ([[["FROM node:20", []], ["COPY package.json package-lock.json ./", ["package.json", "package-lock.json"]], ["RUN npm ci", []], ["COPY . .", ["."]], ["RUN npm run build", []]], ["src/app.js"], []], True),
        ([[["FROM node:20", []], ["COPY package.json package-lock.json ./", ["package.json", "package-lock.json"]], ["RUN npm ci", []], ["COPY . .", ["."]], ["RUN npm run build", []]], ["package-lock.json"], []], True),
        ([[["FROM node:20", []], ["COPY . .", ["."]]], [], []], False),
        ([[["FROM node:20", []], ["COPY . .", ["."]], ["RUN make", []]], ["README.md", "docs/a.md"], ["README.md", "docs/"]], False),
        ([[["FROM python:3.12", []], ["COPY requirements.txt .", ["requirements.txt"]], ["RUN pip install -r requirements.txt", []], ["COPY app/ app/", ["app/"]], ["COPY config/ config/", ["config/"]]], ["config/prod.yaml"], []], False),
        ([[["FROM go", []], ["COPY go.mod go.sum ./", ["go.mod", "go.sum"]], ["RUN go mod download", []], ["COPY . .", ["."]]], ["go.sum", "main.go"], []], False),
        ([[["FROM x", []], ["COPY app/ app/", ["app/"]]], ["application.txt"], []], False),
        ([[["FROM x", []], ["COPY . .", ["."]]], [".git/HEAD"], [".git/"]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 16  Orchestration: Kubernetes-style scheduler
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-16-pod-scheduler", lesson="micro-16", title="Pod scheduler: fit and score", difficulty="Medium",
    kind="function", function={"javascript": "schedule", "python": "schedule"},
    params=["nodes", "pods", "strategy"],
    statement="""The Kubernetes scheduler filters nodes that can fit a pod's resource **requests**, then scores the survivors. Implement a simplified version.

`nodes` is a list of `[name, cpuMillicores, memoryMiB]` (allocatable capacity). `pods` is a list of `[name, cpu, memory]` requests, scheduled one at a time in the given order; each placed pod uses up capacity on its node.

A node fits a pod if its remaining CPU and memory are both at least the pod's requests. Among fitting nodes choose by `strategy`:
- `"first-fit"`: the first fitting node in list order.
- `"best-fit"` (bin packing): the node with the least CPU left after placement, then the least memory left, then list order.
- `"spread"` (least allocated): the node with the most CPU remaining before placement, then the most memory remaining, then list order.

Return a list with the chosen node name for each pod, or `null` when no node fits (the pod stays Pending).""",
    constraints=["1 <= nodes.length <= 20", "0 <= pods.length <= 100"],
    hints=["Keep remaining [cpu, mem] per node and compare tuples.",
           "Python tuples compare lexicographically; in JavaScript write the comparison out."],
    starter={"javascript": "function schedule(nodes, pods, strategy) {\n  // your code\n  return [];\n}\n",
             "python": "def schedule(nodes, pods, strategy):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function schedule(nodes, pods, strategy) {
  const left = nodes.map(([, c, m]) => [c, m]);
  const out = [];
  for (const [, cpu, mem] of pods) {
    let best = -1, bestKey = null;
    for (let i = 0; i < nodes.length; i++) {
      const [c, m] = left[i];
      if (c < cpu || m < mem) continue;
      let key;
      if (strategy === "first-fit") key = [0, 0];
      else if (strategy === "best-fit") key = [c - cpu, m - mem];
      else key = [-c, -m];
      if (best === -1 || key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) { best = i; bestKey = key; }
    }
    if (best === -1) { out.push(null); continue; }
    left[best][0] -= cpu; left[best][1] -= mem;
    out.push(nodes[best][0]);
  }
  return out;
}
''', "python": r'''def schedule(nodes, pods, strategy):
    left = [[c, m] for _, c, m in nodes]
    out = []
    for _, cpu, mem in pods:
        best, best_key = -1, None
        for i, (c, m) in enumerate(left):
            if c < cpu or m < mem:
                continue
            if strategy == "first-fit":
                key = (0, 0)
            elif strategy == "best-fit":
                key = (c - cpu, m - mem)
            else:
                key = (-c, -m)
            if best == -1 or key < best_key:
                best, best_key = i, key
        if best == -1:
            out.append(None)
            continue
        left[best][0] -= cpu
        left[best][1] -= mem
        out.append(nodes[best][0])
    return out
'''},
    tests=[
        ([[["n1", 2000, 4096], ["n2", 4000, 8192]], [["api", 500, 512], ["db", 1800, 4096], ["web", 300, 256]], "first-fit"], True),
        ([[["n1", 2000, 4096], ["n2", 4000, 8192]], [["api", 500, 512], ["db", 1800, 4096], ["web", 300, 256]], "spread"], True),
        ([[["n1", 2000, 4096], ["n2", 4000, 8192]], [["api", 500, 512], ["db", 1800, 4096], ["web", 300, 256]], "best-fit"], False),
        ([[["n1", 1000, 1024]], [["big", 2000, 512], ["ok", 1000, 1024], ["late", 1, 1]], "first-fit"], False),
        ([[["a", 1000, 1000], ["b", 1000, 1000]], [], "spread"], False),
        ([[["a", 1000, 1000], ["b", 1000, 1000], ["c", 1000, 1000]], [["p1", 100, 100], ["p2", 100, 100], ["p3", 100, 100], ["p4", 100, 100]], "spread"], False),
        ([[["a", 1000, 2000], ["b", 1000, 1000], ["c", 1500, 1000]], [["p1", 600, 500], ["p2", 400, 500], ["p3", 900, 900]], "best-fit"], False),
        ([[["a", 4000, 512], ["b", 1000, 8192]], [["memhog", 500, 4096], ["cpuhog", 3000, 256], ["tiny", 600, 100]], "best-fit"], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 17  Configuration and secrets: precedence resolution
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-17-config-precedence", lesson="micro-17", title="Resolve layered configuration", difficulty="Hard",
    kind="function", function={"javascript": "resolveConfig", "python": "resolve_config"},
    params=["defaults", "file", "env", "flags", "secrets"],
    statement="""Twelve-factor services read configuration from several layers. Resolve the final config with precedence **defaults < file < env < flags**.

- `defaults` defines every valid key and its type (integer, boolean or string).
- `file` maps keys to already-typed values (applied as is).
- `env` maps environment variable names to strings. Only names starting with `APP_` count; the key is the rest of the name, lower-cased, with `__` turned into `.` (so `APP_DB__HOST` is `db.host` and `APP_MAX_CONNS` is `max_conns`).
- `flags` is a list like `["--port=8080", "--debug"]`; `--key` with no `=` means `"true"`. Later flags win.

String values from env and flags are converted to the type of the default: integers must match an optional `-` and digits only; booleans must be `true` or `false` (any case); strings are taken as is. A value that cannot be converted is rejected (the lower layer's value stays) and its key is reported in `errors`. Keys that are not in `defaults` are reported in `unknown` and ignored.

Return `{"config", "sources", "unknown", "errors"}`: `config` with every key in `secrets` replaced by `"****"`, `sources` mapping each key to `"default"`, `"file"`, `"env"` or `"flag"` (the layer its value came from), and `unknown` and `errors` as sorted lists without duplicates.""",
    constraints=["defaults has 1 to 30 keys", "integer defaults are whole numbers"],
    hints=["Check for booleans before integers: in Python `isinstance(True, int)` is `True`.",
           "Write one `apply(key, value, source, fromString)` helper and call it for every layer in order."],
    starter={"javascript": "function resolveConfig(defaults, file, env, flags, secrets) {\n  // your code\n  return { config: {}, sources: {}, unknown: [], errors: [] };\n}\n",
             "python": "def resolve_config(defaults, file, env, flags, secrets):\n    # your code\n    return {\"config\": {}, \"sources\": {}, \"unknown\": [], \"errors\": []}\n"},
    solution={"javascript": r'''function resolveConfig(defaults, file, env, flags, secrets) {
  const config = { ...defaults }, sources = {};
  for (const k of Object.keys(defaults)) sources[k] = "default";
  const unknown = new Set(), errors = new Set();
  const has = (k) => Object.prototype.hasOwnProperty.call(defaults, k);
  const coerce = (k, s) => {
    const d = defaults[k];
    if (typeof d === "boolean") { const l = s.toLowerCase(); return l === "true" ? [true] : l === "false" ? [false] : null; }
    if (typeof d === "number") return /^-?\d+$/.test(s) ? [parseInt(s, 10)] : null;
    return [s];
  };
  const apply = (k, v, src, fromString) => {
    if (!has(k)) { unknown.add(k); return; }
    if (fromString) { const c = coerce(k, v); if (c === null) { errors.add(k); return; } v = c[0]; }
    config[k] = v; sources[k] = src;
  };
  for (const [k, v] of Object.entries(file)) apply(k, v, "file", false);
  for (const [name, v] of Object.entries(env)) if (name.startsWith("APP_")) apply(name.slice(4).toLowerCase().split("__").join("."), v, "env", true);
  for (const f of flags) {
    const body = f.replace(/^--/, "");
    const i = body.indexOf("=");
    apply(i < 0 ? body : body.slice(0, i), i < 0 ? "true" : body.slice(i + 1), "flag", true);
  }
  for (const k of secrets) if (has(k)) config[k] = "****";
  return { config, sources, unknown: [...unknown].sort(), errors: [...errors].sort() };
}
''', "python": r'''import re


def resolve_config(defaults, file, env, flags, secrets):
    config = dict(defaults)
    sources = {k: "default" for k in defaults}
    unknown, errors = set(), set()

    def coerce(k, s):
        d = defaults[k]
        if isinstance(d, bool):
            low = s.lower()
            return [True] if low == "true" else [False] if low == "false" else None
        if isinstance(d, (int, float)):
            return [int(s)] if re.fullmatch(r"-?\d+", s) else None
        return [s]

    def apply(k, v, src, from_string):
        if k not in defaults:
            unknown.add(k)
            return
        if from_string:
            c = coerce(k, v)
            if c is None:
                errors.add(k)
                return
            v = c[0]
        config[k] = v
        sources[k] = src

    for k, v in file.items():
        apply(k, v, "file", False)
    for name, v in env.items():
        if name.startswith("APP_"):
            apply(name[4:].lower().replace("__", "."), v, "env", True)
    for f in flags:
        body = f[2:] if f.startswith("--") else f
        if "=" in body:
            k, v = body.split("=", 1)
        else:
            k, v = body, "true"
        apply(k, v, "flag", True)
    for k in secrets:
        if k in defaults:
            config[k] = "****"
    return {"config": config, "sources": sources, "unknown": sorted(unknown), "errors": sorted(errors)}
'''},
    tests=[
        ([{"port": 8080, "debug": False, "db.host": "localhost", "db.password": ""}, {"db.host": "db.internal"}, {"APP_DB__PASSWORD": "s3cret", "APP_PORT": "9000", "HOME": "/root"}, ["--debug"], ["db.password"]], True),
        ([{"port": 80, "mode": "dev"}, {}, {}, [], []], True),
        ([{"port": 80}, {}, {"APP_PORT": "eighty"}, ["--port=81", "--port=82"], []], False),
        ([{"port": 80, "debug": False}, {"color": "red"}, {"APP_VERBOSE": "1"}, ["--nope=1", "--debug=maybe"], []], False),
        ([{"retries": 3, "tls": True}, {"retries": 5}, {"APP_TLS": "FALSE", "APP_RETRIES": "-1"}, [], ["missing.key"]], False),
        ([{"max_conns": 10, "api.key": "", "region": "eu"}, {"region": "us"}, {"APP_MAX_CONNS": "25", "app_region": "ap"}, ["--api.key=abc=def"], ["api.key"]], False),
        ([{"n": 1}, {}, {"APP_N": "1.5"}, ["--n=+2"], []], False),
        ([{"flag": False, "name": "x"}, {"flag": True}, {}, ["--flag=false", "--name=", "--name=final"], ["name"]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 18  Distributed tracing: trace tree and critical path
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-18-trace-critical-path", lesson="micro-18", title="Trace tree and critical path", difficulty="Hard",
    kind="function", function={"javascript": "analyzeTrace", "python": "analyze_trace"},
    params=["spans"],
    statement="""A trace is a tree of spans. To speed up a slow request you follow its **critical path**: the chain of spans that actually blocked the response.

Each span is `[spanId, parentId, service, start, end]` (times in ms). Exactly one span has `parentId` `null`: the root. A span whose parent id does not exist is an **orphan** (its parent was not sampled or was lost); orphans and everything below them are left out of the tree.

Return `{"root", "path", "services", "depth", "orphans"}`:
- `path`: start at the root and repeatedly move to the child that **ends last**; on a tie, the child that started earliest; on another tie, the smaller span id (string order). Stop at a span with no children. `path` lists the span ids.
- `services`: the service of each span on the path, with consecutive repeats collapsed (`["gw", "orders", "orders", "db"]` becomes `["gw", "orders", "db"]`).
- `depth`: the number of spans on the longest root-to-leaf chain of the tree (the root alone is depth 1).
- `orphans`: the sorted ids of orphan spans.

This "follow the last-finishing child" rule is the simple version of critical-path analysis. Production tools such as Jaeger also walk backwards through earlier children that ran sequentially before that child started.""",
    constraints=["1 <= spans.length <= 200", "span ids are unique strings", "start <= end"],
    hints=["Build parent -> children lists, keyed by id.",
           "Depth is a DFS from the root; orphans never get visited because their parent is not in the tree."],
    starter={"javascript": "function analyzeTrace(spans) {\n  // your code\n  return { root: null, path: [], services: [], depth: 0, orphans: [] };\n}\n",
             "python": "def analyze_trace(spans):\n    # your code\n    return {\"root\": None, \"path\": [], \"services\": [], \"depth\": 0, \"orphans\": []}\n"},
    solution={"javascript": r'''function analyzeTrace(spans) {
  const byId = new Map(spans.map((s) => [s[0], s]));
  const kids = new Map();
  let root = null;
  const orphans = [];
  for (const s of spans) {
    const [id, parent] = s;
    if (parent === null) { root = id; continue; }
    if (!byId.has(parent)) { orphans.push(id); continue; }
    if (!kids.has(parent)) kids.set(parent, []);
    kids.get(parent).push(s);
  }
  const better = (a, b) => a[4] !== b[4] ? a[4] > b[4] : a[3] !== b[3] ? a[3] < b[3] : a[0] < b[0];
  const path = [root];
  let cur = root;
  while ((kids.get(cur) || []).length) {
    let best = null;
    for (const k of kids.get(cur)) if (best === null || better(k, best)) best = k;
    cur = best[0];
    path.push(cur);
  }
  const services = [];
  for (const id of path) { const svc = byId.get(id)[2]; if (services[services.length - 1] !== svc) services.push(svc); }
  const depthOf = (id) => 1 + Math.max(0, ...(kids.get(id) || []).map((k) => depthOf(k[0])));
  return { root, path, services, depth: depthOf(root), orphans: orphans.sort() };
}
''', "python": r'''def analyze_trace(spans):
    by_id = {s[0]: s for s in spans}
    kids, orphans, root = {}, [], None
    for s in spans:
        sid, parent = s[0], s[1]
        if parent is None:
            root = sid
        elif parent not in by_id:
            orphans.append(sid)
        else:
            kids.setdefault(parent, []).append(s)
    path, cur = [root], root
    while kids.get(cur):
        best = min(kids[cur], key=lambda k: (-k[4], k[3], k[0]))
        cur = best[0]
        path.append(cur)
    services = []
    for sid in path:
        svc = by_id[sid][2]
        if not services or services[-1] != svc:
            services.append(svc)

    def depth_of(sid):
        return 1 + max((depth_of(k[0]) for k in kids.get(sid, [])), default=0)

    return {"root": root, "path": path, "services": services, "depth": depth_of(root), "orphans": sorted(orphans)}
'''},
    tests=[
        ([[["a", None, "gateway", 0, 120], ["b", "a", "orders", 5, 60], ["c", "a", "users", 5, 30], ["d", "b", "db", 10, 55], ["e", "a", "payments", 62, 118]]], True),
        ([[["r", None, "web", 0, 10]]], True),
        ([[["r", None, "gw", 0, 100], ["x", "r", "svc", 0, 50], ["y", "r", "svc", 10, 50], ["z", "zz", "lost", 0, 5]]], False),
        ([[["r", None, "gw", 0, 100], ["b", "r", "s", 0, 50], ["a", "r", "s", 0, 50]]], False),
        ([[["1", None, "gw", 0, 90], ["2", "1", "orders", 1, 89], ["3", "2", "orders", 2, 88], ["4", "3", "db", 3, 40], ["5", "3", "cache", 41, 42], ["6", "missing", "x", 0, 1], ["7", "6", "y", 0, 1]]], False),
        ([[["c", "a", "s", 1, 2], ["a", None, "s", 0, 10], ["b", "a", "t", 2, 9], ["d", "b", "u", 3, 8], ["e", "d", "v", 4, 5]]], False),
        ([[["root", None, "edge", 0, 300], ["auth", "root", "auth", 2, 20], ["cart", "root", "cart", 21, 150], ["price", "cart", "pricing", 25, 140], ["stock", "cart", "inventory", 25, 90], ["rec", "root", "recs", 21, 299]]], False),
        ([[["q", "nope", "a", 0, 1], ["p", None, "b", 0, 1], ["o", "gone", "c", 0, 1]]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 19  Centralised logging and monitoring: error-rate alert
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-19-error-rate-alert", lesson="micro-19", title="Sliding-window error-rate alert", difficulty="Medium",
    kind="function", function={"javascript": "errorRateAlerts", "python": "error_rate_alerts"},
    params=["logs", "window", "thresholdPct", "minRequests"],
    statement="""Turn centralised request logs into an alert, the way a log-based metric rule in Datadog or Loki would.

`logs` is a list of `[t, status]` (time in seconds, HTTP status), possibly out of order. Evaluate the rule at each distinct timestamp `t`, in increasing order, after all logs at `t` are counted. The window at time `t` holds the logs with `t - window < time <= t`. An error is a status of 500 or more.

The alert condition holds when the window has at least `minRequests` requests **and** `errors * 100 > thresholdPct * requests`. The alert starts resolved. Each time the condition starts holding, emit `["firing", t]`; each time it stops holding while firing, emit `["resolved", t]`. Return the list of transitions.""",
    constraints=["0 <= logs.length <= 10^4", "1 <= window <= 3600", "0 <= thresholdPct <= 100"],
    hints=["Sort by time, then keep a left pointer (or a deque) for the window and running counts.",
           "`minRequests` stops one failed request at 3 a.m. from paging anyone."],
    starter={"javascript": "function errorRateAlerts(logs, window, thresholdPct, minRequests) {\n  // your code\n  return [];\n}\n",
             "python": "def error_rate_alerts(logs, window, threshold_pct, min_requests):\n    # your code\n    return []\n"},
    solution={"javascript": r'''function errorRateAlerts(logs, window, thresholdPct, minRequests) {
  const xs = logs.slice().sort((a, b) => a[0] - b[0]);
  const out = [];
  let lo = 0, hi = 0, total = 0, errs = 0, firing = false;
  while (hi < xs.length) {
    const t = xs[hi][0];
    while (hi < xs.length && xs[hi][0] === t) { total++; if (xs[hi][1] >= 500) errs++; hi++; }
    while (xs[lo][0] <= t - window) { total--; if (xs[lo][1] >= 500) errs--; lo++; }
    const cond = total >= minRequests && errs * 100 > thresholdPct * total;
    if (cond && !firing) { out.push(["firing", t]); firing = true; }
    else if (!cond && firing) { out.push(["resolved", t]); firing = false; }
  }
  return out;
}
''', "python": r'''def error_rate_alerts(logs, window, threshold_pct, min_requests):
    xs = sorted(logs, key=lambda r: r[0])
    out = []
    lo = hi = total = errs = 0
    firing = False
    while hi < len(xs):
        t = xs[hi][0]
        while hi < len(xs) and xs[hi][0] == t:
            total += 1
            errs += xs[hi][1] >= 500
            hi += 1
        while xs[lo][0] <= t - window:
            total -= 1
            errs -= xs[lo][1] >= 500
            lo += 1
        cond = total >= min_requests and errs * 100 > threshold_pct * total
        if cond and not firing:
            out.append(["firing", t])
            firing = True
        elif not cond and firing:
            out.append(["resolved", t])
            firing = False
    return out
'''},
    tests=[
        ([[[0, 200], [1, 500], [2, 503], [3, 200], [10, 200], [11, 200]], 5, 25, 3], True),
        ([[[0, 500]], 60, 1, 5], True),
        ([[], 60, 5, 1], False),
        ([[[5, 500], [1, 200], [3, 500], [2, 200]], 10, 49, 1], False),
        ([[[0, 200], [0, 500], [1, 200], [1, 200]], 10, 50, 2], False),
        ([[[0, 500], [1, 500], [2, 200], [3, 200], [4, 200], [5, 200], [6, 200]], 3, 30, 1], False),
        ([[[0, 404], [1, 404], [2, 429], [3, 499]], 10, 0, 1], False),
        ([[[0, 500], [100, 500], [200, 200], [201, 502], [202, 502]], 50, 50, 2], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 20  CI/CD and deployment strategies: canary analysis
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="micro-20-canary-analysis", lesson="micro-20", title="Automated canary analysis", difficulty="Hard",
    kind="function", function={"javascript": "canaryDecision", "python": "canary_decision"},
    params=["steps", "weights", "minRequests", "maxErrorRatio", "maxLatencyRatio"],
    statement="""A progressive delivery controller (Argo Rollouts, Flagger, Spinnaker's Kayenta) shifts traffic to a canary in steps and compares it with the baseline at each step.

`weights` is the traffic schedule, e.g. `[5, 25, 50, 100]`; the canary starts at `weights[0]`. `steps` is a list of observations, each `[canaryReq, canaryErr, canaryP99, baseReq, baseErr, baseP99]`, evaluated in order:
- If `canaryReq < minRequests` the sample is too small: wait (stay at the same weight).
- Otherwise compute the rates. The baseline error rate is `baseErr / baseReq` (0 if `baseReq` is 0), with a floor of `0.01` so a perfect baseline does not make any single error fatal. Roll back with reason `"error-rate"` if `canaryErr / canaryReq > max(baselineRate, 0.01) * maxErrorRatio`.
- Else roll back with reason `"latency"` if `canaryP99 > baseP99 * maxLatencyRatio`.
- Else the step passes: advance to the next weight. Passing at the last weight promotes the canary.

Return `{"decision", "weight", "reason", "step"}`: on rollback, the weight at which it failed, the reason and the 0-based step index; on promote, the last weight, reason `null` and the step index; if the observations run out first, decision `"pending"` with the current weight, reason `null` and step `null`.""",
    constraints=["1 <= weights.length <= 10", "0 <= steps.length <= 50", "maxErrorRatio, maxLatencyRatio >= 1"],
    hints=["Check error rate before latency so the reason is deterministic.",
           "Keep an index into `weights`; only passing steps move it."],
    starter={"javascript": "function canaryDecision(steps, weights, minRequests, maxErrorRatio, maxLatencyRatio) {\n  // your code\n  return { decision: \"promote\", weight: 100, reason: null, step: null };\n}\n",
             "python": "def canary_decision(steps, weights, min_requests, max_error_ratio, max_latency_ratio):\n    # your code\n    return {\"decision\": \"promote\", \"weight\": 100, \"reason\": None, \"step\": None}\n"},
    solution={"javascript": r'''function canaryDecision(steps, weights, minRequests, maxErrorRatio, maxLatencyRatio) {
  let idx = 0;
  for (let i = 0; i < steps.length; i++) {
    const [cReq, cErr, cP99, bReq, bErr, bP99] = steps[i];
    if (cReq < minRequests) continue;
    const bRate = bReq > 0 ? bErr / bReq : 0;
    if (cErr / cReq > Math.max(bRate, 0.01) * maxErrorRatio) return { decision: "rollback", weight: weights[idx], reason: "error-rate", step: i };
    if (cP99 > bP99 * maxLatencyRatio) return { decision: "rollback", weight: weights[idx], reason: "latency", step: i };
    idx++;
    if (idx === weights.length) return { decision: "promote", weight: weights[weights.length - 1], reason: null, step: i };
  }
  return { decision: "pending", weight: weights[idx], reason: null, step: null };
}
''', "python": r'''def canary_decision(steps, weights, min_requests, max_error_ratio, max_latency_ratio):
    idx = 0
    for i, (c_req, c_err, c_p99, b_req, b_err, b_p99) in enumerate(steps):
        if c_req < min_requests:
            continue
        b_rate = b_err / b_req if b_req > 0 else 0
        if c_err / c_req > max(b_rate, 0.01) * max_error_ratio:
            return {"decision": "rollback", "weight": weights[idx], "reason": "error-rate", "step": i}
        if c_p99 > b_p99 * max_latency_ratio:
            return {"decision": "rollback", "weight": weights[idx], "reason": "latency", "step": i}
        idx += 1
        if idx == len(weights):
            return {"decision": "promote", "weight": weights[-1], "reason": None, "step": i}
    return {"decision": "pending", "weight": weights[idx], "reason": None, "step": None}
'''},
    tests=[
        ([[[200, 1, 120, 4000, 20, 110], [1000, 4, 115, 3000, 15, 112], [2000, 9, 118, 2000, 10, 116], [4000, 20, 119, 0, 0, 117]], [5, 25, 50, 100], 100, 2, 1.2], True),
        ([[[200, 1, 120, 4000, 20, 110], [1000, 40, 115, 3000, 15, 112]], [5, 25, 50, 100], 100, 2, 1.2], True),
        ([[[50, 0, 100, 1000, 0, 100], [80, 0, 100, 1000, 0, 100]], [10, 100], 100, 2, 1.5], False),
        ([[[500, 0, 200, 5000, 0, 100]], [10, 50, 100], 100, 2, 1.5], False),
        ([[[100, 2, 100, 1000, 0, 100]], [10, 100], 100, 2, 1.5], False),
        ([[[100, 3, 100, 1000, 0, 100]], [10, 100], 100, 2, 1.5], False),
        ([[[100, 0, 150, 1000, 0, 100], [100, 0, 151, 1000, 0, 100]], [10, 100], 100, 2, 1.5], False),
        ([[], [1, 100], 10, 2, 1.2], False),
        ([[[10, 0, 1, 10, 0, 1], [5, 5, 999, 10, 0, 1], [10, 0, 1, 10, 0, 1]], [20, 100], 10, 1, 1], False),
    ],
)


# ---------------------------------------------------------------------------------------------------------------
# Lessons
# ---------------------------------------------------------------------------------------------------------------
LESSONS = []


def place(options, answer, target):
    """Move the correct option to index `target` (others keep their order) so answer positions vary."""
    target %= len(options)
    rest = [o for i, o in enumerate(options) if i != answer]
    return rest[:target] + [options[answer]] + rest[target:], target


def lesson(title, summary, key_points, quiz, assignment):
    n = len(LESSONS)
    items = []
    for j, (q, o, a, w) in enumerate(quiz):
        opts, ans = place(o, a, (n * 3 + j * 5 + 2) % len(o))
        items.append({"q": q, "options": opts, "answer": ans, "why": w})
    LESSONS.append({"title": title, "summary": summary, "keyPoints": key_points, "quiz": items, "assignment": assignment})


def task(title, brief, deliverables, rubric, *, steps=None, minutes=None, template=None):
    a = {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}
    if steps: a["steps"] = steps
    if minutes: a["minutes"] = minutes
    if template: a["template"] = template
    return a


lesson(
    "Monolith vs microservices",
    "A monolith ships every capability as one deployable unit; microservices split the system into independently deployable services, each owning one business capability and its data. You reach for microservices when many teams block each other on one codebase and release train, or when parts of the system need very different scaling, and you pay for it with network calls, partial failure, distributed data and a lot more operational machinery. Most systems should start as a well-modularised monolith and extract services along seams that have proven stable.",
    ["Microservices are an organisational scaling tool first: independent deploys for independent teams (Conway's law).",
     "Every in-process call you replace with a network call adds latency, a failure mode and a versioned contract.",
     "A modular monolith (clear modules, no shared internals) gets most of the design benefit at a fraction of the cost.",
     "Use the strangler fig pattern: route traffic through a facade and peel capabilities off one at a time.",
     "The dependency graph between services decides deploy order and blast radius, so keep it acyclic and shallow.",
     "A distributed monolith (services that must deploy together) has all the costs and none of the benefits."],
    [("A 6-engineer startup with one product and unclear domain boundaries asks whether to start with microservices. What is the best advice?",
      ["Yes, so they never have to migrate later", "Start with a modular monolith and extract services once boundaries and team pressure are real", "Use one microservice per database table", "Use serverless functions for every endpoint"], 1,
      "Microservices pay off when team coordination is the bottleneck and boundaries are known; early on, wrong boundaries are expensive to move across the network."),
     ("Which symptom most clearly indicates a distributed monolith?",
      ["Services are written in different languages", "Each service has its own CI pipeline", "A change to one feature routinely requires coordinated releases of several services", "Services communicate over HTTP"], 2,
      "Lock-step releases mean the services are still coupled; you kept the coupling and added the network."),
     ("A request passes through 4 services in sequence, each 99.9% available. Roughly what is the best-case availability of the request?",
      ["99.6%", "99.9%", "99.99%", "96%"], 0,
      "Availabilities multiply: 0.999^4 is about 0.996. Every hop you add lowers the ceiling."),
     ("Which migration technique lets you move from a monolith to services incrementally while users keep one entry point?",
      ["Big-bang rewrite", "Shared database between old and new code forever", "Strangler fig behind a routing facade", "Two-phase commit across services"], 2,
      "The strangler fig routes some paths to new services and the rest to the monolith, shrinking it step by step with rollback at every stage.")],
    task("Plan the split of an e-commerce monolith",
         "You'll plan how to pull the first two services out of a shop monolith with the strangler fig pattern, and check the target dependency graph for deploy order, cycles and blast radius. Write everything in the answer box below: plain-text tables are fine.",
         ["A table: module, depends on, number of dependents, team; then your two picks with one sentence of evidence each",
          "The deploy order, the blast radius of `inventory`, and your verdict on the `notifications -> checkout` edge",
          "A numbered strangler plan with a rollback on every step",
          "Three costs with an example each, and why `checkout` moves last"],
         ["Dependents: catalog 1, cart 1, checkout 0, payments 1, inventory 3, shipping 0, notifications 2. Only catalog, inventory and notifications depend on nothing, so the picks are `catalog` first, then `notifications`",
          "Deploy order: catalog, inventory, cart, notifications, payments, checkout, shipping",
          "Blast radius of inventory: cart, checkout, shipping. The new edge creates the cycle notifications -> checkout -> payments -> notifications, so no deploy order would exist",
          "Every strangler step has a rollback that loses no data (for example the monolith keeps its catalog data until the new route has been stable for a while)",
          "The costs are concrete (for example `cart -> catalog` becomes a network call that can time out and an API that must stay backward compatible), and checkout moves last because it depends on three other modules"],
         minutes=35,
         steps=[
             "**Read the setup.** The monolith has seven modules owned by three teams of five: team A owns `catalog` and `cart`, team B owns `checkout` and `payments`, team C owns `inventory`, `shipping` and `notifications`. In the target state every module is its own service, with these dependencies (`a -> b` means a calls b, so b must be deployed first): `cart -> catalog`, `cart -> inventory`, `checkout -> cart`, `checkout -> payments`, `checkout -> inventory`, `payments -> notifications`, `shipping -> inventory`, `shipping -> notifications`.",
             "**Pick the first two extractions.** For each module, write what it depends on and how many modules depend on it. A good first extraction depends on nothing (so it never calls back into the monolith) and has few dependents (so few call sites change). Among the modules that depend on nothing, pick the two with the fewest dependents, the one with fewer first, with one sentence of evidence each.",
             "**Check the target graph.** Compute a deploy order for all seven services: repeatedly deploy a service whose dependencies are all deployed, taking the alphabetically smallest when several are ready. Give the blast radius of `inventory`: every service that depends on it directly or through others. Then someone proposes adding `notifications -> checkout` so emails can show order details: say whether that creates a cycle, and name it.",
             "**Write the strangler plan** for your two extractions as numbered steps. A routing facade already sits in front of the monolith. Each step is one change (for example: deploy the new service and copy its data, route `/catalog` to it, delete the old module) and names its rollback, such as \"flip the route back to the monolith\".",
             "**Name the costs and what stays.** Give three costs of the split with one concrete example each from this system: extra latency, a new way to fail, and a contract to version. Then say in one or two sentences why `checkout` should be among the last modules to leave the monolith.",
         ],
         template="""Modules
module        | depends on          | dependents | team
catalog       | (nothing)           | 1 (cart)   | A
cart          |                     |            |
checkout      |                     |            |
payments      |                     |            |
inventory     |                     |            |
shipping      |                     |            |
notifications |                     |            |

Picks:
1.
2.

Deploy order:
Blast radius of inventory:
notifications -> checkout:

Strangler plan:
1. change:                         rollback:
2.

Costs:
- latency:
- new way to fail:
- contract:
Why checkout moves last:
"""),
)

lesson(
    "Service boundaries (DDD)",
    "Domain-driven design draws service boundaries around bounded contexts: areas of the business where a term has one precise meaning and one team owns the model. Good boundaries put things that change together and talk a lot inside one service, and leave only narrow, stable contracts between services. The cue is language: when 'customer' means a billing account in one place and a shipping address in another, you are looking at two contexts.",
    ["A bounded context is a linguistic and ownership boundary; a service should not span two of them.",
     "High cohesion inside, low coupling across: measure call frequency and co-change in the monolith to find seams.",
     "Aggregates are the consistency units inside a context; one transaction should touch one aggregate.",
     "Context maps name the relationship between contexts (customer/supplier, conformist, anti-corruption layer).",
     "Split by business capability (pricing, fulfilment), not by technical layer (a 'database service', a 'UI service').",
     "Chatty services are a smell: if two services call each other on every request, they probably belong together."],
    [("Two proposed services call each other synchronously about 40 times per user request. What does this most likely mean?",
      ["They need a faster network", "They should share a database", "The boundary is wrong and they belong in one context", "They need an API gateway between them"], 2,
      "Heavy chatter is a cohesion signal: the logic is one model split in two. A shared database or gateway hides the symptom."),
     ("Which split follows DDD best?",
      ["Frontend service, backend service, database service", "Ordering, Pricing, Fulfilment, each owning its data", "One service per REST resource", "One service per developer"], 1,
      "Bounded contexts follow business capabilities with their own language and data, not technical layers or org trivia."),
     ("A legacy CRM has a messy 'Account' model that your new Billing service must read. What protects Billing's own model?",
      ["Copy the CRM schema into Billing", "An anti-corruption layer that translates CRM concepts into Billing's language", "Make Billing a conformist and use CRM types everywhere", "Let Billing query the CRM database directly"], 1,
      "An anti-corruption layer isolates your model from an upstream you cannot change, so its mess does not leak in."),
     ("Why should one transaction modify only one aggregate?",
      ["Databases cannot lock two rows", "Aggregates are the boundary within which invariants are kept consistent; cross-aggregate rules are eventually consistent", "It makes JSON smaller", "Aggregates cannot have IDs"], 1,
      "An aggregate guards its invariants atomically; rules spanning aggregates or services are enforced with events and sagas.")],
    task("Map the bounded contexts of a food-delivery app",
         "You'll find the bounded contexts in a food-delivery monolith from its call counts, show how key words change meaning between them, label the relationships between contexts and pick one aggregate per context. Write it all in the answer box below.",
         ["The groups, each with a context name",
          "A glossary: three terms, one meaning per context",
          "A context map, one labelled arrow per line",
          "One aggregate and its invariant per context"],
         ["Groups: [couriers], [menus, restaurants], [orders, promotions], [payments], [ratings]. orders and payments total 95 and couriers and orders 80, both below 100, and the payments self-calls are ignored",
          "Context names are business capabilities (catalog, ordering, delivery, payments, ratings), not technical layers such as \"database service\"",
          "Each glossary term has at least two meanings, for example `customer` is a payer with a payment method in payments, and a name and drop-off address in delivery",
          "Every arrow has one named relationship, and the external card provider sits behind an anti-corruption layer",
          "No invariant needs data from another context (\"a courier is only assigned to a paid order\" spans two contexts and fails this check)"],
         minutes=30,
         steps=[
             "**Group the modules.** The monolith has seven modules: `couriers`, `menus`, `orders`, `payments`, `promotions`, `ratings`, `restaurants`. Profiling recorded these calls (`caller -> callee: count`): menus -> restaurants 640, restaurants -> menus 90, orders -> menus 45, orders -> promotions 260, promotions -> orders 30, orders -> payments 70, payments -> orders 25, couriers -> orders 60, orders -> couriers 20, ratings -> restaurants 20, ratings -> couriers 15, payments -> payments 500. Add both directions of each pair, ignore self-calls, and call a pair coupled when its total is at least 100. Coupling is transitive. List the groups, each sorted alphabetically.",
             "**Name each group as a context** after the business capability it serves (for example \"Restaurant catalog\"), one line each.",
             "**Write a glossary** for the terms `order`, `customer` and `delivery`: for each term, one short line per context that uses it, saying what it means there. Show at least two different meanings per term.",
             "**Draw the context map** as text, one arrow per line: `downstream -> upstream: relationship`, using your context names. Use one of the lesson's relationships: customer/supplier, conformist, or anti-corruption layer. Cover at least: ordering reads menus, ordering asks payments to charge, couriers read orders, ratings read restaurants, and payments calls an external card provider whose API you cannot change.",
             "**Pick one aggregate per context**: its root entity and one invariant it protects, for example \"Order: the total always equals the sum of its lines\". The invariant must be checkable inside that one aggregate, in one transaction.",
         ],
         template="""Groups (threshold 100)
1.                          context:
2.

Glossary
term      | context         | meaning
order     |                 |
order     |                 |
customer  |                 |
delivery  |                 |

Context map (downstream -> upstream: relationship)
-

Aggregates
context         | aggregate root | invariant
"""),
)

lesson(
    "Database per service",
    "Each service owns its data and is the only one allowed to read or write its tables; others go through its API or consume its events. This keeps schemas free to evolve and failures contained, but it ends cross-service joins and ACID transactions, so you trade them for API composition, replicated read models and eventual consistency. A shared table between services is the most common way a microservice architecture quietly becomes a distributed monolith.",
    ["Private data: another service may not query your tables, even read-only.",
     "Owning data means owning its schema migrations; nobody else breaks when you change them.",
     "Cross-service queries use API composition or a read model built from events, not joins.",
     "Shared write access (two writers to one table) is the worst coupling; fix it first.",
     "Polyglot persistence becomes possible: pick the store per service (Postgres, Redis, Elasticsearch).",
     "Reference data that many services need is published as events and cached locally."],
    [("Orders and Billing both write to the same `customers` table. Why is this the most urgent coupling to remove?",
      ["It uses more disk", "Neither service can change the schema or rely on invariants without coordinating with the other", "Postgres forbids two writers", "It slows reads"], 1,
      "With two writers there is no single owner of the invariants or schema, so every change needs a cross-team release."),
     ("A report needs orders joined with customer names across two services. Which approach preserves database-per-service?",
      ["Grant the reporting job read access to both databases", "Build a read model from Order and Customer events", "Move both tables into one shared schema", "Use a cross-database foreign key"], 1,
      "A projection fed by events gives you the join without reaching into another service's private storage."),
     ("What do you give up by splitting the database?",
      ["Indexes", "Single ACID transactions and joins across the split data", "Backups", "The ability to use SQL"], 1,
      "Each database is still ACID locally; what disappears is atomicity and joins across services, replaced by sagas and composition."),
     ("A service only reads another team's `products` table, never writes. Is that acceptable?",
      ["Yes, reads never cause coupling", "Only on weekends", "No: the reader now depends on the owner's private schema and breaks when it changes", "Yes, if it uses a view"], 2,
      "Read access still couples you to the schema; the owner can no longer refactor freely. Expose an API or publish events instead.")],
    task("Untangle a shared database",
         "Five services share one Postgres database. You'll classify the shared tables from a query log, give each one owner, decide how everyone else gets the data, and order a migration that never loses or doubles a write. Write your answers in the answer box below.",
         ["A classification table: table, services, kind",
          "An ownership table: table, owner, reason",
          "One access-pattern line per non-owner and table",
          "A numbered migration with a safety note per step"],
         ["Shared tables: currencies (billing, orders) read-only; customers (billing, crm, orders) write-write; invoices (billing, reporting) read-write; orders (billing, orders, reporting, shipping) read-write. shipments is not shared",
          "Every shared table has exactly one owner: customers -> crm, invoices -> billing, orders -> orders, and currencies has one named maintainer",
          "billing stops writing customers and calls crm's API instead; reporting reads an event-fed copy instead of querying orders and invoices",
          "The migration starts with customers and ends with currencies",
          "Direct access is revoked only after every non-owner has moved, and no step lets two paths write the same row at once"],
         minutes=30,
         steps=[
             "**Read the query log.** `r` means read and `w` means write; a service that both reads and writes a table counts as a writer. orders: orders w, customers r, currencies r. billing: invoices w, customers w, orders r, currencies r. crm: customers w. shipping: shipments w, orders r. reporting: orders r, invoices r.",
             "**Classify every table used by two or more services** as write-write (two or more writers), read-write (exactly one writer) or read-only (no writer), and list the services touching it, sorted. Leave out tables that only one service uses.",
             "**Choose one owner per shared table**, with one sentence of reason each. The single writer owns a read-write table. For a write-write table, the owner is the service whose business capability the table describes. For a read-only table, name the service that should maintain that reference data.",
             "**Pick an access pattern for every non-owner**: an API call to the owner (fresh data, low volume), an event-fed local copy (a read model, or reference data cached locally), or merging the two services (only if they are chatty). A service that loses write access sends a command to the owner's API instead. One line per non-owner and table.",
             "**Order the migration** as numbered steps: write-write tables first, then read-write, then read-only. For each table: name the owner, add the API or event feed, backfill any copy, move the non-owners over one at a time, then revoke their direct access. Next to each step, say why it cannot lose or double a write.",
         ],
         template="""Classification
table       | services                 | kind
customers   |                          |

Owners
table       | owner    | reason

Access for non-owners
service -> table: pattern

Migration
1.                                   safe because:
"""),
)

lesson(
    "Synchronous communication",
    "In synchronous communication (REST, gRPC) the caller sends a request and waits for the response, which is simple to reason about and right for queries a user is waiting on. The cost is temporal coupling: the caller is only as available and as fast as everything it calls, and a slow dependency ties up its threads. Keep sync chains short, put deadlines on every call and prefer fan-out in parallel over long sequential chains.",
    ["Availability multiplies along a chain; latency adds across sequential calls and takes the max across parallel ones.",
     "Tail latency dominates fan-out: calling 100 backends means you almost always wait for someone's p99.",
     "gRPC uses HTTP/2 and Protobuf: compact, typed contracts, streaming, and deadlines propagated across hops.",
     "Every call needs a timeout shorter than the caller's own deadline, or slow dependencies exhaust thread pools.",
     "Version contracts and keep changes backward compatible (add fields, never repurpose them).",
     "Use sync for queries the user is waiting on; use async for work that can happen later."],
    [("A page calls 3 services in parallel (40, 70, 55 ms) and then one more (20 ms). What is the request latency, ignoring overhead?",
      ["185 ms", "90 ms", "70 ms", "60 ms"], 1,
      "Parallel calls cost the slowest one (70 ms), then the sequential call adds 20 ms."),
     ("Why does fan-out to many backends make tail latency worse?",
      ["Parallel calls use more CPU", "The more backends you wait for, the more likely at least one hits its slow tail", "HTTP/2 forbids parallel calls", "Responses must be merged"], 1,
      "If each backend is slow 1% of the time, waiting for 100 of them means you are slow about 63% of the time."),
     ("Which property of gRPC is most useful for call chains?",
      ["Human-readable payloads", "Deadline propagation, so downstream calls know how much time is left", "It works without a network", "It requires no schema"], 1,
      "Deadlines flow with the request, so a service does not keep working on a request its caller has already abandoned."),
     ("Which change to a REST response is backward compatible?",
      ["Renaming a field", "Changing a field from string to number", "Adding a new optional field", "Removing an unused field"], 2,
      "Tolerant readers ignore unknown fields, so adding is safe; renames, type changes and removals break existing clients.")],
    task("Set the latency and availability budget for checkout",
         "You'll compute the end-to-end availability and p99 latency of a synchronous checkout, find the smallest set of changes that meets the goal, and give every call a timeout. Write your numbers in the answer box below, with availability as a percentage to two decimals.",
         ["Today's availability and latency, with the working",
          "A table of the seven cases: changes, availability, latency, meets goal (yes or no)",
          "The chosen design, and one sentence on why payments stays synchronous",
          "A timeout per remaining call, and their sum"],
         ["Today: 99.15% and 620 ms",
          "A: 99.15%, 500 ms. B: 99.65%, 530 ms. C: 99.24%, 475 ms. A+B: 99.65%, 410 ms. A+C: 99.24%, 470 ms. B+C: 99.74%, 385 ms. A+B+C: 99.74%, 380 ms",
          "Only B+C and A+B+C meet both goals, so the smallest design is B+C (A+B misses the latency goal by 10 ms)",
          "Payments stays synchronous because the user waits to know whether the charge worked",
          "Every timeout is at least its call's p99 and they add up to 400 ms or less (for example cart 65, price cache 10, inventory 125, payments 200)"],
         minutes=30,
         steps=[
             "**Read the setup.** Today checkout calls five services one after another, each given as availability and p99 latency: cart 99.95%, 60 ms; pricing 99.9%, 150 ms; inventory 99.9%, 120 ms; payments 99.9%, 200 ms; email 99.5%, 90 ms. The goal is an availability of at least 99.6% and a p99 of at most 400 ms.",
             "**Compute today's numbers.** Availability is the product of every call's availability, parallel calls included. Latency adds across stages that run one after another; a stage of parallel calls costs its slowest call. Adding p99s gives a safe upper bound: use it as the estimate.",
             "**Evaluate three changes**, alone and in every combination (seven cases). A: run pricing and inventory in parallel. B: send the email asynchronously from an event, so it leaves the request. C: read prices from a local cache fed by price events, which acts like a call with 99.99% and 5 ms. For each case give availability, latency and whether both goals are met.",
             "**Pick the design**: the combination with the fewest changes that meets both goals. In one sentence, say why payments cannot go asynchronous like the email.",
             "**Set a timeout on every call left in the request.** Each timeout must be at least that call's p99, and the timeouts along the request must add up to at most 400 ms so checkout can still answer within its own deadline.",
         ],
         template="""Today
availability = 0.9995 x 0.999 x 0.999 x 0.999 x 0.995 =
latency      = 60 + 150 + 120 + 200 + 90 =

case   | availability | latency | meets goal
A      |              |         |
B      |              |         |
C      |              |         |
A+B    |              |         |
A+C    |              |         |
B+C    |              |         |
A+B+C  |              |         |

Chosen design:
Why payments stays synchronous:

Timeouts
call        | p99    | timeout
"""),
)

lesson(
    "Asynchronous communication",
    "With asynchronous messaging, a service publishes a message to a broker (Kafka, RabbitMQ, SQS) and moves on; consumers process it when they can. This removes temporal coupling, absorbs load spikes in a queue and lets new consumers subscribe without changing the producer. The price is eventual consistency, harder debugging, and delivery semantics you must design for: duplicates, reordering and poison messages.",
    ["Queues (point-to-point) spread work across competing consumers; topics (pub/sub) give every subscriber its own copy.",
     "Events state facts in the past tense (OrderPlaced); commands ask someone to act (ChargeCard).",
     "Most brokers give at-least-once delivery, so consumers must be idempotent.",
     "Ordering is per partition or key at best; pick the partition key that needs ordering (e.g. orderId).",
     "Dead-letter queues hold messages that keep failing, so one poison message does not block the rest.",
     "Back-pressure: consumer lag is your key metric; a growing lag means you need more consumers or less work."],
    [("Billing, analytics and email all need to know when an order is placed. Which design keeps the Order service unaware of them?",
      ["Order calls each one over REST", "Order publishes an OrderPlaced event to a topic each one subscribes to", "Each service polls the orders table", "Order writes into their databases"], 1,
      "Pub/sub decouples the producer from its consumers; new consumers subscribe without any change to Order."),
     ("A consumer receives the same PaymentCaptured message twice. What should it do?",
      ["Crash so an operator notices", "Process it twice", "Detect the duplicate (by message id or business key) and skip it", "Send it back to the producer"], 2,
      "At-least-once delivery makes duplicates normal; idempotent handling is the consumer's job."),
     ("You need all events of one order processed in order, but different orders can be parallel. In Kafka you would:",
      ["Use a single partition for everything", "Partition by orderId", "Partition randomly", "Disable consumer groups"], 1,
      "Kafka orders messages within a partition; keying by orderId keeps one order's events together while spreading load."),
     ("One malformed message makes the consumer throw on every retry, and the queue stops moving. What is the standard fix?",
      ["Increase the retry count forever", "Restart the broker", "After N attempts, move it to a dead-letter queue and alert", "Delete the topic"], 2,
      "A DLQ isolates poison messages so healthy traffic keeps flowing while someone investigates.")],
    task("Turn a synchronous order flow into events",
         "Today Order calls Billing, Inventory, Email and Analytics synchronously, so an email outage fails checkouts. You'll redesign the flow with events, work out which subscribers receive which topics, and make every consumer safe against duplicates. Write it all in the answer box below.",
         ["One line per call: sync or async, with the reason",
          "An event catalogue table",
          "The subscribers for each of the four topics",
          "One idempotency line per consumer, and the dead-letter policy",
          "The numbered flow"],
         ["Email and Analytics are async, so an email outage can no longer fail a checkout; anything kept synchronous has a reason the user must wait for it",
          "Event names are past tense, command names are imperative, and the partition key is the order ID",
          "orders.placed: analytics, billing, email, inventory. orders.eu.paid: analytics, email. orders: analytics. users.signup: analytics",
          "Every consumer stores the message IDs it has processed and skips a repeat, so message 7 has its effect once",
          "A poison message goes to the dead-letter queue after a fixed number of attempts (for example 3) and raises an alert, and the flow marks which steps run after the confirmation"],
         minutes=30,
         steps=[
             "**Decide sync or async** for each of the four calls, one line each with a reason. Keep a call synchronous only if the user must wait for its answer before the order is confirmed; everything else reacts to an event.",
             "**Write the event catalogue**: one row per message with name, kind (event or command), producer, consumers, partition key and payload fields. Events are past-tense facts (`OrderPlaced`); commands are imperative requests (`ChargeCard`). Choose the key so all messages about one order stay in order.",
             "**Work out the routing.** Topics are dot-separated. Subscriptions: billing `orders.placed`, inventory `orders.placed`, email `orders.*`, analytics `*`. `orders.*` matches any topic that starts with `orders.`, at any depth; `*` matches everything. For each published topic, `orders.placed`, `orders.eu.paid`, `orders` and `users.signup`, list the subscribers that get a copy, sorted.",
             "**Make each consumer idempotent.** For each consumer, say which ID it remembers and what it does when that ID arrives again, for example when Billing receives message 7 a second time after a redelivery.",
             "**Set the dead-letter policy**: after how many failed attempts a message moves to the dead-letter queue, what alert fires, and one example of a poison message in this flow.",
             "**Write the new flow** as a numbered sequence from the user's click to the email being sent, and mark the steps that happen after the user already sees the confirmation.",
         ],
         template="""Sync or async
Billing:
Inventory:
Email:
Analytics:

Event catalogue
name          | kind  | producer | consumers | key | payload
OrderPlaced   | event | Order    |           |     |

Routing
orders.placed  ->
orders.eu.paid ->
orders         ->
users.signup   ->

Idempotency
Dead-letter policy:

Flow
1.
"""),
)

lesson(
    "API gateway",
    "An API gateway is the single entry point that sits between clients and services: it routes requests, terminates TLS, authenticates, rate-limits, and can aggregate several backend calls into one response. It keeps clients ignorant of how the backend is split and moves cross-cutting concerns out of every service. Keep business logic out of it, or it turns into a new monolith; a Backend-for-Frontend gives each client type its own thin gateway.",
    ["Routing maps public paths and methods to internal services; clients never see service addresses.",
     "Cross-cutting concerns live here: authentication, rate limiting, request IDs, CORS, TLS.",
     "Aggregation turns N client round trips into one, which matters on mobile networks.",
     "Degrade gracefully: return partial content when an optional backend is down instead of failing the page.",
     "Backend-for-Frontend (BFF): one gateway per client type so mobile and web can evolve separately.",
     "The gateway is on every request path, so it must be highly available and horizontally scaled."],
    [("A mobile app makes 6 calls to render the home screen and is slow on 3G. What helps most?",
      ["A bigger database", "An aggregation endpoint (or BFF) in the gateway that fans out server-side and returns one response", "Switching to XML", "Client-side retries"], 1,
      "Server-side fan-out swaps six high-latency mobile round trips for one, plus fast calls inside the data centre."),
     ("Which responsibility does NOT belong in an API gateway?",
      ["TLS termination", "Rate limiting", "Calculating order discounts", "Request routing"], 2,
      "Discount rules are domain logic; put them in the gateway and every pricing change becomes a gateway deploy."),
     ("A request matches the path /users/:id but uses DELETE, which no route allows. What should the gateway return?",
      ["404 Not Found", "405 Method Not Allowed", "500 Internal Server Error", "200 with an empty body"], 1,
      "The resource exists but the method is not supported: 405, ideally with an Allow header."),
     ("The recommendations backend is down while users load a product page. What is the best gateway behaviour?",
      ["Fail the whole page with 503", "Return the product data without recommendations and mark the response as partial", "Retry recommendations forever", "Redirect to the home page"], 1,
      "Optional data should degrade gracefully; only fail when the essential backends are down.")],
    task("Design the gateway for a banking app",
         "A bank's web, iOS and partner-API clients talk to accounts, transactions, cards and notifications services. You'll predict what the gateway returns for a set of requests, then decide what belongs in the gateway, whether to use BFFs, and how the home screen degrades. Write it all in the answer box below.",
         ["A table: request, status, params, missing",
          "One line per concern saying where it lives",
          "The BFF decision in two or three sentences",
          "A degradation table: backend, essential or optional, response when down"],
         ["(1) 200, id 42. (2) 405. (3) 200, cardId 9. (4) 404. (5) 206, userId 7, missing notifications. (6) 503, missing accounts, cards, notifications",
          "The daily transfer limit is business logic and lives in a service (accounts or transactions); TLS, authentication, rate limits, request IDs and CORS live in the gateway",
          "Partner traffic has its own rate limit, separate from first-party clients",
          "The home screen marks accounts essential and notifications optional, and returns partial content when only optional data is missing"],
         minutes=30,
         steps=[
             "**Read the route table.** Each route is a method, a path pattern and its backend services; a segment starting with `:` captures a parameter. `GET /home/:userId`: accounts, cards, notifications. `GET /accounts/:id`: accounts. `GET /accounts/:id/transactions`: transactions. `GET /cards/:cardId`: cards. `POST /cards/:cardId/freeze`: cards.",
             "**Predict each response.** Drop the query string and ignore empty segments (so a trailing `/` does not matter); the first matching route wins. No route with that path: 404. The path matches but only with another method: 405. A matched route returns 200 if every backend answers, 206 listing the missing ones if some are down, and 503 if all are down. Requests: (1) `GET /accounts/42/transactions?page=2`, (2) `DELETE /cards/9`, (3) `GET /cards/9/`, (4) `GET /loans/1`, (5) `GET /home/7` with notifications down, (6) `GET /home/7` with all three backends down. Give status, params and missing services.",
             "**Place each concern** in the gateway or in a service, one line each: TLS termination, authentication, rate limiting, request IDs, CORS, and the rule \"a customer may transfer at most 5,000 a day\". Say how partner traffic is rate-limited.",
             "**Decide on BFFs.** In two or three sentences, say whether web, iOS and partners get separate gateways, and why.",
             "**Write the degradation table** for `GET /home/:userId`: mark each backend essential or optional, and say what the response looks like when it is down. This refines the simple rule from step 2: only an essential backend being down should fail the screen.",
         ],
         template="""Responses
#  | request                              | status | params | missing
1  | GET /accounts/42/transactions?page=2 |        |        |
2  | DELETE /cards/9                      |        |        |
3  | GET /cards/9/                        |        |        |
4  | GET /loans/1                         |        |        |
5  | GET /home/7 (notifications down)     |        |        |
6  | GET /home/7 (all down)               |        |        |

Concerns
TLS termination:
...

BFFs:

Home screen degradation
backend        | essential/optional | response when down
accounts       |                    |
cards          |                    |
notifications  |                    |
"""),
)

lesson(
    "Service discovery",
    "Instances of services come and go as they scale, crash and redeploy, so callers cannot hard-code addresses. A service registry keeps the live list: instances register, renew a lease with heartbeats, and expire if they stop. Clients look instances up themselves (client-side discovery, e.g. Eureka) or call a stable name that a load balancer or DNS resolves (server-side discovery, e.g. Kubernetes Services).",
    ["Registry = the source of truth for which instances are alive right now.",
     "Heartbeats plus a TTL turn a crashed instance into an expired entry without anyone deregistering it.",
     "Graceful shutdown should deregister first, so no new traffic arrives while in-flight requests finish.",
     "Client-side discovery: the client picks an instance (smart client); server-side: a proxy or DNS does it.",
     "In Kubernetes, a Service gives a stable virtual IP and DNS name, and Endpoints track ready pods.",
     "Health checks should test readiness to serve, not just that the process is running."],
    [("An instance crashes without deregistering. With a 30 s TTL and 10 s heartbeats, when do callers stop seeing it?",
      ["Immediately", "Within about 30 seconds of its last heartbeat", "Never", "After the next deploy"], 1,
      "The lease expires once no heartbeat arrives for a TTL; that delay is the window in which calls can still hit the dead instance."),
     ("What is the main difference between client-side and server-side discovery?",
      ["Client-side uses UDP", "In client-side discovery the caller queries the registry and picks an instance; in server-side a proxy or DNS does it", "Server-side discovery has no registry", "Client-side discovery is only for databases"], 1,
      "Client-side moves logic (and libraries) into every caller; server-side hides it behind a stable address."),
     ("Why lower the TTL from 90 s to 15 s, and what does it cost?",
      ["Faster removal of dead instances at the cost of more heartbeat traffic and more false expiries during GC pauses", "It saves memory", "It makes DNS faster", "There is no cost"], 0,
      "Shorter leases detect failure sooner but need more frequent heartbeats and are less tolerant of brief pauses."),
     ("In Kubernetes, how does a pod in the `shop` namespace usually find the `payments` service?",
      ["Hard-coded pod IP", "A DNS name such as payments.shop.svc.cluster.local backed by a Service", "Multicast", "Reading etcd directly"], 1,
      "Kubernetes Services provide stable DNS and virtual IPs; kube-proxy or the CNI routes to ready endpoints.")],
    task("Write the discovery runbook for a zombie instance",
         "After deploys, 1 in 10 requests to the inventory service fail for a while, because an old instance stays in the registry after its process has stopped. You'll trace the registry by hand to measure that window, then write the safe shutdown order, the runbook and your lease settings. Write it all in the answer box below.",
         ["The last second `inv-1` is returned and the first second it is gone",
          "The failing share, with one sentence of reason",
          "A numbered shutdown timeline",
          "A runbook in three parts: confirm, mitigate, fix",
          "A two-row settings comparison and your pick"],
         ["The last heartbeat is at 30, so `inv-1` is still returned at 59 and gone at 60 (60 - 30 = 30, which is not less than 30): 22 seconds of calls to a dead instance",
          "1 of 10 returned instances is dead, so about 10% of requests fail, which matches the reports",
          "The instance deregisters before it stops accepting requests, then drains, then exits",
          "The permanent fix (deregister in a pre-stop hook, and readiness that only passes when the instance can serve) prevents the next incident, not just this one",
          "With 15 s / 5 s the last heartbeat is at 35 and `inv-1` is gone at 50; heartbeats double from 60 to 120 per minute, and a long garbage-collection pause can expire a healthy instance"],
         minutes=30,
         steps=[
             "**Trace the zombie.** The registry uses a 30 s TTL: an instance last seen at time `s` is alive at time `t` while `t - s < 30`. Instance `inv-1` registers at t = 0 and sends a heartbeat every 10 s (at 10, 20 and 30). At t = 38 the deploy kills its process without deregistering. Give the last whole second at which a lookup still returns `inv-1`, and the first second at which it is gone.",
             "**Explain the 1 in 10.** The service runs 10 instances, and callers spread requests evenly over whatever the registry returns. Say what share of requests fail during the window, and why.",
             "**Write the safe shutdown timeline** for one instance in a rolling deploy as numbered events: register, report ready, deregister, drain in-flight requests, exit. For each, say what callers see.",
             "**Write the runbook** in three parts: how to confirm the cause (compare what the registry returns with the instances that are really serving), the immediate mitigation, and the permanent fix. Name the dashboard or command you check in each part.",
             "**Choose the lease settings.** Compare a 30 s TTL with 10 s heartbeats against a 15 s TTL with 5 s heartbeats: for each, redo the step 1 trace (heartbeats every interval, process killed at t = 38) and count the heartbeats per minute for all 10 instances. Pick one and state the trade-off in one sentence.",
         ],
         template="""Trace (TTL 30 s, heartbeat 10 s, killed at 38)
last heartbeat at:
last second returned:
first second gone:

Failing share:

Shutdown timeline
1. register:
2.

Runbook
Confirm:
Mitigate:
Fix:

Settings
TTL / heartbeat | gone at | heartbeats per minute (10 instances)
30 s / 10 s     |         |
15 s / 5 s      |         |
Pick:
"""),
)

lesson(
    "Load balancing",
    "A load balancer spreads requests over healthy instances so none is overloaded and failed ones receive no traffic. Layer 4 balancers route TCP connections; layer 7 balancers see HTTP and can route by path, header or cookie. The algorithm matters: round robin is simple, weighted variants support canaries and mixed hardware, and least-connections or power-of-two-choices adapt to uneven request cost.",
    ["L4 balances connections (fast, protocol-agnostic); L7 balances requests (routing, retries, header rules).",
     "Weighted round robin sends traffic in proportion to weights; the smooth variant avoids bursts to one node.",
     "Least connections and power of two choices react to slow instances better than round robin.",
     "Health checks remove failing instances; outlier detection ejects those that return errors.",
     "HTTP/2 and gRPC multiplex many requests on one connection, so L4 balancing can pin all load on one pod.",
     "Sticky sessions trade even load for locality; prefer stateless services and shared session stores."],
    [("A gRPC client keeps one HTTP/2 connection open; behind an L4 balancer one pod gets all of its traffic. Why?",
      ["gRPC disables load balancing", "L4 balances connections, and all requests ride on one long-lived connection", "HTTP/2 needs sticky sessions", "The pod is too fast"], 1,
      "Connection-level balancing cannot spread requests multiplexed on one connection; use an L7 proxy or client-side balancing."),
     ("Servers A, B, C have weights 5, 1, 1. Which sequence does smooth weighted round robin produce for 7 requests?",
      ["A A A A A B C", "A A B A C A A", "A B C A B C A", "B C A A A A A"], 1,
      "Smooth WRR interleaves the light servers between the heavy one's picks while keeping the 5:1:1 ratio."),
     ("Some requests take 10 ms and others 2 s. Which algorithm copes best?",
      ["Plain round robin", "Random", "Least outstanding requests / power of two choices", "Hash by client IP"], 2,
      "Adaptive algorithms look at current load; round robin assumes all requests cost the same."),
     ("What does setting a server's weight to 0 typically achieve?",
      ["It gets the most traffic", "It is drained: no new requests, while existing ones can finish", "It is deleted", "It becomes the health checker"], 1,
      "Weight 0 is a standard way to drain an instance before maintenance or to stop a canary.")],
    task("Pick and tune a load-balancing strategy",
         "Your search service runs 12 pods on mixed hardware and receives gRPC traffic with very uneven query cost, and p99 spikes whenever one pod pauses for garbage collection. You'll set capacity-based weights, run smooth weighted round robin by hand, and choose the layer, algorithm and checks. Write it all in the answer box below.",
         ["The layer choice in two sentences",
          "Total capacity, and per-pod load and utilisation at 3,000 requests per second",
          "A trace table for 5 requests",
          "The algorithm choice and what happens to a paused pod",
          "Health-check and outlier settings, and the experiment plan"],
         ["Layer 7 (or client-side balancing): a layer 4 balancer would pin every request on a connection to one pod",
          "Capacity 4,000 requests per second; at 3,000 a large pod gets 300 (75%) and a small pod 150 (75%)",
          "Picks: L1, L2, S1, L1, L2, and every score is back to 0 after request 5",
          "The algorithm reacts to current load (least connections or two choices), so a paused pod whose requests pile up gets fewer new ones",
          "Success is judged on p99 latency before and after, not only on the average"],
         minutes=35,
         steps=[
             "**Choose the balancing layer**, layer 4 or layer 7, in two sentences. Remember that gRPC sends many requests over one long-lived HTTP/2 connection.",
             "**Set the weights.** The 8 large pods each handle 400 requests per second and the 4 small pods 200, so use weight 2 for large and 1 for small. Give the total capacity, and the load and utilisation of one large and one small pod when the service gets 3,000 requests per second.",
             "**Run smooth weighted round robin** by hand on three pods: `L1` weight 2, `L2` weight 2, `S1` weight 1, every score starting at 0. For each request, add each pod's weight to its score, pick the highest score (the earliest in the list on a tie), then subtract the total weight, 5, from the winner. Write one row per request for 5 requests: scores after adding, pick, scores after subtracting.",
             "**Choose the algorithm** for uneven query cost: weighted round robin, least connections or power of two choices. In two or three sentences, say what your choice does with a pod that is paused for garbage collection.",
             "**Set health checks and outlier detection** with numbers: the check path, interval and failures before removal; and how many consecutive errors eject a pod, for how long, and the most pods that may be ejected at once.",
             "**Plan the experiment**: how you roll the change out (for example one change at a time, with weight 0 to drain a pod) and the metrics that prove success, including the latency percentile you compare.",
         ],
         template="""Layer:

Weights
total capacity:
at 3,000 rps: large pod =      (  %)   small pod =      (  %)

Smooth weighted round robin (L1=2, L2=2, S1=1, total 5)
req | after adding (L1, L2, S1) | pick | after subtracting (L1, L2, S1)
1   | 2, 2, 1                   | L1   | -3, 2, 1
2   |                           |      |
3   |                           |      |
4   |                           |      |
5   |                           |      |

Algorithm:
Health checks:
Outlier detection:
Experiment:
"""),
)

lesson(
    "Circuit breaker",
    "A circuit breaker wraps calls to a dependency and stops calling it after repeated failures, failing fast instead of piling up timeouts. After a cooldown it lets one trial call through (half-open); success closes the circuit, failure opens it again. It protects both the caller's resources and the struggling dependency, and pairs with a fallback such as cached data or a degraded response.",
    ["Closed: calls flow, failures are counted. Open: calls fail immediately. Half-open: a limited trial decides.",
     "Failing fast frees threads and connections that would otherwise wait on timeouts (cascading failure).",
     "Trip on a failure rate or consecutive failures over a minimum number of calls, not on a single error.",
     "Always pair the breaker with a fallback and with metrics and alerts on state changes.",
     "Bulkheads (separate pools per dependency) complement breakers by limiting how much one dependency can consume.",
     "Libraries: Resilience4j, Polly, Envoy outlier detection, Istio connection pools."],
    [("Why is failing fast better than waiting for a 5-second timeout when a dependency is down?",
      ["It hides the outage", "Waiting ties up threads and connections, which can exhaust the caller and cascade the outage", "Timeouts are not allowed in HTTP", "It is cheaper for the network"], 1,
      "Blocked threads are the mechanism of cascading failure; an open breaker returns immediately and keeps the caller healthy."),
     ("In the half-open state, what should happen?",
      ["All traffic resumes", "A limited number of trial calls are allowed; their result closes or reopens the circuit", "The breaker resets every minute", "Only retries are allowed"], 1,
      "Half-open probes recovery carefully so a still-broken dependency is not flooded again."),
     ("A breaker trips after 1 failure out of 2 calls in a quiet period. What is the likely misconfiguration?",
      ["Cooldown too long", "No minimum number of calls before computing the failure rate", "Threshold too high", "Too many trial calls"], 1,
      "Without a minimum volume, a 50% failure rate from two calls trips the circuit on noise."),
     ("Which fallback is appropriate when the recommendations service circuit is open?",
      ["Throw a 500 to the user", "Serve popular items from a cache", "Retry immediately in a loop", "Call recommendations through a different URL"], 1,
      "A cached or default response keeps the page useful; retrying against an open circuit defeats its purpose.")],
    task("Protect checkout from a flaky fraud-check service",
         "The fraud-check service sometimes hangs for 30 s under load and takes checkout down with it. You'll trace a circuit breaker by hand, then choose its settings, fallback, alert and runbook entry. Write it all in the answer box below.",
         ["The trace: one result per event",
          "The five settings with reasons",
          "The state diagram, one transition per line",
          "The fallback policy and what the customer sees",
          "The alert rule and a three-step runbook entry"],
         ["Trace: closed after the events at 1 to 6 (the success at 3 resets the count); open at 7; `allow` at 10 is false; still open at 26 (19 s); half-open at 27 with the first `allow` true and the second false; open again at 28; `allow` at 40 false; half-open at 48 and `allow` true; closed at 49",
          "The timeout is well under checkout's 2 s deadline, and the breaker needs a minimum number of calls (for example 20) before a failure rate can trip it",
          "The diagram has closed -> open (threshold reached), open -> half-open (cooldown passed), half-open -> closed (trial succeeded) and half-open -> open (trial failed)",
          "The fallback follows the business rule exactly: under 100 goes through, 100 or more is held for review",
          "Every state change raises an alert, and the runbook starts with fraud-check's error rate and latency"],
         minutes=30,
         steps=[
             "**Trace the breaker.** Closed: calls flow, each failure adds 1 to a consecutive-failure count and a success resets it to 0; when the count reaches the threshold it opens and remembers the time. Open: calls are rejected and recorded results are ignored; once `t - openedAt >= cooldown` it is half-open. Half-open: exactly one trial call is allowed; a success closes it, a failure opens it again from that time. Use threshold 4 and cooldown 20 s. Events: failure at t = 1, failure at 2, success at 3, failures at 4, 5, 6 and 7, `allow` at 10, state at 26, `allow` twice at 27, failure at 28, `allow` at 40, state at 48, `allow` at 48, success at 49. Write the state or answer after each event.",
             "**Choose the production settings**, with one sentence of reason each: per-call timeout (checkout's own deadline is 2 s), failure-rate threshold, minimum number of calls before the rate counts, cooldown, and number of half-open trial calls.",
             "**Draw the state diagram** as text, one transition per line: `from -> to: condition`.",
             "**Write the fallback policy** for when the breaker is open. The business has decided: orders under 100 go through without the check, orders of 100 or more are held for manual review. Say what the customer sees in each case.",
             "**Write the alert and runbook entry**: which state changes alert whom, and the first three things on-call checks when the breaker opens.",
         ],
         template="""Trace (threshold 4, cooldown 20 s)
event               | result
record failure, 1   | closed
record failure, 2   |
record success, 3   |
record failure, 4   |
record failure, 5   |
record failure, 6   |
record failure, 7   |
allow, 10           |
state, 26           |
allow, 27           |
allow, 27           |
record failure, 28  |
allow, 40           |
state, 48           |
allow, 48           |
record success, 49  |

Settings
timeout:
failure-rate threshold:
minimum calls:
cooldown:
half-open trials:

State diagram
closed -> open:

Fallback:
Alert:
Runbook:
1.
"""),
)

lesson(
    "Retries, timeouts, backoff",
    "Transient failures are normal in distributed systems, so callers retry, but naive retries multiply load exactly when a service is struggling. Good clients set a timeout on every call, retry only idempotent or idempotency-keyed operations, wait with exponential backoff and jitter between attempts, and stop when a retry budget or deadline is spent. Retrying at every layer of a deep call chain multiplies attempts exponentially, so retry at one layer.",
    ["Every remote call needs a timeout; without one a hung dependency holds your resources forever.",
     "Exponential backoff with a cap spaces attempts out; jitter spreads clients so they do not retry in lockstep.",
     "Full jitter: wait a random time between 0 and the capped exponential ceiling.",
     "Retry only safe operations; use idempotency keys for POSTs like payments.",
     "Retries at 3 layers with 3 attempts each can turn 1 request into 27; retry at the edge or one layer only.",
     "Use a retry budget (e.g. retries at most 10% of requests) and respect Retry-After and 429/503 signals."],
    [("Why add jitter to exponential backoff?",
      ["To make delays shorter", "So many clients that failed together do not retry at the same instants (thundering herd)", "To make tests deterministic", "Because exponents overflow"], 1,
      "Synchronised retries arrive in waves that knock a recovering service down again; jitter spreads them out."),
     ("Each of 3 services in a chain retries failed calls up to 3 times (4 attempts total). How many calls can the deepest service receive for one user request?",
      ["4", "12", "64", "9"], 2,
      "Attempts multiply per layer: 4 x 4 x 4 = 64. That is why retries belong at one layer."),
     ("Which request is safe to retry automatically without extra design?",
      ["POST /payments without a key", "GET /orders/42", "POST /emails/send", "PATCH /balance increment by 10"], 1,
      "GET is idempotent; the others repeat side effects unless an idempotency key deduplicates them."),
     ("A server answers 429 with Retry-After: 30. What should a well-behaved client do?",
      ["Retry immediately", "Wait at least 30 seconds before retrying", "Switch to another API key", "Treat it as success"], 1,
      "The server is shedding load and telling you when to come back; ignoring it extends the overload.")],
    task("Write the retry policy for a payments client",
         "Your service calls a payment provider that times out about 0.5% of the time and sometimes returns 503 or 429. You'll compute the backoff schedule, check it against a deadline, decide what may retry, and show how an idempotency key stops a double charge. Write it all in the answer box below.",
         ["The 5 ceilings and the waits left after the budget",
          "The jittered waits and the waits left after the budget",
          "The worst-case total and whether it fits the deadline",
          "One line per operation, the 429 rule and the retry budget",
          "The numbered double-charge walkthrough"],
         ["Ceilings: 200, 400, 800, 1600, 3000. After the budget: 200, 400, 800, 1600 (total 3,000; adding 3,000 would make 6,000)",
          "Jittered: 100, 360, 240, 1600, 2100. After the budget: 100, 360, 240, 1600 (total 2,300; adding 2,100 would make 4,400)",
          "Worst case: 5 attempts x 1,000 ms + 3,000 ms of waits = 8,000 ms, inside the 10 s deadline",
          "The GET retries; a POST without a key never retries; POSTs with a key may. The 429 is honoured: waiting 30 s does not fit the 10 s deadline, so the client gives up instead of retrying sooner. Retries are capped by a budget (for example 10% of requests)",
          "The walkthrough ends with exactly one charge, because the retry with the same key gets the stored result"],
         minutes=30,
         steps=[
             "**Compute the schedule without jitter.** Base 200 ms, factor 2, cap 3,000 ms, at most 5 retries: the ceiling for retry `i` (counting from 0) is `min(cap, base * factor^i)`. List the 5 ceilings. Then apply a wait budget of 4,000 ms: stop before the first wait that would push the total of waits above 4,000, and leave that wait out.",
             "**Compute the schedule with full jitter.** Each wait is `floor(ceiling * jitter)`, with jitters 0.5, 0.9, 0.3, 1.0 and 0.7 for retries 0 to 4 (cap first, then apply the jitter). List the waits, then apply the same 4,000 ms budget.",
             "**Check the deadline.** Each attempt has a 1,000 ms timeout and the whole operation has a 10 s deadline. Using the no-jitter waits left after the budget, compute the worst case: every attempt times out, plus all the waits. Say whether it fits.",
             "**Decide what may retry**, one line each: `GET /payments/{id}`, `POST /charges` without an idempotency key, `POST /charges` with one, `POST /refunds` with one. Then say what the client does on a 429 with `Retry-After: 30` given the 10 s deadline, and what retry budget (a share of requests) you allow.",
             "**Write the double-charge walkthrough** as a numbered sequence: the first `POST /charges` succeeds at the provider but the response is lost to a timeout, the client retries with the same key, and the provider answers from what it stored.",
         ],
         template="""No jitter (base 200, factor 2, cap 3000)
retry | ceiling | running total of waits
0     | 200     | 200
1     |         |
2     |         |
3     |         |
4     |         |
after the 4,000 ms budget:

Full jitter (0.5, 0.9, 0.3, 1.0, 0.7)
retry | ceiling | wait | running total
0     | 200     | 100  | 100
after the 4,000 ms budget:

Worst case:

Retry rules
GET /payments/{id}:
POST /charges (no key):
POST /charges (key):
POST /refunds (key):
429 with Retry-After 30:
Retry budget:

Double-charge walkthrough
1.
"""),
)

lesson(
    "Saga pattern",
    "A saga replaces a distributed ACID transaction with a sequence of local transactions, each of which has a compensating action that semantically undoes it. If a step fails, the saga runs the compensations of the completed steps in reverse order. Sagas are coordinated either by an orchestrator that tells each service what to do, or by choreography where services react to each other's events.",
    ["Two-phase commit across services blocks on the coordinator and couples availability; sagas avoid it.",
     "A compensation is a new business action (refund, release stock), not a rollback; it must be idempotent and retryable.",
     "Order steps so that the ones hardest to undo (pivot transactions) come as late as possible.",
     "Orchestration centralises the flow and is easier to observe; choreography is looser but harder to follow.",
     "Sagas lack isolation: other requests can see intermediate state, so use semantic locks or pending states.",
     "Persist saga state so a crashed orchestrator can resume exactly where it stopped."],
    [("Checkout runs createOrder, reserveStock, chargeCard, shipOrder. chargeCard fails. What does the saga do?",
      ["Retries chargeCard forever", "Runs releaseStock then cancelOrder", "Runs cancelOrder then releaseStock", "Leaves the order as is"], 1,
      "Completed steps are compensated in reverse order of execution: stock was reserved last, so it is released first."),
     ("Why should the 'ship the parcel' step come last?",
      ["Shipping is the slowest step", "It is effectively impossible to undo, so it should only run once everything else has succeeded", "Couriers require it", "It has no API"], 1,
      "Put irreversible pivot steps last, after every step that can still fail."),
     ("What isolation problem do sagas have that ACID transactions do not?",
      ["Lost updates are impossible", "Other transactions can observe intermediate states, such as a reserved but unpaid order", "They cannot use databases", "They are always slower"], 1,
      "Each local step commits immediately; countermeasures include pending states and semantic locks."),
     ("When is orchestration usually preferable to choreography?",
      ["When there are only two services", "When the flow has many steps and you need one place to see and change it", "When you want no central component at all", "When events are not available"], 1,
      "Choreography gets hard to follow as steps grow; an orchestrator makes the flow explicit and observable.")],
    task("Design the saga for travel booking",
         "A travel site books a flight, a hotel and a car, charges the card and emails a confirmation, and any provider can fail. You'll order the steps around the one that cannot be undone, trace two failures, and define the booking's states. Write it all in the answer box below.",
         ["The step table",
          "The two logs",
          "The booking state machine",
          "The orchestration choice and where its state is saved"],
         ["Order: holdFlight, bookHotel, bookCar, chargeCard, issueTicket, sendConfirmation; issueTicket is the pivot and has no compensation",
          "Case 1: do:holdFlight, fail:bookHotel, undo:releaseFlight",
          "Case 2: do:holdFlight, do:bookHotel, do:bookCar, fail:chargeCard, retry:cancelCar, retry:cancelCar, undo:cancelCar, undo:cancelHotel, undo:releaseFlight",
          "Compensations are idempotent and retried, and the booking only becomes confirmed after issueTicket",
          "The choice has a reason (an orchestrator keeps a six-step flow in one visible place) and the saga's state is saved after every step"],
         minutes=30,
         steps=[
             "**Read the provider facts.** A flight seat can be held and released for free (`holdFlight`, `releaseFlight`); issuing the ticket (`issueTicket`) is final. Hotel and car bookings cancel for free (`bookHotel`, `cancelHotel`, `bookCar`, `cancelCar`). A card charge can be refunded (`chargeCard`, `refundCard`). The email (`sendConfirmation`) cannot be unsent and needs no undo. Any provider call can fail.",
             "**Write the step table** in execution order: step, compensation (or none), and whether it can be undone. Keep the order flight, hotel, car, card, put the pivot (the step that cannot be undone) after every step that can still fail, and send the email last.",
             "**Trace two failures.** The orchestrator undoes completed steps in reverse order and retries a compensation until it succeeds. Write each log as `do:<step>`, `fail:<step>` (a failed step did not complete, so it is not undone), one `retry:<compensation>` per transient failure, then `undo:<compensation>`. Case 1: `bookHotel` fails. Case 2: `chargeCard` fails, and `cancelCar` fails twice before it succeeds.",
             "**Define the booking states** as a state machine, one transition per line: `from -> to: trigger`. The booking stays pending (a semantic lock) until the pivot succeeds, so nobody ever sees a confirmed booking that is later undone.",
             "**Choose orchestration or choreography** in two or three sentences, and say where the saga's state is saved so a crashed orchestrator resumes where it stopped.",
         ],
         template="""Steps
#  | step         | compensation  | can be undone
1  | holdFlight   | releaseFlight | yes
2  |              |               |

Case 1 (bookHotel fails)
do:holdFlight

Case 2 (chargeCard fails, cancelCar fails twice)
do:holdFlight

States
pending -> ...

Orchestration or choreography:
"""),
)

lesson(
    "Event sourcing",
    "Event sourcing stores every change to an entity as an immutable event in an append-only log, and derives current state by replaying those events. You get a complete audit trail, the ability to rebuild state or new read models at any point in time, and a natural source of integration events. The costs are a different programming model, event schema evolution, and replay time, which snapshots mitigate.",
    ["The event log is the source of truth; state is a left fold of events (state = apply(state, event)).",
     "Events are facts in the past tense and are never updated or deleted; corrections are new events.",
     "Snapshots store state at a version so replay starts from there instead of from the beginning.",
     "Optimistic concurrency: append with an expected version to prevent two writers from conflicting.",
     "Upcasters transform old event versions on read so the schema can evolve.",
     "Replaying with a cutoff answers 'what did we know at time T' for audits and debugging."],
    [("A customer disputes a balance from three months ago. What does event sourcing give you that a CRUD table does not?",
      ["Faster queries", "The exact sequence of changes, so you can replay state as of any point", "Smaller storage", "Automatic backups"], 1,
      "A CRUD row only holds the latest value; the event log holds the full history and can be replayed to any version."),
     ("A deposit event was recorded with the wrong amount. What is the correct fix?",
      ["Edit the event in place", "Delete it", "Append a correcting event (e.g. DepositCorrected)", "Rebuild the database from backups"], 2,
      "Events are immutable facts; you fix mistakes with new events so the audit trail stays honest."),
     ("Replaying 2 million events per aggregate is too slow. What is the standard mitigation?",
      ["Delete old events", "Periodic snapshots plus replay of only the events after the snapshot", "Store state in the event", "Use bigger servers"], 1,
      "Snapshots cap replay cost while the log stays complete."),
     ("Two requests load an account at version 7 and both try to append. How does the store keep them consistent?",
      ["Last write wins", "Append with expected version 7; the second append fails and retries on the new state", "Both are appended", "A global lock on the whole store"], 1,
      "Optimistic concurrency per stream rejects the stale writer instead of losing an update.")],
    task("Model a shopping cart with event sourcing",
         "You'll define the events of an event-sourced shopping cart, replay a messy event stream into state by hand, and set the snapshot and schema-change policies. Write it all in the answer box below.",
         ["An event catalogue with payloads and rules",
          "A replay table: seq, applied or skipped, items, status, version",
          "The state as of seq 4",
          "The snapshot policy and the schema-change plan"],
         ["All five event names are past-tense facts",
          "Applied: 1, 2, 3, 4, 6, 7. Skipped: the second seq 3 (duplicate), 5 (mug would reach 6) and 8 (after checkout)",
          "Final state: mug 3, checked out, version 6",
          "As of seq 4: mug 3 and tee 1, open, version 4",
          "Snapshots store the state with its version and replay only later events; old ItemAdded events are upcast on read with a default price, never rewritten"],
         minutes=30,
         steps=[
             "**Write the event catalogue**: `CartCreated`, `ItemAdded` (sku, qty), `ItemQuantityChanged` (sku, qty), `ItemRemoved` (sku), `CartCheckedOut`. One line each with its payload and the rule it must pass.",
             "**Replay the stream.** Events are `[seq, type, payload]` and may arrive out of order or twice: apply them in increasing `seq`, each `seq` once. Rules: the cart must be created first; `ItemAdded` adds qty to that item but no item may go above 5; `ItemQuantityChanged` sets the qty (1 to 5) of an item already in the cart; `ItemRemoved` removes an item that is in the cart; `CartCheckedOut` needs at least one item; after checkout every event is skipped. A skipped event does not count toward the version. Stream: `[1, CartCreated]`, `[2, ItemAdded, mug, 2]`, `[4, ItemQuantityChanged, mug, 3]`, `[3, ItemAdded, tee, 1]`, `[3, ItemAdded, tee, 1]`, `[5, ItemAdded, mug, 3]`, `[6, ItemRemoved, tee]`, `[7, CartCheckedOut]`, `[8, ItemAdded, cap, 1]`. Write one row per event in the order you process it: applied or skipped (and why), items, status, version.",
             "**Time travel.** Give the cart's state as of seq 4, ignoring every event after it.",
             "**Set a snapshot policy**: how often you save one, what it holds, and how loading a cart uses it.",
             "**Add a field to an old event.** Product wants `priceCents` on `ItemAdded`. Say how events written before the change stay readable, and why you never edit old events.",
         ],
         template="""Events
CartCreated:
ItemAdded (sku, qty):
ItemQuantityChanged (sku, qty):
ItemRemoved (sku):
CartCheckedOut:

Replay
seq | event                     | result   | items      | status | version
1   | CartCreated               | applied  | (none)     | open   | 1
2   | ItemAdded mug 2           |          |            |        |

As of seq 4:

Snapshots:
Adding priceCents:
"""),
)

lesson(
    "CQRS",
    "Command Query Responsibility Segregation separates the model that handles writes (commands that enforce invariants) from the models that serve reads (queries shaped exactly for each screen). Read models are projections kept up to date from events, often in a different store such as Elasticsearch or Redis. It pays off when reads and writes have very different shapes or scale; it costs eventual consistency between the two sides and more moving parts.",
    ["Commands change state and return little; queries return data and change nothing.",
     "A projection consumes events and updates a denormalised read model; it must be idempotent.",
     "Read models can be thrown away and rebuilt from the event log.",
     "Reads are eventually consistent: design the UI for it (read-your-writes, optimistic updates).",
     "Different read models can live in different stores, each optimised for one query.",
     "Do not apply CQRS to simple CRUD screens; it is a tool for complex or high-scale parts."],
    [("A dashboard needs 'top 10 customers by spend', recalculated on every page load over 50 million orders. What does CQRS suggest?",
      ["A bigger SQL query", "A read model that is updated as order events arrive, so the query is a simple lookup", "Caching the page for a day", "Moving orders to a spreadsheet"], 1,
      "Precomputing the answer in a projection turns an expensive aggregate into a cheap read."),
     ("A user places an order and immediately reloads; the order is missing from their list. Why, and what is a fix?",
      ["A bug in the database; restart it", "The read model lags the write side; return the new order from the command or read your own writes from the write model", "CQRS loses data", "The cache is too small"], 1,
      "Projections are eventually consistent; UIs compensate with optimistic display or read-your-writes paths."),
     ("Your projection receives OrderPlaced for o1 twice. What must it do?",
      ["Count the order twice", "Ignore the duplicate because the order already exists in its state", "Crash", "Delete the order"], 1,
      "Projections must be idempotent under at-least-once delivery."),
     ("When is CQRS most likely overkill?",
      ["A trading system with heavy reads", "A simple admin CRUD form for editing a list of countries", "A social feed", "A search page"], 1,
      "Separate models add latency, infrastructure and complexity that a simple CRUD screen does not need.")],
    task("Design the read side of an order system",
         "An order service emits OrderPlaced, OrderAmended, OrderShipped and OrderCancelled. You'll design one read model for each of three screens, run a short event stream through them, and plan for rebuilds and lag. Write it all in the answer box below.",
         ["Three read-model designs: store, layout, what each event does",
          "Ana's history, the picking list and the revenue after the stream",
          "One or two sentences on idempotency",
          "A numbered rebuild procedure",
          "A short note on handling lag"],
         ["Ana's history: o1 70 placed, o3 40 cancelled. Picking list: o1, o4. Revenue: 230 from 3 orders (o1 70, o2 80, o4 80)",
          "The second `OrderPlaced o1` is the redelivery and changes nothing because o1 exists; `OrderAmended o3 99` is ignored because o3 is cancelled",
          "Each screen reads one table or document, with no joins at read time",
          "The rebuild replays the event log into a new read model and then switches reads over, so writes never stop",
          "The UI returns the new order from the command, or reads that user's own writes from the write model"],
         minutes=35,
         steps=[
             "**Design the three read models**: the customer's order history, the warehouse picking list (orders placed but not yet shipped or cancelled) and finance's revenue figure (the total amount of orders that are not cancelled). For each, give the store, the row or document layout, and what each of the four events does to it. Every screen must be answered without a join at read time.",
             "**Run the stream** through all three models. Rules: `OrderPlaced` is ignored if the order ID already exists; `OrderAmended` sets a new amount and is ignored for unknown or cancelled orders; `OrderShipped` applies only to a placed order; `OrderCancelled` is ignored for unknown or already cancelled orders. Stream: `OrderPlaced o1 ana 50`, `OrderPlaced o2 bo 80`, `OrderPlaced o3 ana 40`, `OrderAmended o1 70`, `OrderPlaced o1 ana 50`, `OrderShipped o2`, `OrderCancelled o3`, `OrderAmended o3 99`, `OrderPlaced o4 cy 80`. Give ana's order history, the picking list and the revenue.",
             "**Explain the idempotency**: which event in the stream is a redelivery, and which check in your handlers makes it harmless.",
             "**Write the rebuild procedure** for when a projection bug corrupts one read model, as numbered steps. The write side must keep accepting orders the whole time.",
             "**Handle lag in the UI.** A customer places an order and reloads at once, before the event reaches the history model. Say how the screen still shows the new order.",
         ],
         template="""Read models
screen          | store | layout | OrderPlaced | OrderAmended | OrderShipped | OrderCancelled
order history   |       |        |             |              |              |
picking list    |       |        |             |              |              |
revenue         |       |        |             |              |              |

After the stream
ana's history:
picking list:
revenue:

Idempotency:

Rebuild
1.

Lag:
"""),
)

lesson(
    "Outbox pattern",
    "A service often needs to update its database and publish an event, but doing both is a dual write: a crash in between leaves them inconsistent. The transactional outbox writes the event into an outbox table in the same local transaction as the business change, and a relay (a poller or change-data-capture such as Debezium) publishes outbox rows to the broker and marks them sent. Delivery becomes at-least-once, so consumers deduplicate.",
    ["Never write to the database and the broker as two independent steps; one of them will eventually fail alone.",
     "The outbox row commits atomically with the business data, so an event exists if and only if the change does.",
     "The relay publishes in order, then marks rows sent; a crash in between causes a duplicate publish.",
     "Consumers keep a processed-message table (the inbox) to make handling idempotent.",
     "CDC relays read the database log instead of polling, giving low latency and no extra queries.",
     "Clean up or archive sent rows so the outbox table does not grow forever."],
    [("A service commits an order, then publishing OrderPlaced to Kafka fails. What is the problem?",
      ["Nothing, Kafka retries", "The order exists but no one is ever told about it, so downstream state diverges", "The order is rolled back automatically", "Kafka stores it anyway"], 1,
      "This is the dual-write problem; the outbox makes the event part of the same transaction as the order."),
     ("The relay publishes a message and crashes before marking it sent. What happens next?",
      ["The message is lost", "After restart it publishes the message again, so the consumer sees a duplicate", "The database rolls back", "The broker deletes it"], 1,
      "That is why outbox delivery is at-least-once and consumers must be idempotent."),
     ("What does change data capture add compared with a polling relay?",
      ["Exactly-once delivery everywhere", "Events read from the database's transaction log with low latency and no polling queries", "No need for a broker", "Automatic schema design"], 1,
      "CDC tails the WAL or binlog; it still gives at-least-once delivery."),
     ("Why publish outbox rows in insertion order per aggregate?",
      ["It is faster", "Consumers rely on seeing OrderPlaced before OrderCancelled for the same order", "Brokers require it", "To save disk"], 1,
      "Out-of-order events can make consumers apply a cancel before the order exists.")],
    task("Fix the lost-events incident",
         "Order saves to Postgres and calls Kafka in the same request handler, and Inventory sometimes reserves stock for orders that were never saved. You'll explain the dual-write failure, design the outbox fix, and trace the relay through a crash to plan the tests that prove it. Write it all in the answer box below.",
         ["Two timelines and which one matches the symptom",
          "The outbox DDL and the transaction boundaries",
          "The relay design",
          "The trace: publishes per relay call, unsent rows after the crash, processed IDs, duplicate count",
          "The inbox design and the numbered test plan"],
         ["Timeline (b) matches the symptom: the event went out for an order that was never saved",
          "The order row and the outbox row are inserted in one transaction",
          "Trace: `relay(2)` publishes o1, o2; `relay(2, 1)` publishes o3 and crashes; unsent: o3, o4; `relay(10)` publishes o3, o4; the consumer processed o1, o2, o3, o4 and dropped 1 duplicate",
          "The relay publishes in insertion order and deletes or archives sent rows",
          "The inbox insert and the stock change commit together, and the test plan covers a crash between publish and mark-sent"],
         minutes=40,
         steps=[
             "**Write two failure timelines** as numbered steps: (a) the order commits, then the process crashes before the Kafka call, so the event is lost; (b) the handler publishes first, then the commit fails, so Inventory reserves stock for an order that does not exist. Say which one matches the reported symptom.",
             "**Write the outbox table DDL** (columns such as id, aggregate ID, event type, payload, created time, sent time) and the transaction: which inserts happen between `BEGIN` and `COMMIT`.",
             "**Design the relay**: polling or change data capture (and why), the order in which it publishes, and when sent rows are deleted or archived.",
             "**Trace the relay through a crash.** `relay(batch, crashAfter)` takes up to `batch` unsent rows, oldest first; for each it publishes, then marks the row sent. With `crashAfter = k` it crashes right after publishing its k-th row of that call, before marking it sent. Ops: write o1, o2, o3, o4; `relay(2, none)`; `relay(2, 1)`; list the unsent rows; `relay(10, none)`. Give what each relay call publishes, the unsent rows after the crash, the IDs the consumer processed, and how many duplicates it dropped.",
             "**Design the consumer inbox**: its table, and why the inbox insert and the stock change must commit in one transaction.",
             "**Write the test plan** as a numbered list of crash-injection tests, including a crash between publish and mark-sent.",
         ],
         template="""Timelines
(a) 1.
(b) 1.
Matches the symptom:

Outbox DDL
CREATE TABLE outbox (
);
Transaction:
BEGIN;
COMMIT;

Relay:

Trace
relay(2, none)  publishes:
relay(2, 1)     publishes:
unsent after the crash:
relay(10, none) publishes:
consumer processed:
duplicates dropped:

Inbox:
Test plan
1.
"""),
)

lesson(
    "Containers (Docker)",
    "A container packages an application with its runtime and dependencies into an image that runs the same on a laptop, CI and production. Images are built in layers; each Dockerfile instruction creates one, and a layer is reused from cache until its inputs change, after which it and every later layer rebuild. Containers isolate processes with Linux namespaces and cgroups, so they share the host kernel and start in milliseconds, unlike virtual machines.",
    ["Order Dockerfile instructions from least to most frequently changing: dependencies before source code.",
     "A change invalidates that layer and every layer after it.",
     "Multi-stage builds compile in a full image and copy only the artefact into a slim runtime image.",
     "Use .dockerignore to keep .git, node_modules and secrets out of the build context.",
     "Run as a non-root user, pin base image versions (or digests) and scan images for CVEs.",
     "Containers are processes with namespaces (isolation) and cgroups (resource limits), not lightweight VMs."],
    [("A Dockerfile copies the whole source tree, then runs `npm ci`. Every code change reinstalls all dependencies. What is the fix?",
      ["Use a bigger CI runner", "Copy package.json and the lockfile first, run npm ci, then copy the rest", "Disable the cache", "Use ADD instead of COPY"], 1,
      "Dependencies then live in a layer that only rebuilds when the manifest changes."),
     ("What does a multi-stage build mainly achieve?",
      ["Faster networking", "A small runtime image without compilers and build tools", "Running two containers at once", "Automatic scaling"], 1,
      "The final stage contains only what is needed at runtime, shrinking size and attack surface."),
     ("What do containers share that virtual machines do not?",
      ["The filesystem", "The host kernel", "The network card driver inside the guest", "The BIOS"], 1,
      "Containers are isolated processes on the host kernel; VMs each run their own kernel on a hypervisor."),
     ("Why use `node:20.11-alpine` (or a digest) rather than `node:latest`?",
      ["latest does not exist", "Builds stay reproducible and do not change underneath you", "Alpine is always faster", "Tags are required by Kubernetes"], 1,
      "Floating tags change over time, so the same Dockerfile can produce a different, possibly broken image.")],
    task("Optimise a slow, bloated image",
         "A Python API image is 1.4 GB, runs as root and reinstalls every dependency on each commit. You'll predict which layers rebuild in the current Dockerfile, rewrite it, and show the cache now works. Write the files in the answer box below; you do not need Docker, but you can build it if you have it.",
         ["The rebuilt layers for the three changes in the old Dockerfile",
          "The `.dockerignore`",
          "The new Dockerfile",
          "The rebuilt runtime layers for the four changes",
          "Two sentences on the size"],
         ["Old Dockerfile: all three changes rebuild layers 2, 3, 4 and 5, so even a README edit reinstalls every dependency",
          "The `.dockerignore` excludes `.git/` and `.env`, so secrets never enter the build context",
          "The base is pinned to a version, not `latest`; dependencies are installed before the source is copied; the runtime stage has no build tools and sets a non-root `USER`",
          "New cache: a source change rebuilds only the source copy and the layers after it; a `requirements.txt` change also rebuilds the install; a README change rebuilds nothing; a base bump rebuilds the whole stage",
          "The size explanation names the full base image and the build tools and caches the runtime stage leaves behind"],
         minutes=40,
         steps=[
             "**Predict the old cache.** The current Dockerfile, layers numbered from 0: `0 FROM python:latest`, `1 WORKDIR /app`, `2 COPY . .`, `3 RUN pip install -r requirements.txt`, `4 EXPOSE 8000`, `5 CMD [\"gunicorn\", \"app.main:app\"]`. There is no `.dockerignore`. A layer rebuilds when a file it copies changes, and every layer after a rebuilt one rebuilds too. List the layers that rebuild when (a) `app/main.py` changes, (b) `requirements.txt` changes, (c) `README.md` changes.",
             "**Write the `.dockerignore`**: keep out `.git/`, `.env`, `README.md`, `tests/` and anything else that has no place in the image.",
             "**Rewrite the Dockerfile** as a multi-stage build: a builder stage on a pinned slim base (for example `python:3.12.7-slim`) that installs the dependencies, and a runtime stage on the same pinned base that copies only the installed packages and the `app/` folder and runs as a non-root user. Copy `requirements.txt` and install before copying the source.",
             "**Predict the new cache**: number your runtime stage's layers from 0 and list which rebuild for (a) a change to `app/main.py`, (b) a change to `requirements.txt`, (c) a change to `README.md`, (d) a new base image version (layer 0 changes, so the whole stage rebuilds).",
             "**Explain the size drop** in two sentences: what the old image carried that the new one does not.",
         ],
         template="""Old cache
(a) app/main.py:
(b) requirements.txt:
(c) README.md:

.dockerignore
.git/

Dockerfile
FROM python:3.12.7-slim AS builder

New cache (runtime stage)
#  | instruction
0  | FROM python:3.12.7-slim
(a) app/main.py:
(b) requirements.txt:
(c) README.md:
(d) base bump:

Size:
"""),
)

lesson(
    "Orchestration (Kubernetes)",
    "Kubernetes runs containers across a cluster by continuously reconciling the desired state you declare (Deployments, Services, ConfigMaps) with the actual state. The scheduler places pods on nodes that fit their CPU and memory requests and then scores the candidates; controllers restart failed pods, roll out new versions and scale replicas. You get self-healing and declarative operations in exchange for a substantial platform to learn and run.",
    ["Declarative: you describe the desired state; controllers loop until reality matches it.",
     "A pod is the scheduling unit; a Deployment manages ReplicaSets of identical pods for rolling updates.",
     "The scheduler filters nodes by resource requests, taints and affinity, then scores them (spread or bin-pack).",
     "Requests drive scheduling; limits cap usage (exceeding memory limit = OOMKilled, CPU = throttled).",
     "Liveness probes restart stuck containers; readiness probes keep unready pods out of Service endpoints.",
     "The Horizontal Pod Autoscaler scales replicas on metrics such as CPU or requests per second."],
    [("A pod stays Pending with the event '0/5 nodes are available: insufficient memory'. What does it mean?",
      ["The container crashed", "No node has enough unreserved memory to satisfy the pod's memory request", "The image is missing", "The pod exceeded its limit"], 1,
      "Scheduling uses requests; if no node can fit them, the pod cannot be placed until capacity frees up or is added."),
     ("What happens when a container exceeds its memory limit?",
      ["It is throttled", "It is OOMKilled and restarted", "It moves to another node", "Nothing"], 1,
      "Memory is incompressible: the kernel kills the process. CPU over the limit is throttled instead."),
     ("A pod is alive but still warming its cache for 60 seconds. Which probe keeps traffic away from it?",
      ["Liveness", "Readiness", "Startup only", "None is needed"], 1,
      "Readiness gates Service endpoints; a liveness failure would restart it, which is not what you want here."),
     ("Which scheduling strategy leaves the most whole nodes free for scale-down?",
      ["Spread (least allocated)", "Bin packing (most allocated / best fit)", "Random", "Round robin"], 1,
      "Bin packing concentrates pods so the cluster autoscaler can remove empty nodes; spreading favours resilience.")],
    task("Write the manifests and runbook for a stateless API",
         "You'll write the Kubernetes Deployment, Service and HorizontalPodAutoscaler for a stateless orders API, work out by hand where its pods land when it scales, and write the runbooks for two common failures. Write the YAML in the answer box below; no cluster is needed.",
         ["The Deployment YAML",
          "The Service and HPA YAML",
          "Where each of the 10 pods goes",
          "Two numbered runbooks with commands",
          "Two sentences on the probes"],
         ["The Deployment requests 500m and 512Mi with a 768Mi memory limit, and `maxUnavailable: 0` keeps all 3 replicas serving during a rollout",
          "The HPA scales between 3 and 10 replicas at 70% CPU, and the Service selects the Deployment's pod labels",
          "Pods 1 to 3 go to n1, 4 to 6 to n2, 7 and 8 to n3; pods 9 and 10 stay Pending because no node has 500m CPU left",
          "Both runbooks start with `kubectl describe` and the events, then logs (`kubectl logs --previous` for the crash loop), and end with a fix or a rollback (`kubectl rollout undo`)",
          "Readiness on `/ready` keeps the pod out of the Service during the 20 s warm-up; liveness on `/healthz` only restarts a stuck container, so it never kills a pod that is just warming up"],
         minutes=45,
         steps=[
             "**Write the Deployment** for `orders-api` (image `registry.example.com/orders-api:1.4.2`, container port 8080, 3 replicas). Measured at peak, one pod uses about 450m CPU and 450Mi memory, so request 500m CPU and 512Mi, and set a memory limit of 768Mi. Add a readiness probe on `GET /ready` (the pod warms a cache for 20 s after start) and a liveness probe on `GET /healthz`, and a rolling update with `maxUnavailable: 0` and `maxSurge: 1`.",
             "**Write the Service and the HPA**: a ClusterIP Service on port 80 to target port 8080, and an HPA with 3 to 10 replicas that targets 70% CPU utilisation.",
             "**Place the pods by hand.** After a traffic spike the HPA asks for 10 replicas, each requesting 500m CPU and 512Mi. Free capacity: n1 1500m and 3072Mi, n2 1500m and 3072Mi, n3 1000m and 2048Mi. Place the pods one at a time on the first node, in that order, that still has enough CPU and memory. Say where each pod goes and which stay Pending.",
             "**Write the Pending runbook** as numbered steps with the commands you run, starting with `kubectl describe pod` and its events, and the fixes (add nodes or let the cluster autoscaler add them; lower requests only if measured usage allows).",
             "**Write the CrashLoopBackOff runbook** for pods that crash after a deploy: numbered steps with commands, starting with `kubectl describe` and the events, then the logs of the crashed container, and how to roll back.",
             "**Justify the probes** in two sentences: what each one checks, and what would go wrong if the liveness probe waited for the cache warm-up instead.",
         ],
         template="""Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-api
spec:

Service and HPA

Placement (500m, 512Mi each; first fit in order n1, n2, n3)
pod | node
1   | n1
2   |
...
Pending:

Pending runbook
1. kubectl describe pod <name>

CrashLoopBackOff runbook
1.

Probes:
"""),
)

lesson(
    "Configuration and secrets",
    "Twelve-factor services keep configuration out of the code and inject it per environment, typically through layered sources such as defaults, files, environment variables and command-line flags, with a clear precedence. Secrets are configuration that must never appear in code, images or logs: they live in a secrets manager (Vault, AWS Secrets Manager, Kubernetes Secrets with encryption at rest), are delivered at runtime, are scoped per service and are rotated regularly.",
    ["Same image in every environment; only configuration changes (build once, deploy many).",
     "Define a precedence such as defaults < file < env < flags, and log which source won (without values for secrets).",
     "Validate and type-check configuration at startup and fail fast on invalid values.",
     "Never bake secrets into images or commit them; mask them in logs and error messages.",
     "Kubernetes Secrets are base64, not encrypted, unless encryption at rest and RBAC are configured.",
     "Prefer short-lived, dynamically issued credentials and automatic rotation over long-lived static keys."],
    [("Why build one image and inject configuration per environment rather than build per environment?",
      ["It is required by Docker", "The artefact you tested is exactly the one you deploy; only config differs", "Images cannot contain files", "It makes builds slower"], 1,
      "Rebuilding per environment means production runs something that was never tested."),
     ("A Kubernetes Secret holds a database password. Which statement is true by default?",
      ["It is encrypted with AES in etcd", "Its value is only base64-encoded, so anyone who can read the Secret can read the password", "Pods cannot read it", "It rotates itself"], 1,
      "Base64 is encoding, not encryption; enable encryption at rest and restrict access with RBAC."),
     ("APP_PORT=eighty is set in the environment for an integer setting. What should the service do?",
      ["Silently use 0", "Fail fast at startup (or reject the value) with a clear error naming the key", "Pick a random port", "Ignore all configuration"], 1,
      "Configuration errors should surface immediately, not as a confusing failure later."),
     ("A secret leaked into a public Git repository an hour ago and was deleted in the next commit. What must you do?",
      ["Nothing, it was deleted", "Rotate the secret immediately, then purge history and investigate use", "Make the repo private", "Add it to .gitignore"], 1,
      "The secret is compromised the moment it is pushed; history and forks keep it. Rotation is the only real fix.")],
    task("Design configuration and secrets for a payments service",
         "A payments service runs in dev, staging and prod and needs a database URL, a provider API key, a feature flag and tuning settings. You'll resolve its layered configuration by hand, then decide where every value lives, how the key rotates and what startup checks. Write it all in the answer box below.",
         ["A table: key, final value, source; plus the unknown and rejected keys",
          "The settings table",
          "Where secrets live and how they arrive",
          "A numbered rotation procedure",
          "The startup validation rules"],
         ["port 9100 (flag), debug true (flag), db.url **** (env), provider.api_key **** (env), provider.timeout_ms 1500 (file), feature.new_checkout true (file)",
          "Unknown: region. Rejected: provider.timeout_ms, because `fast` is not an integer, so the file's 1500 stays",
          "db.url and provider.api_key are secrets: they come from a secrets manager at runtime and never appear in the image, the repo or the logs",
          "During rotation both keys are valid at once: add the new key, let the service pick it up without a redeploy, confirm traffic uses it, then revoke the old one",
          "Startup fails fast and names the key when a secret is missing or a value has the wrong type"],
         minutes=35,
         steps=[
             "**Resolve the staging config.** Precedence: defaults < file < env < flags. Defaults, which also fix each type: `port` 8080, `debug` false, `db.url` \"\", `provider.api_key` \"\", `provider.timeout_ms` 2000, `feature.new_checkout` false. File: `provider.timeout_ms` 1500, `feature.new_checkout` true. Env: `APP_PORT=9000`, `APP_PROVIDER__API_KEY=test-key-123`, `APP_DB__URL=postgres://pay:pw@db:5432/pay`, `APP_PROVIDER__TIMEOUT_MS=fast`, `APP_REGION=eu`, `HOME=/root`. Flags: `--debug`, `--port=9100`. Only env names starting with `APP_` count: drop the prefix, lower-case the rest and turn `__` into `.`. A flag without `=` means true. A value that does not convert to its default's type is rejected and the lower layer's value stays. Give each key's final value and source, the unknown keys and the rejected keys, with `db.url` and `provider.api_key` masked as `****`.",
             "**Write the settings table** for the six keys: setting, type, default, where its value comes from in prod, and secret (yes or no).",
             "**Say where secrets live and how they arrive**: the secrets manager, how the service receives them at runtime, and three places a secret must never appear.",
             "**Write the rotation procedure** for the provider key as numbered steps, with no redeploy and no downtime.",
             "**List the startup validation rules**, one per line, and what the service does when one fails.",
         ],
         template="""Resolved staging config
key                   | value | source
port                  |       |
debug                 |       |
db.url                |       |
provider.api_key      |       |
provider.timeout_ms   |       |
feature.new_checkout  |       |
unknown:
rejected:

Settings
setting               | type    | default | prod source | secret
port                  | integer | 8080    |             | no

Secrets:
Rotation
1.

Startup validation
-
"""),
)

lesson(
    "Distributed tracing",
    "Distributed tracing follows one request across services: the entry point creates a trace id, every unit of work records a span with its parent span id, start and end, and the context is propagated in headers (W3C traceparent). Assembled into a tree, spans show where time went and which dependency failed. The critical path, the chain of spans that actually delayed the response, is where optimisation pays off.",
    ["Trace = tree of spans sharing a trace id; each span has an id, a parent id, timing and attributes.",
     "Context propagation (traceparent header) must survive every hop, including message queues.",
     "OpenTelemetry is the vendor-neutral standard for instrumentation; backends include Jaeger, Tempo and Zipkin.",
     "Optimise the critical path: speeding up a span that runs in parallel with a longer one changes nothing.",
     "Sampling (head or tail-based) controls cost; tail-based keeps slow and failed traces.",
     "Orphan spans mean broken propagation or dropped data; fix them or traces lie."],
    [("A trace shows the root span takes 120 ms; children A (5-60 ms) and B (62-118 ms) run one after another, and C (5-30 ms) runs in parallel with A. Which span shortens the request if you speed it up by 20 ms?",
      ["C", "A or B", "Neither", "Only the root"], 1,
      "A and B are on the critical path; C finishes long before A, so making it faster changes nothing."),
     ("Spans from the email service appear as separate traces instead of under the order trace. What is the likely cause?",
      ["Email is too fast", "Trace context is not propagated through the message queue headers", "The clocks are wrong", "Sampling is set to 100%"], 1,
      "Asynchronous hops need context injected into message metadata and extracted by the consumer."),
     ("Why prefer tail-based sampling for an API with rare but important errors?",
      ["It is cheaper to run", "It decides after the trace completes, so it can keep all slow or failed traces", "It samples nothing", "It needs no collector"], 1,
      "Head sampling decides at the start and drops most interesting failures; tail sampling sees the outcome first."),
     ("Which standard header carries trace context between services?",
      ["X-Forwarded-For", "traceparent", "Authorization", "Content-Type"], 1,
      "W3C Trace Context defines traceparent (and tracestate), used by OpenTelemetry.")],
    task("Diagnose a slow checkout with a trace",
         "You're given a 2.3 s checkout trace with 14 spans. You'll build the span tree, find the critical path, work out which changes would really cut latency, and list the instrumentation gaps. Write it all in the answer box below.",
         ["The indented span tree, the orphans and the depth",
          "The last-finishing-child path",
          "The root's critical children, and a time-per-service table with shares",
          "The three savings",
          "Two ranked proposals and the instrumentation fixes"],
         ["Orphan: l (its parent zz is missing), so l and m are left out; depth 3",
          "Path: a, g, i",
          "Critical children: n, b, e, g. Payments 1,370 ms (59.6%), inventory 680 ms (29.6%), cart 200 ms (8.7%), gateway 50 ms (2.2%: n's 6 ms plus 44 ms of gaps)",
          "Savings: (a) 280 ms, not 300, because pricing still ends at 620; (b) 0 ms, pricing is off the critical path; (c) 500 ms",
          "The provider call `i` is ranked first and inventory's query `f` second; nothing on pricing is proposed",
          "Fixes: propagate `traceparent` on the hop that lost l's parent, and put it in the queue message headers so the email consumer joins the same trace"],
         minutes=45,
         steps=[
             "**Build the span tree.** Spans are `id, parent, service, start ms, end ms`: `a, none, gateway, 0, 2300`; `n, a, gateway, 2, 8`; `b, a, cart, 10, 210`; `c, b, database, 20, 180`; `j, b, cart, 185, 205`; `d, a, pricing, 220, 620`; `k, d, database, 240, 580`; `e, a, inventory, 220, 900`; `f, e, database, 240, 860`; `g, a, payments, 910, 2280`; `h, g, database, 930, 1100`; `i, g, payments, 1110, 2250`; `l, zz, inventory, 300, 350`; `m, l, database, 305, 340`. Draw the tree as an indented list. Leave out orphans (spans whose parent does not exist) and everything below them, and give the depth (the root alone is depth 1).",
             "**Follow the last-finishing child.** From the root, repeatedly step to the child that ends last, until you reach a span with no children. List the path.",
             "**Walk back through the root's children.** Before the path's child of the root started, the root was waiting for the child that ended last before that start; repeat until you reach time 0. List the root's children on the critical path. Then make a table of critical-path time per service: each of those children's full duration goes to its service, and the gateway also gets the gaps between them. Give each service's share of 2,300 ms to one decimal.",
             "**Compute three savings.** The gateway starts cart at 10 ms, starts pricing and inventory together 10 ms after cart ends, starts payments 10 ms after both have ended, and responds 20 ms after payments ends. How much faster is the response if (a) inventory's query `f` gets 300 ms faster, so `e` ends 300 ms sooner; (b) pricing `d` gets 300 ms faster; (c) the provider call `i` gets 500 ms faster, so `g` ends 500 ms sooner?",
             "**Propose the two changes** that cut the most latency, ranked, each with its expected saving from step 4.",
             "**List the instrumentation gaps**: the orphan, its likely cause and the fix. The confirmation email is also sent through a queue and shows up as a separate trace: say how to fix that.",
         ],
         template="""Span tree
a gateway 0-2300
  n gateway 2-8
  b cart 10-210
    ...
orphans:
depth:

Last-finishing-child path:

Critical children of the root:
service    | critical-path ms | share of 2,300 ms
payments   |                  |
inventory  |                  |
cart       |                  |
gateway    |                  |

Savings
(a) f 300 ms faster:
(b) d 300 ms faster:
(c) i 500 ms faster:

Proposals
1.
2.

Instrumentation fixes
-
"""),
)

lesson(
    "Centralised logging and monitoring",
    "With dozens of services, logs and metrics must be shipped to central systems (ELK or Loki for logs, Prometheus for metrics, Grafana for dashboards) and correlated by request and trace ids. Monitor what users feel using the RED method (rate, errors, duration) for services and USE (utilisation, saturation, errors) for resources, define SLOs, and alert on symptoms with enough traffic and duration to avoid noise.",
    ["Structured JSON logs with timestamp, level, service, trace id and request id make logs searchable and joinable.",
     "Metrics are cheap aggregates; logs are detailed events; traces are request paths. Use all three.",
     "RED for request-driven services; USE for resources like CPU, disks and queues.",
     "Alert on SLO burn (symptoms users feel), not on every cause such as high CPU.",
     "Require a minimum request count and duration in alert rules so they do not flap.",
     "Watch label cardinality: user ids as metric labels can take Prometheus down."],
    [("Which alert is most useful to wake someone up at night?",
      ["CPU above 80% on one node", "Checkout error rate above the SLO burn rate for 5 minutes", "A single 500 error", "Disk 50% full"], 1,
      "Page on user-facing symptoms with a duration; causes like CPU go on dashboards and tickets."),
     ("Why put the trace id in every log line?",
      ["It makes logs smaller", "You can jump from a log line to the full request trace and find all logs of that request across services", "Elasticsearch requires it", "It replaces timestamps"], 1,
      "Correlation ids are what make centralised logs useful for one request across many services."),
     ("A team adds `user_id` as a Prometheus label on a request counter. What is the risk?",
      ["None", "Huge cardinality: one time series per user, exhausting memory", "Labels are ignored", "Counters cannot have labels"], 1,
      "Each label value combination is a new series; unbounded values belong in logs or traces."),
     ("An error-rate alert fires at 3 a.m. when 1 of 2 requests failed. What rule change prevents this?",
      ["Lower the threshold", "Require a minimum number of requests in the window", "Alert on every error", "Remove the window"], 1,
      "Low-traffic windows produce extreme rates; a minimum volume makes the rate meaningful.")],
    task("Build the observability plan for a new service",
         "You're launching a notifications service. You'll define its logs, metrics and SLO, check an alert rule by hand against sample traffic, and write how on-call gets from a page to the root cause. Write it all in the answer box below.",
         ["An example log line",
          "Metric definitions with labels",
          "The SLO and its error budget",
          "The firing and resolving seconds, and why t = 20 stays quiet",
          "Two alert rules",
          "A dashboard sketch and a numbered investigation"],
         ["The log line carries a trace ID and a request ID, and no secret or personal data",
          "Every metric label has a bounded set of values",
          "Error budget: 2,000 failed notifications per 30 days (0.1% of 2,000,000)",
          "Fires at t = 4 (2 errors in 5 requests, 40%) and resolves at t = 9 (1 in 5, 20%); at t = 20 the window holds 1 request, below the minimum of 4",
          "The paging alert is on a user-facing symptom with volume and duration guards; the cause alert only opens a ticket",
          "The investigation moves from metrics to logs to a trace using the trace ID"],
         minutes=40,
         steps=[
             "**Write one example log line** as structured JSON with at least: time, level, service, trace ID, request ID, message, and one field specific to notifications (such as the channel). No personal data and no secrets.",
             "**Define the RED metrics**: names, type (counter or histogram) and labels. Every label must have a small, fixed set of values: no user IDs or notification IDs.",
             "**Set the SLO and error budget.** 99.9% of notifications are delivered over 30 days, and the service sends 2,000,000 in 30 days. Give the error budget as a number of failed notifications.",
             "**Check an alert rule by hand.** At each distinct second `t` in the logs, the window holds the logs with `t - 5 < time <= t`; an error is a status of 500 or more; the condition holds when the window has at least 4 requests and errors are more than 30% of them. Logs (`time: status`): 0: 200, 1: 200, 2: 500, 3: 200, 4: 503, 5: 500, 6: 200, 7: 200, 8: 200, 9: 200, 10: 200, 11: 200, 12: 502, 13: 200, 20: 500. Give the second it starts firing and the second it resolves, and say why t = 20 does not fire.",
             "**Write two alerts** with exact rules: one that pages (a symptom users feel, with a minimum volume and a duration) and one that opens a ticket (a cause, such as a growing queue).",
             "**Sketch the dashboard and the investigation**: the rows of the Grafana dashboard, then a numbered walk from the page to the root cause through metrics, logs and a trace, naming the ID that links each hop.",
         ],
         template="""Log line
{"time": "...", "level": "...", "service": "notifications", ...}

Metrics
name | type | labels

SLO:
Error budget:

Alert check
t  | requests in window | errors | condition
0  | 1                  | 0      | no
1  |                    |        |
fires at:
resolves at:
why t = 20 stays quiet:

Alerts
page:
ticket:

Dashboard rows:
Investigation
1.
"""),
)

lesson(
    "CI/CD and deployment strategies",
    "Continuous integration builds and tests every change; continuous delivery keeps the main branch always releasable and deploys it through automated pipelines. Deployment strategies limit the blast radius of a bad release: rolling updates replace instances gradually, blue-green switches traffic between two full environments, and canaries send a small percentage of traffic to the new version and promote or roll back based on metrics. Feature flags separate deploying code from releasing features.",
    ["Build once, test, sign and promote the same artefact through every environment.",
     "Rolling updates are cheap but mix versions; blue-green switches instantly and rolls back instantly at double the cost.",
     "Canaries compare new against baseline on error rate and latency at increasing traffic weights.",
     "Automate the promote or rollback decision; humans are slow and optimistic at 2 a.m.",
     "Database changes use expand-and-contract so old and new versions run at the same time.",
     "Feature flags decouple deploy from release and give a kill switch without redeploying."],
    [("A canary at 5% traffic shows 3% errors while the baseline shows 0.5%, with plenty of requests. What should the controller do?",
      ["Promote, it is only 5%", "Roll back automatically", "Wait a week", "Double the traffic"], 1,
      "The canary is about six times worse with enough data; automated rollback is exactly what canaries are for."),
     ("Which strategy gives the fastest full rollback?",
      ["Rolling update", "Blue-green (switch traffic back to the old environment)", "Recreate", "Manual SSH deploy"], 1,
      "The old environment is still running, so rollback is a routing switch."),
     ("Version 2 renames a database column. How do you deploy it without downtime?",
      ["Rename the column and deploy at once", "Expand-and-contract: add the new column, write both, migrate reads, then drop the old one in a later release", "Stop all traffic during the migration", "Use a feature flag only"], 1,
      "During rollout both versions run, so the schema must support both until the old version is gone."),
     ("Why does canary analysis require a minimum number of requests?",
      ["To save money", "Rates from tiny samples are noise and cause false promotes or rollbacks", "Kubernetes needs it", "To slow down releases"], 1,
      "Statistical decisions need enough data; one error in 10 requests is not a 10% error rate you can trust.")],
    task("Design the delivery pipeline for the orders service",
         "You'll design the pipeline that takes the orders service from commit to 100% of production traffic, check a canary's decisions by hand, and plan a column rename that ships safely. Write it all in the answer box below.",
         ["The pipeline with a gate per stage",
          "One row per canary observation",
          "The canary configuration",
          "A numbered release plan for the rename",
          "A numbered rollback runbook"],
         ["The same signed image digest is promoted through every environment; nothing is rebuilt per environment",
          "(0) wait at 5, because 300 < 500 requests. (1) pass: 0.5% is under the 2% limit and 210 under 240 ms, so weight 25. (2) pass: 0.75% under 2% and 230 under 246 ms, so weight 50. (3) roll back at weight 50 for latency: 260 > 252 ms",
          "Rollback is automatic once a threshold is crossed with enough requests",
          "Every release keeps the schema compatible with the previous version: add buyer_name, write both, backfill, move reads, and drop customer_name only in a later release",
          "The runbook redeploys the last good digest or switches the flag off"],
         minutes=40,
         steps=[
             "**Draw the pipeline** as a numbered list of stages from commit to production, with the gate that must pass to leave each stage. Build the image once, sign it, and promote that same image by digest through dev, staging and production.",
             "**Run the canary analysis by hand.** Weights 5, 25, 50, 100; the canary starts at 5. Each observation is canary requests, errors, p99 ms; then baseline requests, errors, p99 ms. Rules, in order: if canary requests are below 500, wait at the same weight; roll back for error rate if canary errors / requests > max(baseline errors / requests, 0.01) x 2; else roll back for latency if canary p99 > baseline p99 x 1.2; else advance (passing at 100 promotes). Observations: (0) 300, 2, 190; 15000, 60, 200. (1) 800, 4, 210; 15000, 60, 200. (2) 4000, 30, 230; 12000, 60, 205. (3) 8000, 40, 260; 8000, 32, 210. Write one row per observation: the limits you compared against, the decision, and the weight after it.",
             "**Write the canary configuration** for production: weights, the metrics compared, thresholds, minimum sample, and how long each step lasts. Say in one sentence why the decision is automated.",
             "**Plan the column rename** from `customer_name` to `buyer_name` with expand and contract, as numbered releases. For each release, say why the previous version of the service still works.",
             "**Write the rollback runbook** for when automation fails: numbered steps, including how to find the last good image digest and how a feature flag can switch the feature off without a redeploy.",
         ],
         template="""Pipeline
1. build:                 gate:
2.

Canary (min 500 requests, error ratio 2, latency ratio 1.2)
obs | error rate (canary / limit) | p99 (canary / limit) | decision | weight after
0   |                             |                      |          |
1   |                             |                      |          |
2   |                             |                      |          |
3   |                             |                      |          |

Canary configuration:

Rename releases
1.

Rollback runbook
1.
"""),
)


# ---------------------------------------------------------------------------------------------------------------
# Build
# ---------------------------------------------------------------------------------------------------------------
def run_python(p, code, inp):
    ns = {"__name__": "solution"}
    exec(compile(code, "solution.py", "exec"), ns)
    if p["kind"] == "class":
        cls = ns[p["class"]["python"]]
        ops = copy.deepcopy(inp)
        inst = cls(*ops[0][1:])
        got = [None]
        for op in ops[1:]:
            got.append(getattr(inst, op[0])(*op[1:]))
        return harness.canon(got)
    return harness.canon(ns[p["function"]["python"]](*copy.deepcopy(inp)))


def show(x):
    return json.dumps(x, separators=(", ", ": "))


def build_problem(spec):
    p = {k: v for k, v in spec.items() if k != "tests"}
    p.setdefault("compare", "exact")
    tests = []
    for inp, sample in spec["tests"]:
        expected = run_python(p, p["solution"]["python"], inp)
        t = {"ops": inp} if p["kind"] == "class" else {"args": inp}
        t["expected"] = expected
        if sample:
            t["sample"] = True
        tests.append(t)
    p["tests"] = tests
    examples = []
    for t in tests:
        if not t.get("sample"):
            continue
        if p["kind"] == "class":
            inp = " -> ".join(f"{op[0]}({', '.join(show(a) for a in op[1:])})" for op in t["ops"])
        else:
            inp = ", ".join(f"{n} = {show(a)}" for n, a in zip(p["params"], t["args"]))
        examples.append({"input": inp, "output": show(t["expected"])})
    p["examples"] = examples
    order = ["id", "lesson", "title", "difficulty", "kind", "function", "class", "params", "statement", "examples",
             "constraints", "hints", "starter", "solution", "compare", "tests"]
    return {k: p[k] for k in order if k in p}


def check(problems, lessons):
    problems_ok = True
    assert len(lessons) == 20 and len(problems) == 20
    for p in problems:
        n = len(p["tests"])
        s = sum(1 for t in p["tests"] if t.get("sample"))
        assert 6 <= n <= 12, (p["id"], n)
        assert 1 <= s <= 3, (p["id"], s)
        res = json.loads(harness.run(json.dumps(p), p["solution"]["python"], json.dumps(p["tests"])))
        if not all(r["ok"] for r in res):
            print("solution fails:", p["id"]); problems_ok = False
        res = json.loads(harness.run(json.dumps(p), p["starter"]["python"], json.dumps(p["tests"])))
        if all(r["ok"] for r in res):
            print("starter passes every test:", p["id"]); problems_ok = False
    for l in lessons:
        assert 4 <= len(l["keyPoints"]) <= 6, l["id"]
        assert len(l["quiz"]) == 4, l["id"]
    return problems_ok


def main():
    titles = ["Monolith vs microservices", "Service boundaries (DDD)", "Database per service", "Synchronous communication",
              "Asynchronous communication", "API gateway", "Service discovery", "Load balancing", "Circuit breaker",
              "Retries, timeouts, backoff", "Saga pattern", "Event sourcing", "CQRS", "Outbox pattern", "Containers (Docker)",
              "Orchestration (Kubernetes)", "Configuration and secrets", "Distributed tracing",
              "Centralised logging and monitoring", "CI/CD and deployment strategies"]
    problems = [build_problem(s) for s in PROBLEMS]
    lessons = []
    for i, (l, p) in enumerate(zip(LESSONS, problems)):
        lid = f"micro-{i + 1:02d}"
        assert l["title"] == titles[i], (l["title"], titles[i])
        assert p["lesson"] == lid, p["id"]
        lessons.append({"id": lid, "title": l["title"], "summary": l["summary"], "keyPoints": l["keyPoints"],
                        "quiz": l["quiz"], "assignment": l["assignment"], "problem": p["id"]})
    ok = check(problems, lessons)
    (ROOT / "content/lessons/micro.json").write_text(json.dumps(lessons, indent=2, ensure_ascii=False) + "\n")
    (ROOT / "content/problems/micro.json").write_text(json.dumps(problems, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {len(lessons)} lessons and {len(problems)} problems" + ("" if ok else " (with problems, see above)"))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
