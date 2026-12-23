/**
 * Settling a scanned book's OCR by a vote of other readings: the machinery of the "books from scans alone" in
 * scripts/import-christian.ts (Theologia Germanica, The Interior Castle, The Dark Night of the Soul), copied here
 * unchanged so other importers can use it (scripts/import-psychology.ts). archive.org's OCR of one scan is the base;
 * each word is settled by the readings of other scans of the same setting (weight 1) and of other editions (weight
 * 0.5, ties only); what no vote settles is listed for a look at the page images.
 */
import { alignTokens, keyOf, lev } from "./ocr-merge";


export type DLine = { page: number; x: number; top: number; h: number; t: string; boxes: number[][] };

/** archive.org's djvu.xml → its lines, page by page (page = place in the book's PDF, from 0). */
export function djvuLines(xml: string): DLine[][] {
  const ent = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return xml
    .split("<OBJECT")
    .slice(1)
    .map((o, page) =>
      [...o.matchAll(/<LINE>([\s\S]*?)<\/LINE>/g)].flatMap((m) => {
        const ws = [...m[1].matchAll(/coords="(\d+),(\d+),(\d+),(\d+)[^"]*"[^>]*>([^<]*)</g)].map((w) => ({ b: [+w[1], +w[4], +w[3], +w[2]], t: ent(w[5]).trim() })).filter((w) => w.t);
        if (!ws.length) return [];
        const top = Math.min(...ws.map((w) => w.b[1]));
        return [{ page, x: Math.min(...ws.map((w) => w.b[0])), top, h: Math.max(...ws.map((w) => w.b[3])) - top, t: ws.map((w) => w.t).join(" "), boxes: ws.map((w) => w.b) }];
      }),
    );
}

/** Windows OCR output (scripts/windows-ocr.ps1) → the text of each page. */
export const OPEN = /^["“‘'`(\[]+$/;
/** Text → words, a line's broken word joined again, lone stops and marks attached to their word. */
export function tokens(text: string, join: (a: string, b: string) => string): string[] {
  const t = text.replace(/([A-Za-z]+) ?[-‐¬]\s*\n\s*([a-z]+)/g, (_, a: string, b: string) => join(a, b));
  return attach(midHyphens(t).replace(/—(?=\S)/g, "— ").split(/\s+/).filter(Boolean));
}
export function attach(ws: string[]): string[] {
  const out: string[] = [];
  let pending = "";
  for (const w of ws) {
    if (OPEN.test(w)) pending += w;
    else if (keyOf(w) === "" && !/\d/.test(w) && out.length && !pending) out[out.length - 1] += w;
    else {
      out.push(pending + w);
      pending = "";
    }
  }
  if (pending) out.push(pending);
  return out;
}

/** The form a reading is compared in: one kind of quotation mark, no space. */
export const norm = (w: string) =>
  w
    .replace(/[“”″]/g, '"')
    .replace(/[‘’`]/g, "'")
    .replace(/''/g, '"')
    // footnote marks: raised signs, and figures after a stop
    .replace(/[\^*■•®°¹²³†‡]+/g, "")
    .replace(/([.,;:!?'"\])])\d{1,2}(?=['"\])]*$)/, "$1")
    .replace(/([.,;:!?]['"]+)[?!.]+$/, "$1");

/** A witness: another reading of the same page images or printing (weight 1), or of another edition (weight 0.5, which only breaks ties). */
export type Witness = { name: string; words: string[]; weight?: number };
export type Doubt = { at: number; base: string; readings: string[]; kind: "word" | "extra" | "missing" | "dropped"; chosen: string };

/**
 * The base reading's words settled by the witnesses. Each word: the reading with the most weight (the base's own
 * weighs 1 and wins ties); a base word no witness has, where the witnesses go straight from the word before to the
 * word after, is dropped (margin marks, stains, footnote figures); words the witnesses have between two of the base's
 * are put in when witnesses of weight 2 or more have them and none says otherwise — but never across a page turn,
 * where running heads and footnotes stand. Double quotation marks are counted in the gaps between words and voted on
 * there. Every place where the reading taken is not plainly supported is listed.
 */
export function settle(base0: string[], pageOf: number[], witnesses0: Witness[], vocab: Map<string, number>) {
  const B = unquote(base0, true);
  const base = B.words;
  const Ws = witnesses0.map((w) => unquote(w.words));
  const wt = witnesses0.map((w) => w.weight ?? 1);
  const witnesses = witnesses0.map((w, k) => ({ name: w.name, words: Ws[k].words }));
  const maps = witnesses.map((w) => fill(alignTokens(base.map(keyOf), w.words.map(keyOf))));
  const gapVote = (g: number) => {
    // g: the gap before base word g (0..base.length)
    const c = new Map<number, number>([[B.q[g], 1]]);
    for (const [k, m] of maps.entries()) {
      const a = g > 0 ? m[g - 1] : -1;
      const b = g < base.length ? m[g] : -1;
      if ((g === 0 || a >= 0) && (g === base.length || b >= 0) && (g === 0 || g === base.length || b === a + 1)) {
        const x = Ws[k].q[g === 0 ? b : a + 1];
        c.set(x, (c.get(x) ?? 0) + wt[k]);
      }
    }
    let best = B.q[g];
    for (const [x, n] of c) if (n > c.get(best)!) best = x;
    return best;
  };
  const Q = (n: number) => Array<string>(n).fill('"');
  const known = (w: string) => keyOf(w.replace(/['’]s\b/g, "")) !== "" && vocab.has(keyOf(w.replace(/['’]s\b/g, "")));
  const doubts: Doubt[] = [];
  const out: string[][] = base.map(() => []);
  let changed = 0;
  let added = 0;
  let dropped = 0;
  for (let i = 0; i < base.length; i++) {
    const b = norm(base[i]);
    if (i === 0) out[i].push(...Q(gapVote(0)));
    // (half a word broken at a page's end, in a witness, says nothing; nor does the other half, after the page turn)
    const half = (r: string) => keyOf(r).length < keyOf(b).length && (keyOf(b).startsWith(keyOf(r)) || keyOf(b).endsWith(keyOf(r))) && vocab.has(keyOf(b)) && (pageOf[i] !== pageOf[i + 1] || pageOf[i] !== pageOf[i - 1]);
    const rs = maps.map((m, k) => (m[i] >= 0 ? norm(witnesses[k].words[m[i]]) : "")).map((r) => ((/[A-Za-z]-$/.test(r) && !/-$/.test(b)) || (r && half(r)) ? "" : r));
    if (!rs.some(Boolean)) {
      // nothing to stand against: is the place empty in the witnesses?
      const empty = maps.reduce((n, m, k) => {
        let a = i - 1;
        while (a >= 0 && m[a] < 0) a--;
        let c = i + 1;
        while (c < base.length && m[c] < 0) c++;
        return n + (a >= 0 && c < base.length && m[c] - m[a] === 1 && pageOf[a] === pageOf[i] ? wt[k] : 0);
      }, 0);
      if ((keyOf(b) === "" && !/\d/.test(b)) || empty >= 1.5) {
        if (keyOf(b) !== "") {
          dropped++;
          doubts.push({ at: i, base: b, readings: rs, kind: "dropped", chosen: "" });
        }
      } else {
        doubts.push({ at: i, base: b, readings: rs, kind: "extra", chosen: b });
        out[i].push(b);
      }
    } else {
      const votes = new Map<string, number>([[b, 1]]);
      rs.forEach((r, k) => r && votes.set(r, (votes.get(r) ?? 0) + wt[k]));
      let best = b;
      for (const [r, n] of votes) if (n > votes.get(best)! || (n === votes.get(best)! && r !== best && !known(best) && known(r) && keyOf(best) !== keyOf(r))) best = r;
      // a base reading that is not a word, against one that is
      if (best === b && votes.get(b)! < 2 && !known(b) && keyOf(b) !== "") {
        const w = rs.find((r) => r && known(r));
        if (w) best = w;
      }
      // a reading that is no word (or a rare one), which the OCRs share, against a witness's common word a letter or two away ("thev", "bv")
      const count = (w: string) => vocab.get(keyOf(w.replace(/['’]s\b/g, ""))) ?? 0;
      if (keyOf(best).length > 1 && count(best) < 50) {
        const w = rs.find((r) => r && count(r) > 100 * Math.max(1, count(best)) && lev(keyOf(r), keyOf(best), 2) <= (keyOf(best).length > 3 ? 2 : 1) && /^[A-Z]/.test(r) === /^[A-Z]/.test(best));
        if (w) best = w;
      }
      // a capital the witnesses put on a word the base has in small letters is their misplacing, mostly at a page's turn
      if (best !== b && best.toLowerCase() === b.toLowerCase() && /^[a-z]/.test(b) && /^[A-Z]/.test(best)) best = b;
      if (best !== b) changed++;
      const support = rs.reduce((n, r, k) => n + (r === best ? wt[k] : 0), 0);
      const rival = [...votes].some(([r, n]) => r !== best && n >= votes.get(best)!);
      const misread = !known(b) && known(best) && keyOf(best) !== "";
      if (support === 0 || rival || (best !== b && support < 2 && !misread)) doubts.push({ at: i, base: b, readings: rs, kind: "word", chosen: best });
      out[i].push(best);
    }
    // words the witnesses have after this one which the base lacks
    if (i + 1 < base.length && pageOf[i] === pageOf[i + 1]) {
      const runs = maps.map((m, k) => (m[i] >= 0 && m[i + 1] > m[i] + 1 && m[i + 1] - m[i] <= 4 ? witnesses[k].words.slice(m[i] + 1, m[i + 1]).map(norm).join(" ") : m[i] >= 0 && m[i + 1] === m[i] + 1 ? "" : null));
      const weight = new Map<string, number>();
      runs.forEach((r, k) => r !== null && weight.set(r, (weight.get(r) ?? 0) + wt[k]));
      for (const [r, n] of weight) {
        if (!r || !r.split(" ").some((w) => /[A-Za-z0-9]/.test(w))) continue;
        const against = weight.get("") ?? 0;
        if (n >= 2 && against < 1) {
          out[i].push(...r.split(" "));
          added++;
          doubts.push({ at: i, base: "", readings: runs.map((x) => x ?? ""), kind: "missing", chosen: r });
        } else if (n >= 1.5) {
          doubts.push({ at: i, base: "", readings: runs.map((x) => x ?? ""), kind: "missing", chosen: "" });
        }
      }
    }
    out[i].push(...Q(gapVote(i + 1)));
  }
  return { out, doubts, changed, added, dropped };
}

/** Words left unpaired between two paired ones, as many on each side: paired in order (a misread word is still that word). */
export function fill(map: Int32Array) {
  let prev = -1;
  for (let i = 0; i <= map.length; i++) {
    if (i < map.length && map[i] < 0) continue;
    const a = prev;
    const b = i;
    if (b - a > 1) {
      const from = a >= 0 ? map[a] : -1;
      const to = b < map.length ? map[b] : -1;
      if (from >= -1 && to > from && to - from === b - a) for (let k = a + 1; k < b; k++) map[k] = from + (k - a);
    }
    prev = i;
  }
  return map;
}

/**
 * How to close a word broken at a line's end: as the same word is written where it is not broken — in this book,
 * or in other printings (`refs`) — else by the dictionary (closed up if that is a word, or the halves are not).
 */
export function hyphenRule(own: string, refs: string[], vocab: Map<string, number>) {
  const k = (w: string) => keyOf(w).replace(/f/g, "s");
  const hyph = new Map<string, number>();
  const closed = new Map<string, number>();
  for (const r of [own, ...refs]) {
    const body = r.replace(/[A-Za-z]+[-‐¬]\s*\n\s*[a-z]+/g, " ");
    for (const m of body.matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)) {
      const parts = m[0].split("-");
      if (parts.length === 2) hyph.set(k(parts[0]) + "|" + k(parts[1]), (hyph.get(k(parts[0]) + "|" + k(parts[1])) ?? 0) + 1);
      else if (parts.length === 1) closed.set(k(m[0]), (closed.get(k(m[0])) ?? 0) + 1);
    }
  }
  return (a: string, b: string) => {
    const h = hyph.get(k(a) + "|" + k(b)) ?? 0;
    const c = closed.get(k(a + b)) ?? 0;
    if (h > c) return `${a}-${b}`;
    if (c > h) return a + b;
    return vocab.has(keyOf(a + b)) || !(vocab.has(keyOf(a)) && vocab.has(keyOf(b))) ? a + b : `${a}-${b}`;
  };
}

/** A hyphen in the middle of a line that OCR set apart from its word ("well -pleasing", "creature- nature"). */
export const midHyphens = (t: string) => t.replace(/([A-Za-z]) ?- (?=[a-z])/g, "$1-").replace(/([A-Za-z]) -(?=[a-z])/g, "$1-");

/** Double quotation marks set by their order in the paragraph: odd ones open (close up to the next word), even ones close. */
export function quotes(t: string) {
  let open = false;
  return t
    .replace(/ ?" ?/g, (m, at: number, all: string) => {
      open = !open;
      const start = at === 0;
      const end = at + m.length === all.length;
      return open ? `${start ? "" : " "}"` : `"${end ? "" : " "}`;
    })
    .replace(/" ([.,;:?!)\]])/g, '"$1')
    .replace(/([(\[]) "/g, '$1"')
    .replace(/([—-]) "/g, '$1"')
    .replace(/" ([—])/g, '"$1');
}

/** Words without their double quotation marks, and how many marks stand in each gap (q[g]: before word g). */
export function unquote(ws: string[], keep = false) {
  const words: string[] = [];
  const q: number[] = [0];
  for (const w0 of ws) {
    const w = norm(w0);
    const lead = /^"*/.exec(w)![0].length;
    const core = w.replace(/^"+/, "");
    const inner = core.replace(/"+$/, "");
    const trail = core.length - inner.length;
    if (!inner.replace(/"/g, "") && !keep) {
      q[q.length - 1] += lead + trail;
      continue;
    }
    q[q.length - 1] += lead;
    words.push(inner);
    q.push(trail);
  }
  return { words, q };
}

/** Verses as tokens (a double quotation mark is a token "\""): marks a verse ends with that close nothing are moved to the next one. */
export function balance<T>(verses: T[][], str: (t: T) => string) {
  const count = (ts: T[]) => ts.reduce((a, x) => a + str(x).split('"').length - 1, 0);
  for (let v = 0; v + 1 < verses.length; v++) {
    const t = verses[v];
    let k = t.length;
    while (k > 0 && str(t[k - 1]) === '"') k--;
    const keep = count(t.slice(0, k)) % 2;
    const moved = t.splice(k + keep);
    verses[v + 1].unshift(...moved);
  }
  return verses;
}

/** Lines → words, each with its line: words broken at a line's end joined, lone stops and marks put with their word. */
export function lineWords(lines: { t: string; kind: string }[], join: (a: string, b: string) => string, fix: (w: string) => string = (w) => w) {
  const words: string[] = [];
  const lineOf: number[] = [];
  for (const [i, l] of lines.entries()) {
    for (const x of midHyphens(l.t).replace(/—(?=\S)/g, "— ").replace(/ +([-‐¬])$/, "$1").split(/\s+/).filter(Boolean)) {
      words.push(fix(x));
      lineOf.push(i);
    }
  }
  const W: { w: string; line: number }[] = [];
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    const l = lineOf[i];
    if (/[A-Za-z][-‐¬]$/.test(w) && i + 1 < words.length && lineOf[i + 1] !== l && /^[a-z]/.test(words[i + 1]) && lines[lineOf[i + 1]].kind === lines[l].kind) {
      w = fix(join(w.slice(0, -1), words[i + 1]));
      i++;
    }
    if (/^["“‘'`(\[]+$/.test(w) && i + 1 < words.length) {
      words[i + 1] = w + words[i + 1];
      continue;
    }
    if (keyOf(w) === "" && !/\d/.test(w) && W.length && lineOf[i] === W.at(-1)!.line) {
      W.at(-1)!.w += w;
      continue;
    }
    W.push({ w, line: l });
  }
  return W;
}

/**
 * The 1921 Interior Castle's joined "ct", which both OCRs misread ("fa6t", "refled:", "effe&s", "intelleAs"): an unknown
 * word that becomes a known one with "ct" in the misread's place.
/** The list of what the vote left unsettled, one line each: kind, PDF page, the base's word, the witnesses', the reading kept. */
export function doubtList(r: ReturnType<typeof settle>, words: string[], pageOf: (i: number) => number) {
  const around = (i: number) => words.slice(Math.max(0, i - 4), i + 5).map((x, k) => (k === Math.min(4, i) ? `[${x}]` : x)).join(" ");
  return r.doubts.map((d) => `${d.kind}\tpdf page ${pageOf(d.at)}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n");
}

/**
 * A table of readings settled from the page images: "ref|as the vote left it|as printed", one per line ("#" lines are
 * notes). The old text must stand exactly once in the verse (ref "c:v"; v 0 is the chapter's title or note).
 */
export function applyRead(name: string, table: string, get: (ref: string) => { t: string; set: (t: string) => void } | undefined) {
  let n = 0;
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    // ("\n" stands for a paragraph break inside a verse, "¦" for a "|" in the text)
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/¦/g, "|").replace(/\\n/g, "\n"));
    const v = get(ref);
    if (!v) throw new Error(`${name}: no verse ${ref}`);
    const at = v.t.indexOf(bad);
    if (at < 0 || v.t.indexOf(bad, at + 1) >= 0) throw new Error(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
    v.set(v.t.slice(0, at) + good + v.t.slice(at + bad.length));
    n++;
  }
  console.log(`${name}: ${n} readings from the page images`);
}

// ── Theologia Germanica, tr. Susanna Winkworth: the Golden Treasury edition of 1893, from archive.org's scan ──
