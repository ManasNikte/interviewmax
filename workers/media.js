// InterviewMax media worker (Cloudflare Workers). Deployed as "interviewmax-media"; paste this file into the
// dashboard editor (Workers & Pages -> interviewmax-media -> Edit code) and Deploy after changing it.
//
//   GET /geo            approximate location of the caller (city, region, country, lat/lon rounded to ~10 km), used
//                       once when an account is created. No IP address is returned or stored.
//   GET /v/<lesson>.m3u8, /v/<lesson>.ts
//                       the encrypted lesson video (AES-128 HLS, from the GitHub release lessons-v4), only for a
//                       signed-in learner: Authorization: Bearer <Supabase access token>. Range requests pass through.
//   GET /k/<lesson>     the lesson's 16-byte decryption key, only for a signed-in learner. The key comes from the
//                       Supabase function video_key(), which checks the account, logs the request and rate-limits.
//
// Nothing secret lives here: Supabase signs access tokens with an ES256 key whose public half is below (and at
// <project>/auth/v1/.well-known/jwks.json); the publishable key is public by design.

const SUPABASE = "https://jcptyvztkmrpkwudajtf.supabase.co";
const PUBLISHABLE = "sb_publishable_xDUNZO-ixNVIazcBwsxajw_i-k_E9aY";
const RELEASE = "https://github.com/ManasNikte/interviewmax/releases/download/lessons-v4/";
const ORIGINS = ["https://manasnikte.github.io", "http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:8766"];
let JWKS = { keys: [{ alg: "ES256", crv: "P-256", ext: true, key_ops: ["verify"], kid: "7d1b9843-47ae-4c3e-898c-8a684d2aa66b", kty: "EC", use: "sig",
  x: "hTGFxSGkyYXrBE6x8xCYno2dAfCZYoL0eJCRQg2Xhiw", y: "rxWtCmBfbzphEdG8lDFTDrsrMHlUJWbuKMtKbnTumS4" }] };
const LESSON = /^[a-z0-9]{1,16}-\d{2}$/;

function cors(req) {
  const o = req.headers.get("Origin") || "";
  return ORIGINS.includes(o) ? { "Access-Control-Allow-Origin": o, "Vary": "Origin" } : {};
}
function reply(req, body, status = 200, extra = {}) {
  return new Response(body, { status, headers: { ...cors(req), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra } });
}
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

// verify a Supabase access token (ES256); returns its claims or null
async function verify(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.get("Authorization") || "");
  if (!m) return null;
  const [h, p, s] = m[1].split(".");
  if (!h || !p || !s) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64u(h)));
    if (head.alg !== "ES256") return null;
    let jwk = JWKS.keys.find((k) => k.kid === head.kid);
    if (!jwk) { JWKS = await (await fetch(SUPABASE + "/auth/v1/.well-known/jwks.json")).json(); jwk = JWKS.keys.find((k) => k.kid === head.kid); }
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64u(s), new TextEncoder().encode(h + "." + p));
    if (!ok) return null;
    const c = JSON.parse(new TextDecoder().decode(b64u(p)));
    const now = Date.now() / 1000;
    if (c.iss !== SUPABASE + "/auth/v1" || c.aud !== "authenticated" || c.role !== "authenticated" || !(c.exp > now) || !c.sub) return null;
    return c;
  } catch { return null; }
}

export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { ...cors(req), "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Range", "Access-Control-Max-Age": "86400" } });
    }
    if (req.method !== "GET") return reply(req, "method not allowed", 405);

    if (url.pathname === "/geo") {
      const cf = req.cf || {};
      const r1 = (x) => (x == null || x === "" ? null : Math.round(Number(x) * 10) / 10);
      return reply(req, JSON.stringify({ city: cf.city || null, region: cf.region || null, country: cf.country || null,
        lat: r1(cf.latitude), lon: r1(cf.longitude) }), 200, { "Content-Type": "application/json" });
    }

    let m = /^\/v\/([a-z0-9-]+)\.(m3u8|ts)$/.exec(url.pathname);
    if (m && LESSON.test(m[1])) {
      if (!(await verify(req))) return reply(req, "sign in to watch", 401);
      const range = req.headers.get("Range");
      const up = await fetch(RELEASE + m[1] + "." + m[2], { headers: range ? { Range: range } : {}, cf: { cacheEverything: true, cacheTtl: 86400 } });
      if (!up.ok && up.status !== 206) return reply(req, "not found", up.status === 404 ? 404 : 502);
      const h = { ...cors(req), "Content-Type": m[2] === "m3u8" ? "application/vnd.apple.mpegurl" : "video/mp2t", "Cache-Control": "private, no-store",
        "Access-Control-Expose-Headers": "Content-Range, Content-Length, Accept-Ranges", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
      for (const k of ["Content-Range", "Content-Length"]) if (up.headers.get(k)) h[k] = up.headers.get(k);
      return new Response(up.body, { status: up.status, headers: h });
    }

    m = /^\/k\/([a-z0-9-]+)$/.exec(url.pathname);
    if (m && LESSON.test(m[1])) {
      if (!(await verify(req))) return reply(req, "sign in to watch", 401);
      const r = await fetch(SUPABASE + "/rest/v1/rpc/video_key", { method: "POST",
        headers: { apikey: PUBLISHABLE, Authorization: req.headers.get("Authorization"), "Content-Type": "application/json" },
        body: JSON.stringify({ p_lesson: m[1] }) });
      if (!r.ok) return reply(req, r.status === 429 || r.status === 400 ? "too many video requests today" : "no key", r.status === 400 ? 429 : 403);
      const b64 = await r.json();
      if (typeof b64 !== "string") return reply(req, "no key", 404);
      return reply(req, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), 200, { "Content-Type": "application/octet-stream" });
    }
    return reply(req, "not found", 404);
  },
};
