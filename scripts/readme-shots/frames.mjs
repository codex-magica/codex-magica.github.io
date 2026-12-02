// The frames around the README screenshots: a browser window, a card (for cut-outs), and phones. Each
// returns an HTML body; shoot.mjs renders it on a transparent page and saves the result as WebP.

export const THEME = {
  light: {
    bar: "#f3f4f6",
    border: "rgba(15,23,42,.10)",
    url: "#ffffff",
    urlTx: "#6b7280",
    shadow: "0 24px 60px -12px rgba(15,23,42,.28), 0 8px 20px -8px rgba(15,23,42,.18)",
    phoneShadow: "0 30px 60px -18px rgba(15,23,42,.38), 0 12px 24px -10px rgba(15,23,42,.22)",
    statusTx: "#111418",
  },
  dark: {
    bar: "#22262e",
    border: "rgba(255,255,255,.10)",
    url: "#2c313a",
    urlTx: "#9aa3b2",
    shadow: "0 24px 60px -12px rgba(0,0,0,.65), 0 8px 20px -8px rgba(0,0,0,.5)",
    phoneShadow: "0 30px 60px -18px rgba(0,0,0,.7), 0 12px 24px -10px rgba(0,0,0,.5)",
    statusTx: "#f2f4f7",
  },
};

export const baseCss = (t) => `*{box-sizing:border-box;margin:0}
body{background:transparent;padding:48px;display:inline-block;font-family:-apple-system,system-ui,sans-serif}
img{display:block}
.win{border-radius:14px;overflow:hidden;border:1px solid ${t.border};box-shadow:${t.shadow};background:${t.bar}}
.bar{height:40px;display:flex;align-items:center;padding:0 16px;gap:8px;position:relative}
.d{width:12px;height:12px;border-radius:50%}
.url{position:absolute;left:50%;transform:translateX(-50%);background:${t.url};color:${t.urlTx};font-size:13px;padding:5px 60px;border-radius:7px;letter-spacing:.2px}
.card{border-radius:14px;overflow:hidden;border:1px solid ${t.border};box-shadow:${t.shadow}}`;

// A browser window (macOS-style traffic lights; no brand) around a desktop screenshot.
export const windowFrame = (src, width) =>
  `<div class=win><div class=bar>${["#ff5f57", "#febc2e", "#28c840"].map((c) => `<span class=d style="background:${c}"></span>`).join("")}<span class=url>codex-magica</span></div><img src="${src}" style="width:${width}px"></div>`;

// A cut-out of the app (a dialog, a popover) on a rounded card.
export const cardFrame = (src, width) => `<div class=card><img src="${src}" style="width:${width}px"></div>`;

// ── phones ────────────────────────────────────────────────────────────────────────────────────────
// `shots`: [{ src, statusBg }] — the app's screen (without a status bar) and the colour behind the
// status bar (the app's page colour). `style`: one of PHONE_STYLES.

const SCREEN_W = 300; // CSS px of the screen in the composite

// signal, wi-fi and battery glyphs, generic (no platform's own icons)
const statusIcons = (c) => `<svg width="62" height="12" viewBox="0 0 62 12" fill="${c}">
  <rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="6" width="3" height="6" rx="1"/><rect x="9" y="3.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="1" width="3" height="11" rx="1"/>
  <path d="M27 11.6l-1.9-2.1a2.8 2.8 0 0 1 3.8 0zM23.7 8l-1.3-1.4a6.6 6.6 0 0 1 9.2 0L30.3 8a4.7 4.7 0 0 0-6.6 0zM21 5.1L19.7 3.7a10.4 10.4 0 0 1 14.6 0L33 5.1a8.5 8.5 0 0 0-12 0z"/>
  <rect x="38.5" y="1" width="20" height="10" rx="3" fill="none" stroke="${c}" stroke-opacity=".45"/><rect x="40.5" y="3" width="13" height="6" rx="1.5"/><rect x="59.5" y="4.2" width="1.6" height="3.6" rx=".8" fill-opacity=".45"/>
</svg>`;

const statusBar = (t, bg) =>
  `<div class=sb style="background:${bg}"><span class=time style="color:${t.statusTx}">12:30</span><span class=cam></span>${statusIcons(t.statusTx)}</div>`;

export const PHONE_STYLES = {
  // the first version: a flat dark bezel, no status bar
  classic: {
    css: (t) => `.phones{display:flex;gap:44px}.phone{border-radius:48px;padding:11px;background:${t === THEME.dark ? "#3a3a3c" : "#1d1d1f"};box-shadow:${t.phoneShadow}}.phone img{border-radius:38px;width:${SCREEN_W}px}`,
    phone: (t, s) => `<div class=phone><img src="${s.src}"></div>`,
    layout: (phones) => `<div class=phones>${phones.join("")}</div>`,
  },
  // a generic modern phone: thin black bezel, a metal rim, side buttons, a status bar with a centred
  // punch-hole camera and a gesture bar
  modern: {
    css: (t) => `.phones{display:flex;gap:40px;align-items:flex-start;padding:0 6px}
.phone{position:relative;padding:3px;border-radius:50px;background:linear-gradient(145deg,#8d9096 0%,#3c3f44 18%,#6d7076 45%,#2e3034 70%,#7a7d83 100%);box-shadow:${t.phoneShadow}}
.inner{border-radius:47px;padding:8px;background:#050506;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.screen{position:relative;width:${SCREEN_W}px;border-radius:39px;overflow:hidden;background:#000}
.sb{height:34px;display:flex;align-items:center;justify-content:space-between;padding:4px 22px 0 28px;position:relative}
.time{font:600 13px/1 -apple-system,system-ui,sans-serif;letter-spacing:.2px}
.cam{position:absolute;left:50%;top:11px;width:11px;height:11px;margin-left:-5.5px;border-radius:50%;background:#0b0b0c;box-shadow:inset 0 0 0 1.5px #1c1d20,inset 1.5px 1.5px 2px rgba(120,140,170,.35)}
.home{height:20px;display:flex;align-items:center;justify-content:center}
.gesture{width:96px;height:4px;border-radius:2px;background:${t.statusTx};opacity:.55}
.btn{position:absolute;width:3px;border-radius:2px;background:linear-gradient(90deg,#55585d,#8c8f95)}`,
    phone: (t, s) =>
      `<div class=phone><span class=btn style="right:-2px;top:150px;height:58px"></span><span class=btn style="left:-2px;top:120px;height:44px"></span><span class=btn style="left:-2px;top:175px;height:44px"></span><div class=inner><div class=screen>${statusBar(t, s.statusBg)}<img src="${s.src}" style="width:${SCREEN_W}px"><div class=home style="background:${s.statusBg}"><span class=gesture></span></div></div></div></div>`,
    layout: (phones) => `<div class=phones>${phones.join("")}</div>`,
  },
  // the same phone, the middle one in front, the others smaller behind it (a common landing-page layout)
  stacked: {
    css: (t) => PHONE_STYLES.modern.css(t) + `\n.phones{gap:0;align-items:center;padding:30px 0}.phones>.phone:nth-child(1),.phones>.phone:nth-child(3){transform:scale(.86);z-index:0}.phones>.phone:nth-child(1){margin-right:-46px}.phones>.phone:nth-child(3){margin-left:-46px}.phones>.phone:nth-child(2){z-index:1}`,
    phone: (t, s) => PHONE_STYLES.modern.phone(t, s),
    layout: (phones) => `<div class=phones>${phones.join("")}</div>`,
  },
};

export const phonesFrame = (t, style, shots) => {
  const s = PHONE_STYLES[style];
  return { css: s.css(t), body: s.layout(shots.map((x) => s.phone(t, x))) };
};
