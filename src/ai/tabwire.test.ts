// The AI tools, called the way the relay calls them (tabwire.callTool), on the app's real roster store.
import { MemStorage } from "../state/testing/syncHarness";
import { defaultRecord } from "../state/defaultRecord";
import type { CallToolResult } from "@tabwire/page";

(globalThis as { localStorage?: unknown }).localStorage = new MemStorage(); // before the store is created
const { tabwire, setEditorOpen } = await import("./tabwire");
const { saveCharacter } = await import("./characters");
const { rosterStore, conflictsOf } = await import("../state/rosterStore");
const store = rosterStore();

const call = (name: string, args: Record<string, unknown> = {}) => tabwire.callTool(name, args as never);
const text = (r: CallToolResult) => (r.content[0] as { text: string }).text;
const data = <T = Record<string, unknown>>(r: CallToolResult): T => {
  if (r.isError) throw new Error(text(r));
  return (r.structuredContent ?? JSON.parse(text(r))) as T;
};
type Got = { version: string; record: Record<string, unknown> & { id: string; name: string }; sheet: { level: number; diagnostics: unknown[] } };

const { id: _seedId, ...seed } = structuredClone(defaultRecord);

const notices = await import("./aiActivity");
const { contentHash } = await import("../state/recordHash");

beforeEach(() => {
  for (const r of store.getState().records) store.remove(r.id);
  while (notices.aiNotice()) notices.dismissAiNotice();
});

test("create, list, read and change a character", async () => {
  const made = data<{ id: string; version: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const list = data<{ characters: { id: string; name: string }[] }>(await call("list_characters"));
  expect(list.characters).toEqual([expect.objectContaining({ id: made.id, name: "Aldar" })]);
  const got = data<Got>(await call("get_character", { id: made.id }));
  expect(got.version).toBe(made.version);
  expect(got.record).not.toHaveProperty("syncVc");
  const saved = data<{ conflict?: string }>(await call("save_character", { record: { ...got.record, name: "Aldar Kőszív" }, version: got.version }));
  expect(saved.conflict).toBeUndefined();
  expect(store.getState().records.map((r) => r.name)).toEqual(["Aldar Kőszív"]);
});

test("a change made in the app meanwhile is kept as a conflict, not overwritten", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const got = data<Got>(await call("get_character", { id }));
  const now = store.getState().records.find((r) => r.id === id)!;
  store.upsert({ ...now, notes: "the player's own edit" }, now); // on the sheet, meanwhile
  const saved = data<{ conflict?: string }>(await call("save_character", { record: { ...got.record, name: "Aldar (AI)" }, version: got.version }));
  expect(saved.conflict).toMatch(/both versions/);
  const [conflict] = conflictsOf(store.getState().records);
  expect([conflict.main, ...conflict.alternatives].some((r) => r.notes === "the player's own edit")).toBe(true);
});

test("an existing id needs a version; unknown names and non-records are refused", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  expect(text(await call("save_character", { record: { ...seed, id, name: "Másik" } }))).toMatch(/already exists/);
  expect(text(await call("check_character", { record: { ...seed, race: "Sárkány" } }))).toMatch(/race "Sárkány"/);
  expect(text(await call("check_character", { record: { name: "x" } }))).toMatch(/Not a character record/);
  const ok = data<{ sheet: { level: number } }>(await call("check_character", { record: seed }));
  expect(ok.sheet.level).toBe(1);
  expect(store.getState().records).toHaveLength(1);
});

test("delete needs the version read, and is refused after a change", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  expect((await call("delete_character", { id, version: "0000000000000000" })).isError).toBe(true);
  const got = data<Got>(await call("get_character", { id }));
  const now = store.getState().records.find((r) => r.id === id)!;
  store.upsert({ ...now, notes: "edited" }, now);
  expect(text(await call("delete_character", { id, version: got.version }))).toMatch(/changed since/);
  const again = data<Got>(await call("get_character", { id }));
  expect(data(await call("delete_character", { id, version: again.version }))).toEqual({ deleted: id });
  expect(store.getState().records).toHaveLength(0);
});

test("a call given up before the write changes nothing", async () => {
  expect(() => saveCharacter({ ...seed, name: "Aldar" }, undefined, () => false)).toThrow(/given up/);
  expect(store.getState().records).toHaveLength(0);
});

test("changes wait while the character editor is open; reads go on", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const got = data<Got>(await call("get_character", { id }));
  const asAgent = (name: string, args: Record<string, unknown>) => tabwire.callTool(name, args as never, { asAgent: true });
  setEditorOpen(true);
  try {
    const refused = await asAgent("save_character", { record: { ...got.record, name: "x" }, version: got.version });
    expect(refused.isError).toBe(true);
    expect(text(refused)).toMatch(/editor open/);
    expect((await asAgent("list_characters", {})).isError).toBeFalsy();
  } finally {
    setEditorOpen(false);
  }
  expect(data(await asAgent("save_character", { record: { ...got.record, name: "Aldar II" }, version: got.version }))).toMatchObject({ id });
});

test("rules lookup and the format guide", async () => {
  expect(data<{ names: string[] }>(await call("search_rules", { kind: "race" })).names).toContain("Elf");
  // every kind's full list fits in one result (the relay refuses about 90 KB and more)
  for (const kind of ["race", "class", "background", "skill", "spell", "weapon", "armor", "shield", "condition"]) {
    const r = await call("search_rules", { kind });
    expect(r.isError, kind).toBeFalsy();
    expect(text(r).length, kind).toBeLessThan(40_000);
  }
  const spells = data<{ names: Record<string, string[]> }>(await call("search_rules", { kind: "spell" })).names;
  expect(spells["Tűzmágia"]).toContain("Tűzgolyó");
  expect(data<{ results: { name: string }[] }>(await call("search_rules", { query: "tuzgolyo" })).results[0].name).toBe("Tűzgolyó");
  expect((await call("search_rules", {})).isError).toBe(true);
  expect(data<{ name: string }>(await call("get_rule", { kind: "skill", name: "uszas" })).name).toBe("Úszás");
  expect(text(await call("get_rule", { kind: "spell", name: "nincs ilyen" }))).toMatch(/search_rules/);
  const guide = text(await call("get_format_guide"));
  expect(guide).toMatch(/Point-buy total: 135/);
  expect(guide).toMatch(/export interface CharacterRecord/);
  expect(guide.length).toBeLessThan(90_000);
});

test("every kind as one table, small enough to arrive whole; spells one school at a time", async () => {
  const kinds = ["race", "class", "background", "skill", "weapon", "armor", "shield", "condition", "deity", "sphere", "martial-art", "companion"];
  const tables = kinds.map((kind) => ({ kind }) as Record<string, string>);
  const noSchool = await call("search_rules", { kind: "spell", format: "table" });
  expect(text(noSchool)).toMatch(/give a school: .*Tűzmágia/);
  for (const school of ["Bárdmágia", "Szakrális", "Boszorkánymágia", "Boszorkánymesteri", "Tűzmágia", "Pszi", "Magasmágia"]) tables.push({ kind: "spell", school });
  for (const args of tables) {
    const r = await call("search_rules", { ...args, format: "table" });
    expect(r.isError, JSON.stringify(args)).toBeFalsy();
    expect(text(r).length, JSON.stringify(args)).toBeLessThan(40_000); // past 40,000 characters Tabwire shortens the text
    const t = JSON.parse(text(r)) as { columns: string[]; rows: unknown[][] };
    expect(t.rows.length, JSON.stringify(args)).toBeGreaterThan(0);
    expect(t.columns).not.toContain("description");
  }
  const races = JSON.parse(text(await call("search_rules", { kind: "race", format: "table" }))) as { columns: string[] };
  expect(races.columns).toContain("statLimits");
});

test("computed backgrounds, deities, spheres, martial arts and companions", async () => {
  const vagyon = data<{ data: { grantsByStrength: Record<string, { effect: { amount: number } }[]> } }>(await call("get_rule", { kind: "background", name: "Vagyon" }));
  expect(Object.fromEntries(Object.entries(vagyon.data.grantsByStrength).map(([k, g]) => [k, g[0].effect.amount]))).toEqual({ 1: 30, 2: 75, 3: 250 });
  const domvik = data<{ data: { spheres: string[]; orders: { option: string }[] } }>(await call("get_rule", { kind: "deity", name: "Domvik" }));
  expect(domvik.data.spheres.length).toBeGreaterThan(0);
  expect(domvik.data.orders.map((o) => o.option)).toContain("Domvik-pap");
  expect(data<{ data: { prayers: string[] } }>(await call("get_rule", { kind: "sphere", name: "Élet" })).data.prayers.length).toBeGreaterThan(0);
  expect(data<{ data: { element: string } }>(await call("get_rule", { kind: "martial-art", name: "Shien-ka-to" })).data.element).toBe("Tűz");
  const horse = data<{ data: { key: string } }>(await call("get_rule", { kind: "companion", name: "Ló — Utazó / egyéb" }));
  expect(horse.data.key).toBe("lo-utazo");
});

test("the format guide carries the types character.ts imports", async () => {
  const guide = text(await call("get_format_guide"));
  for (const decl of ["export const STAT_KEYS", "export type Effect", "export type GrantEntry", "export interface Companion", "export interface CompanionStats", "export interface ClassDef", "export interface ChoiceDef", "export interface SkillInstanceRef"])
    expect(guide).toContain(decl);
  expect(guide).toMatch(/\| \{ kind: "note"; text: string \};/); // the Effect union, whole to its end
  expect(guide.length).toBeLessThan(40_000);
});

test("names the rules don't have are refused, but ones already stored don't block a save", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const got = data<Got>(await call("get_character", { id }));
  const bad: [Record<string, unknown>, RegExp][] = [
    [{ selections: { iskola: "Nincs ilyen" } }, /option "Nincs ilyen"/],
    [{ selections: { nincs: "x" } }, /class choice "nincs"/],
    [{ weapons: ["rapir"] }, /weapon "rapir"/],
    [{ armor: "bőrvért?" }, /armor/],
    [{ shield: "nagy pajzs?" }, /shield/],
    [{ conditions: [{ id: "x", name: "x", preset: "nincs-ilyen" }] }, /condition preset/],
    [{ companions: [{ id: "x", name: "Villám", species: "Ló", preset: "lo-nincs", stats: {}, ep: 1, fp: 1 }] }, /companion preset/],
    [{ sacredSpheres: ["Tűz"] }, /sacred sphere "Tűz"/],
  ];
  for (const [change, message] of bad) {
    const r = await call("save_character", { record: { ...got.record, ...change }, version: got.version });
    expect(text(r), JSON.stringify(change)).toMatch(message);
  }
  // a name the stored record already has (an old typo) doesn't stop other changes; a new one does
  const stored = store.getState().records.find((r) => r.id === id)!;
  store.upsert({ ...stored, weapons: ["régi elírás"] }, stored);
  const now = data<Got>(await call("get_character", { id }));
  expect((await call("save_character", { record: { ...now.record, name: "Aldar II" }, version: now.version })).isError).toBeFalsy();
  const again = data<Got>(await call("get_character", { id }));
  expect(text(await call("save_character", { record: { ...again.record, armor: "nincs ilyen vért" }, version: again.version }))).toMatch(/armor "nincs ilyen vért"/);
});

test("the user is told what the AI did: saves, deletions (with an undo), a change held back, a conflict", async () => {
  const { aiNotice, isAiConflict } = await import("./aiActivity");
  const made = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  expect(aiNotice()).toMatchObject({ kind: "saved", id: made.id, name: "Aldar", created: true, conflict: false });
  const got = data<Got>(await call("get_character", { id: made.id }));
  data(await call("save_character", { record: { ...got.record, name: "Aldar II" }, version: got.version }));
  expect(aiNotice()).toMatchObject({ kind: "saved", name: "Aldar II", created: false });

  const g2 = data<Got>(await call("get_character", { id: made.id }));
  const now = store.getState().records.find((r) => r.id === made.id)!;
  store.upsert({ ...now, notes: "the player's edit" }, now);
  data(await call("save_character", { record: { ...g2.record, name: "Aldar III" }, version: g2.version }));
  expect(aiNotice()).toMatchObject({ kind: "saved", conflict: true });
  expect(isAiConflict(made.id)).toBe(true);

  const fresh = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Borin" } }));
  const gb = data<Got>(await call("get_character", { id: fresh.id }));
  data(await call("delete_character", { id: fresh.id, version: gb.version }));
  const notice = aiNotice();
  expect(notice).toMatchObject({ kind: "deleted", names: ["Borin"] });
  (notice as { restore: () => void }).restore();
  expect(store.getState().records.some((r) => r.id === fresh.id && r.name === "Borin")).toBe(true);
  notices.dismissAiNotice();

  setEditorOpen(true);
  try {
    await tabwire.callTool("save_character", { record: gb.record, version: gb.version } as never, { asAgent: true, client: { id: "c", name: "Claude" } });
    expect(aiNotice()).toMatchObject({ kind: "blocked", client: "Claude" });
  } finally {
    setEditorOpen(false);
  }
});

const asClaude = (name: string, args: Record<string, unknown>) => tabwire.callTool(name, args as never, { asAgent: true, client: { id: "c", name: "Claude" } });

test("a version stays valid after a reload: it's the content's fingerprint", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const stored = store.getState().records.find((r) => r.id === id)!;
  const version = contentHash(stored); // what get_character gave before the page reloaded
  const saved = data<{ conflict?: string }>(await call("save_character", { record: { ...stored, name: "Aldar Kőszív" }, version }));
  expect(saved.conflict).toBeUndefined();
  expect(conflictsOf(store.getState().records)).toEqual([]);
  const again = contentHash(store.getState().records.find((r) => r.id === id)!);
  data(await call("delete_character", { id, version: again }));
  expect(store.getState().records).toEqual([]);
});

test("a version read for another character is refused", async () => {
  const a = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const b = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Borin" } }));
  const ga = data<Got>(await call("get_character", { id: a.id }));
  const gb = data<Got>(await call("get_character", { id: b.id }));
  expect(text(await call("save_character", { record: { ...gb.record, name: "x" }, version: ga.version }))).toMatch(/another character/);
  expect(text(await call("delete_character", { id: b.id, version: ga.version }))).toMatch(/another character/);
  expect(store.getState().records.map((r) => r.name).sort()).toEqual(["Aldar", "Borin"]);
});

test("a conflict that was already waiting isn't put down to the AI", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const old = store.getState().records.find((r) => r.id === id)!;
  store.upsert({ ...old, notes: "device A" }, old); // one device's edit
  store.upsert({ ...old, notes: "device B" }, old); // a parallel one, made from the old version
  expect(conflictsOf(store.getState().records)).toHaveLength(1);
  const got = data<Got>(await call("get_character", { id }));
  const saved = data<{ conflict?: string }>(await asClaude("save_character", { record: { ...got.record, name: "Aldar II" }, version: got.version }));
  expect(saved.conflict).toBeUndefined();
  expect(notices.isAiConflict(id)).toBe(false);
  expect(notices.aiNotice()).toMatchObject({ kind: "saved", conflict: false });
});

test("undoing the AI's deletion never overwrites a version that came back meanwhile", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const got = data<Got>(await call("get_character", { id }));
  data(await asClaude("delete_character", { id, version: got.version }));
  const undo = notices.aiNotice() as { kind: string; restore: () => void };
  expect(undo.kind).toBe("deleted");
  store.upsert(Object.assign({}, got.record, { name: "Aldar, edited on the phone" }) as never); // a sync brings back another device's edit
  undo.restore();
  expect(store.getState().records.map((r) => r.name)).toEqual(["Aldar, edited on the phone"]);
});

test("two deletions share one undo, and other notices wait behind it", async () => {
  const a = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const b = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Borin" } }));
  const ga = data<Got>(await call("get_character", { id: a.id }));
  const gb = data<Got>(await call("get_character", { id: b.id }));
  data(await asClaude("delete_character", { id: a.id, version: ga.version }));
  data(await asClaude("delete_character", { id: b.id, version: gb.version }));
  data(await asClaude("save_character", { record: { ...seed, name: "Cedric" } }));
  const undo = notices.aiNotice() as { kind: string; names: string[]; restore: () => void };
  expect(undo).toMatchObject({ kind: "deleted", names: ["Aldar", "Borin"] });
  undo.restore();
  expect(store.getState().records.map((r) => r.name).sort()).toEqual(["Aldar", "Borin", "Cedric"]);
  notices.dismissAiNotice();
  expect(notices.aiNotice()).toMatchObject({ kind: "saved", name: "Cedric" });
});

test("a deletion the browser couldn't save is reported, not claimed", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const got = data<Got>(await call("get_character", { id }));
  const ls = localStorage as unknown as { setItem: (k: string, v: string) => void };
  const setItem = ls.setItem;
  ls.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  try {
    expect(text(await call("delete_character", { id, version: got.version }))).toMatch(/couldn't save the deletion/);
  } finally {
    ls.setItem = setItem;
  }
  expect(store.getState().records.map((r) => r.name)).toEqual(["Aldar"]);
});

test("check_character lets through names the stored character already had, like a save", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const stored = store.getState().records.find((r) => r.id === id)!;
  store.upsert({ ...stored, weapons: ["Nincs ilyen fegyver"] }); // an old typo, from before the checks
  const got = data<Got>(await call("get_character", { id }));
  expect((await call("check_character", { record: { ...got.record, notes: "x" } })).isError).toBeFalsy();
  expect(text(await call("check_character", { record: { ...got.record, weapons: ["Nincs ilyen fegyver", "Másik elírás"] } }))).toMatch(/Másik elírás/);
});

test("a change without the record's id is refused, not saved as a copy", async () => {
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const got = data<Got>(await call("get_character", { id }));
  const { id: _id, ...noId } = got.record;
  expect(text(await call("save_character", { record: { ...noId, name: "Aldar II" }, version: got.version }))).toMatch(/id is missing/);
  expect(store.getState().records.map((r) => r.name)).toEqual(["Aldar"]);
});

test("deleting: an unknown id is an error, a repeated deletion isn't, a version waiting in a conflict is the player's", async () => {
  expect(text(await call("delete_character", { id: "c_nope", version: "0000000000000000" }))).toMatch(/No character/);
  const { id } = data<{ id: string }>(await call("save_character", { record: { ...seed, name: "Aldar" } }));
  const old = store.getState().records.find((r) => r.id === id)!;
  store.upsert({ ...old, notes: "device A" }, old);
  store.upsert({ ...old, notes: "device B" }, old); // a conflict: the old main's other version waits beside it
  const alt = conflictsOf(store.getState().records)[0].alternatives[0];
  expect(text(await call("delete_character", { id: alt.id, version: contentHash(alt) }))).toMatch(/player picks/);
  const got = data<Got>(await call("get_character", { id }));
  data(await call("delete_character", { id, version: got.version }));
  expect(data(await call("delete_character", { id, version: got.version }))).toEqual({ deleted: id });
});

test("notices: a grown deletion notice keeps its place, the queue never drops an undo, a stale takeover notice goes", () => {
  const undo = () => undefined;
  notices.showAiNotice({ kind: "deleted", client: "Claude", names: ["A"], restore: undo });
  const key = notices.aiNotice()!.key;
  notices.showAiNotice({ kind: "deleted", client: "Claude", names: ["B"], restore: undo });
  expect(notices.aiNotice()).toMatchObject({ names: ["A", "B"], key });
  notices.showAiNotice({ kind: "deleted", client: "Other AI", names: ["C"], restore: undo });
  for (let i = 0; i < 8; i++) notices.showAiNotice({ kind: "blocked", client: "Claude" });
  notices.showAiNotice({ kind: "elsewhere" });
  notices.withdrawAiNotice("elsewhere");
  const seen: string[] = [];
  for (notices.dismissAiNotice(); notices.aiNotice(); notices.dismissAiNotice()) seen.push(notices.aiNotice()!.kind);
  expect(seen[0]).toBe("deleted"); // the other app's deletion, with its undo, is still there
  expect(seen).not.toContain("elsewhere");
});

test("what the relay keeps stays within its limits", () => {
  expect(JSON.stringify(tabwire.catalog()).length).toBeLessThan(100_000);
  const instructions = (tabwire.catalog() as { instructions?: string }).instructions ?? "";
  expect(instructions.length).toBeGreaterThan(0);
  expect(instructions.length).toBeLessThanOrEqual(4000);
});
