/**
 * Garland seasons (v2, my brother OK'd Nov 29): optional festival ornaments for each tradition, open in a window of
 * days around the festival. The reader picks which traditions to see (none by default).
 *
 * The dates are worked out here, never claimed exact (the page says "around"):
 * - Advent: from the fourth Sunday before Christmas to 6 January; Lent and Easter: Ash Wednesday to Pentecost (Western
 *   Easter, the Gregorian computus; Orthodox Easter often falls later);
 * - Rosh Hashanah from the Hebrew calendar's arithmetic, Passover 163 days before it (the calendar's fixed gap);
 * - Ramadan and Eid from the tabular Islamic calendar (the sighted moon can differ by a day or two);
 * - Diwali, Gurpurab and Vesak from the mean new and full moon (good to about a day; local calendars vary);
 * - Nowruz: a fixed window around the March equinox.
 * Pure functions, no storage. Old Safari safe.
 */

export type Tradition = { id: string; name: string; ornament: string; line: string };
export const TRADITIONS: Tradition[] = [
  { id: "advent", name: "Advent and Christmas", ornament: "Winter star", line: "A pale star for the weeks of waiting and the feast." },
  { id: "easter", name: "Lent and Easter (Western dates)", ornament: "Spring lily", line: "A white lily for the forty days and the morning after." },
  { id: "ramadan", name: "Ramadan and Eid", ornament: "Crescent lantern", line: "A small lantern for the month of fasting and the feast." },
  { id: "passover", name: "Passover", ornament: "Seder cup", line: "A cup for the night that is different from all other nights." },
  { id: "diwali", name: "Diwali", ornament: "Diya lamp", line: "A clay lamp for the festival of lights." },
  { id: "vesak", name: "Vesak", ornament: "Lotus lantern", line: "A lotus lantern for the full moon of Vesak." },
  { id: "rosh", name: "Rosh Hashanah", ornament: "Pomegranate", line: "A pomegranate for a sweet new year." },
  { id: "nowruz", name: "Nowruz", ornament: "Spring sprouts", line: "Green sprouts for the new day of spring." },
  { id: "gurpurab", name: "Guru Nanak Gurpurab", ornament: "Marigold string", line: "A string of marigolds for the full moon of Kartik." },
].sort((a, b) => a.name.localeCompare(b.name, "en")); // listed alphabetically, no tradition first
export const traditionOf = (id: string) => TRADITIONS.find((t) => t.id === id);

const DAY = 86_400_000;
/** Local midnight of a date. */
const ymd = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
const addDays = (t: number, n: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};

/** Western Easter Sunday (anonymous Gregorian algorithm). */
export function easter(y: number): number {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(y, month, day);
}

/** Days from the Hebrew calendar's epoch to 1 Tishrei of a Hebrew year, with the postponements (the classic arithmetic). */
function hebrewElapsedDays(year: number): number {
  const leap = (y: number) => (7 * y + 1) % 19 < 7;
  const months = 235 * Math.floor((year - 1) / 19) + 12 * ((year - 1) % 19) + Math.floor((7 * ((year - 1) % 19) + 1) / 19);
  const parts = 204 + 793 * (months % 1080);
  const hours = 5 + 12 * months + 793 * Math.floor(months / 1080) + Math.floor(parts / 1080);
  const day = 1 + 29 * months + Math.floor(hours / 24);
  const p = 1080 * (hours % 24) + (parts % 1080);
  const alt = p >= 19440 || (day % 7 === 2 && p >= 9924 && !leap(year)) || (day % 7 === 1 && p >= 16789 && leap(year - 1)) ? day + 1 : day;
  return alt % 7 === 0 || alt % 7 === 3 || alt % 7 === 5 ? alt + 1 : alt;
}
/** Rosh Hashanah (1 Tishrei; it begins the evening before) in this Gregorian year. */
export function roshHashanah(y: number): number {
  const rd = 1 + hebrewElapsedDays(y + 3761) - 1373429; // days from 1 January of year 1
  const d = new Date((rd - 719163) * DAY); // 719163: 1 January 1970
  return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}
/** The first day of Passover (15 Nisan; it begins the evening before): always 163 days before the next Rosh Hashanah. */
export const passover = (y: number) => addDays(roshHashanah(y), -163);

/** A Julian day number (noon UTC based) as a local calendar date. */
const fromJd = (jd: number) => {
  const d = new Date(Math.round((jd - 2440587.5) * DAY));
  return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};
/** 1 Ramadan of the Islamic year that begins in or near this Gregorian year (tabular calendar). */
function ramadanStarts(y: number): number[] {
  const out: number[] = [];
  const iy0 = Math.floor(((y - 622) * 33) / 32);
  for (let iy = iy0 - 1; iy <= iy0 + 2; iy++) {
    const jd = 1 + Math.ceil(29.5 * 8) + (iy - 1) * 354 + Math.floor((3 + 11 * iy) / 30) + 1948439.5 - 1;
    out.push(fromJd(jd));
  }
  return out;
}

const SYNODIC = 29.530588853;
const NEW_MOON_EPOCH = Date.UTC(2000, 0, 6, 18, 14); // a mean new moon
/** Mean new moons (as local dates) in [from, to). */
function newMoons(from: number, to: number): number[] {
  const out: number[] = [];
  let k = Math.floor((from - NEW_MOON_EPOCH) / (SYNODIC * DAY)) - 1;
  for (;;) {
    const t = NEW_MOON_EPOCH + k * SYNODIC * DAY;
    if (t >= to) break;
    if (t >= from) {
      const d = new Date(t);
      out.push(ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()));
    }
    k++;
  }
  return out;
}
const fullMoons = (from: number, to: number) => newMoons(from - 15 * DAY, to).map((t) => addDays(t, 15)).filter((t) => t >= from && t < to);

/** Diwali: the new moon between mid-October and mid-November. */
const diwali = (y: number) => newMoons(ymd(y, 10, 15), ymd(y, 11, 15))[0] ?? ymd(y, 11, 1);
/** Guru Nanak Gurpurab: the full moon of Kartik, about 15 days after Diwali. */
const gurpurab = (y: number) => addDays(diwali(y), 15);
/** Vesak: the full moon of May (some countries keep it in April or June). */
const vesak = (y: number) => fullMoons(ymd(y, 5, 1), ymd(y, 6, 1))[0] ?? ymd(y, 5, 15);

export type Window = { from: number; to: number };
/** The festival windows of a tradition that touch this Gregorian year (inclusive local days). */
export function windowsIn(id: string, y: number): Window[] {
  const w = (from: number, to: number): Window => ({ from, to });
  switch (id) {
    case "advent": {
      // the fourth Sunday before Christmas: 27 Nov to 3 Dec
      const xmas = new Date(y, 11, 25);
      const advent = addDays(ymd(y, 12, 25), -(xmas.getDay() || 7) - 21);
      return [w(addDays(ymd(y - 1, 12, 25), -((new Date(y - 1, 11, 25).getDay() || 7) + 21)), ymd(y, 1, 6)), w(advent, ymd(y + 1, 1, 6))];
    }
    case "easter": {
      const e = easter(y);
      return [w(addDays(e, -46), addDays(e, 49))];
    }
    case "ramadan":
      return ramadanStarts(y).map((s) => w(s, addDays(s, 32)));
    case "passover": {
      const p = passover(y);
      return [w(addDays(p, -1), addDays(p, 7))];
    }
    case "rosh": {
      const r = roshHashanah(y);
      return [w(addDays(r, -1), addDays(r, 9))];
    }
    case "diwali": {
      const d = diwali(y);
      return [w(addDays(d, -3), addDays(d, 2))];
    }
    case "gurpurab": {
      const g = gurpurab(y);
      return [w(addDays(g, -2), addDays(g, 2))];
    }
    case "vesak": {
      const v = vesak(y);
      return [w(addDays(v, -3), addDays(v, 3))];
    }
    case "nowruz":
      return [w(ymd(y, 3, 18), ymd(y, 4, 2))];
    default:
      return [];
  }
}

/** Is this tradition's season open on this day? */
export function seasonOpen(id: string, now = Date.now()): boolean {
  const d = new Date(now);
  const day = ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  for (const y of [d.getFullYear() - 1, d.getFullYear(), d.getFullYear() + 1]) for (const x of windowsIn(id, y)) if (day >= x.from && day <= x.to) return true;
  return false;
}

/** The window open now, or the next one: for "Open now, until around 6 January" / "Next: around 1 to 6 April". */
export function nextWindow(id: string, now = Date.now()): (Window & { open: boolean }) | null {
  const d = new Date(now);
  const day = ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const all: Window[] = [];
  for (const y of [d.getFullYear() - 1, d.getFullYear(), d.getFullYear() + 1, d.getFullYear() + 2]) all.push(...windowsIn(id, y));
  all.sort((a, b) => a.from - b.from);
  for (const x of all) if (x.to >= day) return { ...x, open: x.from <= day };
  return null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dm = (t: number) => {
  const d = new Date(t);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
/** Plain words for a window, always "around" (the dates are worked out, not looked up). */
export function windowWords(id: string, now = Date.now()): string {
  const w = nextWindow(id, now);
  if (!w) return "";
  return w.open ? `Open now, until around ${dm(w.to)}` : `Next: around ${dm(w.from)} to ${dm(w.to)}`;
}
