// node render.js <film-dir> preview t1 t2 ...          JPEG stills at those times (seconds) into <film-dir>/stills
// node render.js <film-dir> chunk <from> <to> <out.mp4>   frames [from, to) at 30 fps, piped straight into ffmpeg
const puppeteer = require("../node_modules/puppeteer-core");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const FPS = +(process.env.FPS || 60);
const FFMPEG = process.env.FFMPEG;
const [dirArg, mode, ...args] = process.argv.slice(2);
const DIR = path.resolve(dirArg);

(async () => {
  const browser = await puppeteer.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, protocolTimeout: 600000,
    args: ["--allow-file-access-from-files", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
           "--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  page.on("console", (m) => { if (m.type() === "error") console.error("page:", m.text()); });
  page.on("pageerror", (e) => console.error("pageerror:", e.message));
  await page.goto("file://" + path.join(DIR, "film.html"));
  await page.waitForFunction("window.FILM_READY === true", { timeout: 60000 });
  const tl = JSON.parse(fs.readFileSync(path.join(DIR, "timeline.json"), "utf8"));
  console.error("init", JSON.stringify(await page.evaluate((t) => window.FILM.init(t), tl)));
  const cdp = await page.target().createCDPSession();
  const shot = async () => Buffer.from((await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92 })).data, "base64");

  if (mode === "preview") {
    const dir = path.join(DIR, "stills"); fs.mkdirSync(dir, { recursive: true });
    for (const t of args) {
      await page.evaluate((x) => window.FILM.renderAt(x), +t);
      fs.writeFileSync(path.join(dir, `t${(+t).toFixed(2).padStart(7, "0")}.jpg`), await shot());
      console.error("still", t);
    }
  } else if (mode === "chunk") {
    const [from, to, out] = [+args[0], +args[1], args[2]];
    const ff = spawn(FFMPEG, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
      "-vf", "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
      "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-tune", "animation", "-threads", "4", "-x264-params", "rc-lookahead=15:sync-lookahead=0", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", out], { stdio: ["pipe", "inherit", "inherit"] });
    const t0 = Date.now();
    for (let f = from; f < to; f++) {
      await page.evaluate((x) => window.FILM.renderAt(x), f / FPS);
      const buf = await shot();
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if ((f - from) % 300 === 0) console.error(`frame ${f} (${((f - from) / ((Date.now() - t0) / 1000 + 1e-9)).toFixed(1)} fps)`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    fs.writeFileSync(out + ".done", "ok");
  }
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
