// Takes the README screenshots (docs/assets/<name>-light.webp and -dark.webp) from a production build of
// the app, with the characters in fixtures/roster.json.
//
//   cd scripts/readme-shots && npm install && npm run shots
//
// Options:
//   --url <address>     use a running app (e.g. http://localhost:3000) instead of building one
//   --only a,b          only these images (hero, breakdown, spell, search, reader, creator, mobile)
//   --out <folder>      where the WebP files go (default: docs/assets)
//   --phone <style>     the phone frame for "mobile": modern (default), stacked or classic
//   CHROME=<path>       the Chrome to use (default: Google Chrome's usual place on macOS)
//
// Needs Google Chrome; nothing else outside this folder's own dependencies.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";
import { THEME, baseCss, cardFrame, phonesFrame, windowFrame, PHONE_STYLES } from "./frames.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const OUT = resolve(arg("out") ?? join(ROOT, "docs/assets"));
const ONLY = arg("only")?.split(",");
const PHONE = arg("phone") ?? "modern";
if (!PHONE_STYLES[PHONE]) throw new Error(`--phone: one of ${Object.keys(PHONE_STYLES).join(", ")}`);
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ROSTER = readFileSync(join(HERE, "fixtures/roster.json"), "utf8");
const MODES = ["light", "dark"];
const WEBP_QUALITY = 85;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const want = (name) => !ONLY || ONLY.includes(name);

// ── the app ───────────────────────────────────────────────────────────────────────────────────────
// A production build served by `vite preview`, unless --url names a running one.
async function startApp() {
  if (arg("url")) return { url: arg("url").replace(/\/?$/, "/"), stop: () => undefined };
  const outDir = mkdtempSync(join(tmpdir(), "cm-shots-dist-"));
  const run = (args) =>
    new Promise((ok, fail) => {
      const p = spawn("npx", ["vite", ...args], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
      p.on("exit", (code) => (code === 0 ? ok() : fail(new Error(`vite ${args[0]} failed (${code})`))));
    });
  console.log("building the app…");
  await run(["build", "--outDir", outDir, "--emptyOutDir"]);
  const port = 4317;
  const preview = spawn("npx", ["vite", "preview", "--outDir", outDir, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: ROOT, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* not yet */
    }
    if (i > 100) {
      preview.kill();
      throw new Error("vite preview didn't start");
    }
    await sleep(200);
  }
  return {
    url,
    stop: () => {
      preview.kill();
      rmSync(outDir, { recursive: true, force: true });
    },
  };
}

// ── driving the app ───────────────────────────────────────────────────────────────────────────────
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 2 };
const PHONE_VIEW = { width: 390, height: 776, deviceScaleFactor: 3, isMobile: true, hasTouch: true }; // the screen between the status bar and the gesture bar

// Fresh state: the fixture roster, a colour mode, the first-visit notice already seen.
async function open(page, url, mode) {
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.evaluate(
    (roster, mode) => {
      localStorage.clear();
      localStorage.setItem("magus.roster.v1", roster);
      localStorage.setItem("chakra-ui-color-mode", mode);
      localStorage.setItem("magus.creditsSeen.v1", "1");
    },
    ROSTER,
    mode
  );
  await page.reload({ waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  await sleep(600);
}

// Click the last visible element whose text (or aria-label) matches.
async function click(page, match, selector = "button,[role=button],a,tr") {
  const found = await page.evaluate(
    (src, flags, selector) => {
      const re = new RegExp(src, flags);
      const els = [...document.querySelectorAll(selector)].filter((e) => e.offsetParent !== null && (re.test(e.textContent.trim()) || re.test(e.getAttribute("aria-label") ?? "")));
      els.at(-1)?.click();
      return els.length > 0;
    },
    match.source,
    match.flags,
    selector
  );
  if (!found) throw new Error(`nothing to click: ${match}`);
  await sleep(900);
}

const openCharacter = (page, name) => click(page, new RegExp(`^${name}`));

// Each scene: how to get there, what to keep, and the frame. `clip`: the part of the viewport kept (CSS px).
const SCENES = [
  {
    name: "hero",
    view: DESKTOP,
    go: (p) => openCharacter(p, "Yhendorn Ularis"),
    frame: (src) => windowFrame(src, 1040),
  },
  {
    name: "breakdown",
    view: DESKTOP,
    go: async (p) => {
      await openCharacter(p, "Hrodgar Vasfogú");
      await click(p, /^TÉ\d+$/);
    },
    clip: { x: 360, y: 200, width: 700, height: 500 },
    frame: (src) => cardFrame(src, 560),
  },
  {
    name: "spell",
    view: DESKTOP,
    go: async (p) => {
      await click(p, /^Kompendium$/);
      await click(p, /^Tűzmágia$/);
      await click(p, /^Tűzgolyó/);
    },
    clip: { x: 370, y: 200, width: 700, height: 500 },
    frame: (src) => cardFrame(src, 560),
  },
  {
    name: "search",
    view: DESKTOP,
    go: async (p) => {
      await click(p, /^Kompendium$/);
      await p.keyboard.down("Meta");
      await p.keyboard.press("k");
      await p.keyboard.up("Meta");
      await sleep(500);
      await p.keyboard.type("sárkány", { delay: 30 });
      await sleep(900);
    },
    clip: { x: 370, y: 105, width: 700, height: 500 },
    frame: (src) => cardFrame(src, 560),
  },
  {
    name: "reader",
    view: DESKTOP,
    go: async (p) => {
      await click(p, /^Kompendium$/);
      await click(p, /^Tűzmágia$/);
      await click(p, /^Olvasónézet$/);
      await sleep(400);
    },
    clip: { x: 420, y: 60, width: 840, height: 600 },
    frame: (src) => cardFrame(src, 560),
  },
  {
    name: "creator",
    view: { width: 1240, height: 1000, deviceScaleFactor: 2 },
    go: async (p) => {
      await openCharacter(p, "Ardin Teodor");
      await click(p, /^Szerkesztés$/);
      await p.mouse.move(5, 995); // no hover highlight
      await sleep(300);
    },
    frame: (src) => windowFrame(src, 1040),
  },
];

// ── frames → WebP ─────────────────────────────────────────────────────────────────────────────────
async function compose(browser, work, name, mode, html, extraCss = "") {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 });
  writeFileSync(join(work, "frame.html"), `<!doctype html><html><head><meta charset=utf-8><style>${baseCss(THEME[mode])}\n${extraCss}</style></head><body>${html}</body></html>`);
  await page.goto(pathToFileURL(join(work, "frame.html")).href, { waitUntil: "load" });
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const body = await page.$("body");
  const file = join(OUT, `${name}-${mode}.webp`);
  await body.screenshot({ path: file, type: "webp", quality: WEBP_QUALITY, omitBackground: true });
  await page.close();
  console.log("wrote", file);
}

// ── run ───────────────────────────────────────────────────────────────────────────────────────────
const app = await startApp();
const work = mkdtempSync(join(tmpdir(), "cm-shots-"));
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  args: ["--force-color-profile=srgb", "--font-render-hinting=none", "--hide-scrollbars", "--allow-file-access-from-files"],
});
const errors = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  for (const mode of MODES) {
    for (const s of SCENES.filter((x) => want(x.name))) {
      await page.setViewport(s.view);
      await open(page, app.url, mode);
      await s.go(page);
      const png = join(work, `${s.name}-${mode}.png`);
      await page.screenshot({ path: png, ...(s.clip ? { clip: s.clip } : {}) });
      await compose(browser, work, s.name, mode, s.frame(png));
    }
    if (want("mobile")) {
      await page.setViewport(PHONE_VIEW);
      await open(page, app.url, mode);
      await openCharacter(page, "Yhendorn Ularis");
      const shots = [];
      for (const i of [1, 2, 3]) {
        if (i > 1) await click(page, new RegExp(`^${i}\\. oldal$`));
        const png = join(work, `mobile${i}-${mode}.png`);
        await page.screenshot({ path: png });
        shots.push({ src: png, statusBg: await page.evaluate(() => getComputedStyle(document.body).backgroundColor) });
      }
      const { css, body } = phonesFrame(THEME[mode], PHONE, shots);
      await compose(browser, work, "mobile", mode, body, css);
    }
  }
} finally {
  await browser.close();
  app.stop();
  rmSync(work, { recursive: true, force: true });
}
if (errors.length) {
  console.error("page errors:", errors);
  process.exit(1);
}
