/**
 * Every book overview (book-overviews.ts), published or draft. Each file in data/book-overviews/ is listed here once
 * (scripts/check-book-overviews.mts fails on one that isn't). The server renders only the published ones; a founder's
 * device loads this module for the drafts (overview-draft-slot.tsx). That keeps drafts off everyone else's pages, but it
 * is not secrecy: the module is a public static chunk anyone could fetch, and the JSON is in this public repo.
 */
import type { BookOverview } from "./book-overviews";
import bibleGen from "../../data/book-overviews/bible/gen.json";
import bibleJhn from "../../data/book-overviews/bible/jhn.json";
import enoch1en from "../../data/book-overviews/enoch/1en.json";
import gita from "../../data/book-overviews/gita/gita.json";
import ttc from "../../data/book-overviews/tao-te-ching/ttc.json";
import dhp from "../../data/book-overviews/dhammapada/dhp.json";

export const BOOK_OVERVIEWS = [bibleGen, bibleJhn, enoch1en, gita, ttc, dhp] as unknown as BookOverview[];

export const overviewOf = (work: string, book: string): BookOverview | undefined => BOOK_OVERVIEWS.find((o) => o.work === work && o.book === book);
