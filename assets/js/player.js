// The course film player, used by a lesson's Watch step and by a course's full-film page.
// The learner can seek anywhere in the whole film: nothing here ever clamps or undoes a seek.
// - opens at `startAt` once (a lesson opens at its scene start + 0.6 s)
// - the scrubber shows chapter ticks for every lesson and, in a lesson, that lesson's scene as a range
// - "pause at the end of each lesson" (a saved setting) pauses once when playback runs across the scene end
//   during normal playback (never after a seek past it); play or "Keep watching" continues into the next scene
// - watched credit: 80% of a scene's seconds actually played (seeks never count)
import { esc, icon, fmtTime } from "./ui.js";
import { state, save } from "./store.js";

const SPEEDS = [1, 1.25, 1.5, 2];
export function chapterAt(c, t) {
  const ls = c.lessons || [];
  const l = ls.find((x) => t >= x.start && t < x.end);
  if (l) return { lesson: l, label: `Lesson ${l.n}, ${l.title}` };
  if (c.film?.recap && t >= c.film.recap.start) return { lesson: null, label: "Recap" };
  return { lesson: null, label: "Introduction" };
}

// opts: { lesson, startAt, overlay (html for the end-of-scene panel), onWatched(lessonId), onChapter(ch), onTime(t) }
export function filmPlayer(c, opts = {}) {
  const l = opts.lesson || null;
  const D = c.film?.duration || 1;
  const pc = (t) => `${Math.max(0, Math.min(100, (t / D) * 100)).toFixed(3)}%`;
  const ticks = (c.lessons || []).map((x) => `<i class="tick${l && x.id === l.id ? " this" : ""}" style="left:${pc(x.start)}"></i>`).join("");
  const scene = l ? `<i class="scene" style="left:${pc(l.start)};width:${(((l.end - l.start) / D) * 100).toFixed(3)}%"></i>` : "";
  const html = `
  <div class="theatre" style="--cc:${c.color}">
    <div class="player">
      <video playsinline preload="metadata" poster="${esc(l ? l.poster : c.lessons?.[0]?.poster || "")}" src="${esc(c.film.src)}"></video>
      <button type="button" class="big-play" aria-label="Play">${icon("play")}</button>
      ${opts.overlay ? `<div class="over" hidden>${opts.overlay}</div>` : ""}
    </div>
    <div class="pctl" role="group" aria-label="Film controls">
      <button type="button" class="pbtn" data-p="play" aria-label="Play">${icon("play")}</button>
      <span class="ptime tnum"><span data-p="cur">0:00</span> / ${fmtTime(D)}</span>
      <div class="scrub">
        <div class="track">${ticks}${scene}<i class="fill"></i><i class="ph"><b></b></i></div>
        <input type="range" min="0" max="${D.toFixed(1)}" step="0.1" value="0" aria-label="Seek in the film" data-p="seek">
        <span class="tip" hidden></span>
      </div>
      <button type="button" class="pbtn speed tnum" data-p="speed" aria-label="Playback speed">1×</button>
      <button type="button" class="pbtn" data-p="mute" aria-label="Mute">${icon("volume")}</button>
      <button type="button" class="pbtn" data-p="fs" aria-label="Full screen">${icon("expand")}</button>
    </div>
    <div class="pinfo">
      <span class="now" aria-live="polite" data-p="now"></span>
      <span class="spacer"></span>
      ${l ? `<button type="button" class="btn small on-media" data-p="back" hidden>Back to this lesson</button>` : ""}
      <label class="ptoggle"><input type="checkbox" data-p="pause" ${state().profile.pauseAtEnd ? "checked" : ""}><span>Pause at the end of each lesson</span></label>
    </div>
  </div>`;

  function mount(root) {
    const wrap = root.querySelector(".theatre"), v = wrap.querySelector("video"), over = wrap.querySelector(".over");
    const q = (k) => wrap.querySelector(`[data-p="${k}"]`);
    const seek = q("seek"), fill = wrap.querySelector(".fill"), ph = wrap.querySelector(".ph"), cur = q("cur"), now = q("now"), back = q("back"), tip = wrap.querySelector(".tip");
    const seen = {};                    // lesson id → set of whole seconds played inside its scene
    let lastT = null, started = false, pausedHere = false, scrubbing = false, lastCh = null;
    const draw = (t) => {
      const k = Math.max(0, Math.min(1, t / D));
      fill.style.transform = `scaleX(${k})`; ph.style.transform = `translateX(${(k * 100).toFixed(3)}%)`;
      if (!scrubbing) seek.value = t.toFixed(1);
      seek.setAttribute("aria-valuetext", `${fmtTime(t)} of ${fmtTime(D)}`);
      cur.textContent = fmtTime(t);
      const ch = chapterAt(c, t);
      const inScene = l && t >= l.start - 0.5 && t < l.end;
      now.textContent = l ? (inScene ? `Lesson ${l.n}, ${l.title}` : `Now playing: ${ch.label}`) : ch.label;
      if (back) back.hidden = !!inScene;
      if (ch.label !== lastCh) { lastCh = ch.label; opts.onChapter?.(ch); }
    };
    const setPlayIcon = () => {
      const b = q("play"); b.innerHTML = icon(v.paused ? "play" : "pause"); b.setAttribute("aria-label", v.paused ? "Play" : "Pause");
      wrap.querySelector(".big-play").hidden = !v.paused || (over && !over.hidden);
      wrap.classList.toggle("playing", !v.paused);
    };
    const toggle = () => { if (v.paused) { if (over) over.hidden = true; v.play().catch(() => {}); } else v.pause(); };
    const jump = (t) => { v.currentTime = Math.max(0, Math.min(D - 0.05, t)); };

    // the last moments before the scene end are watched frame by frame, so the pause lands on the scene's last frame
    let endRaf = 0;
    const endPause = () => {
      pausedHere = true; v.pause();
      if (over) { over.hidden = false; setPlayIcon(); over.querySelector("button, a")?.focus({ preventScroll: true }); }
    };
    function watchEnd() {
      endRaf = 0;
      if (v.paused || v.seeking || pausedHere || lastT === null || !state().profile.pauseAtEnd) return;
      const t = v.currentTime;
      if (t >= l.end - 0.05 && t - l.end < 1) return endPause();
      if (t < l.end) endRaf = requestAnimationFrame(watchEnd);
    }
    v.addEventListener("loadedmetadata", () => { if (!started) { started = true; if (opts.startAt > 0) v.currentTime = opts.startAt; } draw(v.currentTime); });
    v.addEventListener("seeking", () => { lastT = null; cancelAnimationFrame(endRaf); endRaf = 0; draw(v.currentTime); });
    v.addEventListener("seeked", () => { lastT = v.currentTime; if (l && v.currentTime < l.end - 0.5) pausedHere = false; draw(v.currentTime); });
    v.addEventListener("play", () => { if (over) over.hidden = true; setPlayIcon(); });
    v.addEventListener("pause", () => { setPlayIcon(); opts.onTime?.(v.currentTime, true); });
    v.addEventListener("ratechange", () => { q("speed").textContent = `${v.playbackRate}×`; });
    v.addEventListener("volumechange", () => { const b = q("mute"); b.innerHTML = icon(v.muted ? "mute" : "volume"); b.setAttribute("aria-label", v.muted ? "Unmute" : "Mute"); });
    v.addEventListener("timeupdate", () => {
      const t = v.currentTime;
      draw(t);
      // only continuous playback counts: no seek in flight and a small step since the last update
      const continuous = lastT !== null && !v.seeking && t >= lastT && t - lastT < 1.5 * Math.max(1, v.playbackRate);
      if (continuous && !v.paused) {
        const ch = chapterAt(c, t).lesson;
        if (ch) {
          (seen[ch.id] ||= new Set()).add(Math.floor(t - ch.start));
          if (seen[ch.id].size >= (ch.end - ch.start) * 0.8 && !seen[ch.id].credited) { seen[ch.id].credited = true; opts.onWatched?.(ch.id); }
        }
        if (l && !pausedHere && state().profile.pauseAtEnd && lastT < l.end - 0.05 && t >= l.end - 0.05) endPause();
        else if (l && !pausedHere && !endRaf && t >= l.end - 1.5 && t < l.end - 0.05) endRaf = requestAnimationFrame(watchEnd);
      }
      if (!v.seeking) lastT = t;
      opts.onTime?.(t, false);
    });
    v.addEventListener("click", toggle);
    wrap.querySelector(".big-play").addEventListener("click", toggle);
    q("play").addEventListener("click", toggle);
    q("speed").addEventListener("click", () => { v.playbackRate = SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length]; });
    q("mute").addEventListener("click", () => { v.muted = !v.muted; });
    q("fs").addEventListener("click", () => { document.fullscreenElement ? document.exitFullscreen() : wrap.requestFullscreen?.().catch(() => {}); });
    q("pause").addEventListener("change", (e) => { state().profile.pauseAtEnd = e.target.checked; save(); });
    back?.addEventListener("click", () => { pausedHere = false; jump(l.start + 0.6); });
    // scrubber: the range input does the work (drag, click, keyboard, screen readers)
    seek.addEventListener("input", () => { scrubbing = true; const t = +seek.value; jump(t); draw(t); });
    seek.addEventListener("change", () => { scrubbing = false; });
    const scrub = wrap.querySelector(".scrub");
    scrub.addEventListener("pointermove", (e) => {
      const r = scrub.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), t = k * D;
      tip.hidden = false; tip.textContent = `${fmtTime(t)}  ${chapterAt(c, t).label}`; tip.style.transform = `translateX(calc(${(k * r.width).toFixed(0)}px - 50%))`;
    });
    scrub.addEventListener("pointerleave", () => { tip.hidden = true; });
    // keys while the player has focus: space/K play-pause, ←/→ 5 s, J/L 10 s, F full screen, M mute
    wrap.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input[type=checkbox], a, .over button")) return;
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
    setPlayIcon();
    return {
      video: v, wrap,
      seekTo: (t, play) => { pausedHere = false; if (over) over.hidden = true; jump(t); if (play) v.play().catch(() => {}); },
      rewatch: () => { pausedHere = false; if (over) over.hidden = true; jump(l.start + 0.6); v.play().catch(() => {}); },
      keepWatching: () => { if (over) over.hidden = true; v.play().catch(() => {}); },
      resetSeen: (id) => { delete seen[id]; },
      destroy: () => { cancelAnimationFrame(endRaf); v.pause(); document.removeEventListener("fullscreenchange", onFs); if (document.fullscreenElement === wrap) document.exitFullscreen().catch(() => {}); },
    };
  }
  return { html, mount };
}
