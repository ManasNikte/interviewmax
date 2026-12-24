// Lesson video prod-14 · Writing good tests. Beat 1 reuses the film's good-tests scene; beats 2-5 cover asserting on
// behaviour (and which double does what), injecting the clock, coverage vs mutation testing, and flaky vs broken from CI
// history (the code problem). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, mat, box, sph, glow, cell, glassBox, setOpacity, tint, colLerp, label, screenLabel, keyTag, camKeys, fx, pop, dbCyl, packet, rod } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, paint, crate, fly, gate, gateTint } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const bend = (a, b, h = 0.6) => [a, a.clone().lerp(b, 0.5).add(V(0, h, 0)), b];

// 2 · Assert on behaviour: outputs + state, not internal calls; a mock when the call IS the behaviour; stub, spy, fake
const B2 = (() => {
  const g = new THREE.Group();
  const cut = glassBox(2.2, 1.6, 1.6, C.violet, 0.12); at3(cut, 5.0, 0.8, 0); g.add(cut);
  const parts = [-0.5, 0.5].map((dx) => { const c = cell(C.violet, 0.5, 0.5, 0.5, 0.5); at3(c, 5.0 + dx, 0.6, 0); g.add(c); return c; });
  const inner = rod(C.dim, 0.04, 0.5); g.add(inner); inner.userData.set(V(4.5, 0.6, 0), V(5.5, 0.6, 0));
  const chk = gate(C.teal, 1.4, 1.8, 0.3); chk.rotation.y = Math.PI / 2; at3(chk, 9.2, 0, 0); g.add(chk);
  const out = packet(C.teal, 0.34); g.add(out);
  const mail = cell(C.amber, 0.9, 0.9, 0.9, 0.5); at3(mail, 7.2, 0.45, -3.4); g.add(mail);
  const em = packet(C.amber, 0.28); g.add(em);
  const stub = cell(C.teal, 0.8, 0.8, 0.8, 0.5); at3(stub, 2.6, 0.4, -2.8); g.add(stub);
  const fake = dbCyl(C.blue, 0.5, 0.9); at3(fake, 8.6, 0, 3.0); g.add(fake);
  const io = packet(C.teal, 0.26), sv = packet(C.blue, 0.26); g.add(io, sv);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.0, 7.5, 13), V(4.0, 0.7, 0)]], 0.5);
    const t1 = lt(1) + 0.3;
    fly(out, [V(6.1, 0.9, 0), V(9.2, 0.9, 0)], ((u - t1) % 3.0) / 1.2);
    if (u < t1) out.visible = false;
    tint(inner, colLerp(C.dim, C.red, win(lt(1) + 2.0, lt(2) - 0.2, u, 0.3)), 0.6);
    const em0 = lt(2) + 1.6; fly(em, bend(V(5.6, 1.2, -0.6), V(7.2, 1.1, -3.4), 1.0), (u - em0) / 1.2);
    tint(mail, colLerp(C.amber, C.teal, S(em0 + 1.0, em0 + 1.4, u)), 0.5);
    const st0 = lt(3) + 0.4; pop(stub, S(st0 - 0.3, st0, u)); fly(io, bend(V(2.9, 0.8, -2.6), V(4.2, 0.9, -0.4)), ((u - st0) % 2.4) / 1.0); if (u < st0) io.visible = false;
    const fk = lt(3) + 3.6; pop(fake, S(fk - 0.4, fk, u)); fly(sv, bend(V(5.8, 1.0, 0.6), V(8.6, 1.0, 3.0)), ((u - fk) % 2.4) / 1.0); if (u < fk) sv.visible = false;
    panel("def test_rejects_expired_coupon():\n    c = Coupon(expires=\"10:00\")   # arrange\n    ok = apply(c, now=\"10:01\")    # act\n    assert ok is False            # assert", S(lt(0) + 0.2, lt(0) + 0.8, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "teal");
    panel("def test_sends_one_email():\n    mailer = Mock()\n    checkout(cart, mailer)\n    mailer.send.assert_called_once()", S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)), "amber");
    label("code under test", V(5.0, 2.2, 0), "tag violet", S(0.6, 1.2, u));
    label("output + state ✓", V(10.9, 1.0, 0.4), "tag teal", S(t1 + 0.6, t1 + 1.2, u));
    label("internal calls: don't assert", V(5.0, -0.5, 1.4), "small red", win(lt(1) + 2.0, lt(2) - 0.2, u, 0.3));
    label("mock · send called 1×", V(7.2, 1.5, -3.4), "code amber", S(em0 + 1.0, em0 + 1.5, u));
    label("stub · tax rate → 8%", V(2.6, 1.4, -2.8), "code teal", S(st0, st0 + 0.5, u));
    label("spy · records calls", V(2.6, -0.4, -1.6), "small", S(lt(3) + 1.8, lt(3) + 2.4, u));
    label("fake · in-memory repo: save → find ✓", V(8.6, 1.6, 3.0), "code blue", S(fk, fk + 0.6, u));
    keyTag("Assert on behaviour", S(t1 + 2.0, t1 + 2.8, u), "teal");
  } };
})();

// 3 · Inject the clock: a check that reads now() inside vs one that takes now; boundary tests; seeds, waits, isolation
const B3 = (() => {
  const g = new THREE.Group();
  const fn = glassBox(1.8, 1.4, 1.4, C.violet, 0.12); at3(fn, 6.0, 0.7, 0); g.add(fn);
  const wall = sph(0.45, glow(C.red, 0.8)); at3(wall, 6.0, 0.9, 0); g.add(wall);
  const tl = rod(C.grey, 0.05, 0.5); g.add(tl); tl.userData.set(V(4.0, 0.05, 2.0), V(12.0, 0.05, 2.0));
  const exp = box(0.08, 0.8, 0.08, glow(C.amber, 0.9), 0); at3(exp, 8.0, 0.4, 2.0); g.add(exp);
  const before = packet(C.teal, 0.3), after = packet(C.teal, 0.3); g.add(before, after);
  const dice = cell(C.violet, 0.7, 0.7, 0.7, 0.5); at3(dice, 11.0, 0.35, -1.8); g.add(dice);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.6, 7.5, 13), V(7.6, 0.6, 0.6)]], 0.5);
    const fixd = S(lt(1) - 0.2, lt(1) + 0.4, u);
    pop(wall, 1 - fixd); wall.rotation.y = u;
    const b0 = lt(1) + 2.4, a0 = lt(1) + 4.2;
    fly(before, bend(V(7.0, 0.3, 2.0), V(6.4, 1.0, 0.6), 1.0), (u - b0) / 0.9); fly(after, bend(V(9.0, 0.3, 2.0), V(6.4, 1.0, 0.6), 1.0), (u - a0) / 0.9);
    pop(exp, S(lt(1) + 1.0, lt(1) + 1.5, u));
    dice.rotation.set(u * (1 - S(lt(2) + 0.5, lt(2) + 1.0, u)) * 2, u * (1 - S(lt(2) + 0.5, lt(2) + 1.0, u)) * 3, 0);
    panel("def is_expired(c):\n    return datetime.now() > c.expires", S(lt(0) + 0.2, lt(0) + 0.8, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)), "red");
    panel("def is_expired(c, now):\n    return now > c.expires", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "teal");
    panel("seed = 42 → same ids every run\nwait_until(order.paid)   not sleep(2)\nno real network · fresh state per test", S(lt(2) - 0.2, lt(2) + 0.4, u), "teal");
    label("reads the real clock: today decides", V(6.0, 2.4, 0), "tag red", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - fixd));
    label("now is an argument", V(6.0, 2.4, 0), "tag teal", fixd * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("expires 10:00:00", V(8.0, 1.2, 2.0), "code amber", S(lt(1) + 1.0, lt(1) + 1.5, u));
    label("09:59:59 → valid ✓", V(7.0, -0.6, 2.6), "small teal", S(b0 + 0.9, b0 + 1.3, u));
    label("10:00:01 → expired ✓", V(9.6, -0.6, 2.6), "small teal", S(a0 + 0.9, a0 + 1.3, u));
    label("seed=42", V(11.0, 1.2, -1.8), "code violet", S(lt(2) + 0.8, lt(2) + 1.3, u));
    fx("sparkle", V(6.4, 1.6, 0.6), u, a0 + 0.9, { pal: "teal", size: 1.0 });
    keyTag("Pass time and randomness in", S(lt(1) + 0.6, lt(1) + 1.4, u), "teal");
  } };
})();

// 4 · Coverage counts lines that ran; mutation testing checks that a test fails when the code is wrong
const B4 = (() => {
  const g = new THREE.Group();
  const W = [3.6, 3.0, 4.2, 2.4, 3.4, 2.8];
  const LN = W.map((w, i) => { const b = box(w, 0.22, 0.4, mat(C.grey, { e: C.grey, ei: 0.2 }), 0.05); at3(b, 4.4 + w / 2, 0.12, -2.0 + i * 0.6); g.add(b); return b; });
  const run = gate(C.teal, 1.6, 1.8, 0.3); run.rotation.y = Math.PI / 2; at3(run, 11.6, 0, 0.2); g.add(run);
  const tp = packet(C.teal, 0.3); g.add(tp);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.6, 8.0, 12.5), V(7.6, 0.4, 0.2)]], 0.5);
    const cov = S(lt(0) + 0.6, lt(0) + 2.0, u);
    LN.forEach((b, i) => tint(b, colLerp(colLerp(C.grey, C.teal, S(lt(0) + 0.6 + i * 0.2, lt(0) + 1.0 + i * 0.2, u)), C.red, i === 2 ? S(lt(0) + 3.0, lt(0) + 3.5, u) : 0), 0.4));
    const m0 = lt(2) + 0.6, killed = S(lt(2) + 7.0, lt(2) + 7.6, u);
    const mut = S(m0 + 0.4, m0 + 1.0, u);
    tint(LN[2], colLerp(C.red, C.amber, mut), 0.5); LN[2].position.y = 0.12 + 0.25 * win(m0, m0 + 1.4, u, 0.3);
    fly(tp, [V(8.0, 0.6, 0.2), V(11.6, 0.8, 0.2)], ((u - m0 - 1.6) % 2.6) / 1.2); if (u < m0 + 1.6) tp.visible = false;
    tint(tp, killed > 0.5 ? C.red : C.teal, 1.1);
    gateTint(run, killed > 0.5 ? C.red : C.teal);
    label("95% of lines ran", V(6.4, 1.6, -2.4), "tag teal", S(lt(0) + 2.0, lt(0) + 2.6, u));
    label("total = price - discount", V(6.4, 0.9, -0.8), "code", S(lt(0) + 2.6, lt(0) + 3.2, u) * (1 - S(m0 + 0.2, m0 + 0.5, u)));
    label("bug shipped: wrong discount", V(9.4, 0.7, 2.6), "small red", win(lt(0) + 3.2, lt(2), u, 0.3));
    label("assert result is not None   ← never checks the amount", V(7.6, -0.6, 2.4), "code red", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(2) + 6.4, lt(2) + 7.0, u)));
    label("mutant: total = price + discount", V(6.4, 1.6, -0.8), "code amber", S(m0 + 0.6, m0 + 1.0, u));
    label("tests still pass → mutant survived ✗", V(11.6, 2.4, 0.2), "tag red", win(m0 + 2.8, lt(2) + 6.6, u, 0.3) * (1 - S(lt(2) + 6.4, lt(2) + 6.8, u)));
    label("assert total == 90   → mutant killed ✓", V(7.6, -0.6, 2.4), "code teal", killed);
    label("coverage: a floor, not a goal", V(11.6, 3.2, 0.2), "tag teal", killed);
    fx("sparkle", V(11.6, 1.6, 0.2), u, lt(2) + 7.4, { pal: "teal", size: 1.1 });
    keyTag("Ran ≠ checked", S(lt(1) + 1.2, lt(1) + 2.0, u), "amber");
  } };
})();

// 5 · Flaky or broken? CI history grid; quarantine flaky, block on broken
const B5 = (() => {
  const g = new THREE.Group();
  // runs: [commit col, test row, pass]
  const R = [[0, 0, 1], [0, 1, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 0]];
  const pos = (i) => { const [c, r] = R[i]; const k = R.slice(0, i).filter((x) => x[0] === c && x[1] === r).length; return V(6.4 + c * 3.0 + k * 1.0, 0.4, -1.4 + r * 2.6); };
  const dots = R.map(() => { const s = sph(0.32, glow(C.teal, 0.9)); g.add(s); return s; });
  const q = crate(C.amber, 2.4, 0.5, 1.4); at3(q, 13.2, 0, -2.6); g.add(q);
  const blk = gate(C.red, 1.4, 1.8, 0.3); blk.rotation.y = Math.PI / 2; at3(blk, 13.4, 0, 2.0); g.add(blk);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.0, 8.5, 12.5), V(9.0, 0.3, 0)]], 0.4);
    const qa = lt(3) + 0.6, qk = S(qa, qa + 1.2, u), bk = S(lt(3) + 5.0, lt(3) + 5.6, u);
    dots.forEach((d, i) => { const p = pos(i); if (R[i][1] === 0) p.lerp(V(12.6 + (i - 2) * 1.0, 0.8, -2.6), qk * (i >= 2 ? 1 : 0)); d.position.copy(p); pop(d, S(lt(0) + 1.0 + i * 0.4, lt(0) + 1.3 + i * 0.4, u) * (R[i][1] === 0 && i < 2 ? 1 - qk : 1)); tint(d, R[i][2] ? C.teal : C.red, 0.9); });
    pop(q, S(qa - 0.4, qa, u)); pop(blk, S(lt(3) + 4.6, lt(3) + 5.0, u));
    label("commit c1", V(6.4, -0.4, 2.6), "small", S(lt(0) + 0.6, lt(0) + 1.2, u));
    label("commit c2", V(9.9, -0.4, 2.6), "small", S(lt(0) + 0.6, lt(0) + 1.2, u));
    label("test_login", V(4.2, 0.4, -1.4), "code", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - qk));
    label("test_cart", V(4.2, 0.4, 1.2), "code", S(lt(0) + 0.6, lt(0) + 1.2, u));
    label("c2: fail + pass → flaky", V(9.9, 1.4, -1.4), "tag amber", S(lt(1) + 2.4, lt(1) + 3.0, u) * (1 - qk));
    label("latest commit: all fail → broken", V(10.4, 1.4, 1.2), "tag red", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label("quarantine → fix time / order / concurrency / env", V(11.4, 1.8, -3.8), "tag amber", S(qa + 1.0, qa + 1.6, u));
    label("blocks the merge", V(13.4, 2.4, 2.0), "tag red", bk);
    fx("spark", pos(2).add(V(0, 0.4, 0)), u, lt(1) + 1.2, { size: 0.8 });
    fx("boom", V(13.4, 1.2, 2.0), u, lt(3) + 5.0, { size: 1.0 });
    keyTag("Same commit, both results = flaky", S(lt(1) + 3.4, lt(1) + 4.2, u), "amber");
  } };
})();

lessonRun({
  course: "Production", n: 14, title: "Writing good tests", color: C.teal,
  takeaway: "One behaviour per test, time and randomness passed in, and checks that fail when code is wrong.",
  beats: [
    { t: "Arrange, act, assert", scene: FILM[14] },
    { t: "Assert on behaviour", scene: B2 },
    { t: "Inject the clock", scene: B3 },
    { t: "Coverage misleads", scene: B4 },
    { t: "Flaky or broken?", scene: B5 },
  ],
});
