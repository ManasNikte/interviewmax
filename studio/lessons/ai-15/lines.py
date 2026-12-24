# Lesson video ai-15 · Multi-agent systems. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fifteen. / Multi agent systems.", "Lesson 15: Multi-agent systems.")
l(0, "In this lesson: / orchestrator and workers, / when splitting pays off, / assigning subtasks, / and briefs and the merge.", hold=0.6)

# beat 1 = the film's scene 15, lines copied verbatim
l(1, "Multi agent systems. / An orchestrator splits a big job into sub tasks.", "Multi-agent systems. An orchestrator splits a big job into sub-tasks.", hold=0.5)
l(1, "Worker agents take one each, / in parallel, / each with its own context and tools.", hold=1.5)
l(1, "The orchestrator merges their results / into one answer.", hold=1)
l(1, "It goes wider and faster, / but uses several times the tokens, / and the workers have to be coordinated.", hold=0.5)

l(2, "Splitting pays off / when subtasks are independent, / and each needs a lot of context.", hold=0.5)
l(2, "Four workers run in parallel. / Each takes thirty seconds, / and twenty thousand tokens. / The orchestrator adds ten seconds, / and ten thousand tokens.",
  "Four workers run in parallel, each 30 s and 20k tokens. The orchestrator adds 10 s and 10k tokens.", hold=0.7)
l(2, "Wall clock time is the slowest worker, plus the orchestrator: / forty seconds. / But tokens add up across every agent: / ninety thousand.",
  "Wall-clock time = slowest worker + orchestrator = 40 s. But tokens add up across every agent: 90k.", hold=0.7)
l(2, "If each step depends on the last, / like fixing one failing test, / use one agent with good tools.", hold=0.7)


l(3, "Assigning subtasks. / Each task has a skill and a cost. / Each worker has skills and a capacity.", hold=0.5)
l(3, "Take the biggest task first. / Give it to a worker that has the skill, / has room, / and has the lowest load so far.", hold=0.5)
l(3, "T two costs five: / the researcher takes it. / T one costs three: / the coder has the lower load, and takes it.",
  "t2 costs 5: the researcher takes it. t1 costs 3: the coder has the lower load, and takes it.", hold=0.7)

l(3, "T three needs code, / so only the coder can take it. / Loads: five, and five.", "t3 needs code, so only the coder can take it. Loads: 5 and 5.", hold=0.7)
l(3, "The make span, the largest load, is five: / the wall clock time. / A task nobody can take is reported as unassigned.",
  "Makespan = the largest load = 5: the wall-clock time. A task nobody can take is reported as unassigned.", hold=0.7)

l(4, "Workers know only what you tell them. / A vague brief, / research the competitors, / sends two workers to the same company.",
  "Workers know only what you tell them. A vague brief, \"research the competitors\", sends two workers to the same company.", hold=0.7)
l(4, "A precise brief has a goal, / a scope, / an output format, / and what is already known.", hold=0.7)
l(4, "Context doesn't flow between agents by itself. / If the orchestrator knows the budget, / it goes in the brief.", hold=0.7)
l(4, "Then the merge removes duplicates, / and reconciles conflicts. / It's where many errors surface.", hold=0.3)

l(5, "Recap. / An orchestrator splits the job, / workers run in parallel, / and a merge combines the results.")
l(5, "Time is the slowest worker plus the orchestrator; / tokens add up.", "Time is the slowest worker plus the orchestrator; tokens add up.")
l(5, "Assign big tasks first, to the least loaded worker with the skill. / Write precise briefs. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "Big tasks first, to the least-loaded worker with the skill. Precise briefs. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
