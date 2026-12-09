// What the AI tools do with characters. The record (CharacterRecord, the app's per-level ledger) is the
// interface: the agent reads it, edits it, and the app's own code checks and saves it:
// - repairRecord / normalizeRecord (storage.ts): is it a usable record at all
// - derive() (engine): the sheet it produces, and the builder's diagnostics
// - the roster store's upsert / remove, with the version the agent read: a change made meanwhile (on the
//   sheet, or on another device through Drive sync) is kept as a conflict for the player, never overwritten
import { CharacterRecord } from "../model/character";
import { rulesFor } from "../model/rulesVariants";
import { derive } from "../engine/derive";
import { genId, normalizeRecord, repairRecord } from "../state/storage";
import { conflictsOf, listedRecords, rosterStore } from "../state/rosterStore";
import { contentHash, stripBookkeeping } from "../state/recordHash";
import { mainIdOf } from "../state/driveMerge";
import { ChoiceDef } from "../model/choices";
import { WeaponValues } from "../data/weapons";
import { ArmorValues, ShieldValues } from "../data/armor";
import { CONDITION_PRESETS } from "../model/conditions";
import { COMPANION_BREEDS, COMPANION_PRESETS } from "../model/companions";
import { listNames } from "./rules";

// A failure the agent can act on (its message is what the agent reads).
export class ToolError extends Error {}

// the part of the computed sheet the agent needs to judge a change (the full derived object is large)
const summarize = (rec: CharacterRecord) => {
  const d = derive(rulesFor(rec), rec);
  return {
    level: d.level,
    attributes: d.effectiveStats,
    combat: d.combat,
    vitals: d.vitals,
    kapLeftByLevel: d.pools.kapBalanceByLevel,
    skills: d.skills.map((s) => ({ skill: s.skill, ...(s.subtype ? { subtype: s.subtype } : {}), ...(s.percent != null ? { percent: s.percent } : { fok: s.fok }) })),
    spellsKnown: d.spells.filter((s) => s.known).map((s) => `${s.school}: ${s.name}`),
    abilities: d.tags.map((t) => (typeof t === "string" ? t : JSON.stringify(t))),
    diagnostics: d.diagnostics,
  };
};

// Names a record refers to that the rules don't have: typos, which the app would show as empty entries
// or ignore. (Rule breaks are only reported, as diagnostics: game masters make exceptions.)
const WEAPONS = new Set(WeaponValues.map((w) => w.name));
const ARMOR = new Set(ArmorValues.map((a) => a.name));
const SHIELDS = new Set(ShieldValues.map((x) => x.name));
const CONDITIONS = new Set(CONDITION_PRESETS.map((c) => c.key));
const COMPANIONS = new Set(COMPANION_PRESETS.map((c) => c.key));
const BREEDS = new Set(COMPANION_BREEDS.map((b) => b.key));
export const unknownNames = (rec: CharacterRecord): string[] => {
  const db = rulesFor(rec);
  const custom = rec.customClass?.name === rec.class ? rec.customClass : undefined;
  const cls = db.classes[rec.class] ?? custom;
  const out = new Set<string>();
  if (!db.races[rec.race]) out.add(`race "${rec.race}"`);
  if (!cls) out.add(`class "${rec.class}"`);
  for (const b of rec.backgrounds) if (!db.backgrounds[b.background]) out.add(`background "${b.background}"`);
  for (const l of rec.levels) for (const p of l.skillPurchases ?? []) if (!db.skills[p.skill]) out.add(`skill "${p.skill}"`);
  // class choices: every selection names a choice of the class (at any depth) and one of its options
  if (cls) {
    const choices = new Map<string, ChoiceDef>();
    const walk = (cs: ChoiceDef[]) => cs.forEach((c) => (choices.set(c.id, c), c.options.forEach((o) => o.choices && walk(o.choices))));
    walk(cls.choices);
    for (const [id, option] of Object.entries(rec.selections ?? {})) {
      const choice = choices.get(id);
      if (!choice) out.add(`class choice "${id}" (${rec.class} has ${[...choices.keys()].join(", ") || "none"})`);
      else if (!choice.options.some((o) => o.name === option)) out.add(`option "${option}" for ${choice.label} (${id})`);
    }
  }
  for (const w of [...(rec.weapons ?? []), ...(rec.activeWeapon ? [rec.activeWeapon] : [])]) if (!WEAPONS.has(w)) out.add(`weapon "${w}"`);
  if (rec.armor && !ARMOR.has(rec.armor)) out.add(`armor "${rec.armor}"`);
  if (rec.shield && !SHIELDS.has(rec.shield)) out.add(`shield "${rec.shield}"`);
  // presets are named by their key (search_rules shows display names), so the keys are listed
  for (const c of rec.conditions ?? []) if (c.preset && !CONDITIONS.has(c.preset)) out.add(`condition preset "${c.preset}" (one of: ${[...CONDITIONS].join(", ")})`);
  for (const c of rec.companions ?? []) {
    if (c.preset && !COMPANIONS.has(c.preset)) out.add(`companion preset "${c.preset}" (one of: ${[...COMPANIONS].join(", ")})`);
    if (c.breed && !BREEDS.has(c.breed)) out.add(`companion breed "${c.breed}" (one of: ${[...BREEDS].join(", ")})`);
  }
  const spheres = listNames("sphere", !!rec.houseRules?.skillRework) as string[];
  for (const sp of rec.sacredSpheres ?? []) if (!spheres.includes(sp)) out.add(`sacred sphere "${sp}"`);
  return [...out];
};

// A record from the agent: bookkeeping removed (the store sets it), repaired like an imported file.
// `before`: the stored version a change starts from. Unknown names it already had are let through (the
// agent may not have touched them); only new ones are refused.
const parse = (input: unknown, before?: CharacterRecord): CharacterRecord => {
  const raw = input && typeof input === "object" ? stripBookkeeping({ ...(input as CharacterRecord) }) : input;
  const repaired = repairRecord(raw);
  if (!repaired) throw new ToolError("Not a character record: call get_format_guide for the shape.");
  if (!normalizeRecord(repaired)) throw new ToolError("The rules engine can't compute this record (a malformed level or entry?). Compare it with the example in get_format_guide.");
  const had = new Set(before ? unknownNames(before) : []);
  const unknown = unknownNames(repaired).filter((n) => !had.has(n));
  if (unknown.length) throw new ToolError(`Unknown names (check the spelling with search_rules or get_format_guide): ${unknown.join("; ")}`);
  return repaired;
};

const store = rosterStore();
const find = (id: string) => store.getState().records.find((r) => r.id === id);

// A version is the character's content fingerprint (contentHash): an edit or a deletion based on it is
// checked against the stored character, so it stays valid across reloads and devices. The characters the
// versions were read for (this page, the latest few hundred) only catch a version passed for another one.
const readFor = new Map<string, string>();
const remember = (rec: CharacterRecord): string => {
  const version = contentHash(rec);
  readFor.delete(version);
  readFor.set(version, rec.id);
  if (readFor.size > 500) readFor.delete(readFor.keys().next().value!);
  return version;
};
const checkVersionIsFor = (version: string, id: string) => {
  const owner = readFor.get(version);
  if (owner !== undefined && owner !== id) throw new ToolError(`That version is of another character (${owner}): read ${id} with get_character and pass its version.`);
};
// The characters waiting in a conflict for the player's answer: its versions besides the listed one.
const alternativesOf = (id: string) => conflictsOf(store.getState().records).find((c) => c.main.id === id)?.alternatives.length ?? 0;

export const listCharacters = () => {
  const { records } = store.getState();
  return {
    characters: listedRecords(records).map((r) => ({
      id: r.id,
      name: r.name,
      race: r.race,
      class: r.class,
      level: r.levels.length,
      lastEdited: r.updatedAt ? new Date(r.updatedAt).toISOString() : null,
    })),
    // characters changed differently on two devices: the player picks a version in the app
    conflicts: conflictsOf(records).map((c) => ({ id: c.main.id, name: c.main.name, versions: 1 + c.alternatives.length })),
  };
};

export const getCharacter = (id: string) => {
  const rec = find(id);
  if (!rec) throw new ToolError(`No character with id ${id} (list_characters shows the ids).`);
  return { version: remember(rec), record: stripBookkeeping(rec), sheet: summarize(rec) };
};

// Checked like a save would be: names the stored character already had don't fail it.
export const checkCharacter = (input: unknown) => {
  const givenId = (input as { id?: unknown })?.id;
  return { sheet: summarize(parse(input, typeof givenId === "string" ? find(givenId) : undefined)) };
};

// `version`: what the agent read with get_character; without it, a new character is created.
// `stillWanted`: false once the call was given up (checked right before the write).
export const saveCharacter = (input: unknown, version: string | undefined, stillWanted: () => boolean) => {
  const givenId = (input as { id?: unknown })?.id;
  if (version && typeof givenId !== "string")
    throw new ToolError("The record's id is missing: keep the id from get_character to change that character (leave out the version only to create a new one).");
  const rec = parse(input, version && typeof givenId === "string" ? find(givenId) : undefined);
  if (!version && typeof givenId === "string" && find(givenId))
    throw new ToolError(`Character ${givenId} already exists: read it with get_character and pass its version, or leave out the id to create a new one.`);
  const id = version ? rec.id : genId();
  // a version waiting in a conflict (its main character is listed too): the player answers that one first;
  // an alternative whose main character is gone is a listed character like any other
  const mainId = mainIdOf(id);
  if (mainId !== null && find(mainId)) throw new ToolError("This is one of two versions of a character changed in two places: the player picks which to keep in the app. Edit the listed character instead.");
  if (version) checkVersionIsFor(version, id);
  const current = version ? find(id) : undefined;
  if (version && !current) throw new ToolError(`Character ${id} is gone (deleted meanwhile). Leave out the id and version to save it as a new character.`);
  // based on what the agent read: if the stored character changed since, it's kept beside the new one
  // (a stand-in base with other content makes the store do that), never overwritten
  const base = current ? (contentHash(current) === version ? current : { ...current, name: `${current.name}\u0000outdated` }) : undefined;
  if (!stillWanted()) throw new ToolError("The call was given up before saving; nothing changed.");
  const before = alternativesOf(id);
  store.upsert({ ...rec, id }, base);
  if (store.getState().saveFailed) throw new ToolError("The browser couldn't save the change (its storage is full or blocked). Nothing changed.");
  const saved = find(id)!;
  // a conflict this save made (one waiting already, from two devices, isn't the agent's)
  const conflict = alternativesOf(id) > before;
  return {
    id,
    version: remember(saved),
    ...(conflict ? { conflict: "The character also changed elsewhere since you read it: both versions are kept and the player picks one in the app. Read it again before further edits." } : {}),
    sheet: summarize(saved),
  };
};

// For the notices: a character as stored, and putting a deleted one back (it outranks its deletion
// marker). Only while it's still gone: if a sync brought it back meanwhile (another device's edit beats
// the deletion), that version stays, never overwritten. False then.
export const findCharacter = (id: string): CharacterRecord | undefined => find(id);
export const restoreCharacter = (rec: CharacterRecord): boolean => {
  if (find(rec.id)) return false;
  store.upsert(rec, rec); // if storage has it back after all, that version is kept beside it
  return !store.getState().saveFailed;
};

export const deleteCharacter = (id: string, version: string, stillWanted: () => boolean) => {
  checkVersionIsFor(version, id);
  const mainId = mainIdOf(id);
  if (mainId !== null && find(mainId)) throw new ToolError("This is one of two versions of a character changed in two places: the player picks which to keep in the app.");
  const current = find(id);
  if (!current) {
    if (store.getState().deletions[id]) return { deleted: id }; // already deleted (a repeated call)
    throw new ToolError(`No character with id ${id} (list_characters shows the ids).`);
  }
  if (contentHash(current) !== version) throw new ToolError("The character changed since you read it (or the version isn't from get_character): read it again before deleting.");
  if (!stillWanted()) throw new ToolError("The call was given up before deleting; nothing changed.");
  if (!store.remove(id, current)) throw new ToolError("The character changed since you read it: read it again before deleting.");
  if (store.getState().saveFailed || find(id)) throw new ToolError("The browser couldn't save the deletion (its storage is full or blocked). Nothing changed.");
  return { deleted: id };
};
