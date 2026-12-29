/**
 * The Berean Standard Bible's Strong's tags (scripts/build-bsb-strongs.ts): how table rows become tags, and that each
 * tag lands on its own word in our verse, not an earlier copy of it.
 *   npx tsx scripts/test-bsb-strongs.mts   (the data checks need data/strongs/bsb)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanEnglish, placement, verseTags } from "./build-bsb-strongs";
import type { Tag } from "../src/lib/strongs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

const lex: Record<string, { kjv?: string }> = {
  H430: { kjv: "God" }, H853: { kjv: "(as such unrepresented in English)." }, H914: { kjv: "divide" }, H996: { kjv: "between" },
  H3556: { kjv: "star" }, H1: { kjv: "fight" }, H859: { kjv: "thou, you" }, H2: { kjv: "still" }, H5: { kjv: "for" },
  G3962: { kjv: "father" }, G3588: { kjv: "the, this, that, one, he, she, it, etc." }, G622: { kjv: "perish" }, G3361: { kjv: "not" },
  G2532: { kjv: "and, also" }, G4100: { kjv: "believe" },
};
const rows = (...r: [string, string | null][]) => r.map(([eng, num]) => ({ eng: ` ${eng} `, num }));
const tagsOf = (...r: [string, string | null][]) => verseTags(rows(...r), lex, new Map()).tags;

/* ---- marks taken off ---- */
eq(cleanEnglish(" [the] beginning "), "beginning", "brackets off, leading article left off");
eq(cleanEnglish(" No, ” he said "), "No,” he said", "quote mark closed up as in our text");
eq(cleanEnglish(" and “Praise "), "Praise", "no opening quote left at the front after the leading word goes");

/* ---- rows → tags ---- */
eq(tagsOf(["separate", "H914"], [". . .", "H996"]), [["separate", "H914", "H996"]], "“. . .” adds its number to the English just before");
eq(tagsOf(["God", "H430"], ["and", "H853"], [". . .", "H996"]), [["God", "H430"]], "“. . .” does not jump a row left untagged");
eq(tagsOf(["God", "H430"], ["-", "H853"], [". . .", "H996"]), [["God", "H430", "H996"]], "an untranslated row (“-”) in between is fine");
eq(tagsOf(["Father’s", "G3962"], [". . .", "G3588"]), [["Father’s", "G3962"]], "the article is never added as a second number");
eq(tagsOf(["He made", "H853"], ["the stars", "H3556"]), [["stars", "H3556"]], "H853 never carries English (Gen 1:16 “He made”)");
eq(tagsOf(["them", "H853"]), [], "not even its suffix's pronoun");
eq(tagsOf(["vvv", "G3361"], ["shall not perish", "G622"]), [["shall not perish", "G622", "G3361"]], "“vvv” goes to the next English");
eq(tagsOf(["vvv", "H853"], ["shall not perish", "G622"]), [["shall not perish", "G622"]], "… but never H853");
eq(tagsOf(["vvv", "G3361"], ["the", "G3588"], ["believes", "G4100"]), [["believes", "G4100"]], "… and only the very next English, even if that is left untagged");
eq(tagsOf(["the", "G3588"], ["of the", "G3588"], ["who", "G3588"]), [["who", "G3588"]], "the article only as “the”/“of the”: untagged; as “who”: kept");

/* ---- placement: the row's own word, not an earlier copy ---- */
{
  const text = "Fight for you; you be still.";
  const r = rows(["Fight", "H1"], ["for you", "H853"], ["you", "H859"], ["be still", "H2"]);
  const { tags, rowOf } = verseTags(r, lex, new Map());
  eq(tags.map((t) => t[0]), ["Fight", "you", "be still"], "H853 row left untagged");
  const p = placement(text, r, tags, rowOf);
  eq(p.truth, [0, 15, 19], "true offsets from the rows' words");
  eq(p.got, [0, 10, 19], "spans() would put “you” on the first one (the case the build leaves out)");
  const fine = rows(["Fight", "H1"], ["for", "H5"], ["you", "H859"]);
  const t2 = verseTags(fine, lex, new Map());
  const p2 = placement("Fight for you.", fine, t2.tags, t2.rowOf);
  eq(p2.got, p2.truth, "nothing left untagged in between: placed right");
}

/* ---- the built data ---- */
const dir = path.join(root, "data", "strongs", "bsb");
if (existsSync(dir)) {
  let h853 = 0, artSecond = 0, all = 0;
  for (const f of readdirSync(dir)) {
    const book: Record<string, Tag[]> = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
    for (const list of Object.values(book))
      for (const t of list) {
        all++;
        if (t.slice(1).includes("H853")) h853++;
        if (t.slice(2).includes("G3588")) artSecond++;
      }
  }
  ok(all > 300000, `bsb: tags built (${all})`);
  eq([h853, artSecond], [0, 0], "bsb: no H853 anywhere, no article as a second number");
  const gen = JSON.parse(readFileSync(path.join(dir, "gen.json"), "utf8"))["1:16"] as Tag[];
  ok(!gen.some((t) => t[0] === "He made"), "Gen 1:16: “He made” untagged");
} else console.log("(data/strongs/bsb missing: data checks skipped)");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
