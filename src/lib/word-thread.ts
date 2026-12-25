/**
 * Word journeys' golden thread (Study lab v3, docs/study-lab-design-v3.md 5.3; my brother, hub be41a263): one bead per
 * book, in canonical order, on a thread that runs row by row, each section of the Bible starting its own row, so every
 * bead keeps a 44px target on a phone and the sections read apart.
 * Plain numbers in, plain numbers and strings out (no trig, everything rounded): the same on the server and in the
 * browser, so nothing differs at hydration. Tested by scripts/test-word-journeys.mts.
 */

export type ThreadCell = { row: number; col: number };

/**
 * Where each bead goes. Each section (`sizes`: its books, in order) starts a row of its own, and every row reads left
 * to right (my brother, hub be41a263: the sections have to be told apart at a glance), wrapping inside a section when
 * it is longer than the width holds at `cell` px a bead.
 */
export function threadLayout(sizes: number[], width: number, cell = 48): { cols: number; rows: number; cells: ThreadCell[] } {
  const most = Math.max(4, Math.floor(Math.max(0, width) / cell));
  const cols = Math.min(most, Math.max(4, ...sizes));
  const cells: ThreadCell[] = [];
  let row = 0;
  for (const size of sizes) {
    for (let k = 0; k < size; k++) cells.push({ row: row + Math.floor(k / cols), col: k % cols });
    row += Math.ceil(size / cols);
  }
  return { cols, rows: row, cells };
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * The thread as an SVG path in cell units (bead i's centre is col + 0.5, row + 0.5): it comes in a little before the
 * first bead, runs along each row, drops into the space between rows, goes back to the left and down into the next.
 * Every x stays inside -0.5 … cols + 0.5 (the box the page draws it in).
 */
export function threadPath(cells: ThreadCell[]): string {
  const out: string[] = [];
  for (let i = 0; i < cells.length; ) {
    const row = cells[i].row;
    let last = i;
    while (last + 1 < cells.length && cells[last + 1].row === row) last++;
    const y = row + 0.5;
    const x = cells[last].col + 0.5;
    const end = last === cells.length - 1;
    if (i === 0) out.push(`M0.1 ${y}`);
    out.push(`L${r2(x + (end ? 0.4 : 0))} ${y}`);
    if (!end) {
      const bend = r2(x + 0.6);
      out.push(`C${bend} ${y} ${bend} ${row + 1} ${r2(x)} ${row + 1}`);
      out.push(`L0.5 ${row + 1}`);
      out.push(`C-0.1 ${row + 1} -0.1 ${row + 1.5} 0.5 ${row + 1.5}`);
    }
    i = last + 1;
  }
  return out.join(" ");
}

/** A bead's radius (px) for n verses of `max`: its area grows with the count; none is 0. Rounded to half a pixel. */
export function beadRadius(n: number, max: number, rMin: number, rMax: number): number {
  if (!(n > 0) || !(max > 0)) return 0;
  const r = rMin + (rMax - rMin) * Math.sqrt(Math.min(1, n / max));
  return Math.round(r * 2) / 2;
}
