/**
 * A passage's reference for people to read and cite: "John 3:16" for scripture, "Frankenstein, Chapter 1, para. 2"
 * for a Library book (its own chapter label, user test Dec 23 H2; "5:2" read like Chapter 5, line 2).
 */
import { chapterTitle, findBook, isLiteratureWork } from "./catalog";

export function passageRef(r: { work: string; book: string; chapter: number }, verse?: string, to?: string): string {
  const head = chapterTitle(findBook(r.work, r.book), r.chapter, r.book);
  if (!verse) return head;
  if (isLiteratureWork(r.work)) return `${head}, ${to || /[,\u2013-]/.test(verse) ? "paras." : "para."} ${verse}${to ? `–${to}` : ""}`;
  return `${head}:${verse}${to ? `–${to}` : ""}`;
}

/**
 * A run of chapters of one book: "Matthew 1–3" for scripture (as before); a Library book names both ends by its own
 * labels, "Frankenstein, Chapter 1–8", "Frankenstein, Letter 4 – Chapter 3", "Moby-Dick 1–8" (not "Chapter 1–12",
 * whose 12 would be a file number).
 */
export function chapterRange(r: { work: string; book: string }, from: number, to: number): string {
  const entry = findBook(r.work, r.book);
  const a = chapterTitle(entry, from, r.book);
  if (!isLiteratureWork(r.work)) return `${a}–${to}`;
  const name = entry?.chapterName ?? entry?.name ?? r.book;
  const strip = (t: string) => (t.startsWith(`${name}, `) ? t.slice(name.length + 2) : t.startsWith(`${name} `) ? t.slice(name.length + 1) : t);
  const b = strip(chapterTitle(entry, to, r.book));
  const ma = /^(.*?)(\d+)$/.exec(strip(a));
  const mb = /^(.*?)(\d+)$/.exec(b);
  return ma && mb && ma[1] === mb[1] ? `${a}–${mb[2]}` : `${a} – ${b}`;
}
