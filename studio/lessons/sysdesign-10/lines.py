# Lesson video sysdesign-10 · Consistent hashing. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson ten. / Consistent hashing.", "Lesson 10: Consistent hashing.")
l(0, "In this lesson: / the ring lookup in code, / what moves when a node joins or dies, / and virtual nodes and weights.",
  "In this lesson: the ring lookup in code, what moves when a node joins or dies, and virtual nodes and weights.", hold=0.5)

# beat 1: the film's scene 10, lines verbatim
l(1, "Consistent hashing. / With hash mod n, adding one server moves almost every key.", "Consistent hashing. With hash mod N, adding one server moves almost every key.")
l(1, "Instead, put servers and keys on a ring. / Each key belongs to the next server clockwise.", hold=1.5)
l(1, "Add a server, / and only the keys just behind it move: / about one in n.", "Add a server, and only the keys just behind it move: about 1/N.", hold=1)
l(1, "Use virtual nodes, / many points per server, / so the load stays even.")

l(2, "The ring, in code. / Each virtual node is a hash of the name, a hash sign, and a number, / like cache A hash zero.",
  "The ring, in code. Each virtual node sits at fnv1a(name + \"#\" + i), like \"cache-a#0\".", hold=0.5)
l(2, "Keep them in one list, / sorted by position, / then by name for ties.", hold=0.5)
l(2, "To find a key's owner, / hash the key, / and binary search for the first position at or after it.",
  "To find a key's owner, hash the key, and binary search for the first position ≥ it.", hold=1)
l(2, "Ran off the end? / Wrap around to the first one. / An empty ring returns null. / Lookup is log V.",
  "Ran off the end? Wrap around to the first one. An empty ring returns null. Lookup is O(log V).", hold=0.5)

l(3, "What moves. / Ten cache nodes, / and one dies.", "What moves. 10 cache nodes, and one dies.", hold=0.5)
l(3, "Only its keys move: / about ten percent. / Every other key keeps its owner.", "Only its keys move: about 10%. Every other key keeps its owner.", hold=1)
l(3, "With hash mod n, / going from ten to nine would move about nine keys in ten.", "With hash mod N, going from 10 to 9 would move about 9 keys in 10.", hold=0.5)
l(3, "And because a node's virtual points are scattered, / its keys spread over many survivors, / not onto one neighbour.", hold=1)

l(4, "Virtual nodes. / With one point per server, / the arcs are random, / and one server can own far more than its share.", hold=0.5)
l(4, "With a hundred to two hundred points each, / the arcs average out.", "With 100–200 points each, the arcs average out.", hold=1)
l(4, "A server with twice the memory / gets twice the virtual nodes, / and about twice the keys.", hold=0.5)
l(4, "Dynamo, Cassandra and memcached clients all work this way, / and copy each key to the next few nodes clockwise.",
  "Dynamo, Cassandra and memcached clients all work this way, and copy each key to the next few nodes clockwise.", hold=0.5)

l(5, "Recap. / Hash keys and nodes onto one ring; / a key belongs to the next node clockwise.")
l(5, "Find it with a binary search, and wrap at the end. / A join or a failure moves about one in n.", "Find it with a binary search, and wrap at the end. A join or a failure moves about 1/N.")
l(5, "Virtual nodes even the load, / and weights are just more of them. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Virtual nodes even the load; weights are more of them. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
