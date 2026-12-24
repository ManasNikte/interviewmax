# Lesson video prod-08 · Caching in practice. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eight. / Caching in practice.", "Lesson 8: Caching in practice.")
l(0, "In this lesson: / cache aside, / freshness and eviction, traced, / delete, don't update, / and stampedes.", "In this lesson: cache-aside, freshness and eviction traced, delete don't update, and stampedes.", hold=1)

# beat 1 = the film's scene 8, lines verbatim
l(1, "Caching in practice. / Cache aside: / the app checks the cache first.", "Caching in practice. Cache-aside: the app checks the cache first.")
l(1, "On a miss, read the database, / and store the result with a time to live, / say five minutes.", "On a miss, read the database, and store the result with a time to live, say 5 minutes.", hold=0.5)
l(1, "Use clear keys, like user, forty two, profile. / When the data changes, delete the key.", "Use clear keys, like user:42:profile. When the data changes, delete the key.", hold=0.5)
l(1, "When a hot key expires, / every request hits the database. / Let one rebuild it, under a lock.", "When a hot key expires, every request hits the database. Let one rebuild it, under a lock.", hold=1.5)

l(2, "Freshness and eviction, traced. / Capacity two, / time to live sixty seconds.", "Freshness and eviction, traced. Capacity 2, TTL 60 seconds.")
l(2, "Read user one at zero: a miss, so load and fill. / At ten: a hit. / At sixty, it's expired: / sixty is not under sixty.", "read user:1 at 0: miss, load and fill. At 10: hit. At 60 it's expired: 60 − 0 is not < 60. Miss.", hold=1)
l(2, "When the cache is full, / evict the least recently used key. / Every hit or fill makes a key the newest.", hold=0.5)
l(2, "Read a, then b, then a again. / Now c arrives, / and b, the least recently used, is evicted.", "Read a, then b, then a again. Now c arrives, and b, the least recently used, is evicted.", hold=1)
l(2, "And keys missing from the database are not cached.", hold=0.5)

l(3, "Delete, don't update. / Two writers save a price: / first ten dollars, then twelve.", "Delete, don't update. Two writers save a price: first $10, then $12.", hold=0.5)
l(3, "If each also writes the cache, / the slower one can land last, / and the cache keeps ten.", "If each also writes the cache, the slower one can land last, and the cache keeps $10.", hold=1)
l(3, "Delete the key instead. / The next read loads twelve from the database.", "Delete the key instead. The next read loads $12 from the database.", hold=0.5)
l(3, "And put every input in the key. / A homepage cached as home / shows euros to a user who pays in dollars.", "Put every input in the key. A homepage cached as \"home\" shows euros to a user who pays in dollars.", hold=0.5)
l(3, "Use service, entity, version, and I D, / plus locale, currency, or page.", "Use service:entity:version:id, plus locale, currency or page: shop:home:v3:usd.", hold=0.5)

l(4, "Stampedes. / A hot key expires, / and five thousand requests miss, / all at the same moment.", "Stampedes. A hot key expires, and 5,000 requests miss at the same moment.", hold=0.5)
l(4, "Let one request rebuild it. / The rest wait for it, / or get the stale value. / Or refresh hot keys before they expire.", "Let one request rebuild it; the rest wait, or get the stale value. Or refresh hot keys before they expire.", hold=1)
l(4, "Keys warmed together expire together. / Add random jitter: / five minutes, plus up to thirty seconds.", "Keys warmed together expire together. Add random jitter: 5 minutes, plus up to 30 seconds.", hold=1)
l(4, "And measure the hit ratio. / Cache what's read often, / costly to compute, / and fine slightly stale.", "Measure the hit ratio. Cache what's read often, costly to compute, and fine slightly stale.", hold=0.5)

l(5, "Recap. / Cache aside: / check, miss, load, and fill with a time to live.", "Recap. Cache-aside: check, miss, load, and fill with a TTL.")
l(5, "On write, delete the key. / Put every input in the key.")
l(5, "Evict the least recently used, / and stop stampedes with one rebuilder, / and jittered expiry.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
