# Lesson video sysdesign-03 · Caching. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson three. / Caching.", "Lesson 3: Caching.")
l(0, "In this lesson: / hit ratio, / cache aside, / L R U in code, / and the thundering herd.",
  "In this lesson: hit ratio, cache-aside, LRU in code, and the thundering herd.", hold=0.5)

# beat 1: the film's scene 3, lines verbatim
l(1, "Caching. / The same hot data is read again and again.")
l(1, "Keep a copy in memory, / in Reddis or mem cached.", "Keep a copy in memory, in Redis or Memcached.")
l(1, "A cache hit takes about one millisecond. / A miss goes to the database: / fifty.", "A cache hit takes about 1 ms. A miss goes to the database: 50 ms.", hold=1.5)
l(1, "The cost: / stale data. / Knowing when to throw a copy away is the hard part.")

l(2, "Hit ratio is the number to watch. / At ninety percent hits, / a hundred of every thousand reads reach the database.",
  "Hit ratio is the number to watch. At 90% hits, 100 of every 1,000 reads reach the database.")
l(2, "At ninety nine percent, / only ten. / Ten times fewer.", "At 99%, only 10. Ten times fewer.", hold=0.5)
l(2, "Twenty thousand reads a second, / and the database takes two thousand? / You need ninety percent hits, / and memory for the hot set.",
  "20,000 reads/s, and the DB takes 2,000? You need ≥ 90% hits, and memory for the hot set, not everything.")
l(2, "Caching pays when reads repeat. / A write heavy log that is rarely read / just churns the cache.",
  "Caching pays when reads repeat. A write-heavy log that is rarely read just churns the cache.")

l(3, "Cache aside is the default. / Read the cache. / On a miss, load from the database, / and store a copy.",
  "Cache-aside is the default. Read the cache. On a miss, load from the database, and store a copy.")
l(3, "On a write, / update the database, / then delete the key. / Don't overwrite it.", hold=0.5)
l(3, "Why? / Two writers race. / The newer one sets fifteen dollars, / then the older one lands last, / and twelve sticks.",
  "Why? Two writers race. The newer one sets $15, then the older one lands last, and $12 sticks.", hold=0.5)
l(3, "With delete, / the next read reloads what's committed. / And a T T L bounds how stale a copy can get.",
  "With delete, the next read reloads what's committed. And a TTL bounds how stale a copy can get.")

l(4, "When the cache is full, evict. / L R U drops the least recently used. / L F U, the least frequently used.",
  "When the cache is full, evict. LRU drops the least recently used; LFU, the least frequently used.")
l(4, "An L R U of size two. / Put one, put two. / Get one: / a hit, and one becomes most recent.",
  "An LRU of size 2: put(1), put(2). get(1): a hit, and 1 becomes most recent.")
l(4, "Put three. / It's full, so two, the least recent, is evicted. / Get two: / a miss, minus one.",
  "put(3): it's full, so 2, the least recent, is evicted. get(2): a miss, -1.", hold=0.5)
l(4, "A hash map finds a key in O of one. / An ordered map moves it to the front in O of one. / Updating a key never evicts.",
  "A hash map finds a key in O(1); an ordered map (or linked list) moves it to the front in O(1). Updates never evict.", hold=0.5)

l(5, "The thundering herd. / A celebrity's profile expires, / and fifty thousand requests miss at once.",
  "The thundering herd. A celebrity's profile expires, and 50,000 requests miss at once.")
l(5, "Every one of them asks the database / for the same row.", hold=0.5)
l(5, "The fix: / one request refills the key; / the rest wait, or get the stale copy. / Fifty thousand queries become one.",
  "The fix: one request refills the key (lock or coalescing); the rest wait or get the stale copy. 50,000 queries → 1.", hold=1)

l(6, "Recap. / Ninety to ninety nine percent hits / is ten times fewer database reads.",
  "Recap. 90% → 99% hits is 10× fewer database reads.")
l(6, "Cache aside for reads, / delete the key on writes, / and a T T L bounds staleness.", "Cache-aside for reads, delete the key on writes, and a TTL bounds staleness.")
l(6, "Evict with L R U, / and let one caller refill a hot key. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Evict with LRU, and let one caller refill a hot key. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
