# Lesson video sysdesign-05 · CDN. Scenes: 0 intro · 1-5 beats · 6 recap. say = spoken ("/" = pause); cap = caption.
import json, re
L = []
def l(scene, say, cap=None, hold=0):
    L.append({"scene": scene, "say": say, "cap": cap or re.sub(r"\s*/\s*", " ", say), "hold": hold})

l(0, "Lesson five. / Content delivery networks.", "Lesson 5: Content delivery networks (CDN).")
l(0, "In this lesson: / the nearest edge, / cache headers, / hashed file names, / and protecting the origin.",
  "In this lesson: the nearest edge, Cache-Control headers, hashed file names, and protecting the origin.", hold=0.5)

# beat 1: the film's scene 5, lines verbatim
l(1, "Content delivery networks. / Your users are far from your server.")
l(1, "A C D N copies your images, video and scripts / to edge servers near every user.", "A CDN copies your images, video and scripts to edge servers near every user.", hold=1)
l(1, "A trip across the world: / two hundred milliseconds. / To the nearest edge: twenty.", "A trip across the world: 200 ms. To the nearest edge: 20 ms.", hold=1)
l(1, "The cost: / you pay for the network, / and changes take time to purge from every edge.")

l(2, "Geo D N S answers with a nearby edge's address. / With any cast, many edges share one I P, / and the network picks the closest.",
  "GeoDNS answers with a nearby edge's address. With anycast, many edges share one IP and the network picks the closest.")
l(2, "In code: / a user at five, five. / Amsterdam is closest, / but it's unhealthy, so skip it.", "In code: a user at (5, 5). Amsterdam is closest, but it's unhealthy, so skip it.")
l(2, "London's squared distance is eighteen. / Paris's is thirty two. / London wins.", "London: 3² + 3² = 18. Paris: 4² + 4² = 32. London wins.")
l(2, "Squared distances stay whole numbers. / Ties go to the smaller name. / No healthy edge? / The origin.",
  "Squared distances stay whole numbers. Ties go to the smaller name. No healthy edge? Return \"origin\".", hold=0.5)

l(3, "Headers decide what an edge keeps. / Max age: how long a copy stays fresh. / S max age: the same, for shared caches only.",
  "Headers decide what an edge keeps. max-age: how long a copy stays fresh. s-maxage: shared caches (the edge) only.", hold=0.5)
l(3, "Stale while revalidate serves the old copy / while a fresh one is fetched. / Stale if error keeps serving / when the origin is down.",
  "stale-while-revalidate serves the old copy while fetching a new one; stale-if-error serves it while the origin is down.", hold=0.5)
l(3, "But a logged in user's account page must be private. / Cache it at a shared edge, / and the next user sees someone else's data.",
  "A logged-in account page must be Cache-Control: private (or no-store). Cached at a shared edge, the next user sees it.", hold=0.5)

l(4, "You deploy a new app dot J S, / but users get the old one for hours. / The edges still hold it.", "You deploy a new app.js, but users get the old one for hours. The edges still hold it.", hold=0.5)
l(4, "Don't shrink the T T L, or wait on a purge. / Put a hash in the name: / app dot three F nine A dot J S.",
  "Don't shrink the TTL, or wait on a purge. Put a hash in the name: app.3f9a.js.", hold=0.5)
l(4, "A new name is a new cache key. / The page points to it, / so it's fetched at once, / and hashed files can be cached for a year.",
  "A new name is a new cache key. The HTML points to it, so it's fetched at once; hashed files can be cached for a year.", hold=0.5)

l(5, "Protect the origin. / Pull C D Ns fetch from it on the first miss. / Push C D Ns upload content ahead of time.",
  "Protect the origin. Pull CDNs fetch from it on the first miss. Push CDNs upload content ahead of time.", hold=0.5)
l(5, "When six edges miss at once, / an origin shield, a middle cache, / sends the origin just one request.", "When 6 edges miss at once, an origin shield (a middle cache) sends the origin just one request.", hold=0.5)
l(5, "At ninety five percent edge hits, / two terabytes of video a day / costs the origin about a hundred gigabytes.",
  "At 95% edge hits, 2 TB of video a day costs the origin about 100 GB.", hold=0.5)

l(6, "Recap. / Geo D N S or any cast finds an edge; / in code, the nearest healthy one, or the origin.",
  "Recap. GeoDNS or anycast finds an edge; in code, the nearest healthy one, or the origin.")
l(6, "Cache control sets what edges keep, / and personal pages stay private. / Hashed file names beat purges.",
  "Cache-Control sets what edges keep, and personal pages stay private. Hashed file names beat purges.")
l(6, "An origin shield collapses misses. / Now: the quiz, the exercises, the assignment, and the code problem.",
  "An origin shield collapses misses. Now: quiz, exercises, assignment and the code problem.")

json.dump(L, open("lines.json", "w"), indent=1)
print(len(L), "lines,", max(x["scene"] for x in L) + 1, "scenes")
