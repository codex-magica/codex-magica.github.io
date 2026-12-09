// What the user is told about the AI's work: one notice at a time, shown by AiNotices. The tools report
// into it (tabwire.ts); so does the connection, when another browser or device takes the AI over.
// A deletion's notice carries its undo, so nothing pushes it away: further deletions join it (one undo
// for all of them), and other notices wait until it's gone.

export type AiNotice =
  | { kind: "saved"; client: string; id: string; name: string; created: boolean; conflict: boolean }
  | { kind: "deleted"; client: string; names: string[]; restore: () => void }
  | { kind: "blocked"; client: string }
  | { kind: "elsewhere" };

type Shown = AiNotice & { key: number };

let current: Shown | null = null;
const waiting: AiNotice[] = []; // behind a deletion's notice
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const showAiNotice = (n: AiNotice): void => {
  if (current?.kind === "deleted" && n.kind === "deleted" && current.client === n.client) {
    // the same notice, grown (same key: it isn't redrawn, the focus stays on it)
    const first = current.restore;
    current = { ...n, names: [...current.names, ...n.names], restore: () => (first(), n.restore()), key: current.key };
  } else if (current?.kind === "deleted") {
    waiting.push(n);
    const drop = waiting.findIndex((w) => w.kind !== "deleted"); // never an undo
    if (waiting.length > 5 && drop >= 0) waiting.splice(drop, 1);
    return;
  } else current = { ...n, key: ++seq };
  emit();
};
export const dismissAiNotice = (key?: number): void => {
  if (!current || (key !== undefined && current.key !== key)) return;
  const next = waiting.shift();
  current = next ? { ...next, key: ++seq } : null;
  emit();
};
// A notice that no longer holds (the AI is back in this tab): gone, shown or waiting.
export const withdrawAiNotice = (kind: AiNotice["kind"]): void => {
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].kind === kind) waiting.splice(i, 1);
  if (current?.kind === kind) dismissAiNotice();
};
export const aiNotice = (): Shown | null => current;
export const subscribeAiNotice = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// Characters whose conflict came from an AI change (this page): the conflict popup words it so.
const aiConflicts = new Set<string>();
export const markAiConflict = (id: string): void => void aiConflicts.add(id);
export const isAiConflict = (id: string): boolean => aiConflicts.has(id);

// Characters the AI deleted (this page): a sheet that closes because of it says nothing of other
// devices (the AI's own notice, with its undo, tells what happened).
const aiDeleted = new Set<string>();
export const markAiDeleted = (id: string): void => void aiDeleted.add(id);
export const isAiDeleted = (id: string): boolean => aiDeleted.has(id);

// The marks describe what is happening now: a character that exists again (restored, or re-created)
// loses its deletion mark, and a conflict the player answered loses its AI mark. Called on roster changes.
export const settleAiMarks = (ids: Set<string>, conflicted: Set<string>): void => {
  for (const id of aiDeleted) if (ids.has(id)) aiDeleted.delete(id);
  for (const id of aiConflicts) if (!conflicted.has(id)) aiConflicts.delete(id);
};

// The AI app's name for the notices ("Claude"), or a general one.
export const clientName = (name: string | undefined): string => (name && name !== "Local" ? name : "Az AI-asszisztens");
