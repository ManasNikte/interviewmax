// Lesson video sysdesign-05 · CDN. Beat 1 reuses the film's CDN globe; beats 2-5 cover routing to the nearest healthy
// edge (the code problem), Cache-Control headers, hashed file names, and origin protection (pull/push, shield, egress).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, mat, box, sph, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, server, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, user, mkPool, flow, legs, place, poly, lineV, hop } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · The nearest healthy edge on a flat map (the problem's example 2), then GeoDNS / anycast and the origin fallback
const B2 = (() => {
  const g = new THREE.Group(); const M = (x, y) => V(2.6 + x * 0.8, 0, 2.4 - y * 0.8);
  const floor = box(8.6, 0.06, 8.2, mat(0xd8d3c6, { r: 0.9 }), 0.02); at(floor, M(4.5, 4.5).x, -0.04, M(4.5, 4.5).z); g.add(floor);
  const E = [["ams", 4, 4, false], ["lon", 8, 8, true], ["par", 1, 1, true]];
  const edges = E.map(([, x, y]) => { const c = cell(C.amber, 0.6, 0.6, 0.6, 0.55); c.position.copy(M(x, y)).add(V(0, 0.3, 0)); g.add(c); return c; });
  const U = M(5, 5); const usr = user(C.blue); usr.scale.setScalar(0.8); usr.position.copy(U); g.add(usr);
  const origin = cell(C.violet, 0.7, 0.7, 0.7, 0.6); origin.position.copy(M(10.4, 2.0)).add(V(0, 0.35, 0)); g.add(origin);
  const lines = E.map(() => { const r = rod(C.grey, 0.035, 0.4); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.0, 10.5, 12.5), V(5.0, 0, -1.0)]], 0.4);
    setOpacity(floor, S(0.2, 0.8, u));
    const tUn = lt(1) + 2.0, tDl = lt(2) + 0.3, tPa = lt(2) + 1.8, tWin = lt(2) + 3.2, tAll = lt(3) + (lt(4) - lt(3)) * 0.55;
    edges.forEach((c, i) => { pop(c, S(0.5 + i * 0.2, 1.0 + i * 0.2, u));
      const bad = (i === 0 ? S(tUn, tUn + 0.4, u) : 0) + (i > 0 ? S(tAll, tAll + 0.4, u) : 0);
      tint(c, colLerp(i === 1 ? colLerp(C.amber, C.teal, S(tWin, tWin + 0.4, u)) : C.amber, C.red, clamp(bad)), 0.55); });
    pop(usr, S(lt(1), lt(1) + 0.5, u)); pop(origin, S(0.6, 1.1, u));
    // distance rods from the user to each edge
    E.forEach((e, i) => { const r = lines[i]; r.userData.set(U.clone().add(V(0, 0.5, 0)), edges[i].position);
      const show = [S(lt(1) + 1.0, lt(1) + 1.4, u) * (1 - S(tUn + 0.6, tUn + 1.2, u) * 0.85), S(tDl, tDl + 0.4, u), S(tPa, tPa + 0.4, u)][i];
      setOpacity(r, show * (1 - S(tAll, tAll + 0.4, u))); tint(r, i === 1 && u > tWin ? C.teal : C.grey, 0.6); });
    // anycast / GeoDNS: the same IP on every edge, routed to the closest
    const ip = win(lt(0) + 3.0, lt(1) - 0.2, u);
    edges.forEach((c, i) => label("203.0.113.7", c.position.clone().add(V(0, 0.95, 0)), "small violet", ip));
    E.forEach(([n, x, y], i) => label(`${n} (${x}, ${y})`, edges[i].position.clone().add(V(0, -0.2, 0.75)), "small", S(0.6 + i * 0.2, 1.2 + i * 0.2, u)));
    label("user (5, 5)", U.clone().add(V(0.9, 0.2, 0.9)), "small blue", S(lt(1), lt(1) + 0.5, u));
    label("unhealthy → skip", edges[0].position.clone().add(V(0, 1.0, 0)), "tag red", S(tUn, tUn + 0.5, u) * (1 - S(tAll, tAll + 0.4, u)));
    label("3² + 3² = 18", U.clone().lerp(edges[1].position, 0.7).add(V(0, 0.6, 0)), "code teal", S(tDl + 0.3, tDl + 0.8, u) * (1 - S(tAll, tAll + 0.4, u)));
    label("4² + 4² = 32", U.clone().lerp(edges[2].position, 0.8).add(V(0, 0.6, 0)), "code amber", S(tPa + 0.3, tPa + 0.8, u) * (1 - S(tAll, tAll + 0.4, u)));
    label("lon wins", edges[1].position.clone().add(V(0, 1.0, 0)), "tag teal", S(tWin, tWin + 0.5, u) * (1 - S(tAll, tAll + 0.4, u)));
    label("origin", origin.position.clone().add(V(0, 0.9, 0)), "tag violet", S(0.6, 1.1, u));
    label("none healthy → \"origin\"", origin.position.clone().add(V(-1.4, -0.2, 1.5)), "tag red", S(tAll + 0.3, tAll + 0.8, u));
    panel("anycast: one IP, many edges\nGeoDNS: a nearby edge's IP", win(lt(0) + 1.4, lt(1) - 0.1, u));
    panel("for each user:\n  skip unhealthy edges\n  d² = dx² + dy²   (exact ints)\n  smallest d²; tie → smaller name\n  none healthy → \"origin\"", S(lt(1) - 0.1, lt(1) + 0.4, u), "teal");
    keyTag("Nearest healthy edge, else origin", S(tWin + 0.6, tWin + 1.4, u), "teal");
  } };
})();

// 3 · Cache-Control: max-age / s-maxage, stale-while-revalidate, stale-if-error, private pages
const B3 = (() => {
  const g = new THREE.Group(); const EX = 0, OX = 6.2;
  const ana = user(C.pink), raj = user(C.blue); at(ana, -7.2, 0, -1.6); at(raj, -7.2, 0, 1.8); g.add(ana, raj);
  const edge = glassBox(3.2, 1.4, 2.0, C.amber, 0.12); at(edge, EX, 0.7, 0); g.add(edge);
  const logo = cell(C.teal, 0.8, 0.6, 0.8, 0.5); at(logo, EX - 0.7, 0.6, 0); g.add(logo);
  const acct = cell(C.pink, 0.8, 0.6, 0.8, 0.5); at(acct, EX + 0.7, 0.6, 0); g.add(acct);
  const bar = box(1, 0.14, 0.3, glow(C.teal, 0.8), 0.03); g.add(bar);
  const org = server(C.violet, 1.1, 1.7, 1.1); at(org, OX, 0, 0); g.add(org);
  const pk = mkPool(g, 1, C.teal)[0], rv = mkPool(g, 1, C.violet)[0], a1 = mkPool(g, 1, C.pink)[0], a2 = mkPool(g, 1, C.pink)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.4, 13.5, 11.5), V(-0.4, 0.6, 0)]], 0.5);
    // freshness of the logo copy: full at line 0, runs out early in line 1
    const f0 = lt(0) + 1.2, f1 = lt(1) + 0.6, fresh = 1 - clamp((u - f0) / (f1 - f0));
    bar.scale.x = Math.max(0.01, fresh * 2.4); bar.position.set(EX - 0.7 - 1.2 + fresh * 1.2, 1.75, 0.2); tint(bar, colLerp(C.amber, C.teal, fresh), 0.8);
    setOpacity(bar, S(f0 - 0.3, f0, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    pop(logo, S(0.4, 0.9, u)); tint(logo, colLerp(C.teal, C.amber, u > f1 ? 1 : 0), 0.5);
    // stale-while-revalidate: Ana is served the stale copy at once while the edge refreshes in the background
    const sw = lt(1) + 0.8; place(pk, legs(u, sw, [[0.8, V(-6.6, 1.1, -1.6), V(EX - 1.7, 1.0, -0.4)], [0.8, V(EX - 1.7, 1.0, -0.4), V(-6.6, 1.1, -1.6)]]));
    place(rv, legs(u, sw + 0.4, [[1.0, V(EX + 1.7, 1.0, 0), V(OX - 0.7, 1.0, 0)], [1.0, V(OX - 0.7, 1.0, 0), V(EX + 1.7, 1.0, 0)]]));
    const down = S(lt(1) + (lt(2) - lt(1)) * 0.6, lt(1) + (lt(2) - lt(1)) * 0.6 + 0.4, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.6, u));
    tint(org.children[0], colLerp(0x1c2a35, C.red, down), 0.6 * down);
    // private pages: Ana's account page cached at the edge, then served to Raj
    const t1 = lt(2) + 0.8, t2 = t1 + 2.2, leak = S(t2 + 1.0, t2 + 1.2, u);
    place(a1, legs(u, t1, [[0.9, V(-6.6, 1.1, -1.6), V(EX - 1.7, 1.0, -0.4)], [1.0, V(EX + 1.7, 1.0, 0), V(OX - 0.7, 1.0, 0)]]));
    place(a2, legs(u, t2, [[1.0, V(-6.6, 1.1, 1.8), V(EX - 1.7, 1.0, 0.6)], [1.0, V(EX - 1.7, 1.0, 0.6), V(-6.6, 1.1, 1.8)]]));
    pop(acct, S(t1 + 1.6, t1 + 1.9, u) * (1 - S(lt(3) - 1.6, lt(3) - 1.2, u)));
    fx("boom", V(-6.2, 1.6, 1.8), u, t2 + 1.0, { size: 1.0 });            // Raj receives Ana's page
    label("Ana", V(-7.2, 2.2, -1.6), "small", S(0.4, 1.0, u)); label("Raj", V(-7.2, 2.2, 1.8), "small", S(0.4, 1.0, u));
    label("edge", V(EX, -0.4, 1.6), "small amber", S(0.4, 1.0, u)); label("origin", V(OX, 2.7, 0), "small violet", S(0.4, 1.0, u));
    label("logo.png", V(EX - 0.7, -0.05, 0.9), "small", S(0.5, 1.0, u));
    label("Cache-Control: max-age=3600, s-maxage=86400", V(-0.4, 3.4, 0), "code teal", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)));
    label("s-maxage: shared caches only", V(-0.4, 2.65, 0), "small", S(lt(0) + 3.6, lt(0) + 4.2, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)));
    label("stale-while-revalidate: serve old, refresh behind", V(-0.4, 3.4, 0), "code amber", win(lt(1) + 0.2, lt(1) + (lt(2) - lt(1)) * 0.55, u));
    label("origin down · stale-if-error: keep serving", V(1.8, 3.4, 0), "code red", win(lt(1) + (lt(2) - lt(1)) * 0.6, lt(2) + 0.3, u));
    label("Ana's /account cached", V(EX + 0.7, 2.4, 0), "small violet", win(t1 + 1.8, t2 + 1.2, u));
    label("Raj gets Ana's page", V(-5.0, 3.0, 1.8), "tag red", win(t2 + 1.0, lt(3) - 1.4, u));
    label("Cache-Control: private, no-store", V(-0.4, 3.4, 0), "code teal", S(lt(3) - 1.6, lt(3) - 1.0, u));
    keyTag("Personal pages: private", S(lt(3) - 1.4, lt(3) - 0.6, u), "amber");
  } };
})();

// 4 · Hashed file names instead of purges
const B4 = (() => {
  const g = new THREE.Group(); const EZ = [-3.0, 0, 3.0], EX = 1.0, OX = 6.4;
  const edges = EZ.map((z) => { const c = glassBox(1.8, 1.0, 1.4, C.amber, 0.12); at(c, EX, 0.5, z); g.add(c); return c; });
  const v1 = EZ.map((z) => { const c = cell(C.red, 0.55, 0.5, 0.6, 0.5); at(c, EX - 0.4, 0.5, z); g.add(c); return c; });
  const v2 = EZ.map((z) => { const c = cell(C.teal, 0.55, 0.5, 0.6, 0.5); at(c, EX + 0.4, 0.5, z); g.add(c); return c; });
  const org = server(C.violet, 1.1, 1.7, 1.1); at(org, OX, 0, 0); g.add(org);
  const users = EZ.map((z) => { const m = user(C.blue); m.scale.setScalar(0.8); at(m, -3.6, 0, z); g.add(m); return m; });
  const old = mkPool(g, 3, C.red, 0.24), nw = mkPool(g, 3, C.teal, 0.26), us = mkPool(g, 6, C.teal, 0.22);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.4, 8.6, 15.5), V(2.4, 0.9, 0)]], 0.4);
    const tDep = lt(0) + 1.4, tHash = lt(1) + (lt(2) - lt(1)) * 0.55, tFetch = lt(2) + 1.6;
    v1.forEach((c) => pop(c, S(0.4, 0.9, u)));
    // stale: users keep getting the old app.js from every edge
    flow(old, u, { t0: tDep + 0.8, gap: 0.6, dur: 1.0, t1: tFetch, path: (e, k) => lineV(V(EX - 0.9, 0.9, EZ[e % 3]), V(-3.2, 1.0, EZ[e % 3]), k) });
    tint(org.children[0], colLerp(0x1c2a35, C.teal, win(tDep, tDep + 2.0, u, 0.3)), 0.5);
    // the hashed name is a new key: every edge fetches it on first request, users get it at once
    nw.forEach((p, i) => place(p, legs(u, tFetch + i * 0.25, [[1.0, V(OX - 0.7, 1.0, 0), V(EX + 0.9, 0.8, EZ[i])]])));
    v2.forEach((c, i) => pop(c, S(tFetch + 1.0 + i * 0.25, tFetch + 1.3 + i * 0.25, u)));
    flow(us, u, { t0: tFetch + 1.8, gap: 0.45, dur: 1.0, path: (e, k) => lineV(V(EX - 0.9, 0.9, EZ[e % 3]), V(-3.2, 1.0, EZ[e % 3]), k) });
    fx("sparkle", V(EX + 0.4, 1.0, EZ[1]), u, tFetch + 1.3, { pal: "teal", size: 1.2 });   // the new version is live everywhere at once
    label("origin", V(OX, 2.3, 0), "small violet", S(0.4, 1.0, u));
    label("app.js (old)", V(EX - 0.4, 1.4, EZ[0]), "small red", S(0.5, 1.0, u) * (1 - S(tFetch + 1.0, tFetch + 1.5, u)));
    label("deployed: new app.js", V(OX, 2.9, 0), "code teal", win(tDep, lt(1) + 0.4, u));
    label("users: old app.js for hours", V(-1.6, 2.6, 0), "tag red", win(tDep + 1.4, tFetch, u));
    label("tiny TTL: no CDN benefit · purge: slow", V(-1.4, 3.4, 0), "code amber", win(lt(1) + 0.2, tHash, u));
    label("app.3f9a.js", V(EX + 0.4, 1.4, EZ[0]), "small teal", S(tFetch + 1.0, tFetch + 1.5, u));
    label("<script src=\"app.3f9a.js\">", V(OX, 2.9, 0), "code teal", S(tHash, tHash + 0.6, u));
    label("new name = new cache key", V(-1.6, 2.6, 0), "tag teal", S(lt(2) + 0.2, lt(2) + 0.8, u));
    label("hashed files: max-age=31536000, immutable · HTML: short TTL", V(1.6, -0.7, 4.4), "code", S(lt(2) + 4.0, lt(2) + 4.6, u));
    keyTag("Version the name, don't purge", S(tHash + 0.4, tHash + 1.2, u), "teal");
  } };
})();

// 5 · Protect the origin: pull vs push, an origin shield, and the egress arithmetic
const B5 = (() => {
  const g = new THREE.Group(); const EZ = [-3.75, -2.25, -0.75, 0.75, 2.25, 3.75], EX = -2.0, SX = 2.4, OX = 6.6;
  const edges = EZ.map((z) => { const c = cell(C.amber, 0.7, 0.6, 0.7, 0.55); at(c, EX, 0.3, z); g.add(c); return c; });
  const shield = glassBox(1.6, 1.2, 2.2, C.teal, 0.14); at(shield, SX, 0.6, 0); g.add(shield);
  const org = server(C.violet, 1.1, 1.7, 1.1); at(org, OX, 0, 0); g.add(org);
  const pull = mkPool(g, 1, C.amber)[0], push = mkPool(g, 6, C.violet, 0.24), miss = mkPool(g, 6, C.amber, 0.24), one = mkPool(g, 1, C.teal, 0.3)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.4, 9.0, 15.5), V(0.4, 0.8, 0)]], 0.4);
    edges.forEach((c, i) => pop(c, S(0.4 + i * 0.1, 0.9 + i * 0.1, u)));
    // pull: an edge misses and fetches from the origin; push: the origin sends to every edge ahead of time
    const tP = lt(0) + 2.0; place(pull, legs(u, tP, [[1.4, V(EX + 0.5, 0.7, EZ[1]), V(OX - 0.7, 1.0, 0)], [1.4, V(OX - 0.7, 1.0, 0), V(EX + 0.5, 0.7, EZ[1])]]));
    const tPu = lt(0) + (lt(1) - lt(0)) * 0.62;
    push.forEach((p, i) => place(p, legs(u, tPu, [[1.4, V(OX - 0.7, 1.0, 0), V(EX + 0.5, 0.7, EZ[i])]])));
    fx("ring", V(OX, 0.1, 0), u, tPu, { flat: 0.4, size: 1.2, pal: "arcane" });          // push: fan out to every edge
    // shield: six simultaneous misses collapse into one origin request
    const tS = lt(1) + 0.6; setOpacity(shield, S(tS - 0.6, tS, u));
    miss.forEach((p, i) => place(p, legs(u, tS + 0.4, [[1.2, V(EX + 0.5, 0.7, EZ[i]), V(SX - 0.9, 0.8, EZ[i] * 0.25)]])));
    place(one, legs(u, tS + 1.8, [[1.0, V(SX + 0.9, 0.9, 0), V(OX - 0.7, 1.0, 0)], [1.0, V(OX - 0.7, 1.0, 0), V(SX + 0.9, 0.9, 0)]]));
    const nOrg = u > tS + 2.6 ? 1 : 0;
    label("edges", V(EX, -0.4, 4.9), "small amber", S(0.4, 1.0, u)); label("origin", V(OX, 2.3, 0), "small violet", S(0.4, 1.0, u));
    label("pull: fetch on first miss", V(1.8, 2.4, EZ[1]), "code amber", win(tP, tPu, u));
    label("push: upload ahead of time", V(1.8, 2.4, -1.0), "code violet", win(tPu, lt(1) + 0.2, u));
    label("origin shield", V(SX, 1.9, -0.6), "tag teal", S(tS - 0.4, tS + 0.2, u));
    label("6 misses → shield", V(0.2, -0.5, 4.2), "small amber", S(tS + 1.0, tS + 1.5, u));
    label(`origin requests: ${nOrg}`, V(OX, 3.0, 0), "code teal", S(tS + 2.4, tS + 2.8, u));
    panel("video   2 TB/day\nedge hit ratio 95%\norigin  2 TB × 5% ≈ 100 GB/day", S(lt(2) - 0.2, lt(2) + 0.3, u), "teal");
    keyTag("Shield: many misses → 1 fetch", S(tS + 2.8, tS + 3.6, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 5, title: "CDN", color: C.teal,
  takeaway: "Nearest healthy edge, right headers, hashed names, and a shield before the origin.",
  beats: [
    { t: "Edges near every user", scene: FILM[5] },
    { t: "The nearest edge", scene: B2 },
    { t: "Cache-Control headers", scene: B3 },
    { t: "Hashed file names", scene: B4 },
    { t: "Protect the origin", scene: B5 },
  ],
});
