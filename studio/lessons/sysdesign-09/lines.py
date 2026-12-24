# Lesson video sysdesign-09 · Sharding. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nine. / Sharding.", "Lesson 9: Sharding.")
l(0, "In this lesson: / hash versus range, / choosing the shard key, / a router in code, / and adding shards later.",
  "In this lesson: hash vs range, choosing the shard key, a router in code, and adding shards later.", hold=0.5)

# beat 1: the film's scene 9, lines verbatim
l(1, "Sharding. / The data no longer fits on one machine.")
l(1, "Split it by a key. / Users A to H on shard one, I to P on shard two, and so on.", "Split it by a key. Users A–H on shard 1, I–P on shard 2, and so on.", hold=1.5)
l(1, "Each shard holds less, / and takes a share of the load.")
l(1, "The cost: / queries across shards, / moving data when you reshard, / and one hot key melting one shard.")

l(2, "Shard when one machine can't hold the data, / or take the writes. / Replicas copy every write, so they don't help.", hold=0.5)
l(2, "Hash sharding spreads keys evenly, / but a range query must ask every shard.", hold=0.5)
l(2, "Range sharding keeps ranges together. / But shard by timestamp, / and every new write lands on the newest shard.", hold=1)
l(2, "Pick the key your queries use. / For chat, conversation I D keeps a whole conversation on one shard. / A celebrity key? / Split it into key hash zero to nine, and cache it.",
  "Shard by what queries use: conversation_id keeps a chat on one shard. A celebrity key? Split it (key#0..key#9) and cache.", hold=0.5)

l(3, "The router, in code. / Range mode: / bounds g, n and t. / The shard is how many bounds are less than or equal to the key.",
  "The router, in code. Range mode: bounds g, n, t. The shard = how many bounds are ≤ the key.", hold=0.5)
l(3, "Apple is below g: / shard zero. / Mango passes g only: / one. / Zebra passes all three: / three.", "apple < g: shard 0. mango passes g only: 1. zebra passes all three: 3.", hold=0.5)
l(3, "And g itself? / g is less than or equal to g, / so shard one, not zero.", "And \"g\" itself? g ≤ g, so shard 1, not 0.", hold=1)
l(3, "Hash mode: / F N V one A of the key, / mod the number of shards.", "Hash mode: fnv1a(key) mod the number of shards.", hold=0.5)

l(4, "Adding shards later. / With hash mod four, / go to five shards, / and a key stays only if both remainders match.",
  "Adding shards later. With hash mod 4, go to 5 shards, and a key stays only if both remainders match.", hold=0.5)
l(4, "That's about one key in five. / Eighty percent of the data moves.", hold=1)
l(4, "Instead, create many fixed logical shards, / say a thousand and twenty four, / and move whole logical shards between machines. / Or use consistent hashing.",
  "Instead: many fixed logical shards (say 1,024), moved whole between machines. Or use consistent hashing.", hold=0.5)

l(5, "Recap. / Hash spreads load; / range keeps ranges, / but sequential keys make a hot shard.", "Recap. Hash spreads load; range keeps ranges, but sequential keys make a hot shard.")
l(5, "Choose a key that keeps each query on one shard. / A range router counts the bounds at or below the key.", "Choose a key that keeps each query on one shard. A range router counts the bounds ≤ the key.")
l(5, "Never reshard with mod N. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Never reshard with mod N. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
