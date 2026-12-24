// The lesson video player: one lesson's own video (2.5 to 3 minutes), used by a lesson's Watch step and by a course's
// Play all page.
// - free seeking: nothing here ever clamps or undoes a seek
// - chapter ticks on the scrubber for the beats (Intro, beat 1..k, Recap), the current chapter shown under the video
// - resumes where this learner stopped in this lesson (state().pos), starts over once the video has ended
// - "watched" is credited once 80% of the video's seconds have actually played (seeks never count); the seconds
//   played are kept per lesson (state().seen), so watching in two sittings counts too
// - the source is VIDEO_BASE (config.js); a local copy that is missing falls back to the GitHub release
import { esc, icon, fmtTime } from "./ui.js";
import { state, save, mergeRanges } from "./store.js";
import { VIDEO_BASE, RELEASE_VIDEO_BASE } from "./config.js";

const SPEEDS = [1, 1.25, 1.5, 2];
export const WATCHED_SHARE = 0.8;
export const hasVideo = (l) => !!(l && l.video && l.duration > 0);
export const videoSources = (l) => (hasVideo(l) ? [...new Set([VIDEO_BASE + l.video, RELEASE_VIDEO_BASE + l.video])] : []);
export function chapterAt(l, t) {
  const ch = l.chapters || []; let i = 0;
  ch.forEach((c, k) => { if (t >= c.t - 0.05) i = k; });
  return ch.length ? { i, ...ch[i] } : { i: 0, t: 0, title: l.title };
}
const toRanges = (set) => { const s = [...set].sort((a, b) => a - b), out = []; for (const x of s) { const r = out[out.length - 1]; if (r && x === r[1]) r[1]++; else out.push([x, x + 1]); } return out; };

// opts: { color, startAt (overrides the resume point), autoplay, overlay (html shown when the video ends),
//         onWatched(lessonId), onEnded(), onChapter(ch) }
export function lessonPlayer(l, opts = {}) {
  let D = l.duration || 1;
  const pc = (t) => `${Math.max(0, Math.min(100, (t / D) * 100)).toFixed(3)}%`;
  const ticks = () => (l.chapters || []).slice(1).map((c) => `<i class="tick" style="left:${pc(c.t)}" title="${esc(c.title)}"></i>`).join("");
  const html = `
  <div class="theatre" style="--cc:${opts.color || "var(--accent)"}">
    <div class="player">
      <video playsinline preload="metadata" poster="${esc(l.poster || "")}"></video>
      <button type="button" class="big-play" aria-label="Play">${icon("play")}</button>
      <div class="over" hidden>${opts.overlay || ""}</div>
      <div class="over err" hidden><div class="over-in"><p class="over-h">This video didn't load</p><p class="over-s">Check your connection and try again.</p><button type="button" class="btn on-media" data-p="retry">Try again</button></div></div>
    </div>
    <div class="pctl" role="group" aria-label="Video controls">
      <button type="button" class="pbtn" data-p="play" aria-label="Play">${icon("play")}</button>
      <span class="ptime tnum"><span data-p="cur">0:00</span> / <span data-p="dur">${fmtTime(D)}</span></span>
      <div class="scrub">
        <div class="track"><span data-p="ticks">${ticks()}</span><i class="fill"></i><i class="ph"><b></b></i></div>
        <input type="range" min="0" max="${D.toFixed(1)}" step="0.1" value="0" aria-label="Seek in the video" data-p="seek">
        <span class="tip" hidden></span>
      </div>
      <button type="button" class="pbtn speed tnum" data-p="speed" aria-label="Playback speed">1×</button>
      <button type="button" class="pbtn" data-p="mute" aria-label="Mute">${icon("volume")}</button>
      <button type="button" class="pbtn" data-p="fs" aria-label="Full screen">${icon("expand")}</button>
    </div>
    <div class="pinfo">
      <span class="now" aria-live="polite" data-p="now"></span>
      <span class="spacer"></span>
      <button type="button" class="btn small on-media" data-p="over" hidden>Start over</button>
    </div>
  </div>`;

  function mount(root) {
    const wrap = root.querySelector(".theatre"), v = wrap.querySelector("video");
    const over = wrap.querySelector(".over:not(.err)"), errBox = wrap.querySelector(".over.err");
    const q = (k) => wrap.querySelector(`[data-p="${k}"]`);
    const seek = q("seek"), fill = wrap.querySelector(".fill"), ph = wrap.querySelector(".ph"), cur = q("cur"), now = q("now"), tip = wrap.querySelector(".tip"), again = q("over");
    const S = state();
    const seen = new Set();
    for (const [a, b] of S.seen[l.id] || []) for (let x = a; x < b; x++) seen.add(x);
    let credited = false, lastT = null, scrubbing = false, lastCh = -1, srcI = 0, lastSaved = 0, dirty = false, destroyed = false;
    const srcs = videoSources(l);
    const resume = +S.pos[l.id] || 0;
    const startAt = opts.startAt ?? (resume > 3 && resume < D - 5 ? resume : 0);

    const persist = (force) => {
      if (destroyed || !started) return;   // after destroy the element is emptied; before metadata there is no position
      const t = Math.round(v.currentTime * 10) / 10;
      if (!force && !dirty && Math.abs(t - (S.pos[l.id] || 0)) < 5) return;
      if (state() !== S) return;       // the learner changed (switched profile): never write into their record
      S.pos[l.id] = v.ended || t > D - 3 ? 0 : t;
      if (seen.size) S.seen[l.id] = mergeRanges(toRanges(seen));
      dirty = false; lastSaved = Date.now(); save();
    };
    const draw = (t) => {
      const k = Math.max(0, Math.min(1, t / D));
      fill.style.transform = `scaleX(${k})`; ph.style.transform = `translateX(${(k * 100).toFixed(3)}%)`;
      if (!scrubbing) seek.value = t.toFixed(1);
      seek.setAttribute("aria-valuetext", `${fmtTime(t)} of ${fmtTime(D)}`);
      cur.textContent = fmtTime(t);
      const ch = chapterAt(l, t), n = (l.chapters || []).length;
      if (ch.i !== lastCh) { lastCh = ch.i; now.textContent = n ? `Chapter ${ch.i + 1} of ${n}: ${ch.title}` : ""; opts.onChapter?.(ch); }
    };
    const setPlayIcon = () => {
      const b = q("play"); b.innerHTML = icon(v.paused ? "play" : "pause"); b.setAttribute("aria-label", v.paused ? "Play" : "Pause");
      wrap.querySelector(".big-play").hidden = !v.paused || !over.hidden || !errBox.hidden;
      wrap.classList.toggle("playing", !v.paused);
    };
    const play = () => { over.hidden = true; errBox.hidden = true; v.play().catch(() => setPlayIcon()); };
    const toggle = () => { if (v.paused) play(); else v.pause(); };
    const jump = (t) => { over.hidden = true; v.currentTime = Math.max(0, Math.min(D - 0.05, t)); };

    const load = () => { v.src = srcs[srcI]; v.load(); };
    v.addEventListener("error", () => {
      if (destroyed) return;
      if (srcI + 1 < srcs.length) { srcI++; load(); return; }     // a missing local copy: try the release
      errBox.hidden = false; setPlayIcon();
    });
    q("retry").addEventListener("click", () => { srcI = 0; errBox.hidden = true; load(); });
    let started = false;
    v.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(v.duration) && v.duration > 1 && Math.abs(v.duration - D) > 0.5) {
        D = v.duration; seek.max = D.toFixed(1); q("dur").textContent = fmtTime(D); q("ticks").innerHTML = ticks();
      }
      if (!started) { started = true; if (startAt > 0) v.currentTime = startAt; if (opts.autoplay) play(); }
      again.hidden = !(startAt > 0);
      draw(v.currentTime);
    });
    v.addEventListener("seeking", () => { lastT = null; draw(v.currentTime); });
    v.addEventListener("seeked", () => { lastT = v.currentTime; dirty = true; draw(v.currentTime); });
    v.addEventListener("play", () => { over.hidden = true; setPlayIcon(); });
    v.addEventListener("pause", () => { setPlayIcon(); persist(true); });
    v.addEventListener("ended", () => {
      persist(true);
      if (opts.overlay) { over.hidden = false; over.querySelector("button, a")?.focus({ preventScroll: true }); }
      setPlayIcon(); opts.onEnded?.();
    });
    v.addEventListener("ratechange", () => { q("speed").textContent = `${v.playbackRate}×`; });
    v.addEventListener("volumechange", () => { const b = q("mute"); b.innerHTML = icon(v.muted ? "mute" : "volume"); b.setAttribute("aria-label", v.muted ? "Unmute" : "Mute"); });
    v.addEventListener("timeupdate", () => {
      const t = v.currentTime;
      draw(t);
      // only continuous playback counts: no seek in flight and a small step since the last update
      const continuous = lastT !== null && !v.seeking && t >= lastT && t - lastT < 1.5 * Math.max(1, v.playbackRate);
      if (continuous && !v.paused) {
        const a = Math.floor(lastT), b = Math.floor(t);
        for (let x = a; x <= b; x++) if (!seen.has(x)) { seen.add(x); dirty = true; }
        if (!credited && seen.size >= Math.floor(D * WATCHED_SHARE)) { credited = true; persist(true); opts.onWatched?.(l.id); }
      }
      if (!v.seeking) lastT = t;
      if (Date.now() - lastSaved > 5000) persist(false);
    });
    v.addEventListener("click", toggle);
    wrap.querySelector(".big-play").addEventListener("click", toggle);
    q("play").addEventListener("click", toggle);
    q("speed").addEventListener("click", () => { v.playbackRate = SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length]; });
    q("mute").addEventListener("click", () => { v.muted = !v.muted; });
    q("fs").addEventListener("click", () => { document.fullscreenElement ? document.exitFullscreen() : wrap.requestFullscreen?.().catch(() => {}); });
    again.addEventListener("click", () => { again.hidden = true; jump(0); play(); });
    // scrubber: the range input does the work (drag, click, keyboard, screen readers)
    seek.addEventListener("input", () => { scrubbing = true; const t = +seek.value; jump(t); draw(t); });
    seek.addEventListener("change", () => { scrubbing = false; });
    const scrub = wrap.querySelector(".scrub");
    scrub.addEventListener("pointermove", (e) => {
      const r = scrub.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), t = k * D;
      tip.hidden = false; tip.textContent = `${fmtTime(t)}  ${chapterAt(l, t).title}`; tip.style.transform = `translateX(calc(${(k * r.width).toFixed(0)}px - 50%))`;
    });
    scrub.addEventListener("pointerleave", () => { tip.hidden = true; });
    // keys while the player has focus: space/K play-pause, ←/→ 5 s, J/L 10 s, F full screen, M mute
    wrap.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("a, .over button")) return;
      const k = e.key.toLowerCase(); let done = true;
      if (k === " " || k === "k") { if (e.target.closest("button") && k === " ") return; toggle(); }
      else if (k === "arrowleft") jump(v.currentTime - 5); else if (k === "arrowright") jump(v.currentTime + 5);
      else if (k === "j") jump(v.currentTime - 10); else if (k === "l") jump(v.currentTime + 10);
      else if (k === "f") q("fs").click(); else if (k === "m") v.muted = !v.muted;
      else done = false;
      if (done) { e.preventDefault(); e.stopPropagation(); }
    });
    const onFs = () => wrap.classList.toggle("fs", document.fullscreenElement === wrap);
    document.addEventListener("fullscreenchange", onFs);
    const onHide = () => { if (document.visibilityState === "hidden") persist(true); };
    document.addEventListener("visibilitychange", onHide);
    setPlayIcon(); draw(startAt);
    if (srcs.length) load();
    return {
      video: v, wrap,
      seekTo: (t, andPlay) => { jump(t); if (andPlay) play(); },
      play, rewatch: () => { jump(0); play(); },
      resetSeen: () => { seen.clear(); credited = false; delete S.seen[l.id]; save(); },
      destroy: () => {
        persist(true); destroyed = true; v.pause();
        document.removeEventListener("fullscreenchange", onFs); document.removeEventListener("visibilitychange", onHide);
        if (document.fullscreenElement === wrap) document.exitFullscreen().catch(() => {});
        v.removeAttribute("src"); v.load();
      },
    };
  }
  return { html, mount };
}
