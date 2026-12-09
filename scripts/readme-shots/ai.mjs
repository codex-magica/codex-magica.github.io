// The images that show the AI at work:
// - "hero": the bard's sheet on a computer right after Claude levelled it up (the AI chip connected; its
//   notice closed, so the picture stays clean)
// - "ai": Claude's chat on one phone, and on the other the character list, with the character it just
//   levelled up, the app's "Claude módosította" notice and the AI chip connected
//
// The chat is a real screenshot of claude.ai (fixtures/ai/claude-<mode>.png: the phone view, 390×776 at
// 3×); the sheet is taken here. The app is connected to a throwaway local relay (`tabwire-relay dev`, with
// its own home folder), and the save Claude made in that conversation (fixtures/ai/character.json) is
// replayed through the app's own tool, as an AI call from "Claude". It runs on the Vite dev server, the
// only build in which a script can reach the app's Tabwire instance.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { windowFrame } from "./frames.mjs";

const RELAY_PORT = 8797;
const APP_PORT = 4319;
// claude.ai's page colour behind the phone's status bar, in the fixtures' two modes
const CLAUDE_BG = { light: "rgb(255, 255, 255)", dark: "rgb(25, 25, 25)" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(url, what) {
  for (let i = 0; i < 300; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not yet */
    }
    await sleep(200);
  }
  throw new Error(`${what} didn't start`);
}

// The relay and the dev server, for the whole run.
export async function startAi({ root, here }) {
  const home = mkdtempSync(join(tmpdir(), "cm-shots-relay-"));
  const relay = spawn(join(here, "node_modules/.bin/tabwire-relay"), ["dev", "--port", String(RELAY_PORT)], {
    cwd: home,
    env: { ...process.env, TABWIRE_HOME: home, NO_COLOR: "1" },
    stdio: "ignore",
    detached: true, // its own process group: the relay's workers go with it
  });
  const app = spawn("npx", ["vite", "--host", "127.0.0.1", "--port", String(APP_PORT), "--strictPort"], { cwd: root, stdio: "ignore", detached: true });
  const stop = () => {
    for (const p of [relay, app]) {
      try {
        process.kill(-p.pid);
      } catch {
        /* gone */
      }
    }
    rmSync(home, { recursive: true, force: true });
  };
  try {
    console.log("starting a local relay and the dev server…");
    await waitFor(`http://localhost:${RELAY_PORT}/v1/info`, "the relay");
    await waitFor(`http://127.0.0.1:${APP_PORT}/`, "the dev server");
  } catch (e) {
    stop();
    throw e;
  }
  const passphrase = JSON.parse(readFileSync(join(home, "relays.json"), "utf8")).devPassphrase;
  return { url: `http://127.0.0.1:${APP_PORT}/`, relay: `http://localhost:${RELAY_PORT}`, passphrase, stop };
}

// Connect the page to the relay through the app's own dialog (the passphrase window is a popup). Any build
// works (the "mobile" scene uses it too, so its top bar shows the AI chip).
export async function connect(browser, page, ai) {
  const inDialog = (label) =>
    page.evaluate((l) => {
      const b = [...(document.querySelector("tabwire-dialog")?.shadowRoot?.querySelectorAll("button") ?? [])].filter((x) => x.textContent.trim() === l).at(-1);
      b?.click();
      return !!b;
    }, label);
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.offsetParent && b.textContent.trim().startsWith("AI-asszisztens"))?.click());
  await page.locator("pierce/input#relay").fill(ai.relay);
  await inDialog("Tovább");
  await page.waitForFunction(() => [...(document.querySelector("tabwire-dialog")?.shadowRoot?.querySelectorAll("button") ?? [])].some((b) => b.textContent.trim() === "Böngésző csatlakoztatása"), { timeout: 20000 });
  const popup = browser.waitForTarget((t) => t.type() === "page" && t.url().includes("/enroll"), { timeout: 20000 });
  await inDialog("Böngésző csatlakoztatása");
  const p = await (await popup).page();
  await p.waitForSelector("input[type=password]");
  await p.type("input[type=password]", ai.passphrase);
  await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Connect").click());
  await page.waitForFunction(() => document.querySelector("tabwire-dialog")?.shadowRoot?.textContent?.includes("Csatlakozva"), { timeout: 20000 });
  await page.keyboard.press("Escape");
  await sleep(500);
}

// Claude's save, as the AI call it was: read for the version, then the saved record. The notice it brings
// shows the client's name.
async function replayClaude(page, here) {
  const saved = JSON.parse(readFileSync(join(here, "fixtures/ai/character.json"), "utf8"));
  const result = await page.evaluate(async (record) => {
    const { tabwire } = await import("/src/ai/tabwire.ts");
    const client = { id: "readme-shots", name: "Claude" };
    const read = await tabwire.callTool("get_character", { id: record.id }, { asAgent: true, client });
    const { version } = read.structuredContent ?? JSON.parse(read.content[0].text);
    const saved = await tabwire.callTool("save_character", { record, version }, { asAgent: true, client });
    return saved.isError ? saved.content[0].text : "ok";
  }, saved);
  if (result !== "ok") throw new Error(`the replayed save failed: ${result}`);
  await page.waitForFunction(() => [...document.querySelectorAll("[role=status]")].some((e) => e.textContent.includes("Claude módosította")), { timeout: 5000 });
}

const claudeShot = (here, mode) => ({ src: pathToFileURL(join(here, `fixtures/ai/claude-${mode}.png`)).href, statusBg: CLAUDE_BG[mode] });

// "hero", one mode: the sheet after Claude's change, in a browser window.
export async function shootHero({ browser, page, ai, mode, work, here, open, openCharacter, compose, desktopView }) {
  await page.setViewport(desktopView);
  await open(page, ai.url, mode);
  await connect(browser, page, ai);
  await openCharacter(page, "Yhendorn Ularis");
  await replayClaude(page, here);
  await page.evaluate(() => [...document.querySelectorAll("[role=status]")].find((e) => e.textContent.includes("Claude módosította")).querySelector("button[aria-label='Bezárás']").click());
  await page.waitForFunction(() => ![...document.querySelectorAll("[role=status]")].some((e) => e.textContent.includes("Claude módosította")), { timeout: 5000 });
  await page.mouse.move(5, desktopView.height - 5); // no hover highlight
  await sleep(300);
  const png = join(work, `hero-${mode}.png`);
  await page.screenshot({ path: png });
  await compose(browser, work, "hero", mode, windowFrame(pathToFileURL(png).href, 1040));
}

// "ai", one mode: the character list with the notice, beside the chat.
export async function shootAi({ browser, page, ai, mode, work, here, open, phonesFrame, theme, phoneStyle, compose, phoneView }) {
  await page.setViewport(phoneView);
  await open(page, ai.url, mode);
  // the levelled-up bard first in the list
  await page.evaluate(() => {
    const roster = JSON.parse(localStorage.getItem("magus.roster.v1")).filter((r) => r.name !== "Hrodgar Vasfogú");
    localStorage.setItem("magus.roster.v1", JSON.stringify(roster));
  });
  await page.reload({ waitUntil: "networkidle0" });
  await connect(browser, page, ai);
  await replayClaude(page, here);
  await sleep(450); // the notice's rise
  const png = join(work, `ai-${mode}.png`);
  await page.screenshot({ path: png });
  const shots = [claudeShot(here, mode), { src: pathToFileURL(png).href, statusBg: await page.evaluate(() => getComputedStyle(document.body).backgroundColor) }];
  const { css, body } = phonesFrame(theme, phoneStyle, shots);
  await compose(browser, work, "ai", mode, body, css);
}
