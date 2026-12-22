"use client";

/**
 * Tradition doorways (roadmap TD, my brother's Dec 10 idea, hub 43d342b3): each tradition's article carries one small
 * surprise of its own under the title. Plain SVG + CSS animations only (old Safari 15.6 keeps working); everything
 * settles to a still picture for readers who ask for reduced motion (globals.css, .dw-*). Decorative: the caption
 * carries the words, the drawing is aria-hidden.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

const a = "underline decoration-line underline-offset-2 hover:text-ink";

function Frame({ children, caption }: { children: ReactNode; caption: ReactNode }) {
  return (
    <figure className="dw my-2 flex flex-col items-center gap-2 rounded-2xl border border-line bg-panel px-4 py-5 print:hidden">
      <div aria-hidden className="flex h-28 w-full items-center justify-center text-ink">
        {children}
      </div>
      <figcaption className="max-w-prose text-center text-sm">{caption}</figcaption>
    </figure>
  );
}

/** Judaism: the Torah's first word writes itself, right to left. */
function Bereshit() {
  const letters = ["ב", "ר", "א", "ש", "י", "ת"];
  return (
    <Frame
      caption={
        <>
          <span lang="he">בראשית</span>, <i>bereshit</i>, “in the beginning”: the first word of the Torah (
          <Link href="/read/tanakh/gen/1" className={a}>
            Genesis 1:1
          </Link>
          ). It begins with <i>bet</i>, the second letter of the alphabet.
        </>
      }
    >
      <div dir="rtl" lang="he" className="font-serif text-6xl leading-none">
        {letters.map((l, i) => (
          <span key={i} className="dw-letter" style={{ animationDelay: `${0.35 + i * 0.45}s` }}>
            {l}
          </span>
        ))}
      </div>
    </Frame>
  );
}

/** Islam: an eight-pointed star of two squares, drawn line by line, three tiles wide. */
function Star() {
  const sq = "M-30,-30 L30,-30 L30,30 L-30,30 Z";
  const tile = (x: number, d: number) => (
    <g key={x} transform={`translate(${x},50)`}>
      <circle r="44" className="dw-line" style={{ animationDelay: `${d}s` }} />
      <path d={sq} className="dw-line" style={{ animationDelay: `${d + 0.3}s` }} />
      <path d={sq} transform="rotate(45)" className="dw-line" style={{ animationDelay: `${d + 0.6}s` }} />
      <circle r="12" className="dw-line" style={{ animationDelay: `${d + 0.9}s` }} />
    </g>
  );
  return (
    <Frame caption="Two squares, one turned, make an eight-pointed star: one of the oldest building blocks of the geometric patterns found across Islamic art, which repeat without end.">
      <svg viewBox="0 0 300 100" className="h-full max-w-full" fill="none" stroke="currentColor" strokeWidth="1.5">
        {[50, 150, 250].map((x, i) => tile(x, i * 0.5))}
      </svg>
    </Frame>
  );
}

/** Hinduism: Om, with its sound drawn as a wave that fades into silence. */
function Om() {
  const pts: string[] = [];
  for (let x = 0; x <= 240; x += 2) {
    const amp = 18 * Math.exp(-x / 110) * Math.min(1, x / 12);
    pts.push(`${x},${(30 + amp * Math.sin(x / 4.2)).toFixed(1)}`);
  }
  return (
    <Frame
      caption={
        <>
          Om, the sacred syllable spoken at the start of prayers and readings. “Let a man meditate on the syllable Om,” the
          Chandogya Upanishad begins (
          <Link href="/read/upanishads/chandogya/1" className={a}>
            1.1.1
          </Link>
          , Max Müller’s translation).
        </>
      }
    >
      <div className="flex items-center gap-4">
        <span lang="sa" className="dw-fade font-serif text-6xl leading-none">
          ॐ
        </span>
        <svg viewBox="0 0 240 60" className="h-16 w-48 sm:w-60" fill="none" stroke="currentColor" strokeWidth="1.5">
          <polyline points={pts.join(" ")} className="dw-line dw-wave" />
        </svg>
      </div>
    </Frame>
  );
}

/** Buddhism: a circle to breathe with, in for four counts and out for six. Starts only when asked. */
function Breath() {
  const [on, setOn] = useState(false);
  return (
    <figure className="dw my-2 flex flex-col items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-5 print:hidden">
      <div aria-hidden className="relative flex h-28 w-28 items-center justify-center">
        <span className={`absolute inset-0 rounded-full border border-current text-ink ${on ? "dw-breathe" : "scale-75"}`} />
        {on && (
          <span className="relative text-sm text-ink">
            <span className="dw-in">in</span>
            <span className="dw-out absolute left-1/2 top-0 -translate-x-1/2">out</span>
          </span>
        )}
      </div>
      <figcaption className="max-w-prose text-center text-sm">
        Read at the pace of a breath: in for four, out for six. Mindfulness of breathing is taught in the{" "}
        <Link href="/read/tipitaka/mn/118" className={a}>
          Anapanasati Sutta (MN 118)
        </Link>
        .{" "}
        <button type="button" onClick={() => setOn((x) => !x)} className={`${a} font-medium`}>
          {on ? "Stop" : "Breathe with it"}
        </button>
      </figcaption>
    </figure>
  );
}

/** Taoism: the taiji turns as you read down the page. */
function Taiji() {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const turn = () => {
      raf = 0;
      ref.current?.setAttribute("transform", `rotate(${(window.scrollY / 6) % 360})`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(turn);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <Frame
      caption={
        <>
          Dark and light, each holding a seed of the other, turning as you read. “All things leave behind them the
          Obscurity (out of which they have come), and go forward to embrace the Brightness” (
          <Link href="/read/tao-te-ching/ttc/42" className={a}>
            Tao Te Ching 42
          </Link>
          , James Legge’s translation).
        </>
      }
    >
      <svg viewBox="-50 -50 100 100" className="h-full">
        <g ref={ref}>
          <circle r="46" fill="var(--panel, #fff)" stroke="currentColor" strokeWidth="1.5" />
          <path d="M0,-46 A46,46 0 0,1 0,46 A23,23 0 0,1 0,0 A23,23 0 0,0 0,-46 Z" fill="currentColor" />
          <circle cy="-23" r="6" fill="currentColor" />
          <circle cy="23" r="6" fill="var(--panel, #fff)" />
        </g>
      </svg>
    </Frame>
  );
}

/** Christianity: the fish drawn in two strokes, then its Greek letters. */
function Ichthys() {
  return (
    <Frame
      caption={
        <>
          <span lang="el">ΙΧΘΥΣ</span>, <i>ichthys</i>, Greek for “fish”. Early Christians read its letters as the first
          letters of <i>Iēsous Christos, Theou Huios, Sōtēr</i>: “Jesus Christ, God’s Son, Saviour”.
        </>
      }
    >
      <svg viewBox="0 0 220 100" className="h-full max-w-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M20,30 Q100,-15 180,70" className="dw-line" />
        <path d="M20,70 Q100,115 180,30" className="dw-line" style={{ animationDelay: "0.6s" }} />
        <text x="96" y="56" textAnchor="middle" fill="currentColor" stroke="none" fontSize="17" letterSpacing="2" className="dw-fade font-serif" style={{ animationDelay: "1.6s" }} lang="el">
          ΙΧΘΥΣ
        </text>
      </svg>
    </Frame>
  );
}

/** Sikhism: Ik Onkar, the first words of the Guru Granth Sahib. */
function IkOnkar() {
  return (
    <Frame
      caption={
        <>
          <span lang="pa">ੴ</span>, <i>Ik Onkar</i>: the numeral one joined to the sound of the Creator. The Guru Granth
          Sahib opens with it: “One Universal Creator God. The Name Is Truth.” (
          <Link href="/read/ggs/opening-banis-japji-so-dar-sohila/1" className={a}>
            Mul Mantar
          </Link>
          , Sant Singh Khalsa’s translation).
        </>
      }
    >
      <span lang="pa" className="dw-fade dw-glow font-serif text-7xl leading-none">
        ੴ
      </span>
    </Frame>
  );
}

/** Jainism: creatures drift in from the water to the island that shelters them. */
function Island() {
  const beings = [
    [-120, -30], [-100, 25], [-60, -40], [70, -38], [110, -20], [120, 28], [55, 40], [-45, 42],
  ];
  return (
    <Frame
      caption={
        <>
          “A great sage, neither injuring nor injured, becomes a shelter for all sorts of afflicted creatures, even as an
          island, which is never covered with water” (
          <Link href="/read/jaina/akaranga/6" className={a}>
            Akaranga Sutra
          </Link>
          , Hermann Jacobi’s translation).
        </>
      }
    >
      <svg viewBox="-150 -50 300 100" className="h-full max-w-full" fill="none" stroke="currentColor" strokeWidth="1.2">
        {[-28, 0, 28].map((y, i) => (
          <path key={y} d={`M-150,${y} q25,-6 50,0 t50,0 t50,0 t50,0 t50,0 t50,0`} className="dw-line" style={{ animationDelay: `${i * 0.3}s`, opacity: 0.4 }} />
        ))}
        <ellipse rx="34" ry="20" fill="var(--panel, #fff)" className="dw-line" style={{ animationDelay: "0.8s" }} />
        {beings.map(([x, y], i) => (
          <g key={i} className="dw-drift" style={{ ["--dx" as string]: `${-x * 0.72}px`, ["--dy" as string]: `${-y * 0.6}px`, animationDelay: `${1.2 + i * 0.15}s` }}>
            <circle cx={x} cy={y} r="3" fill="currentColor" stroke="none" />
          </g>
        ))}
      </svg>
    </Frame>
  );
}

/** Confucianism: the Analects' first words, written top to bottom. */
function Xue() {
  const chars = ["學", "而", "時", "習", "之"];
  return (
    <Frame
      caption={
        <>
          <span lang="zh">學而時習之</span>: the Analects’ first words. “Is it not pleasant to learn with a constant
          perseverance and application?” (
          <Link href="/read/analects/analects/1#v1" className={a}>
            Analects 1.1
          </Link>
          , James Legge’s translation).
        </>
      }
    >
      <div lang="zh" className="flex flex-col items-center font-serif text-[1.35rem] leading-[1.1]">
        {chars.map((c, i) => (
          <span key={i} className="dw-letter" style={{ animationDelay: `${0.3 + i * 0.4}s` }}>
            {c}
          </span>
        ))}
      </div>
    </Frame>
  );
}

/** Shinto: a torii gate, drawn beam by beam. */
function Torii() {
  return (
    <Frame caption="A torii marks the way from the everyday world into a shrine’s sacred ground. Visitors often bow once before passing through.">
      <svg viewBox="0 0 160 100" className="h-full max-w-full" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
        <path d="M45,30 L40,96" className="dw-line" />
        <path d="M115,30 L120,96" className="dw-line" style={{ animationDelay: "0.3s" }} />
        <path d="M22,18 Q80,8 138,18" className="dw-line" style={{ animationDelay: "0.7s" }} />
        <path d="M34,34 L126,34" className="dw-line" style={{ animationDelay: "1s" }} />
        <path d="M80,20 L80,34" className="dw-line" style={{ animationDelay: "1.3s" }} strokeWidth="3" />
      </svg>
    </Frame>
  );
}

/** Zoroastrianism: a flame in its vase, never quite still. */
function Flame() {
  return (
    <Frame caption="Fire, kept burning in fire temples and lit at home, is for Zoroastrians a sign of asha, truth and right order. Prayers are said facing a source of light.">
      <svg viewBox="0 0 100 100" className="h-full" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M30,70 L70,70 L62,82 L66,94 L34,94 L38,82 Z" className="dw-line" />
        <g className="dw-flicker">
          <path d="M50,66 C30,56 38,38 46,30 C46,40 52,42 54,34 C60,42 70,54 50,66 Z" fill="currentColor" fillOpacity="0.18" className="dw-line" style={{ animationDelay: "0.8s" }} />
        </g>
      </svg>
    </Frame>
  );
}

/** Bahá'í: a nine-pointed star drawn in one line. */
function Nine() {
  const pts: string[] = [];
  for (let k = 0; k < 9; k++) {
    const t = ((k * 4) % 9) * ((2 * Math.PI) / 9) - Math.PI / 2;
    pts.push(`${(46 * Math.cos(t)).toFixed(1)},${(46 * Math.sin(t)).toFixed(1)}`);
  }
  return (
    <Frame caption="Nine, the highest single digit, is often taken in Bahá’í writing as a sign of completeness. The nine-pointed star is a common Bahá’í symbol, and every House of Worship has nine sides.">
      <svg viewBox="-50 -50 100 100" className="h-full" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <polygon points={pts.join(" ")} className="dw-line dw-wave" />
      </svg>
    </Frame>
  );
}

/** Greek & Roman: the Delphic saying, cut letter by letter. */
function Gnothi() {
  const letters = "ΓΝΩΘΙ ΣΑΥΤΟΝ".split("");
  return (
    <Frame caption={<><span lang="el">ΓΝΩΘΙ ΣΑΥΤΟΝ</span>, “know yourself”: one of the sayings ancient writers say was inscribed at Apollo’s temple at Delphi.</>}>
      <div lang="el" className="font-serif text-3xl tracking-[0.3em] sm:text-4xl">
        {letters.map((l, i) => (
          <span key={i} className="dw-letter" style={{ animationDelay: `${0.2 + i * 0.18}s` }}>
            {l === " " ? "\u00a0" : l}
          </span>
        ))}
      </div>
    </Frame>
  );
}

/** Europe: the first six runes, which give the futhark its name. */
function Futhark() {
  const runes = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ"];
  return (
    <Frame
      caption={
        <>
          ᚠᚢᚦᚨᚱᚲ: the first six runes of the oldest runic alphabet, which give it its name. In the Hovamol, Othin wins the
          runes: “I ween that I hung on the windy tree, Hung there for nights full nine” (
          <Link href="/read/edda/poetic-edda/2#v139" className={a}>
            Poetic Edda
          </Link>
          , Henry Adams Bellows’s translation).
        </>
      }
    >
      <div className="font-serif text-5xl tracking-[0.25em]">
        {runes.map((r, i) => (
          <span key={i} className="dw-letter" style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
            {r}
          </span>
        ))}
      </div>
    </Frame>
  );
}

/** Egypt: the heart and the feather of Maat, settling level on the scales. */
function Scales() {
  return (
    <Frame
      caption={
        <>
          In the Book of the Dead the heart is weighed against the feather of Maat, truth and right order. The dead declare,
          “I bring to thee Right and have put a stop to Wrong” (
          <Link href="/read/book-of-the-dead/book-of-the-dead/125#v6" className={a}>
            Chapter 125
          </Link>
          , Peter Le Page Renouf’s translation).
        </>
      }
    >
      <svg viewBox="0 0 160 100" className="h-full max-w-full" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M80,20 L80,92 M60,92 L100,92" className="dw-line" />
        <g className="dw-settle">
          <path d="M30,24 L130,24" />
          <path d="M30,24 L20,52 M30,24 L40,52 M16,52 L44,52" />
          <path d="M130,24 L120,52 M130,24 L140,52 M116,52 L144,52" />
          <path d="M30,46 C22,36 24,30 30,34 C36,30 38,36 30,46 Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M130,48 C126,38 128,30 133,28 M130,48 C134,40 134,34 133,28" />
        </g>
        <circle cx="80" cy="20" r="3" fill="currentColor" stroke="none" />
      </svg>
    </Frame>
  );
}

/** Yoga: a lotus opening, untouched by the water beneath it. */
function Lotus() {
  const petals = [-60, -30, 0, 30, 60];
  return (
    <Frame
      caption={
        <>
          The lotus grows from mud and rises clean above the water. The Gita uses it for acting without attachment: such a
          person “is unaffected by sin as a lotus leaf by the waters” (
          <Link href="/read/gita/gita/5#v10" className={a}>
            Bhagavad Gita 5:10
          </Link>
          , Annie Besant’s translation).
        </>
      }
    >
      <svg viewBox="-60 -55 120 80" className="h-full max-w-full" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M-55,20 q14,-6 28,0 t28,0 t28,0 t28,0" className="dw-line" style={{ opacity: 0.45 }} />
        {petals.map((deg) => (
          <path key={deg} d="M0,10 C-12,-8 -8,-30 0,-42 C8,-30 12,-8 0,10 Z" transform={`rotate(${deg} 0 10)`} className="dw-line" style={{ animationDelay: `${0.4 + Math.abs(deg) / 30 * 0.35}s` }} />
        ))}
      </svg>
    </Frame>
  );
}

/** African & Diaspora: Sankofa, the Akan heart-shaped sign, drawn in one line. */
function Sankofa() {
  return (
    <Frame caption="Sankofa, one of the Adinkra signs of the Akan of Ghana. Its name is often explained as “go back and fetch it”: return for what was left behind, and carry it forward.">
      <svg viewBox="0 0 100 100" className="h-full" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M50,86 C20,64 14,40 26,28 C36,18 48,26 50,36 C52,26 64,18 74,28 C86,40 80,64 50,86 Z" className="dw-line dw-wave" />
        <path d="M26,28 C22,40 34,48 42,42 M74,28 C78,40 66,48 58,42" className="dw-line" style={{ animationDelay: "1.6s" }} />
        <path d="M44,86 L50,96 L56,86" className="dw-line" style={{ animationDelay: "2s" }} />
      </svg>
    </Frame>
  );
}

/** Indigenous: the Pleiades appear, one star at a time. */
function Pleiades() {
  const stars: [number, number, number][] = [
    [30, 40, 3.2], [52, 30, 3.6], [70, 44, 3], [44, 54, 2.8], [62, 62, 2.6], [84, 34, 2.4], [38, 70, 2.2],
  ];
  return (
    <Frame caption="The Pleiades. Peoples on every inhabited continent tell stories about this small cluster of stars, from the Māori, whose new year comes with Matariki’s rising, to Aboriginal Australian peoples and the nations of the Americas, each in its own way.">
      <svg viewBox="0 0 110 100" className="h-full" fill="currentColor">
        {stars.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} className="dw-letter" style={{ animationDelay: `${0.4 + i * 0.4}s` }} />
        ))}
      </svg>
    </Frame>
  );
}

/** Philosophy & Secular: Socrates' sentence, one word at a time. */
function Examined() {
  const words = "the unexamined life is not worth living".split(" ");
  return (
    <Frame
      caption={
        <>
          Socrates at his trial, in Plato’s Apology (
          <Link href="/read/plato-dialogues/apology/1#v68" className={a}>
            Benjamin Jowett’s translation
          </Link>
          ).
        </>
      }
    >
      <p className="max-w-md text-center font-serif text-2xl italic leading-snug text-ink">
        “
        {words.map((w, i) => (
          <span key={i} className="dw-letter" style={{ animationDelay: `${0.3 + i * 0.3}s` }}>
            {w}{i < words.length - 1 ? " " : ""}
          </span>
        ))}
        ”
      </p>
    </Frame>
  );
}

/** Psychology: rings spreading outward from a single point. */
function Ripples() {
  return (
    <Frame
      caption={
        <>
          William James defined religion, for his lectures, as “the feelings, acts, and experiences of individual men in
          their solitude, so far as they apprehend themselves to stand in relation to whatever they may consider the
          divine” (
          <Link href="/read/varieties/varieties/2#v13" className={a}>
            The Varieties of Religious Experience
          </Link>
          ).
        </>
      }
    >
      <svg viewBox="-50 -50 100 100" className="h-full" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle r="3" fill="currentColor" stroke="none" />
        {[0, 1, 2].map((i) => (
          <circle key={i} r="44" className="dw-ripple" style={{ animationDelay: `${i * 1.3}s` }} />
        ))}
      </svg>
    </Frame>
  );
}

const TOUCHES: Record<string, () => ReactNode> = {
  "tradition-african-diaspora": Sankofa,
  "tradition-indigenous": Pleiades,
  "tradition-philosophy-secular": Examined,
  "tradition-psychology": Ripples,
  "tradition-greek-roman": Gnothi,
  "tradition-european": Futhark,
  "tradition-egypt-near-east": Scales,
  "tradition-yoga": Lotus,
  "tradition-confucianism": Xue,
  "tradition-shinto": Torii,
  "tradition-zoroastrianism": Flame,
  "tradition-bahai": Nine,
  "tradition-christianity": Ichthys,
  "tradition-sikhism": IkOnkar,
  "tradition-jainism": Island,
  "tradition-judaism": Bereshit,
  "tradition-islam": Star,
  "tradition-hinduism": Om,
  "tradition-buddhism": Breath,
  "tradition-taoism": Taiji,
};

export function DoorwayTouch({ slug }: { slug: string }) {
  const T = TOUCHES[slug];
  return T ? <T /> : null;
}
