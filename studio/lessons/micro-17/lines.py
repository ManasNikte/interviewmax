# Lesson video micro-17 · Configuration and secrets. Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson seventeen. / Configuration and secrets.", "Lesson 17: Configuration and secrets.")
l(0, "In this lesson: / build once, configure everywhere, / layers and precedence, / validating at startup, / and handling secrets.",
  "In this lesson: build once, configure everywhere, layers and precedence, validating at startup, and handling secrets.", hold=1)

# beat 1 = the film's configuration scene, its four lines verbatim
l(1, "Configuration and secrets. / Never bake settings into the code.")
l(1, "The same image gets different config / in each environment: / from environment variables or config maps.")
l(1, "Passwords and keys live in a vault, / injected at runtime, rotated, / and never committed to git.", hold=1)
l(1, "Build once, configure everywhere.")

l(2, "Layers and precedence. / Defaults, then a file, then environment variables, then flags. / Each layer overrides the one before.",
  "Layers and precedence: defaults < file < env < flags. Each layer overrides the one before.")
l(2, "Port defaults to eighty eighty. / The file sets the database host. / The environment sets port nine thousand, / and the password.",
  "port defaults to 8080. The file sets db.host. The env sets APP_PORT=9000 and APP_DB__PASSWORD.", hold=1)
l(2, "Only variables starting with app count. / App D B, double underscore, host, / becomes D B dot host. / Home is ignored.",
  "Only variables starting with APP_ count. APP_DB__HOST becomes db.host (lower-cased, __ → .). HOME is ignored.", hold=1)
l(2, "The debug flag turns debug on. / Log which source won each key, / but never a secret's value.",
  "The --debug flag turns debug on. Log which source won each key, but never a secret's value: db.password = ****.", hold=1)

l(3, "Validate, and fail fast. / Environment values are strings, / so convert each to its default's type.",
  "Validate, and fail fast. Env values are strings, so convert each to its default's type.")
l(3, "App port equals eighty, spelled out, / is not an integer. / Reject it, and name the key in the error.",
  "APP_PORT=eighty is not an integer. Reject it, and name the key in the error: errors: [\"port\"].", hold=1)
l(3, "Booleans must be true or false. / Unknown keys are reported, not silently used.", hold=0.5)
l(3, "A bad value should stop the service at startup, / not cause a confusing failure an hour later.", hold=0.5)

l(4, "Handling secrets. / Never put them in the image, the repo, or the logs. / Mask them in errors too.")
l(4, "A Kubernetes secret is only base sixty four encoded, / not encrypted. / Turn on encryption at rest, / and limit who can read it.",
  "A Kubernetes Secret is only base64-encoded, not encrypted. Turn on encryption at rest, and limit who can read it (RBAC).", hold=1)
l(4, "Pushed a key to a public repo, even for a minute? / Rotate it now. / History and forks still have it.",
  "Pushed a key to a public repo, even for a minute? Rotate it now, then purge history. History and forks still have it.", hold=1)
l(4, "Best of all: short lived credentials, / issued on demand and rotated automatically, / with no redeploy.", hold=0.5)

l(5, "Recap. / One image; / config comes in layers: defaults, file, environment, flags.",
  "Recap. One image; config comes in layers: defaults < file < env < flags.")
l(5, "Convert and validate at startup, and fail fast on bad values.")
l(5, "Secrets live in a secrets manager, / delivered at runtime, masked in logs, and rotated.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
