// Lesson video micro-17 · Configuration and secrets. Beat 1 reuses the film's config scene; beats 2-4 cover layered
// precedence (the code problem's example), typed validation and fail-fast, and secret handling (base64, leaks,
// rotation, short-lived credentials). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, sph, cyl, at, setOpacity, pop, tint, colLerp, cell, glassBox,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, crate, gate, fly, arc, orb } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const keyObj = (color = C.amber) => { const k = new THREE.Group(); k.add(sph(0.18, glow(color, 1.2))); k.add(at(box(0.45, 0.07, 0.07, glow(color, 1.2), 0), 0.3, 0, 0)); return k; };

// 2 · Layers and precedence: defaults < file < env < flags
const B2 = (() => {
  const g = new THREE.Group();
  const KX = [5.6, 7.4, 9.2, 11.0], KEYS = ["port", "debug", "db.host", "db.password"];
  const LY = [0.2, 1.1, 2.0, 2.9], LN = ["defaults", "file", "env", "flags"], LC = [C.grey, C.blue, C.teal, C.amber];
  const sheets = LY.map((y, i) => { const s = box(7.2, 0.06, 1.6, mat(LC[i], { e: LC[i], ei: 0.25, op: 0.45 }), 0.02); at(s, 8.3, y, 0); g.add(s); return s; });
  // [layer, key, value]
  const VAL = [[0, 0, "8080"], [0, 1, "false"], [0, 2, "localhost"], [0, 3, "\"\""], [1, 2, "db.internal"], [2, 0, "9000"], [2, 3, "s3cret"], [3, 1, "true"]];
  const cubes = VAL.map(([l]) => { const c = cell(LC[l], 0.5, 0.3, 0.5, 0.55); g.add(c); return c; });
  const home = cell(C.red, 0.9, 0.3, 0.5, 0.5); g.add(home);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.0, 6.2, 14.6), V(7.0, 1.7, 0)]], 0.5);
    const lay = [lt(0) + 1.4, lt(1) + 2.4, lt(1) + 4.6, lt(3) + 0.4];   // when each layer's values land
    sheets.forEach((s, i) => setOpacity(s, S(lt(0) + 1.0 + i * 0.5, lt(0) + 1.6 + i * 0.5, u)));
    LN.forEach((n, i) => label(n, V(12.7, LY[i] + 0.15, 0.8), "small " + ["", "blue", "teal", "amber"][i], S(lt(0) + 1.2 + i * 0.5, lt(0) + 1.8 + i * 0.5, u)));
    KEYS.forEach((k, i) => label(k, V(KX[i], 3.85, 0), "code", S(lt(0) + 3.0, lt(0) + 3.6, u)));
    // the winner per key is its highest layer
    const winner = (key) => Math.max(...VAL.filter(([l, k], j) => k === key && u > lay[l] + (l === 2 && k === 3 ? 2.0 : 0)).map(([l]) => l), 0);
    VAL.forEach(([l, k, v], j) => {
      const t = lay[l] + (l === 2 && k === 3 ? 2.0 : 0), a = S(t, t + 0.5, u);
      const c = cubes[j]; at(c, KX[k], LY[l] + 0.2 + (1 - a) * 1.2, 0); pop(c, a);
      const top = winner(k) === l, dim = u > lt(2) + 0.2 && !top;
      setOpacity(c, a * (dim ? 0.3 : 1));
      const shown = k === 3 && l === 2 && u > lt(3) + 2.0 ? "****" : v;
      label(shown, V(KX[k], LY[l] + 0.2, 0.75), "small " + (top && u > lt(2) ? "teal" : ""), a * (dim ? 0.45 : 1));
    });
    // HOME is not an APP_ variable: it never enters the env layer
    const hk = S(lt(2) + 6.2, lt(2) + 7.0, u); at(home, 10.1, lerp(5.0, LY[2] + 0.4, hk), 0); pop(home, S(lt(2) + 6.0, lt(2) + 6.2, u) * (1 - S(lt(2) + 7.2, lt(2) + 7.4, u)));
    fx("poof", V(10.1, LY[2] + 0.4, 0), u, lt(2) + 7.2, { size: 0.9 });
    label("HOME", V(10.1, lerp(5.0, LY[2] + 0.4, hk) + 0.45, 0), "code red", win(lt(2) + 6.0, lt(2) + 7.3, u, 0.2));
    label("APP_DB__HOST → db.host", V(9.2, -0.45, 1.3), "tag teal", win(lt(2) + 0.4, lt(3), u, 0.3));
    const res = "port        = 9000          ← env\ndebug       = true          ← flag\ndb.host     = \"db.internal\" ← file\ndb.password = ****          ← env";
    const env = "env:\n  APP_PORT=9000\n  APP_DB__PASSWORD=s3cret\n  HOME=/root\nflags: [\"--debug\"]";
    panel(env, S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(3) + 0.8, lt(3) + 1.2, u)));
    panel(res, S(lt(3) + 1.2, lt(3) + 1.8, u), "teal");
    keyTag("defaults < file < env < flags", S(lt(0) + 4.4, lt(0) + 5.2, u), "teal");
  } };
})();

// 3 · Validate and fail fast
const B3 = (() => {
  const g = new THREE.Group();
  const svc = service(C.teal, { w: 1.4, h: 2.0, db: false }); at(svc, 9.6, 0, 0); g.add(svc);
  const gt = gate(C.violet, 1.6, 2.0); at(gt, 6.2, 0, 0); g.add(gt);
  const V3 = [["port: \"eighty\"", C.red], ["debug: \"TRUE\"", C.teal], ["debug: \"yes\"", C.red], ["colour: \"blue\"", C.amber]];
  const chips = V3.map(() => { const c = cell(C.grey, 0.9, 0.3, 0.5, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.6, 6.2, 13.5), V(6.6, 1.2, 0)]], 0.5);
    const T = [lt(1) + 0.6, lt(2) + 0.2, lt(2) + 1.6, lt(2) + 3.0];
    chips.forEach((c, i) => {
      const k = clamp((u - T[i]) / 1.4), pass = i === 1;
      const end = pass ? V(9.0, 1.0, 0) : i === 3 ? V(6.2, 1.0, 2.2) : V(6.2, 2.6, -1.4);
      const p = k < 0.6 ? V(lerp(2.6, 6.2, k / 0.6), 1.0, 0) : V(6.2, 1.0, 0).lerp(end, (k - 0.6) / 0.4);
      c.position.copy(p); pop(c, (u > T[i] ? 1 : 0) * (1 - S(T[i] + 2.2, T[i] + 2.6, u) * (pass ? 1 : 0.0)) * (1 - S(lt(3) - 0.4, lt(3), u)));
      tint(c, k > 0.6 ? V3[i][1] : C.grey, 0.5);
      label(V3[i][0], p.clone().add(V(0, 0.45, 0.3)), "code " + (k > 0.6 ? ["red", "teal", "red", "amber"][i] : ""), c.visible ? 1 : 0);
    });
    fx("boom", V(6.2, 1.2, 0), u, T[0] + 0.85, { size: 0.9 });
    const halt = S(T[0] + 0.9, T[0] + 1.3, u);
    paint(svc, colLerp(C.teal, C.red, halt * (1 - S(lt(2) - 0.4, lt(2), u))));
    label("convert to type", V(6.2, -0.45, 1.0), "tag violet", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("service", topOf(svc, 0.4), "tag teal", S(0.6, 1.2, u));
    label("not an integer → reject", V(6.2, 3.5, -1.4), "tag red", win(T[0] + 1.0, lt(2) - 0.2, u, 0.3));
    label("true / false only", V(9.0, 2.2, 0), "small teal", win(T[1] + 1.0, lt(3) - 0.2, u, 0.3));
    label("unknown key: reported", V(6.2, 0.2, 3.0), "tag amber", win(T[3] + 1.2, lt(3), u, 0.3));
    label("exit 1 at startup ✓   not a crash an hour later", V(9.6, -0.5, 1.2), "tag red", S(lt(3) + 0.8, lt(3) + 1.4, u));
    const errs = u > T[2] + 1.0 ? '["debug", "port"]' : '["port"]', unk = u > T[3] + 1.0 ? '["colour"]' : "[]";
    const out = `errors:  ${errs}\nunknown: ${unk}\n\nstartup: invalid config:\n  port = "eighty" is not an integer`;
    panel(out, S(lt(1) + 2.4, lt(1) + 3.0, u), "red");
    keyTag("Fail fast on bad config", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 4 · Handling secrets
const B4 = (() => {
  const g = new THREE.Group();
  const img = crate(C.blue, 1.6, 0.8, 1.0); at(img, -6.6, 0, 0); g.add(img);
  const repo = cell(0x2a3844, 1.1, 1.1, 1.1, 0.2); at(repo, -4.4, 0.55, 0); g.add(repo);
  const logs = cell(0x2a3844, 1.4, 0.7, 0.4, 0.2); at(logs, -2.2, 0.35, 0); g.add(logs);
  const sec = cell(C.grey, 1.6, 1.0, 1.2, 0.3); at(sec, 1.4, 0.5, 0); g.add(sec);
  const shell = glassBox(2.2, 1.6, 1.8, C.violet, 0.12); at(shell, 1.4, 0.8, 0); g.add(shell);
  const peek = orb(C.red, 0.24); g.add(peek);
  const pub = cell(C.red, 1.2, 1.2, 1.2, 0.3); at(pub, 6.4, 0.6, 0); g.add(pub);
  const kOld = keyObj(C.amber), kNew = keyObj(C.teal), kL = keyObj(C.amber); g.add(kOld, kNew, kL);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 40), glow(C.teal, 1.0)); g.add(ring);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-3.6, 6.2, 12.5), V(-3.6, 0.8, 0)], [lt(1), V(1.4, 6.2, 12.0), V(1.4, 0.8, 0), 2.0], [lt(2), V(5.6, 6.2, 12.0), V(5.6, 0.8, 0), 2.0], [lt(3), V(3.6, 6.6, 13.0), V(3.6, 0.9, 0), 2.0]], 0.5);
    [img, repo, logs].forEach((o, i) => pop(o, S(lt(0) + 1.4 + i * 0.4, lt(0) + 1.8 + i * 0.4, u)));
    ["image ✗", "repo ✗", "logs: password=****"].forEach((t, i) => label(t, V([-6.6, -4.4, -2.2][i], 1.7, 0), "tag " + (i === 2 ? "teal" : "red"), S(lt(0) + 2.0 + i * 0.5, lt(0) + 2.5 + i * 0.5, u) * (1 - S(lt(1) + 0.2, lt(1) + 0.8, u))));
    // a Kubernetes Secret: base64 is readable by anyone who can read the object, until encryption at rest + RBAC
    pop(sec, S(lt(1) - 0.2, lt(1) + 0.3, u));
    const pk = clamp((u - lt(1) - 1.2) / 1.6); peek.position.copy(V(4.0, 1.2, 0.8).lerp(V(2.4, 1.0, 0.6), Math.sin(Math.PI * pk))); pop(peek, pk > 0 && pk < 1 ? 1 : 0);
    const enc = S(lt(1) + 4.6, lt(1) + 5.4, u); setOpacity(shell, enc); tint(sec, colLerp(C.grey, C.violet, enc), 0.4);
    label(u < lt(1) + 2.2 ? "c3VwZXJzZWNyZXQ=" : "base64 → \"supersecret\"", V(1.4, 1.5, 0.7), "code " + (u < lt(1) + 2.2 ? "" : "red"), S(lt(1) + 0.2, lt(1) + 0.7, u) * (1 - enc));
    label("encrypted at rest · RBAC", V(1.4, 2.0, 0), "tag violet", enc);
    // a leaked key: rotate first; the old key is dead even if history keeps it
    pop(pub, S(lt(2) - 0.2, lt(2) + 0.3, u));
    fly(kL, arc(V(3.6, 1.0, 0.6), V(6.4, 1.4, 0.6), 1.4), (u - lt(2) - 0.6) / 0.9, true);
    if (u > lt(2) + 1.5) { kL.visible = true; kL.position.set(6.4, 1.4, 0.7); }
    const rot = lt(2) + 3.2; tint(kL, colLerp(C.amber, C.grey, S(rot, rot + 0.4, u)), 0.4);
    at(kOld, 4.2, 0.6, 1.6); pop(kOld, S(lt(2) + 0.2, lt(2) + 0.5, u) * (1 - S(rot, rot + 0.3, u)));
    fx("poof", V(4.2, 0.6, 1.6), u, rot, { size: 0.8 });
    at(kNew, 4.2, 0.6, 1.6); pop(kNew, S(rot + 0.4, rot + 0.8, u)); kNew.rotation.y = u;
    label("public repo", V(6.4, 1.9, 0), "tag red", S(lt(2), lt(2) + 0.5, u));
    label("rotate now ✓", V(4.2, 1.2, 1.6), "tag teal", S(rot + 0.6, rot + 1.1, u));
    // short-lived credentials: the timer ring shrinks, a new key is issued, no redeploy
    const cyc = 3.0, ph = ((u - lt(3)) % cyc) / cyc;
    ring.position.set(1.4, 2.8, 0.6); ring.scale.setScalar(Math.max(0.01, 1 - ph)); ring.visible = u > lt(3) + 0.3;
    label("short-lived · auto-rotated · no redeploy", V(1.4, 3.6, 0.6), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("Leaked? Rotate first", S(rot + 1.2, rot + 2.0, u), "red");
  } };
})();

lessonRun({
  course: "Microservices", n: 17, title: "Configuration and secrets", color: C.amber,
  takeaway: "One image, layered config validated at startup, and secrets that are injected and rotated.",
  beats: [
    { t: "Build once, configure", scene: FILM[17] },
    { t: "Layers and precedence", scene: B2 },
    { t: "Validate, fail fast", scene: B3 },
    { t: "Handling secrets", scene: B4 },
  ],
});
