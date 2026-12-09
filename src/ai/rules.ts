// Rules lookup for the agent, straight from the app's rules data and compendium text: nothing is
// re-described here. `skillRework`: the house-rule variant of the skill system (a character with
// houseRules.skillRework uses it).
import { RULES, RulesDB } from "../model/rulesDb";
import { rulesHomebrew } from "../model/rulesVariants";
import { CONDITION_PRESETS } from "../model/conditions";
import { WeaponValues } from "../data/weapons";
import { ArmorValues, ShieldValues } from "../data/armor";
import { skillModalBody, spellModalByName } from "../ui/compendiumData";
import { DEITIES } from "../model/common";
import { MARTIAL_STYLES, TECHNIQUES } from "../model/martialArts";
import { COMPANION_BREEDS, COMPANION_PRESETS, speciesLabel } from "../model/companions";
import { BackgroundDef } from "../model/backgrounds";
import { ChoiceDef } from "../model/choices";
import { GrantEntry } from "../model/effects";

export const KINDS = ["race", "class", "background", "skill", "spell", "weapon", "armor", "shield", "condition", "deity", "sphere", "martial-art", "companion"] as const;
export type Kind = (typeof KINDS)[number];

interface Entry {
  kind: Kind;
  name: string;
  summary: string; // one line, for search results
  data: unknown; // the app's own definition of it
  text?: () => string[]; // the compendium's rules text, if any
}

// accents and case don't matter, as in the app's search (`tuzgolyo` finds `Tűzgolyó`)
export const fold = (s: string): string => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Definitions hold functions (computed grants) and shared objects: plain JSON only.
const plain = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_k, x) => (typeof x === "function" ? undefined : x)));

// A background whose grants depend on its strength (the record's backgrounds[].level, within costRange):
// its grants at each strength, computed by the app's own rule.
const background = (b: BackgroundDef) => {
  if (!b.grantsFor) return b;
  const [lo, hi] = b.costRange ?? [b.cost, b.cost];
  const grantsByStrength: Record<number, GrantEntry[]> = {};
  for (let n = lo; n <= hi; n++) grantsByStrength[n] = b.grantsFor({ level: n });
  return { ...b, grantsByStrength, note: "The grants depend on the background's strength (its level in the record): see grantsByStrength." };
};

// Every class option (at any depth of the choice tree), with the class it belongs to.
const classOptions = (db: RulesDB) => {
  const out: { cls: string; option: string; grants: GrantEntry[] }[] = [];
  const walk = (cls: string, choices: ChoiceDef[]) => {
    for (const ch of choices)
      for (const o of ch.options) {
        out.push({ cls, option: o.name, grants: o.grants ?? [] });
        if (o.choices) walk(cls, o.choices);
      }
  };
  for (const c of Object.values(db.classes)) walk(c.name, c.choices);
  return out;
};
const spheresOf = (grants: GrantEntry[]) => grants.flatMap((g) => (g.effect.kind === "grantSphere" ? [g.effect.sphere] : []));

// The deities, with the priestly orders (class options) named after them and the spheres those grant.
const deities = (db: RulesDB): Entry[] => {
  const options = classOptions(db);
  return DEITIES.map((d) => {
    const orders = options.filter((o) => o.option.startsWith(`${d}-`) || o.option.startsWith(`${d} `)).map((o) => ({ class: o.cls, option: o.option, spheres: spheresOf(o.grants) }));
    const spheres = [...new Set(orders.flatMap((o) => o.spheres))];
    return { kind: "deity" as const, name: d, summary: `isten${spheres.length ? ` · szférák: ${spheres.join(", ")}` : ""}`, data: { name: d, spheres, orders } };
  });
};

// The sacred spheres: the prayers in each, and the orders that grant it.
const spheres = (db: RulesDB): Entry[] => {
  const options = classOptions(db);
  const names = new Set([...db.spells.flatMap((s) => s.domains ?? []), ...options.flatMap((o) => spheresOf(o.grants))]);
  return [...names].map((n) => {
    const prayers = db.spells.filter((s) => s.domains?.includes(n)).map((s) => s.name);
    const grantedBy = options.filter((o) => spheresOf(o.grants).includes(n)).map((o) => `${o.cls}: ${o.option}`);
    return { kind: "sphere" as const, name: n, summary: `szakrális szféra · ${prayers.length} fohász`, data: { name: n, prayers, grantedBy } };
  });
};

const entries = (db: RulesDB, homebrew: boolean): Entry[] => [
  ...Object.values(db.races).map((r) => ({ kind: "race" as const, name: r.name, summary: `faj · háttérköltség ${r.cost}`, data: r })),
  ...Object.values(db.classes).map((c) => ({
    kind: "class" as const,
    name: c.name,
    summary: `kaszt · háttérköltség ${c.cost} · ${c.choices.map((ch) => `${ch.label}: ${ch.options.map((o) => o.name).join(", ")}`).join("; ")}`,
    data: c,
  })),
  ...Object.values(db.backgrounds).map((b) => ({
    kind: "background" as const,
    name: b.name,
    summary: `háttér · ${b.costRange ? `${b.costRange[0]}–${b.costRange[1]}` : b.cost} KAP`,
    data: background(b),
  })),
  ...Object.values(db.skills).map((s) => ({
    kind: "skill" as const,
    name: s.name,
    summary: `képzettség · ${s.category} · ${s.cost === "percentage" ? "%" : s.difficulty} · ${s.attrs.join(", ") || "–"}`,
    data: s,
    text: () => skillModalBody(s.name, homebrew),
  })),
  ...db.spells.map((s) => ({
    kind: "spell" as const,
    name: s.name,
    summary: `${s.school} · ${s.category} · ${s.cost} ${s.pool} · ${s.castingTime}`,
    data: s,
    text: () => spellModalByName(s.name, s.school)?.body ?? [],
  })),
  ...WeaponValues.map((w) => ({ kind: "weapon" as const, name: w.name, summary: `fegyver · ${w.subType} · ${w.damage}`, data: w })),
  ...ArmorValues.map((a) => ({ kind: "armor" as const, name: a.name, summary: `vért · SFÉ ${a.SFÉ} · MGT ${a.MGT}`, data: a })),
  ...ShieldValues.map((s) => ({ kind: "shield" as const, name: s.name, summary: `pajzs · MGT ${s.MGT}`, data: s })),
  ...CONDITION_PRESETS.map((c) => ({ kind: "condition" as const, name: c.name, summary: `állapot · ${c.group}`, data: c })),
  ...deities(db),
  ...spheres(db),
  ...MARTIAL_STYLES.map((m) => ({ kind: "martial-art" as const, name: m.name, summary: `harcművész stílus · ${m.element} · KÉ ${m.ke} TÉ ${m.te} VÉ ${m.ve} · ${m.damage}`, data: m })),
  ...TECHNIQUES.map((t) => ({ kind: "martial-art" as const, name: t.name, summary: `kardművész technika · ${t.weapons.join(", ")}`, data: t })),
  ...COMPANION_PRESETS.map((p) => ({
    kind: "companion" as const,
    name: speciesLabel(p),
    summary: `társ · ${p.group} · KÉ ${p.stats.ke} TÉ ${p.stats.te} VÉ ${p.stats.ve} · ${p.stats.sebzes}`,
    data: { ...p, breeds: COMPANION_BREEDS.filter((b) => b.base === p.key), note: "A companion in a record: preset = this key, breed = a breed key, stats = these stats (with the breed's mods applied)." },
  })),
];

let base: Entry[] | null = null;
let homebrew: Entry[] | null = null;
const all = (skillRework: boolean): Entry[] => (skillRework ? (homebrew ??= entries(rulesHomebrew(), true)) : (base ??= entries(RULES, false)));

// The best 25 matches for `query`, with a one-line summary each.
export function searchRules(query: string, kind?: Kind, skillRework = false): { kind: Kind; name: string; summary: string }[] {
  const q = fold(query.trim());
  const pool = all(skillRework).filter((e) => !kind || e.kind === kind);
  const score = (e: Entry) => {
    const n = fold(e.name);
    if (!q) return 3;
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    if (n.includes(q)) return 2;
    return fold(e.summary).includes(q) ? 3 : -1;
  };
  return pool
    .map((e) => ({ e, s: score(e) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.e.name.localeCompare(b.e.name, "hu"))
    .slice(0, 25)
    .map(({ e }) => ({ kind: e.kind, name: e.name, summary: e.summary }));
}

// Every name of `kind` (the names a record may use), without summaries: all of them together would be
// too large to send (the spells alone are over 100 KB). Spells are grouped by school, as a few names
// exist in several schools.
export function listNames(kind: Kind, skillRework = false): string[] | Record<string, string[]> {
  const pool = all(skillRework).filter((e) => e.kind === kind);
  if (kind !== "spell") return pool.map((e) => e.name);
  const bySchool: Record<string, string[]> = {};
  for (const e of pool) (bySchool[(e.data as { school: string }).school] ??= []).push(e.name);
  return bySchool;
}

// Every entry of `kind` as one compact table: the definition's plain fields (text, numbers, lists of
// them, small records of them such as a race's attribute limits), no nested structures and no long
// text. Spells are too many for one table: one school at a time.
// prose stays out of the tables (get_rule has it): the weapons' descriptions alone are 32 KB
const PROSE = new Set(["description", "note", "text"]);

export function rulesTable(kind: Kind, school?: string, skillRework = false): { kind: Kind; school?: string; columns: string[]; rows: unknown[][] } {
  let pool = all(skillRework).filter((e) => e.kind === kind);
  if (kind === "spell") {
    const schools = [...new Set(pool.map((e) => (e.data as { school: string }).school))];
    if (!school || !schools.includes(school)) throw new Error(`For the spell table, give a school: ${schools.join(", ")}.`);
  }
  if (school) pool = pool.filter((e) => (e.data as { school?: string }).school === school);
  const scalar = (x: unknown) => ["string", "number", "boolean"].includes(typeof x);
  const flat = (v: unknown): unknown => {
    if (typeof v === "string") return v.length <= 120 ? v : undefined;
    if (typeof v === "number" || typeof v === "boolean") return v;
    if (Array.isArray(v)) return v.length > 0 && v.every(scalar) ? v : undefined;
    if (v && typeof v === "object" && Object.values(v).every(scalar)) return v;
    return undefined;
  };
  const columns: string[] = [];
  const objs = pool.map((e) => {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(e.data as Record<string, unknown>)) {
      if (PROSE.has(k)) continue;
      const f = flat(v);
      if (f === undefined) continue;
      o[k] = f;
      if (!columns.includes(k)) columns.push(k);
    }
    return o;
  });
  return { kind, ...(school ? { school } : {}), columns, rows: objs.map((o) => columns.map((c) => o[c] ?? null)) };
}

export function getRule(kind: Kind, name: string, skillRework = false): { kind: Kind; name: string; summary: string; data: unknown; text?: string[] } | null {
  const n = fold(name.trim());
  const e = all(skillRework).find((x) => x.kind === kind && fold(x.name) === n);
  if (!e) return null;
  return { kind: e.kind, name: e.name, summary: e.summary, data: plain(e.data), ...(e.text ? { text: e.text() } : {}) };
}
