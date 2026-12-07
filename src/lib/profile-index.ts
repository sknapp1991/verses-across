/**
 * The names Ask AI links to a profile (my brother, hub 65500de8), with the rules that keep false hits out. Loaded by
 * founder-gate.tsx useProfileIndex only after the founder check, never imported statically by a public component:
 * it names the private lab's addresses and carries both name lists.
 *
 * Two sets: the hundred Character profiles (characters.ts, at CHARACTERS_BASE#c=<id>) and People in the articles
 * (people-data.ts, at PEOPLE_PATH/<slug>). A name in both goes to the Character profile (the Bible person; there is
 * no such overlap today: Enoch, for one, has only a People profile).
 *
 * Ambiguous names are left out on purpose: "Mary", "John", "James", "Joseph", "Herod", "Philip", "Agrippa" and
 * "Simon" have several Bible people (only a fuller form links: "Mary Magdalene", "John the Baptist", "Herod
 * Antipas"); "Judah" is far more often the tribe or kingdom; "Israel", "Edom", "Levi", "Simeon", "Zechariah",
 * "Jonas", "Jeremy", "Juda" and Joshua's "Jesus" are other people or places as often as not.
 */
import { CHARACTERS, type Character } from "./characters";
import { PEOPLE } from "./people-data";
import { CHARACTERS_PATH, PEOPLE_PATH } from "./private-lab";
import { buildIndex, type AliasRule, type ProfileIndex, type ProfileTarget } from "./profile-match";

/**
 * Where the Character profiles open. They graduate Jan 5 (private-lab.ts PRIVATE_STATUS) to a short top-level
 * address, /characters (docs/pop-culture-roadmap.md "URL pattern" and "Addresses"). On that day: set this to
 * CHARACTERS_PUBLIC_PATH (the view reads the same #c=<id>), and, if character links should show to everyone, split
 * the character names out of this file into one any reader may load (People stays founder-only until it graduates).
 */
export const CHARACTERS_PUBLIC_PATH = "/characters";
export const CHARACTERS_BASE: string = CHARACTERS_PATH;

export const characterHref = (id: string) => `${CHARACTERS_BASE}#c=${id}`;
export const personHref = (slug: string) => `${PEOPLE_PATH}/${slug}`;

/** Names that alone could be more than one profile or not a person at all: never linked on their own. */
export const AMBIGUOUS = ["Mary", "John", "James", "Joseph", "Herod", "Philip", "Agrippa", "Herod Agrippa", "Simon", "Judah", "Mark"];
/** Other names in characters.ts `also` that are left out (another person, a nation, or a place as often as not). */
const SKIP_ALSO = ["Israel", "Edom", "Levi", "Simeon", "Simon", "Zechariah", "Jonas", "Jeremy", "Juda", "Judas", "Jesus", "Mara", "Herod the king", "Joses"];

/** Fuller forms and other spellings to add, by character id. */
const EXTRA: Record<string, string[]> = {
  mary: ["Mary the mother of Jesus", "Mary, the mother of Jesus", "Virgin Mary", "Mary (mother of Jesus)"],
  "joseph-nazareth": ["Joseph, husband of Mary", "Joseph the husband of Mary", "Saint Joseph"],
  "joseph-arimathea": ["Joseph of Arimathea"],
  joseph: ["Joseph son of Jacob", "Joseph, son of Jacob", "Joseph the son of Jacob", "Joseph (Genesis)"],
  judah: ["Judah son of Jacob", "Judah, son of Jacob", "Judah the son of Jacob", "Judah (son of Jacob)"],
  "john-baptist": ["John the Baptizer"],
  "john-apostle": ["John the Apostle", "John the apostle", "apostle John", "Apostle John", "John the Evangelist", "John the son of Zebedee", "John son of Zebedee"],
  "james-zebedee": ["James the Great", "James the Greater", "James the son of Zebedee", "James son of Zebedee"],
  "james-brother": ["James the Just", "James the brother of Jesus", "James the brother of the Lord", "James brother of Jesus"],
  "philip-apostle": ["Philip the Apostle", "apostle Philip", "Apostle Philip"],
  "judas-iscariot": ["Judas"],
  jeroboam: ["Jeroboam"],
  pilate: ["Pilate"],
  "herod-antipas": ["Antipas"],
  "herod-agrippa": ["Agrippa I"],
  agrippa: ["Agrippa II", "Herod Agrippa II"],
  peter: ["Simon Peter", "Saint Peter"],
  paul: ["Saint Paul", "Paul the Apostle"],
  jesus: ["Jesus Christ", "Jesus of Nazareth"],
  elisabeth: ["Elizabeth"],
  priscilla: ["Prisca"],
};

/** Per-name rules (characters and people alike): what rules a reading out. */
const RULES: Record<string, Omit<AliasRule, "key">> = {
  // King Saul, unless the answer is about Paul ("Saul of Tarsus" always means Paul)
  Saul: { unless: /\b(Paul|Tarsus|Damascus|Ananias|Gamaliel|Barnabas|Stephen|Pharisee)|persecut/ },
  // "Eli, Eli, lama sabachthani" is Jesus' cry, not the priest
  Eli: { notBefore: /^,?[  ]*(Eli|lama|lema)\b/i, notAfter: /\bEli,?[  ]*$/ },
  // the rich man's Lazarus is a parable's
  Lazarus: { unless: /\brich man\b|Abraham['’]s bosom|\bDives\b/ },
  // Rahab is also a sea monster (Psalm 89, Isaiah 51)
  Rahab: { unless: /\b(sea monster|Leviathan|dragon)\b/ },
  Eve: { notAfter: /\b(Christmas|Year['’]s|Years|Hallows['’]?|Easter)[  ]+$/ },
  Ruth: { notAfter: /\bBabe[  ]+$/ },
  Elizabeth: { notAfter: /\b(Queen|Princess)[  ]+$/ },
  Judas: { notBefore: /^,?[  ]*\(?(not|son|the son|brother|the brother|of Galilee|the Galilean|called|also called|surnamed)\b/ },
  Thomas: { notBefore: /^[  ]+(à|a)[  ]+Kempis/ },
  Augustine: { notBefore: /^[  ]+of[  ]+Canterbury/ },
  // Antipas the martyr of Pergamum (Revelation 2:13), not Herod Antipas
  Antipas: { unless: /Pergam|martyr|witness/ },
  // a plain "Jeroboam" in an answer about Jeroboam II is his
  Jeroboam: { unless: /Jeroboam II\b/ },
  // Aquila the Greek translator of the Hebrew Bible, not Priscilla's husband
  Aquila: { unless: /translat|version|Septuagint|Greek Old Testament/ },
  // the kingdom of Lydia, not the seller of purple
  Lydia: { unless: /kingdom|Croesus|Sardis|Lydian/ },
  Jesus: { notBefore: /^[  ]+(ben|bar)\b/ },
};

/** "James, son of Zebedee" → also "James son of Zebedee", "James the son of Zebedee", "James, the son of Zebedee". */
function variants(name: string): string[] {
  const out = [name];
  const m = /^([^,]+), (.+)$/.exec(name);
  if (m) out.push(`${m[1]} ${m[2]}`, `${m[1]} the ${m[2]}`, `${m[1]}, the ${m[2]}`);
  return out;
}

const alsoOf = (c: Character) =>
  (c.also ?? "")
    .split(",")
    .map((s) => s.replace(/\([^)]*\)/g, "").trim())
    .filter((s) => s && SKIP_ALSO.indexOf(s) < 0);

export type IndexReport = { profiles: number; names: number; skipped: string[]; overlaps: string[] };

/** The index, and what went into it (for the tests and the report). */
export function makeProfileIndex(): { index: ProfileIndex; report: IndexReport } {
  const targets: ProfileTarget[] = [];
  const aliases: Record<string, AliasRule[]> = {};
  const skipped: string[] = [];
  const overlaps: string[] = [];
  // a bare surname of People ("Newton" of Isaac Newton): not after another name ("John Newton")
  const surnames = new Set<string>();
  for (const p of PEOPLE) for (const a of p.aka) if (p.name.split(" ").length > 1 && p.name.endsWith(a)) surnames.add(a);
  const add = (alias: string, key: string, fromPeople = false) => {
    if (AMBIGUOUS.indexOf(alias) >= 0) {
      if (skipped.indexOf(alias) < 0) skipped.push(alias);
      return;
    }
    const prev = aliases[alias];
    if (prev) {
      if (prev[0].key !== key && overlaps.indexOf(alias) < 0) overlaps.push(alias);
      return; // first set wins: characters are added before people
    }
    aliases[alias] = [{ key, ...(RULES[alias] ?? {}), ...(fromPeople && surnames.has(alias) ? { surname: true } : {}) }];
  };
  for (const c of CHARACTERS) {
    const key = `character:${c.id}`;
    targets.push({ key, name: c.name, href: characterHref(c.id), set: "character" });
    for (const n of variants(c.name).concat(alsoOf(c), EXTRA[c.id] ?? [])) add(n, key);
  }
  for (const p of PEOPLE) {
    const key = `person:${p.slug}`;
    targets.push({ key, name: p.name, href: personHref(p.slug), set: "person" });
    for (const n of [p.name].concat(p.aka)) {
      add(n, key, true);
      // "al-Khidr" also as "Al-Khidr" (a sentence's first word)
      if (/^al-/.test(n)) add(`A${n.slice(1)}`, key, true);
    }
  }
  // "Mara": Naomi's other name (Ruth 1:20) when the answer is about her, else the Buddhist Mara of People
  if (aliases.Mara) {
    const naomi: AliasRule = { key: "character:naomi", when: /\b(Naomi|Ruth|Marah)\b/ };
    aliases.Mara = [naomi, { ...aliases.Mara[0], unless: naomi.when }];
  }
  const names = Object.keys(aliases).length;
  return { index: buildIndex(targets, aliases), report: { profiles: targets.length, names, skipped, overlaps } };
}

let built: ProfileIndex | null = null;
/** Built once per page load. */
export function profileIndex(): ProfileIndex {
  return (built ??= makeProfileIndex().index);
}
