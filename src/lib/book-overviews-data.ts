/**
 * Every book overview (book-overviews.ts). Written by scripts/list-book-overviews.mts: don't edit by hand.
 * Server only (landing-page.tsx): all the files together are too big to send to a browser.
 */
import type { BookOverview } from "./book-overviews";
import o0 from "../../data/book-overviews/aeneid/aeneid.json";
import o1 from "../../data/book-overviews/analects/analects.json";
import o2 from "../../data/book-overviews/art-of-war/art-of-war.json";
import o3 from "../../data/book-overviews/bible/1ch.json";
import o4 from "../../data/book-overviews/bible/1co.json";
import o5 from "../../data/book-overviews/bible/1jn.json";
import o6 from "../../data/book-overviews/bible/1ki.json";
import o7 from "../../data/book-overviews/bible/1pe.json";
import o8 from "../../data/book-overviews/bible/1sa.json";
import o9 from "../../data/book-overviews/bible/1th.json";
import o10 from "../../data/book-overviews/bible/1ti.json";
import o11 from "../../data/book-overviews/bible/2ch.json";
import o12 from "../../data/book-overviews/bible/2co.json";
import o13 from "../../data/book-overviews/bible/2jn.json";
import o14 from "../../data/book-overviews/bible/2ki.json";
import o15 from "../../data/book-overviews/bible/2pe.json";
import o16 from "../../data/book-overviews/bible/2sa.json";
import o17 from "../../data/book-overviews/bible/2th.json";
import o18 from "../../data/book-overviews/bible/2ti.json";
import o19 from "../../data/book-overviews/bible/3jn.json";
import o20 from "../../data/book-overviews/bible/act.json";
import o21 from "../../data/book-overviews/bible/amo.json";
import o22 from "../../data/book-overviews/bible/col.json";
import o23 from "../../data/book-overviews/bible/dan.json";
import o24 from "../../data/book-overviews/bible/deu.json";
import o25 from "../../data/book-overviews/bible/ecc.json";
import o26 from "../../data/book-overviews/bible/eph.json";
import o27 from "../../data/book-overviews/bible/est.json";
import o28 from "../../data/book-overviews/bible/exo.json";
import o29 from "../../data/book-overviews/bible/ezk.json";
import o30 from "../../data/book-overviews/bible/ezr.json";
import o31 from "../../data/book-overviews/bible/gal.json";
import o32 from "../../data/book-overviews/bible/gen.json";
import o33 from "../../data/book-overviews/bible/hab.json";
import o34 from "../../data/book-overviews/bible/hag.json";
import o35 from "../../data/book-overviews/bible/heb.json";
import o36 from "../../data/book-overviews/bible/hos.json";
import o37 from "../../data/book-overviews/bible/isa.json";
import o38 from "../../data/book-overviews/bible/jas.json";
import o39 from "../../data/book-overviews/bible/jdg.json";
import o40 from "../../data/book-overviews/bible/jer.json";
import o41 from "../../data/book-overviews/bible/jhn.json";
import o42 from "../../data/book-overviews/bible/job.json";
import o43 from "../../data/book-overviews/bible/jol.json";
import o44 from "../../data/book-overviews/bible/jon.json";
import o45 from "../../data/book-overviews/bible/jos.json";
import o46 from "../../data/book-overviews/bible/jud.json";
import o47 from "../../data/book-overviews/bible/lam.json";
import o48 from "../../data/book-overviews/bible/lev.json";
import o49 from "../../data/book-overviews/bible/luk.json";
import o50 from "../../data/book-overviews/bible/mal.json";
import o51 from "../../data/book-overviews/bible/mat.json";
import o52 from "../../data/book-overviews/bible/mic.json";
import o53 from "../../data/book-overviews/bible/mrk.json";
import o54 from "../../data/book-overviews/bible/nam.json";
import o55 from "../../data/book-overviews/bible/neh.json";
import o56 from "../../data/book-overviews/bible/num.json";
import o57 from "../../data/book-overviews/bible/oba.json";
import o58 from "../../data/book-overviews/bible/phm.json";
import o59 from "../../data/book-overviews/bible/php.json";
import o60 from "../../data/book-overviews/bible/pro.json";
import o61 from "../../data/book-overviews/bible/psa.json";
import o62 from "../../data/book-overviews/bible/rev.json";
import o63 from "../../data/book-overviews/bible/rom.json";
import o64 from "../../data/book-overviews/bible/rut.json";
import o65 from "../../data/book-overviews/bible/sng.json";
import o66 from "../../data/book-overviews/bible/tit.json";
import o67 from "../../data/book-overviews/bible/zec.json";
import o68 from "../../data/book-overviews/bible/zep.json";
import o69 from "../../data/book-overviews/book-of-mormon/1-nephi.json";
import o70 from "../../data/book-overviews/book-of-mormon/3-nephi.json";
import o71 from "../../data/book-overviews/book-of-mormon/alma.json";
import o72 from "../../data/book-overviews/book-of-mormon/moroni.json";
import o73 from "../../data/book-overviews/book-of-the-dead/book-of-the-dead.json";
import o74 from "../../data/book-overviews/confessions/confessions.json";
import o75 from "../../data/book-overviews/dhammapada/dhp.json";
import o76 from "../../data/book-overviews/diamond-sutra/diamond-sutra.json";
import o77 from "../../data/book-overviews/doctrine-and-covenants/dc.json";
import o78 from "../../data/book-overviews/edda/poetic-edda.json";
import o79 from "../../data/book-overviews/enoch/1en.json";
import o80 from "../../data/book-overviews/enuma-elish/enuma-elish.json";
import o81 from "../../data/book-overviews/gathas/gathas.json";
import o82 from "../../data/book-overviews/ggs/opening-banis-japji-so-dar-sohila.json";
import o83 from "../../data/book-overviews/gilgamesh/gilgamesh.json";
import o84 from "../../data/book-overviews/gita/gita.json";
import o85 from "../../data/book-overviews/great-learning/great-learning.json";
import o86 from "../../data/book-overviews/hadith/bukhari.json";
import o87 from "../../data/book-overviews/hadith/muslim.json";
import o88 from "../../data/book-overviews/hadith/nawawi.json";
import o89 from "../../data/book-overviews/hammurabi/hammurabi.json";
import o90 from "../../data/book-overviews/i-ching/i-ching.json";
import o91 from "../../data/book-overviews/iliad/iliad.json";
import o92 from "../../data/book-overviews/jubilees/jub.json";
import o93 from "../../data/book-overviews/kalevala/kalevala.json";
import o94 from "../../data/book-overviews/kojiki/kojiki.json";
import o95 from "../../data/book-overviews/kural/kural.json";
import o96 from "../../data/book-overviews/lotus/lotus.json";
import o97 from "../../data/book-overviews/mean/mean.json";
import o98 from "../../data/book-overviews/meditations/med.json";
import o99 from "../../data/book-overviews/mencius/mencius.json";
import o100 from "../../data/book-overviews/midrash-rabbah/bereshit-rabbah.json";
import o101 from "../../data/book-overviews/mishnah/pirkei-avot.json";
import o102 from "../../data/book-overviews/odyssey/odyssey.json";
import o103 from "../../data/book-overviews/pearl-of-great-price/moses.json";
import o104 from "../../data/book-overviews/popol-vuh/popol-vuh.json";
import o105 from "../../data/book-overviews/quran/quran.json";
import o106 from "../../data/book-overviews/republic/republic.json";
import o107 from "../../data/book-overviews/talmud/berakhot.json";
import o108 from "../../data/book-overviews/tanakh/exo.json";
import o109 from "../../data/book-overviews/tanakh/gen.json";
import o110 from "../../data/book-overviews/tanakh/isa.json";
import o111 from "../../data/book-overviews/tanakh/psa.json";
import o112 from "../../data/book-overviews/tao-te-ching/ttc.json";
import o113 from "../../data/book-overviews/upanishads/brihadaranyaka.json";
import o114 from "../../data/book-overviews/upanishads/chandogya.json";
import o115 from "../../data/book-overviews/upanishads/isha.json";
import o116 from "../../data/book-overviews/upanishads/katha.json";
import o117 from "../../data/book-overviews/upanishads/kena.json";
import o118 from "../../data/book-overviews/upanishads/mundaka.json";
import o119 from "../../data/book-overviews/yoga-sutras/ys.json";
import o120 from "../../data/book-overviews/zhuangzi/zhuangzi.json";

export const BOOK_OVERVIEWS = [
  o0,
  o1,
  o2,
  o3,
  o4,
  o5,
  o6,
  o7,
  o8,
  o9,
  o10,
  o11,
  o12,
  o13,
  o14,
  o15,
  o16,
  o17,
  o18,
  o19,
  o20,
  o21,
  o22,
  o23,
  o24,
  o25,
  o26,
  o27,
  o28,
  o29,
  o30,
  o31,
  o32,
  o33,
  o34,
  o35,
  o36,
  o37,
  o38,
  o39,
  o40,
  o41,
  o42,
  o43,
  o44,
  o45,
  o46,
  o47,
  o48,
  o49,
  o50,
  o51,
  o52,
  o53,
  o54,
  o55,
  o56,
  o57,
  o58,
  o59,
  o60,
  o61,
  o62,
  o63,
  o64,
  o65,
  o66,
  o67,
  o68,
  o69,
  o70,
  o71,
  o72,
  o73,
  o74,
  o75,
  o76,
  o77,
  o78,
  o79,
  o80,
  o81,
  o82,
  o83,
  o84,
  o85,
  o86,
  o87,
  o88,
  o89,
  o90,
  o91,
  o92,
  o93,
  o94,
  o95,
  o96,
  o97,
  o98,
  o99,
  o100,
  o101,
  o102,
  o103,
  o104,
  o105,
  o106,
  o107,
  o108,
  o109,
  o110,
  o111,
  o112,
  o113,
  o114,
  o115,
  o116,
  o117,
  o118,
  o119,
  o120,
] as unknown as BookOverview[];

/** A book's overview, when it has one that isn't a draft. */
export const overviewOf = (work: string, book: string): BookOverview | undefined => BOOK_OVERVIEWS.find((o) => !o.draft && o.work === work && o.book === book);
