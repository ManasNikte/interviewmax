# Lesson video prod-16 · Docker Compose and config. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson sixteen. / Docker Compose and config.", "Lesson 16: Docker Compose and config.")
l(0, "In this lesson: / one file, one command, / service names, / waiting for healthy, / validating config at boot, / and secrets.",
  "In this lesson: one file, one command, service names, waiting for healthy, validating config at boot, and secrets.")

# beat 1: the film's scene 16, lines verbatim
l(1, "Docker Compose. / One file describes the app, database and cache. / One command starts them.", hold=0.5)
l(1, "They share a network, / and reach each other by name: / D B, port five four three two.", "They share a network, and reach each other by name: db:5432.", hold=0.5)
l(1, "Config comes from environment variables, / not code: / a twelve factor rule.", "Config comes from environment variables, not code: a twelve-factor rule.", hold=0.5)
l(1, "One image runs everywhere; / only the environment changes. / Secrets stay out of git.", hold=0.5)

l(2, "Inside a container, / localhost means that container itself.", hold=0.5)
l(2, "So an app pointed at localhost, port five four three two, / finds no database.", "So an app pointed at localhost:5432 finds no database.", hold=1)
l(2, "Compose's D N S resolves service names. / Connect to postgres, port five four three two.", "Compose's DNS resolves service names. Connect to postgres:5432.", hold=1)

l(3, "Depends on only sets the start order.", "depends_on only sets the start order.", hold=0.5)
l(3, "The database container starts, / but Postgres isn't accepting connections yet, / and the app crashes.", hold=1)
l(3, "Add a health check to the database, / and depends on, with condition: service healthy. / The app should still retry.", "Add a healthcheck to the database, and depends_on with condition: service_healthy. The app should still retry.", hold=1.5)

l(4, "Everything in the environment is a string. / Parse and validate it once, at startup.", hold=0.5)
l(4, "Database U R L is required, but unset: / missing.", "DATABASE_URL is required, but unset: missing.", hold=0.5)
l(4, "Debug equals yes: true. / A list splits on commas, / and drops empty items.", "DEBUG=Yes: true. A list splits on commas, and drops empty items.", hold=0.5)
l(4, "Port equals seventy thousand / is above the max: invalid.", "PORT=70000 is above the max of 65535: invalid.", hold=0.5)
l(4, "List every error, and refuse to boot. / Read the port lazily instead, / and you crash on the first request.", hold=1)

l(5, "Locally, secrets live in a dot env file, ignored by git. / Commit a dot env dot example instead.", "Locally, secrets live in a .env file, ignored by git. Commit a .env.example instead.", hold=1)
l(5, "In production, a secret manager injects them at run time.", hold=1)

l(6, "Recap. / One compose file, one command. / Use service names, not localhost.", "Recap. One compose file, one command. Use service names, not localhost.")
l(6, "Wait for healthy dependencies, / and validate all config at boot.")
l(6, "Same image everywhere, secrets outside it. / Now: the quiz, the exercises, the assignment, and the code problem.", "Same image everywhere, secrets outside it. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
