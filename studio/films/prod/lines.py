# Narration for the Production engineering film. say = what Kokoro speaks ("/" = short pause); cap = the caption (defaults to say).
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Code that works on your laptop / isn't yet a service people can trust.")
l(0, "Production engineering is the rest: / who may do what, how systems talk, / how you ship, and how you know it's healthy.")
l(0, "Here are twenty concepts, / and what each one costs.")

l(1, "Authentication. / Proving who someone is.")
l(1, "Never store the password. / Store a slow, salted hash, / like bee crypt or argon two.", "Never store the password. Store a slow, salted hash, like bcrypt or Argon2.", hold=0.5)
l(1, "A salt per user makes equal passwords hash differently. / Slowness makes guessing expensive.")
l(1, "Then keep a session the server looks up, / or issue a signed token it only verifies.", hold=1)
l(1, "Sessions revoke at once. / Tokens skip the lookup, / but live until they expire.")

l(2, "Authorization. / What you may do.")
l(2, "Check on the server, on every request. / Hiding a button protects nothing.", hold=0.5)
l(2, "Role based: editors may edit. / Attribute based: / you may edit only your own post.", "Role-based: editors may edit. Attribute-based: you may edit only your own post.", hold=1)
l(2, "Grant the least privilege. / No identity: four oh one. / Not allowed: four oh three.", "Grant the least privilege. No identity: 401. Not allowed: 403.", hold=0.5)

l(3, "Calling another A P I. / Assume it will be slow, or fail.", "Calling another API. Assume it will be slow, or fail.")
l(3, "Set a timeout, say two seconds, / so slow calls can't pile up.", "Set a timeout, say 2 seconds, so slow calls can't pile up.", hold=0.5)
l(3, "Retry with exponential backoff, / one, two, four seconds, / plus random jitter.", "Retry with exponential backoff, 1, 2, 4 seconds, plus random jitter.", hold=0.5)
l(3, "For payments, send an idempotency key. / A repeated request is charged once.", hold=1)

l(4, "Webhooks. / The provider calls your U R L when an event happens.", "Webhooks. The provider calls your URL when an event happens.")
l(4, "Verify the H mac signature, / made with a shared secret. / Reject anything else.", "Verify the HMAC signature, made with a shared secret. Reject anything else.", hold=0.5)
l(4, "Delivery is at least once, / so store each event I D, and skip duplicates.", "Delivery is at least once, so store each event ID, and skip duplicates.", hold=1)
l(4, "Reply two hundred fast, / and do the slow work from a queue.", "Reply 200 fast, and do the slow work from a queue.", hold=1)

l(5, "Rate limiting. / One noisy client shouldn't starve everyone else.")
l(5, "A token bucket per key: / ten tokens, refilled at five per second. / Each request spends one.", "A token bucket per key: 10 tokens, refilled at 5 per second. Each request spends one.", hold=0.5)
l(5, "A burst drains it. / Then: four twenty nine, too many requests, / with retry after.", "A burst drains it. Then: 429 Too Many Requests, with Retry-After.", hold=1)
l(5, "With many servers, / keep the bucket in Reddis, / shared by all.", "With many servers, keep the bucket in Redis, shared by all.", hold=0.5)

l(6, "Front end state. / The classic bug: / the same data in two places, disagreeing.", "Front-end state. The classic bug: the same data in two places, disagreeing.")
l(6, "Keep one source of truth. / Derive the rest: / a cart total is computed, not stored.", hold=0.5)
l(6, "Keep cached server data / apart from U I state, like which tab is open.", "Keep cached server data apart from UI state, like which tab is open.")
l(6, "Data flows one way: / an action updates the store, / and the view re renders.", "Data flows one way: an action updates the store, and the view re-renders.", hold=1)

l(7, "Reddis. / Data structures in memory, / so most commands take well under a millisecond.", "Redis. Data structures in memory, so most commands take well under a millisecond.")
l(7, "Strings for counters, hashes for objects, / and sorted sets, ordered by score: a leaderboard.", hold=1)
l(7, "Give a key a time to live, / and it expires on its own.", hold=1)
l(7, "One thread runs commands one at a time, so each is atomic. / Snapshots or an append only log persist it.", "One thread runs commands one at a time, so each is atomic. Snapshots or an append-only log persist it.", hold=0.5)

l(8, "Caching in practice. / Cache aside: / the app checks the cache first.", "Caching in practice. Cache-aside: the app checks the cache first.")
l(8, "On a miss, read the database, / and store the result with a time to live, / say five minutes.", "On a miss, read the database, and store the result with a time to live, say 5 minutes.", hold=0.5)
l(8, "Use clear keys, like user, forty two, profile. / When the data changes, delete the key.", "Use clear keys, like user:42:profile. When the data changes, delete the key.", hold=0.5)
l(8, "When a hot key expires, / every request hits the database. / Let one rebuild it, under a lock.", "When a hot key expires, every request hits the database. Let one rebuild it, under a lock.", hold=1.5)

l(9, "Database indexing. / Without an index, / finding one email reads every row.", hold=0.5)
l(9, "A B tree keeps keys sorted, / so a lookup reads a handful of pages.", "A B-tree keeps keys sorted, so a lookup reads a handful of pages.", hold=1)
l(9, "Explain shows a sequential scan / become an index scan.", "EXPLAIN shows a sequential scan become an index scan.")
l(9, "An index on last name, then first name, / helps queries on last name, / not first name alone: the left prefix rule.", "An index on (last name, first name) helps queries on last name, not first name alone: the left-prefix rule.", hold=0.5)
l(9, "The cost: / every write must update each index.")

l(10, "Background jobs. / Slow work shouldn't keep the user waiting.")
l(10, "The web server queues a job and replies at once. / Workers pull jobs and run them.", hold=0.5)
l(10, "Failures retry with backoff. / After, say, five attempts, / a job moves to a dead letter queue.", "Failures retry with backoff. After, say, 5 attempts, a job moves to a dead-letter queue.", hold=1)
l(10, "Jobs can run twice, / so make them idempotent.", hold=1.5)

l(11, "Web sockets. / For chat or live scores, the server must push.", "WebSockets. For chat or live scores, the server must push.")
l(11, "The client asks to upgrade the H T T P connection. / The server answers one oh one, switching protocols.", "The client asks to upgrade the HTTP connection. The server answers 101 Switching Protocols.", hold=0.5)
l(11, "One connection stays open, both ways. / A message fans out to every subscriber.", hold=1)
l(11, "Pings detect dead connections. / Polling is simpler but wasteful; / server sent events push one way.", "Pings detect dead connections. Polling is simpler but wasteful; Server-Sent Events push one way.", hold=1)

l(12, "Load balancing. / Layer four routes by I P and port. / Layer seven reads H T T P, and can route by path.", "Load balancing. Layer 4 routes by IP and port. Layer 7 reads HTTP, and can route by path.", hold=0.5)
l(12, "Round robin takes turns. / Least connections picks the least busy server.", hold=1)
l(12, "Health checks take failing servers out of rotation.", hold=1)
l(12, "Sticky sessions pin a user to one server; / a crash loses the session. / Better: keep sessions in Reddis.", "Sticky sessions pin a user to one server; a crash loses the session. Better: keep sessions in Redis.", hold=0.5)

l(13, "The testing pyramid. / Many unit tests: / one function, in milliseconds.")
l(13, "Fewer integration tests: / your code with a real database.")
l(13, "A few end to end tests: / a real browser, through the whole app.", "A few end-to-end tests: a real browser, through the whole app.", hold=0.5)
l(13, "Lower is faster and cheaper. / Higher gives more confidence, but is slower.", hold=0.5)

l(14, "Good tests. / Arrange, act, assert: / set up, call once, check.", "Good tests. Arrange, act, assert: set up, call once, check.", hold=0.5)
l(14, "Doubles replace slow parts: / a stub returns an answer, / a mock checks the call, / a fake is a small working version.", hold=0.5)
l(14, "Pass the clock and the random seed in as arguments, / so tests are deterministic. / Flaky tests teach people to ignore red.", hold=0.5)
l(14, "And coverage is not correctness: / a line that ran / wasn't necessarily checked.")

l(15, "Docker images. / Each Dockerfile instruction adds a layer.", hold=0.5)
l(15, "Install dependencies before copying code, / so a code change rebuilds only the top layer.", hold=1)
l(15, "An image is a read only template. / A container runs it, / with a thin writable layer.", "An image is a read-only template. A container runs it, with a thin writable layer.", hold=0.5)
l(15, "Keep images small: / a slim base, / and a multi stage build that leaves compilers behind.", "Keep images small: a slim base, and a multi-stage build that leaves compilers behind.", hold=0.5)

l(16, "Docker Compose. / One file describes the app, database and cache. / One command starts them.", hold=0.5)
l(16, "They share a network, / and reach each other by name: / D B, port five four three two.", "They share a network, and reach each other by name: db:5432.", hold=0.5)
l(16, "Config comes from environment variables, / not code: / a twelve factor rule.", "Config comes from environment variables, not code: a twelve-factor rule.", hold=0.5)
l(16, "One image runs everywhere; / only the environment changes. / Secrets stay out of git.", hold=0.5)

l(17, "Kubernetes. / A pod is one or more containers / sharing one network address.")
l(17, "A deployment declares the desired state: / three replicas.", hold=0.5)
l(17, "Controllers fix any gap between desired and actual. / Kill a pod, and a new one appears.", hold=1)
l(17, "A service gives the pods one stable name, / and spreads traffic across the ready ones.", hold=0.5)

l(18, "Kubernetes in production. / Requests reserve C P U and memory; / limits cap them. / Exceed the memory limit, and the container is killed.", "Kubernetes in production. Requests reserve CPU and memory; limits cap them. Exceed the memory limit, and the container is killed.", hold=0.5)
l(18, "A failed liveness probe restarts a container. / A failed readiness probe only stops its traffic.", hold=1)
l(18, "The autoscaler adds pods / when average C P U passes a target, / say seventy percent.", "The autoscaler adds pods when average CPU passes a target, say 70%.", hold=1)
l(18, "A rolling update replaces pods a few at a time, / so users see no downtime.", hold=1.5)

l(19, "C I, C D. / Every commit is built and tested.", "CI/CD. Every commit is built and tested.", hold=1)
l(19, "A passing build becomes one versioned artifact, / promoted to staging, then production.", hold=1.5)
l(19, "Gates stop bad changes: / failing tests, a security scan, / an approval.", hold=1)
l(19, "If production looks wrong, / redeploy the previous artifact.", hold=1)

l(20, "Monitoring. / Metrics are numbers over time, / logs are events, / traces follow one request.", hold=0.5)
l(20, "Watch the four golden signals: / latency, traffic, errors, and saturation.", hold=0.5)
l(20, "An S L O of ninety nine point nine percent over thirty days / leaves an error budget of about forty three minutes.", "An SLO of 99.9% over 30 days leaves an error budget of about 43 minutes.", hold=1)
l(20, "Page on symptoms users feel, / like errors and slow responses, / not on a busy C P U.", "Page on symptoms users feel, like errors and slow responses, not on a busy CPU.", hold=1)

l(21, "Twenty concepts. / Check every request, / call other systems defensively, / and keep state where it belongs.", "20 concepts. Check every request, call other systems defensively, and keep state where it belongs.")
l(21, "Test at the right level, / ship one artifact everywhere, / and watch what users feel.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
