// Re-takes the Claude side of the "ai" image: the chat screenshots (fixtures/ai/claude-<mode>.png, the
// phone view at 390×776, 3×) and the character Claude saved in that chat (fixtures/ai/character.json),
// which ai.mjs replays. Not part of `npm run shots`: it needs a real conversation in your Claude account.
//
//   node claude-chat.mjs open [--url <app>]   a separate Chrome window (its own profile): the app, loaded
//                                              with fixtures/roster.json, and claude.ai
//   node claude-chat.mjs capture               saves the screenshots and the character, then closes the
//                                              window and deletes its profile (it holds your Claude login)
//
// Between the two, in that window:
//   1. Connect the app tab to your deployed relay (claude.ai can't reach a local one) and log in to claude.ai.
//   2. Have the Codex Magica connector in Claude (Settings › Connectors), and send the request below in a
//      new chat. Approve the tool calls.
//   3. Use a short request, so the top of the conversation shows the request, the tool calls and the
//      start of the reply: the screenshots show the top. Claude's theme should follow the system.
//
// The app must be a build with the AI connection: the dev server (default http://localhost:3000/), or
// `npm run build && npm run preview` and --url.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

export const PROMPT = "Léptesd Yhendornt 2. szintre a Codex Magicában, és a KAP-ot költsd bárdképzettségekre. Utána röviden foglald össze, mit vettél.";

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(HERE, "fixtures/ai");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PROFILE = join(tmpdir(), "codex-magica-claude-chat");
const PORT = 9333;
const PHONE = { width: 390, height: 776, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const PHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const connect = () => puppeteer.connect({ browserURL: `http://127.0.0.1:${PORT}`, defaultViewport: null });

async function open() {
  mkdirSync(PROFILE, { recursive: true });
  spawn(CHROME, [`--user-data-dir=${PROFILE}`, `--remote-debugging-port=${PORT}`, "--no-first-run", "--no-default-browser-check", "--window-size=1300,950", "about:blank"], {
    detached: true,
    stdio: "ignore",
  }).unref();
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break;
    } catch {
      /* not yet */
    }
    if (i > 50) throw new Error("Chrome didn't start");
    await sleep(200);
  }
  const browser = await connect();
  const [app] = await browser.pages();
  await app.goto(arg("url") ?? "http://localhost:3000/", { waitUntil: "networkidle0" });
  await app.evaluate((roster) => {
    localStorage.setItem("magus.roster.v1", roster);
    localStorage.setItem("magus.creditsSeen.v1", "1");
  }, readFileSync(join(HERE, "fixtures/roster.json"), "utf8"));
  await app.reload({ waitUntil: "networkidle0" });
  const claude = await browser.newPage();
  await claude.goto("https://claude.ai/").catch(() => null);
  await app.bringToFront();
  browser.disconnect();
  console.log(`Chrome is open. Connect the app to your relay, log in to claude.ai, and send:\n\n  ${PROMPT}\n\nThen: node claude-chat.mjs capture`);
}

async function capture() {
  const browser = await connect();
  const pages = await browser.pages();
  const chat = pages.find((p) => p.url().includes("claude.ai/chat/"));
  const app = pages.find((p) => p.url().startsWith("http") && !p.url().includes("claude.ai"));
  if (!chat || !app) throw new Error("open a Claude chat and the app in the window from `open` first");
  mkdirSync(FIXTURES, { recursive: true });

  // the chat, as on a phone, from its top
  await chat.bringToFront();
  const cdp = await chat.createCDPSession();
  await cdp.send("Emulation.setUserAgentOverride", { userAgent: PHONE_UA });
  await chat.setViewport(PHONE);
  for (const mode of ["light", "dark"]) {
    await chat.emulateMediaFeatures([{ name: "prefers-color-scheme", value: mode }]);
    await chat.reload({ waitUntil: "networkidle2" }).catch(() => null);
    await sleep(4000);
    await chat.evaluate(() => {
      for (const el of document.querySelectorAll("*")) if (el.scrollHeight > el.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = 0;
      const down = [...document.querySelectorAll("button")].find((b) => /scroll/i.test(b.getAttribute("aria-label") ?? ""));
      if (down) down.style.visibility = "hidden"; // the floating "scroll to bottom" button
      const style = document.createElement("style");
      style.textContent = "*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}";
      document.head.append(style);
    });
    await sleep(1200);
    await chat.screenshot({ path: join(FIXTURES, `claude-${mode}.png`) });
    console.log(`saved claude-${mode}.png (page colour ${await chat.evaluate(() => getComputedStyle(document.body).backgroundColor)}: ai.mjs's CLAUDE_BG)`);
  }

  // the character Claude saved
  const roster = await app.evaluate(() => JSON.parse(localStorage.getItem("magus.roster.v1") ?? "[]"));
  const bard = roster.find((r) => r.id === "c_bard");
  if (!bard) throw new Error("the bard (c_bard) isn't in the app tab's roster");
  const { updatedAt: _u, syncVc: _v, ...record } = bard;
  writeFileSync(join(FIXTURES, "character.json"), JSON.stringify(record, null, 1) + "\n");
  console.log(`saved character.json (${record.name}, level ${record.levels.length})`);

  // the window's profile holds your claude.ai login: closed and deleted
  await browser.close();
  await sleep(1000);
  rmSync(PROFILE, { recursive: true, force: true });
  console.log("closed the window and deleted its profile");
}

const command = process.argv[2];
if (command === "open") await open();
else if (command === "capture") await capture();
else console.log("usage: node claude-chat.mjs open [--url <app>] | capture");
