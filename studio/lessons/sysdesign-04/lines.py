# Lesson video sysdesign-04 · Cache strategies. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson four. / Cache strategies.", "Lesson 4: Cache strategies.")
l(0, "In this lesson: / the four strategies, / what a write costs, / a write policy simulator, / and matching the strategy to the data.",
  "In this lesson: the four strategies, what a write costs, a write-policy simulator, and matching strategy to data.", hold=0.5)

# beat 1: the film's scene 4, lines verbatim
l(1, "Cache strategies. / Cache aside: / the app checks the cache, and on a miss, loads from the database.", "Cache strategies. Cache-aside: the app checks the cache, and on a miss, loads from the database.", hold=1)
l(1, "Write through: / every write goes to the cache and the database together.", "Write-through: every write goes to the cache and the database together.", hold=1)
l(1, "Write back: / write to the cache now, the database later. / Fast, but a crash loses data.", "Write-back: write to the cache now, the database later. Fast, but a crash loses data.", hold=1)
l(1, "When it's full, evict: / L R U drops the least recently used, / L F U the least frequently used.", "When it's full, evict: LRU drops the least recently used, LFU the least frequently used.")

l(2, "Who talks to the database? / With read through, the cache loads a miss itself. / The app only talks to the cache.",
  "Who talks to the database? With read-through, the cache loads a miss itself. The app only talks to the cache.", hold=0.5)
l(2, "Write through keeps both in sync, / so each write waits for both: / as slow as the slower one.",
  "Write-through keeps both in sync, so each write waits for both: as slow as the slower one.", hold=1)
l(2, "Write around skips the cache on writes. / Log files that are rarely read again / go straight to the database, / and don't push hot keys out.",
  "Write-around skips the cache on writes. Rarely-read log files go straight to the database, and don't push hot keys out.", hold=1)

l(3, "Now simulate it. / Write a equals one, / then a equals two, / then read a.", "Now simulate it: write a = 1, then a = 2, then read a.", hold=0.5)
l(3, "Write through: / two database writes, / and the read is a hit: two.", "Write-through: 2 database writes, and the read is a hit: 2.", hold=0.5)
l(3, "Write back: / zero database writes. / The key is only marked dirty. / Same hit.", "Write-back: 0 database writes. The key is only marked dirty. Same hit.", hold=0.5)
l(3, "Then the cache crashes. / Write through loses nothing: / the next read misses, and loads two from the database. / Write back loses the dirty key: / the read finds null.",
  "The cache crashes. Write-through loses nothing: the next read loads 2 from the DB. Write-back loses the dirty key: null.", hold=1)
l(3, "A flush, / or evicting a dirty key, / writes it once, / however many times it changed.", hold=1)

l(4, "Match the strategy to the data. / A view counter changes a thousand times a second.",
  "Match the strategy to the data. A view counter changes 1,000 times a second.")
l(4, "Write back coalesces those into one flush, / say every five seconds. / A crash loses at most five seconds of counts.",
  "Write-back coalesces those into one flush, say every 5 s. A crash loses at most 5 s of counts.", hold=1)
l(4, "Profiles are read far more than written: / cache aside, with delete on write.", "Profiles are read far more than written: cache-aside, with delete on write.", hold=0.5)
l(4, "A wallet balance is money. / Never write back. / Write through, with the database as the source of truth.",
  "A wallet balance is money. Never write-back. Write-through, with the database as the source of truth.", hold=1)

l(5, "Recap. / Cache aside is the default. / Write through is safe, but every write waits for both.",
  "Recap. Cache-aside is the default. Write-through is safe, but every write waits for both.")
l(5, "Write back is fastest and coalesces repeats, / but a crash loses dirty keys. / Write around keeps one-off data out.",
  "Write-back is fastest and coalesces repeats, but a crash loses dirty keys. Write-around keeps one-off data out.")
l(5, "Counters tolerate write back; / money never does. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Counters tolerate write-back; money never does. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
