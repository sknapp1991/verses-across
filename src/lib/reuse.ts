/**
 * "Reuse this text" (Dec 30, the owner: "anything else to help people take from us to build their own"): which
 * versions anyone may take a whole copy of, in what formats, under what licence, and the credit line to copy.
 * Safe for client and server. The downloads themselves: src/app/api/reuse/[work]/[file]/route.ts (formats in
 * src/lib/reuse-export.ts); the pages: src/app/reuse/page.tsx and src/app/reuse/[version]/page.tsx.
 *
 * A copy is offered only where the licence plainly allows passing it on: public domain, CC0, CC BY, CC BY-SA (and our
 * own AI translations under the licence each states). Non-commercial, site-only, informal or verbatim-only
 * permissions, and a public-domain status we haven't been able to confirm: no copy, and the page says why.
 *
 * The country limits, held texts, name rules and notices below were read by hand from each version's licenseNote and
 * LICENSES.md (Dec 30, after review), not guessed from the wording at run time; scripts/test-reuse.mts scans every
 * public-domain version's notes for words of a country limit or doubt and fails on any not sorted here.
 */
import type { Version } from "./schema";
import { AS_PUBLISHED_TERMS, sourceSite } from "./as-published";
import errata from "../../data/reuse-errata.json";

export const REPO = "https://github.com/sknapp1991/verses-across";
/** GitHub's own zip of the whole repository (texts, data, scripts). */
export const REPO_ZIP = `${REPO}/archive/refs/heads/main.zip`;

export type ReuseFormat = "txt" | "json" | "usfm";
export const FORMAT_LABEL: Record<ReuseFormat, string> = { txt: "Plain text", json: "JSON", usfm: "USFM" };

/**
 * Public domain only in some places, by the source's (or our) account: the terms say where. Every version whose
 * licence line, credit or note says "public domain in the US" is limited to the United States (usOnly), and so is
 * every Project Gutenberg text (Project Gutenberg judges public domain by US law).
 */
export const PD_WHERE: Record<string, string> = {
  kjv: "Public domain outside the United Kingdom; in the UK the King James Version is under Crown letters patent.",
  bbe: "Public domain in the United States (published there without a copyright notice); its status elsewhere is less certain.",
  "cek-2019": "Public domain outside Myanmar, by eBible.org’s account; copyright may apply inside Myanmar.",
  "wro-1943": "Public domain in Australia and the United States, by eBible.org’s account; no statement was found for other countries.",
  jps1917: "Public domain in the United States (published 1917).",
  yehoyesh:
    "Public domain in the United States by our search of the copyright renewals and by Sefaria’s and Open Siddur’s marking; that is not a legal clearance.",
};

/** Held back although marked public domain: the status rests on too little. The reason, in plain words. */
export const PD_HELD: Record<string, string> = {
  "ron-1924":
    "Its public-domain status rests on eBible.org’s statement alone and hasn’t been confirmed outside the United States, so we don’t hand out copies of it yet. You can get it from its source.",
};

/**
 * Verbatim only: the licence or terms forbid changes, and our copy isn't laid out exactly as published, so no copy
 * here. (Tanzil: CC BY 3.0 with "no changes" terms; we move the basmala that opens verse 1 of surahs 2-114 into a
 * heading line of its own, word for word, so the verses line up with the translations.)
 */
export const VERBATIM_HELD: Record<string, string> = {
  tanzil:
    "The Tanzil Project’s terms allow copies only exactly as published, with its notice, and our copy sets the opening basmala of each surah on a line of its own. Get the text from tanzil.net, where it comes with that notice.",
};

/** A name that must not be used for a changed copy (the publisher's request or trademark). */
export const NAME_RULE: Record<string, string> = {
  web: "“World English Bible” is a trademark of eBible.org: if you change the text, don’t call it the World English Bible.",
  bsb: "The publisher asks that the Berean name not be used for a text that differs from the official one: if you change it, give it another name.",
};

export type Reuse =
  | {
      ok: true;
      /** pd: no conditions; by: credit; sa: credit and share alike. */
      kind: "pd" | "by" | "sa";
      formats: ReuseFormat[];
      /** What the licence asks, in a sentence or two. */
      terms: string;
      /** The credit to copy: the original publisher's own credit first; for CC texts, the required change note too. */
      credit: string;
      /** An optional extra line (public-domain texts we cleaned up), or null. */
      ours: string | null;
      /** The licence's own page, when it has one. */
      licenceUrl: string | null;
    }
  | { ok: false; why: string };

const OK_LICENCE = /^(public domain|cc0|cc by(-sa)?(\s|$))/i;
const NC = /\bNC\b|non-commercial|noncommercial/i;
/** No changes allowed: never offered, whatever else the licence says. */
const ND = /\bND\b|NoDerivatives|No Derivatives|no changes|verbatim/i;

/** The Creative Commons deed for "CC BY 4.0", "CC BY-SA 3.0", "CC0 1.0"; CC's licence list when no version is named. */
export function licenceUrl(licence: string): string | null {
  const cc = /CC (BY(?:-NC)?(?:-SA|-ND)?) (\d\.\d)/i.exec(licence);
  if (cc) return `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/`;
  if (/\bCC0\b/i.test(licence)) return "https://creativecommons.org/publicdomain/zero/1.0/";
  if (/\bCC BY(-SA)?\b/i.test(licence)) return "https://creativecommons.org/licenses/";
  return null;
}
/** A CC BY / BY-SA licence named without its version ("CC BY", as Sefaria lists some texts). */
export const unversionedCC = (licence: string) => /\bCC BY(-SA)?\b/i.test(licence) && !/CC BY(-SA)? \d/i.test(licence);

/**
 * Public domain in the United States only, as far as the catalog says: its licence line names the US ("Public Domain
 * (US)", "Public Domain in the US ..."), it comes from Project Gutenberg (which judges by US law), or its own credit or
 * note states "public domain in the US" / "in the United States" (the importers' fixed wording for that status).
 */
export const usOnly = (v: Version) =>
  /\b(US|United States)\b/.test(v.license) ||
  /(^|\.)gutenberg\.org$/.test(new URL(v.sourceUrl).host) ||
  /public domain in the (US|United States)\b/i.test(`${v.attribution ?? ""} ${v.licenseNote ?? ""}`);

/**
 * A notice the publisher's copyright page asks every copy to carry (Biblica's texts): its quoted words in the
 * licenseNote, which the importers write as `Biblica's own notice: “…”` or `The notice its copyright page asks for: “…”`.
 */
export function requiredNotice(v: Version): string | null {
  const m = /(?:Biblica’s own notice|Biblica's own notice|The notice its copyright page asks for): (“[^”]+”)/.exec(v.licenseNote ?? "");
  return m ? m[1] : null;
}

const stop = (s: string) => `${s.trim().replace(/[.\s]+$/, "")}.`;

/** Why a version has no copy to take, in plain words. */
function whyNot(v: Version): string {
  if (v.asPublished)
    return `This text is shown here exactly as published, under a licence (${v.license}) that ${AS_PUBLISHED_TERMS[v.asPublished]}, so we don’t hand out copies of it. Get it from ${sourceSite(v)}, under its own terms.`;
  if (PD_HELD[v.id]) return PD_HELD[v.id];
  if (VERBATIM_HELD[v.id]) return VERBATIM_HELD[v.id];
  if (/site only|not offered for reuse/i.test(v.license)) return "This translation is shown on this site only and isn’t offered for reuse elsewhere.";
  if (NC.test(v.license))
    return "Its licence allows non-commercial use only, so we don’t hand out copies of it here. You can get it from its source, under that source’s terms.";
  if (/no formal licen/i.test(v.license))
    return "Its translator shares it freely, but without a formal licence, so we can’t pass on copies. You can read it at its source.";
  return "Its licence doesn’t clearly let us pass on copies. You can get it from its source, under that source’s terms.";
}

export function reuseOf(v: Version, siteOrigin = "https://versesacross.com"): Reuse {
  if (v.asPublished || ND.test(v.license) || !OK_LICENCE.test(v.license.trim()) || NC.test(v.license) || PD_HELD[v.id] || VERBATIM_HELD[v.id]) return { ok: false, why: whyNot(v) };
  const kind = /BY-SA/i.test(v.license) ? "sa" : /\bCC BY\b/i.test(v.license) ? "by" : "pd";
  const url = licenceUrl(v.license);
  const site = /libraryacross/.test(siteOrigin) ? "Library Across" : "Verses Across";
  const attribution = stop(v.attribution ?? v.name);
  // the licence only when the publisher's own credit doesn't already name it
  const licenceBit = attribution.toLowerCase().includes(v.license.toLowerCase().replace(/\s*\(.*$/, "")) ? "" : ` ${stop(v.license)}`;
  const linkBit = kind !== "pd" && url && !attribution.includes(url) ? ` ${url}` : "";
  const notice = requiredNotice(v);
  const e = errataOf(v.id);
  // CC BY and BY-SA ask a changed copy to say so: the note is part of the credit, not an extra (our AI translations
  // are ours, so nothing of anyone else's was changed)
  const changed =
    kind !== "pd" && v.kind !== "ai"
      ? ` Changed: cleaned up by ${site} (${e?.scope === "version" ? e.href : `${siteOrigin}/reuse/${v.id}`}); the licensor does not endorse these changes.`
      : "";
  const credit = `${attribution}${licenceBit}${linkBit} Source: ${v.sourceUrl}${notice ? ` ${notice}` : ""}${changed}`;
  const where = PD_WHERE[v.id] ?? (usOnly(v) ? "Public domain in the United States." : null);
  const terms =
    kind === "pd"
      ? where
        ? `${where} Check the law where you are before reusing it elsewhere; credit is welcome.`
        : "No permission needed: use it for anything. Credit is welcome."
      : `${kind === "by" ? "Free to use, change and share, even commercially, as long as you give the credit below." : "Free to use, change and share, even commercially, as long as you give the credit below and share what you make from it under the same licence."}${unversionedCC(v.license) ? " (The source doesn’t say which version of the licence; the credit links to Creative Commons’ list of licences.)" : ""}`;
  return {
    ok: true,
    kind,
    formats: v.work === "bible" ? ["txt", "json", "usfm"] : ["txt", "json"],
    terms: NAME_RULE[v.id] ? `${terms} ${NAME_RULE[v.id]}` : terms,
    credit,
    // our cleanup line for public-domain texts, not for ones shown word for word under a name rule, nor our own
    ours: kind === "pd" && v.kind !== "ai" && !NAME_RULE[v.id] ? `Cleaned text from ${site} (${siteOrigin}/read/${v.work}).` : null,
    licenceUrl: url,
  };
}

/** The download address of a version in a format (on the site that serves its work). */
export const reuseHref = (v: Pick<Version, "work" | "id">, f: ReuseFormat) => `/api/reuse/${v.work}/${v.id}.${f === "usfm" ? "usfm.zip" : f}`;

/** The errata log for a version, if any: "version" = the log names this text; "source" = the log covers its source site. */
export function errataOf(id: string): { href: string; scope: "version" | "source" } | null {
  const e = (errata as Record<string, { file: string; scope: "version" | "source" }>)[id];
  return e ? { href: `${REPO}/blob/main/docs/errata/${e.file}`, scope: e.scope } : null;
}
