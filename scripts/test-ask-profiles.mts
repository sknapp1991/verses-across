/**
 * Ask AI links names to their profiles (my brother, hub 65500de8):
 * - the matcher: whole words, case-sensitive, longest name first, true and false hits ("Ra" and "Mara" never inside a
 *   word), the ambiguity rules (plain "Mary", "John", "James", "Joseph", "Herod" never link; fuller forms do; "Saul",
 *   "Mara", "Eli", "Lazarus" by context), first mention only, marked [[names]] read by their title;
 * - every profile in both sets is in the index with the right address (Character profiles at CHARACTERS_BASE#c=<id>,
 *   People at PEOPLE_PATH/<slug>), and a name in both goes to the Character profile;
 * - founders only: useProfileIndex runs the same check as ProfileSlot and loads the names only after it, the answer
 *   links only a finished answer, and no public component imports the lab, the people data or the character data;
 * - old Safari: no lookbehind in the matcher or the index.
 *
 *   npx tsx scripts/test-ask-profiles.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { CHARACTERS } from "../src/lib/characters";
import { PEOPLE } from "../src/lib/people-data";
import { CHARACTERS_PATH, PEOPLE_PATH, PRIVATE_LAB_SEGMENT } from "../src/lib/private-lab";
import { AMBIGUOUS, CHARACTERS_BASE, CHARACTERS_PUBLIC_PATH, makeProfileIndex, profileIndex } from "../src/lib/profile-index";
import { claim, entityProfile, findProfiles, firstMentions, newLinker } from "../src/lib/profile-match";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");

const { index, report } = makeProfileIndex();
ok(profileIndex() === profileIndex(), "the index is built once");

// --- every profile, at its address
ok(report.profiles === CHARACTERS.length + PEOPLE.length, `every profile is a target (${report.profiles})`);
for (const c of CHARACTERS) {
  const t = index.targets[`character:${c.id}`];
  ok(!!t && t.href === `${CHARACTERS_BASE}#c=${c.id}` && t.set === "character", `${c.id}: character link`);
}
for (const p of PEOPLE) {
  const t = index.targets[`person:${p.slug}`];
  ok(!!t && t.href === `${PEOPLE_PATH}/${p.slug}` && t.set === "person", `${p.slug}: people link`);
}
ok(CHARACTERS_BASE === CHARACTERS_PATH, "Character profiles open in the private lab for now");
ok(CHARACTERS_PUBLIC_PATH === "/characters", "the planned public address is /characters (docs/pop-culture-roadmap.md)");
const reachable = new Set(Object.values(index.aliases).flatMap((rs) => rs.map((r) => r.key)));
const unreached = Object.keys(index.targets).filter((k) => !reachable.has(k));
ok(unreached.length === 0, `every profile has at least one name (unreached: ${unreached.join(", ")})`);
for (const a of AMBIGUOUS) ok(!index.aliases[a], `"${a}" alone is not a name in the index`);
ok(report.overlaps.length === 0, `no name in both sets today (${report.overlaps.join(", ")})`);

// --- the matcher
const keys = (s: string) => findProfiles(index, s).map((h) => h.key);
const shown = (s: string) => findProfiles(index, s).map((h) => s.slice(h.start, h.end));
const has = (s: string, k: string, msg = s) => ok(keys(s).indexOf(k) >= 0, `finds ${k} in "${msg}" (got ${keys(s).join(", ") || "none"})`);
const none = (s: string, msg = s) => ok(keys(s).length === 0, `finds nothing in "${msg}" (got ${shown(s).join(", ")})`);

has("Moses led the people out of Egypt.", "character:moses");
has("David's psalms", "character:david");
has("Then Ra sailed the night sky.", "person:ra");
has("Mara tempted the Buddha under the tree.", "person:mara");
has("Enoch walked with God.", "person:enoch");
has("Plato and Aristotle", "person:aristotle");
has("Isaac Newton wrote on Daniel.", "person:isaac-newton");
has("Newton's commentary", "person:isaac-newton");
has("When Gandhi read the Sermon on the Mount", "person:mahatma-gandhi");
has("Hernán Cortés landed", "person:hernan-cortes");
has("al-Khidr meets Moses", "person:al-khidr");
has("Jesus Christ", "character:jesus");
has("Judas betrayed him", "character:judas-iscariot");
has("Jeroboam I set up calves", "character:jeroboam");
has("Saul of Tarsus", "character:paul");
has("Saul was the first king.", "character:saul");
has("Mary Magdalene saw him first", "character:mary-magdalene");
has("Mary, the mother of Jesus", "character:mary");
has("John the Baptist", "character:john-baptist");
has("the apostle John", "character:john-apostle");
has("James, son of Zebedee", "character:james-zebedee");
has("James the brother of the Lord", "character:james-brother");
has("Herod Antipas", "character:herod-antipas");
has("King Agrippa heard Paul", "character:agrippa");
has("Eli the priest", "character:eli");
has("Abram left Haran", "character:abraham");
ok(shown("Isaac Newton")[0] === "Isaac Newton", "the longest name wins (Isaac Newton, not Isaac)");

none("Maranatha and Kara"); // no hit inside a word
ok(keys("Maranatha, Kara").length === 0, "Ra and Mara never match inside a word");
none("the moses basket and a ra-ra skirt");
none("Amun-Ra");
none("Mary and Joseph went up to Jerusalem; John and James followed; Herod heard.");
none("Philip and Simon");
none("Thomas Aquinas, Stephen King, Matthew Henry, Adam Smith");
none("Jeroboam II");
none("Martin Luther King Jr.");
none("John Newton wrote Amazing Grace.");
none("Indira Gandhi");
none("Christmas Eve");
none("Babe Ruth");
none("Judah and Israel split.");
none("Eli, Eli, lama sabachthani");
none("Judas (not Iscariot) asked");
none("a lot of people; a job to do");
ok(keys("Saul was blinded on the road to Damascus").indexOf("character:saul") < 0, "Saul in a Paul answer is not King Saul");
ok(keys("Lazarus and the rich man").indexOf("character:lazarus") < 0, "the parable's Lazarus is not Lazarus of Bethany");
ok(keys("Lazarus of Bethany was raised").indexOf("character:lazarus") >= 0, "Lazarus of Bethany links");
ok(findProfiles(index, "Mara", "Naomi said, call me Mara.")[0]?.key === "character:naomi", "Mara with Naomi in the answer is Naomi");
ok(findProfiles(index, "Mara", "Mara tempted the Buddha.")[0]?.key === "person:mara", "Mara otherwise is People's Mara");

// --- marked names: the title first
ok(entityProfile(index, "Mary, mother of Jesus", "Mary") === "character:mary", "[[Mary, mother of Jesus|Mary]] is Mary");
ok(entityProfile(index, "Mary (mother of Jesus)", "Mary") === "character:mary", "[[Mary (mother of Jesus)|Mary]] is Mary");
ok(entityProfile(index, "Paul the Apostle", "Paul") === "character:paul", "[[Paul the Apostle|Paul]] is Paul");
ok(entityProfile(index, "Mary", "Mary") === null, "[[Mary]] alone links nothing");
ok(entityProfile(index, "Isaac Newton", "Newton") === "person:isaac-newton", "[[Isaac Newton|Newton]]");
ok(entityProfile(index, "Mount Sinai", "Sinai") === null, "a place has no profile");

// --- first mention only, across one answer
{
  const text = "Moses went up. Moses came down, and Ra rose. Moses again; Ra again.";
  const L = newLinker(index, text);
  const hits = firstMentions(L, text);
  ok(hits.length === 2 && text.slice(hits[0].start, hits[0].end) === "Moses" && hits[0].start === 0, "Moses linked once, at its first mention");
  ok(hits[1].key === "person:ra" && hits[1].start === text.indexOf("Ra"), "Ra linked once, at its first mention");
  ok(firstMentions(L, "Moses and Ra").length === 0, "later lines of the same answer link neither again");
  ok(claim(L, "character:aaron") && !claim(L, "character:aaron"), "a marked name claims its profile once");
  ok(JSON.stringify(L.order) === JSON.stringify(["character:moses", "person:ra", "character:aaron"]), "the Profiles row lists them in reading order");
  const L2 = newLinker(index, "x");
  ok(firstMentions(L2, "See Moses in Exodus 3:1", (a, b) => a < 9 && b > 4).length === 0, "a name inside a verse link or word card is left alone");
}

// --- cheap
{
  const big = ("Moses and Aaron went to Pharaoh; Mary Magdalene, Peter and Paul, Plato and Ra. ").repeat(80);
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) findProfiles(index, big);
  const ms = (performance.now() - t0) / 20;
  ok(ms < 20, `a ${big.length}-character answer is matched in ${ms.toFixed(2)} ms`);
}

// --- founders only, loaded after the check
const gate = read("src/components/founder-gate.tsx");
const hook = gate.slice(gate.indexOf("export function useProfileIndex"));
const slot = gate.slice(gate.indexOf("export function ProfileSlot"), gate.indexOf("export function useProfileIndex"));
ok(hook.length > 0 && hook.includes("const ok = useFounder();") && slot.includes("const ok = useFounder();"), "useProfileIndex runs the same founder check as ProfileSlot");
ok(hook.includes('const open = SITE_SIDE === "scriptures" && ok === true;') && slot.includes('const open = SITE_SIDE === "scriptures" && ok === true;'), "open only when the check passed, as ProfileSlot");
ok(hook.includes('import("@/lib/profile-index")') && hook.includes("if (!open) return;"), "the names load only after the check (dynamic import)");
ok(hook.includes("return open ? idx : null;"), "everyone else gets null");
const win = read("src/components/ai-window.tsx");
ok(win.includes("const profiles = useProfileIndex();"), "Ask AI takes the names from the founder hook");
ok(win.includes("profiles={chat.busy && i === chat.messages.length - 1 ? null : profiles}"), "only a finished answer is linked (no shifts while it streams)");
ok(win.includes("const L = profiles ? newLinker(profiles, stripEntities(text)) : undefined;"), "no names (null) = no linker = plain text, as before");
ok(win.includes("if (L && L.order.length)"), "the Profiles row shows only when something matched");
const ent = read("src/components/entity-link.tsx");
ok(ent.includes("{profile && ("), "a marked name's card shows a profile link only when given one");

// --- no public file imports the lab, the people data or the character data
const staticImports = (src: string) =>
  src
    .replace(/^import type [^;]*;/gm, "")
    .split("\n")
    .filter((l) => /^import\b/.test(l) || /^\s*} from /.test(l))
    .join("\n");
const PRIVATE = /["'](@\/lib\/|\.\.?\/(lib\/)?)(private-lab|people-data|characters|character-mentions|profile-index|people)["']/;
for (const f of ["src/components/ai-window.tsx", "src/components/founder-gate.tsx", "src/components/entity-link.tsx", "src/lib/profile-match.ts"]) {
  const src = read(f);
  ok(!PRIVATE.test(staticImports(src)), `${f}: no static import of the lab, people, characters or the index`);
  ok(!src.includes(PRIVATE_LAB_SEGMENT), `${f}: doesn't name the lab's address`);
}
ok(!/^import /m.test(read("src/lib/profile-match.ts")), "profile-match.ts holds no names and imports nothing");
const walk = (d: string): string[] =>
  readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(tsx?|mts)$/.test(e.name) ? [`${d}/${e.name}`] : []));
for (const f of walk("src")) {
  if (f === "src/lib/profile-index.ts") continue;
  ok(!/["'](@\/lib\/|\.\.?\/(lib\/)?)profile-index["']/.test(staticImports(read(f))), `${f}: doesn't import profile-index statically`);
}

// --- old Safari
for (const f of ["src/lib/profile-match.ts", "src/lib/profile-index.ts"]) ok(!/\(\?<[=!]/.test(read(f)), `${f}: no lookbehind`);

console.log(`${report.profiles} profiles, ${report.names} names indexed; left out alone: ${AMBIGUOUS.join(", ")}`);
console.log(fails ? `${fails} of ${checks} checks failed` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
