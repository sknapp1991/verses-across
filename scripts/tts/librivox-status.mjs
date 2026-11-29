// Totals for the LibriVox nightly batch (scripts/tts/librivox-nightly.sh):
//   node scripts/tts/librivox-status.mjs
// done, failed, waiting, remaining; hours of audio; GB; and about how many nights are left.
import { estimate, measuredRate, pilot, queue, state } from "./librivox-nightly.mjs";

const st = state();
const q = queue();
const by = (s) => q.filter((x) => (st.books[x.work]?.status ?? "queued") === s);
const sum = (xs, f) => xs.reduce((n, x) => n + (f(x) || 0), 0);
const done = by("done");
const failed = by("failed");
const waiting = by("awaiting-upload");
const tooLong = by("too-long");
const left = q.filter((x) => !["done", "failed", "awaiting-upload", "too-long"].includes(st.books[x.work]?.status));
const rate = measuredRate(st);
// One night: 18:00-02:30 less a 45-minute reserved window = 465 minutes; count 420 to allow for gates and waits.
const NIGHT = 420;
const leftMin = sum(left, (x) => estimate(x, st));
const h = (n) => n.toFixed(1);
console.log(`LibriVox nightly (queue of ${q.length} solo books; ${pilot().length} pilot books live before it)`);
console.log(`  done       ${String(done.length).padStart(4)}   ${h(sum(done, (x) => x.hours))} h of audio, ${(sum(done, (x) => st.books[x.work].mb) / 1000).toFixed(2)} GB uploaded`);
console.log(`  failed     ${String(failed.length).padStart(4)}   ${h(sum(failed, (x) => x.hours))} h`);
if (waiting.length) console.log(`  waiting    ${String(waiting.length).padStart(4)}   passed the gate, not uploaded yet`);
if (tooLong.length) console.log(`  too long   ${String(tooLong.length).padStart(4)}`);
console.log(`  remaining  ${String(left.length).padStart(4)}   ${h(sum(left, (x) => x.hours))} h of audio, about ${(sum(left, (x) => x.hours) * 0.0285).toFixed(0)} GB at 28.5 MB/h`);
console.log(`  speed      ${rate ? `${rate.toFixed(2)} min per hour of audio (measured over ${done.length} books)` : "not measured yet (estimate: 2.5 min per hour of audio + 3 min a book)"}`);
console.log(`  nights     about ${Math.ceil(leftMin / NIGHT)} left (${Math.round(leftMin / 60)} h of runs, ${NIGHT} min a night)`);
const running = q.filter((x) => ["running", "stopped"].includes(st.books[x.work]?.status));
for (const x of running) console.log(`  ${st.books[x.work].status}: ${x.title} (${x.version})${st.books[x.work].reason ? ` - ${st.books[x.work].reason}` : ""}`);
for (const x of failed.slice(-5)) console.log(`  failed: ${x.title} (${x.version}) - ${st.books[x.work].reason ?? ""}`);
