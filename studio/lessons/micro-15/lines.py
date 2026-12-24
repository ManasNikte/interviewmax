# Lesson video micro-15 · Containers (Docker). Scenes: 0 intro · 1-4 beats · 5 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson fifteen. / Containers, with Docker.", "Lesson 15: Containers (Docker).")
l(0, "In this lesson: / one image everywhere, / layers and the build cache, / small and safe images, / and why a container is not a V M.",
  "In this lesson: one image everywhere, layers and the build cache, small and safe images, and why a container is not a VM.", hold=1)

# beat 1 = the film's containers scene, its four lines verbatim
l(1, "Containers. / It works on my machine, is not a deployment strategy.", "Containers. \"It works on my machine\" is not a deployment strategy.")
l(1, "Docker packs the code, runtime and libraries / into one image.")
l(1, "The same image runs in dev, / in test, / and in production.", hold=1.5)
l(1, "Lightweight and fast to start, / because containers share the host's kernel.", "Lightweight and fast to start, because containers share the host's kernel.")

l(2, "Layers and the cache. / Each Dockerfile instruction makes one layer, / reused from cache until its inputs change.",
  "Layers and the cache. Each Dockerfile instruction makes one layer, reused from cache until its inputs change.")
l(2, "Change source app dot J S. / The first layer that copies it is copy dot. / That layer, and every layer after it, rebuild.",
  "Change src/app.js. The first layer that copies it is COPY . . (layer 3). It and every layer after it rebuild: [3, 4].", hold=1.5)
l(2, "Layers zero to two stay cached, / so npm C I is skipped.", "Layers 0 to 2 stay cached, so npm ci is skipped.", hold=0.5)
l(2, "Now swap the order: / copy everything, then install. / Every code change reinstalls all the dependencies.",
  "Now swap the order: COPY . . first, then RUN npm ci. Every code change reinstalls all the dependencies.", hold=1)
l(2, "So copy the package files first. / Least changing first, / source code last.",
  "So copy package.json and the lockfile first. Least changing first, source code last.")

l(3, "Small and safe images. / A multi stage build compiles in a full image, / then copies only the result into a slim one.",
  "Small and safe images. A multi-stage build compiles in a full image, then copies only the result into a slim one.", hold=1)
l(3, "No compilers or build tools ship, / so the image is smaller, / with less to attack.", hold=0.5)
l(3, "A dot docker ignore file keeps dot git, / node modules and secrets out of the build. / Ignored files never break the cache.",
  "A .dockerignore keeps .git, node_modules and secrets out of the build context. Ignored files never break the cache.", hold=1)
l(3, "Pin the base: node twenty point eleven alpine, not latest. / Run as a non root user, / and scan the image for known vulnerabilities.",
  "Pin the base: node:20.11-alpine (or a digest), not latest. Run as a non-root user, and scan the image for CVEs.", hold=1)

l(4, "Processes, not V Ms. / A virtual machine runs its own kernel, / on a hypervisor.", "Processes, not VMs. A virtual machine runs its own kernel, on a hypervisor.")
l(4, "A container is just a process on the host. / Namespaces give it its own view: / processes, network, files.",
  "A container is just a process on the host. Namespaces give it its own view: processes, network, files.", hold=1)
l(4, "C groups cap what it may use: / say, half a C P U and two hundred fifty six megabytes.",
  "cgroups cap what it may use: say, 0.5 CPU and 256 MB of memory.", hold=1)
l(4, "No kernel to boot, / so it starts in milliseconds.", hold=0.5)

l(5, "Recap. / One image runs the same in dev, test and production.")
l(5, "A changed layer rebuilds itself and everything after it, / so dependencies go before source.")
l(5, "Multi stage, ignore files, pinned bases, non root. / Containers share the host kernel.",
  "Multi-stage, .dockerignore, pinned bases, non-root. Containers share the host kernel.")
l(5, "Now: the quiz, the exercises, the assignment, and the code problem.", "Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
