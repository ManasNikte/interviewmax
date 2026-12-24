// Lesson video prod-16 · Docker Compose and config. Beat 1 reuses the film's Compose scene; beats 2-5 cover service
// names vs localhost, depends_on + healthchecks, typed config validated at boot (the code problem), and secrets.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, mat, box, glow, tint, colLerp, setOpacity, label, screenLabel, keyTag, camKeys, fx, pop, packet, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, crate, paintCrate, fly, arc, gate, gateTint, gauge } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const netPad = (g, x, z, w, d) => { const n = at3(box(w, 0.1, d, mat(C.violet, { e: C.violet, ei: 0.12, op: 0.35 }), 0.05), x, 0.02, z); g.add(n); return n; };

// 2 · Service names, not localhost
const B2 = (() => {
  const g = new THREE.Group();
  netPad(g, 8.4, 0, 8.6, 6.4);
  const app = crate(C.teal, 2.0, 1.1, 1.2), db = crate(C.blue, 2.0, 1.0, 1.2), ca = crate(C.red, 1.8, 1.0, 1.1);
  at3(app, 6.0, 0.08, 0.6); at3(db, 10.8, 0.08, -1.6); at3(ca, 10.8, 0.08, 2.0); g.add(app, db, ca);
  const p1 = packet(C.amber, 0.32), p2 = packet(C.amber, 0.32); g.add(p1, p2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.8, 7.0, 13), V(7.8, 0.6, 0.2)]], 0.4);
    const t1 = lt(1) + 0.8, t2 = lt(2) + 2.0, AP = V(6.6, 1.2, 0.6);
    fly(p1, [AP, AP.clone().add(V(0.6, 1.6, 0)), AP.clone().add(V(-0.6, 1.6, 0)), V(6.0, 0.9, 0.6)], (u - t1) / 1.6, true);
    fly(p2, arc(AP, V(10.0, 0.8, -1.6), 1.2), (u - t2) / 1.2, true);
    paintCrate(app, colLerp(C.teal, C.red, win(t1 + 1.5, lt(2), u, 0.3)), 0.3);
    label("app", V(6.0, 1.7, 0.6), "tag teal", S(0.6, 1.2, u)); label("postgres", V(10.8, 1.6, -1.6), "tag blue", S(0.6, 1.2, u)); label("redis", V(10.8, 1.6, 2.0), "tag red", S(0.6, 1.2, u));
    label("localhost = the app container itself", V(6.0, -0.5, 2.2), "small amber", S(lt(0) + 1.2, lt(0) + 1.8, u));
    label("localhost:5432", AP.clone().add(V(0, 2.6, 0)), "code red", win(t1 - 0.2, lt(2) - 0.2, u, 0.3));
    label("connection refused", V(4.0, 1.4, 0.6), "small red", win(t1 + 1.6, lt(2) - 0.2, u, 0.3));
    label("postgres:5432", V(8.4, 2.6, -0.6), "code teal", win(t2 - 0.2, t2 + 3.0, u, 0.3));
    label("Compose DNS: name → container", V(8.4, -0.6, 3.6), "small violet", S(lt(2) + 0.6, lt(2) + 1.2, u));
    panel("# inside the app container\nlocalhost → the app itself  ✗\npostgres  → the db service  ✓", S(lt(2) + 0.2, lt(2) + 0.8, u), "teal");
    fx("boom", V(6.0, 1.2, 0.6), u, t1 + 1.5, { size: 0.9, pal: "smoke" });
    fx("spark", V(10.0, 1.0, -1.6), u, t2 + 1.2, { size: 1.0 });
    keyTag("Service names are hostnames", S(t2 + 1.4, t2 + 2.2, u), "teal");
  } };
})();

// 3 · depends_on starts in order; service_healthy waits for readiness
const B3 = (() => {
  const g = new THREE.Group();
  netPad(g, 10.0, 0, 8.4, 5.0);
  const db = crate(C.blue, 2.0, 1.0, 1.2); at3(db, 12.2, 0.08, -0.6); g.add(db);
  const app = crate(C.teal, 2.0, 1.1, 1.2); at3(app, 8.0, 0.08, -0.6); g.add(app);
  const gg = gauge(2.2, 0.3, C.teal); at3(gg, 14.0, 0, -0.6); g.add(gg);
  const q = packet(C.amber, 0.3); g.add(q);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(10.2, 6.5, 12.5), V(10.2, 0.8, 0)]], 0.4);
    // run 1 (line 1): db container up at a, ready at a+3.2; app starts at a+0.6, queries at a+1.0 → crash
    // run 2 (line 2): same, but the app waits for healthy
    const a1 = lt(1) + 0.2, a2 = lt(2) + 3.6, two = u > a2 - 0.6;
    const a = two ? a2 : a1, ready = a + (two ? 3.0 : 4.0);
    const appStart = two ? ready + 0.3 : a + 0.6;
    pop(db, S(a, a + 0.4, u)); pop(app, S(appStart, appStart + 0.4, u) * (two ? 1 : 1 - S(lt(2) - 0.6, lt(2) - 0.2, u)));
    gg.userData.set(Math.max(0.001, S(a, ready, u)), S(ready - 0.1, ready, u) > 0.5 ? C.teal : C.amber);
    fly(q, arc(V(9.0, 0.9, -0.6), V(11.2, 0.8, -0.6), 1.0), (u - appStart - 0.6) / 1.0, true);
    const crash = !two && u > a + 1.6 && u < lt(2) - 0.2;
    paintCrate(app, crash ? new THREE.Color(C.red) : new THREE.Color(C.teal), 0.3);
    label("db: container started", V(12.2, 1.7, -0.6), "tag blue", S(a, a + 0.4, u) * (1 - S(ready, ready + 0.3, u)));
    label("db: accepting connections", V(12.2, 1.7, -0.6), "tag teal", S(ready, ready + 0.3, u));
    label("pg_isready", V(14.0, 2.7, -0.6), "code", S(a + 0.2, a + 0.6, u) * (two ? 1 : 0));
    label("app crashed: connection refused", V(8.0, -0.5, 1.2), "tag red", crash ? 1 : 0);
    label("app waits for healthy", V(8.0, -0.5, 1.2), "tag amber", two ? win(a2, appStart, u, 0.3) : 0);
    label("app up ✓", V(8.0, -0.5, 1.2), "tag teal", two ? S(appStart + 1.6, appStart + 2.0, u) : 0);
    label("+ retry in the app", V(8.0, -0.5, 2.2), "small", two ? S(appStart + 2.0, appStart + 2.6, u) : 0);
    panel("app:\n  depends_on: [db]", S(lt(0) + 0.2, lt(0) + 0.8, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "red");
    panel("app:\n  depends_on:\n    db:\n      condition: service_healthy\ndb:\n  image: postgres:16\n  healthcheck:\n    test: pg_isready", S(lt(2) - 0.2, lt(2) + 0.4, u), "teal");
    fx("boom", V(8.0, 1.0, -0.6), u, a1 + 1.6, { size: 1.0 });
    fx("sparkle", V(8.0, 1.2, -0.6), u, two ? appStart + 1.6 : -9, { pal: "teal", size: 1.0 });
    keyTag("Started ≠ ready", S(a1 + 2.0, a1 + 2.8, u), "amber");
  } };
})();

// 4 · Typed config at boot: keys in alphabetical order, every error collected, refuse to boot
const B4 = (() => {
  const g = new THREE.Group();
  const gt = gate(C.violet, 1.8, 2.2, 0.3); gt.rotation.y = Math.PI / 2; at3(gt, 9.0, 0, 0); g.add(gt);
  const ROWS = [
    { k: "DATABASE_URL", raw: "(unset)", type: "string · required", out: "✗ missing DATABASE_URL", ok: 0 },
    { k: "DEBUG", raw: "\"Yes\"", type: "bool", out: "✓ true", ok: 1 },
    { k: "HOSTS", raw: "\"a, b,,c\"", type: "list", out: "✓ [\"a\", \"b\", \"c\"]", ok: 1 },
    { k: "PORT", raw: "\"70000\"", type: "int 1–65535", out: "✗ invalid PORT", ok: 0 },
  ];
  const ZR = [-2.7, -0.9, 0.9, 2.7];
  const cards = ROWS.map(() => { const c = box(0.9, 0.5, 0.6, mat(C.amber, { e: C.amber, ei: 0.4 }), 0.05); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.6, 9.0, 12.5), V(9.6, 0.4, 0.4)]], 0.3);
    const refuse = S(lt(4) + 0.4, lt(4) + 1.0, u);
    const T = [lt(1) + 0.4, lt(2) + 0.4, lt(2) + 2.8, lt(3) + 0.6];
    cards.forEach((c, i) => { const k = S(T[i], T[i] + 1.2, u); at3(c, 5.6 + k * 4.6, 0.3, ZR[i]); pop(c, S(T[i] - 0.4, T[i], u)); tint(c, colLerp(C.amber, ROWS[i].ok ? C.teal : C.red, S(T[i] + 0.9, T[i] + 1.2, u)), 0.5); });
    ROWS.forEach((r, i) => {
      label(`${r.k}=${r.raw}`, V(5.0, 0.3, ZR[i] + 0.1), "code", S(lt(0) + 1.0 + i * 0.3, lt(0) + 1.4 + i * 0.3, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
      label(r.out, V(13.2, 0.3, ZR[i] + 0.1), "tag " + (r.ok ? "teal" : "red"), S(T[i] + 1.2, T[i] + 1.6, u));
    });
    label("all env values are strings", V(9.0, 2.8, -2.0), "tag amber", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("parse once, at startup · keys A→Z", V(9.0, 2.8, -2.0), "tag violet", S(lt(1), lt(1) + 0.4, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    gateTint(gt, colLerp(C.violet, C.red, refuse));
    panel("config error: refusing to start\n  missing DATABASE_URL\n  invalid PORT", refuse, "red");
    label("old version keeps serving", V(9.0, 2.8, -2.0), "tag teal", S(lt(4) + 1.6, lt(4) + 2.2, u) * (1 - S(lt(4) + 3.4, lt(4) + 3.8, u)));
    label("lazy read → crash on first request", V(9.0, 2.8, -2.0), "tag red", S(lt(4) + 3.6, lt(4) + 4.2, u));
    fx("boom", V(9.0, 1.4, 0), u, lt(4) + 0.6, { size: 1.0, pal: "smoke" });
    keyTag("Fail fast, list every error", S(lt(4) + 1.0, lt(4) + 1.8, u), "red");
  } };
})();

// 5 · Secrets: .env (gitignored) + .env.example committed; a secret manager in production
const B5 = (() => {
  const g = new THREE.Group();
  const env = crate(C.amber, 1.4, 0.8, 1.0); at3(env, 4.8, 0, -1.6); g.add(env);
  const ex = crate(C.teal, 1.4, 0.8, 1.0); at3(ex, 4.8, 0, 1.6); g.add(ex);
  const git = at3(box(1.5, 1.5, 1.5, mat(0x2a3844, { e: C.warm, ei: 0.25 }), 0.12), 9.0, 0.75, 0); g.add(git);
  const vault = dbCyl(C.violet, 0.8, 1.4); at3(vault, 12.2, 0, -2.2); g.add(vault);
  const pod = crate(C.teal, 1.8, 1.0, 1.2); at3(pod, 13.4, 0, 1.6); g.add(pod);
  const s1 = packet(C.amber, 0.3), s2 = packet(C.teal, 0.3), s3 = packet(C.violet, 0.3); g.add(s1, s2, s3);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.2, 7.5, 13), V(9.2, 0.6, 0)]], 0.4);
    const t = lt(0) + 1.6;
    fly(s1, [V(5.4, 0.9, -1.6), V(7.6, 1.2, -0.9)], (u - t) / 0.9);
    fly(s2, arc(V(5.4, 0.9, 1.6), V(9.0, 1.0, 0.4), 0.8), (u - t - 1.6) / 1.0, true);
    pop(vault, S(lt(1) - 0.2, lt(1) + 0.3, u)); pop(pod, S(lt(1), lt(1) + 0.4, u));
    fly(s3, arc(V(12.2, 1.4, -2.2), V(13.4, 1.1, 1.6), 1.0), (u - lt(1) - 1.4) / 1.1, true);
    label(".env · secrets · gitignored", V(4.8, 1.3, -1.6), "code amber", S(lt(0) + 0.8, lt(0) + 1.4, u));
    label(".env.example · committed", V(4.8, 1.3, 1.6), "code teal", S(lt(0) + 3.6, lt(0) + 4.2, u));
    label("git", V(9.0, 2.0, 0), "tag", S(0.6, 1.2, u));
    label("blocked by .gitignore", V(7.2, -0.5, -1.4), "small red", S(t + 0.9, t + 1.4, u));
    label("secret manager", V(12.2, 2.0, -2.2), "tag violet", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("injected at run time", V(13.4, 1.6, 1.6), "small violet", S(lt(1) + 2.4, lt(1) + 3.0, u));
    fx("boom", V(7.6, 1.2, -0.9), u, t + 0.9, { size: 0.7, pal: "smoke" });
    fx("spark", V(13.4, 1.1, 1.6), u, lt(1) + 2.5, { size: 0.9 });
    keyTag("No secret in git or the image", S(lt(1) + 3.0, lt(1) + 3.8, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 16, title: "Docker Compose and config", color: C.teal,
  takeaway: "Service names, healthy dependencies, config validated at boot, and secrets outside the image.",
  beats: [
    { t: "One file, one command", scene: FILM[16] },
    { t: "Service names", scene: B2 },
    { t: "Wait for healthy", scene: B3 },
    { t: "Validate at boot", scene: B4 },
    { t: "Secrets", scene: B5 },
  ],
});
