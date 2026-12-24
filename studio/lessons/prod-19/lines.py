# Lesson video prod-19 · CI/CD pipeline. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson nineteen. / The C I, C D pipeline.", "Lesson 19: The CI/CD pipeline.")
l(0, "In this lesson: / the pipeline, / fast feedback first, / build once, / a run with a rollback, / and safe migrations.",
  "In this lesson: the pipeline, fast feedback first, build once, a run with a rollback, and safe migrations.")

# beat 1: the film's scene 19, lines verbatim
l(1, "C I, C D. / Every commit is built and tested.", "CI/CD. Every commit is built and tested.", hold=1)
l(1, "A passing build becomes one versioned artifact, / promoted to staging, then production.", hold=1.5)
l(1, "Gates stop bad changes: / failing tests, a security scan, / an approval.", hold=1)
l(1, "If production looks wrong, / redeploy the previous artifact.", hold=1)

l(2, "Order stages by cost. / Lint and unit tests run first, in parallel, / with cached dependencies.", hold=0.5)
l(2, "Then build, integration tests, / and the slow end to end tests, / so most failures show up in the first minutes.", "Then build, integration tests, and the slow end-to-end tests, so most failures show up in the first minutes.", hold=0.5)
l(2, "The pipeline stops at the first failure.", hold=1.5)

l(3, "Build the image once, / tag it with the commit sha, / and promote that exact artifact.", "Build the image once, tag it with the commit SHA, and promote that exact artifact.", hold=1)
l(3, "Rebuild for production, and newer packages can sneak in: / you'd ship bytes nobody tested.", hold=1)
l(3, "Continuous delivery keeps every passing change releasable, / and a person presses deploy. / Continuous deployment ships it automatically.", "Continuous delivery: every passing change is releasable; a person deploys. Continuous deployment ships automatically.", hold=1)

l(4, "Version forty two, on main. / Staging and production run forty one.", "v42, on main. Staging and production run v41.", hold=0.5)
l(4, "It deploys to staging, passes the smoke test, / and deploys to production. / Then the production smoke test fails.", hold=1)
l(4, "The run stops, / and every environment it touched rolls back to forty one.", "The run stops, and every environment it touched rolls back to v41.", hold=1.5)
l(4, "On a feature branch, / stages limited to main are skipped, / and a skipped stage can't fail.", hold=1)

l(5, "But a rollback redeploys code, / not the database schema.", hold=0.5)
l(5, "Rename a column, roll back, / and the old code queries a column that's gone.", hold=1)
l(5, "Expand, then contract: / add the new column, backfill, switch the code, / and drop the old column in a later release.", hold=1)
l(5, "Canaries, blue green, and feature flags / limit the blast radius.", "Canaries, blue/green and feature flags limit the blast radius.", hold=0.5)

l(6, "Recap. / Cheap checks first, / and stop at the first failure.")
l(6, "Build once, promote by sha, / and roll back what this run deployed.", "Build once, promote by SHA, and roll back what this run deployed.")
l(6, "Expand, then contract. / Now: the quiz, the exercises, the assignment, and the code problem.", "Expand, then contract. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
