"""Build the Production engineering course content.

    python3 tools/content/prod_build.py

Writes content/lessons/prod.json and content/problems/prod.json. Expected values for every test are computed by
running the Python reference solution, and every starter is checked to fail at least one test (the JavaScript
reference is then checked against the same expectations by `node tools/validate.mjs prod`).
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


# Toy hash used by problems 01 and 04 (32-bit FNV-1a, hex). Deliberately NOT a password hash or a real HMAC: it only
# lets the exercises run identically in JavaScript and Python without a crypto library.
def _fnv(s):
    h = 2166136261
    for ch in s:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return format(h, "08x")


def _stored(salt, password, n):
    d = salt + ":" + password
    for _ in range(n):
        d = _fnv(d)
    return f"fnv${n}${salt}${d}"


def _sign(secret, timestamp, body):
    return _fnv(secret + _fnv(secret + str(timestamp) + "." + body))


TOY_HASH_JS = '''function toyHash(s) {
  // 32-bit FNV-1a as 8 hex chars. A stand-in for a real slow hash (bcrypt, scrypt, Argon2id).
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(8, "0");
}
'''
TOY_HASH_PY = '''def toy_hash(s):
    # 32-bit FNV-1a as 8 hex chars. A stand-in for a real slow hash (bcrypt, scrypt, Argon2id).
    h = 2166136261
    for ch in s:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return format(h, "08x")
'''

# ---------------------------------------------------------------------------------------------------------------
# 01  Authentication: verify a salted, iterated password hash
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-01-verify-password", lesson="prod-01", title="Verify a salted password hash", difficulty="Easy",
    kind="function", function={"javascript": "verifyPassword", "python": "verify_password"},
    params=["stored", "attempt", "minIterations"],
    statement="""A login endpoint never stores or compares plain passwords. It stores a record like `fnv$<iterations>$<salt>$<hash>` and, at login, recomputes the hash from the attempt and compares.

The hash is computed like this (the helper `toyHash` / `toy_hash` is given in the starter):
- start with `d = salt + ":" + attempt`
- repeat `iterations` times: `d = toyHash(d)`
- the final `d` (8 hex characters) is the hash.

Return `{"ok": ..., "rehash": ...}`:
- `ok` is `true` when the record is well formed and the recomputed hash equals the stored one. Compare in **constant time**: look at every character and combine the differences, never return at the first mismatch (an early exit leaks how many leading characters matched through timing).
- `rehash` is `true` only when `ok` is true and the record's iteration count is below `minIterations`. This is how real systems upgrade the work factor: on a successful login you have the plain password in hand, so you re-hash it with the new cost.

A record is malformed (so `ok` and `rehash` are both `false`) unless it has exactly 4 `$`-separated parts, the first is `fnv`, and the iteration count is a whole number of at least 1 written with digits only.

The toy hash is fast and only 32 bits: it exists so the exercise runs in the browser. In production use Argon2id, scrypt or bcrypt.""",
    constraints=["all strings are ASCII", "1 <= iterations <= 2000 in well-formed records", "1 <= minIterations <= 10^4"],
    hints=["Split on `$` and validate before hashing anything.",
           "Constant-time compare: `diff |= a[i] XOR b[i]` over every index, then check `diff == 0` (lengths must match first; the hash length is public, so checking it is fine)."],
    starter={"javascript": TOY_HASH_JS + "\nfunction verifyPassword(stored, attempt, minIterations) {\n  // your code\n  return { ok: false, rehash: false };\n}\n",
             "python": TOY_HASH_PY + "\n\ndef verify_password(stored, attempt, min_iterations):\n    # your code\n    return {\"ok\": False, \"rehash\": False}\n"},
    solution={"javascript": TOY_HASH_JS + r'''
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function verifyPassword(stored, attempt, minIterations) {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "fnv" || !/^[0-9]+$/.test(parts[1]) || Number(parts[1]) < 1) {
    return { ok: false, rehash: false };
  }
  const n = Number(parts[1]);
  let d = parts[2] + ":" + attempt;
  for (let i = 0; i < n; i++) d = toyHash(d);
  const ok = constantTimeEqual(d, parts[3]);
  return { ok, rehash: ok && n < minIterations };
}
''', "python": TOY_HASH_PY + r'''

def constant_time_equal(a, b):
    if len(a) != len(b):
        return False
    diff = 0
    for x, y in zip(a, b):
        diff |= ord(x) ^ ord(y)
    return diff == 0


def verify_password(stored, attempt, min_iterations):
    parts = stored.split("$")
    if len(parts) != 4 or parts[0] != "fnv" or not all(c in "0123456789" for c in parts[1]) or parts[1] == "" or int(parts[1]) < 1:
        return {"ok": False, "rehash": False}
    n = int(parts[1])
    d = parts[2] + ":" + attempt
    for _ in range(n):
        d = toy_hash(d)
    ok = constant_time_equal(d, parts[3])
    return {"ok": ok, "rehash": ok and n < min_iterations}
'''},
    tests=[
        ([_stored("x9Qa", "hunter2", 100), "hunter2", 100], True),
        ([_stored("x9Qa", "hunter2", 100), "hunter3", 100], True),
        ([_stored("s4lt", "correct horse", 20), "correct horse", 500], True),
        ([_stored("s4lt", "correct horse", 20), "Correct horse", 500], False),
        ([_stored("ab", "", 5), "", 5], False),
        ([_stored("x9Qa", "hunter2", 100).replace("fnv$", "md5$"), "hunter2", 100], False),
        (["fnv$0$x9Qa$811c9dc5", "hunter2", 1], False),
        (["fnv$1e2$x9Qa$811c9dc5", "hunter2", 1], False),
        (["fnv$100$x9Qa", "hunter2", 1], False),
        ([_stored("x9Qa", "hunter2", 100)[:-1], "hunter2", 100], False),
        ([_stored("x9Qa", "hunter2", 100).replace("$x9Qa$", "$x9Qb$"), "hunter2", 100], False),
        ([_stored("pepper", "pw", 1000), "pw", 1000], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 02  Authorization: RBAC with role inheritance, 401 vs 403
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-02-rbac", lesson="prod-02", title="RBAC with role inheritance", difficulty="Medium",
    kind="function", function={"javascript": "authorize", "python": "authorize"},
    params=["roles", "userRoles", "requests"],
    statement="""Every request must be authorised on the server, on every call, against the caller's roles. Implement the check.

`roles` maps a role name to `{"permissions": [...], "inherits": [...]}` (both lists may be missing). A role has its own permissions plus every permission of the roles it inherits, transitively. Inheritance may contain cycles (a misconfiguration); your code must still terminate. Roles that are not defined grant nothing.

A permission is `resource:action`, for example `invoices:read`. A granted permission matches a wanted one when it is equal, when it is `resource:*` with the same resource, or when it is `*`.

`userRoles` maps a user id to a list of role names. `requests` is a list of `[user, permission]` pairs. For each request return an HTTP status:
- `401` when `user` is `null` (not authenticated: we do not know who you are),
- `403` when the user is known (or unknown to `userRoles`) but no role grants the permission (authenticated, not allowed),
- `200` when allowed.

Deny by default: anything not explicitly granted is a 403.""",
    constraints=["at most 30 roles and 50 requests", "role names and permissions contain no spaces"],
    hints=["Collect a user's effective permissions with a DFS over `inherits`, keeping a `seen` set so cycles stop.",
           "`resource:*` matches when the wanted permission's part before `:` equals `resource`."],
    starter={"javascript": "function authorize(roles, userRoles, requests) {\n  // your code\n  return requests.map(() => 200);\n}\n",
             "python": "def authorize(roles, user_roles, requests):\n    # your code\n    return [200 for _ in requests]\n"},
    solution={"javascript": r'''function authorize(roles, userRoles, requests) {
  function collect(role, seen, out) {
    if (seen.has(role) || !(role in roles)) return;
    seen.add(role);
    for (const p of roles[role].permissions || []) out.add(p);
    for (const parent of roles[role].inherits || []) collect(parent, seen, out);
  }
  const matches = (granted, wanted) =>
    granted === "*" || granted === wanted ||
    (granted.endsWith(":*") && wanted.split(":")[0] === granted.slice(0, -2));
  return requests.map(([user, perm]) => {
    if (user === null) return 401;
    const seen = new Set(), granted = new Set();
    for (const r of userRoles[user] || []) collect(r, seen, granted);
    for (const g of granted) if (matches(g, perm)) return 200;
    return 403;
  });
}
''', "python": r'''def authorize(roles, user_roles, requests):
    def collect(role, seen, out):
        if role in seen or role not in roles:
            return
        seen.add(role)
        out.update(roles[role].get("permissions", []))
        for parent in roles[role].get("inherits", []):
            collect(parent, seen, out)

    def matches(granted, wanted):
        if granted == "*" or granted == wanted:
            return True
        return granted.endswith(":*") and wanted.split(":")[0] == granted[:-2]

    out = []
    for user, perm in requests:
        if user is None:
            out.append(401)
            continue
        seen, granted = set(), set()
        for r in user_roles.get(user, []):
            collect(r, seen, granted)
        out.append(200 if any(matches(g, perm) for g in granted) else 403)
    return out
'''},
    tests=[
        ([{"viewer": {"permissions": ["invoices:read"]}, "editor": {"permissions": ["invoices:write"], "inherits": ["viewer"]}},
          {"ann": ["editor"], "bob": ["viewer"]},
          [["ann", "invoices:read"], ["bob", "invoices:write"], [None, "invoices:read"], ["ann", "invoices:write"]]], True),
        ([{"admin": {"permissions": ["*"]}, "support": {"permissions": ["tickets:*"]}},
          {"root": ["admin"], "sam": ["support"]},
          [["sam", "tickets:close"], ["sam", "users:delete"], ["root", "users:delete"]]], True),
        ([{"a": {"permissions": ["x:read"], "inherits": ["b"]}, "b": {"permissions": ["y:read"], "inherits": ["a"]}},
          {"u": ["a"]}, [["u", "y:read"], ["u", "x:read"], ["u", "z:read"]]], False),
        ([{"viewer": {"permissions": ["docs:read"]}}, {}, [["stranger", "docs:read"], [None, "docs:read"]]], False),
        ([{"viewer": {"permissions": ["docs:read"]}}, {"u": ["ghost-role", "viewer"]}, [["u", "docs:read"], ["u", "docs:write"]]], False),
        ([{"r1": {"inherits": ["r2"]}, "r2": {"inherits": ["r3"]}, "r3": {"permissions": ["billing:refund"]}},
          {"u": ["r1"], "v": ["r2"], "w": []}, [["u", "billing:refund"], ["v", "billing:refund"], ["w", "billing:refund"]]], False),
        ([{"support": {"permissions": ["tickets:*"]}}, {"s": ["support"]}, [["s", "ticketsx:read"], ["s", "tickets:read"]]], False),
        ([{"r": {"permissions": ["a:b"]}}, {"u": ["r"]}, []], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 03  API integration: when (and how long) to retry
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-03-retry-plan", lesson="prod-03", title="Safe retries for an outbound call", difficulty="Medium",
    kind="function", function={"javascript": "retryPlan", "python": "retry_plan"},
    params=["method", "idempotencyKey", "outcomes", "base", "cap", "maxAttempts", "jitters"],
    statement="""Your service calls a payment provider. Simulate the client's retry policy against a scripted list of `outcomes`: `outcomes[i]` is what attempt `i + 1` gets back, either an HTTP status code (a number) or the string `"timeout"`.

Rules, applied after each attempt:
- A `2xx` status is success: stop.
- Retryable failures are `"timeout"`, `408`, `429`, `500`, `502`, `503` and `504`. Every other status (`400`, `401`, `404`, `409`, `422`, `501`, ...) is permanent: stop.
- A request is **safe to repeat** if its method is `GET`, `HEAD`, `PUT`, `DELETE` or `OPTIONS`, or if it carries an `idempotencyKey` (not `null`). An unsafe request (for example `POST` without a key) may only be retried after a `429`, because the server rejected it before doing any work; after a timeout or 5xx it may already have charged the card, so stop.
- Stop when `maxAttempts` attempts have been made, or when `outcomes` runs out.
- Otherwise wait before the next attempt. Retry number `r` (0 for the first retry) waits `floor(jitters[r] * min(cap, base * 2^r))` milliseconds (full jitter, with the random numbers passed in).

Return `{"attempts": number of attempts made, "delays": [waits in order], "result": the last outcome}`.""",
    constraints=["1 <= maxAttempts <= 10", "1 <= outcomes.length <= 10", "jitters has at least maxAttempts - 1 values in [0, 1]"],
    hints=["Decide first whether the request is safe to repeat; that decides which failures are retryable.",
           "Cap before applying the jitter: `min(cap, base * 2^r)` is the ceiling, the jitter picks a point below it."],
    starter={"javascript": "function retryPlan(method, idempotencyKey, outcomes, base, cap, maxAttempts, jitters) {\n  // your code\n  return { attempts: 1, delays: [], result: outcomes[0] };\n}\n",
             "python": "def retry_plan(method, idempotency_key, outcomes, base, cap, max_attempts, jitters):\n    # your code\n    return {\"attempts\": 1, \"delays\": [], \"result\": outcomes[0]}\n"},
    solution={"javascript": r'''function retryPlan(method, idempotencyKey, outcomes, base, cap, maxAttempts, jitters) {
  const RETRYABLE = new Set(["timeout", 408, 429, 500, 502, 503, 504]);
  const safe = ["GET", "HEAD", "PUT", "DELETE", "OPTIONS"].includes(method) || idempotencyKey !== null;
  const delays = [];
  let attempts = 0, last = null;
  for (const o of outcomes) {
    attempts++;
    last = o;
    if (typeof o === "number" && o >= 200 && o < 300) break;
    if (!RETRYABLE.has(o)) break;
    if (!safe && o !== 429) break;
    if (attempts >= maxAttempts || attempts >= outcomes.length) break;
    const r = delays.length;
    delays.push(Math.floor(jitters[r] * Math.min(cap, base * 2 ** r)));
  }
  return { attempts, delays, result: last };
}
''', "python": r'''def retry_plan(method, idempotency_key, outcomes, base, cap, max_attempts, jitters):
    retryable = {"timeout", 408, 429, 500, 502, 503, 504}
    safe = method in ("GET", "HEAD", "PUT", "DELETE", "OPTIONS") or idempotency_key is not None
    delays = []
    attempts, last = 0, None
    for o in outcomes:
        attempts += 1
        last = o
        if isinstance(o, int) and 200 <= o < 300:
            break
        if o not in retryable:
            break
        if not safe and o != 429:
            break
        if attempts >= max_attempts or attempts >= len(outcomes):
            break
        r = len(delays)
        delays.append(int(jitters[r] * min(cap, base * 2 ** r)))
    return {"attempts": attempts, "delays": delays, "result": last}
'''},
    tests=[
        (["GET", None, [503, "timeout", 200], 100, 2000, 5, [1, 0.5, 0.5, 0.5]], True),
        (["POST", None, ["timeout", 200], 100, 2000, 5, [1, 1, 1, 1]], True),
        (["POST", "key-7f3a", ["timeout", 502, 201], 100, 2000, 5, [0.5, 0.25, 1, 1]], True),
        (["POST", None, [429, 429, 201], 200, 1000, 4, [1, 1, 1]], False),
        (["GET", None, [500, 500, 500, 500, 500, 500], 100, 300, 4, [1, 1, 1, 1, 1]], False),
        (["PUT", None, [404, 200], 100, 1000, 3, [1, 1]], False),
        (["DELETE", None, [501, 200], 100, 1000, 3, [1, 1]], False),
        (["GET", None, [200], 100, 1000, 3, [1, 1]], False),
        (["PATCH", None, [503, 200], 100, 1000, 3, [1, 1]], False),
        (["GET", None, ["timeout", "timeout", "timeout"], 1000, 30000, 10, [0.9, 0.1, 0.7]], False),
        (["POST", "k", [408, 504, 409], 50, 1000, 6, [0.2, 0.4, 0.6, 0.8, 1]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 04  Webhooks: verify, reject replays, dedupe, ack fast and queue
# ---------------------------------------------------------------------------------------------------------------
WH_SECRET = "whsec_9f2c"
problem(
    id="prod-04-webhook-receiver", lesson="prod-04", title="Webhook receiver: verify, dedupe, queue", difficulty="Medium",
    kind="class", **{"class": {"javascript": "WebhookReceiver", "python": "WebhookReceiver"}},
    statement="""Build the receiving end of a webhook the way Stripe-style providers expect it to work.

`WebhookReceiver(secret, tolerance)`. The provider signs each delivery with `signature = toyHash(secret + toyHash(secret + timestamp + "." + body))`, where `timestamp` is written as a decimal integer (the helper is in the starter; it stands in for HMAC-SHA256).

`receive(eventId, timestamp, body, signature, now)` returns one of:
- `"invalid-signature"` when the signature does not match (compare in constant time). Checked first: an unsigned request tells you nothing.
- `"stale"` when `|now - timestamp| > tolerance` seconds: a captured request being replayed later. The timestamp is inside the signed message, so an attacker cannot refresh it.
- `"duplicate"` when this `eventId` was already accepted: delivery is at-least-once, so the same event arrives again after a timeout. You still answer 2xx so the sender stops retrying, but you do not process it twice.
- `"accepted"` otherwise: remember the id and put it on the work queue. Do no slow work here; answer within the sender's timeout.

`drain(n)` removes and returns up to `n` queued event ids in arrival order (what a background worker would pick up).""",
    constraints=["all strings are ASCII", "at most 100 operations", "0 <= tolerance <= 3600"],
    hints=["Order matters: signature, then freshness, then dedupe. Only accepted events are remembered.",
           "Keep a set of accepted ids and a FIFO list for the queue."],
    starter={"javascript": TOY_HASH_JS + "\nclass WebhookReceiver {\n  constructor(secret, tolerance) {}\n  receive(eventId, timestamp, body, signature, now) { return \"accepted\"; }\n  drain(n) { return []; }\n}\n",
             "python": TOY_HASH_PY + "\n\nclass WebhookReceiver:\n    def __init__(self, secret, tolerance):\n        pass\n\n    def receive(self, event_id, timestamp, body, signature, now):\n        return \"accepted\"\n\n    def drain(self, n):\n        return []\n"},
    solution={"javascript": TOY_HASH_JS + r'''
class WebhookReceiver {
  constructor(secret, tolerance) {
    this.secret = secret; this.tolerance = tolerance;
    this.seen = new Set(); this.queue = [];
  }
  static equal(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }
  receive(eventId, timestamp, body, signature, now) {
    const expected = toyHash(this.secret + toyHash(this.secret + String(timestamp) + "." + body));
    if (!WebhookReceiver.equal(expected, signature)) return "invalid-signature";
    if (Math.abs(now - timestamp) > this.tolerance) return "stale";
    if (this.seen.has(eventId)) return "duplicate";
    this.seen.add(eventId);
    this.queue.push(eventId);
    return "accepted";
  }
  drain(n) { return this.queue.splice(0, n); }
}
''', "python": TOY_HASH_PY + r'''

class WebhookReceiver:
    def __init__(self, secret, tolerance):
        self.secret = secret
        self.tolerance = tolerance
        self.seen = set()
        self.queue = []

    @staticmethod
    def _equal(a, b):
        if len(a) != len(b):
            return False
        diff = 0
        for x, y in zip(a, b):
            diff |= ord(x) ^ ord(y)
        return diff == 0

    def receive(self, event_id, timestamp, body, signature, now):
        expected = toy_hash(self.secret + toy_hash(self.secret + str(timestamp) + "." + body))
        if not self._equal(expected, signature):
            return "invalid-signature"
        if abs(now - timestamp) > self.tolerance:
            return "stale"
        if event_id in self.seen:
            return "duplicate"
        self.seen.add(event_id)
        self.queue.append(event_id)
        return "accepted"

    def drain(self, n):
        out, self.queue = self.queue[:n], self.queue[n:]
        return out
'''},
    tests=[
        ([["WebhookReceiver", WH_SECRET, 300],
          ["receive", "evt_1", 1000, '{"type":"invoice.paid"}', _sign(WH_SECRET, 1000, '{"type":"invoice.paid"}'), 1002],
          ["receive", "evt_1", 1000, '{"type":"invoice.paid"}', _sign(WH_SECRET, 1000, '{"type":"invoice.paid"}'), 1030],
          ["receive", "evt_2", 1005, '{"type":"invoice.paid"}', _sign("wrong", 1005, '{"type":"invoice.paid"}'), 1006],
          ["drain", 10]], True),
        ([["WebhookReceiver", WH_SECRET, 300],
          ["receive", "evt_9", 1000, "{}", _sign(WH_SECRET, 1000, "{}"), 1400],
          ["receive", "evt_9", 1000, "{}", _sign(WH_SECRET, 1000, "{}"), 1300],
          ["drain", 1]], True),
        ([["WebhookReceiver", WH_SECRET, 60],
          ["receive", "a", 50, "x", _sign(WH_SECRET, 50, "y"), 50],
          ["receive", "a", 50, "y", _sign(WH_SECRET, 50, "y"), 50],
          ["receive", "a", 51, "y", _sign(WH_SECRET, 50, "y"), 51],
          ["drain", 5]], False),
        ([["WebhookReceiver", WH_SECRET, 10],
          ["receive", "e1", 100, "a", _sign(WH_SECRET, 100, "a"), 100],
          ["receive", "e2", 101, "b", _sign(WH_SECRET, 101, "b"), 101],
          ["receive", "e3", 102, "c", _sign(WH_SECRET, 102, "c"), 102],
          ["drain", 2], ["receive", "e2", 103, "b", _sign(WH_SECRET, 103, "b"), 103], ["drain", 2], ["drain", 2]], False),
        ([["WebhookReceiver", WH_SECRET, 0],
          ["receive", "e1", 100, "a", _sign(WH_SECRET, 100, "a"), 101],
          ["receive", "e1", 100, "a", _sign(WH_SECRET, 100, "a"), 100],
          ["receive", "e2", 200, "b", _sign(WH_SECRET, 200, "b"), 199]], False),
        ([["WebhookReceiver", WH_SECRET, 300],
          ["receive", "e1", 100, "a", _sign(WH_SECRET, 100, "a").upper(), 100],
          ["receive", "e1", 100, "a", _sign(WH_SECRET, 100, "a")[:7], 100],
          ["receive", "e1", 100, "a", "", 100], ["drain", 3]], False),
        ([["WebhookReceiver", "other-secret", 300],
          ["receive", "e1", 100, "a", _sign(WH_SECRET, 100, "a"), 100],
          ["receive", "e1", 100, "a", _sign("other-secret", 100, "a"), 100]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 05  Rate limiting: token bucket per key with 429 + Retry-After
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-05-rate-limiter", lesson="prod-05", title="Per-key token bucket with Retry-After", difficulty="Medium",
    kind="class", **{"class": {"javascript": "RateLimiter", "python": "RateLimiter"}},
    statement="""Implement the limiter an API gateway runs in front of every route, keyed by API key (or user id, or IP).

`RateLimiter(capacity, interval)`: each key has its own bucket of at most `capacity` tokens; one token is added every `interval` seconds. A key seen for the first time starts with a full bucket. Times are whole seconds and never go backwards.

`hit(key, t)` handles one request and returns a pair:
- `[200, remaining]` if a token was available: take it, `remaining` is the tokens left;
- `[429, retryAfter]` otherwise, where `retryAfter` is the whole number of seconds until the next token arrives (what you would put in the `Retry-After` header).

Refill in whole tokens only, so everything stays integer: remember, per key, the token count and the time `last` from which the next token is being earned. When a bucket is full, refilling is paused, so a key that is idle for an hour cannot bank more than `capacity` tokens and `last` moves to the current time. When `k` whole intervals have passed since `last`, add `k` tokens (capped) and move `last` forward by `k * interval` (or to `t` if the bucket became full).""",
    constraints=["1 <= capacity <= 1000", "1 <= interval <= 3600", "at most 200 operations"],
    hints=["Refill lazily on each hit: `k = floor((t - last) / interval)`.",
           "Retry-After is `last + interval - t` when the bucket is empty."],
    starter={"javascript": "class RateLimiter {\n  constructor(capacity, interval) {}\n  hit(key, t) { return [200, 0]; }\n}\n",
             "python": "class RateLimiter:\n    def __init__(self, capacity, interval):\n        pass\n\n    def hit(self, key, t):\n        return [200, 0]\n"},
    solution={"javascript": r'''class RateLimiter {
  constructor(capacity, interval) { this.cap = capacity; this.interval = interval; this.b = new Map(); }
  hit(key, t) {
    let [tokens, last] = this.b.get(key) || [this.cap, t];
    if (tokens >= this.cap) last = t;
    else {
      const k = Math.floor((t - last) / this.interval);
      tokens = Math.min(this.cap, tokens + k);
      last = tokens === this.cap ? t : last + k * this.interval;
    }
    if (tokens > 0) { this.b.set(key, [tokens - 1, last]); return [200, tokens - 1]; }
    this.b.set(key, [tokens, last]);
    return [429, last + this.interval - t];
  }
}
''', "python": r'''class RateLimiter:
    def __init__(self, capacity, interval):
        self.cap = capacity
        self.interval = interval
        self.b = {}

    def hit(self, key, t):
        tokens, last = self.b.get(key, (self.cap, t))
        if tokens >= self.cap:
            last = t
        else:
            k = (t - last) // self.interval
            tokens = min(self.cap, tokens + k)
            last = t if tokens == self.cap else last + k * self.interval
        if tokens > 0:
            self.b[key] = (tokens - 1, last)
            return [200, tokens - 1]
        self.b[key] = (tokens, last)
        return [429, last + self.interval - t]
'''},
    tests=[
        ([["RateLimiter", 3, 10], ["hit", "k1", 0], ["hit", "k1", 0], ["hit", "k1", 1], ["hit", "k1", 2], ["hit", "k1", 10], ["hit", "k1", 10]], True),
        ([["RateLimiter", 1, 5], ["hit", "a", 0], ["hit", "b", 0], ["hit", "a", 1], ["hit", "b", 4], ["hit", "a", 5]], True),
        ([["RateLimiter", 2, 10], ["hit", "k", 0], ["hit", "k", 1000], ["hit", "k", 1000], ["hit", "k", 1000]], False),
        ([["RateLimiter", 5, 1], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 3], ["hit", "k", 3]], False),
        ([["RateLimiter", 2, 10], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 7], ["hit", "k", 15], ["hit", "k", 15], ["hit", "k", 19], ["hit", "k", 30]], False),
        ([["RateLimiter", 3, 4], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 0], ["hit", "k", 9], ["hit", "k", 9], ["hit", "k", 11], ["hit", "k", 12]], False),
        ([["RateLimiter", 1, 60], ["hit", "x", 100], ["hit", "x", 100], ["hit", "x", 159], ["hit", "x", 160], ["hit", "x", 161]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 06  Front-end state: a reducer with derived state
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-06-todo-reducer", lesson="prod-06", title="Reducer and derived state", difficulty="Easy",
    kind="function", function={"javascript": "runActions", "python": "run_actions"},
    params=["actions"],
    statement="""In a unidirectional data flow (Redux, `useReducer`, Elm), the UI dispatches actions and a pure reducer turns `(state, action)` into the next state. Derived values are computed from state, never stored in it.

Start from `{"todos": [], "filter": "all", "nextId": 1}` and apply each action in `actions`:
- `{"type": "add", "text": s}`: trim `s`; if it is empty, ignore the action. Otherwise append `{"id": nextId, "text": trimmed, "done": false}` and increase `nextId`.
- `{"type": "toggle", "id": n}`: flip `done` of that todo (unknown ids: no change).
- `{"type": "remove", "id": n}`: remove that todo.
- `{"type": "setFilter", "value": v}`: `v` is one of `"all"`, `"active"`, `"done"`; any other value is ignored.
- `{"type": "clearDone"}`: remove every done todo.
- any other `type`: return the state unchanged.

Return `{"state": finalState, "visible": ids}` where `visible` is derived from the final state: the ids of the todos the current filter shows, in list order (`active` = not done).""",
    constraints=["0 <= actions.length <= 50"],
    hints=["Write `reducer(state, action)` that returns a new object instead of mutating, then fold it over the actions.",
           "`visible` is a pure function of the final state; do not keep a separate list in sync."],
    starter={"javascript": "function runActions(actions) {\n  const state = { todos: [], filter: \"all\", nextId: 1 };\n  // your code\n  return { state, visible: [] };\n}\n",
             "python": "def run_actions(actions):\n    state = {\"todos\": [], \"filter\": \"all\", \"nextId\": 1}\n    # your code\n    return {\"state\": state, \"visible\": []}\n"},
    solution={"javascript": r'''function reducer(state, action) {
  switch (action.type) {
    case "add": {
      const text = (action.text || "").trim();
      if (!text) return state;
      return { ...state, todos: [...state.todos, { id: state.nextId, text, done: false }], nextId: state.nextId + 1 };
    }
    case "toggle":
      return { ...state, todos: state.todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) };
    case "remove":
      return { ...state, todos: state.todos.filter((t) => t.id !== action.id) };
    case "setFilter":
      return ["all", "active", "done"].includes(action.value) ? { ...state, filter: action.value } : state;
    case "clearDone":
      return { ...state, todos: state.todos.filter((t) => !t.done) };
    default:
      return state;
  }
}

function runActions(actions) {
  const state = actions.reduce(reducer, { todos: [], filter: "all", nextId: 1 });
  const show = { all: () => true, active: (t) => !t.done, done: (t) => t.done }[state.filter];
  return { state, visible: state.todos.filter(show).map((t) => t.id) };
}
''', "python": r'''def reducer(state, action):
    kind = action.get("type")
    todos = state["todos"]
    if kind == "add":
        text = (action.get("text") or "").strip()
        if not text:
            return state
        return {**state, "todos": todos + [{"id": state["nextId"], "text": text, "done": False}], "nextId": state["nextId"] + 1}
    if kind == "toggle":
        return {**state, "todos": [{**t, "done": not t["done"]} if t["id"] == action.get("id") else t for t in todos]}
    if kind == "remove":
        return {**state, "todos": [t for t in todos if t["id"] != action.get("id")]}
    if kind == "setFilter":
        return {**state, "filter": action["value"]} if action.get("value") in ("all", "active", "done") else state
    if kind == "clearDone":
        return {**state, "todos": [t for t in todos if not t["done"]]}
    return state


def run_actions(actions):
    state = {"todos": [], "filter": "all", "nextId": 1}
    for a in actions:
        state = reducer(state, a)
    show = {"all": lambda t: True, "active": lambda t: not t["done"], "done": lambda t: t["done"]}[state["filter"]]
    return {"state": state, "visible": [t["id"] for t in state["todos"] if show(t)]}
'''},
    tests=[
        ([[{"type": "add", "text": "write tests"}, {"type": "add", "text": "ship"}, {"type": "toggle", "id": 1}, {"type": "setFilter", "value": "active"}]], True),
        ([[]], True),
        ([[{"type": "add", "text": "  "}, {"type": "add", "text": "  a  "}, {"type": "add", "text": "b"}]], False),
        ([[{"type": "add", "text": "a"}, {"type": "add", "text": "b"}, {"type": "add", "text": "c"}, {"type": "toggle", "id": 1}, {"type": "toggle", "id": 3}, {"type": "clearDone"}, {"type": "add", "text": "d"}]], False),
        ([[{"type": "add", "text": "a"}, {"type": "remove", "id": 1}, {"type": "add", "text": "b"}, {"type": "toggle", "id": 99}, {"type": "setFilter", "value": "done"}]], False),
        ([[{"type": "add", "text": "a"}, {"type": "toggle", "id": 1}, {"type": "toggle", "id": 1}, {"type": "setFilter", "value": "everything"}, {"type": "unknown"}]], False),
        ([[{"type": "add", "text": "a"}, {"type": "add", "text": "b"}, {"type": "toggle", "id": 2}, {"type": "setFilter", "value": "done"}, {"type": "setFilter", "value": "bogus"}]], False),
        ([[{"type": "add", "text": "x"}, {"type": "add", "text": "y"}, {"type": "toggle", "id": 1}, {"type": "toggle", "id": 2}, {"type": "clearDone"}, {"type": "setFilter", "value": "active"}]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 07  Redis: sorted-set leaderboard with Redis semantics
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-07-sorted-set", lesson="prod-07", title="Leaderboard on a Redis sorted set", difficulty="Medium",
    kind="class", **{"class": {"javascript": "SortedSet", "python": "SortedSet"}},
    statement="""A Redis sorted set (ZSET) keeps unique members ordered by a numeric score: the standard way to build a leaderboard. Implement the subset of its commands a leaderboard uses, with Redis's exact semantics.

`SortedSet()`, then:
- `zadd(member, score)`: set the member's score. Returns `1` if the member was new, `0` if it existed (its score is updated).
- `zincrby(member, delta)`: add `delta` to the score (a missing member starts at 0). Returns the new score.
- `zscore(member)`: the score, or `null` if absent.
- `zrevrank(member)`: 0-based rank when ordered from highest score to lowest, or `null` if absent.
- `zrevrange(start, stop)`: the members from rank `start` to rank `stop` **inclusive**, highest first. Negative indices count from the end (`-1` is the last). Out-of-range indices are clamped; if `start` ends up after `stop` or past the end, return `[]`.
- `zrem(member)`: remove; returns `1` if it was there, else `0`.

Highest-first order breaks ties between equal scores by member name in **reverse** lexicographic order (that is what Redis does for ZREVRANGE / ZREVRANK).""",
    constraints=["scores are integers", "member names are ASCII", "at most 200 operations"],
    hints=["Sorting by `(score, member)` and reversing gives exactly the Redis order.",
           "Normalise the range: `if start < 0: start += n`, same for stop, then clamp start to 0 and stop to n - 1."],
    starter={"javascript": "class SortedSet {\n  constructor() {}\n  zadd(member, score) {}\n  zincrby(member, delta) {}\n  zscore(member) {}\n  zrevrank(member) {}\n  zrevrange(start, stop) { return []; }\n  zrem(member) {}\n}\n",
             "python": "class SortedSet:\n    def __init__(self):\n        pass\n\n    def zadd(self, member, score):\n        pass\n\n    def zincrby(self, member, delta):\n        pass\n\n    def zscore(self, member):\n        pass\n\n    def zrevrank(self, member):\n        pass\n\n    def zrevrange(self, start, stop):\n        return []\n\n    def zrem(self, member):\n        pass\n"},
    solution={"javascript": r'''class SortedSet {
  constructor() { this.s = new Map(); }
  order() {
    return [...this.s].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0)).map((e) => e[0]);
  }
  zadd(member, score) { const isNew = !this.s.has(member); this.s.set(member, score); return isNew ? 1 : 0; }
  zincrby(member, delta) { const v = (this.s.get(member) || 0) + delta; this.s.set(member, v); return v; }
  zscore(member) { return this.s.has(member) ? this.s.get(member) : null; }
  zrevrank(member) { return this.s.has(member) ? this.order().indexOf(member) : null; }
  zrevrange(start, stop) {
    const o = this.order(), n = o.length;
    if (start < 0) start += n;
    if (stop < 0) stop += n;
    start = Math.max(start, 0);
    stop = Math.min(stop, n - 1);
    return start > stop ? [] : o.slice(start, stop + 1);
  }
  zrem(member) { return this.s.delete(member) ? 1 : 0; }
}
''', "python": r'''class SortedSet:
    def __init__(self):
        self.s = {}

    def _order(self):
        return [m for m, _ in sorted(self.s.items(), key=lambda kv: (kv[1], kv[0]), reverse=True)]

    def zadd(self, member, score):
        new = member not in self.s
        self.s[member] = score
        return 1 if new else 0

    def zincrby(self, member, delta):
        self.s[member] = self.s.get(member, 0) + delta
        return self.s[member]

    def zscore(self, member):
        return self.s.get(member)

    def zrevrank(self, member):
        return self._order().index(member) if member in self.s else None

    def zrevrange(self, start, stop):
        o = self._order()
        n = len(o)
        if start < 0:
            start += n
        if stop < 0:
            stop += n
        start = max(start, 0)
        stop = min(stop, n - 1)
        return [] if start > stop else o[start:stop + 1]

    def zrem(self, member):
        return 1 if self.s.pop(member, None) is not None else 0
'''},
    tests=[
        ([["SortedSet"], ["zadd", "ana", 120], ["zadd", "raj", 300], ["zadd", "li", 120], ["zrevrange", 0, -1], ["zrevrank", "ana"], ["zadd", "ana", 500], ["zrevrange", 0, 1]], True),
        ([["SortedSet"], ["zincrby", "p1", 10], ["zincrby", "p1", 5], ["zscore", "p1"], ["zscore", "nobody"], ["zrevrank", "nobody"]], True),
        ([["SortedSet"], ["zadd", "a", 1], ["zadd", "b", 2], ["zadd", "c", 3], ["zrevrange", -2, -1], ["zrevrange", 1, 100], ["zrevrange", 5, 10], ["zrevrange", 2, 1]], False),
        ([["SortedSet"], ["zadd", "x", 5], ["zadd", "x", 5], ["zrem", "x"], ["zrem", "x"], ["zrevrange", 0, -1]], False),
        ([["SortedSet"], ["zadd", "a", 10], ["zadd", "b", 10], ["zadd", "c", 10], ["zrevrange", 0, -1], ["zrevrank", "a"], ["zrevrank", "c"]], False),
        ([["SortedSet"], ["zadd", "a", -5], ["zincrby", "a", 3], ["zadd", "b", 0], ["zincrby", "c", -1], ["zrevrange", 0, -1], ["zrevrange", -100, 0]], False),
        ([["SortedSet"], ["zrevrange", 0, -1], ["zincrby", "solo", 0], ["zscore", "solo"], ["zrevrank", "solo"]], False),
        ([["SortedSet"], ["zadd", "m1", 50], ["zadd", "m2", 70], ["zadd", "m3", 60], ["zincrby", "m1", 25], ["zrevrank", "m1"], ["zrevrank", "m2"], ["zrem", "m2"], ["zrevrange", 0, 0]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 08  Caching: cache-aside with TTL, LRU eviction and invalidate-on-write
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-08-cache-aside", lesson="prod-08", title="Cache-aside with TTL and LRU", difficulty="Hard",
    kind="class", **{"class": {"javascript": "CacheAside", "python": "CacheAside"}},
    statement="""Implement the cache-aside pattern in front of a slow database: the application checks the cache, and on a miss reads the database and fills the cache itself.

`CacheAside(capacity, ttl, db)`: `db` is an object of key -> value standing in for the database (copy it; writes go to your copy).

- `read(key, t)` returns `[value, "hit"]` when the key is cached and fresh, else `[value, "miss"]` after loading it from the database. An entry filled at time `s` is fresh while `t - s < ttl`; an expired entry is dropped and counts as a miss. Keys missing from the database return `[null, "miss"]` and are **not** cached. Every hit or fill makes the key the most recently used.
- After a fill, if more than `capacity` keys are cached, evict the **least recently used** one.
- `write(key, value)` updates the database and **deletes** the cached entry (invalidate, do not update: two concurrent writers updating the cache can leave it holding the older value forever). Returns `true`.
- `stats()` returns `[hits, misses, size]`, where `size` is the number of entries currently held (expired entries are only removed when read or evicted).""",
    constraints=["1 <= capacity <= 100", "1 <= ttl <= 10^6", "times never go backwards", "at most 200 operations"],
    hints=["An insertion-ordered map (JS `Map`, Python `OrderedDict`) gives LRU: delete and re-insert on use, evict the first key.",
           "Store `[value, filledAt]` per key."],
    starter={"javascript": "class CacheAside {\n  constructor(capacity, ttl, db) { this.db = { ...db }; }\n  read(key, t) { return [key in this.db ? this.db[key] : null, \"miss\"]; }\n  write(key, value) { this.db[key] = value; return true; }\n  stats() { return [0, 0, 0]; }\n}\n",
             "python": "class CacheAside:\n    def __init__(self, capacity, ttl, db):\n        self.db = dict(db)\n\n    def read(self, key, t):\n        return [self.db.get(key), \"miss\"]\n\n    def write(self, key, value):\n        self.db[key] = value\n        return True\n\n    def stats(self):\n        return [0, 0, 0]\n"},
    solution={"javascript": r'''class CacheAside {
  constructor(capacity, ttl, db) {
    this.cap = capacity; this.ttl = ttl; this.db = { ...db };
    this.cache = new Map(); this.hits = 0; this.misses = 0;
  }
  read(key, t) {
    const e = this.cache.get(key);
    if (e) {
      this.cache.delete(key);
      if (t - e[1] < this.ttl) { this.cache.set(key, e); this.hits++; return [e[0], "hit"]; }
    }
    this.misses++;
    if (!(key in this.db)) return [null, "miss"];
    const v = this.db[key];
    this.cache.set(key, [v, t]);
    if (this.cache.size > this.cap) this.cache.delete(this.cache.keys().next().value);
    return [v, "miss"];
  }
  write(key, value) { this.db[key] = value; this.cache.delete(key); return true; }
  stats() { return [this.hits, this.misses, this.cache.size]; }
}
''', "python": r'''from collections import OrderedDict


class CacheAside:
    def __init__(self, capacity, ttl, db):
        self.cap = capacity
        self.ttl = ttl
        self.db = dict(db)
        self.cache = OrderedDict()
        self.hits = self.misses = 0

    def read(self, key, t):
        e = self.cache.pop(key, None)
        if e is not None and t - e[1] < self.ttl:
            self.cache[key] = e
            self.hits += 1
            return [e[0], "hit"]
        self.misses += 1
        if key not in self.db:
            return [None, "miss"]
        v = self.db[key]
        self.cache[key] = [v, t]
        if len(self.cache) > self.cap:
            self.cache.popitem(last=False)
        return [v, "miss"]

    def write(self, key, value):
        self.db[key] = value
        self.cache.pop(key, None)
        return True

    def stats(self):
        return [self.hits, self.misses, len(self.cache)]
'''},
    tests=[
        ([["CacheAside", 2, 60, {"user:1": "Ana", "user:2": "Raj"}], ["read", "user:1", 0], ["read", "user:1", 10], ["read", "user:1", 60], ["stats"]], True),
        ([["CacheAside", 2, 100, {"a": 1, "b": 2, "c": 3}], ["read", "a", 0], ["read", "b", 1], ["read", "a", 2], ["read", "c", 3], ["read", "b", 4], ["read", "a", 5], ["stats"]], True),
        ([["CacheAside", 5, 100, {"price:9": 100}], ["read", "price:9", 0], ["write", "price:9", 120], ["read", "price:9", 1], ["read", "price:9", 2], ["stats"]], False),
        ([["CacheAside", 3, 100, {}], ["read", "ghost", 0], ["read", "ghost", 1], ["stats"], ["write", "ghost", "boo"], ["read", "ghost", 2], ["read", "ghost", 3]], False),
        ([["CacheAside", 1, 10, {"a": "x", "b": "y"}], ["read", "a", 0], ["read", "b", 1], ["read", "a", 2], ["stats"]], False),
        ([["CacheAside", 3, 5, {"k": 0}], ["read", "k", 0], ["read", "k", 4], ["read", "k", 5], ["read", "k", 9], ["read", "k", 10], ["stats"]], False),
        ([["CacheAside", 2, 1000, {"a": [1, 2], "b": {"n": 1}}], ["read", "a", 0], ["read", "b", 0], ["write", "c", True], ["read", "c", 1], ["read", "a", 2], ["read", "b", 3], ["stats"]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 09  Indexing: pick an index by the left-prefix rule
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-09-choose-index", lesson="prod-09", title="Choose an index (left-prefix rule)", difficulty="Medium",
    kind="function", function={"javascript": "chooseIndex", "python": "choose_index"},
    params=["indexes", "query"],
    statement="""A B-tree index on `(a, b, c)` is sorted by `a`, then `b`, then `c`. A query can **seek** into it only along a left prefix: equality on `a`, then equality on `b`, ..., and at most one range condition, which must be on the column right after the equality prefix and ends the seek. A condition on `b` alone cannot use the index (it would have to scan every `a`).

`indexes` maps index name -> list of columns. `query` is `{"eq": [columns compared with =], "range": column or null, "select": [columns the query returns]}` (`eq`, `range` and `select` may overlap only in `select`).

For each index compute its **seek columns**: walk its columns from the left, taking each one that is in `eq`; at the first column not in `eq`, take it too if it is the `range` column, then stop. An index with no seek columns is not usable.

Pick the best usable index:
1. more seek columns wins;
2. then a **covering** index wins (every column in `eq`, `range` and `select` is in the index, so the table itself is never read);
3. then the index with fewer columns (cheaper to read and to maintain);
4. then the alphabetically first name.

Return `{"index": name, "seek": [seek columns in order], "covering": bool}`, or `{"index": null, "seek": [], "covering": false}` when no index is usable (a full table scan).""",
    constraints=["at most 10 indexes of at most 5 columns", "column names are unique within an index"],
    hints=["Compute a sort key per index: (seek length, covering, -column count), and iterate names alphabetically so ties keep the first.",
           "The range column only counts if it is exactly the next column after the equality prefix."],
    starter={"javascript": "function chooseIndex(indexes, query) {\n  // your code\n  return { index: null, seek: [], covering: false };\n}\n",
             "python": "def choose_index(indexes, query):\n    # your code\n    return {\"index\": None, \"seek\": [], \"covering\": False}\n"},
    solution={"javascript": r'''function chooseIndex(indexes, query) {
  const eq = new Set(query.eq || []), rng = query.range ?? null;
  const need = [...eq, ...(rng ? [rng] : []), ...(query.select || [])];
  let best = null;
  for (const name of Object.keys(indexes).sort()) {
    const cols = indexes[name], seek = [];
    for (const c of cols) { if (eq.has(c)) seek.push(c); else break; }
    if (rng && seek.length < cols.length && cols[seek.length] === rng) seek.push(rng);
    if (!seek.length) continue;
    const covering = need.every((c) => cols.includes(c));
    const key = [seek.length, covering ? 1 : 0, -cols.length];
    const better = !best || key[0] > best.key[0] || (key[0] === best.key[0] && (key[1] > best.key[1] || (key[1] === best.key[1] && key[2] > best.key[2])));
    if (better) best = { key, index: name, seek, covering };
  }
  return best ? { index: best.index, seek: best.seek, covering: best.covering } : { index: null, seek: [], covering: false };
}
''', "python": r'''def choose_index(indexes, query):
    eq = set(query.get("eq", []))
    rng = query.get("range")
    need = eq | ({rng} if rng else set()) | set(query.get("select", []))
    best = None
    for name in sorted(indexes):
        cols = indexes[name]
        seek = []
        for c in cols:
            if c in eq:
                seek.append(c)
            else:
                break
        if rng and len(seek) < len(cols) and cols[len(seek)] == rng:
            seek.append(rng)
        if not seek:
            continue
        covering = need <= set(cols)
        key = (len(seek), covering, -len(cols))
        if best is None or key > best[0]:
            best = (key, name, seek, covering)
    if best is None:
        return {"index": None, "seek": [], "covering": False}
    return {"index": best[1], "seek": best[2], "covering": best[3]}
'''},
    tests=[
        ([{"idx_user_created": ["user_id", "created_at"], "idx_status": ["status"]},
          {"eq": ["user_id"], "range": "created_at", "select": ["id", "total"]}], True),
        ([{"idx_a_b_c": ["a", "b", "c"]}, {"eq": ["b", "c"], "range": None, "select": []}], True),
        ([{"idx_a_b_c": ["a", "b", "c"]}, {"eq": ["a", "c"], "range": None, "select": ["a"]}], True),
        ([{"wide": ["tenant", "status", "created", "total"], "narrow": ["tenant", "status"]},
          {"eq": ["tenant", "status"], "range": None, "select": ["total"]}], False),
        ([{"wide": ["tenant", "status", "created", "total"], "narrow": ["tenant", "status"]},
          {"eq": ["tenant", "status"], "range": None, "select": []}], False),
        ([{"i1": ["a", "b"], "i2": ["a", "c"]}, {"eq": ["a"], "range": "c", "select": []}], False),
        ([{"i1": ["a", "b"], "i2": ["a", "c"]}, {"eq": ["a"], "range": "d", "select": []}], False),
        ([{"by_date": ["created_at"], "by_email": ["email"]}, {"eq": [], "range": "created_at", "select": ["email"]}], False),
        ([{"x": ["a"], "y": ["b"]}, {"eq": [], "range": None, "select": ["a"]}], False),
        ([{"i_ab": ["a", "b"], "i_ba": ["b", "a"]}, {"eq": ["a", "b"], "range": None, "select": []}], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 10  Background jobs: retries with backoff and a dead-letter queue
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-10-job-queue", lesson="prod-10", title="Job queue with retries and a dead-letter queue", difficulty="Hard",
    kind="class", **{"class": {"javascript": "JobQueue", "python": "JobQueue"}},
    statement="""Implement the core of a background job system (Sidekiq, Celery, BullMQ): workers poll for jobs, failed jobs are retried with exponential backoff, and jobs that keep failing go to a dead-letter queue (DLQ) for a human to inspect.

`JobQueue(maxAttempts, baseDelay)`; times are integers and never go backwards.
- `enqueue(jobId, t)`: add a job, ready at `t`. Enqueue is idempotent: if the id was ever enqueued before (queued, running, done or dead), do nothing and return `false`; else return `true`.
- `poll(t)`: hand the next ready job to a worker and mark it running. A job is ready when it is queued and its ready time is `<= t`. Pick the smallest ready time; ties go to the job that was (re)scheduled first. Return its id, or `null` if none is ready.
- `ack(jobId)`: a running job finished; mark it done and return `true`. Anything else returns `false`.
- `fail(jobId, t)`: a running job threw. Count the attempt. If it has now failed `maxAttempts` times, move it to the DLQ and return `"dead"`. Otherwise requeue it ready at `t + baseDelay * 2^(failures - 1)` and return `"retry"`. If the job is not running, return `null`.
- `dead()`: the DLQ ids in the order they died.
- `redrive(t)`: after a fix ships, move every DLQ job back to the queue with its failure count reset, ready at `t`, in DLQ order. Return how many were moved; the DLQ is then empty.""",
    constraints=["1 <= maxAttempts <= 10", "1 <= baseDelay <= 3600", "at most 200 operations"],
    hints=["Keep one record per job id: state, failures, readyAt and a schedule sequence number.",
           "Bump a global sequence counter every time a job is (re)scheduled; use (readyAt, seq) to pick."],
    starter={"javascript": "class JobQueue {\n  constructor(maxAttempts, baseDelay) {}\n  enqueue(jobId, t) { return true; }\n  poll(t) { return null; }\n  ack(jobId) { return false; }\n  fail(jobId, t) { return null; }\n  dead() { return []; }\n  redrive(t) { return 0; }\n}\n",
             "python": "class JobQueue:\n    def __init__(self, max_attempts, base_delay):\n        pass\n\n    def enqueue(self, job_id, t):\n        return True\n\n    def poll(self, t):\n        return None\n\n    def ack(self, job_id):\n        return False\n\n    def fail(self, job_id, t):\n        return None\n\n    def dead(self):\n        return []\n\n    def redrive(self, t):\n        return 0\n"},
    solution={"javascript": r'''class JobQueue {
  constructor(maxAttempts, baseDelay) {
    this.max = maxAttempts; this.base = baseDelay;
    this.jobs = new Map(); this.seq = 0; this.dlq = [];
  }
  schedule(rec, t) { rec.state = "queued"; rec.ready = t; rec.seq = ++this.seq; }
  enqueue(jobId, t) {
    if (this.jobs.has(jobId)) return false;
    const rec = { failures: 0 };
    this.schedule(rec, t);
    this.jobs.set(jobId, rec);
    return true;
  }
  poll(t) {
    let best = null, bestRec = null;
    for (const [id, r] of this.jobs) {
      if (r.state !== "queued" || r.ready > t) continue;
      if (!bestRec || r.ready < bestRec.ready || (r.ready === bestRec.ready && r.seq < bestRec.seq)) { best = id; bestRec = r; }
    }
    if (bestRec) bestRec.state = "running";
    return best;
  }
  ack(jobId) {
    const r = this.jobs.get(jobId);
    if (!r || r.state !== "running") return false;
    r.state = "done";
    return true;
  }
  fail(jobId, t) {
    const r = this.jobs.get(jobId);
    if (!r || r.state !== "running") return null;
    r.failures++;
    if (r.failures >= this.max) { r.state = "dead"; this.dlq.push(jobId); return "dead"; }
    this.schedule(r, t + this.base * 2 ** (r.failures - 1));
    return "retry";
  }
  dead() { return [...this.dlq]; }
  redrive(t) {
    for (const id of this.dlq) { const r = this.jobs.get(id); r.failures = 0; this.schedule(r, t); }
    const n = this.dlq.length;
    this.dlq = [];
    return n;
  }
}
''', "python": r'''class JobQueue:
    def __init__(self, max_attempts, base_delay):
        self.max = max_attempts
        self.base = base_delay
        self.jobs = {}
        self.seq = 0
        self.dlq = []

    def _schedule(self, rec, t):
        self.seq += 1
        rec.update(state="queued", ready=t, seq=self.seq)

    def enqueue(self, job_id, t):
        if job_id in self.jobs:
            return False
        rec = {"failures": 0}
        self._schedule(rec, t)
        self.jobs[job_id] = rec
        return True

    def poll(self, t):
        ready = [(r["ready"], r["seq"], jid) for jid, r in self.jobs.items() if r["state"] == "queued" and r["ready"] <= t]
        if not ready:
            return None
        jid = min(ready)[2]
        self.jobs[jid]["state"] = "running"
        return jid

    def ack(self, job_id):
        r = self.jobs.get(job_id)
        if not r or r["state"] != "running":
            return False
        r["state"] = "done"
        return True

    def fail(self, job_id, t):
        r = self.jobs.get(job_id)
        if not r or r["state"] != "running":
            return None
        r["failures"] += 1
        if r["failures"] >= self.max:
            r["state"] = "dead"
            self.dlq.append(job_id)
            return "dead"
        self._schedule(r, t + self.base * 2 ** (r["failures"] - 1))
        return "retry"

    def dead(self):
        return list(self.dlq)

    def redrive(self, t):
        for jid in self.dlq:
            r = self.jobs[jid]
            r["failures"] = 0
            self._schedule(r, t)
        n = len(self.dlq)
        self.dlq = []
        return n
'''},
    tests=[
        ([["JobQueue", 3, 10], ["enqueue", "email-1", 0], ["enqueue", "email-2", 0], ["poll", 0], ["fail", "email-1", 1], ["poll", 1], ["ack", "email-2"], ["poll", 5], ["poll", 11]], True),
        ([["JobQueue", 2, 5], ["enqueue", "j", 0], ["poll", 0], ["fail", "j", 0], ["poll", 4], ["poll", 5], ["fail", "j", 6], ["dead"], ["poll", 100]], True),
        ([["JobQueue", 3, 1], ["enqueue", "a", 0], ["enqueue", "a", 0], ["poll", 0], ["ack", "a"], ["enqueue", "a", 1], ["poll", 1], ["ack", "a"]], False),
        ([["JobQueue", 4, 2], ["enqueue", "x", 0], ["poll", 0], ["fail", "x", 0], ["poll", 2], ["fail", "x", 2], ["poll", 5], ["poll", 6], ["fail", "x", 6], ["poll", 13], ["poll", 14], ["fail", "x", 14], ["dead"]], False),
        ([["JobQueue", 1, 10], ["enqueue", "p", 0], ["enqueue", "q", 0], ["poll", 0], ["poll", 0], ["fail", "q", 1], ["fail", "p", 2], ["dead"], ["redrive", 50], ["dead"], ["poll", 49], ["poll", 50], ["poll", 50]], False),
        ([["JobQueue", 3, 10], ["fail", "nope", 0], ["ack", "nope"], ["enqueue", "r", 5], ["poll", 4], ["ack", "r"], ["poll", 5], ["fail", "r", 5], ["ack", "r"]], False),
        ([["JobQueue", 3, 4], ["enqueue", "late", 10], ["enqueue", "early", 0], ["enqueue", "mid", 5], ["poll", 20], ["poll", 20], ["poll", 20], ["poll", 20]], False),
        ([["JobQueue", 2, 3], ["enqueue", "a", 0], ["enqueue", "b", 0], ["poll", 0], ["fail", "a", 0], ["poll", 0], ["fail", "b", 0], ["poll", 3], ["poll", 3]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 11  WebSockets: rooms, fan-out and heartbeats
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-11-websocket-hub", lesson="prod-11", title="WebSocket hub with rooms and heartbeats", difficulty="Medium",
    kind="class", **{"class": {"javascript": "Hub", "python": "Hub"}},
    statement="""A chat or live-dashboard server keeps one long-lived WebSocket per client, groups them into rooms, and fans each message out to everyone else in the room. Connections die silently (laptop lid closed, mobile network gone), so the server drops any connection it has not heard from within `timeout` seconds.

`Hub(timeout)`. Every method that takes `t` first removes dead connections: a connection last active at `s` is dead at `t` when `t - s >= timeout`. Removing a connection also removes it from all rooms and discards its inbox. Activity means `connect`, `ping`, `join`, `leave` or `send` by that connection.

- `connect(conn, t)`: open a connection (a reconnect replaces the old one with an empty inbox and no rooms). Returns `true`.
- `ping(conn, t)`: heartbeat; `true` if the connection is alive, else `false`.
- `join(conn, room, t)` / `leave(conn, room, t)`: `true` if the connection is alive (leave: and was in the room), else `false`.
- `send(conn, room, msg, t)`: if `conn` is alive and in `room`, append `[room, conn, msg]` to the inbox of every **other** live member and return how many received it. Otherwise return `-1`.
- `inbox(conn, t)`: return and clear the connection's received messages, oldest first (`[]` if it is not alive).
- `members(room, t)`: sorted list of live connections in the room.""",
    constraints=["1 <= timeout <= 3600", "times never go backwards", "at most 200 operations"],
    hints=["Keep `lastSeen[conn]`, `inbox[conn]` and `rooms[room] = set of conns`.",
           "Reap first, then act: a connection that timed out cannot send, even if it was in the room."],
    starter={"javascript": "class Hub {\n  constructor(timeout) {}\n  connect(conn, t) { return true; }\n  ping(conn, t) { return true; }\n  join(conn, room, t) { return true; }\n  leave(conn, room, t) { return true; }\n  send(conn, room, msg, t) { return 0; }\n  inbox(conn, t) { return []; }\n  members(room, t) { return []; }\n}\n",
             "python": "class Hub:\n    def __init__(self, timeout):\n        pass\n\n    def connect(self, conn, t):\n        return True\n\n    def ping(self, conn, t):\n        return True\n\n    def join(self, conn, room, t):\n        return True\n\n    def leave(self, conn, room, t):\n        return True\n\n    def send(self, conn, room, msg, t):\n        return 0\n\n    def inbox(self, conn, t):\n        return []\n\n    def members(self, room, t):\n        return []\n"},
    solution={"javascript": r'''class Hub {
  constructor(timeout) { this.timeout = timeout; this.seen = new Map(); this.box = new Map(); this.rooms = new Map(); }
  drop(conn) {
    this.seen.delete(conn); this.box.delete(conn);
    for (const set of this.rooms.values()) set.delete(conn);
  }
  reap(t) { for (const [c, s] of [...this.seen]) if (t - s >= this.timeout) this.drop(c); }
  touch(conn, t) { this.reap(t); if (!this.seen.has(conn)) return false; this.seen.set(conn, t); return true; }
  connect(conn, t) { this.reap(t); this.drop(conn); this.seen.set(conn, t); this.box.set(conn, []); return true; }
  ping(conn, t) { return this.touch(conn, t); }
  join(conn, room, t) {
    if (!this.touch(conn, t)) return false;
    if (!this.rooms.has(room)) this.rooms.set(room, new Set());
    this.rooms.get(room).add(conn);
    return true;
  }
  leave(conn, room, t) {
    if (!this.touch(conn, t)) return false;
    const set = this.rooms.get(room);
    return !!set && set.delete(conn);
  }
  send(conn, room, msg, t) {
    if (!this.touch(conn, t)) return -1;
    const set = this.rooms.get(room);
    if (!set || !set.has(conn)) return -1;
    let n = 0;
    for (const other of set) if (other !== conn) { this.box.get(other).push([room, conn, msg]); n++; }
    return n;
  }
  inbox(conn, t) {
    this.reap(t);
    const b = this.box.get(conn) || [];
    if (this.box.has(conn)) this.box.set(conn, []);
    return b;
  }
  members(room, t) { this.reap(t); return [...(this.rooms.get(room) || [])].sort(); }
}
''', "python": r'''class Hub:
    def __init__(self, timeout):
        self.timeout = timeout
        self.seen = {}
        self.box = {}
        self.rooms = {}

    def _drop(self, conn):
        self.seen.pop(conn, None)
        self.box.pop(conn, None)
        for members in self.rooms.values():
            members.discard(conn)

    def _reap(self, t):
        for c, s in list(self.seen.items()):
            if t - s >= self.timeout:
                self._drop(c)

    def _touch(self, conn, t):
        self._reap(t)
        if conn not in self.seen:
            return False
        self.seen[conn] = t
        return True

    def connect(self, conn, t):
        self._reap(t)
        self._drop(conn)
        self.seen[conn] = t
        self.box[conn] = []
        return True

    def ping(self, conn, t):
        return self._touch(conn, t)

    def join(self, conn, room, t):
        if not self._touch(conn, t):
            return False
        self.rooms.setdefault(room, set()).add(conn)
        return True

    def leave(self, conn, room, t):
        if not self._touch(conn, t):
            return False
        members = self.rooms.get(room, set())
        if conn not in members:
            return False
        members.discard(conn)
        return True

    def send(self, conn, room, msg, t):
        if not self._touch(conn, t):
            return -1
        members = self.rooms.get(room, set())
        if conn not in members:
            return -1
        n = 0
        for other in members:
            if other != conn:
                self.box[other].append([room, conn, msg])
                n += 1
        return n

    def inbox(self, conn, t):
        self._reap(t)
        out = self.box.get(conn, [])
        if conn in self.box:
            self.box[conn] = []
        return out

    def members(self, room, t):
        self._reap(t)
        return sorted(self.rooms.get(room, set()))
'''},
    tests=[
        ([["Hub", 30], ["connect", "ana", 0], ["connect", "raj", 0], ["connect", "li", 0], ["join", "ana", "general", 1], ["join", "raj", "general", 1],
          ["send", "ana", "general", "hi", 2], ["inbox", "raj", 3], ["inbox", "raj", 3], ["inbox", "li", 3], ["send", "li", "general", "me too", 4]], True),
        ([["Hub", 10], ["connect", "a", 0], ["connect", "b", 0], ["join", "a", "r", 0], ["join", "b", "r", 0], ["ping", "a", 9], ["members", "r", 10], ["send", "b", "r", "x", 10], ["ping", "b", 10]], True),
        ([["Hub", 100], ["connect", "a", 0], ["join", "a", "r", 0], ["send", "a", "r", "alone", 1], ["leave", "a", "r", 2], ["leave", "a", "r", 3], ["send", "a", "r", "x", 4], ["members", "r", 5]], False),
        ([["Hub", 100], ["ping", "ghost", 0], ["join", "ghost", "r", 0], ["inbox", "ghost", 0], ["members", "nowhere", 0]], False),
        ([["Hub", 20], ["connect", "a", 0], ["connect", "b", 0], ["connect", "c", 0], ["join", "a", "x", 0], ["join", "b", "x", 0], ["join", "c", "x", 0], ["join", "a", "y", 0], ["join", "c", "y", 0],
          ["send", "a", "x", "m1", 1], ["send", "c", "y", "m2", 2], ["inbox", "a", 3], ["inbox", "c", 3], ["inbox", "b", 3]], False),
        ([["Hub", 50], ["connect", "a", 0], ["connect", "b", 0], ["join", "a", "r", 0], ["join", "b", "r", 0], ["send", "a", "r", "before", 1], ["connect", "b", 2], ["inbox", "b", 3], ["members", "r", 3], ["send", "a", "r", "after", 4]], False),
        ([["Hub", 5], ["connect", "a", 0], ["connect", "b", 0], ["join", "a", "r", 1], ["join", "b", "r", 1], ["send", "a", "r", "m", 4], ["send", "a", "r", "m", 8], ["inbox", "b", 8], ["members", "r", 8]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 12  Load balancing: least connections, health checks with rise/fall, sticky sessions
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-12-balancer", lesson="prod-12", title="Least-connections balancer with health checks", difficulty="Medium",
    kind="class", **{"class": {"javascript": "Balancer", "python": "Balancer"}},
    statement="""Implement the decision logic of an L7 load balancer such as HAProxy or Envoy.

`Balancer(servers, fall, rise)`: `servers` is a list of distinct names, all starting healthy with 0 active connections.

- `check(server, ok)` records one active health-check result. A healthy server becomes unhealthy after `fall` **consecutive** failed checks; an unhealthy server becomes healthy again after `rise` consecutive successful checks (one flaky check must not flap the pool). Returns whether the server is healthy now.
- `pick(client)` opens a connection and returns the server, or `null` if no server is healthy.
  - Sticky sessions: if `client` is not `null` and was previously pinned to a server that is still healthy, use that server.
  - Otherwise choose the healthy server with the **fewest active connections** (ties: earliest in `servers`), and if `client` is not `null`, pin the client to it.
- `release(server)`: a connection closed; decrease its active count (never below 0) and return the new count.
- `active()`: the active counts in the order of `servers`.""",
    constraints=["1 <= servers.length <= 20", "1 <= fall, rise <= 10", "at most 200 operations"],
    hints=["Track two counters per server: consecutive successes and consecutive failures; each result resets the other.",
           "Re-pin a client when its pinned server is unhealthy; its old pin is simply overwritten."],
    starter={"javascript": "class Balancer {\n  constructor(servers, fall, rise) { this.servers = servers; }\n  check(server, ok) { return ok; }\n  pick(client) { return this.servers[0]; }\n  release(server) { return 0; }\n  active() { return this.servers.map(() => 0); }\n}\n",
             "python": "class Balancer:\n    def __init__(self, servers, fall, rise):\n        self.servers = servers\n\n    def check(self, server, ok):\n        return ok\n\n    def pick(self, client):\n        return self.servers[0]\n\n    def release(self, server):\n        return 0\n\n    def active(self):\n        return [0 for _ in self.servers]\n"},
    solution={"javascript": r'''class Balancer {
  constructor(servers, fall, rise) {
    this.servers = servers; this.fall = fall; this.rise = rise;
    this.st = new Map(servers.map((s) => [s, { healthy: true, ok: 0, bad: 0, active: 0 }]));
    this.pin = new Map();
  }
  check(server, ok) {
    const s = this.st.get(server);
    if (ok) { s.ok++; s.bad = 0; if (!s.healthy && s.ok >= this.rise) s.healthy = true; }
    else { s.bad++; s.ok = 0; if (s.healthy && s.bad >= this.fall) s.healthy = false; }
    return s.healthy;
  }
  pick(client) {
    let chosen = null;
    if (client !== null && this.pin.has(client) && this.st.get(this.pin.get(client)).healthy) chosen = this.pin.get(client);
    else {
      for (const name of this.servers) {
        const s = this.st.get(name);
        if (s.healthy && (chosen === null || s.active < this.st.get(chosen).active)) chosen = name;
      }
      if (chosen === null) return null;
      if (client !== null) this.pin.set(client, chosen);
    }
    this.st.get(chosen).active++;
    return chosen;
  }
  release(server) { const s = this.st.get(server); s.active = Math.max(0, s.active - 1); return s.active; }
  active() { return this.servers.map((n) => this.st.get(n).active); }
}
''', "python": r'''class Balancer:
    def __init__(self, servers, fall, rise):
        self.servers = list(servers)
        self.fall = fall
        self.rise = rise
        self.st = {s: {"healthy": True, "ok": 0, "bad": 0, "active": 0} for s in servers}
        self.pin = {}

    def check(self, server, ok):
        s = self.st[server]
        if ok:
            s["ok"] += 1
            s["bad"] = 0
            if not s["healthy"] and s["ok"] >= self.rise:
                s["healthy"] = True
        else:
            s["bad"] += 1
            s["ok"] = 0
            if s["healthy"] and s["bad"] >= self.fall:
                s["healthy"] = False
        return s["healthy"]

    def pick(self, client):
        if client is not None and client in self.pin and self.st[self.pin[client]]["healthy"]:
            chosen = self.pin[client]
        else:
            healthy = [n for n in self.servers if self.st[n]["healthy"]]
            if not healthy:
                return None
            chosen = min(healthy, key=lambda n: (self.st[n]["active"], self.servers.index(n)))
            if client is not None:
                self.pin[client] = chosen
        self.st[chosen]["active"] += 1
        return chosen

    def release(self, server):
        s = self.st[server]
        s["active"] = max(0, s["active"] - 1)
        return s["active"]

    def active(self):
        return [self.st[n]["active"] for n in self.servers]
'''},
    tests=[
        ([["Balancer", ["s1", "s2", "s3"], 2, 2], ["pick", None], ["pick", None], ["pick", None], ["release", "s2"], ["pick", None], ["active"]], True),
        ([["Balancer", ["a", "b"], 2, 3], ["check", "a", False], ["pick", None], ["check", "a", False], ["pick", None], ["check", "a", True], ["check", "a", True], ["pick", None], ["check", "a", True], ["pick", None]], True),
        ([["Balancer", ["a", "b"], 1, 1], ["pick", "u1"], ["pick", "u2"], ["pick", "u1"], ["pick", "u1"], ["active"], ["check", "a", False], ["pick", "u1"], ["check", "a", True], ["pick", "u1"]], False),
        ([["Balancer", ["a"], 1, 1], ["check", "a", False], ["pick", None], ["pick", "u"], ["check", "a", True], ["pick", "u"]], False),
        ([["Balancer", ["a", "b"], 3, 1], ["check", "a", False], ["check", "a", False], ["check", "a", True], ["check", "a", False], ["check", "a", False], ["pick", None], ["check", "a", False], ["pick", None]], False),
        ([["Balancer", ["x", "y"], 1, 1], ["release", "x"], ["pick", None], ["release", "x"], ["release", "x"], ["active"]], False),
        ([["Balancer", ["a", "b", "c"], 1, 2], ["pick", "u"], ["pick", "v"], ["pick", "w"], ["check", "b", False], ["pick", "v"], ["check", "b", True], ["pick", "v"], ["check", "b", True], ["pick", "z"], ["active"]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 13  Testing pyramid: classify a suite and name its shape
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-13-test-pyramid", lesson="prod-13", title="Classify a test suite's shape", difficulty="Easy",
    kind="function", function={"javascript": "pyramidReport", "python": "pyramid_report"},
    params=["tests"],
    statement="""Classify every test in a suite by what it touches, then say what shape the suite has.

Each test is `{"name": ..., "uses": [...]}`, where `uses` lists the real (not faked) things the test exercises.
- **e2e** if `uses` contains `"browser"` or `"deployed"` (it drives the whole running system);
- otherwise **integration** if it contains any of `"db"`, `"network"`, `"filesystem"`, `"queue"`;
- otherwise **unit** (pure code, in memory; anything else in `uses`, such as `"mock"`, does not change that).

With counts `u`, `i`, `e`, the shape is checked in this order:
- `"empty"` if there are no tests;
- `"pyramid"` if `u >= i >= e` and `u > e`;
- `"ice-cream cone"` if `e >= i >= u` and `e > u`;
- `"hourglass"` if `u > i` and `e > i`;
- `"diamond"` if `i > u` and `i > e`;
- otherwise `"other"`.

Return `{"unit": u, "integration": i, "e2e": e, "shape": shape}`.""",
    constraints=["0 <= tests.length <= 100"],
    hints=["Check e2e first: a browser test that also hits the database is still e2e."],
    starter={"javascript": "function pyramidReport(tests) {\n  // your code\n  return { unit: tests.length, integration: 0, e2e: 0, shape: \"pyramid\" };\n}\n",
             "python": "def pyramid_report(tests):\n    # your code\n    return {\"unit\": len(tests), \"integration\": 0, \"e2e\": 0, \"shape\": \"pyramid\"}\n"},
    solution={"javascript": r'''function pyramidReport(tests) {
  let u = 0, i = 0, e = 0;
  for (const t of tests) {
    const uses = new Set(t.uses || []);
    if (uses.has("browser") || uses.has("deployed")) e++;
    else if (["db", "network", "filesystem", "queue"].some((x) => uses.has(x))) i++;
    else u++;
  }
  let shape = "other";
  if (!tests.length) shape = "empty";
  else if (u >= i && i >= e && u > e) shape = "pyramid";
  else if (e >= i && i >= u && e > u) shape = "ice-cream cone";
  else if (u > i && e > i) shape = "hourglass";
  else if (i > u && i > e) shape = "diamond";
  return { unit: u, integration: i, e2e: e, shape };
}
''', "python": r'''def pyramid_report(tests):
    u = i = e = 0
    for t in tests:
        uses = set(t.get("uses", []))
        if "browser" in uses or "deployed" in uses:
            e += 1
        elif uses & {"db", "network", "filesystem", "queue"}:
            i += 1
        else:
            u += 1
    if not tests:
        shape = "empty"
    elif u >= i >= e and u > e:
        shape = "pyramid"
    elif e >= i >= u and e > u:
        shape = "ice-cream cone"
    elif u > i and e > i:
        shape = "hourglass"
    elif i > u and i > e:
        shape = "diamond"
    else:
        shape = "other"
    return {"unit": u, "integration": i, "e2e": e, "shape": shape}
'''},
    tests=[
        ([[{"name": "parses price", "uses": []}, {"name": "rounds tax", "uses": ["mock"]}, {"name": "saves order", "uses": ["db"]}, {"name": "checkout flow", "uses": ["browser", "db"]}, {"name": "totals cart", "uses": []}]], True),
        ([[{"name": "login", "uses": ["browser"]}, {"name": "signup", "uses": ["browser"]}, {"name": "api smoke", "uses": ["deployed"]}, {"name": "repo", "uses": ["db"]}]], True),
        ([[]], False),
        ([[{"name": "a", "uses": []}, {"name": "b", "uses": []}, {"name": "c", "uses": ["browser"]}, {"name": "d", "uses": ["browser"]}]], False),
        ([[{"name": "a", "uses": ["db"]}, {"name": "b", "uses": ["queue"]}, {"name": "c", "uses": ["filesystem"]}, {"name": "d", "uses": []}, {"name": "e", "uses": ["deployed"]}]], False),
        ([[{"name": "a", "uses": []}, {"name": "b", "uses": ["network"]}, {"name": "c", "uses": ["browser"]}]], False),
        ([[{"name": "a", "uses": ["mock", "clock"]}]], False),
        ([[{"name": "a", "uses": []}, {"name": "b", "uses": []}, {"name": "c", "uses": ["db"]}, {"name": "d", "uses": ["db"]}]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 14  Writing good tests: find flaky and broken tests from CI history
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-14-flaky-tests", lesson="prod-14", title="Flaky or broken? Read the CI history", difficulty="Medium",
    kind="function", function={"javascript": "triageTests", "python": "triage_tests"},
    params=["runs"],
    statement="""A test that fails is either telling you about a bug or lying to you. The difference shows up in history: a **flaky** test both passes and fails on the *same* code; a **broken** test fails consistently.

`runs` is the CI history in chronological order, each run `[commit, test, result]` with result `"pass"` or `"fail"`.

- A test is **flaky** if for at least one commit it has both a pass and a fail.
- A test is **broken** if it is not flaky and every one of its runs on its **latest commit** (the commit of its last run in `runs`) failed.

Return `{"flaky": [...], "broken": [...]}`, each sorted alphabetically.

What you would do next: quarantine flaky tests (and fix their nondeterminism: time, ordering, shared state, real network), and treat broken ones as real failures that block the merge.""",
    constraints=["0 <= runs.length <= 500"],
    hints=["Group results by (test, commit) into a set of outcomes.",
           "Track each test's latest commit while scanning in order."],
    starter={"javascript": "function triageTests(runs) {\n  // your code\n  const failed = [...new Set(runs.filter((r) => r[2] === \"fail\").map((r) => r[1]))].sort();\n  return { flaky: [], broken: failed };\n}\n",
             "python": "def triage_tests(runs):\n    # your code\n    failed = sorted({r[1] for r in runs if r[2] == \"fail\"})\n    return {\"flaky\": [], \"broken\": failed}\n"},
    solution={"javascript": r'''function triageTests(runs) {
  const outcomes = new Map(), latest = new Map();
  for (const [commit, test, result] of runs) {
    const k = test + "\u0000" + commit;
    if (!outcomes.has(k)) outcomes.set(k, new Set());
    outcomes.get(k).add(result);
    latest.set(test, commit);
  }
  const flaky = new Set();
  for (const [k, set] of outcomes) if (set.size === 2) flaky.add(k.split("\u0000")[0]);
  const broken = [];
  for (const [test, commit] of latest) {
    if (flaky.has(test)) continue;
    const set = outcomes.get(test + "\u0000" + commit);
    if (set.size === 1 && set.has("fail")) broken.push(test);
  }
  return { flaky: [...flaky].sort(), broken: broken.sort() };
}
''', "python": r'''def triage_tests(runs):
    outcomes, latest = {}, {}
    for commit, test, result in runs:
        outcomes.setdefault((test, commit), set()).add(result)
        latest[test] = commit
    flaky = {test for (test, _), res in outcomes.items() if len(res) == 2}
    broken = [t for t, c in latest.items() if t not in flaky and outcomes[(t, c)] == {"fail"}]
    return {"flaky": sorted(flaky), "broken": sorted(broken)}
'''},
    tests=[
        ([[["c1", "test_login", "pass"], ["c1", "test_cart", "pass"], ["c2", "test_login", "fail"], ["c2", "test_login", "pass"], ["c2", "test_cart", "fail"], ["c2", "test_cart", "fail"]]], True),
        ([[]], True),
        ([[["c1", "a", "fail"], ["c2", "a", "pass"]]], False),
        ([[["c1", "a", "pass"], ["c2", "a", "fail"], ["c3", "b", "fail"], ["c3", "b", "fail"], ["c4", "c", "pass"]]], False),
        ([[["c1", "a", "fail"], ["c1", "a", "pass"], ["c2", "a", "fail"], ["c2", "b", "pass"], ["c2", "b", "fail"], ["c3", "b", "fail"]]], False),
        ([[["c1", "z", "fail"], ["c2", "y", "fail"], ["c3", "x", "fail"], ["c3", "w", "pass"]]], False),
        ([[["c1", "t", "pass"], ["c1", "t", "pass"], ["c2", "t", "fail"], ["c2", "t", "fail"], ["c3", "t", "pass"]]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 15  Docker images: why size does not go down when you delete files
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-15-image-size", lesson="prod-15", title="Image size from layers", difficulty="Medium",
    kind="function", function={"javascript": "imageReport", "python": "image_report"},
    params=["steps"],
    statement="""A Docker image is a stack of read-only layers. Each instruction that changes files adds a layer holding only what changed; deleting a file in a later layer just hides it (a "whiteout"), so the bytes stay in the image. Multi-stage builds avoid this: build in one stage, copy only the result into a fresh one.

`steps` is a Dockerfile in a simplified form (sizes in MB):
- `["FROM", baseSize]` starts a new stage on a base image of that size. Stages are numbered 0, 1, ... in order.
- `["COPY", path, size]` adds one layer containing that file.
- `["RUN", ops]` adds one layer; `ops` is a list of `["add", path, size]` and `["rm", path]` applied in order.
- `["COPY_FROM", stage, path]` adds one layer containing that file as it exists at the end of the earlier `stage`.

A layer's size is the total size of the files it added that still exist **when that layer ends** (adding and deleting in the same `RUN` costs nothing). An `rm` of a file from an earlier layer adds 0 and frees nothing. Adding a path that already exists replaces it in the visible file system, but the old copy still sits in its layer.

For the **final** stage, return `{"layers": number of layers after FROM, "size": base + all layer sizes, "wasted": size - (base + total size of files visible at the end)}`.""",
    constraints=["the first step is FROM", "COPY_FROM refers to an earlier stage and a file visible at its end", "sizes are integers"],
    hints=["Track per stage: base size, a list of layer sizes, and the visible files (path -> size).",
           "Within one RUN keep a map of what this layer added; `rm` removes from both maps."],
    starter={"javascript": "function imageReport(steps) {\n  // your code\n  return { layers: 0, size: 0, wasted: 0 };\n}\n",
             "python": "def image_report(steps):\n    # your code\n    return {\"layers\": 0, \"size\": 0, \"wasted\": 0}\n"},
    solution={"javascript": r'''function imageReport(steps) {
  const done = [];
  let cur = null;
  for (const st of steps) {
    if (st[0] === "FROM") {
      if (cur) done.push(cur);
      cur = { base: st[1], layers: [], files: new Map() };
      continue;
    }
    let ops;
    if (st[0] === "COPY") ops = [["add", st[1], st[2]]];
    else if (st[0] === "COPY_FROM") ops = [["add", st[2], done[st[1]].files.get(st[2])]];
    else ops = st[1];
    const layer = new Map();
    for (const op of ops) {
      if (op[0] === "add") { layer.set(op[1], op[2]); cur.files.set(op[1], op[2]); }
      else { layer.delete(op[1]); cur.files.delete(op[1]); }
    }
    cur.layers.push([...layer.values()].reduce((a, b) => a + b, 0));
  }
  const size = cur.base + cur.layers.reduce((a, b) => a + b, 0);
  const visible = cur.base + [...cur.files.values()].reduce((a, b) => a + b, 0);
  return { layers: cur.layers.length, size, wasted: size - visible };
}
''', "python": r'''def image_report(steps):
    done, cur = [], None
    for st in steps:
        if st[0] == "FROM":
            if cur:
                done.append(cur)
            cur = {"base": st[1], "layers": [], "files": {}}
            continue
        if st[0] == "COPY":
            ops = [["add", st[1], st[2]]]
        elif st[0] == "COPY_FROM":
            ops = [["add", st[2], done[st[1]]["files"][st[2]]]]
        else:
            ops = st[1]
        layer = {}
        for op in ops:
            if op[0] == "add":
                layer[op[1]] = op[2]
                cur["files"][op[1]] = op[2]
            else:
                layer.pop(op[1], None)
                cur["files"].pop(op[1], None)
        cur["layers"].append(sum(layer.values()))
    size = cur["base"] + sum(cur["layers"])
    visible = cur["base"] + sum(cur["files"].values())
    return {"layers": len(cur["layers"]), "size": size, "wasted": size - visible}
'''},
    tests=[
        ([[["FROM", 80], ["RUN", [["add", "/var/cache/apt", 40], ["add", "/usr/bin/gcc", 120]]], ["COPY", "/app/src", 5], ["RUN", [["rm", "/var/cache/apt"]]]]], True),
        ([[["FROM", 80], ["RUN", [["add", "/var/cache/apt", 40], ["add", "/usr/bin/gcc", 120], ["rm", "/var/cache/apt"]]], ["COPY", "/app/src", 5]]], True),
        ([[["FROM", 900], ["COPY", "/src", 5], ["RUN", [["add", "/node_modules", 300], ["add", "/dist/app.js", 2]]], ["FROM", 50], ["COPY_FROM", 0, "/dist/app.js"]]], True),
        ([[["FROM", 10]]], False),
        ([[["FROM", 10], ["COPY", "/a", 5], ["COPY", "/a", 7], ["RUN", [["rm", "/a"]]]]], False),
        ([[["FROM", 100], ["RUN", [["add", "/x", 10]]], ["FROM", 20], ["RUN", [["add", "/tmp", 50], ["rm", "/tmp"]]], ["FROM", 5], ["COPY_FROM", 0, "/x"], ["COPY_FROM", 0, "/x"]]], False),
        ([[["FROM", 30], ["RUN", [["rm", "/etc/motd"]]], ["RUN", []], ["COPY", "/app", 1]]], False),
        ([[["FROM", 200], ["RUN", [["add", "/a", 10], ["add", "/a", 4]]], ["RUN", [["add", "/b", 3]]], ["RUN", [["rm", "/b"], ["add", "/c", 6]]]]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 16  Config: parse environment variables against a schema, fail fast
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-16-env-config", lesson="prod-16", title="Typed config from environment variables", difficulty="Medium",
    kind="function", function={"javascript": "loadConfig", "python": "load_config"},
    params=["schema", "env"],
    statement="""Twelve-factor apps read config from environment variables. Everything in the environment is a string, so the app parses and validates it once at startup and refuses to boot on bad config (fail fast), instead of crashing at 3 a.m. on the first request that needs it.

`schema` maps a variable name to `{"type": "string" | "int" | "bool" | "list", "default"?: value, "required"?: bool, "min"?: n, "max"?: n}`. `env` maps names to raw strings.

Go through the schema keys in alphabetical order. Let `raw` be `env[key]` with surrounding whitespace trimmed; a missing variable or an empty `raw` counts as **unset**.
- Unset: use `default` if the spec has one (as given, already typed); else if `required`, record the error `"missing KEY"`; else the value is `null`.
- `string`: the trimmed text.
- `int`: an optional `-` followed by digits only (so `8080` but not `80.5`, `0x10` or `1e3`); also `"min"`/`"max"` bounds (inclusive) when given. Otherwise record `"invalid KEY"`.
- `bool`: case-insensitive `true`/`1`/`yes`/`on` -> `true`, `false`/`0`/`no`/`off` -> `false`; anything else is `"invalid KEY"`.
- `list`: split on `,`, trim each item, drop empty items.

Variables in `env` that are not in the schema are ignored. Return `{"config": {...every schema key...}, "errors": []}` when there are no errors, otherwise `{"config": null, "errors": [...]}` (errors in key order).""",
    constraints=["at most 30 schema keys", "int values fit comfortably in a double"],
    hints=["Validate everything and collect all errors before deciding; a deploy log listing every bad variable at once saves several rounds.",
           "Use a regex like `^-?[0-9]+$` for ints, then compare with min/max."],
    starter={"javascript": "function loadConfig(schema, env) {\n  // your code\n  const config = {};\n  for (const k of Object.keys(schema)) config[k] = env[k] ?? null;\n  return { config, errors: [] };\n}\n",
             "python": "def load_config(schema, env):\n    # your code\n    return {\"config\": {k: env.get(k) for k in schema}, \"errors\": []}\n"},
    solution={"javascript": r'''function loadConfig(schema, env) {
  const config = {}, errors = [];
  for (const key of Object.keys(schema).sort()) {
    const spec = schema[key];
    const raw = typeof env[key] === "string" ? env[key].trim() : "";
    if (raw === "") {
      if ("default" in spec) config[key] = spec.default;
      else if (spec.required) errors.push("missing " + key);
      else config[key] = null;
      continue;
    }
    const type = spec.type || "string";
    if (type === "int") {
      const n = Number(raw);
      if (!/^-?[0-9]+$/.test(raw) || ("min" in spec && n < spec.min) || ("max" in spec && n > spec.max)) errors.push("invalid " + key);
      else config[key] = n;
    } else if (type === "bool") {
      const v = raw.toLowerCase();
      if (["true", "1", "yes", "on"].includes(v)) config[key] = true;
      else if (["false", "0", "no", "off"].includes(v)) config[key] = false;
      else errors.push("invalid " + key);
    } else if (type === "list") {
      config[key] = raw.split(",").map((s) => s.trim()).filter(Boolean);
    } else {
      config[key] = raw;
    }
  }
  return errors.length ? { config: null, errors } : { config, errors };
}
''', "python": r'''import re


def load_config(schema, env):
    config, errors = {}, []
    for key in sorted(schema):
        spec = schema[key]
        raw = (env.get(key) or "").strip()
        if raw == "":
            if "default" in spec:
                config[key] = spec["default"]
            elif spec.get("required"):
                errors.append("missing " + key)
            else:
                config[key] = None
            continue
        kind = spec.get("type", "string")
        if kind == "int":
            if not re.fullmatch(r"-?[0-9]+", raw):
                errors.append("invalid " + key)
                continue
            n = int(raw)
            if ("min" in spec and n < spec["min"]) or ("max" in spec and n > spec["max"]):
                errors.append("invalid " + key)
            else:
                config[key] = n
        elif kind == "bool":
            v = raw.lower()
            if v in ("true", "1", "yes", "on"):
                config[key] = True
            elif v in ("false", "0", "no", "off"):
                config[key] = False
            else:
                errors.append("invalid " + key)
        elif kind == "list":
            config[key] = [s.strip() for s in raw.split(",") if s.strip()]
        else:
            config[key] = raw
    return {"config": None, "errors": errors} if errors else {"config": config, "errors": []}
'''},
    tests=[
        ([{"PORT": {"type": "int", "default": 8080, "min": 1, "max": 65535}, "DATABASE_URL": {"type": "string", "required": True}, "DEBUG": {"type": "bool", "default": False}},
          {"DATABASE_URL": "postgres://db:5432/app", "DEBUG": "Yes", "HOME": "/root"}], True),
        ([{"PORT": {"type": "int", "min": 1, "max": 65535}, "DATABASE_URL": {"type": "string", "required": True}},
          {"PORT": "70000"}], True),
        ([{"ORIGINS": {"type": "list"}, "NAME": {"type": "string"}}, {"ORIGINS": " https://a.com, ,https://b.com ,", "NAME": "  api  "}], False),
        ([{"WORKERS": {"type": "int"}}, {"WORKERS": "1e3"}], False),
        ([{"WORKERS": {"type": "int"}, "TIMEOUT": {"type": "int", "default": 30}}, {"WORKERS": "-4", "TIMEOUT": "   "}], False),
        ([{"FLAG": {"type": "bool"}}, {"FLAG": "enabled"}], False),
        ([{"A": {"type": "bool"}, "B": {"type": "bool"}, "C": {"type": "bool"}, "D": {"type": "bool"}}, {"A": "OFF", "B": "0", "C": "on", "D": "TRUE"}], False),
        ([{"SECRET_KEY": {"required": True}, "REGION": {"type": "string", "default": "eu-west-1"}, "RETRIES": {"type": "int", "required": True}},
          {"RETRIES": "three"}], False),
        ([{"X": {"type": "list", "default": ["a"]}, "Y": {"type": "list"}}, {"Y": ","}], False),
        ([{}, {"ANYTHING": "1"}], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 17  Kubernetes basics: one step of the reconcile loop
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-17-reconcile", lesson="prod-17", title="One step of a reconcile loop", difficulty="Hard",
    kind="function", function={"javascript": "reconcile", "python": "reconcile"},
    params=["desired", "pods"],
    statement="""Kubernetes controllers do not run scripts; they repeatedly compare the **desired** state with the **actual** state and take the actions that close the gap. Implement one pass of a simplified ReplicaSet-style controller.

`desired` maps an app name to `{"image": ..., "replicas": n}`. `pods` is the actual state: a list of `{"name", "app", "image", "phase"}` with phase `"Pending"`, `"Running"` or `"Failed"`.

For each pod:
- delete it if its app is not in `desired` (orphan), if its phase is `"Failed"`, or if its image differs from the desired image (replace outdated pods; a real Deployment does this gradually through a rolling update, here we do it in one pass).

For each desired app, the remaining pods are **good** (Pending pods count: they are on their way, and creating more would overshoot). If there are more good pods than `replicas`, keep `replicas` of them, preferring `Running` over `Pending` and then the alphabetically smaller name, and delete the rest. If there are fewer, create the difference.

Return the actions: first every `["delete", podName]` sorted by pod name, then every `["create", app, count]` with `count > 0`, sorted by app. An empty list means the cluster has converged.""",
    constraints=["at most 20 apps and 100 pods", "pod names are unique"],
    hints=["Group pods by app. Bad pods first, then sort the good ones by (phase != Running, name) and cut at `replicas`.",
           "Run your function again on the state its actions would produce: it should return []. That property (idempotence) is why reconcile loops are safe to repeat."],
    starter={"javascript": "function reconcile(desired, pods) {\n  // your code\n  return Object.keys(desired).sort().map((app) => [\"create\", app, desired[app].replicas]);\n}\n",
             "python": "def reconcile(desired, pods):\n    # your code\n    return [[\"create\", app, desired[app][\"replicas\"]] for app in sorted(desired)]\n"},
    solution={"javascript": r'''function reconcile(desired, pods) {
  const deletes = [], creates = [], good = {};
  for (const p of pods) {
    const spec = desired[p.app];
    if (!spec || p.phase === "Failed" || p.image !== spec.image) deletes.push(p.name);
    else (good[p.app] = good[p.app] || []).push(p);
  }
  for (const app of Object.keys(desired).sort()) {
    const ps = (good[app] || []).slice().sort((a, b) =>
      (a.phase !== "Running") - (b.phase !== "Running") || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const want = desired[app].replicas;
    for (const p of ps.slice(want)) deletes.push(p.name);
    if (ps.length < want) creates.push(["create", app, want - ps.length]);
  }
  return [...deletes.sort().map((n) => ["delete", n]), ...creates];
}
''', "python": r'''def reconcile(desired, pods):
    deletes, creates, good = [], [], {}
    for p in pods:
        spec = desired.get(p["app"])
        if spec is None or p["phase"] == "Failed" or p["image"] != spec["image"]:
            deletes.append(p["name"])
        else:
            good.setdefault(p["app"], []).append(p)
    for app in sorted(desired):
        ps = sorted(good.get(app, []), key=lambda p: (p["phase"] != "Running", p["name"]))
        want = desired[app]["replicas"]
        deletes.extend(p["name"] for p in ps[want:])
        if len(ps) < want:
            creates.append(["create", app, want - len(ps)])
    return [["delete", n] for n in sorted(deletes)] + creates
'''},
    tests=[
        ([{"web": {"image": "web:1.4", "replicas": 3}},
          [{"name": "web-a", "app": "web", "image": "web:1.4", "phase": "Running"}, {"name": "web-b", "app": "web", "image": "web:1.4", "phase": "Failed"}]], True),
        ([{"web": {"image": "web:2", "replicas": 2}},
          [{"name": "web-a", "app": "web", "image": "web:1", "phase": "Running"}, {"name": "web-b", "app": "web", "image": "web:1", "phase": "Running"}, {"name": "old-cron", "app": "cron", "image": "cron:1", "phase": "Running"}]], True),
        ([{"api": {"image": "api:7", "replicas": 2}},
          [{"name": "api-1", "app": "api", "image": "api:7", "phase": "Running"}, {"name": "api-2", "app": "api", "image": "api:7", "phase": "Running"}]], False),
        ([{"api": {"image": "api:7", "replicas": 1}},
          [{"name": "api-a", "app": "api", "image": "api:7", "phase": "Pending"}, {"name": "api-b", "app": "api", "image": "api:7", "phase": "Running"}, {"name": "api-c", "app": "api", "image": "api:7", "phase": "Running"}]], False),
        ([{"api": {"image": "api:7", "replicas": 3}},
          [{"name": "api-a", "app": "api", "image": "api:7", "phase": "Pending"}, {"name": "api-b", "app": "api", "image": "api:7", "phase": "Pending"}]], False),
        ([{}, [{"name": "x", "app": "x", "image": "x:1", "phase": "Running"}, {"name": "a", "app": "a", "image": "a:1", "phase": "Pending"}]], False),
        ([{"web": {"image": "w:1", "replicas": 0}, "worker": {"image": "k:3", "replicas": 2}},
          [{"name": "web-1", "app": "web", "image": "w:1", "phase": "Running"}]], False),
        ([{"b": {"image": "b:1", "replicas": 1}, "a": {"image": "a:1", "replicas": 2}}, []], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 18  Kubernetes in production: Horizontal Pod Autoscaler
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-18-hpa", lesson="prod-18", title="Horizontal Pod Autoscaler decisions", difficulty="Medium",
    kind="function", function={"javascript": "autoscale", "python": "autoscale"},
    params=["start", "minReplicas", "maxReplicas", "target", "window", "samples"],
    statement="""Simulate the Kubernetes Horizontal Pod Autoscaler. Each sample is `[t, utilization]`: the average CPU utilisation across the current pods, as a whole percentage of their CPU **requests**, observed at second `t`. `target` is the desired average utilisation (for example 60).

At each sample, with `current` replicas:
1. **Raw recommendation**: if the ratio `utilization / target` is within 10% of 1 (that is `|utilization - target| * 10 <= target`), keep `current` (the tolerance stops constant small adjustments). Otherwise `ceil(current * utilization / target)`. Clamp it to `[minReplicas, maxReplicas]`.
2. **Scale up immediately**: if the recommendation is at least `current`, it becomes the new `current`.
3. **Scale down slowly**: otherwise the new `current` is the **highest** recommendation made in the last `window` seconds (samples with `t - s < window`, including this one). This stabilisation window stops the replica count from flapping when load is spiky.

Return the replica count after each sample.""",
    constraints=["1 <= minReplicas <= start <= maxReplicas <= 1000", "1 <= target <= 100", "0 <= utilization <= 1000", "sample times strictly increase", "0 <= window <= 3600"],
    hints=["Integer ceiling: `ceil(a / b) = floor((a + b - 1) / b)` for positive integers; this avoids floating-point surprises.",
           "Keep a list of `[t, recommendation]` and filter it to the window on every sample."],
    starter={"javascript": "function autoscale(start, minReplicas, maxReplicas, target, window, samples) {\n  // your code\n  return samples.map(() => start);\n}\n",
             "python": "def autoscale(start, min_replicas, max_replicas, target, window, samples):\n    # your code\n    return [start for _ in samples]\n"},
    solution={"javascript": r'''function autoscale(start, minReplicas, maxReplicas, target, window, samples) {
  let current = start;
  let history = [];
  const out = [];
  for (const [t, util] of samples) {
    let rec = Math.abs(util - target) * 10 <= target ? current : Math.floor((current * util + target - 1) / target);
    rec = Math.max(minReplicas, Math.min(maxReplicas, rec));
    history.push([t, rec]);
    history = history.filter(([s]) => t - s < window || s === t);
    if (rec >= current) current = rec;
    else current = Math.min(current, Math.max(...history.map((h) => h[1])));
    out.push(current);
  }
  return out;
}
''', "python": r'''def autoscale(start, min_replicas, max_replicas, target, window, samples):
    current = start
    history = []
    out = []
    for t, util in samples:
        if abs(util - target) * 10 <= target:
            rec = current
        else:
            rec = (current * util + target - 1) // target
        rec = max(min_replicas, min(max_replicas, rec))
        history.append((t, rec))
        history = [(s, r) for s, r in history if t - s < window or s == t]
        if rec >= current:
            current = rec
        else:
            current = min(current, max(r for _, r in history))
        out.append(current)
    return out
'''},
    tests=[
        ([4, 2, 20, 60, 300, [[0, 90], [15, 63], [30, 30]]], True),
        ([10, 2, 20, 50, 300, [[0, 20], [60, 20], [301, 20], [400, 50]]], True),
        ([3, 1, 5, 50, 0, [[0, 200], [10, 10], [20, 0]]], False),
        ([5, 1, 10, 60, 120, [[0, 65], [15, 54], [30, 66], [45, 53]]], False),
        ([2, 2, 50, 70, 300, [[0, 0], [15, 700], [30, 140], [45, 20]]], False),
        ([8, 1, 8, 40, 60, [[0, 10], [30, 80], [60, 10], [90, 10], [150, 10]]], False),
        ([6, 3, 12, 50, 100, [[0, 25], [50, 100], [99, 25], [150, 25], [200, 25]]], False),
        ([1, 1, 3, 100, 30, [[0, 1000], [10, 150], [20, 0]]], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 19  CI/CD: run a pipeline, stop at the first failure, roll back
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-19-pipeline", lesson="prod-19", title="Pipeline runner with rollback", difficulty="Medium",
    kind="function", function={"javascript": "runPipeline", "python": "run_pipeline"},
    params=["stages", "branch", "live", "version"],
    statement="""Simulate one CI/CD pipeline run for build `version` on `branch`.

`stages` run in order. Each is `{"name": ..., "ok": bool}` plus optionally `"deploy": env` (this stage deploys the build's artifact to that environment) and `"branches": [...]` (the stage only runs on those branches; on other branches it is **skipped**). `live` maps every environment to the version it currently runs.

- A skipped stage does not run and cannot fail.
- A stage that runs and succeeds: if it deploys, `live[env]` becomes `version`.
- The first stage that fails stops the pipeline. Every environment this run deployed to, plus the failing stage's own environment if it was a deploy that failed half-way, is **rolled back** to the version it ran before the pipeline started.

Return `{"ran": [names of stages that ran, in order], "skipped": [names skipped before the stop, in order], "failed": name or null, "live": final live map, "rolledBack": [environments rolled back, sorted]}`.

Note that the same artifact is deployed everywhere: build once, promote the identical artifact through environments.""",
    constraints=["1 <= stages.length <= 20", "every deploy env is a key of live"],
    hints=["Snapshot `live` before the run; rollback restores from the snapshot.",
           "Keep the list of environments this run touched, including a failing deploy stage's env."],
    starter={"javascript": "function runPipeline(stages, branch, live, version) {\n  // your code\n  return { ran: stages.map((s) => s.name), skipped: [], failed: null, live, rolledBack: [] };\n}\n",
             "python": "def run_pipeline(stages, branch, live, version):\n    # your code\n    return {\"ran\": [s[\"name\"] for s in stages], \"skipped\": [], \"failed\": None, \"live\": live, \"rolledBack\": []}\n"},
    solution={"javascript": r'''function runPipeline(stages, branch, live, version) {
  const before = { ...live }, now = { ...live }, ran = [], skipped = [], touched = new Set();
  for (const s of stages) {
    if (s.branches && !s.branches.includes(branch)) { skipped.push(s.name); continue; }
    ran.push(s.name);
    if (!s.ok) {
      if (s.deploy) touched.add(s.deploy);
      for (const env of touched) now[env] = before[env];
      return { ran, skipped, failed: s.name, live: now, rolledBack: [...touched].sort() };
    }
    if (s.deploy) { now[s.deploy] = version; touched.add(s.deploy); }
  }
  return { ran, skipped, failed: null, live: now, rolledBack: [] };
}
''', "python": r'''def run_pipeline(stages, branch, live, version):
    before, now = dict(live), dict(live)
    ran, skipped, touched = [], [], set()
    for s in stages:
        if "branches" in s and branch not in s["branches"]:
            skipped.append(s["name"])
            continue
        ran.append(s["name"])
        if not s["ok"]:
            if s.get("deploy"):
                touched.add(s["deploy"])
            for env in touched:
                now[env] = before[env]
            return {"ran": ran, "skipped": skipped, "failed": s["name"], "live": now, "rolledBack": sorted(touched)}
        if s.get("deploy"):
            now[s["deploy"]] = version
            touched.add(s["deploy"])
    return {"ran": ran, "skipped": skipped, "failed": None, "live": now, "rolledBack": []}
'''},
    tests=[
        ([[{"name": "build", "ok": True}, {"name": "unit", "ok": True}, {"name": "deploy-staging", "ok": True, "deploy": "staging"}, {"name": "smoke-staging", "ok": True},
           {"name": "deploy-prod", "ok": True, "deploy": "prod", "branches": ["main"]}, {"name": "smoke-prod", "ok": False, "branches": ["main"]}],
          "main", {"staging": "v41", "prod": "v41"}, "v42"], True),
        ([[{"name": "build", "ok": True}, {"name": "unit", "ok": False}, {"name": "deploy-staging", "ok": True, "deploy": "staging"}],
          "feature/x", {"staging": "v7"}, "v8"], True),
        ([[{"name": "build", "ok": True}, {"name": "deploy-staging", "ok": True, "deploy": "staging"},
           {"name": "deploy-prod", "ok": True, "deploy": "prod", "branches": ["main"]}, {"name": "smoke-prod", "ok": False, "branches": ["main"]}, {"name": "notify", "ok": True}],
          "feature/x", {"staging": "v1", "prod": "v1"}, "v2"], True),
        ([[{"name": "build", "ok": True}, {"name": "deploy-staging", "ok": False, "deploy": "staging"}],
          "main", {"staging": "v3", "prod": "v3"}, "v4"], False),
        ([[{"name": "build", "ok": True}, {"name": "deploy-staging", "ok": True, "deploy": "staging"}, {"name": "approve", "ok": False}],
          "main", {"staging": "v3", "prod": "v2"}, "v4"], False),
        ([[{"name": "lint", "ok": True}], "main", {}, "v1"], False),
        ([[{"name": "deploy-a", "ok": True, "deploy": "a"}, {"name": "deploy-b", "ok": True, "deploy": "b"}, {"name": "deploy-a-again", "ok": True, "deploy": "a"}, {"name": "verify", "ok": False}],
          "main", {"a": "old-a", "b": "old-b", "c": "old-c"}, "new"], False),
        ([[{"name": "build", "ok": True, "branches": ["main", "release"]}, {"name": "deploy-prod", "ok": True, "deploy": "prod", "branches": ["release"]}],
          "release", {"prod": "v9"}, "v10"], False),
    ],
)

# ---------------------------------------------------------------------------------------------------------------
# 20  Monitoring: SLO error budget and burn-rate alerts
# ---------------------------------------------------------------------------------------------------------------
problem(
    id="prod-20-error-budget", lesson="prod-20", title="Error budget and burn-rate alert", difficulty="Hard",
    kind="function", function={"javascript": "sloReport", "python": "slo_report"},
    params=["slo", "hours"],
    statement="""An SLO of 99.9% availability means 0.1% of requests in the SLO window may fail: that allowance is the **error budget**. Alerting on how fast the budget burns (instead of on CPU or a raw error count) pages people for what users feel, and only when it matters.

`slo` is the target success ratio (for example `0.999`). `hours` is the SLO window, one entry per hour, oldest first: `[requests, errors]`.

Compute, with `allowed = 1 - slo`:
- `budget`: the number of errors the window allows, `totalRequests * allowed`.
- `consumed`: `totalErrors / budget` (a fraction; above 1 means the SLO is blown). `0` when the budget is 0.
- `burn1h`, `burn6h`, `burn72h`: the **burn rate** over the last 1, 6 and 72 hours (or all hours if there are fewer): `(errors / requests) / allowed` over those hours, `0` if they had no requests. A burn rate of 1 spends exactly the whole budget over the window; 14.4 spends 2% of a 30-day budget in one hour.
- `alert`: `"page"` if `burn1h >= 14.4` or `burn6h >= 6`; else `"ticket"` if `burn72h >= 1`; else `"none"`. (These are the multi-window thresholds the Google SRE Workbook suggests for a 30-day SLO.)

Return `{"budget", "consumed", "burn1h", "burn6h", "burn72h", "alert"}`. Numbers are compared with a small tolerance.""",
    constraints=["0.5 <= slo < 1", "1 <= hours.length <= 720", "0 <= errors <= requests"],
    hints=["Write one helper `burn(k)` that sums the last k hours.",
           "Compare against thresholds with `>=`; a burn rate exactly at the threshold alerts."],
    starter={"javascript": "function sloReport(slo, hours) {\n  // your code\n  return { budget: 0, consumed: 0, burn1h: 0, burn6h: 0, burn72h: 0, alert: \"none\" };\n}\n",
             "python": "def slo_report(slo, hours):\n    # your code\n    return {\"budget\": 0, \"consumed\": 0, \"burn1h\": 0, \"burn6h\": 0, \"burn72h\": 0, \"alert\": \"none\"}\n"},
    solution={"javascript": r'''function sloReport(slo, hours) {
  const allowed = 1 - slo;
  const sum = (hs, i) => hs.reduce((a, h) => a + h[i], 0);
  const budget = sum(hours, 0) * allowed;
  const consumed = budget > 0 ? sum(hours, 1) / budget : 0;
  const burn = (k) => {
    const hs = hours.slice(-k), req = sum(hs, 0);
    return req > 0 ? sum(hs, 1) / req / allowed : 0;
  };
  const burn1h = burn(1), burn6h = burn(6), burn72h = burn(72);
  const alert = burn1h >= 14.4 || burn6h >= 6 ? "page" : burn72h >= 1 ? "ticket" : "none";
  return { budget, consumed, burn1h, burn6h, burn72h, alert };
}
''', "python": r'''def slo_report(slo, hours):
    allowed = 1 - slo
    budget = sum(h[0] for h in hours) * allowed
    consumed = sum(h[1] for h in hours) / budget if budget > 0 else 0

    def burn(k):
        hs = hours[-k:]
        req = sum(h[0] for h in hs)
        return sum(h[1] for h in hs) / req / allowed if req > 0 else 0

    b1, b6, b72 = burn(1), burn(6), burn(72)
    alert = "page" if b1 >= 14.4 or b6 >= 6 else "ticket" if b72 >= 1 else "none"
    return {"budget": budget, "consumed": consumed, "burn1h": b1, "burn6h": b6, "burn72h": b72, "alert": alert}
'''},
    compare="float",
    tests=[
        ([0.999, [[10000, 5]] * 10 + [[10000, 200]]], True),
        ([0.999, [[10000, 2]] * 24], True),
        ([0.99, [[1000, 5]] * 4 + [[1000, 70]] * 6], True),
        ([0.999, [[0, 0]] * 5], False),
        ([0.995, [[2000, 15]] * 100], False),
        ([0.999, [[50000, 10]] * 80 + [[50000, 60]] * 2], False),
        ([0.9, [[100, 100]]], False),
        ([0.999, [[1000, 0]] * 70 + [[0, 0]]], False),
        ([0.999, [[100000, 50]] * 200 + [[100000, 300]] * 3], False),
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


def task(title, brief, deliverables, rubric):
    return {"title": title, "brief": brief, "deliverables": deliverables, "rubric": rubric}


lesson(
    "Authentication",
    "Authentication proves who the caller is. Passwords are stored only as the output of a deliberately slow, salted hash (Argon2id, scrypt or bcrypt), so a stolen database costs an attacker real compute per guess, per user. After login the server either keeps a session (a random id in an HttpOnly cookie, state on the server, instantly revocable) or issues a signed token such as a JWT (verified without a lookup, but hard to revoke before it expires). Pick sessions for a first-party web app; short-lived access tokens plus refresh tokens when many services or clients must verify identity on their own.",
    ["Never store plain or fast-hashed (MD5, SHA-256) passwords: GPUs try billions of fast hashes per second.",
     "A unique random salt per user defeats precomputed rainbow tables and makes equal passwords hash differently.",
     "Tune the work factor so one hash takes tens to hundreds of milliseconds, and re-hash on login when you raise it.",
     "Compare secrets in constant time and give the same error for 'no such user' and 'wrong password' (no user enumeration).",
     "Session cookies: HttpOnly, Secure, SameSite; rotate the id at login. Tokens: short expiry, refresh tokens, a deny-list for emergencies.",
     "Rate-limit login attempts and offer MFA: hashing protects the database, not the login form."],
    [("Why is SHA-256 a poor choice for storing passwords, even with a salt?",
      ["It is fast, so an attacker with the hashes can test billions of guesses per second", "It has known collisions that reveal passwords", "Its output is too short to store safely", "It cannot be salted"], 0,
      "Password hashes must be slow and ideally memory-hard; SHA-256 is designed to be fast. It has no practical collisions, and salting it is possible but does not slow guessing."),
     ("Two users choose the password 'Summer2024!'. With per-user salts, what does the database show?",
      ["Two different hashes", "Two identical hashes", "One hash shared by both rows", "The password encrypted with each user's key"], 0,
      "The salt is mixed into the input, so identical passwords produce different hashes; an attacker cannot crack both at once or spot reuse."),
     ("A security incident requires logging out one user everywhere, immediately. Which design makes this simplest?",
      ["Server-side sessions: delete the session records", "Stateless JWTs with a 24-hour expiry", "Storing the password hash in the cookie", "Long-lived refresh tokens with no server-side record"], 0,
      "Sessions live on the server, so deleting them revokes access at once. A self-contained token stays valid until it expires unless you add a deny-list, which reintroduces server state."),
     ("Your login form says 'no account with that email' for unknown emails and 'wrong password' otherwise. What is the problem?",
      ["It lets attackers enumerate which emails have accounts", "It breaks password hashing", "It violates the HTTP spec", "Nothing, it is better UX with no risk"], 0,
      "Distinct messages (or distinct response times) reveal valid accounts, which feeds credential stuffing and phishing. Return one generic error.")],
    task("Build and attack a login",
         "On your laptop, write a tiny login service in the language you prefer (Flask, Express or similar) with a users table in SQLite. Store passwords with a real library (argon2-cffi, bcrypt or the Node argon2 package) and per-user salts, and issue an HttpOnly, SameSite session cookie at login. Then try to break it: time 100 logins for an existing and a non-existing user, and dump the table to show what an attacker would see. Finally raise the work factor and make login transparently re-hash old records.",
         ["The service code with signup, login, logout and a protected /me route", "A short table of measured hash times at two work factors", "Proof that logout invalidates the session server-side (a curl transcript)", "One paragraph on when you would switch to tokens instead of sessions"],
         ["Passwords are never logged or stored in plain text", "Unknown-user and wrong-password responses look and take the same", "Cookie flags are HttpOnly, Secure (behind TLS) and SameSite", "Old hashes are upgraded on the next successful login"]),
)

lesson(
    "Authorization",
    "Authorization decides what an authenticated caller may do, and it must be enforced on the server on every request, for every object, not just by hiding buttons in the UI. Role-based access control (RBAC) grants permissions through roles and is easy to audit; attribute-based access control (ABAC) evaluates rules over user, resource and context attributes (owner, tenant, time) and handles 'only your own invoices' cleanly. Grant the least privilege that works and deny by default. Return 401 when you do not know who the caller is and 403 when you do but the answer is no.",
    ["Check authorization in the backend for every request; client-side checks are UX, not security.",
     "Object-level checks matter most: /invoices/123 must verify the caller may see invoice 123 (broken object-level authorization tops the OWASP API Top 10).",
     "RBAC: users -> roles -> permissions; simple to reason about, but role explosion appears when rules depend on data.",
     "ABAC / policy engines (OPA, Cedar) express rules like 'same tenant and owner or manager' as code you can test.",
     "Least privilege and deny by default: new endpoints are closed until a permission grants them.",
     "401 = not authenticated (send credentials); 403 = authenticated but forbidden. Some APIs return 404 to hide that a resource exists."],
    [("A user changes the URL from /orders/1001 to /orders/1002 and sees someone else's order. What failed?",
      ["Object-level authorization: the server never checked ownership of order 1002", "Authentication: the session expired", "Rate limiting", "CORS configuration"], 0,
      "The caller was correctly authenticated; the server just never checked that this caller may read that specific object (an IDOR / BOLA bug)."),
     ("A logged-in viewer calls DELETE /projects/7 and lacks permission. Which status fits best?",
      ["403 Forbidden", "401 Unauthorized", "400 Bad Request", "500 Internal Server Error"], 0,
      "The server knows who the caller is and refuses: 403. 401 means credentials are missing or invalid and the client should authenticate."),
     ("Rules like 'managers can approve expenses under 5,000 in their own department' are awkward in pure RBAC. Why?",
      ["They depend on attributes of the resource and user, so you would need a role per department and limit", "RBAC cannot express write permissions", "RBAC is slower to evaluate than ABAC", "RBAC requires one role per user"], 0,
      "RBAC answers 'which role may do which action'; data-dependent conditions push you to multiply roles (role explosion). ABAC evaluates the attributes directly."),
     ("The admin button is hidden in the UI for non-admins. Is the admin API protected?",
      ["No, anyone can call the API directly; the server must check the permission", "Yes, if the JavaScript bundle is minified", "Yes, because CORS blocks other origins", "Yes, if the route is not linked anywhere"], 0,
      "Hiding UI is not access control. Any client (curl, a script) can call the endpoint; only the server-side check protects it.")],
    task("Write and test an authorization policy",
         "Take a small multi-tenant app idea (projects, documents, members with roles owner, editor, viewer). Write the policy as a table of role x action, then implement it as one middleware or function that every route calls. Add the object-level rule that users only ever see documents of their own tenant. Write tests that try each role against each action, plus a cross-tenant access attempt, and check the status codes.",
         ["A role x action permission matrix", "The authorization function or middleware and the routes using it", "A test file covering every role/action pair and a cross-tenant attempt", "A short note on where you return 401, 403 or 404 and why"],
         ["Every route goes through the same check (no route forgot it)", "Unknown actions and roles are denied by default", "Cross-tenant access fails even with a guessed id", "Tests assert exact status codes"]),
)

lesson(
    "API integration",
    "Every call to another service can be slow, fail, or succeed without you hearing back. Set explicit connect and read timeouts (defaults are often infinite), retry only failures that are transient (timeouts, 429, 502, 503, 504) and only when repeating is safe, and space retries with capped exponential backoff plus jitter so a fleet of clients does not retry in lockstep. Make non-idempotent calls safe to retry with an idempotency key the server uses to return the original result instead of doing the work twice.",
    ["Always set timeouts; a missing timeout turns a slow dependency into exhausted threads and an outage of your own.",
     "Retry transient errors only: 4xx like 400, 401, 404 and 422 will fail the same way again.",
     "Backoff: wait min(cap, base x 2^n); full jitter picks uniformly in [0, that], which spreads out synchronised clients.",
     "A timed-out POST may have succeeded. Retry it only with an idempotency key, or after a 429 that says nothing was done.",
     "Retry in one layer only and cap attempts: three layers retrying three times each multiplies load by 27.",
     "Honour Retry-After, and wrap flaky dependencies in a circuit breaker so you stop calling while they are down."],
    [("A payment POST times out after 10 s. What is the safe way to retry it?",
      ["Retry with the same idempotency key so the provider returns the original result if it already charged", "Retry immediately without changes", "Never retry any POST", "Retry with a new idempotency key each time"], 0,
      "A timeout does not mean failure: the charge may have gone through. The same key lets the server deduplicate; a new key per attempt defeats the purpose."),
     ("Why add jitter to exponential backoff?",
      ["So clients that failed together do not all retry at the same instant", "To make each retry faster", "To make retries deterministic for tests", "Because HTTP requires it"], 0,
      "Without jitter, every client that saw the same outage retries on the same schedule and hammers the recovering service in synchronised waves."),
     ("Which response should normally NOT be retried?",
      ["422 Unprocessable Entity", "503 Service Unavailable", "429 Too Many Requests", "504 Gateway Timeout"], 0,
      "422 means the request itself is invalid; sending it again changes nothing. 503, 429 and 504 are typically transient."),
     ("Your service calls B, which calls C; each layer retries 3 times on failure. C goes down. How many calls can one user request cause at C?",
      ["Up to 9", "Up to 3", "Up to 6", "Exactly 1"], 0,
      "Retries multiply across layers: 3 attempts at B for each of 3 attempts from you = 9 at C. Retry at one layer (usually the edge) and fail fast elsewhere.")],
    task("Harden a flaky HTTP client",
         "Run a tiny fake upstream locally (a few lines of Flask or Express) that randomly delays, returns 503 or 429 with Retry-After, or succeeds. Write a client wrapper with connect/read timeouts, capped exponential backoff with full jitter, a maximum attempt count and an overall deadline, and idempotency keys on POST. Make the fake server remember keys and replay the stored response. Measure how many requests succeed and how long they take with and without your wrapper.",
         ["The fake upstream and the client wrapper code", "A results table: success rate and p95 latency, with and without retries", "A log excerpt showing a POST retried with the same key and not executed twice", "A short list of which status codes you retry and why"],
         ["Timeouts are set explicitly on every call", "Only transient errors are retried, with a cap on attempts and total time", "Retry-After is honoured when present", "Duplicate POSTs are provably deduplicated"]),
)

lesson(
    "Webhooks",
    "A webhook is an HTTP callback: when something happens on the provider's side (a payment succeeds, a PR is merged) it POSTs an event to your URL. Because anyone can POST to that URL, verify the signature: an HMAC-SHA256 of the timestamp and the raw body using a shared secret, compared in constant time, with a timestamp tolerance to block replays. Delivery is at-least-once and may arrive out of order, so dedupe by event id and avoid assuming sequence. Respond 2xx quickly and push the work onto a queue; slow handlers cause timeouts, which cause redeliveries.",
    ["Verify the HMAC over the raw request bytes; re-serialised JSON will not match byte for byte.",
     "Include the timestamp in the signed payload and reject events older than a tolerance (Stripe's libraries default to 5 minutes).",
     "At-least-once delivery means duplicates: store processed event ids and make handlers idempotent.",
     "Ack fast (2xx within the provider's timeout), then process asynchronously from a queue.",
     "Events can arrive out of order; when it matters, fetch the current object from the provider's API instead of trusting the payload's sequence.",
     "Support secret rotation: accept signatures from the old and new secret during a transition window."],
    [("Why must the signature be checked against the raw request body rather than the parsed JSON?",
      ["Parsing and re-serialising can change whitespace and key order, so the bytes no longer match what was signed", "Parsed JSON is slower to hash", "HMAC only works on binary data", "The provider signs only the headers"], 0,
      "An HMAC is over exact bytes. Frameworks that parse the body first lose those bytes; keep the raw body for verification."),
     ("An attacker captures a valid signed webhook and replays it an hour later. What stops it?",
      ["A signed timestamp checked against a tolerance window, plus event-id dedupe", "TLS on your endpoint", "Returning 200 quickly", "Rate limiting by IP"], 0,
      "TLS protects the wire, not a captured request. The timestamp is inside the signature so it cannot be altered, and dedupe catches replays within the window."),
     ("Your handler takes 40 s to generate an invoice PDF before responding; the provider times out at 30 s. What happens?",
      ["The provider marks delivery failed and retries, so you process the event again", "The provider waits as long as needed", "The event is lost forever", "The provider sends a smaller payload"], 0,
      "Slow handlers turn into duplicate deliveries. Acknowledge immediately, enqueue the work, and dedupe by event id."),
     ("Which statement about webhook delivery order is safest to design for?",
      ["Events may arrive out of order and more than once", "Events arrive exactly once, in order", "Events arrive in order but may be lost", "Order is guaranteed if you respond quickly"], 0,
      "Providers retry independently per event, so a retried 'created' can land after 'updated'. Design for at-least-once and any order.")],
    task("Receive webhooks you can trust",
         "Write a local endpoint that receives signed webhooks. Write a small sender script that signs payloads with HMAC-SHA256 over 'timestamp.body' and sends them, sometimes twice, sometimes with a stale timestamp, sometimes tampered. Your endpoint verifies in constant time, rejects stale events, dedupes by event id in SQLite, returns 200 within 100 ms and hands real work to a background worker (a thread or a simple queue table). Show the results of each scenario.",
         ["Receiver and sender code", "A table of scenarios (valid, duplicate, stale, tampered, wrong secret) with the status returned and whether work ran", "The dedupe table schema", "Notes on how you would rotate the secret without downtime"],
         ["Verification uses the raw body and a constant-time compare", "Duplicates return 2xx but do not run work twice", "The HTTP response does not wait for the slow work", "Stale and tampered events are rejected"]),
)

lesson(
    "Rate limiting in practice",
    "Rate limiting protects your service and your other customers from one noisy client. A token bucket per key (API key, user, or IP) allows bursts up to the bucket size while enforcing an average rate equal to the refill rate. Over the limit, respond 429 Too Many Requests with a Retry-After header so well-behaved clients back off. With more than one server instance, keep the counters in a shared store such as Redis and update them atomically (INCR with EXPIRE, or a Lua script), or each instance enforces its own separate limit.",
    ["Token bucket: capacity = allowed burst, refill rate = sustained rate; one request spends one token.",
     "Fixed windows are simple but allow up to 2x the limit across a window boundary; sliding windows and token buckets smooth this.",
     "Key choice is policy: per API key for customers, per user for abuse, per IP for anonymous traffic (beware NAT and proxies).",
     "Return 429 with Retry-After (and optionally rate-limit headers showing remaining quota).",
     "Counters must be shared and atomic across instances: Redis INCR/EXPIRE or a Lua script running read-modify-write in one step.",
     "Decide fail-open vs fail-closed for when the limiter store is down, and limit expensive endpoints separately."],
    [("A limit is 100 requests per minute using fixed windows. What is the worst-case burst a client can send?",
      ["About 200 requests in a couple of seconds around the window boundary", "Exactly 100 in any 60-second span", "100 per second", "1 request per 0.6 seconds"], 0,
      "A client can spend 100 at 0:59 and another 100 at 1:00, because the counter resets at the boundary."),
     ("Four app instances each keep an in-memory limiter of 100 requests/min per user. What is the effective limit?",
      ["Up to 400 per minute, depending on how the load balancer spreads requests", "Exactly 100 per minute", "25 per minute", "Unlimited"], 0,
      "Each instance counts separately. A shared store (Redis) gives one counter per key for the whole fleet."),
     ("Why use a Lua script (or MULTI) in Redis for a token bucket instead of GET then SET from the app?",
      ["GET-then-SET races: two requests can read the same token count and both pass", "Lua is faster than network calls in every case", "Redis cannot store numbers otherwise", "It encrypts the counter"], 0,
      "Read-modify-write from the app is not atomic. Redis runs a script as one step, so concurrent requests see consistent counts."),
     ("Which response best helps a well-behaved client?",
      ["429 with a Retry-After header", "500 with an error message", "403 Forbidden", "200 with an empty body"], 0,
      "429 says 'slow down', and Retry-After says for how long. 403 implies a permission problem; 500 implies your bug.")],
    task("Put a shared rate limiter in front of an API",
         "Run Redis locally (docker run -p 6379:6379 redis) and a tiny API with two instances on different ports. Implement a token bucket per API key in Redis using a Lua script, returning 429 and Retry-After when empty. Hammer it with a load tool (hey, ab or a Python script) through both instances and show that the limit holds across them. Then repeat with an in-memory limiter and compare.",
         ["The Lua script and middleware code", "Load test output for shared vs in-memory limiting", "A short policy: which keys, which limits, which endpoints are stricter", "Your choice of fail-open or fail-closed and why"],
         ["The limit holds across instances", "Bursts up to capacity pass, sustained traffic is held to the refill rate", "429 responses include Retry-After", "The update is atomic (no GET-then-SET race)"]),
)

lesson(
    "State management on the front end",
    "Front-end bugs are mostly state bugs: two copies of the same fact that drift apart. Keep a single source of truth for each piece of state, derive everything else from it (counts, filtered lists, 'is valid') instead of storing it, and let data flow one way: events dispatch actions, a reducer or store computes the next state, the view re-renders. Separate server cache (data owned by the backend, which needs fetching, caching, revalidation; tools like TanStack Query or SWR) from UI state (open modals, form drafts, selected tab), which stays local to the component that owns it.",
    ["Single source of truth: one owner per fact; never copy props into state 'to edit them' without a plan to resync.",
     "Derived state is computed, not stored: storing it creates a second copy that can disagree.",
     "Unidirectional flow (action -> reducer -> state -> view) makes every change traceable and testable as a pure function.",
     "Server cache is a different problem: staleness, refetch, dedup, invalidation after mutations. Use a query library rather than a global store.",
     "Keep UI state as local as possible; lift it up only to the nearest common parent that needs it.",
     "Put shareable state in the URL (filters, page, selected id) so reload and links work."],
    [("A cart stores items and also a separate 'total' field updated by hand in three places. What is the better design?",
      ["Store only the items and compute the total from them when rendering", "Store the total in localStorage too", "Recalculate the total on a timer", "Keep both and add tests"], 0,
      "The total is derived state. Computing it from the single source (items) makes it impossible for the two to disagree; memoize if it is expensive."),
     ("Why should a reducer return a new object rather than mutate the old state?",
      ["Change detection compares references; mutation hides changes and breaks time-travel and undo", "Mutation is slower in JavaScript", "Reducers cannot access the old state", "Browsers forbid mutating objects"], 0,
      "UI libraries decide what to re-render by comparing references. A mutated object is the same reference, so updates are missed and history is lost."),
     ("Which belongs in a server-cache tool (TanStack Query / SWR) rather than a global UI store?",
      ["The list of the user's projects fetched from the API", "Whether the sidebar is collapsed", "The text typed into a search box before submit", "Which tab is active"], 0,
      "Data owned by the server needs caching, background refresh and invalidation after mutations: that is what query libraries handle."),
     ("A filter selection should survive page reload and be shareable as a link. Where should it live?",
      ["In the URL query string", "In a component's local state", "In a global store only", "In a cookie"], 0,
      "The URL is the natural source of truth for navigational state: reload, back button and shared links all work.")],
    task("Refactor a tangled component to one source of truth",
         "Build (or take) a small to-do or shopping-cart page in React, Vue or plain JavaScript that keeps duplicated state: a stored count, a stored filtered list and a stored total. Refactor it so a single reducer owns the data, everything else is derived with selectors, the filter lives in the URL, and server data is fetched through a query hook or a small cache wrapper. Write unit tests for the reducer as a pure function.",
         ["Before and after code", "A state inventory: every piece of state, its owner, and whether it is source, derived, server cache or UI", "Reducer unit tests", "A one-paragraph explanation of a bug the old design allowed"],
         ["No piece of derived data is stored", "The reducer is pure and fully tested", "Reload keeps the filter", "Server data and UI state are handled by different mechanisms"]),
)

lesson(
    "Redis",
    "Redis is an in-memory data structure server: strings, hashes, lists, sets and sorted sets, each with atomic commands, and a TTL on any key. Commands execute one at a time on a single main thread, which makes every command atomic and latency very low, but it also means one slow command (KEYS *, a huge ZRANGE, a big Lua script) blocks every other client. Data lives in memory; persistence is optional: RDB snapshots (compact, may lose minutes), the append-only file (AOF, typically fsync every second, may lose about a second), both, or none for a pure cache.",
    ["Strings with INCR/INCRBY for counters; SET key value NX EX 30 for a simple lock or 'only once' flag.",
     "Hashes store objects field by field (HSET/HGET) without rewriting the whole value.",
     "Sorted sets (ZADD, ZINCRBY, ZREVRANGE) give O(log n) leaderboards, rankings and time-ordered indexes.",
     "EXPIRE/TTL make keys disappear automatically; set maxmemory and an eviction policy (e.g. allkeys-lru) for caches.",
     "Single-threaded command execution: use SCAN instead of KEYS, keep values and scripts small.",
     "Persistence trade-off: RDB for fast restarts and backups, AOF for less data loss; replication is asynchronous, so a failover can lose recent writes."],
    [("You need a leaderboard with 'top 10' and 'my rank' for millions of players. Which Redis type fits?",
      ["Sorted set", "List", "String per player", "Set"], 0,
      "A sorted set keeps members ordered by score with O(log n) updates and rank queries (ZINCRBY, ZREVRANK, ZREVRANGE)."),
     ("Why can running KEYS user:* on a production Redis cause an outage?",
      ["It scans every key on the single command thread, blocking all other clients until it finishes", "It deletes the matching keys", "It disables persistence", "It forces a failover"], 0,
      "KEYS is O(n) over the whole keyspace and nothing else runs meanwhile. SCAN iterates in small, non-blocking batches."),
     ("Two app servers both run GET counter, add 1, then SET counter. What goes wrong and what fixes it?",
      ["Lost updates from a race; use INCR, which is atomic", "Nothing, Redis is single-threaded so this is safe", "Keys expire too early; use PERSIST", "Values overflow; use a hash"], 0,
      "Each command is atomic, but a GET followed by a SET from the client is two commands; another client can interleave. INCR does both in one."),
     ("With appendfsync everysec, what is the typical worst-case data loss on a crash?",
      ["About one second of writes", "Nothing at all", "Everything since the last RDB snapshot, possibly hours", "Only expired keys"], 0,
      "The AOF is fsynced once per second, so writes in the last second may be lost. 'always' fsyncs every write at a large throughput cost.")],
    task("Model three features in Redis",
         "Run Redis locally with Docker. Using redis-cli or a small script, implement: a page-view counter per article with a daily key that expires after 48 hours, a user profile stored as a hash, and a weekly leaderboard with a sorted set. Then run redis-benchmark for GET/SET and compare with a deliberately slow command (KEYS * on 200,000 keys) while another client measures latency. Finally switch on AOF and kill the container mid-write to see what survives.",
         ["The commands or script for each feature", "Latency numbers with and without the KEYS * run", "What survived the crash with RDB only vs AOF everysec", "A short note on which persistence mode you would pick for a cache and for a job queue"],
         ["Every key that should expire has a TTL", "Counters use atomic commands, not GET+SET", "The blocking effect of KEYS is measured, and SCAN is proposed", "Persistence choice is justified by the data-loss tolerance"]),
)

lesson(
    "Caching in practice",
    "Cache-aside is the default pattern: read from the cache, on a miss read the database and fill the cache with a TTL; on writes, update the database and delete the cached key. Good keys include every input that changes the value (namespace, version, id, locale) so different results never share a key. The TTL is a safety net that bounds staleness. Watch for the stampede: when a hot key expires, thousands of requests miss at once and hit the database together; protect it with request coalescing (one loader, others wait), a short lock, early refresh or TTL jitter.",
    ["Cache-aside: the app owns the logic; the cache can be dropped without losing data.",
     "On write, delete the key rather than updating it: concurrent writers updating the cache can leave the older value in place.",
     "Key design: service:entity:version:id plus any parameter that changes the output (user, locale, page).",
     "TTLs bound staleness; add random jitter so keys written together do not expire together.",
     "Stampede protection: single-flight per key, a lock with a short timeout, or refreshing before expiry.",
     "Measure hit ratio and latency; cache what is read often, expensive to compute and tolerant of slight staleness."],
    [("After updating a product price in the database, what does cache-aside do with the cached product?",
      ["Deletes the key so the next read reloads it", "Leaves it until the TTL expires", "Updates the cache first, then the database", "Flushes the entire cache"], 0,
      "Invalidate the single key. Leaving it serves stale prices until the TTL; updating the cache from writers can race; flushing everything causes a stampede."),
     ("A homepage cache key 'home' is served to every user, but the page shows the user's currency. What is the bug?",
      ["The key is missing an input (currency) that changes the value", "The TTL is too long", "The cache is too small", "Cache-aside cannot cache HTML"], 0,
      "Every input that changes the output must be in the key, or users see each other's variants."),
     ("A hot key expires and 5,000 concurrent requests all query the database. What is this and a fix?",
      ["A cache stampede; let one request rebuild while the others wait or get the stale value", "A cache penetration; add more replicas", "A write-back failure; switch to write-through", "Normal behaviour; increase database size"], 0,
      "Request coalescing, a short rebuild lock, or early refresh make only one request recompute the value."),
     ("Why add random jitter to TTLs of keys warmed at the same moment (for example after a deploy)?",
      ["So they do not all expire at the same instant and cause a synchronised wave of misses", "To make cache hits faster", "To save memory", "To make eviction deterministic"], 0,
      "Identical TTLs on keys written together expire together. Jitter spreads the reloads out.")],
    task("Add a cache to a slow endpoint and prove it helps",
         "Create a small API with an endpoint that runs a slow query (simulate 200 ms) against SQLite or Postgres. Add cache-aside with Redis: a deliberate key scheme, a TTL with jitter, invalidation on the update endpoint, and single-flight protection so only one request rebuilds an expired key. Load test before and after, and run a stampede test where many requests hit a just-expired key.",
         ["The cache layer code and key scheme", "Load test results before and after (throughput, p50, p95)", "Database query counts during the stampede test with and without protection", "A note on the maximum staleness a user can see and why that is acceptable"],
         ["Updates invalidate exactly the affected keys", "Keys include every input that changes the value", "The stampede test shows one rebuild, not hundreds", "Hit ratio is measured, not assumed"]),
)

lesson(
    "Database indexing in practice",
    "An index is a separate sorted structure, usually a B-tree, that lets the database find rows by seeking in O(log n) instead of scanning the whole table. EXPLAIN shows which one the planner chose: a sequential scan (Postgres Seq Scan, MySQL type ALL) versus an index scan or index-only scan. A composite index on (a, b, c) helps queries that filter on a left prefix: a, or a and b, or a and b with a range on c; it cannot seek on b alone. Every index also costs disk and slows every insert and update, so index for the queries you actually run.",
    ["B-tree lookups and range scans are O(log n) plus the rows returned; a full scan is O(n).",
     "Read EXPLAIN (ANALYZE) before and after: look for scans on large tables and estimated vs actual row counts.",
     "Composite index column order: equality columns first, then the range or sort column; the left-prefix rule decides what can use it.",
     "A covering index contains every column the query needs, enabling an index-only scan with no table lookups.",
     "Functions and leading wildcards defeat plain indexes: WHERE lower(email) = ... needs an expression index; LIKE '%x' cannot seek.",
     "Indexes are not free: each one is updated on every write and competes for memory; drop unused ones."],
    [("Index on (user_id, created_at). Which query can use it to seek?",
      ["WHERE user_id = 42 AND created_at > '2026-01-01'", "WHERE created_at > '2026-01-01'", "WHERE created_at = '2026-01-01' OR user_id = 42", "WHERE lower(user_id::text) = '42'"], 0,
      "Equality on the first column then a range on the second follows the left prefix. Filtering on created_at alone skips the leading column."),
     ("EXPLAIN shows 'Seq Scan on orders' for WHERE status = 'shipped', even though status has an index. A likely reason?",
      ["Most rows are 'shipped', so reading the whole table is cheaper than many index lookups", "Indexes are ignored in WHERE clauses", "The table has a primary key", "EXPLAIN always shows Seq Scan"], 0,
      "When a predicate matches a large fraction of rows, random index lookups cost more than one sequential pass. Indexes shine on selective predicates."),
     ("A write-heavy table has 12 indexes. What is the main cost?",
      ["Every insert and update must modify all 12 indexes, slowing writes and using more memory", "Reads become slower", "Queries return wrong results", "The table cannot have a primary key"], 0,
      "Index maintenance is paid on every write. Keep the indexes your queries need and drop the rest."),
     ("Which change lets 'SELECT email FROM users WHERE org_id = 7' run as an index-only scan?",
      ["An index on (org_id, email)", "An index on (email)", "An index on (email, org_id)", "A hash index on id"], 0,
      "(org_id, email) seeks on org_id and already contains email, so the table is never read. (email, org_id) cannot seek on org_id.")],
    task("Make a slow query fast with EXPLAIN",
         "Load a table of at least 1 million rows into Postgres in Docker (generate_series makes this easy), for example orders(id, user_id, status, created_at, total). Write three realistic queries (a user's recent orders, daily totals for a status, a lookup by email-like text) and record EXPLAIN ANALYZE for each. Add the smallest set of indexes that fixes them, record the plans again, then measure insert throughput before and after adding the indexes.",
         ["The schema, data generator and three queries", "EXPLAIN ANALYZE output before and after for each query", "Insert throughput with and without the new indexes", "A justification of column order for each composite index"],
         ["Each index maps to a real query", "Plans change from scans to index (or index-only) scans", "The write cost is measured, not ignored", "Column order follows equality-then-range"]),
)

lesson(
    "Background jobs and queues",
    "Anything slow or unreliable (emails, image processing, calling third parties, reports) should leave the request path: the request enqueues a job and returns, and workers process jobs from the queue at their own pace. Most queues deliver at-least-once, so a job can run twice after a crash or timeout; jobs must be idempotent. Failures are retried with exponential backoff, and a job that keeps failing (a poison message) moves to a dead-letter queue after N attempts, where it waits for a human instead of blocking the queue.",
    ["Queues decouple request latency from work latency and absorb bursts: workers drain at a steady rate.",
     "At-least-once delivery: design jobs to be idempotent (check-then-act with a unique key, upserts, 'already sent' flags).",
     "Retry with backoff and a cap; after max attempts, send to a dead-letter queue and alert on its size.",
     "Visibility timeout / acknowledgement: a job is only removed when the worker acks; set the timeout longer than the job takes.",
     "Enqueue after the database commit (or via an outbox), or a worker may read a row that does not exist yet.",
     "Monitor queue depth and the age of the oldest job: they show trouble before users do."],
    [("A worker crashes after sending a welcome email but before acknowledging the job. What happens next and what should the design be?",
      ["The job is redelivered; the job should record that the email was sent and skip if already done", "The job is lost; add more workers", "The queue deletes the job automatically", "The email is unsent; nothing else is needed"], 0,
      "With at-least-once delivery the unacked job comes back. Idempotency (a sent flag keyed by job or user) prevents a duplicate email."),
     ("One malformed job crashes the worker every time it runs. What prevents it from blocking everything?",
      ["A max-attempts limit that moves it to a dead-letter queue", "Retrying it forever without delay", "Restarting the queue server", "Increasing the visibility timeout"], 0,
      "A poison message must be set aside after N tries so other jobs flow; the DLQ keeps it for inspection and redrive after a fix."),
     ("A request handler inserts an order and enqueues 'send receipt' inside the same transaction, but the worker sometimes cannot find the order. Why?",
      ["The worker ran before the transaction committed", "The queue reorders messages", "The worker uses a different database", "Receipts are too large"], 0,
      "The job became visible before the row did. Enqueue after commit, or write to an outbox table in the same transaction and relay it."),
     ("Which metric best tells you workers are falling behind?",
      ["Age of the oldest job in the queue", "CPU usage of the queue server", "Number of worker processes", "Total jobs processed since start"], 0,
      "Growing oldest-job age means work is waiting longer than expected, regardless of how busy machines look.")],
    task("Move email sending to a queue",
         "Take a small web app (or write one) whose signup handler sends a welcome email synchronously (simulate with a 2-second sleep that fails 20% of the time). Move the work to a queue (Redis with RQ, Celery, BullMQ, or a jobs table in Postgres with SELECT ... FOR UPDATE SKIP LOCKED). Add retries with backoff, a dead-letter queue after 5 attempts, and idempotency so a retried job never sends twice. Kill a worker mid-job and show the outcome.",
         ["Before/after signup latency", "Worker code with retry, DLQ and idempotency", "A log of a job that failed, retried and succeeded, and one that ended in the DLQ", "A short runbook: how to inspect and redrive DLQ jobs"],
         ["The request returns without waiting for the email", "Killing a worker does not lose or duplicate an email", "Poison jobs end up in the DLQ", "Queue depth and oldest-job age are visible somewhere"]),
)

lesson(
    "WebSockets",
    "A WebSocket starts as an HTTP request with Upgrade: websocket; the server answers 101 Switching Protocols and the same TCP connection becomes a persistent, two-way channel of messages. That suits chat, collaboration, games and live dashboards where the server must push and the client must send often. Connections are stateful, so scaling out needs a pub/sub backbone (Redis, NATS, Kafka) to fan messages out to clients on other servers, and heartbeats (ping/pong) to detect dead connections. If only the server pushes, Server-Sent Events are simpler; if updates are rare, polling is fine.",
    ["Handshake: GET with Upgrade: websocket and Sec-WebSocket-Key; server replies 101 with Sec-WebSocket-Accept.",
     "Full duplex over one connection: no per-message HTTP headers, low latency both ways.",
     "Rooms or topics map to sets of connections; with several servers, publish to a broker and let each server deliver to its local members.",
     "Heartbeats find half-open connections (lid closed, network gone) so you can free them; clients reconnect with backoff and resume.",
     "SSE: one-way server-to-client over plain HTTP with built-in reconnection; long polling: simplest fallback.",
     "Load balancers and proxies must allow upgrades and long idle times; deploys must drain or migrate live connections."],
    [("What status code completes a successful WebSocket handshake?",
      ["101 Switching Protocols", "200 OK", "201 Created", "426 Upgrade Required"], 0,
      "The server switches the connection from HTTP to the WebSocket protocol with 101. 426 tells a client it must upgrade."),
     ("Users connected to server A do not receive chat messages sent by users on server B. What is missing?",
      ["A shared pub/sub channel so each server forwards room messages to its own connections", "Sticky sessions", "A bigger connection limit", "HTTP/2"], 0,
      "Each server only knows its own sockets. Publishing every message to a broker lets every server fan it out locally."),
     ("A live stock ticker only pushes prices to browsers; clients never send data. Which is the simplest fit?",
      ["Server-Sent Events", "WebSockets with a custom protocol", "Polling every 10 ms", "WebRTC"], 0,
      "SSE is one-way server push over HTTP with automatic reconnect, and it works through most proxies without upgrade handling."),
     ("Why do servers send periodic pings to idle WebSocket clients?",
      ["To detect connections that died silently and free their resources", "To keep the CPU warm", "Because WebSocket messages expire", "To renew the TLS certificate"], 0,
      "A client that vanished (no FIN) leaves a half-open socket. Missed pongs reveal it so the server can close it; the traffic also keeps idle proxies from cutting the connection.")],
    task("Build a two-server chat with rooms",
         "Write a WebSocket server (ws for Node or websockets for Python) with rooms, heartbeats and a 30-second idle timeout. Run two instances on different ports and connect them through Redis pub/sub so a message sent on one reaches room members on the other. Write a small browser page or script client that reconnects with backoff. Kill one server and show what clients see.",
         ["Server and client code", "A demo log of a message crossing from instance A to a client on instance B", "Evidence that dead clients are cleaned up by the heartbeat", "A comparison note: when you would use SSE or polling instead"],
         ["Messages reach only members of the room", "Cross-instance delivery works through the broker", "Idle or dead connections are closed on time", "Clients reconnect without a thundering herd (backoff with jitter)"]),
)

lesson(
    "Load balancing in practice",
    "A load balancer spreads traffic over healthy servers. Layer 4 balancers route TCP/UDP connections by address and port: very fast and protocol-agnostic, but blind to URLs and headers. Layer 7 balancers understand HTTP: they terminate TLS, route by host or path, retry idempotent requests and add headers, at more CPU per request. Round robin is fine when requests cost about the same; least connections adapts when some requests are slow. Health checks remove failing servers (with rise/fall thresholds to avoid flapping), and sticky sessions pin a client to one server at the cost of uneven load.",
    ["L4: connection-level, fast, no content routing. L7: request-level, path/host routing, TLS termination, smarter retries.",
     "Round robin assumes equal cost per request; least connections follows actual load when durations vary.",
     "Active health checks probe an endpoint; passive checks watch real traffic errors. Use thresholds (e.g. 3 failures out, 2 successes in).",
     "Sticky sessions (cookie or IP hash) keep in-memory sessions working but unbalance load and lose sessions when a server dies; prefer a shared session store.",
     "Connection draining: stop sending new requests to a server being removed, let in-flight ones finish.",
     "The balancer itself must be redundant (a pair with a floating IP, or a managed cloud LB)."],
    [("Requests to an API vary from 5 ms to 5 s. Which algorithm usually spreads load better?",
      ["Least connections", "Round robin", "Random with no health checks", "Always the first server"], 0,
      "Round robin can pile slow requests on one server. Least connections sends new work where fewer requests are in flight."),
     ("You need to route /api to one pool and /static to another. Which balancer layer can do this?",
      ["Layer 7", "Layer 4", "Either, they are equivalent", "Neither; use DNS"], 0,
      "Path routing needs the HTTP request, which only an L7 balancer reads; L4 sees only IPs and ports."),
     ("A server fails one health check because of a GC pause and is pulled out, then put back, every minute. What fixes the flapping?",
      ["Fall/rise thresholds: require several consecutive failures to remove and successes to restore", "Shorter health-check intervals", "Removing health checks", "Sticky sessions"], 0,
      "Consecutive-result thresholds filter out one-off blips while still reacting to real failure."),
     ("What is the main downside of sticky sessions?",
      ["Load can become uneven and users lose their session if their server dies", "They make TLS impossible", "They require Layer 4", "They double latency"], 0,
      "Pinning ignores current load, and in-memory sessions vanish with the server. A shared session store removes the need for stickiness.")],
    task("Put nginx or HAProxy in front of three app instances",
         "With Docker Compose, run three copies of a small app whose response time varies, behind nginx or HAProxy. Configure round robin, then least connections, and load test both; record per-instance request counts and p95 latency. Add an active health check with fall/rise thresholds, kill one instance during the test, then bring it back. Finally enable sticky sessions and observe the distribution.",
         ["compose.yaml and the balancer config", "A results table per algorithm: requests per instance, p95 latency, errors", "A timeline of the kill/restore test showing when the instance left and rejoined", "A recommendation for this app with reasons"],
         ["Health checks remove a dead instance without user-visible errors beyond in-flight requests", "The comparison uses the same load for each algorithm", "Thresholds are chosen and explained", "Sticky sessions' effect on balance is measured"]),
)

lesson(
    "The testing pyramid",
    "The testing pyramid says: many fast, isolated unit tests at the base; fewer integration tests that check your code against real databases, queues and HTTP; and a handful of end-to-end tests that drive the deployed system like a user. Lower levels are fast, precise about what broke and cheap to run on every save; higher levels catch wiring and configuration mistakes but are slow, costly and flakier. The anti-pattern is the ice-cream cone: mostly manual and end-to-end tests, few unit tests, slow feedback.",
    ["Unit: one module, in memory, milliseconds; pinpoints the broken function.",
     "Integration: your code plus a real dependency (database, broker, HTTP client) started in a container; catches query and mapping bugs.",
     "End-to-end: the whole system through its UI or public API; covers critical journeys only.",
     "Contract tests check that a provider still satisfies what its consumers expect, without running both together.",
     "Shapes are a guide, not a law: some teams favour more integration tests (the 'testing trophy') when most bugs live in wiring.",
     "Optimise for feedback time: the full suite on every PR should finish in minutes."],
    [("A team has 40 Selenium tests, 10 unit tests and a 50-minute build that fails randomly. What shape is this and what is the first move?",
      ["Ice-cream cone; push most checks down into unit and integration tests and keep a few critical E2E journeys", "Pyramid; add more E2E tests", "Hourglass; remove unit tests", "Healthy; just add retries"], 0,
      "Top-heavy suites are slow and flaky. Moving logic checks down gives faster, more precise feedback; E2E covers only key journeys."),
     ("Which bug is an integration test most likely to catch that a unit test with mocks would miss?",
      ["A SQL query that uses a column name the real schema does not have", "An off-by-one in a pure function", "A typo in a log message", "A wrong default argument in a helper"], 0,
      "Mocks only return what you told them to. Running against a real database exposes schema and query mistakes."),
     ("Why are end-to-end tests kept few?",
      ["They are slow, expensive to maintain and fail for many reasons unrelated to the change", "They cannot find real bugs", "They cannot run in CI", "They only work with mocks"], 0,
      "E2E tests are valuable but each one touches the whole stack, so failures are slow to run and hard to diagnose."),
     ("Two services are developed by different teams. What gives fast feedback that the consumer's expectations still hold?",
      ["Consumer-driven contract tests", "A shared staging environment tested manually", "More unit tests in the consumer only", "Load tests"], 0,
      "Contract tests capture what the consumer relies on and verify the provider against it in the provider's own pipeline.")],
    task("Write a test plan for a checkout feature",
         "Pick a checkout flow: cart totals with discounts and tax, an orders table, a payment provider call, and a confirmation page. Write a test plan that lists what you would test at each level and why, then implement a slice of it: at least 8 unit tests for pricing, 2 integration tests against a real database in Docker (Testcontainers or docker compose), and 1 end-to-end test with Playwright or Cypress. Time each level.",
         ["The test plan as a table: behaviour, level, reason", "The implemented tests", "Run times per level", "A short note on what you deliberately did not test end to end"],
         ["Each behaviour is tested at the lowest level that can catch its bug", "Integration tests use real dependencies, not mocks", "The single E2E test covers the most valuable journey", "Total run time is reported and reasonable"]),
)

lesson(
    "Writing good tests",
    "A good test reads like a specification: Arrange the inputs, Act once, Assert on observable behaviour, with a name that says what should happen. Replace slow or uncontrollable collaborators with test doubles: stubs return canned answers, mocks also verify interactions, fakes are lightweight working implementations (an in-memory repository). Tests must be deterministic: inject the clock and random seeds, never sleep to wait, isolate shared state. A flaky test (passes and fails on the same code) destroys trust and must be fixed or quarantined. Coverage tells you which lines ran, not whether anything checked their result.",
    ["Arrange-Act-Assert, one behaviour per test, names like 'rejects expired coupon'.",
     "Assert on outputs and state, not on internal calls, unless the interaction is the behaviour (e.g. 'sends one email').",
     "Stub for inputs, mock for verifying outgoing commands, fake for realistic in-memory behaviour.",
     "Determinism: pass time and randomness in, avoid real network, wait on conditions rather than sleeps, reset shared state.",
     "Flaky tests: detect by reruns on the same commit, quarantine, then fix the root cause (time, order, concurrency, environment).",
     "Coverage is a floor, not a goal: mutation testing checks whether tests actually fail when the code is wrong."],
    [("A test passes locally but fails in CI about 1 run in 20, with no code change. What is it called and what is the right response?",
      ["A flaky test; quarantine it and fix the nondeterminism", "A broken test; delete the feature", "A slow test; add a sleep", "A regression; revert the last commit"], 0,
      "Different results on the same code is the definition of flaky. Retrying forever hides it; find the time, ordering or environment dependency."),
     ("Code that checks whether a coupon has expired calls new Date() internally, making tests depend on today's date. The best fix?",
      ["Pass the current time in (or inject a clock) and use fixed times in tests", "Run the tests only on certain days", "Mock the operating system clock globally", "Remove the expiry check"], 0,
      "Injecting time makes the function deterministic and lets tests cover 'one second before' and 'one second after' expiry precisely."),
     ("A suite has 95% line coverage, yet a bug in a discount calculation shipped. How is that possible?",
      ["The tests executed the code but did not assert on the discount amount", "Coverage tools are always wrong", "95% is too low to catch anything", "Discounts cannot be unit tested"], 0,
      "Coverage counts executed lines. Without assertions on the result, a wrong value still passes. Mutation testing exposes such gaps."),
     ("You need a repository dependency that supports save and find realistically in memory. Which double is that?",
      ["A fake", "A stub", "A dummy", "A spy"], 0,
      "A fake is a working lightweight implementation. A stub returns canned values; a dummy is just a placeholder; a spy records calls.")],
    task("Fix a bad test suite",
         "Write (or take) a small module with a time-dependent rule, a random ID generator and a call to an email service, plus a deliberately bad test suite: a test that sleeps, one that depends on today's date, one that shares a global list, one with no assertions. Rewrite the suite with AAA structure, an injected clock and seed, a fake for the email service, and isolated state. Run each test 50 times in random order to prove it is deterministic, and run a mutation testing tool (mutmut, Stryker) once.",
         ["The original and rewritten tests", "A 50-run, random-order result showing zero flakes", "The mutation testing score before and after", "A short list of each smell you removed and why it was a problem"],
         ["No test sleeps or reads the real clock", "Each test asserts on observable behaviour", "Tests pass in any order", "Mutation score improved and surviving mutants are explained"]),
)

lesson(
    "Docker images",
    "A Docker image is a stack of read-only layers, one per filesystem-changing instruction, plus metadata; a container is a running process using that image with a thin writable layer on top. Docker caches each layer and reuses it until the instruction or its inputs change; after the first changed step, every later step rebuilds. So copy dependency manifests and install dependencies before copying source code. Deleting files in a later layer does not shrink the image; keep images small with multi-stage builds, slim or distroless bases, a .dockerignore and cleanup inside the same RUN.",
    ["Image = immutable layers; container = image + writable layer + process. Many containers can share one image.",
     "Cache invalidation is sequential: change step 3 and steps 3 onward rebuild.",
     "Order for speed: base, system packages, dependency manifest, install, then source code last.",
     "Multi-stage builds compile in a fat builder stage and copy only the artifact into a small runtime stage.",
     "A file added in one layer and removed in another still ships; combine install and cleanup in one RUN.",
     "Pin base images (tag or digest), run as a non-root user, and keep secrets out of layers and build args."],
    [("A Node Dockerfile does COPY . . then RUN npm ci. Every code change reinstalls all dependencies. The fix?",
      ["COPY package.json package-lock.json first, RUN npm ci, then COPY the rest", "Use a bigger base image", "Run npm ci in the container at startup", "Add --no-cache to the build"], 0,
      "Copying only the manifests first keeps the dependency layer cached until they change; source edits then rebuild only the last layers."),
     ("A Dockerfile runs 'RUN apt-get install build-essential' and later 'RUN apt-get remove build-essential'. The image is still large. Why?",
      ["The earlier layer with the compiler is still in the image; the removal only hides it", "apt-get remove does not work in Docker", "Docker compresses only the last layer", "The cache was disabled"], 0,
      "Layers are additive. Install, use and remove within one RUN, or build in a separate stage and copy only the result."),
     ("What is the difference between an image and a container?",
      ["An image is the read-only template; a container is a running instance with its own writable layer", "They are the same thing", "A container is a compressed image", "An image runs, a container is stored on disk"], 0,
      "You build and ship images; you run containers from them. Deleting a container discards its writable layer, not the image."),
     ("Why is a multi-stage build typically much smaller for a Go or Java service?",
      ["The final stage contains only the compiled artifact and runtime, not the compiler and build caches", "It compresses better", "It skips the base image", "It runs the build at container start"], 0,
      "Build tools stay in the builder stage; COPY --from brings only what runs into a minimal base.")],
    task("Shrink and speed up a Dockerfile",
         "Containerise a small app (Node, Python or Go). Start with a naive Dockerfile (COPY . . first, full base image, build tools left in). Measure image size (docker images) and rebuild time after a one-line code change. Then rewrite it: dependency layers first, .dockerignore, a multi-stage build, a slim or distroless runtime, a non-root user and a pinned base. Inspect layers with docker history (or dive) and compare.",
         ["Both Dockerfiles and the .dockerignore", "A table: image size and rebuild time after a code change, before and after", "docker history output for the final image with notes on each large layer", "A note on what you would scan for (vulnerabilities, secrets) in CI"],
         ["Code changes no longer reinstall dependencies", "The runtime image contains no compilers or package caches", "The container runs as non-root", "Numbers are measured, not estimated"]),
)

lesson(
    "Docker Compose and config",
    "Docker Compose describes a multi-service local environment in one file: the app, its database, cache and queue, their networks, volumes and environment. Services reach each other by service name through Compose's built-in DNS, and the whole stack starts with one command, so a new developer is productive in minutes. Configuration follows the twelve-factor rule: everything that differs between environments (URLs, credentials, feature flags) comes from environment variables, while the same image runs everywhere. Parse and validate config at startup and refuse to start if it is wrong.",
    ["One compose.yaml: services, images or builds, ports, volumes, networks, healthchecks.",
     "Service names are hostnames: the app connects to postgres:5432, not localhost.",
     "depends_on controls start order only; add condition: service_healthy with a healthcheck to wait for readiness.",
     "Twelve-factor config: same image in every environment, behaviour changed only by environment variables.",
     "Validate config at boot (types, required keys, ranges) and fail fast with every error listed.",
     "Keep secrets out of images and git: .env files locally (gitignored), a secret manager in production."],
    [("Inside Compose, the app's DATABASE_URL uses localhost:5432 and cannot connect to the postgres service. Why?",
      ["Inside the app container, localhost is the app container itself; use the service name postgres", "Postgres does not support TCP", "Port 5432 must be published to the host", "Compose does not create networks"], 0,
      "Each container has its own network namespace. Compose's DNS resolves service names to the right container."),
     ("depends_on: [db] is set, but the app still crashes because the database is not ready. What fixes it?",
      ["A healthcheck on db and depends_on with condition: service_healthy (plus retry logic in the app)", "Removing depends_on", "Adding sleep 1 to the Dockerfile", "Publishing the database port"], 0,
      "Plain depends_on waits for the container to start, not for Postgres to accept connections. Health-based conditions wait for readiness; apps should still retry."),
     ("Why does twelve-factor say config belongs in the environment instead of in the code or image?",
      ["The same build can be promoted through environments, and secrets stay out of the repository", "Environment variables are faster to read", "Images cannot contain files", "It is required by Docker"], 0,
      "Separating config from code means you test and ship one artifact; only the environment differs."),
     ("An app reads PORT lazily the first time it is needed and crashes in production at the first request. What practice prevents this?",
      ["Parse and validate all config at startup and refuse to boot on errors", "Use default values for everything", "Catch the exception and continue", "Read config from a file instead"], 0,
      "Fail fast: a bad deploy is rejected immediately (and health checks keep the old version serving) instead of failing on live traffic.")],
    task("Write a compose file for a full local stack",
         "Write compose.yaml for an app with Postgres, Redis and a background worker. Use healthchecks and depends_on conditions, named volumes for the database, a .env file for local secrets (gitignored) and an .env.example committed to the repo. Add a config module in the app that validates every environment variable at startup and prints all errors at once. Show a fresh clone going from zero to a working stack with one command.",
         ["compose.yaml, .env.example and the config module", "Terminal output of docker compose up from a clean state", "Output of the app refusing to start with two invalid variables", "A table of every config variable: type, default, required, secret or not"],
         ["Services use service names, not localhost", "The app waits for healthy dependencies", "No secret is committed", "Config errors are reported together at boot"]),
)

lesson(
    "Kubernetes basics",
    "Kubernetes runs containers across a cluster from declared desired state. A Pod is the smallest unit: one or more containers sharing an IP and volumes. A Deployment declares how many replicas of a pod template to run and manages them through ReplicaSets. A Service gives a stable virtual IP and DNS name in front of whichever pods currently match its label selector. You submit YAML to the API server, it is stored in etcd, and controllers run reconcile loops: observe actual state, compare with desired, act to close the gap, repeat. That is why deleted pods come back.",
    ["Declarative: you state what you want (3 replicas of image v2), not the steps to get there.",
     "Pod: ephemeral, gets a new IP when recreated; never address pods directly.",
     "Deployment -> ReplicaSet -> Pods; changing the template creates a new ReplicaSet and rolls over.",
     "Service: label selector + stable name (ClusterIP inside, NodePort/LoadBalancer outside); Ingress routes HTTP from outside.",
     "Control loop: controllers reconcile continuously and idempotently; the scheduler places pods; the kubelet runs them on nodes.",
     "Labels and selectors tie everything together; a typo in a label silently disconnects a Service from its pods."],
    [("You kubectl delete a pod that belongs to a Deployment with replicas: 3. What happens?",
      ["The ReplicaSet controller sees 2 pods instead of 3 and creates a new one", "The Deployment is deleted too", "Nothing; the cluster runs 2 pods", "The node restarts"], 0,
      "Desired state still says 3. The reconcile loop notices the difference and creates a replacement (with a new name and IP)."),
     ("Why do clients talk to a Service instead of pod IPs?",
      ["Pods are replaced and change IPs; the Service gives a stable name and load-balances over current matching pods", "Pod IPs are encrypted", "Services are faster than pods", "Pods cannot receive traffic"], 0,
      "The Service tracks pod endpoints by label selector, so callers do not care which pods exist right now."),
     ("A Service has selector app: web but the pods are labelled app: website. What do callers see?",
      ["No endpoints: connections fail, though both objects look healthy", "Traffic still reaches the pods", "Kubernetes renames the labels", "The pods crash"], 0,
      "Selectors match labels exactly. Check kubectl get endpoints when a Service does not reach its pods."),
     ("Which statement best describes a Kubernetes controller?",
      ["A loop that repeatedly compares desired and actual state and acts to converge them", "A one-time script run at deploy", "A load balancer in front of nodes", "A database that stores YAML"], 0,
      "Controllers are reconcile loops. Because they are level-based and idempotent, they recover from missed events and manual changes.")],
    task("Deploy an app to a local cluster",
         "Install kind, k3d or minikube on your laptop. Write manifests for a Deployment (3 replicas of a small web image), a ClusterIP Service and, optionally, an Ingress. Apply them, curl the service from a temporary pod, then experiment: delete a pod, scale to 5, break the Service selector, and change the image tag. Record what the cluster does each time with kubectl get pods -w and kubectl describe.",
         ["The YAML manifests", "A log of each experiment: the action, what you observed, why it happened", "kubectl get endpoints output with the selector broken and fixed", "A diagram of Deployment, ReplicaSets, Pods and Service after the image change"],
         ["Manifests apply cleanly and the app is reachable through the Service", "Each experiment is explained in terms of the reconcile loop", "The broken-selector case is diagnosed with endpoints", "The image change shows a new ReplicaSet"]),
)

lesson(
    "Kubernetes in production",
    "In production every container declares resource requests (what the scheduler reserves for it) and limits (the ceiling: CPU above the limit is throttled, memory above it gets the container OOM-killed). Probes tell Kubernetes about health: readiness decides whether a pod receives traffic, liveness decides whether to restart it, and a startup probe protects slow starters. The Horizontal Pod Autoscaler sets replicas to ceil(current x currentMetric / target), within min and max, with a stabilisation window for scaling down. Rolling updates replace pods gradually (maxSurge, maxUnavailable) and only proceed as new pods become ready.",
    ["Requests drive scheduling and HPA percentages; limits cap usage. Memory limit hit = OOMKilled; CPU limit hit = throttling.",
     "Readiness failing removes the pod from Service endpoints; liveness failing restarts the container.",
     "Never make liveness depend on downstream services: a database blip would restart every pod at once.",
     "HPA: desired = ceil(current x current/target), with a 10% tolerance and a scale-down stabilisation window (5 minutes by default).",
     "Rolling update: maxSurge extra pods up, maxUnavailable allowed down (25% each by default); bad readiness halts the rollout.",
     "Handle SIGTERM: stop accepting work, finish in-flight requests within terminationGracePeriodSeconds (30 s by default)."],
    [("4 pods average 90% CPU utilisation against a 60% target. What does the HPA formula recommend?",
      ["6 replicas", "5 replicas", "8 replicas", "4 replicas"], 0,
      "ceil(4 x 90 / 60) = ceil(6) = 6, assuming 6 is within maxReplicas."),
     ("A liveness probe checks that the database is reachable. The database has a 30-second hiccup. What happens?",
      ["Every pod fails liveness and is restarted, turning a brief blip into a full outage", "Pods stop receiving traffic but stay up", "Nothing, probes ignore errors", "Only one pod restarts"], 0,
      "Liveness should test only whether the process itself is stuck. Dependency checks belong, if anywhere, in readiness."),
     ("A container has memory request 256Mi and limit 512Mi and tries to use 700Mi. What happens?",
      ["It is OOM-killed and restarted", "It is throttled", "It is moved to another node", "The node gives it more memory"], 0,
      "Memory cannot be throttled; exceeding the limit kills the container. CPU over its limit is throttled instead."),
     ("During a rolling update the new pods never become ready. With default settings, what happens to the old version?",
      ["The rollout stalls and enough old pods keep serving, because unready new pods do not count as available", "All old pods are deleted immediately", "Kubernetes rolls back automatically and deletes the Deployment", "Traffic goes to the unready pods"], 0,
      "maxUnavailable limits how many old pods can be removed; without ready replacements the rollout halts (and progressDeadlineSeconds marks it failed) so you can roll back.")],
    task("Make a Deployment production-ready",
         "Extend your local-cluster Deployment: add CPU and memory requests and limits, readiness and liveness probes against separate endpoints, a startup probe, graceful shutdown handling of SIGTERM, a rolling update strategy and a PodDisruptionBudget. Install metrics-server, add an HPA targeting 60% CPU and drive load with a simple loop until it scales up, then watch it scale down after the stabilisation window. Finally deploy an image whose readiness always fails and observe the rollout.",
         ["The full manifest set (Deployment, Service, HPA, PDB)", "kubectl get hpa -w output during scale up and down, with the formula checked by hand", "The stalled-rollout evidence and the rollback command you used", "A note explaining your probe endpoints and what each checks"],
         ["Requests and limits are set and justified", "Liveness does not depend on downstream services", "The HPA scales as the formula predicts", "A bad image cannot take the service down"]),
)

lesson(
    "CI/CD pipeline",
    "Continuous integration builds and tests every change on a shared branch automatically; continuous delivery keeps the result always deployable; continuous deployment ships every passing change to production. A pipeline runs stages in order (lint, unit tests, build, integration tests, publish artifact, deploy to staging, smoke tests, deploy to production) and stops at the first failure. Build the artifact once, tag it with the commit SHA and promote that same artifact through every environment. Gates (tests, approvals, error-rate checks) decide promotion, and a rollback means redeploying the previous artifact, which only works if database migrations stay backward compatible.",
    ["Fast feedback first: cheap checks (lint, unit) early, slow ones later, independent jobs in parallel, dependency caches.",
     "Build once, promote the same immutable artifact (image digest) from staging to production.",
     "Gates: automated test results, required reviews, manual approval for production, post-deploy health checks.",
     "Rollback = redeploy the previous known-good artifact; keep it one command away and practise it.",
     "Expand/contract migrations (add column, backfill, switch, then drop) keep the old version runnable for rollback.",
     "Progressive delivery (canary, blue/green, feature flags) limits the blast radius of a bad release."],
    [("Why build the Docker image once and promote it, rather than rebuilding for each environment?",
      ["A rebuild can pick up different dependencies, so production would run something that was never tested", "Rebuilding is not allowed by Docker", "Images cannot be copied between registries", "It is only about saving CPU"], 0,
      "The artifact you tested in staging must be the exact bytes you ship. Rebuilds may resolve newer packages or base images."),
     ("A release renames a column in one migration. The release fails and you roll back the code. What breaks?",
      ["The old code queries the old column name, which no longer exists", "Nothing, rollbacks restore the schema automatically", "Only the CI cache", "The new code keeps running"], 0,
      "Code rollback does not undo schema changes. Expand/contract keeps both versions working during the transition."),
     ("Where should the slowest end-to-end tests sit in a pipeline?",
      ["After fast checks pass, so most failures are reported in the first minutes", "First, to catch the biggest problems", "Only after production deploy", "Nowhere; they are not needed"], 0,
      "Ordering by cost gives fast feedback: a lint or unit failure should not wait behind a 20-minute E2E job."),
     ("What distinguishes continuous deployment from continuous delivery?",
      ["Continuous deployment releases every passing change to production automatically; delivery keeps it releasable but a human decides", "They are synonyms", "Delivery skips tests", "Deployment only applies to mobile apps"], 0,
      "Both automate build and test; the difference is whether the final production step is automatic.")],
    task("Build a pipeline with a rollback",
         "Write a GitHub Actions (or GitLab CI) workflow for a small service: lint and unit tests in parallel, build and push an image tagged with the commit SHA, deploy to a local kind cluster or a staging namespace, run a smoke test, then require a manual approval for production. Add a rollback job that redeploys the previous SHA. Break the smoke test on purpose and show the pipeline stopping and the rollback restoring service. You can run workflows locally with act if you do not want to push.",
         ["The workflow file", "A screenshot or log of a green run and a failed run", "The rollback job and its output", "A short note on how a schema change would be released safely through this pipeline"],
         ["The artifact is built once and promoted by digest or SHA", "Fast stages run first and in parallel", "A failed gate stops promotion", "Rollback is automated and tested"]),
)

lesson(
    "Monitoring",
    "Observability rests on three signals. Metrics are cheap numeric time series (request rate, error ratio, latency histograms) that drive dashboards and alerts. Logs are detailed, structured events for explaining a specific failure. Traces follow one request across services and show where time went. Watch the four golden signals: latency, traffic, errors and saturation. Define service level indicators (SLIs) and objectives (SLOs) from the user's point of view; the error budget (1 - SLO) is how much unreliability you can spend. Page humans on symptoms (users failing, budget burning fast), not on causes like high CPU.",
    ["Metrics for 'is something wrong', logs for 'what exactly happened', traces for 'where in the call chain'.",
     "Golden signals: latency (track percentiles, not averages), traffic, errors, saturation.",
     "SLI: good events / valid events. SLO: target over a window, e.g. 99.9% of requests succeed over 30 days.",
     "Error budget = 1 - SLO; when it is spent, prioritise reliability over features.",
     "Alert on burn rate of the budget (multi-window), so short blips do not page but sustained fast burns do.",
     "Every page must be actionable, with a runbook; keep metric label cardinality bounded (no user ids as labels)."],
    [("Average latency is 120 ms, but users complain about slowness. What should you check?",
      ["Latency percentiles such as p95 and p99", "CPU usage", "The number of log lines", "Average latency per hour"], 0,
      "Averages hide the tail. A p99 of 4 s means 1 in 100 requests is very slow, which many users will hit across a session."),
     ("With a 99.9% SLO over 30 days, roughly how much full downtime does the error budget allow?",
      ["About 43 minutes", "About 4 minutes", "About 7 hours", "About 1 day"], 0,
      "0.1% of 30 days = 0.001 x 43,200 minutes = 43.2 minutes."),
     ("Which alert is best suited to page an on-call engineer at night?",
      ["Error budget burning at 14x the sustainable rate over the last hour", "CPU above 80% on one node", "Disk 60% full", "A single 500 error"], 0,
      "A fast burn rate means users are being hurt now and the SLO is at risk. CPU and single errors are causes or noise; route them to dashboards or tickets."),
     ("Why should a metric not have a label containing the user id?",
      ["Each distinct label value creates a new time series, so cardinality explodes and the metrics system degrades", "User ids are always secret", "Labels cannot contain numbers", "It makes graphs less colourful"], 0,
      "Metrics are stored per label combination. Unbounded values like user ids belong in logs and traces, not metric labels.")],
    task("Instrument a service and write an SLO alert",
         "Run Prometheus and Grafana with Docker Compose next to a small app. Instrument the app with a request counter (by route and status class) and a latency histogram. Build a dashboard for the four golden signals. Define an availability SLO of 99.5% over 30 days and write Prometheus alerting rules for a fast burn (page) and a slow burn (ticket). Inject errors with a flag and show the alerts firing at the right time.",
         ["Instrumentation code and the Prometheus config", "A dashboard screenshot with all four golden signals", "The alert rules with the burn-rate thresholds explained", "A runbook entry for the page alert"],
         ["Latency uses a histogram and percentiles, not an average", "Alerts fire on user-facing symptoms", "The thresholds are derived from the SLO, with the arithmetic shown", "No unbounded labels are used"]),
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
    titles = ["Authentication", "Authorization", "API integration", "Webhooks", "Rate limiting in practice",
              "State management on the front end", "Redis", "Caching in practice", "Database indexing in practice",
              "Background jobs and queues", "WebSockets", "Load balancing in practice", "The testing pyramid",
              "Writing good tests", "Docker images", "Docker Compose and config", "Kubernetes basics",
              "Kubernetes in production", "CI/CD pipeline", "Monitoring"]
    problems = [build_problem(s) for s in PROBLEMS]
    lessons = []
    for i, (l, p) in enumerate(zip(LESSONS, problems)):
        lid = f"prod-{i + 1:02d}"
        assert l["title"] == titles[i], (l["title"], titles[i])
        assert p["lesson"] == lid, p["id"]
        lessons.append({"id": lid, "title": l["title"], "summary": l["summary"], "keyPoints": l["keyPoints"],
                        "quiz": l["quiz"], "assignment": l["assignment"], "problem": p["id"]})
    ok = check(problems, lessons)
    (ROOT / "content/lessons/prod.json").write_text(json.dumps(lessons, indent=2, ensure_ascii=False) + "\n")
    (ROOT / "content/problems/prod.json").write_text(json.dumps(problems, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {len(lessons)} lessons and {len(problems)} problems" + ("" if ok else " (with problems, see above)"))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
