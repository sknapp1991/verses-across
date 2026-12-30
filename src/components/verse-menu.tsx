"use client";
/**
 * Verse action menu: three rows: MARK (highlight colours, favorite, study later, note),
 * UNDERSTAND (related, compare, original words, commentary, ask) and SHARE (copy, share, email, picture, read aloud). Bottom sheet on phones,
 * a centred card on desktop.
 * At the end (after SHARE, so it never pushes a button down when it arrives), one quiet line of Study lab links when there is something to show (Dec 23,
 * docs/recs-study-lab-dec23.md #2): "On the map" when Time and place has places for the chapter (go-deeper.json, the
 * same small file the chapter's Go deeper line loads) and "Echoes" when the verse is in a hand-picked quotation or a
 * story told across traditions (src/lib/echoes.ts and its small verse index, loaded only when the menu opens). Verses Across only.
 * Above it, "Themes in this chapter" (my brother, hub af30dc19), when the reader has shown that this chapter's verses are in
 * themes (lib/chapter-themes.ts, known before the menu opens, so it never arrives late): /themes opened on the finder at
 * this chapter, in the study tab like the other study links (app-shell.tsx). Verses Across only, as the finder is.
 */
import { ORIGINS, SITE_HOST, SITE_NAME, SITE_SIDE } from "@/lib/site";

/** What a tapped line is called: a verse, or on Library Across a passage (the words: i18n verse.*). */
const PASSAGE = SITE_SIDE === "library";
import { chapterHasThemes, chapterThemesHref } from "@/lib/chapter-themes";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ASK_SERVICES, askUrl, buildAskPrompt, type AskTranslation } from "@/lib/ask-in";
import { catalog, DEFAULT_VERSIONS, findBook, fullReadHref, getVersion, parseVersionParam, versionsForWork } from "@/lib/catalog";
import { fetchBook } from "@/lib/chapter-store";
import { passageRef } from "@/lib/passage-ref";
import { setMode } from "@/lib/mode";
import { openRelated, XrefIcon } from "./xref-panel";
import { AdvancedAsk, AdvancedTag } from "./advanced-ask";
import { features } from "@/lib/features";
import { getItem, highlightColours, itemId, saveNote, setHighlight, toggle, useStudy, type StudyRef } from "@/lib/study";
import { closeVerseMenu, toast, useUi } from "@/lib/ui-store";
import { openFeedback } from "@/lib/feedback";
import { MAIL_CHOICES, mailWith, openEmail, setMailWith } from "@/lib/email-with";
import { askAboutVerse, sendAi, useAiChat } from "@/lib/ai-chat";
import { getSettings, updateSettings, useSettings, versionColor } from "@/lib/settings";
import { renderVerseImage, shareVerseImage } from "@/lib/verse-image";
import { ChatIcon, CloseIcon, ClockIcon, CopyIcon, HeadphonesIcon, ImageIcon, LinkIcon, MailIcon, NoteIcon, SparkIcon, StarIcon, UsersIcon } from "./icons";
import { useGroups } from "@/lib/groups";
import { shareVerseToGroup } from "@/lib/group-share";
import { NoteShare } from "./note-share";
import { copyLink, shareLink } from "@/lib/share-link";
import { Modal } from "./modal";
import { usePrivate } from "@/lib/privacy";
import { hasInterlinear, showInterlinear } from "./interlinear-panel";
import { QURAN_WORDS_MENU_TITLE } from "@/lib/quran-words";
import { commentariesFor, hasCommentary } from "@/lib/commentary";
import { showCommentary } from "@/lib/commentary-store";
import Link from "next/link";
import { loadGoDeeperMap, mapHref } from "@/lib/lab-links";
import { loadThemeIndex, loadThemeRefs } from "@/lib/themes";
import { themesForVerse } from "@/lib/theme-compare";
import { useT } from "@/i18n/use-t";

export type VerseText = AskTranslation & { dir: "ltr" | "rtl"; lang: string; id?: string };

export function verseReference(r: StudyRef & { verse: string }) {
  return passageRef(r, r.verse); // "John 3:16", "Frankenstein, Chapter 1, para. 2"
}

const copyText = copyLink;

const MENU_FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])";

/** The number box of the verse after this one in the reader (verse-parts.tsx), or null at the chapter's end. */
function nextVerseBox(verse: string): HTMLElement | null {
  const boxes = Array.from(document.querySelectorAll<HTMLElement>("[data-verse-box]"));
  const at = boxes.findIndex((b) => b.dataset.verseBox === verse);
  if (at < 0) return null;
  for (let i = at + 1; i < boxes.length; i++) if (boxes[i].dataset.verseBox !== verse) return boxes[i];
  return null;
}

export function VerseMenu({
  textsFor,
  versions,
  onReadFrom,
}: {
  /** Text of the verse in every visible column. */
  textsFor: (verse: string) => VerseText[];
  versions: string[];
  onReadFrom?: (verse: string, version?: string) => void;
}) {
  const { menu } = useUi();
  return (
    <Modal open={!!menu} onClose={closeVerseMenu} variant="card" label="Verse actions">
      {menu && <MenuBody key={`${menu.work}/${menu.book}/${menu.chapter}:${menu.verse}`} r={menu} textsFor={textsFor} versions={versions} onReadFrom={onReadFrom} />}
    </Modal>
  );
}

function MenuBody({
  r,
  textsFor,
  versions,
  onReadFrom,
}: {
  r: StudyRef & { verse: string; focus?: "note" | "ask"; version?: string };
  textsFor: (verse: string) => VerseText[];
  versions: string[];
  onReadFrom?: (verse: string, version?: string) => void;
}) {
  useStudy(); // re-render on changes
  const tr = useT();
  const ai = useAiChat();
  const privateMode = usePrivate(); // no "Ask in ChatGPT / Claude" links either: they send the verse to another site
  const groups = useGroups(); // "Send to group" only for a reader in a study group (chat v2, hub 9e229ae8)
  const settings = useSettings();
  // Simple mode (src/lib/mode.ts): no Interlinear, and Ask AI is one button, "Ask about this verse"
  const simple = settings.uiMode === "simple";
  const highlight = getItem("highlight", r)?.color;
  const myColours = highlightColours(settings.highlightExtra);
  const fav = !!getItem("favorite", r);
  const later = !!getItem("later", r);
  const savedNote = getItem("note", r)?.text ?? "";
  const [note, setNote] = useState(savedNote);
  // The box shows once there is a note or the reader taps Note (or the menu was opened to write one).
  const [noteOpen, setNoteOpen] = useState(!!savedNote || r.focus === "note");
  const noteBox = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState("");
  // the Study lab links for this verse: none until we know there is something to show; each resolves on its own
  const [labMap, setLabMap] = useState<string | null>(null);
  const [labEchoes, setLabEchoes] = useState<string | null>(null);
  const lab = { map: labMap, echoes: labEchoes };
  // this chapter's themes: known from the reader's own page before the menu opened (nothing to wait for)
  const chapterKey = `${r.work}/${r.book}/${r.chapter}`;
  const themesHere = SITE_SIDE === "scriptures" && chapterHasThemes(chapterKey) === true;
  useEffect(() => {
    if (SITE_SIDE !== "scriptures" || r.work !== "bible") return;
    let live = true;
    void loadGoDeeperMap().then((go) => {
      const href = mapHref(go, r.work, r.book, r.chapter);
      // (&v=: the map opens the place this verse names)
      if (live) setLabMap(href ? `${href}&v=${parseInt(r.verse, 10)}` : null);
    });
    return () => {
      live = false;
    };
  }, [r.work, r.book, r.chapter, r.verse]);
  useEffect(() => {
    if (SITE_SIDE !== "scriptures") return;
    let live = true;
    void import("@/lib/echoes").then(
      (m) => m.echoesLink(`${r.work}/${r.book}/${r.chapter}:${r.verse}`).then((href) => live && setLabEchoes(href)),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [r.work, r.book, r.chapter, r.verse]);
  // "This theme in other traditions" (the owner, Dec 28): only for a verse that is one of a theme's passages (refs.json,
  // the reverse index the Study drawer and Cross references already load), each opening the theme with this verse's
  // tradition chosen to compare
  const [verseThemes, setVerseThemes] = useState<{ id: string; name: string; href: string }[]>([]);
  // (Verses Across only, and only in a chapter the reader already knows has themes: refs.json is ~0.6 MB unpacked)
  const lookThemes = SITE_SIDE === "scriptures" && chapterHasThemes(`${r.work}/${r.book}/${r.chapter}`) === true;
  useEffect(() => {
    if (!lookThemes) return;
    let live = true;
    void Promise.all([loadThemeRefs(), loadThemeIndex()]).then(([refs, index]) => {
      if (!live) return;
      const list = themesForVerse(refs, `${r.work}/${r.book}/${r.chapter}:${r.verse}`, index).map((t) => ({
        ...t,
        // a Library Across theme opens there, as it is (no compare there)
        href: t.side === SITE_SIDE ? t.href : `${ORIGINS.library}/themes/${t.id}`,
      }));
      setVerseThemes(list.slice(0, 4));
    });
    return () => {
      live = false;
    };
  }, [lookThemes, r.work, r.book, r.chapter, r.verse]);
  const [pasteIn, setPasteIn] = useState<string | null>(null);
  const reference = verseReference(r);
  const texts = textsFor(r.verse);
  const workName = catalog.works.find((w) => w.id === r.work)?.name ?? r.work;
  const link = () => fullReadHref(r, versions, r.verse);

  // "Christianity · New Testament · John 3:16" / "Islam · Quran · Surah 2:255"
  const bookEntry = findBook(r.work, r.book);
  const heading = [bookEntry?.religion.name, bookEntry?.collection.name ?? workName, reference].filter(Boolean).join(" · ");
  const quotes = () => [heading, "", ...texts.map((t) => (texts.length > 1 ? `${t.abbr} (${t.language}): “${t.text}”` : `“${t.text}” — ${t.abbr}`))];
  // copy and email: the whole message, the link inside it
  const shareBody = () => [...quotes(), "", tr("verse.readSideBySide", { link: link() }), tr("verse.sharedFromHost", { site: SITE_NAME, host: SITE_HOST })].join("\n");
  // the share sheet: the link goes in its own url field (so Messages, WhatsApp… show the book's preview picture;
  // Skylar, Dec 23), not in the text, where it would show twice. Android puts the url after the text.
  const shareText = () => [...quotes(), "", tr("verse.sharedFrom", { site: SITE_NAME })].join("\n");
  const subject = tr("verse.subject", { heading, site: SITE_NAME });

  const copy = async () => {
    const ok = await copyText(shareBody());
    toast(ok ? tr(PASSAGE ? "verse.passageCopied" : "verse.verseCopied") : tr("verse.copyFailed"));
  };
  const share = async () => {
    // title = the email subject in most share targets; url = the link, its own field (the preview card);
    // no share sheet: the whole message copied
    const r = await shareLink({ title: subject, text: shareText(), url: link(), copy: shareBody() });
    if (r !== "shared") toast(r === "copied" ? tr(PASSAGE ? "verse.passageLinkCopied" : "verse.verseLinkCopied") : tr("verse.copyFailed"));
  };
  // Email: in the email this reader uses (Gmail, Outlook, Yahoo or the mail app), asked once (hub 90d15e23)
  const [askMail, setAskMail] = useState(false);
  // the choice kept on this device, read after the first render (so the server's HTML matches)
  const [savedMail, setSavedMail] = useState<ReturnType<typeof mailWith>>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's choice is only readable after hydration
    setSavedMail(mailWith());
  }, [askMail]);
  const email = () => {
    const how = mailWith();
    if (how) openEmail(how, subject, shareBody());
    else setAskMail(true);
  };
  const [drawing, setDrawing] = useState(false);
  const image = async () => {
    setDrawing(true);
    try {
      const blob = await renderVerseImage({
        heading: [bookEntry?.religion.name, bookEntry?.collection.name].filter(Boolean).join(" · "),
        reference,
        dark: document.documentElement.classList.contains("dark"),
        verses: texts.map((t) => ({
          abbr: t.abbr,
          language: t.language,
          text: t.text,
          dir: t.dir,
          lang: t.lang,
          color: t.id ? versionColor(settings, { id: t.id, language: t.lang }) : undefined,
        })),
      });
      const how = await shareVerseImage(blob, reference.replace(/[^\w\d]+/g, "-"), subject);
      if (how === "downloaded") toast(tr("verse.pictureSaved"));
    } catch {
      toast(tr("verse.pictureFailed"));
    } finally {
      setDrawing(false);
    }
  };
  const ask = async (id: string) => {
    const service = ASK_SERVICES.find((s) => s.id === id)!;
    const prompt = buildAskPrompt({ reference, work: workName, translations: texts, question });
    const copied = await copyText(prompt);
    const url = askUrl(service, prompt);
    // Services that can't be pre-filled (Gemini): say so here, where it is still visible on return.
    setPasteIn(url === service.home ? (copied ? service.name : `!${service.name}`) : null);
    window.open(url, "_blank", "noopener,noreferrer");
    toast(url === service.home ? (copied ? tr("verse.promptCopiedPaste", { service: service.name }) : tr("verse.openAndAsk", { service: service.name })) : tr("verse.opening", { service: service.name }), 6000);
  };
  const saveIfChanged = () => {
    if (note.trim() !== savedNote) saveNote(r, note);
  };
  // Notes save as you type (so closing the menu any way never loses one).
  const dirty = note.trim() !== savedNote;
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => saveNote(r, note), 600);
    return () => clearTimeout(t);
  }, [note, dirty, r]);
  // …and when the menu closes before that timer (Esc, tapping outside): save what was typed.
  const latest = useRef({ note, savedNote, r });
  useEffect(() => {
    latest.current = { note, savedNote, r };
  });
  useEffect(
    () => () => {
      const l = latest.current;
      if (l.note.trim() !== l.savedNote) saveNote(l.r, l.note);
    },
    [],
  );

  // Simple mode: items that live in Advanced are shown with a tag; a tap explains (inline), and Switch opens that feature.
  const [adv, setAdv] = useState<null | "words" | "compare">(null);
  const [cmp, setCmp] = useState(false);
  const shownVersion = getVersion(versions[0]);
  // Other translations of this verse, in the reader's language: the work's defaults first, then the rest (up to 3).
  const others = versionsForWork(r.work)
    .filter((v) => v.id !== versions[0] && !!shownVersion && v.language === shownVersion.language)
    .sort((a, b) => Number((DEFAULT_VERSIONS[r.work] ?? []).includes(b.id)) - Number((DEFAULT_VERSIONS[r.work] ?? []).includes(a.id)))
    .slice(0, 3);
  const toAdvanced = (then: () => void) => {
    saveIfChanged();
    closeVerseMenu();
    setMode("advanced");
    then();
  };
  const switchFor = (what: "words" | "compare") =>
    toAdvanced(() => {
      if (what === "words") return showInterlinear({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse });
      // Compare: Advanced needs at least two saved versions to show columns (Simple never shortens the saved list).
      const s = getSettings();
      const saved = parseVersionParam(r.work, s.versions[r.work]?.join(","));
      if ((saved.length ? saved : (DEFAULT_VERSIONS[r.work] ?? [])).length < 2)
        updateSettings({ versions: { ...s.versions, [r.work]: [versions[0], ...others.slice(0, 2).map((v) => v.id)] } });
      toast(tr("verse.advancedCompare", { ref: reference }), 5000);
    });

  const groupLabel = "text-xs font-semibold uppercase tracking-wide text-faint";
  const pill = "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm";
  // Tab past the menu's last control: on to the next verse's number in the reader (as ref-link.tsx moves Tab into its
  // card), instead of leaving the page. Shift+Tab and the other keys are unchanged.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || e.shiftKey) return;
    const all = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(MENU_FOCUSABLE)).filter((el) => el.offsetParent !== null);
    if (all[all.length - 1] !== document.activeElement) return;
    const next = nextVerseBox(r.verse);
    if (!next) return;
    e.preventDefault();
    saveIfChanged();
    closeVerseMenu();
    // (after the dialog has closed and handed focus back to the verse it opened from)
    setTimeout(() => next.focus(), 30);
  };
  return (
    <div onKeyDown={onKeyDown} className="flex max-h-[85dvh] flex-col desk:max-h-[80vh]">
      <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
        <h2 className="font-serif text-lg font-semibold">{reference}</h2>
        <button
          type="button"
          onClick={() => {
            saveIfChanged();
            closeVerseMenu();
          }}
          aria-label={tr("verse.close")}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-raised"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-3">
        {texts[0] && (
          <p dir={texts[0].dir} lang={texts[0].lang} className="line-clamp-3 font-serif text-sm text-muted">
            {texts[0].text}
          </p>
        )}

        {/* Three labelled rows (owner-approved mock-up, Dec 15): MARK what you keep, UNDERSTAND it, SHARE it. */}
        <section aria-label={tr("verse.mark")} className="space-y-2">
          <h3 className={groupLabel}>{tr("verse.mark")}</h3>
          <div role="group" aria-label={tr("verse.highlightColour")} className="flex items-center gap-2">
            {myColours.map((h) => (
              <button
                key={h.id}
                type="button"
                aria-label={tr("verse.colourHighlight", { colour: h.label })}
                aria-pressed={highlight === h.id}
                onClick={() => setHighlight(r, highlight === h.id ? null : h.id)}
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${highlight === h.id ? "border-ink" : "border-transparent"}`}
              >
                <span className="h-7 w-7 rounded-full" style={{ background: h.dot }} />
              </button>
            ))}
            {highlight && (
              <button type="button" onClick={() => setHighlight(r, null)} className="min-h-11 px-2 text-sm text-muted underline-offset-2 hover:underline">
                {tr("verse.clear")}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={fav}
              onClick={() => {
                const on = toggle("favorite", r);
                toast(on ? tr("verse.favAdded", { ref: reference }) : tr("verse.favRemoved", { ref: reference }));
              }}
              className={`${pill} ${fav ? "border-accent bg-accent-soft text-accent" : "border-line"}`}
            >
              <StarIcon width={18} height={18} fill={fav ? "currentColor" : "none"} /> {tr(fav ? "verse.favorited" : "verse.favorite")}
            </button>
            <button
              type="button"
              aria-pressed={later}
              onClick={() => toggle("later", r)}
              className={`${pill} ${later ? "border-accent bg-accent-soft text-accent" : "border-line"}`}
            >
              <ClockIcon width={18} height={18} /> {tr("verse.later")}
            </button>
            <button
              type="button"
              aria-expanded={noteOpen}
              onClick={() => {
                // the box opens (and takes focus: a state change alone won't on iOS) instead of always taking room
                setNoteOpen(true);
                setTimeout(() => noteBox.current?.focus(), 0);
              }}
              className={`${pill} ${savedNote ? "border-accent bg-accent-soft text-accent" : "border-line"}`}
            >
              <NoteIcon /> {tr("verse.note")}
            </button>
          </div>
          {/* (UX study, Dec 15: newcomers couldn't tell these apart) */}
          <p className="px-1 text-[11px] leading-snug text-faint">{tr("verse.markHint")}</p>
          {noteOpen && (
            <label className="block space-y-1">
              <span className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-faint">
                {tr("verse.note")}
                <span className="font-normal normal-case tracking-normal">{dirty ? tr("verse.saving") : savedNote ? tr("verse.savedHere") : ""}</span>
              </span>
              <textarea
                ref={noteBox}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onBlur={saveIfChanged}
                autoFocus={r.focus === "note"}
                rows={3}
                placeholder={tr("verse.notePlaceholder")}
                className="block w-full resize-y rounded-lg border border-line bg-raised px-3 py-2 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
              />
            </label>
          )}
          {/* (Dec 29) shared study notes: "Send to a group" (only in a group), and "Shared to <group>" with Take back */}
          {noteOpen && <NoteShare noteId={itemId("note", r)} note={note} label={reference} href={link()} beforeSend={saveIfChanged} />}
        </section>

        <section aria-label={tr("verse.understand")} className="space-y-2">
          <h3 className={groupLabel}>{tr("verse.understand")}</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                saveIfChanged();
                closeVerseMenu();
                openRelated({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse });
              }}
              className={`${pill} border-line`}
              title={tr("verse.relatedTitle")}
            >
              <XrefIcon /> {tr(SITE_SIDE === "library" ? "verse.relatedPassages" : "verse.relatedVerses")}
            </button>
            {simple && others.length > 0 && (
              <button
                type="button"
                aria-expanded={cmp}
                onClick={() => {
                  setCmp((o) => !o);
                  setAdv(null);
                }}
                className={`${pill} border-line`}
              >
                {tr("verse.compare")} <AdvancedTag />
              </button>
            )}
            {simple && hasInterlinear(r.work, r.book, r.chapter) && (
              <button
                type="button"
                aria-expanded={adv === "words"}
                onClick={() => {
                  setAdv((a) => (a === "words" ? null : "words"));
                  setCmp(false);
                }}
                className={`${pill} border-line`}
              >
                <span className="w-[18px] text-center font-serif text-base leading-none" aria-hidden>
                  {r.work === "quran" ? "ع" : "א"}
                </span>{" "}
                {tr(r.work === "quran" ? "verse.originalArabic" : "verse.originalGreekHebrew")} <AdvancedTag />
              </button>
            )}
            {!simple && hasInterlinear(r.work, r.book, r.chapter) && (
              <button
                type="button"
                onClick={() => {
                  saveIfChanged();
                  closeVerseMenu();
                  showInterlinear({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse });
                }}
                className={`${pill} border-line`}
                title={r.work === "quran" ? QURAN_WORDS_MENU_TITLE : tr("verse.interlinearTitle")}
              >
                <span className="w-[18px] text-center font-serif text-base leading-none" aria-hidden>
                  {r.work === "quran" ? "ع" : "א"}
                </span>{" "}
                {tr(r.work === "quran" ? "verse.originalArabic" : "verse.originalGreekHebrew")}
              </button>
            )}
            {hasCommentary(r.work, r.book) && (
              <button
                type="button"
                onClick={() => {
                  saveIfChanged();
                  closeVerseMenu();
                  showCommentary({ work: r.work, book: r.book, chapter: r.chapter, verse: r.verse });
                }}
                className={`${pill} border-line`}
                title={tr("verse.commentaryTitle", {
                  authors: commentariesFor(r.work, r.book)
                    .map((c) => c.author)
                    .join(", "),
                })}
              >
                <ChatIcon width={18} height={18} /> {tr(simple ? "verse.commentatorsSay" : "verse.commentary")}
              </button>
            )}
            {simple && features.askInExternal && !privateMode && ai.ready && (
              <button
                type="button"
                onClick={() => {
                  saveIfChanged();
                  askAboutVerse({ reference, at: { work: r.work, book: r.book, chapter: r.chapter, verse: r.verse }, texts: texts.map(({ abbr, name, language, text }) => ({ abbr, name, language, text })) });
                  closeVerseMenu();
                }}
                className={`${pill} border-line`}
                title={tr("verse.askTitle")}
              >
                <SparkIcon width={18} height={18} /> {tr("verse.ask")}
              </button>
            )}
          </div>
          {simple && cmp && others.length > 0 && <CompareHere r={r} list={others} onSideBySide={() => { setCmp(false); setAdv("compare"); }} />}
          {simple && adv && <AdvancedAsk onSwitch={() => switchFor(adv)} onCancel={() => setAdv(null)} />}
          {!simple && features.askInExternal && !privateMode && (
            <div className="space-y-2 pt-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">{tr(ai.ready ? "verse.askHelper" : "verse.askIn")}</span>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                autoFocus={r.focus === "ask"}
                placeholder={tr("verse.questionPlaceholder")}
                className="block h-11 w-full rounded-lg border border-line bg-raised px-3 text-base outline-none focus:ring-2 focus:ring-accent/50 md:text-sm"
              />
              {ai.ready && (
                <button
                  type="button"
                  onClick={() => {
                    askAboutVerse({ reference, at: { work: r.work, book: r.book, chapter: r.chapter, verse: r.verse }, texts: texts.map(({ abbr, name, language, text }) => ({ abbr, name, language, text })) });
                    closeVerseMenu();
                    if (question.trim()) void sendAi(question);
                  }}
                  className={`${pill} w-full border-accent bg-accent font-medium text-accent-ink`}
                >
                  <SparkIcon width={18} height={18} /> {tr("verse.askHelper")}
                </button>
              )}
              {ai.ready && <span className="block pt-1 text-xs text-faint">{tr("verse.orOpenIn")}</span>}
              <div className="flex gap-2">
                {ASK_SERVICES.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => ask(s.id)}
                    className={`${pill} flex-col gap-0 font-medium leading-tight ${i === 0 && !ai.ready ? "border-accent bg-accent text-accent-ink" : "border-line"}`}
                  >
                    {s.name}
                    {!s.url("x") && <span className="text-[10px] font-normal opacity-70">{tr("verse.copyPaste")}</span>}
                  </button>
                ))}
              </div>
              {pasteIn && (
                <p role="status" className="rounded-lg border border-accent bg-accent-soft px-3 py-2 text-sm text-ink">
                  {pasteIn.startsWith("!") ? (
                    <>{tr("verse.copyManually", { service: pasteIn.slice(1) })}</>
                  ) : (
                    <>
                      <strong>{tr("verse.promptCopied")}</strong> {tr("verse.pasteHow", { service: pasteIn })}
                    </>
                  )}
                </p>
              )}
              <p className="text-xs text-faint">
                {tr("verse.askInHint")}
              </p>
            </div>
          )}
        </section>

        <section aria-label={tr("verse.share")} className="space-y-2">
          <h3 className={groupLabel}>{tr("verse.share")}</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={`${pill} border-line`}>
              <CopyIcon width={18} height={18} /> {tr("verse.copy")}
            </button>
            <button type="button" onClick={share} className={`${pill} border-line`}>
              <LinkIcon width={18} height={18} /> {tr("verse.shareButton")}
            </button>
            {groups.length > 0 && !privateMode && texts[0] && (
              <button
                type="button"
                onClick={() => {
                  closeVerseMenu();
                  shareVerseToGroup({ label: `${reference}${texts[0].abbr ? ` (${texts[0].abbr})` : ""}`, text: texts[0].text, href: link() });
                }}
                className={`${pill} border-line`}
              >
                <UsersIcon width={18} height={18} /> {tr(groups.length === 1 ? "verse.toMyGroup" : "verse.toAGroup")}
              </button>
            )}
            <button type="button" onClick={email} aria-expanded={askMail} className={`${pill} border-line`}>
              <MailIcon width={18} height={18} /> {tr("verse.email")}
            </button>
            <button type="button" onClick={image} disabled={drawing} className={`${pill} border-line disabled:opacity-60`}>
              <ImageIcon width={18} height={18} /> {tr(drawing ? "verse.drawing" : "verse.picture")}
            </button>
            {onReadFrom && (
              <button
                type="button"
                onClick={() => {
                  closeVerseMenu();
                  onReadFrom(r.verse, r.version);
                }}
                className={`${pill} border-line`}
              >
                <HeadphonesIcon width={18} height={18} /> {tr("verse.readAloud")}
              </button>
            )}
            {!askMail && savedMail && (
              <p className="col-span-full basis-full text-[11px] text-faint">
                {tr("verse.emailOpensIn", { app: MAIL_CHOICES.find((c) => c.id === savedMail)?.label ?? "" })}
                {" · "}
                <button type="button" onClick={() => setAskMail(true)} className="underline underline-offset-2 hover:text-muted">
                  {tr("verse.change")}
                </button>
              </p>
            )}
            {askMail && (
              <div role="group" aria-label={tr("verse.emailWith")} className="col-span-full basis-full space-y-1.5 rounded-lg border border-line p-2 text-sm">
                <p className="text-xs text-muted">{tr("verse.whichEmail")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {MAIL_CHOICES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setMailWith(c.id);
                        setAskMail(false);
                        openEmail(c.id, subject, shareBody());
                      }}
                      className="min-h-9 rounded-full border border-line px-3 text-sm hover:border-accent hover:text-accent"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <button
          type="button"
          onClick={() => {
            saveIfChanged();
            closeVerseMenu();
            openFeedback({ topic: "text", versions: [...new Set([...versions, ...texts.flatMap((t) => (t.id ? [t.id] : []))])], verse: { reference, texts: texts.map(({ abbr, language, text }) => ({ abbr, language, text })) } });
          }}
          className="block w-full py-1 text-center text-sm text-faint underline-offset-2 hover:text-muted hover:underline"
        >
          {tr("verse.report") /* "Something wrong with this verse? Report it" */}
        </button>
        {themesHere && (
          <p className="flex flex-wrap items-center gap-x-4 border-t border-line px-1 pt-1 text-sm">
            <Link
              href={chapterThemesHref(chapterKey)}
              onClick={() => {
                saveIfChanged();
                closeVerseMenu();
              }}
              className="inline-flex min-h-11 items-center text-accent underline-offset-2 hover:underline"
              title={tr("verse.themesTitle")}
            >
              {tr("verse.themesHere") /* Themes in this chapter */}
            </Link>
          </p>
        )}
        {/* (last of all, so it can't push a button down when it arrives after the menu opens) */}
        {(lab.map || lab.echoes) && (
          <p aria-label={tr("verse.inLab")} className={`flex flex-wrap items-center gap-x-4 px-1 pt-1 text-sm ${themesHere ? "" : "border-t border-line"}`}>
            <span className="text-xs text-faint">{tr("verse.inLabColon")}</span>
            {lab.map && (
              <Link
                href={lab.map}
                onClick={() => {
                  saveIfChanged();
                  closeVerseMenu();
                }}
                className="inline-flex min-h-11 items-center text-accent underline-offset-2 hover:underline"
                title={tr("verse.mapTitle")}
              >
                {tr("verse.onMap")}
              </Link>
            )}
            {lab.echoes && (
              <Link
                href={lab.echoes}
                onClick={() => {
                  saveIfChanged();
                  closeVerseMenu();
                }}
                className="inline-flex min-h-11 items-center text-accent underline-offset-2 hover:underline"
                title={tr("verse.echoesTitle")}
              >
                {tr("verse.echoes")}
              </Link>
            )}
          </p>
        )}
        {/* "This theme in other traditions": last of all, as it arrives after a ~0.6 MB load and must not push anything
            down under the finger (Fable, Dec 28); its label ties it to Understand */}
        {verseThemes.length > 0 && (
          <p aria-label={tr("verse.themeOtherLabel")} className={`flex animate-[chip-in_200ms_ease-out] flex-wrap items-center gap-x-3 px-1 pt-1 text-sm motion-reduce:animate-none ${themesHere || lab.map || lab.echoes ? "" : "border-t border-line"}`}>
            <span className="text-xs text-faint">
              <span className="font-semibold uppercase tracking-wide">{tr("verse.understand")}</span> · {tr("verse.themeOther")}
            </span>
            {verseThemes.map((t) => (
              <Link
                key={t.id}
                href={t.href}
                onClick={() => {
                  saveIfChanged();
                  closeVerseMenu();
                }}
                className="inline-flex min-h-11 items-center text-accent underline-offset-2 hover:underline"
                title={tr("verse.themeCompareTitle", { name: t.name })}
              >
                {t.name}
              </Link>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * "Compare translations" inside Simple's verse sheet: this verse in up to 3 other translations, no mode switch
 * (the books come from the same cache the reader uses). "See side by side" is the Advanced way.
 */
function CompareHere({ r, list, onSideBySide }: { r: StudyRef & { verse: string }; list: { id: string; abbr: string; name: string; dir: "ltr" | "rtl"; language: string }[]; onSideBySide: () => void }) {
  const tr = useT();
  const [got, setGot] = useState<Record<string, string | null>>({});
  const ids = list.map((v) => v.id).join(",");
  useEffect(() => {
    let live = true;
    for (const id of ids.split(",").filter(Boolean))
      fetchBook(r.work, id, r.book)
        .then((b) => b.chapters[String(r.chapter)]?.verses.find((x) => x.v === r.verse)?.t ?? null)
        .catch(() => null)
        .then((t) => live && setGot((g) => ({ ...g, [id]: t })));
    return () => {
      live = false;
    };
  }, [ids, r.work, r.book, r.chapter, r.verse]);
  const loaded = list.every((v) => v.id in got);
  const have = list.filter((v) => got[v.id]);
  return (
    <div className="space-y-2 rounded-lg border border-line bg-raised/50 p-3 text-sm">
      {!loaded && <p className="animate-pulse text-muted">{tr("verse.loading")}</p>}
      {have.map((v) => (
        <p key={v.id} dir={v.dir} lang={v.language} className="font-serif leading-snug">
          <span className="mr-1.5 font-sans text-xs font-semibold text-accent" title={v.name}>{v.abbr}</span>
          {got[v.id]}
        </p>
      ))}
      {loaded && !have.length && <p className="text-muted">{tr("verse.notInOthers")}</p>}
      <button type="button" onClick={onSideBySide} className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-accent hover:underline">
        {tr("verse.seeSideBySide")} <AdvancedTag />
      </button>
    </div>
  );
}
