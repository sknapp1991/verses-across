/**
 * Garland v2.1 (my brother, Nov 29: "level 60 instead of a plain background, you can change the location of backdrop"):
 * the painted scenes behind the garland (garland.ts BACKDROPS), each drawn as layered SVG in a 1000 x 1000 picture that
 * fills its place (the gilded frame from level 50, the whole Masterwork page at 60) and is cut to fit. No images, no
 * filters: gradients and paths only, so it stays light and looks the same in old Safari. Each scene ends with a veil and
 * a vignette so the garland stays in front. `p.animate` (off for reduced motion and the saved image) lets the stars
 * twinkle, light shafts breathe, the water shimmer and the lamp flicker.
 */
import type { ReactNode } from "react";
import type { Backdrop } from "@/lib/garland";
import type { Paint } from "./garland-art";

type Rect = { x: number; y: number; w: number; h: number };

/** The same "random" numbers every time (a small seeded generator), so a scene never changes between draws. */
function rand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Stars in three groups that twinkle out of step. */
function Stars({ n, seed, y0, y1, p, dim = 1, x0 = 0, x1 = 1000 }: { n: number; seed: number; y0: number; y1: number; p: Paint; dim?: number; x0?: number; x1?: number }) {
  const r = rand(seed);
  const groups: ReactNode[][] = [[], [], []];
  for (let i = 0; i < n; i++) {
    const x = r1(x0 + r() * (x1 - x0));
    const y = r1(y0 + (y1 - y0) * Math.pow(r(), 1.5));
    const big = r() < 0.07;
    const rr = big ? 2.4 : r1(0.7 + r() * 1.2);
    const o = r1((0.45 + r() * 0.55) * dim * 100) / 100;
    groups[i % 3].push(
      <g key={i}>
        <circle cx={x} cy={y} r={rr} fill="#fffbe8" fillOpacity={o} />
        {big && <path d={`M${x - 7} ${y}H${x + 7}M${x} ${y - 7}V${y + 7}`} stroke="#fffbe8" strokeOpacity={o * 0.55} strokeWidth={0.8} />}
      </g>,
    );
  }
  return (
    <g>
      {groups.map((gr, k) => (
        <g key={k}>
          {p.animate && <animate attributeName="opacity" values="1;0.35;1" dur={`${3.2 + k * 1.3}s`} begin={`${k * 0.9}s`} repeatCount="indefinite" />}
          {gr}
        </g>
      ))}
    </g>
  );
}

/** A slow rise and fall in brightness (light shafts, shimmer, the lamp). */
const Breathe = ({ p, values = "0.7;1;0.7", dur = "7s" }: { p: Paint; values?: string; dur?: string }) => (p.animate ? <animate attributeName="opacity" values={values} dur={dur} repeatCount="indefinite" /> : null);

/* ---------------- the olive grove at dusk ---------------- */

function OliveTree({ x, y, s, seed }: { x: number; y: number; s: number; seed: number }) {
  const r = rand(seed);
  const crowns = [
    [-70, -10, 60, 34],
    [-10, -40, 70, 40],
    [60, -15, 62, 34],
    [-40, 22, 50, 26],
    [30, 20, 56, 26],
    [-104, 20, 34, 20],
    [106, 18, 36, 20],
    [5, -72, 44, 24],
  ];
  const flecks: ReactNode[] = [];
  for (let i = 0; i < 22; i++) flecks.push(<ellipse key={i} cx={r1(-110 + r() * 220)} cy={r1(-205 + r() * 90)} rx={4} ry={1.6} fill="#b9c39a" fillOpacity={0.45} transform={`rotate(${Math.round(r() * 180)} 0 0)`} />);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={6} cy={2} rx={70} ry={9} fill="#000000" fillOpacity={0.3} />
      <path d="M-16 0 C-22 -30 4 -50 -6 -90 C-10 -110 -30 -120 -40 -140 L-32 -144 C-18 -126 -2 -118 4 -104 C10 -120 30 -132 42 -146 L48 -140 C34 -122 18 -108 14 -86 C10 -50 26 -24 20 0Z" fill="#2c231b" />
      <path d="M2 -20 C0 -40 10 -60 6 -88" fill="none" stroke="#4a3a2a" strokeWidth={3} strokeOpacity={0.6} />
      <g transform="translate(0 -150)">
        {crowns.map(([cx, cy, rx, ry], i) => (
          <ellipse key={`d${i}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="#3a4330" />
        ))}
        {crowns.map(([cx, cy, rx, ry], i) => (
          <ellipse key={`l${i}`} cx={cx - 8} cy={cy - 9} rx={rx * 0.68} ry={ry * 0.6} fill="#6c7650" fillOpacity={0.55} />
        ))}
        {crowns.map(([cx, cy, rx, ry], i) => (
          <ellipse key={`w${i}`} cx={cx + 6} cy={cy + ry * 0.45} rx={rx * 0.6} ry={ry * 0.3} fill="#d88a4a" fillOpacity={0.14} />
        ))}
      </g>
      <g transform="translate(0 0)">{flecks}</g>
    </g>
  );
}

function Grove({ p, id }: { b: Backdrop; p: Paint; id: (k: string) => string }) {
  return (
    <g>
      <rect width={1000} height={1000} fill={`url(#${id("sky")})`} />
      <Stars n={45} seed={7} y0={0} y1={430} p={p} dim={0.8} />
      <circle cx={790} cy={150} r={22} fill={`url(#${id("glow")})`} />
      <circle cx={790} cy={150} r={3.4} fill="#fffbe8" />
      <circle cx={215} cy={175} r={130} fill={`url(#${id("glow")})`} opacity={0.45} />
      <path d="M215 135 A40 40 0 0 0 215 215 A22 40 0 0 1 215 135Z" fill="#f4ead2" />
      <ellipse cx={500} cy={705} rx={680} ry={180} fill={`url(#${id("glow")})`} opacity={0.55} />
      <path d="M0 640 C120 600 220 610 320 630 C430 652 520 600 640 612 C760 624 860 590 1000 620 V760 H0Z" fill="#4a3a5e" />
      <path d="M0 700 C160 668 300 690 460 700 C620 712 780 676 1000 696 V1000 H0Z" fill="#2a2436" />
      <path d="M0 760 C250 740 600 770 1000 750 V1000 H0Z" fill={`url(#${id("land")})`} />
      <path d="M430 1000 C470 900 520 820 520 760 L540 760 C560 830 600 900 700 1000Z" fill="#c9a46a" fillOpacity={0.12} />
      <OliveTree x={500} y={704} s={0.4} seed={3} />
      <OliveTree x={40} y={694} s={0.5} seed={4} />
      <OliveTree x={975} y={702} s={0.5} seed={5} />
      <OliveTree x={300} y={716} s={0.7} seed={6} />
      <OliveTree x={720} y={720} s={0.75} seed={8} />
      <OliveTree x={110} y={820} s={1.5} seed={9} />
      <OliveTree x={905} y={830} s={1.6} seed={10} />
    </g>
  );
}

/* ---------------- the desert under stars ---------------- */

function Palm({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#15121e">
      <path d="M-3 0 C0 -30 -6 -60 2 -92 L7 -92 C0 -60 6 -30 4 0Z" />
      {[-150, -110, -70, -30, 10, 50].map((a) => (
        <path key={a} d="M4 -92 C30 -104 52 -96 68 -78 C48 -88 28 -90 4 -86Z" transform={`rotate(${a + 60} 4 -90)`} />
      ))}
    </g>
  );
}

function Desert({ p, id }: { b: Backdrop; p: Paint; id: (k: string) => string }) {
  const r = rand(42);
  const band: ReactNode[] = [];
  for (let i = 0; i < 150; i++) {
    const x = r1(-150 + r() * 1300);
    const y = r1(400 + (r() + r() + r() - 1.5) * 70);
    band.push(<circle key={i} cx={x} cy={y} r={r1(0.5 + r() * 0.7)} fill="#fffbe8" fillOpacity={r1(0.35 + r() * 0.5)} />);
  }
  return (
    <g>
      <rect width={1000} height={1000} fill={`url(#${id("sky")})`} />
      {/* the Milky Way: soft bands of light, a dark lane of dust, and the crowd of small stars along it */}
      <g transform="rotate(-30 500 400)">
        <ellipse cx={500} cy={400} rx={720} ry={120} fill={`url(#${id("haze")})`} opacity={0.6} />
        <ellipse cx={520} cy={402} rx={560} ry={64} fill={`url(#${id("haze")})`} opacity={0.8} />
        <ellipse cx={540} cy={410} rx={430} ry={18} fill="#080c26" fillOpacity={0.22} />
        <g>{band}</g>
      </g>
      <Stars n={120} seed={11} y0={0} y1={690} p={p} />
      <g opacity={0}>
        {p.animate && <animate attributeName="opacity" values="0;0;0.9;0" keyTimes="0;0.86;0.9;1" dur="13s" repeatCount="indefinite" />}
        <path d="M700 120 L620 160" stroke="#fffbe8" strokeWidth={1.6} strokeLinecap="round" />
      </g>
      <ellipse cx={500} cy={700} rx={720} ry={95} fill={`url(#${id("glow")})`} opacity={0.25} />
      <path d="M0 690 C140 660 260 640 380 662 C520 688 640 610 780 628 C880 640 940 660 1000 664 V760 H0Z" fill="#2c2540" />
      <Palm x={830} y={650} s={0.55} />
      <Palm x={862} y={656} s={0.42} />
      <Palm x={806} y={658} s={0.36} />
      <path d="M0 760 C200 700 330 690 470 720 C620 752 820 760 1000 730 V1000 H0Z" fill="#45363a" />
      <path d="M0 760 C200 700 330 690 470 720 C360 724 200 744 0 800Z" fill="#9a8062" fillOpacity={0.5} />
      <path d="M0 760 C200 700 330 690 470 720" fill="none" stroke="#e0c08a" strokeOpacity={0.4} strokeWidth={2} />
      <path d="M0 880 C260 820 520 840 700 860 C840 876 940 850 1000 840 V1000 H0Z" fill="#35282a" />
      <path d="M520 842 C620 846 700 860 1000 840 L1000 880 C860 900 700 880 520 842Z" fill="#b0906a" fillOpacity={0.35} />
    </g>
  );
}

/* ---------------- the cloister garden ---------------- */

function Cloister({ p, id }: { b: Backdrop; p: Paint; id: (k: string) => string }) {
  const bays = [0, 200, 400, 600, 800];
  const cols = [0, 200, 400, 600, 800, 1000];
  const tiles: ReactNode[] = [];
  for (let x = 6; x < 1000; x += 22) tiles.push(<path key={x} d={`M${x} 254 V330`} stroke="#4a1c16" strokeOpacity={0.45} strokeWidth={2} />);
  return (
    <g>
      <rect width={1000} height={340} fill={`url(#${id("sky")})`} />
      <circle cx={880} cy={250} r={320} fill={`url(#${id("glow")})`} opacity={0.6} />
      <path d="M290 140 q8 -8 16 0 q8 -8 16 0 M350 168 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#1a1a2e" strokeWidth={2.4} strokeLinecap="round" />
      {/* the far range: tiled roof, cornice and the stone wall */}
      <rect x={0} y={250} width={1000} height={80} fill="#7a3128" />
      {tiles}
      <rect x={0} y={246} width={1000} height={8} fill="#5a2018" />
      <rect x={0} y={330} width={1000} height={430} fill={`url(#${id("stone")})`} />
      <rect x={0} y={330} width={1000} height={12} fill="#a88a68" />
      <rect x={0} y={342} width={1000} height={14} fill="#000000" fillOpacity={0.3} />
      {bays.map((x) => (
        <g key={x}>
          <path d={`M${x + 20} 760 V520 A80 80 0 0 1 ${x + 180} 520 V760Z`} fill={`url(#${id("shade")})`} />
          <path d={`M${x + 50} 760 L${x + 96} 650 L${x + 156} 650 L${x + 126} 760Z`} fill={`url(#${id("glow")})`} opacity={0.35} />
          <path d={`M${x + 14} 520 A86 86 0 0 1 ${x + 186} 520`} fill="none" stroke="#b89a76" strokeWidth={8} />
          <path d={`M${x + 14} 520 A86 86 0 0 1 ${x + 186} 520`} fill="none" stroke="#5e4c3c" strokeWidth={1} strokeDasharray="3 16" />
        </g>
      ))}
      {cols.map((x) => (
        <g key={x}>
          <rect x={x - 14} y={520} width={28} height={240} fill={`url(#${id("column")})`} />
          <rect x={x - 22} y={506} width={44} height={14} fill="#b89a76" />
          <rect x={x - 20} y={752} width={40} height={10} fill="#a88a68" />
        </g>
      ))}
      {/* the walk and the garden */}
      <rect x={0} y={760} width={1000} height={40} fill="#6e5a46" />
      <path d="M0 780 H1000" stroke="#4a3a2c" strokeWidth={1} strokeOpacity={0.6} />
      <rect x={0} y={800} width={1000} height={200} fill={`url(#${id("land")})`} />
      <path d="M440 1000 L470 800 L530 800 L560 1000Z" fill="#8a7a62" fillOpacity={0.7} />
      <path d="M0 900 H1000" stroke="#8a7a62" strokeOpacity={0.5} strokeWidth={14} />
      {[150, 330, 670, 850].map((x) => (
        <rect key={x} x={x - 70} y={812} width={140} height={22} rx={10} fill="#2a4426" />
      ))}
      {[
        [250, 868],
        [760, 868],
      ].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={60} ry={30} fill="#2f5a32" />
          {[-34, -12, 10, 30, -22, 20].map((dx, i) => (
            <circle key={dx} cx={x + dx} cy={y - 8 + (i % 3) * 8} r={5} fill="#a3242c" />
          ))}
        </g>
      ))}
      {[
        [80, 940, 1.1],
        [920, 940, 1.15],
      ].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 0 C-30 -60 -26 -210 0 -300 C26 -210 30 -60 0 0Z" fill="#1d3624" />
          <path d="M0 -300 C26 -210 30 -60 0 0 C10 -80 10 -200 0 -300Z" fill="#355a3a" fillOpacity={0.7} />
        </g>
      ))}
      {/* the last light falling across the garden */}
      <g>
        <Breathe p={p} />
        <path d="M1000 300 L1000 430 L340 1000 L150 1000Z" fill={`url(#${id("shaft")})`} />
        <path d="M1000 470 L1000 540 L640 1000 L540 1000Z" fill={`url(#${id("shaft")})`} opacity={0.7} />
      </g>
    </g>
  );
}

/* ---------------- the lakeshore at dawn ---------------- */

function Lake({ p, id }: { b: Backdrop; p: Paint; id: (k: string) => string }) {
  const r = rand(77);
  const path: ReactNode[] = [];
  for (let i = 0; i < 16; i++) {
    const y = 590 + i * 9 + i * i * 0.9;
    const w = 40 + i * 9;
    path.push(<path key={i} d={`M${r1(640 - w / 2 + (r() - 0.5) * 20)} ${r1(y)} h${r1(w * (0.5 + r() * 0.5))}`} stroke="#fff1c4" strokeOpacity={r1(0.75 - i * 0.035)} strokeWidth={2.4} strokeLinecap="round" />);
  }
  const glints: ReactNode[] = [];
  for (let i = 0; i < 34; i++) {
    const y = 600 + Math.pow(r(), 1.4) * 260;
    glints.push(<path key={i} d={`M${r1(r() * 1000)} ${r1(y)} h${r1(10 + r() * 34)}`} stroke="#ffe0b0" strokeOpacity={r1(0.12 + r() * 0.2)} strokeWidth={1.4} strokeLinecap="round" />);
  }
  const pebbles: ReactNode[] = [];
  for (let i = 0; i < 40; i++) pebbles.push(<ellipse key={i} cx={r1(r() * 1000)} cy={r1(905 + r() * 90)} rx={r1(4 + r() * 9)} ry={r1(2 + r() * 4)} fill="#3a3544" fillOpacity={0.8} />);
  const reeds = (x0: number, n: number, seed: number) => {
    const q = rand(seed);
    const out: ReactNode[] = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + q() * 120;
      const h = 90 + q() * 90;
      const lean = (q() - 0.5) * 40;
      out.push(
        <g key={`${seed}${i}`}>
          <path d={`M${r1(x)} 960 Q${r1(x + lean * 0.3)} ${r1(960 - h * 0.6)} ${r1(x + lean)} ${r1(960 - h)}`} fill="none" stroke="#1e2618" strokeWidth={3} />
          {i % 3 === 0 && <ellipse cx={r1(x + lean)} cy={r1(960 - h + 10)} rx={3.4} ry={12} fill="#2a2218" transform={`rotate(${r1(lean / 3)} ${r1(x + lean)} ${r1(960 - h + 10)})`} />}
        </g>,
      );
    }
    return out;
  };
  return (
    <g>
      <rect width={1000} height={600} fill={`url(#${id("sky")})`} />
      <Stars n={24} seed={13} y0={0} y1={260} p={p} dim={0.5} />
      <circle cx={640} cy={575} r={340} fill={`url(#${id("glow")})`} opacity={0.75} />
      <circle cx={640} cy={578} r={40} fill="#fff1c4" />
      <path d="M0 520 C90 500 160 470 260 488 C360 506 420 540 520 560 L760 560 C820 540 900 500 1000 512 V600 H0Z" fill="#6a5a86" />
      <path d="M0 560 C80 530 180 540 280 572 L340 590 H0Z" fill="#3e3a62" />
      <path d="M1000 556 C930 540 860 556 800 582 L780 590 H1000Z" fill="#3e3a62" />
      <rect x={0} y={580} width={1000} height={320} fill={`url(#${id("water")})`} />
      <rect x={0} y={580} width={1000} height={16} fill="#3e3a62" fillOpacity={0.35} />
      <g>
        <Breathe p={p} values="0.6;1;0.6" dur="4.5s" />
        {path}
      </g>
      <g>
        <Breathe p={p} values="1;0.5;1" dur="6s" />
        {glints}
      </g>
      <g transform="translate(300 660)">
        <path d="M-60 0 L60 0 L44 18 L-46 18Z" fill="#1a1828" />
        <path d="M-4 0 V-80" stroke="#1a1828" strokeWidth={3} />
        <path d="M-4 -76 L40 -8" stroke="#1a1828" strokeWidth={3} />
        <path d="M-60 22 L60 22 L44 36 L-46 36Z" fill="#1a1828" fillOpacity={0.25} />
      </g>
      <path d="M170 210 q9 -9 18 0 q9 -9 18 0 M220 240 q6 -6 12 0 q6 -6 12 0 M140 250 q5 -5 10 0 q5 -5 10 0" fill="none" stroke="#1a1a2e" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M0 880 C200 860 420 900 620 884 C800 870 900 890 1000 880 V1000 H0Z" fill="#1f1c26" />
      {pebbles}
      {reeds(20, 14, 21)}
      {reeds(860, 12, 22)}
    </g>
  );
}

/* ---------------- the hall of light ---------------- */

function Hall({ p, id }: { b: Backdrop; p: Paint; id: (k: string) => string }) {
  const r = rand(5);
  const motes: ReactNode[] = [];
  for (let i = 0; i < 40; i++) motes.push(<circle key={i} cx={r1(330 + r() * 300 + (r() * 200 - 60) * r())} cy={r1(300 + r() * 650)} r={r1(0.8 + r() * 1.4)} fill="#fff1c4" fillOpacity={r1(0.3 + r() * 0.5)} />);
  const floor: ReactNode[] = [];
  for (let k = 1; k < 9; k++) floor.push(<path key={`h${k}`} d={`M0 ${760 + k * k * 3.4} H1000`} stroke="#4a4050" strokeOpacity={0.5} strokeWidth={1} />);
  for (let xb = -700; xb <= 1700; xb += 160) {
    const xt = 500 + ((xb - 500) * (760 - 520)) / (1000 - 520);
    floor.push(<path key={`v${xb}`} d={`M${r1(xt)} 760 L${xb} 1000`} stroke="#4a4050" strokeOpacity={0.5} strokeWidth={1} />);
  }
  const column = (x: number, w: number, top: number, bottom: number) => (
    <g key={x}>
      <rect x={x - w / 2} y={top} width={w} height={bottom - top} fill={`url(#${id("column")})`} />
      <rect x={x - w / 2} y={top} width={w} height={bottom - top} fill="#000000" fillOpacity={x < 500 ? 0 : 0.12} />
      <rect x={x - w * 0.7} y={top - 6} width={w * 1.4} height={w * 0.35} fill="#5a4c5e" />
      <rect x={x - w * 0.65} y={bottom - w * 0.3} width={w * 1.3} height={w * 0.3} fill="#4a3e50" />
    </g>
  );
  return (
    <g>
      <rect width={1000} height={1000} fill={`url(#${id("sky")})`} />
      <circle cx={500} cy={340} r={330} fill={`url(#${id("glow")})`} opacity={0.5} />
      <path d="M420 540 V230 A80 80 0 0 1 580 230 V540Z" fill={`url(#${id("pane")})`} />
      <path d="M500 150 V540 M420 380 H580" stroke="#2e2638" strokeWidth={6} />
      <path d="M420 540 V230 A80 80 0 0 1 580 230 V540Z" fill="none" stroke="#3a3044" strokeWidth={10} />
      <path d="M0 760 H1000 V1000 H0Z" fill="#241e2a" />
      {floor}
      <ellipse cx={470} cy={900} rx={280} ry={70} fill={`url(#${id("glow")})`} opacity={0.4} />
      <g>
        <Breathe p={p} />
        <path d="M430 300 L580 300 L660 1000 L250 1000Z" fill={`url(#${id("shaft")})`} />
        <path d="M470 280 L560 280 L780 1000 L620 1000Z" fill={`url(#${id("shaft")})`} opacity={0.6} />
      </g>
      <g>
        <Breathe p={p} values="0.4;1;0.4" dur="9s" />
        {motes}
      </g>
      {column(330, 34, 200, 770)}
      {column(670, 34, 200, 770)}
      {column(200, 56, 110, 830)}
      {column(800, 56, 110, 830)}
      {column(60, 90, -20, 930)}
      {column(940, 90, -20, 930)}
      <rect width={1000} height={120} fill={`url(#${id("vault")})`} />
    </g>
  );
}

/* ---------------- the reading room by lamplight ---------------- */

const SPINES = ["#26519c", "#a3242c", "#3f7d4a", "#b08a2a", "#5a3a6e", "#d8c8a0", "#7a2a1f", "#2f5f7a"];
function Shelves({ x0, x1, seed, shade }: { x0: number; x1: number; seed: number; shade: string }) {
  const r = rand(seed);
  const out: ReactNode[] = [];
  for (let k = 0; k < 6; k++) {
    const base = 190 + k * 130;
    let x = x0 + 6;
    while (x < x1 - 30) {
      const w = 14 + Math.floor(r() * 13);
      const h = 70 + Math.floor(r() * 42);
      const col = SPINES[Math.floor(r() * SPINES.length)];
      const lean = r() < 0.06;
      out.push(
        <g key={`${k}-${x}`} transform={lean ? `rotate(-12 ${x} ${base})` : undefined}>
          <rect x={x} y={base - h} width={w} height={h} fill={col} />
          <rect x={x} y={base - h} width={w} height={h} fill={shade} />
          <path d={`M${x + 2} ${base - h + 12} h${w - 4} M${x + 2} ${base - 16} h${w - 4}`} stroke="#e8c868" strokeOpacity={0.55} strokeWidth={1.4} />
        </g>,
      );
      x += w + (lean ? 10 : 1);
    }
    out.push(<rect key={`b${k}`} x={x0} y={base} width={x1 - x0} height={10} fill="#4a3424" />);
  }
  return <g>{out}</g>;
}

function Library({ p, id }: { b: Backdrop; p: Paint; id: (k: string) => string }) {
  const win = "M390 620 V250 A110 110 0 0 1 610 250 V620Z";
  return (
    <g>
      <rect width={1000} height={1000} fill={`url(#${id("wall")})`} />
      <defs>
        <clipPath id={id("win")}>
          <path d={win} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id("win")})`}>
        <rect x={380} y={130} width={240} height={500} fill={`url(#${id("sky")})`} />
        <Stars n={30} seed={31} y0={140} y1={600} x0={390} x1={610} p={p} />
        <circle cx={560} cy={290} r={80} fill={`url(#${id("moon")})`} />
        <circle cx={560} cy={290} r={24} fill="#f4ead2" />
      </g>
      <path d="M500 140 V620 M390 420 H610" stroke="#3a2a20" strokeWidth={8} />
      <path d={win} fill="none" stroke="#4a3424" strokeWidth={14} />
      <rect x={372} y={618} width={256} height={16} fill="#4a3424" />
      <path d="M400 634 L600 634 L720 1000 L320 1000Z" fill={`url(#${id("moonbeam")})`} />
      {/* the shelves either side */}
      <rect x={0} y={60} width={320} height={800} fill="#1a1218" />
      <rect x={680} y={60} width={320} height={800} fill="#1a1218" />
      <Shelves x0={0} x1={300} seed={51} shade={`url(#${id("spine")})`} />
      <Shelves x0={700} x1={1000} seed={52} shade={`url(#${id("spine")})`} />
      <rect x={300} y={40} width={22} height={830} fill="#4a3424" />
      <rect x={678} y={40} width={22} height={830} fill="#4a3424" />
      <rect x={0} y={40} width={1000} height={24} fill="#3a2a1c" />
      {/* the floor and a rug */}
      <rect x={0} y={860} width={1000} height={140} fill="#2a1c16" />
      <path d="M0 900 H1000 M0 950 H1000" stroke="#1a100c" strokeWidth={2} />
      <path d="M260 1000 L340 900 L660 900 L740 1000Z" fill="#6e1f26" />
      <path d="M290 990 L352 912 L648 912 L710 990Z" fill="none" stroke="#b08a2a" strokeWidth={3} strokeOpacity={0.7} />
      {/* the desk and the lamp */}
      <rect x={100} y={836} width={260} height={16} fill="#3a2618" />
      <rect x={120} y={852} width={14} height={110} fill="#2a1a10" />
      <rect x={326} y={852} width={14} height={110} fill="#2a1a10" />
      <path d="M150 834 C170 824 190 824 210 832 C230 824 250 824 270 834 L270 838 H150Z" fill="#efe2c0" />
      <g>
        <Breathe p={p} values="0.85;1;0.9;1;0.85" dur="2.3s" />
        <circle cx={300} cy={790} r={270} fill={`url(#${id("glow")})`} opacity={0.55} />
      </g>
      <g transform="translate(300 834)">
        <path d="M-16 0 H16 L12 -8 H-12Z" fill="#b08a2a" />
        <path d="M-3 -8 V-26 H3 V-8Z" fill="#8a6a1a" />
        <path d="M-12 -26 H12 L8 -34 H-8Z" fill="#b08a2a" />
        <path d="M-8 -34 C-14 -50 -10 -66 -6 -74 H6 C10 -66 14 -50 8 -34Z" fill="#fff1c4" fillOpacity={0.35} stroke="#e8c868" strokeOpacity={0.6} />
        <path d="M0 -60 C4 -52 4 -46 0 -42 C-4 -46 -4 -52 0 -60Z" fill="#ffb43a" />
        <path d="M0 -55 C1.6 -50 1.6 -47 0 -45 C-1.6 -47 -1.6 -50 0 -55Z" fill="#fff4c7" />
      </g>
    </g>
  );
}

/* ---------------- the frame of every scene ---------------- */

const SCENES: Record<string, (x: { b: Backdrop; p: Paint; id: (k: string) => string }) => ReactNode> = {
  grove: Grove,
  desert: Desert,
  cloister: Cloister,
  lake: Lake,
  hall: Hall,
  library: Library,
};
/** Where each scene's sky gradient meets its horizon (y in the 1000 x 1000 picture). */
const HORIZON: Record<string, number> = { grove: 720, desert: 720, cloister: 340, lake: 590, hall: 1000, library: 620 };

export function BackdropScene({ b, rect, p }: { b: Backdrop; rect: Rect; p: Paint }) {
  const Scene = SCENES[b.id];
  if (!Scene) return null;
  const id = (k: string) => `${p.uid}k${k}`;
  const sky = b.sky;
  const horizon = HORIZON[b.id] ?? 700;
  const skyTop = b.id === "library" ? 140 : 0;
  return (
    <svg x={r1(rect.x)} y={r1(rect.y)} width={r1(rect.w)} height={r1(rect.h)} viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id("sky")} gradientUnits="userSpaceOnUse" x1="0" y1={skyTop} x2="0" y2={horizon}>
          {sky.map((s, i) => (
            <stop key={i} offset={String(sky.length > 1 ? i / (sky.length - 1) : 0)} stopColor={s} />
          ))}
        </linearGradient>
        <radialGradient id={id("glow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={b.light} stopOpacity={0.9} />
          <stop offset="0.35" stopColor={b.light} stopOpacity={0.35} />
          <stop offset="1" stopColor={b.light} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={id("haze")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e8ecff" stopOpacity={0.32} />
          <stop offset="0.6" stopColor="#b8c0ef" stopOpacity={0.1} />
          <stop offset="1" stopColor="#b8c0ef" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={id("land")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={b.id === "cloister" ? "#3e5a34" : "#23261a"} />
          <stop offset="1" stopColor={b.id === "cloister" ? "#1f3020" : "#121309"} />
        </linearGradient>
        <linearGradient id={id("stone")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a7258" />
          <stop offset="1" stopColor="#5e4c3c" />
        </linearGradient>
        <linearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1610" />
          <stop offset="1" stopColor="#3a2c22" />
        </linearGradient>
        <linearGradient id={id("column")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={b.id === "hall" ? "#2a2232" : "#6e5a46"} />
          <stop offset="0.55" stopColor={b.id === "hall" ? "#6a5a6e" : "#c4a680"} />
          <stop offset="1" stopColor={b.id === "hall" ? "#3a3040" : "#8a7258"} />
        </linearGradient>
        <linearGradient id={id("shaft")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={b.light} stopOpacity={0.3} />
          <stop offset="1" stopColor={b.light} stopOpacity={0.03} />
        </linearGradient>
        <linearGradient id={id("water")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8a878" />
          <stop offset="0.35" stopColor="#7a5a7e" />
          <stop offset="1" stopColor="#1e2546" />
        </linearGradient>
        <linearGradient id={id("pane")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset="1" stopColor="#e0b060" />
        </linearGradient>
        <linearGradient id={id("vault")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity={0.6} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={id("wall")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1620" />
          <stop offset="1" stopColor="#30222c" />
        </linearGradient>
        <radialGradient id={id("moon")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4ead2" stopOpacity={0.6} />
          <stop offset="1" stopColor="#f4ead2" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={id("moonbeam")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfd8ff" stopOpacity={0.14} />
          <stop offset="1" stopColor="#cfd8ff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={id("spine")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity={0.45} />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity={0.12} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.55} />
        </linearGradient>
        <radialGradient id={id("vig")} cx="0.5" cy="0.47" r="0.72">
          <stop offset="0.5" stopColor="#05060c" stopOpacity={0} />
          <stop offset="1" stopColor="#05060c" stopOpacity={0.6} />
        </radialGradient>
      </defs>
      <Scene b={b} p={p} id={id} />
      {/* keep the garland in front: a veil over the whole scene and a darker edge */}
      <rect width={1000} height={1000} fill="#0a0c18" fillOpacity={b.veil} />
      <rect width={1000} height={1000} fill={`url(#${id("vig")})`} />
    </svg>
  );
}
