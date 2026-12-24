/**
 * Word journeys' golden thread (Study lab v3, docs/study-lab-design-v3.md 5.3; my brother, hub be41a263): one bead per
 * book, in canonical order, on a thread that winds back and forth across the width (a serpentine), so every bead keeps
 * a 44px target on a phone and the whole testament fits a few rows on a computer.
 * Plain numbers in, plain numbers and strings out (no trig, everything rounded): the same on the server and in the
 * browser, so nothing differs at hydration. Tested by scripts/test-word-journeys.mts.
 */

/** Columns and rows for n beads in a width (px): as many columns as fit `cell` px each, then balanced across the rows. */
export function threadShape(n: number, width: number, cell = 48): { cols: number; rows: number } {
  if (n <= 0) return { cols: 1, rows: 0 };
  const most = Math.max(4, Math.floor(Math.max(0, width) / cell));
  const rows = Math.max(1, Math.ceil(n / most));
  return { cols: Math.ceil(n / rows), rows };
}

/** Where bead i sits: rows go left to right, then right to left, and so on (the thread turns at the ends). */
export function threadCell(i: number, cols: number): { row: number; col: number } {
  const row = Math.floor(i / cols);
  const k = i % cols;
  return { row, col: row % 2 ? cols - 1 - k : k };
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * The thread as an SVG path in cell units (bead i's centre is col + 0.5, row + 0.5): it comes in a little before the
 * first bead, runs along each row, turns in a soft curve at the end, and runs out a little past the last bead.
 * Every x stays inside -0.5 … cols + 0.5 (the box the page draws it in).
 */
export function threadPath(n: number, cols: number): string {
  if (n <= 0 || cols <= 0) return "";
  const rows = Math.ceil(n / cols);
  const out: string[] = [];
  for (let row = 0; row < rows; row++) {
    const a = threadCell(row * cols, cols);
    const b = threadCell(Math.min(n, (row + 1) * cols) - 1, cols);
    const dir = row % 2 ? -1 : 1;
    const y = row + 0.5;
    if (row === 0) out.push(`M${r2(a.col + 0.5 - 0.4 * dir)} ${y}`);
    out.push(`L${r2(b.col + 0.5 + (row === rows - 1 ? 0.4 * dir : 0))} ${y}`);
    if (row < rows - 1) {
      const x = b.col + 0.5;
      const bend = r2(x + 0.6 * dir);
      out.push(`C${bend} ${y} ${bend} ${y + 1} ${r2(x)} ${y + 1}`);
    }
  }
  return out.join(" ");
}

/** A bead's radius (px) for n verses of `max`: its area grows with the count; none is 0. Rounded to half a pixel. */
export function beadRadius(n: number, max: number, rMin: number, rMax: number): number {
  if (!(n > 0) || !(max > 0)) return 0;
  const r = rMin + (rMax - rMin) * Math.sqrt(Math.min(1, n / max));
  return Math.round(r * 2) / 2;
}
