# Lesson video sysdesign-08 · Replication. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eight. / Replication.", "Lesson 8: Replication.")
l(0, "In this lesson: / synchronous versus asynchronous, / stale reads in code, / and failover without split brain.",
  "In this lesson: sync vs async replication, stale reads in code, and failover without split brain.", hold=0.5)

# beat 1: the film's scene 8, lines verbatim
l(1, "Replication. / Keep copies of the data on several machines.")
l(1, "Writes go to the leader. / Followers copy them, and serve the reads.", hold=1.5)
l(1, "If the leader dies, / a follower takes over.", hold=1)
l(1, "The cost: / replication lag. / Read from a follower too soon, and you get old data.")

l(2, "Asynchronous replication: / the leader says O K at once, / and ships the change a moment later.", "Async replication: the leader says OK at once, and ships the change a moment later.", hold=0.5)
l(2, "If it crashes first, / the new leader never got that write. / A write the client was told succeeded / is gone.", hold=1)
l(2, "Synchronous, or semi synchronous: / wait until at least one follower has it. / Now the write survives a crash.", "Sync, or semi-sync: wait until at least one follower has it. Now the write survives a crash.", hold=1)
l(2, "The price is latency. / With a follower eighty milliseconds away, round trip, / every write is eighty milliseconds slower.",
  "The price is latency. With a follower 80 ms away (round trip), every write is 80 ms slower.", hold=0.5)

l(3, "Stale reads, in code. / X is one at time zero, / and two at time ten. / Replica one lags five.",
  "Stale reads, in code. x = 1 at t = 0, and x = 2 at t = 10. Replica r1 lags 5.", hold=0.5)
l(3, "A node has a write once its time plus the lag is at most the read time. / At twelve, the write at ten arrives at fifteen: / not yet. / So r one says one.",
  "A node has a write once t_write + lag ≤ t_read. At 12, the write at 10 arrives at 15: not yet. So r1 says 1.", hold=1)
l(3, "The primary says two, / so the read is stale. / At fifteen, both say two.", "The primary says 2, so the read is stale. At 15, both say 2.", hold=0.5)
l(3, "The primary is just a node with lag zero. / And to show users their own edits, / send their reads to the leader for a while after they write.",
  "The primary is a node with lag 0. To show users their own edits, read from the leader for a while after they write.", hold=0.5)

l(4, "Failover. / The leader stops answering, / and the followers elect a new one by majority vote.", hold=0.5)
l(4, "Then the old leader wakes up, / still thinking it's in charge. / Two leaders: / split brain.", hold=1)
l(4, "Fencing stops it. / Each new leader gets a higher token. / Storage rejects writes with an old token.", hold=1)
l(4, "Multi leader and leaderless setups accept writes in many places, / and must resolve conflicts. / Either way, promise two numbers: / R P O, the data you may lose, / and R T O, how long recovery takes.",
  "Multi-leader and leaderless setups must resolve conflicts. Promise RPO (data you may lose) and RTO (time to recover).", hold=0.5)

l(5, "Recap. / Asynchronous is fast, / but a failover can lose acknowledged writes. / Synchronous waits for a copy.", "Recap. Async is fast, but a failover can lose acknowledged writes. Sync waits for a copy.")
l(5, "A replica has a write once time plus lag reaches the read; / route a user's reads to the leader after they write.",
  "A replica has a write once t + lag ≤ read time; route a user's reads to the leader after they write.")
l(5, "Elect by majority, and fence the old leader. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Elect by majority, and fence the old leader. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
