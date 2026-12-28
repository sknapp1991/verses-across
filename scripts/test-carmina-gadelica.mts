/**
 * Carmina Gadelica (scripts/import-carmina-gadelica.ts): the chapters match the catalog, the text is clean, and ten
 * whole pages read off the 1900 page images (five per volume) stand in it word for word and stop for stop.
 *
 *   npx tsx scripts/test-carmina-gadelica.mts
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "data", "texts", "carmina-gadelica", "carmichael");
let failed = 0;
let passed = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
};

type Ch = { title?: string; verses: { v: string; t: string }[] };
const catalog = JSON.parse(readFileSync(path.join(ROOT, "data", "catalog.json"), "utf8"));
const items = catalog.religions
  .flatMap((r: { id: string; collections: { id: string; items: { id: string; work: string; chapters: number }[] }[] }) => r.collections.flatMap((c) => c.items.map((i) => ({ ...i, shelf: `${r.id}/${c.id}` }))))
  .filter((i: { work: string }) => i.work === "carmina-gadelica");
const SECTIONS = ["invocations", "seasons", "labour", "incantations", "miscellaneous"];
check("on the European shelf, Scottish Gaelic", SECTIONS.every((b) => items.some((i: { id: string; shelf: string }) => i.id === b && i.shelf === "european/scottish-gaelic")));
check("version in the catalog", catalog.versions.some((v: { id: string; work: string }) => v.id === "carmichael" && v.work === "carmina-gadelica"));

const lines: string[] = [];
let poems = 0;
for (const b of SECTIONS) {
  const files = readdirSync(path.join(DIR, b));
  const want = items.find((i: { id: string }) => i.id === b)?.chapters;
  check(`${b}: ${files.length} chapters, catalog ${want}`, files.length === want);
  for (let c = 1; c <= files.length; c++) {
    const ch = JSON.parse(readFileSync(path.join(DIR, b, `${c}.json`), "utf8")) as Ch;
    poems++;
    check(`${b} ${c}: has a title`, !!ch.title && !/[A-Z]{4}/.test(ch.title), ch.title);
    ch.verses.forEach((v, k) => {
      const at = `${b} ${c}:${v.v}`;
      check(`${at}: numbered in order`, v.v === String(k + 1));
      // OCR marks and figures, the print's spacing before stops, empty lines, stray brackets
      const bad = /[^A-Za-z æé'.,;:!?()\[\]—\-"\n]|\s[;:!?]|\n\n|^\s|\s$|\s'\s|(^|\s)\d/.exec(v.t);
      check(`${at}: clean`, !bad, bad ? JSON.stringify(v.t.slice(Math.max(0, bad.index - 20), bad.index + 20)) : "");
      check(`${at}: brackets`, v.t.split("[").length === v.t.split("]").length, v.t);
      lines.push(...v.t.split("\n"));
    });
  }
}
check("216 poems", poems === 216, String(poems));

// Ten pages as printed (read on archive.org's page images of the 1900 printing).
const PAGES: Record<string, string> = {
  "vol 1 p. 17": "Grant us forgiveness,|Amen.|Grant to us Thine own forgiveness,|Thou merciful God of all,|Amen.|Anything that is evil to us,|Or that may witness against us|Where we shall longest be,|Illume it to us,|Obscure it to us,|Banish it from us,|Root it out of our hearts,|Ever, evermore, everlastingly,|Ever, evermore, everlastingly.|Amen.",
  "vol 1 p. 91": "God, give charge to Thy blessed angels,|To keep guard around this house to-night,|A band sacred, strong, and steadfast,|That will shield this soul-shrine from harm.|Safeguard Thou, God, this household to-night,|Themselves and their means and their fame,|Deliver them from death, from distress, from harm,|From the fruits of envy and of enmity.|Give Thou to us, O God of peace,|Thankfulness despite our loss,|To obey Thy statutes here below,|And to enjoy Thyself above.",
  "vol 1 p. 155": "Since drought has come upon the land,|And that we do not expect rarity,|A little of the substance of the summer,|Would we desire with the bread.|If that we are not to have it,|If thou mayest, do not detain us,|I am the servant of God's Son on Hogmanay,|Arise thyself and open the door.|Hogmanay here! Hogmanay here!",
  "vol 1 p. 221": "Whosoever would keep the Lord's Day,|Even would it be to him and lasting,|From setting of sun on Saturday|Till rising of sun on Monday.|He would obtain recompense therefrom,|Produce after the ploughs,|Fish on the pure salt-water stream,|Fish excelling in every river confluence.|The water of the Lord's Day mild as honey,|Whoso would partake of it as drink|Would obtain health in consequence|From every disease afflicting him.|The weeping of the Lord's Day is out of place,|A woman doing it is untimely;|Let her weep betimes on Monday,|But not weep once on the Lord's Day.|The wood of the Lord's Day is too soon.|In the pool it is pitiful,|Though its head should fall in char,|It would till Monday be dormant.|About noon on the Monday,|The wood will arise very quickly,|And by the great flood without|Hasten the story of my trouble.|Without any searching for lamb, sheep, kid or goat|That would not belong to the King in the cause.|It is now it ought to be burnt,|Without listening to the clamour of the stranger,|Nor to the blind babbling of the public.",
  "vol 1 p. 283": "Pastures smooth, long, and spreading,|Grassy meads aneath your feet,|The friendship of God the Son to bring you home|To the field of the fountains,|Field of the fountains.|Closed be every pit to you,|Smoothed be every knoll to you,|Cosy every exposure to you,|Beside the cold mountains,|Beside the cold mountains.|The care of Peter and of Paul,|The care of James and of John,|The care of Bride fair and of Mary Virgin,|To meet you and to tend you,|Oh! the care of all the band|To protect you and to strengthen you.",
  "vol 2 p. 31": "The charm of God is on thee now,|Thou shalt never know disgrace. [calamity]|Thou shalt go forth in name of thy King,|Thou shalt come in in name of thy Chief,|To the God of life thou now belongest wholly,|And to all the Powers together.|I place this charm early on Monday,|In passage hard, brambly, thorny,|Go thou out and the charm about thy body,|And be not the least fear upon thee.|Thou shalt ascend the crest of the hill|Protected thou shalt be behind thee,|Thou art the calm swan in battle,|Preserved thou shalt be amidst the slaughter,|Stand thou canst against five hundred,|And thine oppressors shall be seized.|The charm of God about thee!|The arm of God above thee!",
  "vol 2 p. 83": "I will pluck the figwort,|With the fruitage of sea and land,|The plant of joy and gladness,|The plant of rich milk.|As the King of kings ordained,|To put milk in pap and gland,|As the Being of life ordained,|To place substance in udder and kidney,|With milk, with milkiness, with butter milk,|With produce, with whisked whey, with milk-product,|With speckled female calves,|Without male calves,|With progeny, with joy, with fruitage,|With love, with charity, with bounty,",
  "vol 2 p. 139": "The spell made of Columba,|To the one cow of the woman,|For the 'crailleach,' for the gum disease,|For the bag, for the 'colg,'|For the indigestion (?);|For the flux disease,|For the cud disease,|For the 'mir' disease,|For the 'tolg' disease,|For the surfeit (?);|For the 'cil' disease,|For the 'mil' disease,|For the water disease,|For the red disease,|For the madness (?);|I will cleave the 'crailleach,'|I will cleave the gum disease,|I will cleave the bag,|I will cleave the 'colg,'|And I will kill the indigestion (?);|I will cleave the flux,|I will cleave the cud,|I will cleave the 'mir,'|I will cleave the 'tolg,'|And drive away the surfeit (?);|I will cleave the 'cil,'|I will cleave the 'mil,'|I will cleave the water,|I will cleave the red,|And wither will the madness (?).",
  "vol 2 p. 183": "I heard the sweet voice of the swans,|At the parting of night and day,|Gurgling on the wings of travelling,|Pouring forth their strength on high.|I quickly stood me, nor made I move,|A look which I gave from me forth|Who should be guiding in front?|The queen of luck, the white swan.|This was on the evening of Friday,|My thoughts were of the Tuesday—|I lost my means and my kinsfolk|A year from that Friday for ever.|Shouldst thou see a swan on Friday,|In the joyous morning dawn,|There shall be increase on thy means and thy kin,|Nor shall thy flocks be always dying. [decline for ever.]",
  "vol 2 p. 207": "Who is she the melodious lady-lord,|At the base of the knoll,|At the mouth of the wave?|Melodious lady-lord,|God-like in loveliness,|Daughter of a king,|Granddaughter of a king,|Great-granddaughter of a king,|Great-great-granddaughter of a king,|Great-great-great-granddaughter of a king,|Wife of a king,|Mother of a king,|Foster-mother of a king,|She lullabying a king,|And he under her plaid.|From Erin she travelled,|For Lochlann is bound,|May the Trinity travel with her|Whithersoever she goes—|Whithersoever she goes.",
};
const all = `\n${lines.join("\n")}\n`;
for (const [page, text] of Object.entries(PAGES)) check(`${page} as printed`, all.includes(`\n${text.split("|").join("\n")}\n`));

// stanzas: the Indigestion Spell (vol 2 p. 139) is six stanzas of five lines
const spell = Object.values(PAGES)[7].split("|");
const ch = readdirSync(path.join(DIR, "incantations")).map((f) => JSON.parse(readFileSync(path.join(DIR, "incantations", f), "utf8")) as Ch).find((c) => c.verses[0]?.t.startsWith(spell[0]));
check("Indigestion Spell: six stanzas of five", !!ch && ch.verses.length === 6 && ch.verses.every((v) => v.t.split("\n").length === 5), ch?.verses.map((v) => v.t.split("\n").length).join(","));

// a planted mistake is caught: a full stop for a comma on one page
const planted = all.replace("Thou merciful God of all,\nAmen.", "Thou merciful God of all.\nAmen.");
check("planted stop is caught", !planted.includes(`\n${PAGES["vol 1 p. 17"].split("|").join("\n")}\n`));

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
