"use client";
/**
 * Offline downloads: choose a language, then versions to keep on this device, optionally with their
 * recorded read-along audio (all books or chosen ones). Sizes show before anything starts; what's
 * saved is listed with Update and Delete. The work itself is in src/lib/downloads.ts.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SITE_SIDE } from "@/lib/site";
import { catalog, getVersion, sideOfWork } from "@/lib/catalog";
import {
  audioKey,
  busy as busyNow,
  cancelDownload,
  checkSaved,
  dismissJob,
  downloadAudio,
  downloadText,
  formatBytes,
  loadIndex,
  refreshDownload,
  removeAllDownloads,
  removeDownload,
  storageInfo,
  supported,
  textKey,
  useDownloads,
  type OfflineIndex,
  type Saved,
} from "@/lib/downloads";
import { useRecordings, type Recording } from "@/lib/recordings";
import { toast } from "@/lib/ui-store";
import { CloseIcon } from "./icons";
import { Modal } from "./modal";
import { useReaderState } from "./use-reader-state";

let open = false;
const subs = new Set<() => void>();
const setOpen = (v: boolean) => {
  open = v;
  subs.forEach((l) => l());
};
export const openDownloads = () => setOpen(true);
const useOpen = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => open,
    () => false,
  );

export function DownloadsDialog() {
  const isOpen = useOpen();
  return (
    <Modal open={isOpen} onClose={() => setOpen(false)} variant="card" label="Offline downloads">
      {isOpen && <Body />}
    </Modal>
  );
}

/** The button in Display options (phone: the More sheet) that opens the window. */
const noSubscribe = () => () => {};
export function OfflineDownloadsButton() {
  const { saved } = useDownloads();
  const n = Object.keys(saved).length;
  // Decided after hydration (the server can't know), so the first render matches the page's HTML.
  const ok = useSyncExternalStore(noSubscribe, supported, () => true);
  if (!ok) return null;
  return (
    <div className="space-y-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">Offline</h3>
      <button
        type="button"
        onClick={openDownloads}
        className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm hover:border-faint"
      >
        Offline downloads{n ? ` · ${n} saved` : ""}
      </button>
      <p className="text-xs text-faint">Keep versions, and their read-along audio, on this device to read and listen with no signal.</p>
    </div>
  );
}

const LANG_NAMES: Record<string, string> = { pi: "Pāli" }; // not every browser knows these
const langName = (code: string) => {
  if (LANG_NAMES[code]) return LANG_NAMES[code];
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
};
const workName = (id: string) => catalog.works.find((w) => w.id === id)?.name ?? id;
const btn = "min-h-10 rounded-lg px-3 text-sm";

function Body() {
  const { saved, job, missing } = useDownloads();
  const { versions: reading } = useReaderState();
  const recordings = useRecordings();
  const [index, setIndex] = useState<OfflineIndex | null>(null);
  const [space, setSpace] = useState<{ used: number; free: number } | null>(null);
  const [lang, setLang] = useState<string>("reading");
  const [confirmAll, setConfirmAll] = useState(false);
  // Folding sections: "On this device" starts folded when it holds more than a few items; "Add" starts open.
  const [savedFold, setSavedFold] = useState<boolean | null>(null); // null: not chosen yet
  const savedOpen = savedFold ?? Object.keys(saved).length <= 3;
  const setSavedOpen = (v: boolean) => setSavedFold(v);
  const [addOpen, setAddOpen] = useState(true);

  useEffect(() => {
    void loadIndex().then(setIndex);
    void checkSaved();
  }, []);
  useEffect(() => {
    void storageInfo().then(setSpace);
  }, [saved, job]);

  const languages = useMemo(() => {
    const count = new Map<string, number>();
    for (const v of catalog.versions)
      if (index?.texts[`${v.work}/${v.id}`] && sideOfWork(v.work) === SITE_SIDE && !v.fillsGap) count.set(v.language, (count.get(v.language) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1] || langName(a[0]).localeCompare(langName(b[0]))).map(([code]) => code);
  }, [index]);

  const shown = useMemo(() => {
    // this site's books only; AI gap fillers (row AX) are saved together with the version they fill (lib/downloads.ts)
    const list = catalog.versions.filter((v) => index?.texts[`${v.work}/${v.id}`] && sideOfWork(v.work) === SITE_SIDE && !v.fillsGap);
    if (lang === "all") return list;
    return lang === "reading" ? list.filter((v) => reading.includes(v.id)) : list.filter((v) => v.language === lang);
  }, [index, lang, reading]);

  /* ---------- several at once: tick versions (or Select all), choose Text / Audio / Both ---------- */
  const [picked, setPicked] = useState<string[]>([]); // "work/version"
  const [what, setWhat] = useState<"text" | "audio" | "both">("text");
  const [batch, setBatch] = useState<{ done: number; total: number } | null>(null);
  const stopBatch = useRef(false);
  /** The first recording of a version that has audio files (the one Download all uses). */
  const voiceOf = (version: string) => (index ? recordings.find((r) => r.version === version && index.audio[r.id]) : undefined);
  /** Everything the chosen kind (Text / Audio / Both) needs of this version is already on the device. */
  const isDone = (work: string, version: string) => {
    if (what !== "audio" && !saved[textKey(work, version)]) return false;
    const r = what !== "text" ? voiceOf(version) : undefined;
    if (r && index) {
      const s = saved[audioKey(r.version, r.voice)];
      const have = s?.kind === "audio" ? s.books : [];
      if (Object.keys(index.audio[r.id]).some((b) => !have.includes(b))) return false;
    }
    return true;
  };
  // Audio: only the versions that have read-along audio (ticket 75d47734: the list follows Text / Audio / Both).
  const listed = what === "audio" ? shown.filter((v) => voiceOf(v.id)) : shown;
  const shownKeys = listed.filter((v) => !isDone(v.work, v.id)).map((v) => `${v.work}/${v.id}`); // what Select all picks
  const allShownPicked = shownKeys.length > 0 && shownKeys.every((k) => picked.includes(k));
  const hiddenPicked = picked.filter((k) => !listed.some((v) => `${v.work}/${v.id}` === k)).length;
  const plan = useMemo(() => {
    const steps: { bytes: number; go: () => Promise<boolean> }[] = [];
    if (!index) return steps;
    for (const k of picked) {
      const [work, version] = k.split("/");
      const t = index.texts[k];
      if (what !== "audio" && t && !saved[textKey(work, version)]) steps.push({ bytes: t.bytes, go: () => downloadText(work, version) });
      const r = what !== "text" ? voiceOf(version) : undefined;
      if (r) {
        const s = saved[audioKey(r.version, r.voice)];
        const have = s?.kind === "audio" ? s.books : [];
        const books = Object.keys(index.audio[r.id]).filter((b) => !have.includes(b));
        if (books.length)
          steps.push({
            bytes: books.reduce((a, b) => a + index.audio[r.id][b][0], 0),
            go: () => downloadAudio(r, books),
          });
      }
    }
    return steps;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- voiceOf only reads index + recordings
  }, [index, picked, what, saved, recordings]);
  const planBytes = plan.reduce((a, s) => a + s.bytes, 0);
  const pickedWithAudio = picked.filter((k) => voiceOf(k.split("/")[1])).length;

  const runBatch = async () => {
    if (job && !job.error) {
      toast("Another download is running. Press Download again when it finishes.", 4000);
      return;
    }
    const s = await storageInfo();
    if (s && planBytes > s.free * 0.9) {
      toast(`Not enough space: this needs ${formatBytes(planBytes)}, and about ${formatBytes(s.free)} is free.`, 5000);
      return;
    }
    const steps = [...plan];
    stopBatch.current = false;
    let ok = 0;
    for (let i = 0; i < steps.length && !stopBatch.current; i++) {
      setBatch({ done: i, total: steps.length });
      if (await steps[i].go()) ok++;
      else {
        // Stopped, out of space or a failed file: that message stays up. Anything else (another download took
        // the slot): say so. Either way, Download selected again carries on, skipping what's saved.
        if (!stopBatch.current && !busyNow()) toast("Download paused. Press Download selected again to carry on.", 4000);
        break;
      }
    }
    setBatch(null);
    if (ok === steps.length) {
      toast(`Saved ${steps.length} download${steps.length === 1 ? "" : "s"} for offline use`, 3000);
      setPicked([]);
    }
  };

  /** Start a download unless it clearly won't fit. */
  const start = async (bytes: number, go: () => Promise<boolean>, done: string) => {
    if (job && !job.error) {
      toast("Another download is running. It continues when that one finishes: press Download again then.", 4000);
      return;
    }
    const s = await storageInfo();
    if (s && bytes > s.free * 0.9) {
      toast(`Not enough space: this needs ${formatBytes(bytes)}, and about ${formatBytes(s.free)} is free.`, 5000);
      return;
    }
    if (await go()) toast(done, 3000);
  };

  const savedList = Object.entries(saved).sort((a, b) => b[1].at - a[1].at);

  return (
    <div className="flex max-h-[85dvh] flex-col desk:max-h-[80vh]">
      <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
        <h2 className="font-serif text-lg font-semibold">Offline downloads</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-3 text-sm">
        <p className="text-muted">
          Save versions on this device to read with no signal, and their read-along audio to listen offline too. The size shows before anything downloads.
          {space ? ` About ${formatBytes(space.free)} free for this site.` : ""}
        </p>

        {job && (
          <div className="space-y-2 rounded-xl border border-line px-3 py-3" role="status" aria-live="polite">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium text-ink">
                {job.error ? "Download stopped" : `Saving ${job.label}…`}
                {batch && !job.error ? (
                  <span className="font-normal text-faint">
                    {" "}
                    ({batch.done + 1} of {batch.total})
                  </span>
                ) : null}
              </span>
              <span className="tabular-nums text-faint">
                {formatBytes(job.bytesDone)} of {formatBytes(job.bytesTotal)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-raised" aria-hidden>
              <div
                className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none"
                style={{
                  width: `${Math.round((job.done / Math.max(1, job.total)) * 100)}%`,
                }}
              />
            </div>
            {job.error ? (
              <div className="flex items-start justify-between gap-2">
                <p className="text-ink">{job.error}</p>
                <button type="button" onClick={dismissJob} className={`${btn} shrink-0 border border-line`}>
                  OK
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-faint">
                  {job.done} of {job.total} files
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopBatch.current = true;
                    cancelDownload();
                  }}
                  className={`${btn} border border-line`}
                >
                  Stop
                </button>
              </div>
            )}
          </div>
        )}

        {savedList.length > 0 && (
          <section className="space-y-2" aria-label="On this device">
            <Fold label={`On this device · ${savedList.length}`} open={savedOpen} onToggle={() => setSavedOpen(!savedOpen)} />
            {savedOpen && (
              <>
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {savedList.map(([key, s]) => (
                    <SavedRow key={key} k={key} s={s} recordings={recordings} busy={(!!job && !job.error) || !!batch} missing={missing[key] ?? 0} />
                  ))}
                </ul>
                {!confirmAll ? (
                  <button type="button" onClick={() => setConfirmAll(true)} className="text-xs text-faint underline underline-offset-2 hover:text-muted">
                    Delete all downloads…
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-ink">Delete every saved version and recording from this device?</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeAllDownloads();
                        setConfirmAll(false);
                        toast("All downloads deleted");
                      }}
                      className={`${btn} bg-ink font-medium text-paper`}
                    >
                      Delete all
                    </button>
                    <button type="button" onClick={() => setConfirmAll(false)} className={`${btn} text-muted hover:bg-raised`}>
                      Cancel
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        <section className="space-y-2" aria-label="Add downloads">
          <Fold label="Add" open={addOpen} onToggle={() => setAddOpen(!addOpen)} />
          {addOpen && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Language">
                {["reading", "all", ...languages].map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={lang === code}
                    onClick={() => setLang(code)}
                    className={`min-h-9 rounded-full border px-3 text-xs ${lang === code ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:border-faint"}`}
                  >
                    {code === "reading" ? "Reading now" : code === "all" ? "All languages" : langName(code)}
                  </button>
                ))}
              </div>
              {!index ? (
                <p className="text-faint">Loading sizes…</p>
              ) : shown.length === 0 ? (
                <p className="text-faint">Nothing to show for this language.</p>
              ) : (
                <>
                  <div className="space-y-2 rounded-xl border border-line bg-raised/40 px-3 py-2.5" aria-label="Download several at once" role="group">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!shownKeys.length}
                        onClick={() => setPicked((p) => (allShownPicked ? [] : [...new Set([...p, ...shownKeys])]))}
                        className={`${btn} border border-line disabled:opacity-50`}
                      >
                        {!shownKeys.length ? "✓ All downloaded" : allShownPicked ? "Clear selection" : `Select all ${shownKeys.length}`}
                      </button>
                      {picked.length > 0 && !allShownPicked && (
                        <button type="button" onClick={() => setPicked([])} className={`${btn} text-muted hover:bg-raised`}>
                          Clear
                        </button>
                      )}
                      <div className="flex overflow-hidden rounded-lg border border-line text-xs" role="group" aria-label="What to download">
                        {(["text", "audio", "both"] as const).map((w) => (
                          <button
                            key={w}
                            type="button"
                            aria-pressed={what === w}
                            onClick={() => {
                              setWhat(w);
                              setPicked([]); // a new kind: start the selection afresh
                            }}
                            className={`min-h-10 px-3 ${what === w ? "bg-accent-soft font-medium text-ink" : "text-muted hover:bg-raised"}`}
                          >
                            {w === "text" ? "Text" : w === "audio" ? "Audio" : "Both"}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-faint">
                      {picked.length === 0
                        ? "Tick versions below (or Select all) to download them in one go. Text is small; audio takes much more space."
                        : `${picked.length} selected${hiddenPicked ? ` (${hiddenPicked} in other languages)` : ""}${what !== "text" ? ` · ${pickedWithAudio} with read-along audio` : ""}. Already saved parts are skipped.`}
                    </p>
                    <button
                      type="button"
                      disabled={!plan.length || (!!job && !job.error) || !!batch}
                      onClick={() => void runBatch()}
                      className={`${btn} bg-accent font-medium text-accent-ink disabled:opacity-50`}
                    >
                      {picked.length === 0
                        ? "Download selected"
                        : plan.length
                          ? `Download selected · ${formatBytes(planBytes)}`
                          : what === "audio" && pickedWithAudio === 0
                            ? "No audio for the selected versions"
                            : "✓ All selected are saved"}
                    </button>
                  </div>
                  {listed.length === 0 && <p className="text-faint">None of these versions has read-along audio yet.</p>}
                  <ul className="space-y-2">
                    {listed.map((v) => {
                      const k = `${v.work}/${v.id}`;
                      const done = isDone(v.work, v.id);
                      return (
                        <VersionRow
                          key={k}
                          work={v.work}
                          version={v.id}
                          index={index}
                          saved={saved}
                          recordings={recordings.filter((r) => r.version === v.id)}
                          busy={(!!job && !job.error) || !!batch}
                          start={start}
                          what={what}
                          done={done}
                          picked={!done && picked.includes(k)}
                          onPick={(on) => setPicked((p) => (on ? [...p, k] : p.filter((x) => x !== k)))}
                        />
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** A section heading that folds its section open or closed (ticket 75d47734: long lists). */
function Fold({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="-mx-1 flex min-h-9 w-[calc(100%+0.5rem)] items-center gap-1.5 rounded-lg px-1 text-left text-xs font-semibold uppercase tracking-wide text-faint hover:bg-raised hover:text-muted"
    >
      <span aria-hidden className={`inline-block transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}>
        ▸
      </span>
      {label}
      {!open && <span className="ml-auto font-normal normal-case tracking-normal">Show</span>}
    </button>
  );
}

function SavedRow({ k, s, recordings, busy, missing }: { k: string; s: Saved; recordings: Recording[]; busy: boolean; missing: number }) {
  const v = getVersion(s.version);
  const [confirm, setConfirm] = useState(false);
  const voice = s.kind === "audio" ? (recordings.find((r) => r.version === s.version && r.voice === s.voice)?.label.split(" · ")[0] ?? s.voice) : "";
  const what = s.kind === "text" ? `${v?.abbr ?? s.version} · ${workName(s.work)}` : `${v?.abbr ?? s.version} audio · ${voice}`;
  const detail = s.kind === "text" ? "Text" : `${s.books.length} book${s.books.length === 1 ? "" : "s"}`;
  return (
    <li className="flex flex-wrap items-center gap-2 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink">{what}</p>
        <p className="text-xs text-faint">
          {detail} · {formatBytes(s.bytes)} · saved{" "}
          {new Date(s.at).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </p>
        {missing > 0 && (
          <p className="text-xs text-ink">
            Incomplete: this browser cleared {missing} file
            {missing === 1 ? "" : "s"}. Download again to fill them in.
          </p>
        )}
      </div>
      {confirm ? (
        <>
          <button
            type="button"
            onClick={async () => {
              await removeDownload(k);
              toast(`Deleted ${what}`);
            }}
            className={`${btn} bg-ink font-medium text-paper`}
          >
            Delete
          </button>
          <button type="button" onClick={() => setConfirm(false)} className={`${btn} text-muted hover:bg-raised`}>
            Keep
          </button>
        </>
      ) : (
        <>
          {(s.kind === "text" || missing > 0) && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void refreshDownload(k).then((ok) => ok && toast(missing > 0 ? `${what} is complete again` : `${v?.abbr ?? s.version} is up to date`))
              }
              className={`${btn} border border-line disabled:opacity-50`}
            >
              {missing > 0 ? "Download again" : "Update"}
            </button>
          )}
          <button type="button" onClick={() => setConfirm(true)} className={`${btn} border border-line`} aria-label={`Delete ${what}`}>
            Delete
          </button>
        </>
      )}
    </li>
  );
}

function VersionRow({
  work,
  version,
  index,
  saved,
  recordings,
  busy,
  start,
  what,
  done,
  picked,
  onPick,
}: {
  work: string;
  version: string;
  index: OfflineIndex;
  saved: Record<string, Saved>;
  recordings: Recording[];
  busy: boolean;
  start: (bytes: number, go: () => Promise<boolean>, done: string) => Promise<void>;
  /** Text / Audio / Both: which downloads the row offers. */
  what: "text" | "audio" | "both";
  /** Everything of that kind is on the device: the row is greyed and says Downloaded. */
  done: boolean;
  picked: boolean;
  onPick: (on: boolean) => void;
}) {
  const v = getVersion(version)!;
  const text = index.texts[`${work}/${version}`];
  const isSaved = !!saved[textKey(work, version)];
  const voiced = recordings.filter((r) => index.audio[r.id]);
  const [voiceId, setVoiceId] = useState(voiced[0]?.id ?? "");
  const [picking, setPicking] = useState(false);
  const [books, setBooks] = useState<string[]>([]);
  const r = voiced.find((x) => x.id === voiceId);
  const sizes = r ? index.audio[r.id] : {};
  const audioSaved = r ? saved[audioKey(r.version, r.voice)] : undefined;
  const savedBooks = audioSaved?.kind === "audio" ? audioSaved.books : [];
  const allBytes = Object.values(sizes).reduce((a, [b]) => a + b, 0);
  const pickedBytes = books.reduce((a, b) => a + (sizes[b]?.[0] ?? 0), 0);
  const bookName = (id: string) =>
    catalog.religions
      .flatMap((x) => x.collections.flatMap((c) => c.items))
      .find((it) => it.work === work && it.id === id)
      ?.name.split(" · ")[0] ?? id;

  return (
    <li className={`space-y-2 rounded-xl border border-line px-3 py-2.5 ${done ? "bg-raised/40" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="checkbox"
          checked={picked}
          disabled={done}
          onChange={(e) => onPick(e.target.checked)}
          aria-label={done ? `${v.name}: downloaded already` : `Select ${v.name}`}
          className="h-5 w-5 shrink-0 accent-[var(--accent)] disabled:opacity-40"
        />
        <div className={`min-w-0 flex-1 ${done ? "opacity-60" : ""}`}>
          <p className="font-medium text-ink">
            {v.name} <span className="text-faint">· {v.abbr}</span>
            {done && <span className="ml-2 whitespace-nowrap text-xs font-normal text-muted">✓ Downloaded already</span>}
          </p>
          <p className="text-xs text-faint">
            {workName(work)} · {langName(v.language)}
            {what !== "audio" && ` · text ${formatBytes(text.bytes)}`}
            {what !== "text" && r && ` · audio ${formatBytes(allBytes)}`}
          </p>
        </div>
        {what !== "audio" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void start(text.bytes, () => downloadText(work, version), `${v.abbr} saved for offline reading`)}
            className={`${btn} shrink-0 disabled:opacity-50 ${isSaved ? "border border-line text-muted" : "bg-accent font-medium text-accent-ink"}`}
          >
            {isSaved ? "✓ Saved" : `Download · ${formatBytes(text.bytes)}`}
            {isSaved && <span className="sr-only"> (download again)</span>}
          </button>
        )}
      </div>

      {r && what !== "text" && (
        <div className="space-y-2 border-t border-line pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">Read-along audio</span>
            {voiced.length > 1 ? (
              <select
                value={voiceId}
                onChange={(e) => {
                  setVoiceId(e.target.value);
                  setBooks([]);
                }}
                aria-label={`Voice for ${v.abbr}`}
                className="min-h-9 min-w-0 max-w-full rounded-lg border border-line bg-raised px-2 text-xs"
              >
                {voiced.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs text-faint">{r.label}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || savedBooks.length === Object.keys(sizes).length}
              onClick={() => void start(allBytes, () => downloadAudio(r, Object.keys(sizes)), `${v.abbr} audio saved for offline listening`)}
              className={`${btn} border border-line disabled:opacity-50`}
            >
              {savedBooks.length === Object.keys(sizes).length ? "✓ All books saved" : `All books · ${formatBytes(allBytes)}`}
            </button>
            <button type="button" aria-expanded={picking} onClick={() => setPicking((p) => !p)} className={`${btn} border border-line`}>
              Choose books…
            </button>
          </div>
          {picking && (
            <div className="space-y-2">
              <ul className="grid max-h-56 grid-cols-1 gap-x-3 overflow-y-auto rounded-lg border border-line px-2 py-1 sm:grid-cols-2">
                {Object.entries(sizes).map(([b, [bytes]]) => {
                  const have = savedBooks.includes(b);
                  return (
                    <li key={b}>
                      <label className="flex min-h-9 items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          disabled={have}
                          checked={have || books.includes(b)}
                          onChange={(e) => setBooks((list) => (e.target.checked ? [...list, b] : list.filter((x) => x !== b)))}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span className="min-w-0 flex-1 truncate text-ink">{bookName(b)}</span>
                        <span className="tabular-nums text-faint">{have ? "saved" : formatBytes(bytes)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                disabled={busy || !books.length}
                onClick={() =>
                  void start(pickedBytes, () => downloadAudio(r, books), `Audio saved for ${books.length} book${books.length === 1 ? "" : "s"}`).then(() =>
                    setBooks([]),
                  )
                }
                className={`${btn} bg-accent font-medium text-accent-ink disabled:opacity-50`}
              >
                {books.length ? `Download ${books.length} book${books.length === 1 ? "" : "s"} · ${formatBytes(pickedBytes)}` : "Pick books to download"}
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
