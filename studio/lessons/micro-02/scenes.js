// Lesson video micro-02 · Service boundaries (DDD). Beat 1 reuses the film's scene 2; beats 2-4 cover bounded contexts
// (language), finding seams from call counts (the code problem), and aggregates + context maps (quiz, assignment).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Bounded contexts: one word, two meanings, two models
const B2 = (() => {
  const g = new THREE.Group();
  const CX = [-1.2, 5.6], COL = [C.violet, C.blue];
  const ctx = CX.map((x, i) => { const b = glassBox(4.4, 2.6, 3.6, COL[i], 0.08); at(b, x, 1.3, 0); g.add(b); return b; });
  const cores = CX.map((x, i) => { const c = cell(COL[i], 1.6, 1.2, 1.4, 0.5); at(c, x - 0.8, 0.7, 0); g.add(c); return c; });
  const dbs = CX.map((x, i) => { const d = dbCyl(COL[i], 0.4, 0.8); at(d, x + 1.3, 0, 0.4); g.add(d); return d; });
  const teams = CX.map((x, i) => { const t = cell(COL[i], 0.6, 0.6, 0.6, 0.7); at(t, x, 0.3, 2.6); g.add(t); return t; });
  const word = orb(C.amber, 0.3); g.add(word);
  const span = glassBox(11.4, 3.2, 4.4, C.red, 0.05); at(span, 2.2, 1.6, 0); g.add(span);
  return { group: g, update(u, lt) {
    ctx.forEach((b, i) => pop(b, S(0.3 + i * 0.2, 0.9 + i * 0.2, u)));
    cores.forEach((c, i) => pop(c, S(lt(1) + i * 3.2, lt(1) + 0.6 + i * 3.2, u)));
    dbs.forEach((d, i) => pop(d, S(lt(2) + 1.4 + i * 0.3, lt(2) + 2.0 + i * 0.3, u)));
    teams.forEach((t, i) => pop(t, S(lt(3) + 0.3 + i * 0.3, lt(3) + 0.8 + i * 0.3, u)));
    // the word "customer" drops into billing, then shipping
    const a1 = (u - lt(1) - 0.2) / 1.2, a2 = (u - lt(1) - 3.4) / 1.2;
    const W0 = V(2.2, 4.4, 0);
    if (a1 > 0 && a1 < 1) fly(word, arc(W0, V(CX[0] - 0.8, 1.6, 0), 0.6), a1, true);
    else if (a2 > 0 && a2 < 1) fly(word, arc(W0, V(CX[1] - 0.8, 1.6, 0), 0.6), a2, true);
    else { word.visible = u < lt(1) + 0.2 && u > 0.6 || (u > lt(1) + 1.4 && u < lt(1) + 3.4); word.position.copy(W0); }
    const bad = win(lt(3) + 2.4, lt(4) + 0.5, u, 0.4); setOpacity(span, bad);
    camKeys(u, [[0, V(2.2, 7.5, 15), V(2.2, 1.0, 0)], [lt(3), V(2.2, 8, 15.5), V(2.2, 1.0, 0.4), 2]]);
    label("billing", V(CX[0], 3.1, -1.4), "tag violet", S(0.5, 1.1, u));
    label("shipping", V(CX[1], 3.1, -1.4), "tag blue", S(0.7, 1.3, u));
    label("\"customer\"", W0.clone().add(V(0, 0.7, 0)), "code amber", S(0.6, 1.2, u) * (1 - S(lt(2) + 0.5, lt(2) + 1, u)));
    label("Customer {\n  accountId,\n  paymentMethod }", V(CX[0] - 0.4, 1.0, 1.9), "code violet", S(lt(1) + 1.0, lt(1) + 1.6, u));
    label("Customer {\n  name,\n  address }", V(CX[1] - 0.4, 1.0, 1.9), "code blue", S(lt(1) + 4.2, lt(1) + 4.8, u));
    label("same word, two meanings → two contexts", V(2.2, 4.4, 0), "tag amber", S(lt(2) + 0.4, lt(2) + 1.0, u) * (1 - S(lt(3) + 2.0, lt(3) + 2.4, u)));
    label("own model · own data", V(2.2, -0.6, 2.4), "small teal", S(lt(2) + 2.2, lt(2) + 2.8, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("billing team", V(CX[0], -0.3, 3.2), "small violet", S(lt(3) + 0.6, lt(3) + 1.2, u));
    label("shipping team", V(CX[1], -0.3, 3.2), "small blue", S(lt(3) + 0.9, lt(3) + 1.5, u));
    label("✗ one service across both", V(2.2, 4.4, 0), "tag red", bad);
    keyTag("A word changes meaning? New context", S(lt(2) + 2.6, lt(2) + 3.4, u), "amber");
  } };
})();

// 3 · Finding seams: call counts per pair (both directions summed), threshold 50, transitive groups; chatty = merge
const B3 = (() => {
  const g = new THREE.Group();
  const NM = ["cart", "pricing", "catalog", "billing", "invoice"], COL = [C.teal, C.teal, C.blue, C.violet, C.violet];
  const P = [V(-2.2, 0, -1.2), V(1.2, 0, -1.2), V(-0.5, 0, 3.0), V(4.6, 0, -1.2), V(8.0, 0, -1.2)];
  const nodes = P.map((p, i) => { const s = service(C.grey, { w: 1.1, h: 1.4, db: false }); s.position.copy(p); g.add(s); return s; });
  const c = (i) => P[i].clone().add(V(0, 0.7, 0));
  const E = [[0, 1, 900], [3, 4, 500], [1, 2, 40], [0, 2, 3]];
  const edges = E.map(([a, b]) => link(g, [c(a), c(b)], C.glass, 0.06, 0.8));
  const GR = [[[0, 1], -0.5, -1.2, 5.2, 2.6], [[3, 4], 6.3, -1.2, 5.2, 2.6], [[2], -0.5, 3.0, 2.2, 2.4]];
  const boxes = GR.map(([, x, z, w, d], i) => { const b = glassBox(w, 2.2, d, [C.teal, C.violet, C.blue][i], 0.07); at(b, x, 1.1, z); g.add(b); return b; });
  const ping = pool(g, 6, C.amber, 0.2);
  return { group: g, update(u, lt) {
    nodes.forEach((n, i) => pop(n, S(0.3 + i * 0.15, 0.8 + i * 0.15, u)));
    const ea = [lt(1) + 0.3, lt(1) + 2.2, lt(1) + 4.0, lt(1) + 5.6];
    const thr = S(lt(2) + 2.6, lt(2) + 3.4, u);
    edges.forEach((e, j) => { setOpacity(e, S(ea[j], ea[j] + 0.5, u) * (1 - thr * (E[j][2] < 50 ? 0.75 : 0)));
      tint(e, colLerp(C.glass, E[j][2] >= 50 ? C.teal : C.dim, thr), 0.6); });
    const grp = lt(3) + 0.4;
    boxes.forEach((b, i) => pop(b, S(grp + i * 1.4, grp + 0.6 + i * 1.4, u)));
    nodes.forEach((n, i) => paint(n, colLerp(C.grey, COL[i], S(grp + [0, 0, 2.8, 1.4, 1.4][i], grp + 0.6 + [0, 0, 2.8, 1.4, 1.4][i], u))));
    // chatty pair: rapid ping-pong between cart and pricing
    const tc = lt(4) + 0.2;
    ping.forEach((p, k) => { const t0 = tc + k * 0.35, f = (u - t0) % 0.7; const live = u > t0 && u < lt(4) + 6.5;
      fly(p, k % 2 ? [c(1).add(V(0, 0.4, 0)), c(0).add(V(0, 0.4, 0))] : [c(0).add(V(0, 0.4, 0)), c(1).add(V(0, 0.4, 0))], live ? f / 0.7 : -1); });
    camKeys(u, [[0, V(2.8, 7.5, 13.5), V(2.8, 1.2, 0.8)], [lt(3), V(2.8, 8, 14), V(2.8, 1.2, 0.8), 2]]);
    NM.forEach((n, i) => label(n, P[i].clone().add(V(0, 1.9, 0)), "tag", S(0.5 + i * 0.15, 1.0 + i * 0.15, u)));
    E.forEach(([a, b, w], j) => label(String(w), c(a).lerp(c(b), 0.5).add(V(0, 0.5, 0)), "num s " + (thr > 0.5 ? (w >= 50 ? "teal" : "dim") : "amber"), S(ea[j] + 0.3, ea[j] + 0.8, u)));
    label("a → b 30  +  b → a 30  =  60  ≥ 60  → coupled", V(4.6, -0.6, 3.6), "code amber", win(lt(2) + 0.3, lt(3) + 0.2, u, 0.4));
    label("threshold 50", V(2.8, 3.2, -1.2), "tag amber", S(lt(2) + 2.4, lt(2) + 3.0, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("[billing, invoice] · [cart, pricing] · [catalog]", V(4.6, -0.6, 3.6), "code teal", win(grp + 3.0, lt(4) + 0.2, u, 0.4));
    label("40 calls per request → one model, merge", V(4.6, -0.6, 3.6), "code red", S(lt(4) + 1.0, lt(4) + 1.6, u));
    fx("sparkle", c(2).add(V(0, 1.2, 0)), u, grp + 3.0, { pal: "teal", size: 1.0 });
    keyTag("Sum both directions, then group", S(lt(3) + 4.8, lt(3) + 5.6, u), "teal");
  } };
})();

// 4 · Aggregates (one transaction, one aggregate) and context maps (customer/supplier, conformist, anti-corruption layer)
const B4 = (() => {
  const g = new THREE.Group();
  // phase 1: Order aggregate with lines, and a separate Inventory aggregate
  const ord = glassBox(3.4, 2.4, 2.6, C.teal, 0.1); at(ord, 0.6, 1.2, 0); g.add(ord);
  const root = cell(C.teal, 1.0, 1.0, 1.0, 0.6); at(root, -0.3, 0.6, 0); g.add(root);
  const lines = [0, 1, 2].map((i) => { const l = cell(C.blue, 0.9, 0.36, 0.9, 0.4); at(l, 1.3, 0.25 + i * 0.48, 0); g.add(l); return l; });
  const tx = glassBox(3.8, 2.8, 3.0, C.amber, 0.05); at(tx, 0.6, 1.4, 0); g.add(tx);
  const inv = glassBox(2.6, 2.0, 2.4, C.amber, 0.1); at(inv, 6.4, 1.0, 0); g.add(inv);
  const invc = cell(C.amber, 1.2, 1.0, 1.2, 0.5); at(invc, 6.4, 0.6, 0); g.add(invc);
  const ev = orb(C.pink, 0.24); g.add(ev);
  // phase 2: context map
  const MP = [V(-0.6, 0, 0), V(4.0, 0, 0), V(9.0, 0, 0)];
  const ctxs = MP.map((p, i) => { const s = i === 2 ? server(C.grey, 1.2, 1.8, 1.2) : service([C.teal, C.violet][i], { w: 1.4, h: 1.9 }); s.position.copy(p); g.add(s); return s; });
  const acl = gate(C.teal, 1.4, 2.0); at(acl, 6.6, 0, 0); acl.rotation.y = Math.PI / 2; g.add(acl);
  const a1 = arrow(C.glass, 0.05); a1.userData.set(V(0.4, 1.1, 0), V(3.0, 1.1, 0)); g.add(a1);
  const messy = packet2(C.red), clean = packet2(C.teal); g.add(messy, clean);
  return { group: g, update(u, lt) {
    const P1 = 1 - S(lt(3) - 0.5, lt(3), u), P2 = S(lt(3) - 0.1, lt(3) + 0.5, u);
    pop(ord, P1); pop(root, P1); pop(inv, P1 * S(lt(2), lt(2) + 0.5, u)); pop(invc, P1 * S(lt(2), lt(2) + 0.5, u));
    const add = S(lt(1) + 3.0, lt(1) + 3.6, u);
    lines.forEach((l, i) => pop(l, P1 * (i < 2 ? S(lt(1) + 0.4 + i * 0.3, lt(1) + 0.9 + i * 0.3, u) : add)));
    setOpacity(tx, P1 * win(lt(2) + 0.2, lt(3) - 0.4, u, 0.4));
    fly(ev, arc(V(2.0, 1.6, 0), V(6.4, 1.6, 0), 1.2), (u - lt(2) - 3.2) / 1.6, true);
    ctxs.forEach((s, i) => pop(s, P2 * S(lt(3) + i * 0.2, lt(3) + 0.5 + i * 0.2, u)));
    setOpacity(a1, P2 * S(lt(3) + 1.0, lt(3) + 1.6, u));
    pop(acl, S(lt(4) + 1.2, lt(4) + 1.8, u));
    const tm = lt(4) + 2.4, km = (u - tm) / 1.4, kc = (u - tm - 1.4) / 1.4;
    fly(messy, [V(8.6, 1.0, 0), V(6.6, 1.0, 0)], km); fly(clean, [V(6.6, 1.0, 0), V(4.6, 1.0, 0)], kc);
    camKeys(u, [[0, V(3.0, 7, 13.5), V(3.0, 1.0, 0)], [lt(3) - 0.3, V(4.0, 7.5, 15), V(4.0, 1.0, 0), 1.5]]);
    label("Order aggregate", V(0.6, 3.0, -1.2), "tag teal", S(lt(1), lt(1) + 0.6, u) * P1);
    label(add > 0.5 ? "lines 20 + 25 + 15 → total 60" : "lines 20 + 25 → total 45", V(0.6, -0.7, 1.8), "code teal", S(lt(1) + 0.8, lt(1) + 1.4, u) * P1);
    label("one transaction", V(0.6, 3.4, 1.4), "small amber", P1 * win(lt(2) + 0.4, lt(3) - 0.4, u, 0.4));
    label("Inventory aggregate", V(6.4, 2.6, -1.2), "tag amber", P1 * S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("OrderPlaced → reserve later", V(5.8, -0.6, 1.8), "code", P1 * win(lt(2) + 3.0, lt(3) - 0.3, u, 0.4));
    ["ordering", "billing", "legacy CRM"].forEach((n, i) => label(n, MP[i].clone().add(V(0, 2.5, 0)), "tag " + ["teal", "violet", "dim"][i], P2 * S(lt(3) + 0.3 + i * 0.2, lt(3) + 0.8 + i * 0.2, u)));
    label("customer / supplier", V(1.7, 1.9, 0), "small", P2 * S(lt(3) + 2.4, lt(3) + 3.0, u));
    label("or conformist: adopt their model as-is", V(1.7, -0.7, 1.8), "small amber", win(lt(3) + 4.2, lt(4) + 0.4, u, 0.4));
    label("anti-corruption layer", V(6.6, 2.7, 0), "tag teal", S(lt(4) + 1.4, lt(4) + 2.0, u));
    label("CRM Account (messy)", V(8.6, -0.5, 1.4), "small red", win(tm - 0.2, tm + 2.2, u, 0.3));
    label("→ Billing Payer", V(4.6, -0.5, 1.4), "small teal", S(tm + 2.4, tm + 2.9, u));
    keyTag("One transaction, one aggregate", S(lt(2) + 1.4, lt(2) + 2.2, u) * (1 - S(lt(4) + 1.0, lt(4) + 1.4, u)), "teal");
    keyTag("Translate at the border: ACL", S(lt(4) + 4.6, lt(4) + 5.4, u), "violet");
  } };
})();
function packet2(color) { return box(0.34, 0.24, 0.34, glow(color, 1.1), 0.05); }

lessonRun({
  course: "Microservices", n: 2, title: "Service boundaries", color: C.teal,
  takeaway: "Cut where the language changes, keep chatty modules together, one aggregate per transaction.",
  beats: [
    { t: "Cut by capability", scene: FILM[2] },
    { t: "Bounded contexts", scene: B2 },
    { t: "Finding the seams", scene: B3 },
    { t: "Aggregates, context maps", scene: B4 },
  ],
});
