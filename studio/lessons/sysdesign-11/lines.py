# Lesson video sysdesign-11 · CAP theorem. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eleven. / The cap theorem.", "Lesson 11: The CAP theorem.")
l(0, "In this lesson: / the partition choice, / C P versus A P, / quorums, / and latency without a partition.",
  "In this lesson: the partition choice, CP versus AP, quorums, and latency without a partition.", hold=0.5)

# beat 1: the film's CAP scene, its four lines verbatim
l(1, "The cap theorem. / Consistency, availability, and partition tolerance.", "The CAP theorem. Consistency, Availability, Partition tolerance.")
l(1, "A network partition cuts your cluster in two. / Partitions will happen.", hold=1)
l(1, "Now choose. / Refuse requests until it heals, and stay consistent. / Or keep answering, and risk stale data.", hold=1.5)
l(1, "Banks lean consistent. / Social feeds lean available.")

l(2, "C P versus A P. / C means every read sees the latest write, or fails: / linearizability, not the C in acid.",
  "CP versus AP. C means every read sees the latest write, or fails: linearizability, not the C in ACID.")
l(2, "A means every request gets a non-error answer.")
l(2, "A partition leaves one replica alone, / and a client writes to it.")
l(2, "A C P store, like etcd or Zookeeper, / has no quorum there, / so it rejects the write, or times out.",
  "A CP store, like etcd or ZooKeeper, has no quorum there, so it rejects the write, or times out.", hold=0.5)
l(2, "An A P store, like Dynamo or Cassandra, / accepts it on that one replica, / and repairs later.",
  "An AP store, like Dynamo or Cassandra, accepts it on that one replica, and repairs later.", hold=0.5)
l(2, "Like Amazon's cart. / When the sides heal, merge: / last write wins, a union, or a C R D T.",
  "Like Amazon's cart. When the sides heal, merge: last write wins, a union, or a CRDT.", hold=0.5)

l(3, "Quorums. / N copies. / Write to W, / read from R.")
l(3, "With N at three, / W at two, / and R at two, / the write lands on A, and B.", "N = 3, W = 2, R = 2. The write lands on A and B.")
l(3, "A read asks B and C. / B has the new value.", hold=0.5)
l(3, "Two plus two is more than three, / so every read set overlaps every write set.", "2 + 2 > 3, so every read set overlaps every write set.")
l(3, "With four copies, two plus two is only equal, / and a read can miss the write.", "With N = 4, 2 + 2 is only equal, and a read can miss the write.", hold=0.5)
l(3, "In a partition, below the quorum, / C P rejects, / A P goes sloppy, / and zero fails both.",
  "In a partition, below the quorum, CP rejects, AP goes sloppy, and zero fails both.", hold=0.5)

l(4, "Pack E L C: / in a Partition, choose availability or consistency; / Else, latency or consistency.",
  "PACELC: in a Partition, choose A or C; Else, Latency or Consistency.")
l(4, "No partition now, / but the second replica is eighty milliseconds away, / round trip.",
  "No partition now, but the second replica is 80 ms away, round trip.")
l(4, "A consistent write waits for it, / every time.", "A consistent write waits for it, every time.", hold=1)
l(4, "Or answer from the near copy in two milliseconds, / and let the far one catch up.", "Or answer from the near copy in 2 ms, and let the far one catch up.", hold=1)
l(4, "Limited stock must never oversell: / C P, and pay the latency. / Reviews and carts go A P.",
  "Limited stock must never oversell: CP, and pay the latency. Reviews and carts go AP.", hold=0.5)

l(5, "Recap. / In a partition, refuse and stay consistent, / or answer, maybe stale.",
  "Recap. In a partition, refuse and stay consistent, or answer, maybe stale.")
l(5, "C P rejects without a quorum. / A P accepts on fewer replicas, and merges later.",
  "CP rejects without a quorum. AP accepts on fewer replicas, and merges later.")
l(5, "Reads see the latest write when R plus W is greater than N.", "Reads see the latest write when R + W > N.")
l(5, "And with no partition, consistency still costs latency. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "With no partition, consistency still costs latency. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
