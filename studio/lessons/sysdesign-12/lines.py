# Lesson video sysdesign-12 · Consistency models. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson twelve. / Consistency models.", "Lesson 12: Consistency models.")
l(0, "In this lesson: / strong versus eventual, / linearizable, / read your writes, / and monotonic and causal reads.",
  "In this lesson: strong versus eventual, linearizable, read-your-writes, and monotonic and causal reads.", hold=1)

# beat 1: the film's consistency scene, its four lines verbatim
l(1, "Consistency models. / After a write, what does the next read see?")
l(1, "Strong consistency: / every read sees the latest write. / Every copy must agree first.", hold=1)
l(1, "Eventual consistency: / copies catch up soon, / and a read might be briefly old.", hold=1.5)
l(1, "Read your writes / is the middle ground users notice. / Strong is safer, but slower.", "Read-your-writes is the middle ground users notice. Strong is safer, but slower.")

l(2, "Linearizable. / The strongest model: / the system behaves as if there were only one copy.")
l(2, "Each operation takes effect at one instant, / somewhere between its start and its end.", hold=0.5)
l(2, "Ana writes five. / Once her write has finished, / every read that starts later must return five.", hold=0.5)
l(2, "A read that overlaps the write may return four or five. / But once anyone has seen five, / nobody sees four again.", hold=0.5)
l(2, "It implies every weaker model, / but every write must coordinate, / so it costs latency.")

l(3, "Read your writes. / A user always sees their own updates.", "Read-your-writes. A user always sees their own updates.")
l(3, "One leader, three async replicas, / and a random read balancer.")
l(3, "Ana posts a comment. / The leader moves to version seven, / and her session remembers seven.", hold=1)
l(3, "She refreshes, / lands on a replica still at five, / and her comment is gone.", hold=1)
l(3, "The fix: / read from the first replica that has applied seven, / else from the leader.", hold=1)
l(3, "Bob never wrote, so any replica will do. / Most reads stay off the leader.", hold=0.5)

l(4, "Monotonic reads. / A user never sees time go backwards.")
l(4, "A like count shows twelve, / then ten from a lagging replica, / then twelve again.", hold=1)
l(4, "Pin each session to one replica, / and its reads only move forward.", hold=0.5)
l(4, "Causal consistency. / If A caused B, / everyone sees A before B.", hold=0.5)
l(4, "So nobody sees a reply before the post it answers. / Causal is the strongest model that stays available during a partition.",
  "Nobody sees a reply before its post. Causal is the strongest model that stays available in a partition.", hold=1)

l(5, "Recap. / Linearizable acts like one copy, / and costs coordination on every write.",
  "Recap. Linearizable acts like one copy, and costs coordination on every write.")
l(5, "Eventual copies converge once writes stop, / and reads may be stale until then.")
l(5, "Session guarantees fix what users notice: / read your writes by version, / monotonic reads by pinning.",
  "Session guarantees fix what users notice: read-your-writes by version, monotonic reads by pinning.")
l(5, "Causal keeps causes before effects. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Causal keeps causes before effects. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
