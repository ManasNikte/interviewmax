# Lesson video micro-08 · Load balancing. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson eight. / Load balancing.", "Lesson 8: Load balancing.")
l(0, "In this lesson: / spreading requests, / smooth weighted round robin, / adapting to slow instances, / and layer four versus layer seven.",
  "In this lesson: spreading requests, smooth weighted round robin, adapting to slow instances, and layer 4 vs layer 7.", hold=1)

# beat 1: the film's scene 8, lines verbatim
l(1, "Load balancing. / A service runs as several identical instances.")
l(1, "Spread requests across them: / round robin, or least connections.", hold=1.5)
l(1, "Server side, a balancer sits in front. / Client side, the caller picks from the registry list.")
l(1, "Unhealthy instances / are taken out of rotation.")

l(2, "Smooth weighted round robin. / Servers A, B and C have weights five, one and one.", "Smooth weighted round robin. Servers A, B and C have weights 5, 1 and 1.")
l(2, "Plain weighted round robin sends bursts: / A five times in a row, then B, then C.", "Plain weighted round robin sends bursts: A A A A A B C.", hold=0.5)
l(2, "The smooth version keeps a score per server. / For each request, add every weight to its score, / pick the highest, the earliest on a tie, / and subtract the total, seven, from the winner.", "Smooth: a score per server. Each request: add every weight, pick the highest (earliest on a tie), subtract the total, 7.", hold=2)
l(2, "The result: / A, / A, / B, / A, / C, / A, / A. / The same five to one to one ratio, without bursts.", "The result: A A B A C A A. The same 5 : 1 : 1 ratio, without bursts.", hold=1)
l(2, "A weight of zero drains a server: / no new requests, / while the ones in flight finish.", hold=0.5)

l(3, "Uneven requests. / Some take ten milliseconds, / others take two seconds.", "Uneven requests. Some take 10 ms, others take 2 s.")
l(3, "Round robin assumes every request costs the same, / so slow ones can pile up on one instance.", hold=1)
l(3, "Least connections picks the instance with the fewest requests in flight.", hold=0.5)
l(3, "Power of two choices samples two at random, / and takes the less busy one.", hold=1)
l(3, "Health checks take failing instances out, / and outlier detection ejects the ones returning errors.", hold=0.5)

l(4, "Layer four or layer seven. / A layer four balancer spreads connections, / and never looks inside them.", "Layer 4 or layer 7. A layer 4 balancer spreads connections, and never looks inside them.")
l(4, "G R P C sends many requests over one long lived HTTP two connection, / so they all land on one pod.", "gRPC sends many requests over one long-lived HTTP/2 connection, so they all land on one pod.", hold=1)
l(4, "A layer seven balancer sees each request, / so it spreads them, / and can route by path or header.", "A layer 7 balancer sees each request, so it spreads them, and can route by path or header.", hold=1)
l(4, "And avoid sticky sessions: / keep services stateless, / with sessions in a shared store.", hold=0.5)

l(5, "Recap. / Smooth weighted round robin: / add the weights, pick the max, subtract the total.")
l(5, "When requests cost different amounts, / least connections or two choices beat round robin.")
l(5, "Weight zero drains. / Multiplexed connections need layer seven balancing.", "Weight 0 drains. Multiplexed connections need layer 7 balancing.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes,", sum(len(x["say"].split()) for x in L), "words")
