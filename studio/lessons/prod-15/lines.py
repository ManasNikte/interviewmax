# Lesson video prod-15 · Docker images. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fifteen. / Docker images.", "Lesson 15: Docker images.")
l(0, "In this lesson: / layers, / the cache order, / why deleting doesn't shrink, / multi stage builds, / and shipping safely.",
  "In this lesson: layers, the cache order, why deleting doesn't shrink, multi-stage builds, and shipping safely.")

# beat 1: the film's scene 15, lines verbatim
l(1, "Docker images. / Each Dockerfile instruction adds a layer.", hold=0.5)
l(1, "Install dependencies before copying code, / so a code change rebuilds only the top layer.", hold=1)
l(1, "An image is a read only template. / A container runs it, / with a thin writable layer.", "An image is a read-only template. A container runs it, with a thin writable layer.", hold=0.5)
l(1, "Keep images small: / a slim base, / and a multi stage build that leaves compilers behind.", "Keep images small: a slim base, and a multi-stage build that leaves compilers behind.", hold=0.5)

l(2, "Docker reuses each cached layer / until its instruction or its inputs change. / Change step three, and step three onward rebuilds.", "Docker reuses each cached layer until its instruction or its inputs change. Change step 3, and step 3 onward rebuilds.", hold=1)
l(2, "Copy everything, then run n p m c i, / and every code edit reinstalls every dependency.", "COPY . . then RUN npm ci, and every code edit reinstalls every dependency.", hold=1)
l(2, "Copy package dot json and the lock file first, / install, / then copy the rest. / Now an edit rebuilds only the last layer.", "COPY package.json and package-lock.json first, RUN npm ci, then COPY the rest. Now an edit rebuilds only the last layer.", hold=1)

l(3, "A base of eighty megabytes. / One run adds a forty megabyte apt cache, / and a hundred and twenty megabyte compiler. / Then five megabytes of code.", "A base of 80 MB. One RUN adds a 40 MB apt cache and a 120 MB compiler. Then 5 MB of code.", hold=0.5)
l(3, "A later run deletes the cache. / That only hides it. / The image is still two forty five megabytes, / and forty are wasted.", "A later RUN deletes the cache. That only hides it. The image is still 245 MB, and 40 are wasted.", hold=1)
l(3, "Install, use and delete in the same run, / and the layer keeps only what survives: / two oh five.", "Install, use and delete in the same RUN, and the layer keeps only what survives: 205 MB.", hold=1)

l(4, "Multi stage builds. / A builder on a nine hundred megabyte base / installs three hundred megabytes of modules, / and builds a two megabyte app.", "Multi-stage builds. A builder on a 900 MB base installs 300 MB of modules, and builds a 2 MB app.", hold=0.5)
l(4, "A fresh stage, on a fifty megabyte base, / copies only that file: / fifty two megabytes.", "A fresh stage, on a 50 MB base, copies only that file (COPY --from=build): 52 MB.", hold=1.5)
l(4, "Add a slim or distroless base, / and a dot docker ignore file.", "Add a slim or distroless base, and a .dockerignore file.", hold=0.5)

l(5, "You ship the image. / Delete a container, / and only its writable layer goes.", hold=1)
l(5, "Pin the base by tag or digest, / run as a non root user, / and keep secrets out of layers and build args.", "Pin the base by tag or digest, run as a non-root user, and keep secrets out of layers and build args.", hold=1.5)

l(6, "Recap. / Layers stack, and the cache breaks at the first change: / dependencies before code.", "Recap. Layers stack, and the cache breaks at the first change: dependencies before code.")
l(6, "Deleting later doesn't shrink; / clean up in the same run, or use a second stage.", "Deleting later doesn't shrink; clean up in the same RUN, or use a second stage.")
l(6, "Pin, run as non root, no secrets. / Now: the quiz, the exercises, the assignment, and the code problem.", "Pin, run as non-root, no secrets. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
