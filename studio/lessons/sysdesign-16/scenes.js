// Lesson video sysdesign-16 · Proxies and API gateway. Beat 1 reuses the film's proxies scene; beats 2-4 cover what a
// reverse proxy does (vs a forward proxy), longest-prefix routing with stripping (the code problem), BFF, retries and HA.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, server } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, user, lbBox, hurt } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const pk = (g, color, s = 0.3) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), glow(color, 1.1)); p.visible = false; g.add(p); return p; };

// 2 · The reverse proxy's edge work; the forward proxy as its mirror; gateway concerns
const B2 = (() => {
  const g = new THREE.Group(); const CZ = [-2.2, 0, 2.2], SZ = [-2.6, 0, 2.6];
  const cl = CZ.map((z) => { const m = user(C.blue); m.position.set(-8.2, 0, z); g.add(m); return m; });
  const rp = lbBox(C.violet, 1.3); rp.position.set(-1.6, 0.58, 0); g.add(rp);
  const sv = SZ.map((z) => { const s = server(C.teal, 1, 1.6, 1); s.position.set(5.2, 0, z); g.add(s); return s; });
  const nv = server(C.teal, 1, 1.6, 1); nv.position.set(5.2, 0, 2.6); g.add(nv);
  const P = Array.from({ length: 6 }, () => pk(g, C.amber));
  // forward proxy: an office with its own proxy at the edge
  const off = new THREE.Group(); g.add(off);
  const pad = box(6.4, 0.08, 6.6, mat(0xe4e0d6, { r: 0.9 }), 0.04); pad.position.set(-5.6, -0.03, 0); off.add(pad);
  const fp = lbBox(C.amber, 0.9); fp.position.set(-2.8, 0.4, 0); off.add(fp);
  const FP = [0, 1, 2].map(() => pk(off, C.amber));
  const CL = (i) => V(-8.2, 1.1, CZ[i]), RP = V(-1.6, 1.3, 0), SV = (i) => V(4.6, 1.1, SZ[i]);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.0, 14, 13.5), V(-1.0, 0.6, 0.3)]], 0.4);
    const fw = win(lt(3) - 0.2, lt(4) - 0.2, u, 0.5), main = 1 - fw;
    [rp, ...sv, ...cl].forEach((o) => setOpacity(o, main));
    // traffic: HTTPS (amber) to the proxy, plain HTTP (teal) behind it
    P.forEach((p, i) => { const t = 0.6 + i * 0.75 + (i >= 3 ? lt(2) - 2.0 : 0);
      const r = legs(u, t, [[0.9, CL(i % 3), RP], [0.9, RP, SV((i + (u > lt(1) + 2.0 ? 1 : 0)) % 3)]]); place(p, main > 0.5 ? r : null);
      if (r) tint(p, r.i ? C.teal : C.amber); });
    // replace a server: S3 drained, a new one added
    const out = S(lt(1) + 0.6, lt(1) + 1.2, u), inn = S(lt(1) + 1.6, lt(1) + 2.2, u);
    pop(sv[2], 1 - out); pop(nv, inn); setOpacity(nv, main);
    fx("poof", V(5.2, 1.0, 2.6), u, lt(1) + 0.6, { size: 1.0 });                    // a server removed: nobody outside notices
    // forward proxy
    setOpacity(off, fw); off.visible = fw > 0.01;
    FP.forEach((p, i) => place(p, fw > 0.5 ? legs(u, lt(3) + 0.8 + i * 0.5, [[0.8, V(-7.2, 1.0, CZ[i]), V(-2.8, 1.0, 0)], [1.0, V(-2.8, 1.0, 0), V(3.0, 1.6, 0)]]) : null));
    // labels
    label("api.shop.com", V(-1.6, 2.2, 0), "tag violet", S(lt(0) + 1.4, lt(0) + 2.0, u) * main);
    label("one address", V(-1.6, 3.0, 0), "small", S(lt(0) + 2.4, lt(0) + 3.0, u) * main * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("hidden · replaceable", V(7.6, 0.6, 0), "tag teal", S(lt(1) + 1.8, lt(1) + 2.4, u) * main);
    const hl = main * (1 - S(lt(4) - 0.3, lt(4), u)); label("HTTPS", V(-5.2, 1.9, -1.0), "small amber", S(lt(2) + 0.4, lt(2) + 1.0, u) * hl); label("HTTP", V(1.8, 1.9, -1.0), "small teal", S(lt(2) + 1.4, lt(2) + 2.0, u) * hl);
    label("TLS ends here · balance · cache · compress", V(-1.6, 3.0, 0), "code violet", S(lt(2) + 1.0, lt(2) + 1.7, u) * main * (1 - S(lt(4), lt(4) + 0.4, u)));
    label("office", V(-5.6, -0.5, 3.6), "small", fw); label("forward proxy: acts for clients", V(-2.8, 2.0, 0), "tag amber", fw); label("internet", V(3.2, 2.4, 0), "small dim", fw);
    label("gateway: auth · rate limits · CORS · validation · logs", V(-1.0, 0.2, 4.2), "code teal", S(lt(4) + 0.4, lt(4) + 1.1, u));
    keyTag("Reverse proxy speaks for servers", S(lt(3) - 1.2, lt(3) - 0.4, u), "violet");
  } };
})();

// 3 · Longest-prefix routing, whole segments, stripping, 404
const B3 = (() => {
  const g = new THREE.Group(); const UZ = [-3.0, 0, 3.0], UN = ["api-svc", "user-svc", "web"];
  const gw = lbBox(C.violet, 1.3); gw.position.set(3.4, 0.58, 0); g.add(gw);
  const ups = UZ.map((z, i) => { const s = server(i === 2 ? C.amber : C.teal, 1, 1.5, 1); s.position.set(9.0, 0, z); g.add(s); return s; });
  const req = pk(g, C.amber, 0.36), fwd = pk(g, C.teal, 0.36);
  const IN = V(0.2, 1.4, 3.6), GW = V(3.4, 1.4, 0), UP = (i) => V(8.4, 1.2, UZ[i]);
  // [time, path, route index (-1 = 404), forwarded path]
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 14, 14), V(5.6, 0.6, 0.3)]], 0.4);
    const R = [[lt(2) + 0.2, "/api/users/42", 1, "/api/users/42"], [lt(3) + 0.3, "/api/orders", 0, "/orders"], [lt(3) + 3.0, "/apiary", 2, "/apiary"],
      [lt(4) + 0.3, "/api/orders/7", 0, "/orders/7"], [lt(4) + 3.6, "/api", 0, "/"], [lt(5) + 0.2, "/apiary", -1, "404"]];
    let cur = null; R.forEach((r) => { if (u >= r[0]) cur = r; });
    if (cur) {
      const [t, path, ri, out] = cur;
      const a = legs(u, t, [[1.0, IN, GW]]); place(req, a);
      const b = ri >= 0 ? legs(u, t + 1.2, [[1.1, GW, UP(ri)]]) : legs(u, t + 1.2, [[0.9, GW, IN]]); place(fwd, b); if (b) tint(fwd, ri >= 0 ? C.teal : C.red);
      label(path, (a ? a.p : GW).clone().add(V(0, 0.7, 0)), "code amber", win(t, t + 1.4, u, 0.2));
      if (b) label(out, b.p.clone().add(V(0, 0.7, 0)), "code " + (ri >= 0 ? "teal" : "red"), 1);
      ups.forEach((s, i) => tint(s.children[0], colLerp(0x1c2a35, C.teal, i === ri ? win(t + 2.1, t + 3.4, u, 0.2) * 0.6 : 0), 0.4));
      tint(gw, colLerp(C.violet, C.red, ri < 0 ? win(t + 1.0, t + 3.0, u, 0.3) : 0), 0.45);
    }
    fx("boom", GW, u, lt(5) + 1.2, { size: 0.9 });                                   // no route: rejected with 404
    // the routing table (top-left); "◀" marks the route that wins
    const mark = (i) => (cur && u > cur[0] + 0.8 && cur[2] === i ? "  ◀" : "");
    const noSlash = u > lt(5) - 0.3;
    const T = `prefix       upstream   strip\n/api       → api-svc    yes${mark(0)}\n/api/users → user-svc   no${mark(1)}` + (noSlash ? "" : `\n/          → web        no${mark(2)}`);
    panel(T, S(lt(1) - 0.3, lt(1) + 0.4, u), noSlash ? "amber" : "");
    UZ.forEach((z, i) => label(UN[i], V(10.6, 0.6, z), "small " + (i === 2 ? "amber" : "teal"), S(0.4, 1.0, u) * (i === 2 && noSlash ? 0.3 : 1)));
    label("gateway", V(3.4, -0.4, 1.4), "small violet", S(0.4, 1.0, u));
    label("longest prefix wins", V(3.4, 3.4, 0), "tag teal", win(lt(2) + 1.6, lt(3), u));
    label("/api + \"/\" … never /apiary", V(3.4, 3.4, 0), "tag violet", win(lt(3) + 2.0, lt(4), u));
    label("strip /api → /orders/7 · nothing left → \"/\"", V(3.4, 3.4, 0), "tag teal", win(lt(4) + 2.2, lt(5), u));
    label("no '/' route · no match → 404", V(3.4, -0.8, 2.6), "tag red", S(lt(5) + 1.4, lt(5) + 2.0, u));
    keyTag("Longest whole-segment prefix", S(lt(3) + 3.0, lt(3) + 3.8, u), "teal");
  } };
})();

// 4 · Backend for frontend; no business logic; retry only idempotent routes; run it redundantly
const B4 = (() => {
  const g = new THREE.Group(); const SZ = [-3.6, -1.8, 0, 1.8, 3.6];
  const ph = cell(C.blue, 0.6, 1.1, 0.12, 0.5); ph.position.set(-8.2, 1.0, 0); g.add(ph);
  const bff = lbBox(C.violet, 1.1); bff.position.set(1.2, 0.5, 0); g.add(bff);
  const bff2 = lbBox(C.violet, 1.1); bff2.position.set(1.2, 0.5, -2.6); g.add(bff2);
  const svs = SZ.map((z) => { const s = server(C.teal, 0.8, 1.2, 0.8); s.position.set(6.0, 0, z); g.add(s); return s; });
  const slow = box(4.0, 0.06, 7.6, mat(C.amber, { op: 0.12 }), 0.02); slow.position.set(-4.6, 0.02, 0); g.add(slow);
  const direct = SZ.map(() => pk(g, C.blue, 0.26)), fan = SZ.map(() => pk(g, C.violet, 0.24)), one = pk(g, C.blue, 0.32), back = pk(g, C.teal, 0.36);
  const rg = pk(g, C.teal), rp = pk(g, C.red);
  const PH = V(-8.2, 1.2, 0), BF = V(1.2, 1.2, 0), SV = (i) => V(5.6, 1.0, SZ[i]);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.0, 14.5, 13.5), V(-1.0, 0.4, 0.3)]], 0.4);
    // five slow trips from the phone, one at a time
    const t0 = lt(0) + 2.6;
    direct.forEach((p, i) => place(p, legs(u, t0 + i * 0.9, [[0.8, PH, SV(i)], [0.8, SV(i), PH]])));
    const showB = S(lt(1) + 1.6, lt(1) + 2.2, u); pop(bff, showB);
    const tb = lt(1) + 2.6;
    place(one, legs(u, tb, [[1.0, PH, BF]]));
    fan.forEach((p, i) => place(p, legs(u, tb + 1.0, [[0.5, BF, SV(i)], [0.5, SV(i), BF]])));
    place(back, legs(u, tb + 2.1, [[1.0, BF, PH]]));
    // retries: GET retried, POST /pay not
    const tr = lt(3) + 0.3;
    place(rg, legs(u, tr, [[0.8, BF, SV(1)], [0.3, SV(1)], [0.8, SV(1), BF], [0.8, BF, SV(1)]]));
    place(rp, legs(u, tr + 2.0, [[0.8, BF, SV(3)], [0.6, SV(3)], [0.8, SV(3), BF]]));
    // redundancy
    const t4 = lt(4) + 0.6; pop(bff2, S(t4, t4 + 0.5, u));
    fx("spawn", V(1.2, 0.8, -2.6), u, t4, { size: 1.1, pal: "teal" });               // a second gateway instance
    // labels
    label("phone", V(-8.2, -0.3, 1.0), "small", S(0.4, 1.0, u)); label("slow network", V(-4.6, -0.4, 4.2), "small amber", S(lt(0) + 2.0, lt(0) + 2.6, u));
    label("5 services", V(6.0, -0.4, 4.6), "small teal", S(0.4, 1.0, u));
    label("5 round trips ✗", V(-4.6, 2.8, 0), "tag red", win(t0 + 1.0, tb + 0.5, u));
    label("mobile BFF", V(1.2, -0.4, 1.3), "small violet", showB);
    label("1 round trip · shaped for the screen", V(-3.6, 2.8, 0), "tag teal", S(tb + 3.0, tb + 3.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("no business rules at the edge", V(1.2, 3.6, 0), "tag amber", win(lt(2) + 0.4, lt(3) + 0.2, u));
    label("GET · retried ✓", V(3.6, 2.4, -1.8), "small teal", S(tr + 1.0, tr + 1.4, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    label("POST /pay · no retry", V(3.6, 2.4, 1.8), "small red", S(tr + 3.0, tr + 3.4, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    label("health-checked instances · no single point of failure", V(1.2, 3.6, -1.2), "tag teal", S(t4 + 0.8, t4 + 1.5, u));
    keyTag("Aggregate per client · retry only GET", S(lt(3) + 3.4, lt(3) + 4.2, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 16, title: "Proxies and API gateway", color: C.violet,
  takeaway: "Route by the longest prefix, keep cross-cutting work at the edge, and never one gateway.",
  beats: [
    { t: "Forward vs reverse", scene: FILM[16] },
    { t: "Edge work", scene: B2 },
    { t: "Longest-prefix routing", scene: B3 },
    { t: "BFF, retries, redundancy", scene: B4 },
  ],
});
