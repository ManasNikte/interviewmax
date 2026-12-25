// Site configuration. Nothing in here is secret.

// ---------- accounts (optional) ----------
// Fill these two values from your Supabase project: Dashboard -> Project settings -> API -> "Project URL" and the
// "anon public" key. The anon key is meant to be public: row-level security in docs/supabase.sql keeps every
// learner's rows private. NEVER put the service_role key here (or anywhere in this repo).
// Empty: the app runs fully offline with local profiles ("Who's learning?") saved in this browser only.
// Filled: the app opens on a sign-in screen and each account's progress is saved to its own rows.
export const SUPABASE_URL = "https://jcptyvztkmrpkwudajtf.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_xDUNZO-ixNVIazcBwsxajw_i-k_E9aY";

// ---------- bot check (optional) ----------
// Cloudflare Turnstile site key (public by design). Its secret key goes only into Supabase: Authentication ->
// Attack Protection -> Enable Captcha protection -> Turnstile. Empty: no bot check (and it must then be off in Supabase).
export const TURNSTILE_SITE_KEY = "0x4AAAAAAG_-7LveRrlOO0nG";

// ---------- lesson videos ----------
// One video per lesson. On the live site every video is AES-128 encrypted HLS (GitHub release lessons-v4), streamed
// only to signed-in learners through the media worker (workers/media.js), which also hands out each lesson's key after
// Supabase checks the account. Local development (localhost / 127.0.0.1) plays the plain copies that
// tools/build_catalog.py puts in videos/lessons/ (never in git, never published).
export const MEDIA_BASE = "https://interviewmax-media.manas-nikte.workers.dev";
const host = typeof location === "undefined" ? "" : location.hostname;
export const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(host);
export const VIDEO_BASE = "videos/lessons/";
