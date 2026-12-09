// What an AI agent reads to learn the character format: the guide (guide.md), the record's TypeScript
// types (the app's own source file, embedded at build time) and an example record (the engine's seed
// character), plus the numbers the guide refers to, read from the app's constants so they can't go stale.
import guide from "./guide.md?raw";
// oxlint-disable-next-line import/default -- a ?raw import: the file's text (vite)
import characterTypes from "../model/character.ts?raw";
// oxlint-disable-next-line import/default -- ?raw imports: the files' text (vite)
import attributesSrc from "../model/attributes.ts?raw";
// oxlint-disable-next-line import/default
import effectsSrc from "../model/effects.ts?raw";
// oxlint-disable-next-line import/default
import commonSrc from "../model/common.ts?raw";
// oxlint-disable-next-line import/default
import companionsSrc from "../model/companions.ts?raw";
// oxlint-disable-next-line import/default
import classDefSrc from "../model/classes/def.ts?raw";
// oxlint-disable-next-line import/default
import choicesSrc from "../model/choices.ts?raw";
import { STAT_KEYS } from "../model/attributes";
import { ATTR_MAX, BASE_KAP_PER_LEVEL, KAP_RATE, POINT_BUY_TOTAL } from "../engine/constants";
import { defaultRecord } from "../state/defaultRecord";
import { stripBookkeeping } from "../state/recordHash";

// One exported declaration (const, type or interface) from a source file's text, comments included: up
// to the `;` (const, type) or the closing brace (interface) at the outermost level. Line comments are
// skipped while scanning, so brackets or semicolons in them don't count.
export function declaration(src: string, name: string): string {
  const start = src.search(new RegExp(`^export (const|type|interface) ${name}\\b`, "m"));
  if (start < 0) throw new Error(`declaration ${name} not found`);
  const isInterface = src.startsWith("export interface", start);
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "/") {
      i = src.indexOf("\n", i);
      if (i < 0) break;
      continue;
    }
    if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") {
      depth--;
      if (isInterface && depth === 0) return src.slice(start, i + 1);
    } else if (c === ";" && depth === 0 && !isInterface) return src.slice(start, i + 1);
  }
  throw new Error(`declaration ${name} has no end`);
}

// The types character.ts refers to, from their own files.
const RELATED: [string, string, string[]][] = [
  ["model/attributes.ts", attributesSrc, ["STAT_KEYS", "Stat", "Stats"]],
  ["model/common.ts", commonSrc, ["SkillFok", "SkillCategory", "SkillDifficulty", "SkillInstanceRef"]],
  ["model/effects.ts", effectsSrc, ["Resource", "Pool", "CombatChannel", "DerivedKey", "Effect", "GrantEntry"]],
  ["model/companions.ts", companionsSrc, ["CompanionStats", "Companion"]],
  ["model/choices.ts", choicesSrc, ["SkillMode", "OptionDef", "ChoiceDef"]],
  ["model/classes/def.ts", classDefSrc, ["ClassDef"]],
];
export const relatedTypes = (): string => RELATED.map(([file, src, names]) => `// ${file}\n${names.map((n) => declaration(src, n)).join("\n\n")}`).join("\n\n");

// The whole guide, as get_format_guide returns it.
export const formatGuide = (): string =>
  `${guide}
## Numbers (from the app's rules constants)

- Attributes (pointBuy keys): ${STAT_KEYS.join(", ")}
- Point-buy total: ${POINT_BUY_TOTAL}; an attribute's absolute maximum: ${ATTR_MAX}
- KAP per level: ${BASE_KAP_PER_LEVEL} + Intelligence − the race's and the class's background cost
- KAP rates per allocated point: ${Object.entries(KAP_RATE)
    .map(([k, v]) => `${k} ${v}`)
    .join(", ")}

## Types (src/model/character.ts)

\`\`\`ts
${characterTypes.trim()}
\`\`\`

## Related types (the ones character.ts imports)

\`\`\`ts
${relatedTypes()}
\`\`\`

## Example: a complete level-1 character

\`\`\`json
${JSON.stringify(stripBookkeeping(defaultRecord), null, 1)}
\`\`\`
`;
