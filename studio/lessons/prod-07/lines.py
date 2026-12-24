# Lesson video prod-07 · Redis. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say).replace("Reddis", "Redis"), "hold": hold})

l(0, "Lesson seven. / Reddis.", "Lesson 7: Redis.")
l(0, "In this lesson: / structures in memory, / a sorted set leaderboard, / atomic commands, / and one thread, one queue.", "In this lesson: structures in memory, a sorted-set leaderboard, atomic commands, one thread, one queue.", hold=1)

# beat 1 = the film's scene 7, lines verbatim
l(1, "Reddis. / Data structures in memory, / so most commands take well under a millisecond.", "Redis. Data structures in memory, so most commands take well under a millisecond.")
l(1, "Strings for counters, hashes for objects, / and sorted sets, ordered by score: a leaderboard.", hold=1)
l(1, "Give a key a time to live, / and it expires on its own.", hold=1)
l(1, "One thread runs commands one at a time, so each is atomic. / Snapshots or an append only log persist it.", "One thread runs commands one at a time, so each is atomic. Snapshots or an append-only log persist it.", hold=0.5)

l(2, "A leaderboard on a sorted set. / Ana scores a hundred and twenty, / raj three hundred, / lee a hundred and twenty.", "A sorted-set leaderboard. ZADD ana 120, raj 300, li 120.", hold=0.5)
l(2, "Range zero to minus one, highest first: / raj, lee, ana. / Equal scores sort by name, in reverse.", "ZREVRANGE 0 -1, highest first: raj, li, ana. Equal scores sort by name, in reverse.", hold=1)
l(2, "So ana's rank is two, counting from zero. / Both ends of a range are inclusive, / and minus one means the last.", "So ZREVRANK ana = 2, counting from 0. Both ends of a range are inclusive; -1 means the last.", hold=0.5)
l(2, "Set ana to five hundred. / Zed add returns zero: she already existed. / Now the top two are ana and raj.", "ZADD ana 500 returns 0: she already existed. Now ZREVRANGE 0 1 = ana, raj.", hold=1)
l(2, "Zed incr by adds to a score, / and every update or rank costs log of n.", "ZINCRBY adds to a score, and every update or rank lookup costs O(log n).")

l(3, "Atomic commands. / Two servers read a counter of forty one, / add one, / and both write forty two.", "Atomic commands. Two servers GET a counter of 41, add 1, and both SET 42.")
l(3, "One update is lost. / I N C R reads and writes in one command: / forty three.", "One update is lost. INCR reads and writes in one command: 43.", hold=1)
l(3, "Set with N X, E X thirty: / write only if new, / expire in thirty seconds. / A simple lock, or a do once flag.", "SET lock:job42 1 NX EX 30: write only if new, expire in 30 s. A simple lock, or a do-once flag.", hold=0.5)
l(3, "A hash updates one field at a time.", "HSET updates one field of a hash at a time, without rewriting the object.")
l(3, "For a cache, set max memory, / and an eviction policy, like all keys L R U.", "For a cache, set maxmemory and an eviction policy, like allkeys-lru.", hold=0.5)

l(4, "One thread, one queue. / Keys star walks every key, / and nothing else runs until it's done.", "One thread, one queue. KEYS * walks every key, and nothing else runs until it's done.", hold=1)
l(4, "Scan walks the same keys in small batches, / so other clients get their turn.", "SCAN walks the same keys in small batches, so other clients get their turn.", hold=0.5)
l(4, "Snapshots restart fast, but can lose minutes. / The append only log, synced every second, / loses about a second.", "RDB snapshots restart fast, but can lose minutes. The append-only log, fsynced every second, loses about 1 s.", hold=1)
l(4, "Replication is asynchronous, / so a failover can lose the last writes.", hold=0.5)

l(5, "Recap. / Pick the structure: / counters, hashes, sorted sets.")
l(5, "Use atomic commands, not get then set, / and give keys a time to live.", "Use atomic commands, not GET then SET, and give keys a time to live.")
l(5, "Never block the one thread: / scan, not keys.", "Never block the one thread: SCAN, not KEYS.")
l(5, "Choose persistence by the loss you can accept. / Now: the quiz, the exercises, the assignment, and the code problem.", "Choose persistence by the loss you can accept. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
