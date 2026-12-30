/**
 * The hub's one page (served by src/index.ts): its tabs, phone first, dark by default. Badges (Nov 26) and Analytics (Nov 28) show only for
 * Skylar and his brother.
 * Everything people type is put on the page with textContent (never innerHTML), so nothing typed can run.
 */
export const PAGE = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#14110f">
<meta name="robots" content="noindex, nofollow">
<title>Verses Across team hub</title>
<style>
:root { --bg:#14110f; --panel:#1d1916; --raised:#26211d; --line:#3a332d; --ink:#f1ebe3; --muted:#b9ada0; --faint:#857a6f; --accent:#e9a23b; --accent-ink:#1d1305; --good:#4fb477; --warn:#e0b341; --bad:#e06c5a; --blue:#6ea8e0; --purple:#b48ae0; }
@media (prefers-color-scheme: light) { :root { --bg:#f7f3ee; --panel:#fffdf9; --raised:#f0ebe4; --line:#ddd3c7; --ink:#231d17; --muted:#5f554b; --faint:#8a7f74; --accent:#b8740f; --accent-ink:#fff; } }
* { box-sizing:border-box; }
html, body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
body { padding-bottom:calc(72px + env(safe-area-inset-bottom)); }
header { position:sticky; top:0; z-index:5; background:var(--bg); border-bottom:1px solid var(--line); padding:calc(10px + env(safe-area-inset-top)) 16px 10px; display:flex; align-items:center; gap:10px; }
header h1 { font:600 18px Georgia, serif; margin:0; flex:1; }
header .who { font-size:12px; color:var(--faint); }
main { max-width:720px; margin:0 auto; padding:12px 16px; }
nav.tabs { position:fixed; bottom:0; left:0; right:0; z-index:5; display:grid; grid-template-columns:repeat(var(--tabs, 6),1fr); background:var(--panel); border-top:1px solid var(--line); padding-bottom:env(safe-area-inset-bottom); }
nav.tabs button { background:none; border:0; color:var(--muted); font-size:11px; padding:8px 2px 10px; display:flex; flex-direction:column; align-items:center; gap:2px; min-height:56px; position:relative; }
nav.tabs button .i { font-size:20px; line-height:1; }
nav.tabs button[aria-current="page"] { color:var(--accent); font-weight:600; }
nav.tabs .badge { position:absolute; top:4px; right:calc(50% - 22px); background:var(--accent); color:var(--accent-ink); border-radius:9px; font-size:10px; padding:0 5px; font-weight:700; }
h2 { font:600 20px Georgia, serif; margin:8px 0 12px; }
h3 { font-size:13px; text-transform:uppercase; letter-spacing:.06em; color:var(--faint); margin:22px 0 8px; }
.card { background:var(--panel); border:1px solid var(--line); border-radius:14px; padding:12px 14px; margin:0 0 10px; }
.card.tap { cursor:pointer; }
.tap { cursor:pointer; }
.linkish { background:none; border:0; padding:6px 2px; min-height:32px; color:var(--blue); font:inherit; font-size:13px; cursor:pointer; }
.card.was-open { outline:2px solid var(--blue); outline-offset:2px; }
.row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.grow { flex:1; min-width:0; }
.muted { color:var(--muted); } .faint { color:var(--faint); font-size:13px; }
.pre { white-space:pre-wrap; overflow-wrap:anywhere; }
label { display:block; font-size:13px; color:var(--muted); margin:12px 0 4px; }
textarea, input[type=text], input[type=url], select { width:100%; background:var(--raised); color:var(--ink); border:1px solid var(--line); border-radius:10px; padding:10px 12px; font:inherit; font-size:16px; }
textarea { min-height:130px; resize:vertical; }
button.btn { background:var(--raised); color:var(--ink); border:1px solid var(--line); border-radius:10px; padding:10px 14px; font:inherit; font-size:15px; min-height:44px; cursor:pointer; }
button.btn.primary { background:var(--accent); color:var(--accent-ink); border-color:var(--accent); font-weight:600; }
button.btn.small { min-height:34px; padding:5px 10px; font-size:13px; }
button:disabled { opacity:.5; }
.chips { display:flex; gap:6px; flex-wrap:wrap; }
.chip { border:1px solid var(--line); background:var(--raised); color:var(--muted); border-radius:999px; padding:7px 13px; font-size:14px; cursor:pointer; min-height:36px; }
.chip[aria-pressed="true"] { border-color:var(--accent); color:var(--accent); background:color-mix(in srgb, var(--accent) 14%, transparent); font-weight:600; }
.status { display:inline-block; border-radius:999px; padding:2px 9px; font-size:12px; font-weight:600; border:1px solid currentColor; }
.s-New { color:var(--muted); } .s-Seen { color:var(--blue); } .s-Working { color:var(--warn); } .s-Live { color:var(--good); } .s-Question { color:var(--bad); } .s-Roadmap { color:var(--purple); } .s-Done { color:var(--faint); } .s-Reopened { color:var(--bad); }
.s-Waiting { color:var(--warn); } .s-Approved, .s-go { color:var(--good); } .s-Changes, .s-no { color:var(--bad); } .s-sheet { color:var(--warn); }
.thumbs { display:grid; grid-template-columns:repeat(auto-fill,minmax(96px,1fr)); gap:6px; margin-top:8px; }
.thumbs img, .thumbs video { width:100%; border-radius:8px; background:#000; max-height:60vh; object-fit:contain; }
.file { font-size:13px; color:var(--muted); }
.bar { height:6px; background:var(--raised); border-radius:3px; overflow:hidden; margin-top:6px; }
.bar > i { display:block; height:100%; width:0; background:var(--accent); transition:width .2s; }
.comment { border-top:1px solid var(--line); padding:8px 0; }
.comment .who { font-size:12px; color:var(--faint); }
.comment.claude .who { color:var(--accent); }
.toast { position:fixed; left:50%; bottom:calc(84px + env(safe-area-inset-bottom)); transform:translateX(-50%); background:var(--ink); color:var(--bg); padding:9px 16px; border-radius:999px; font-size:14px; z-index:9; }
.back { background:none; border:0; color:var(--accent); font:inherit; padding:6px 0; cursor:pointer; }
.num { font:600 26px Georgia, serif; }
.grid2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:8px; }
a { color:var(--accent); }
.hidden { display:none !important; }
.s-Pending { color:var(--warn); }
/* Test & chat (hub 94dcc186) */
.seg { display:grid; grid-template-columns:1fr 1fr; background:var(--raised); border:1px solid var(--line); border-radius:12px; padding:3px; margin:0 0 14px; }
.seg button { background:none; border:0; border-radius:9px; color:var(--muted); font:inherit; font-size:15px; min-height:40px; cursor:pointer; }
.seg button[aria-pressed="true"] { background:var(--panel); color:var(--ink); font-weight:600; box-shadow:0 1px 2px rgba(0,0,0,.25); }
.test-head { display:flex; gap:10px; align-items:flex-start; }
.test-kind { font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--faint); }
.verdicts { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.verdict { font-size:12px; border-radius:999px; padding:3px 9px; border:1px solid var(--line); color:var(--muted); }
.verdict.pass { color:var(--good); border-color:color-mix(in srgb, var(--good) 50%, transparent); }
.verdict.fail { color:var(--bad); border-color:color-mix(in srgb, var(--bad) 50%, transparent); }
.try { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; }
.try .btn.on-pass { background:color-mix(in srgb, var(--good) 22%, var(--raised)); border-color:var(--good); }
.try .btn.on-fail { background:color-mix(in srgb, var(--bad) 22%, var(--raised)); border-color:var(--bad); }
.chat { display:flex; flex-direction:column; gap:6px; padding-bottom:8px; }
.chat .day { align-self:center; font-size:11px; color:var(--faint); margin:10px 0 2px; }
.msg { max-width:84%; align-self:flex-start; }
.msg .bub { background:var(--panel); border:1px solid var(--line); border-radius:16px 16px 16px 5px; padding:8px 12px; white-space:pre-wrap; overflow-wrap:anywhere; }
.msg.me { align-self:flex-end; }
.msg.me .bub { background:color-mix(in srgb, var(--accent) 20%, var(--panel)); border-color:color-mix(in srgb, var(--accent) 45%, transparent); border-radius:16px 16px 5px 16px; }
.msg.claude .bub { border-color:color-mix(in srgb, var(--accent) 60%, transparent); }
.msg .who { font-size:11px; color:var(--faint); margin:0 6px 2px; }
.msg.me .who { text-align:right; }
.composer { position:sticky; bottom:calc(64px + env(safe-area-inset-bottom)); background:var(--bg); padding:8px 0 4px; display:flex; gap:8px; align-items:flex-end; }
.composer textarea { min-height:44px; max-height:140px; flex:1; }
.wait-ok { border-color:var(--warn); }
.tag { display:inline-block; border:1px solid var(--line); color:var(--muted); border-radius:6px; padding:1px 7px; font-size:12px; }
.fresh { color:var(--blue); font-size:12px; font-weight:600; }
.ticks { display:flex; gap:2px; align-items:flex-end; height:22px; margin:8px 0 4px; }
.ticks i { flex:1; min-width:2px; max-width:14px; height:100%; border-radius:2px; background:var(--good); }
.ticks i.down { background:var(--bad); }
.hbar { display:grid; grid-template-columns:76px 1fr 64px; gap:8px; align-items:center; font-size:13px; margin:4px 0; }
.hbar .track { height:10px; background:var(--raised); border-radius:4px; overflow:hidden; }
.hbar .track > i { display:block; height:100%; background:var(--accent); border-radius:0 4px 4px 0; }
.hbar .n { text-align:right; font-variant-numeric:tabular-nums; color:var(--muted); }
/* Analytics (Nov 28) */
nav.tabs.many button { font-size:10px; letter-spacing:-.01em; }
.an-hero { font:600 44px/1.1 Georgia, serif; font-variant-numeric:tabular-nums; margin:2px 0; }
.an-change { font-size:14px; font-weight:600; color:var(--muted); }
.an-change.up { color:var(--good); } .an-change.down { color:var(--bad); }
.an-chart { display:flex; gap:2px; align-items:flex-end; height:96px; margin:12px 0 4px; border-bottom:1px solid var(--line); }
.an-bar { flex:1; min-width:3px; height:100%; display:flex; align-items:flex-end; background:none; border:0; padding:0; margin:0; cursor:pointer; }
.an-bar i { display:block; width:100%; border-radius:4px 4px 0 0; background:var(--accent); opacity:.4; }
.an-bar.wk i { opacity:1; }
.an-bar.on i { opacity:1; outline:2px solid var(--ink); outline-offset:1px; }
.an-picked { font-size:13px; color:var(--muted); min-height:20px; margin-bottom:4px; }
.an-axis { display:flex; justify-content:space-between; font-size:11px; margin-bottom:6px; }
.grid3 { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.an-tile { margin:0 0 8px; padding:10px 12px; }
.an-tile .num { font-size:22px; }
.an-tile .faint { font-size:12px; }
.an-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hbar.an { grid-template-columns:minmax(0,1.4fr) 1fr 56px; }
.an-work { position:relative; }
.an-work > button.an-name { background:none; border:0; padding:0; margin:0; font:inherit; color:var(--ink); text-align:left; cursor:pointer; min-width:0; }
.an-work > button.an-name .faint { margin-left:4px; }
.an-pop { display:none; position:absolute; left:0; right:0; top:100%; z-index:5; margin-top:2px; padding:8px 10px; font-size:13px; background:var(--raised); border:1px solid var(--line); border-radius:10px; }
.an-work:hover .an-pop, .an-work.open .an-pop { display:block; }
.an-fb { padding:10px 0; border-top:1px solid var(--line); }
.an-fb:first-child { border-top:0; padding-top:0; }
</style>
</head>
<body>
<header><h1>Verses Across · Team</h1><span class="who" id="who"></span></header>
<main id="view"></main>
<nav class="tabs" aria-label="Sections">
  <button data-tab="report"><span class="i" aria-hidden="true">✚</span>Report</button>
  <button data-tab="inbox"><span class="i" aria-hidden="true">☰</span>Tickets<span class="badge hidden" id="tkBadge"></span></button>
  <button data-tab="test"><span class="i" aria-hidden="true">◎</span>Test &amp; chat<span class="badge hidden" id="chBadge"></span></button>
  <button data-tab="approvals"><span class="i" aria-hidden="true">✓</span>Approvals<span class="badge hidden" id="apBadge"></span></button>
  <button data-tab="roadmap"><span class="i" aria-hidden="true">➜</span>Roadmap</button>
  <button data-tab="shipped"><span class="i" aria-hidden="true">★</span>Shipped</button>
  <button data-tab="badges"><span class="i" aria-hidden="true">✦</span>Badges</button>
  <button data-tab="analytics"><span class="i" aria-hidden="true">▤</span>Analytics</button>
</nav>
<script>
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const view = $("#view");
/** Put things in the main area (skipping the empty ones: null / false). */
const show = (...kids) => view.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
let ME = { email: "", owner: false, name: "", role: "team" };
/** A tester (hub 94dcc186): their own tickets, Test & chat; what they send waits for the team's OK. */
const isTester = () => ME.role === "tester";
/** Skylar or his brother: they approve a tester's ticket. */
const isTeam = () => ME.role === "owner" || ME.role === "team";

/* ---------- tiny DOM helper: h("div.card", {onclick}, "text", child) — text is always text ---------- */
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split(".");
  const el = document.createElement(name || "div");
  if (cls.length) el.className = cls.join(" ");
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}
const toast = (t) => { const el = h("div.toast", {}, t); document.body.append(el); setTimeout(() => el.remove(), 2400); };
async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { "x-hub": "1", ...(opts.body && typeof opts.body === "string" ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong");
  return j;
}
const post = (p, b, m = "POST") => api(p, { method: m, body: JSON.stringify(b) });
const when = (iso) => { const d = new Date(iso); const s = (Date.now() - d) / 1000; return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : d.toLocaleDateString(); };
const who = (email) => email === "claude" ? "Claude" : email === ME.email ? "You" : (email || "").split("@")[0];
/* (a tester's view gets "Team" / "Another tester" from the hub in place of other people's emails) */
// Done shows as "Resolved"; Live means shipped and waiting for the reporter to check it.
const status = (s) => h("span.status.s-" + s, {}, s === "sheet" ? "Waiting" : s === "go" ? "Go" : s === "no" ? "No" : s === "Done" ? "Resolved" : s === "Live" ? "Live · check it" : s === "Pending" ? "Waiting for OK" : s);

/* ---------- uploads: 10 MB parts straight into the hub's private storage, with progress ---------- */
/** A file's type, from its name when the browser gives none (Markdown and some Word files come without one). */
const DOC_EXT = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", txt: "text/plain", md: "text/markdown" };
function fileType(f) {
  const ext = ((/[.]([a-z0-9]+)$/i.exec(f.name) || [])[1] || "").toLowerCase();
  if (DOC_EXT[ext]) return DOC_EXT[ext];
  if (f.type) return f.type;
  // no type from the browser: only a known video name counts as one (else the hub says which files it takes)
  return ext === "mov" ? "video/quicktime" : ["mp4", "m4v"].includes(ext) ? "video/mp4" : ext === "webm" ? "video/webm" : "application/octet-stream";
}
const isDoc = (t) => Object.values(DOC_EXT).includes(t);
async function uploadFiles(files, ownerKind, ownerId, onProgress) {
  // a document over 100 MB is refused before anything is sent (not after the files before it went up)
  const big = files.find((f) => isDoc(fileType(f)) && f.size > 100 * 1024 * 1024);
  if (big) throw new Error(big.name + " is too big (documents: 100 MB at most)");
  const total = files.reduce((n, f) => n + f.size, 0) || 1;
  let sent = 0;
  for (const f of files) {
    const start = await post("/api/uploads", { ownerKind, ownerId, name: f.name, type: fileType(f), size: f.size });
    const parts = [];
    for (let i = 0; i < start.parts; i++) {
      const blob = f.slice(i * start.partSize, Math.min(f.size, (i + 1) * start.partSize));
      let tries = 0;
      for (;;) {
        try {
          const p = await api("/api/uploads/" + start.id + "/part/" + (i + 1), { method: "PUT", body: blob, headers: { "content-type": "application/octet-stream" } });
          parts.push(p);
          break;
        } catch (e) { if (++tries >= 3) throw e; await new Promise((r) => setTimeout(r, 1500 * tries)); }
      }
      sent += blob.size;
      onProgress(sent / total);
    }
    await post("/api/uploads/" + start.id + "/complete", { parts });
  }
}
function filePicker() {
  const input = h("input", { type: "file", accept: "image/*,video/*,.pdf,.doc,.docx,.txt,.md,application/pdf", multiple: true, class: "hidden" });
  const list = h("div.file");
  // Files add up (pick one, then another…), each with a preview (only on this device until sent) and a remove button.
  const previews = h("div.thumbs");
  let chosen = [];
  let urls = [];
  const draw = () => {
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [];
    list.textContent = chosen.length ? chosen.length + (chosen.length === 1 ? " file, " : " files, ") + Math.round(chosen.reduce((n, f) => n + f.size, 0) / 1048576 * 10) / 10 + " MB" : "";
    previews.replaceChildren(...chosen.map((f, i) => {
      const url = URL.createObjectURL(f);
      urls.push(url);
      const name = h("div.faint", { style: "font-size:11px;overflow-wrap:anywhere" }, f.name + " (" + Math.round(f.size / 1048576 * 10) / 10 + " MB)");
      // (a photo the browser can't show, like some HEIC files, shows just its name)
      const media = isDoc(fileType(f))
        ? h("div.doc", { style: "padding:12px;border:1px solid var(--line, #ccc);border-radius:8px;font-size:28px;text-align:center" }, "📄")
        : (f.type || "").startsWith("video/") || /[.](mov|mp4|m4v|webm)$/i.test(f.name)
        ? h("video", { src: url, muted: true, playsinline: true, preload: "metadata", controls: true })
        : h("img", { src: url, alt: f.name, onerror: (e) => e.currentTarget.remove() });
      const remove = h("button.btn.small", { type: "button", "aria-label": "Remove " + f.name, style: "width:100%;margin-top:4px", onclick: () => { chosen.splice(i, 1); draw(); } }, "✕ Remove");
      return h("div", {}, media, name, remove);
    }));
    btn.textContent = chosen.length ? "📎 Add another file" : "📎 Add photos, a recording or a document (PDF, Word)";
  };
  input.addEventListener("change", () => {
    // the same file picked twice counts once
    for (const f of input.files) if (!chosen.some((c) => c.name === f.name && c.size === f.size && c.lastModified === f.lastModified)) chosen.push(f);
    input.value = ""; // so the next pick (even the same file again after removing it) is seen
    draw();
  });
  const btn = h("button.btn", { type: "button", onclick: () => input.click() }, "📎 Add photos, a recording or a document (PDF, Word)");
  return { el: h("div", {}, btn, input, previews, list), files: () => [...chosen], clear: () => { chosen = []; draw(); } };
}
function mediaEl(f) {
  const src = "/api/media/" + f.id;
  if ((f.type || "").startsWith("video/")) return h("video", { src, controls: true, playsinline: true, preload: "metadata" });
  // a document: its name, to download (the hub never opens one inside itself)
  if (isDoc(f.type)) return h("a", { href: src, download: f.name, style: "display:flex;gap:8px;align-items:center;padding:10px;border:1px solid var(--line, #ccc);border-radius:8px;text-decoration:none;overflow-wrap:anywhere" }, h("span", { style: "font-size:24px" }, "📄"), h("span", {}, f.name + (f.size ? " (" + Math.max(0.1, Math.round(f.size / 104857.6) / 10) + " MB)" : "")));
  return h("a", { href: src, target: "_blank", rel: "noopener" }, h("img", { src, alt: f.name, loading: "lazy" }));
}

/* ---------- tabs ---------- */
const TABS = { report: showReport, inbox: showInbox, test: showTest, approvals: showApprovals, roadmap: showRoadmap, shipped: showShipped, badges: showBadges, analytics: showAnalytics };
// Back from a ticket to Tickets: return to that ticket (or where the list was), not to the top.
let here = { tab: "", arg: "" };
let listY = 0;
let closedOpen = false;
let backTo = null;
function go(tab, arg) {
  if (here.tab === "inbox" && !here.arg) {
    listY = window.scrollY;
    closedOpen = !!document.querySelector("details.closed-cases[open]");
  }
  backTo = tab === "inbox" && !arg && here.tab === "inbox" && here.arg ? here.arg : null;
  here = { tab, arg: arg || "" };
  for (const b of document.querySelectorAll("nav.tabs button")) {
    if (b.dataset.tab === tab) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  }
  const hash = "#" + tab + (arg ? "/" + arg : "");
  if (location.hash !== hash) { skipHash = true; location.hash = hash; } // a history entry, so the phone's Back goes back
  caseOpen = tab === "inbox" && !!arg;
  if (!(backTo && lastList)) {
    show(h("p.faint", {}, "Loading…"));
    window.scrollTo(0, 0);
  }
  (Object.hasOwn(TABS, tab) ? TABS[tab] : showReport)(arg).catch((e) => show(h("p.muted", {}, e.message)));
}
document.querySelectorAll("nav.tabs button").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));
// Phone: on an open ticket, a sideways swipe (left or right) goes back to Tickets. Not while typing, choosing
// text, or swiping a video's controls; a mostly sideways move of 90px or more only, so scrolling isn't caught.
let caseOpen = false;
let swipe = null;
document.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  const el = e.target;
  swipe = caseOpen && e.touches.length === 1 && !(el.closest && el.closest("textarea, input, select, video, .thumbs")) ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
}, { passive: true });
document.addEventListener("touchend", (e) => {
  if (!swipe || !caseOpen) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
  const quick = Date.now() - swipe.at < 800;
  swipe = null;
  if (quick && Math.abs(dx) >= 90 && Math.abs(dy) < Math.abs(dx) * 0.5 && !String(window.getSelection() || "")) go("inbox");
}, { passive: true });
// Back / Forward (and links to #inbox/<id>) open what the address says.
let skipHash = false;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("hashchange", () => {
  if (skipHash) { skipHash = false; return; }
  const [tab, arg] = location.hash.slice(1).split("/");
  go(Object.hasOwn(TABS, tab) ? tab : "report", arg);
});

/* ---------- sorting: site, priority, area, device ---------- */
const PRIOS = [["urgent", "Urgent"], ["normal", "Normal"], ["someday", "Someday"]];
/** Which part of the site (my brother, Dec 10, hub 96d6ca61): five broad parts; "Other" asks what it is. */
const AREA_LIST = [["layout", "Layout"], ["content", "Content / literature"], ["search", "Search / functionality"], ["audio", "Audio / reader"], ["other", "Other"]];
/** Older tickets' parts, still shown by name. */
const AREA_OLD = [["reader", "Reader"], ["library", "Books & shelves"], ["study", "Study"], ["phone", "Phone layout"], ["hub", "This hub"]];
const DEVICE_LIST = [["iPhone", "iPhone"], ["Android", "Android"], ["computer", "Computer"]];
/** Which site the ticket is about (HB8, Nov 11). Old tickets are Verses Across. */
const SITE_LIST = [["verses", "Verses Across"], ["library", "Library Across"], ["lab", "Study lab / Articles"], ["hub", "This hub"]];
const siteOf = (r) => (SITE_LIST.some((x) => x[0] === r.site) ? r.site : "verses");
const labelOf = (list, v) => (list.find((x) => x[0] === v) || (list === AREA_LIST ? AREA_OLD.find((x) => x[0] === v) : null) || [v, v])[1];
function guessDevice() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : "computer";
}
/** e.g. "Safari 15.6 · macOS 10.15", "Chrome 131 · Windows", "Safari 17.2 · iOS 17.2" (Nov 25: on each ticket). */
function browserName() {
  const ua = navigator.userAgent;
  const m = (re) => (re.exec(ua) || [])[1];
  const name = m(/Edg\\/(\\d+)/) ? "Edge " + m(/Edg\\/(\\d+)/)
    : m(/Firefox\\/(\\d+)/) ? "Firefox " + m(/Firefox\\/(\\d+)/)
    : m(/CriOS\\/(\\d+)/) ? "Chrome " + m(/CriOS\\/(\\d+)/)
    : m(/Chrome\\/(\\d+)/) ? "Chrome " + m(/Chrome\\/(\\d+)/)
    : m(/Version\\/([\\d.]+).*Safari/) ? "Safari " + m(/Version\\/([\\d.]+).*Safari/)
    : "Browser";
  const ios = m(/(?:iPhone|iPad|iPod).*? OS (\\d+[_\\d]*)/);
  const mac = m(/Mac OS X (\\d+[_\\d]*)/);
  const android = m(/Android (\\d+(?:\\.\\d+)?)/);
  const os = ios ? "iOS " + ios.replace(/_/g, ".") : android ? "Android " + android : mac ? "macOS " + mac.replace(/_/g, ".") : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "";
  return (name + (os ? " · " + os : "")).slice(0, 80);
}
/** What each "How soon?" means, and how soon someone looks (Nov 25). */
const PRIO_MEANING = {
  urgent: "Urgent: the site is broken or something is lost. Looked at within the hour (6 AM to 6 PM ET).",
  normal: "Normal: looked at the same day.",
  someday: "Someday: a good idea for later; it may go on the roadmap.",
};
/** What to write, by type (Nov 25: prompts, nothing required). */
const TYPE_PROMPT = {
  Bug: "What did you do, what did you expect, and what happened instead?",
  Idea: "What would you like, and what problem would it solve?",
  Content: "Which text or page, and what should change?",
  Question: "What would you like to know?",
};
/** A row of chips to pick one (or, when optional, none by tapping it again). */
function chipChoice(title, list, start, optional, onPick) {
  let value = start;
  const chips = h("div.chips", { role: "radiogroup", "aria-label": title }, list.map(([v, label]) =>
    h("button.chip", { type: "button", role: "radio", "data-v": v, "aria-pressed": v === value ? "true" : "false", onclick: () => {
      value = optional && value === v ? "" : v;
      chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.v === value ? "true" : "false"));
      if (onPick) onPick(value);
    } }, label)));
  return { el: h("div", {}, h("label", {}, title), chips), value: () => value };
}
/** A ticket's short number, as people say it: #3fa2c1 */
const num = (id) => "#" + id.slice(0, 6);
const DAY = 86400000;
/** Open tickets nobody has touched for 3 days get an age badge. */
const waitingDays = (r) => (["Done", "Roadmap", "Live"].includes(r.status) ? 0 : Math.floor((Date.now() - new Date(r.updated || r.created)) / DAY));
/* What changed since you last looked: when each ticket was last opened here (this browser), and when the list was first used. */
const SEEN_KEY = "hub-seen:v1";
let seen = {};
try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); } catch {}
if (!seen._since) seen._since = new Date().toISOString();
const saveSeen = () => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch {} };
saveSeen();
const isFresh = (r) => (r.updated || r.created) > (seen[r.id] || seen._since);
/** Opened (or changed by you) at the server's time, never this device's clock (which may be off). */
function markSeen(id, at) { if (at && at > (seen[id] || "")) seen[id] = at; saveSeen(); }
function updateTicketsBadge(list) {
  const n = list.filter((r) => isFresh(r) && !["Done", "Roadmap"].includes(r.status)).length;
  const b = $("#tkBadge");
  b.textContent = n;
  b.classList.toggle("hidden", !n);
}

/* ---------- Report ---------- */
async function showReport() {
  let type = "Bug";
  const chips = h("div.chips", { role: "radiogroup", "aria-label": "Type" }, ["Bug", "Idea", "Content", "Question"].map((t) =>
    h("button.chip", { type: "button", role: "radio", "aria-pressed": t === type ? "true" : "false", onclick: (e) => { type = t; body.placeholder = TYPE_PROMPT[t]; chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === e.currentTarget ? "true" : "false")); } }, t)));
  const body = h("textarea", { placeholder: TYPE_PROMPT.Bug });
  const place = h("input", { type: "text", placeholder: "e.g. Psalm 23, Moby Dick ch. 3, versesacross.com/…" });
  // Sorting: how soon, which part, which device (guessed from this phone or computer; tap to change)
  const site = chipChoice("Which site?", SITE_LIST, "verses");
  const prioHint = h("div.faint", { style: "margin-top:4px" }, PRIO_MEANING.normal);
  const prio = chipChoice("How soon?", PRIOS, "normal", false, (v) => { prioHint.textContent = PRIO_MEANING[v] || ""; });
  prio.el.append(prioHint);
  const otherWhat = h("input", { type: "text", placeholder: "What part is it? e.g. Study paths, groups, the app" });
  const otherAdd = h("input", { type: "checkbox" });
  const otherBox = h("div.hidden", { style: "margin-top:6px" }, otherWhat,
    h("label", { style: "display:flex;gap:6px;align-items:center;margin-top:6px;font-weight:normal" }, otherAdd, "Add it to the “Which part of the site?” list"));
  const area = chipChoice("Which part of the site?", AREA_LIST, "", true, (v) => otherBox.classList.toggle("hidden", v !== "other"));
  area.el.append(otherBox);
  const device = chipChoice("On which device?", DEVICE_LIST, guessDevice(), true);
  const picker = filePicker();
  const bar = h("div.bar.hidden", {}, h("i"));
  const send = h("button.btn.primary", { type: "submit", style: "width:100%;margin-top:14px" }, "Send");
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault();
    if (!body.value.trim()) return toast("Write what it is first");
    send.disabled = true; send.textContent = "Sending…";
    try {
      const other = area.value() === "other" && otherWhat.value.trim() ? "\\n\\nPart of the site (Other): " + otherWhat.value.trim() + (otherAdd.checked ? " (please add it to the list)" : "") : "";
      const { id } = await post("/api/reports", { type, body: body.value + other, place: place.value, priority: prio.value(), area: area.value(), device: device.value(), site: site.value(), browser: browserName() });
      const files = picker.files();
      if (files.length) {
        bar.classList.remove("hidden");
        await uploadFiles(files, "report", id, (p) => { bar.firstChild.style.width = Math.round(p * 100) + "%"; send.textContent = "Uploading " + Math.round(p * 100) + "%"; });
      }
      toast(isTester() ? "Sent. The team will look at it." : "Sent. Claude will pick it up.");
      picker.clear(); // (lets go of the previews)
      go("inbox", id);
    } catch (err) { toast(err.message); send.disabled = false; send.textContent = "Send"; }
  } },
    site.el, area.el,
    h("label", {}, "Type"), chips,
    h("label", {}, "What is it?"), body,
    h("label", {}, "Where? (optional)"), place,
    prio.el, device.el,
    h("label", {}, "Photos or a screen recording (optional)"), picker.el, bar, send);
  show(h("h2", {}, "Report a bug or idea"), h("p.muted", {}, isTester()
    ? "Thanks for testing! The team reads every report and decides what gets built. Follow yours in Tickets."
    : "Claude checks this about every hour, builds it, and you can follow it in Tickets."), form);
}

/* ---------- Tickets (the "inbox" tab; Cases Closed below the open ones) ---------- */
async function showInbox(id) {
  if (id) return showOne(id);
  // Coming back from a ticket: draw the list at once from what was loaded (no "Loading…" in between, so the
  // phone has nothing to jump to the top for), put that ticket in view, then refresh it quietly.
  const target = backTo;
  backTo = null;
  if (target && lastList) {
    renderTickets(lastList, target);
    placeTicket(target);
    const fresh = await api("/api/reports").catch(() => null);
    if (fresh && JSON.stringify(fresh) !== JSON.stringify(lastList) && here.tab === "inbox" && !here.arg) {
      const y = window.scrollY;
      renderTickets(fresh, target);
      window.scrollTo(0, y);
    }
    return;
  }
  renderTickets(await api("/api/reports"), target);
  if (target) placeTicket(target);
}
let lastList = null;
/** The filters above Tickets (kept while you open tickets and come back). */
const filt = { q: "", mine: false, prio: "", area: "", type: "", site: "" };
let closedSort = "date";
function renderTickets(list, target) {
  lastList = list;
  updateTicketsBadge(list);
  const tag = (t, style) => h("span.tag", { style: style || "" }, t);
  const card = (r) => {
    const age = waitingDays(r);
    return h("div.card.tap", { "data-id": r.id, onclick: () => go("inbox", r.id) },
      h("div.row", {}, status(r.status),
        r.priority === "urgent" ? tag("Urgent", "color:var(--bad);border-color:var(--bad)") : r.priority === "someday" ? tag("Someday") : null,
        h("span.faint", {}, num(r.id) + " · " + r.type + " · " + who(r.author) + " · " + when(r.created)),
        r.media ? h("span.faint", {}, "📎" + r.media) : null, r.comments ? h("span.faint", {}, "💬" + r.comments) : null,
        isFresh(r) ? h("span.fresh", { title: "Changed since you last opened it" }, "● New activity") : null),
      h("div.pre", { style: "margin-top:6px" }, r.body.length > 220 ? r.body.slice(0, 220) + "…" : r.body),
      siteOf(r) !== "verses" || r.area || r.device || r.browser || age >= 3 ? h("div.row", { style: "margin-top:6px" },
        siteOf(r) !== "verses" ? tag(labelOf(SITE_LIST, siteOf(r)), "color:var(--accent);border-color:var(--accent)") : null,
        r.area ? tag(labelOf(AREA_LIST, r.area)) : null, r.device ? tag(labelOf(DEVICE_LIST, r.device)) : null, r.browser ? tag(r.browser) : null,
        age >= 3 ? tag("Waiting " + age + " days", "color:var(--warn);border-color:var(--warn)") : null) : null,
      r.dup_of ? h("div.faint", { style: "margin-top:6px" }, "Same as " + num(r.dup_of)) : null,
      r.notes ? h("div.faint.pre", { style: "margin-top:6px" }, "Claude" + (r.updated ? " · " + when(r.updated) : "") + ": " + r.notes) : null);
  };
  // Filters: words, mine, urgent, site, part of the site, type
  const active = () => !!(filt.q.trim() || filt.mine || filt.prio || filt.area || filt.type || filt.site);
  const DONE = new Set(["Done", "Roadmap"]);
  const rank = { urgent: 0, normal: 1, someday: 2 };
  const sorts = {
    date: (a, z) => (z.updated || "").localeCompare(a.updated || ""),
    type: (a, z) => a.type.localeCompare(z.type) || (z.updated || "").localeCompare(a.updated || ""),
    sender: (a, z) => who(a.author).localeCompare(who(z.author)) || (z.updated || "").localeCompare(a.updated || ""),
  };
  const sortSel = h("select", { "aria-label": "Sort Cases Closed", style: "width:auto;min-height:34px;padding:4px 10px;font-size:13px" },
    [["date", "Newest closed first"], ["type", "By type"], ["sender", "By who sent it"]].map(([v, l]) => h("option", { value: v, selected: closedSort === v }, l)));
  /** The two lists (open, then Cases Closed) for the current filters. */
  const lists = () => {
    const words = filt.q.toLowerCase().split(/ +/).filter(Boolean);
    const keep = (r) =>
      (!filt.mine || r.author === ME.email) && (!filt.prio || r.priority === filt.prio) && (!filt.area || r.area === filt.area) && (!filt.type || r.type === filt.type) && (!filt.site || siteOf(r) === filt.site) &&
      words.every((w) => (r.body + " " + r.place + " " + r.notes + " " + num(r.id) + " " + who(r.author)).toLowerCase().includes(w));
    const shown = list.filter(keep);
    // Open tickets on top (urgent first, then newest); finished ones (closed, or put on the roadmap) in Cases Closed.
    // Live stays in Tickets until the reporter closes it ("Fixed, close it") or confirms it works.
    const open = shown.filter((r) => !DONE.has(r.status)).sort((a, z) => (z.status === "Pending") - (a.status === "Pending") || (rank[a.priority] ?? 1) - (rank[z.priority] ?? 1) || z.created.localeCompare(a.created));
    const past = shown.filter((r) => DONE.has(r.status)).sort(sorts[closedSort] || sorts.date);
    const wasOpen = closedOpen || !!document.querySelector("details.closed-cases[open]");
    return [
      open.length ? h("div", {}, open.map(card)) : h("p.muted", {}, active() ? "No open ticket matches." : list.length ? "Nothing open. Everything is in Cases Closed below." : "Nothing yet. Reports you send show up here with their status."),
      past.length ? h("details.card.closed-cases", { style: "padding:0;border:0;background:none", open: wasOpen || past.some((r) => r.id === target) },
        h("summary", { class: "faint", style: "padding:10px 0;cursor:pointer" }, "Cases Closed: " + past.length + " (resolved or on the roadmap)"),
        h("div", { style: "margin:0 0 10px" }, sortSel),
        h("div", {}, past.map(card))) : null,
    ];
  };
  const box = h("div", {}, lists());
  const redraw = () => {
    const y = window.scrollY;
    closedOpen = closedOpen || !!document.querySelector("details.closed-cases[open]");
    renderTickets(lastList, null);
    window.scrollTo(0, y);
  };
  const clear = h("button.linkish" + (active() ? "" : ".hidden"), { type: "button", onclick: () => { Object.assign(filt, { q: "", mine: false, prio: "", area: "", type: "", site: "" }); redraw(); } }, "Clear filters");
  // Typing redraws only the lists below, never the search box itself (so a phone keeps its keyboard).
  const search = h("input", { type: "text", placeholder: "Search tickets (words, #number, name)", "aria-label": "Search tickets", value: filt.q });
  let timer = 0;
  search.addEventListener("input", () => {
    filt.q = search.value;
    clearTimeout(timer);
    timer = setTimeout(() => { box.replaceChildren(...lists().filter(Boolean)); clear.classList.toggle("hidden", !active()); }, 250);
  });
  const toggle = (label, on, flip) => h("button.chip", { type: "button", "aria-pressed": on ? "true" : "false", onclick: () => { flip(); redraw(); } }, label);
  const pick = (label, list2, key) => {
    const sel = h("select", { "aria-label": label, style: "width:auto;min-height:36px;padding:6px 10px;font-size:14px;border-radius:999px" },
      h("option", { value: "" }, label), list2.map(([v, l]) => h("option", { value: v, selected: filt[key] === v }, l)));
    sel.addEventListener("change", () => { filt[key] = sel.value; redraw(); });
    return sel;
  };
  const bar = h("div", { style: "margin-bottom:12px" }, search,
    h("div.chips", { style: "margin-top:8px" },
      toggle("Mine", filt.mine, () => (filt.mine = !filt.mine)),
      toggle("Urgent", filt.prio === "urgent", () => (filt.prio = filt.prio === "urgent" ? "" : "urgent")),
      pick("Any site", SITE_LIST, "site"),
      pick("Any part", AREA_LIST, "area"),
      pick("Any type", [["Bug", "Bug"], ["Idea", "Idea"], ["Content", "Content"], ["Question", "Question"]], "type"),
      clear));
  sortSel.addEventListener("change", () => { closedSort = sortSel.value; closedOpen = true; redraw(); });
  const waiting = isTeam() ? list.filter((r) => r.status === "Pending").length : 0;
  show(h("h2", {}, isTester() ? "Your tickets" : "Tickets"),
    waiting ? h("div.card.wait-ok", {}, h("b", {}, waiting + (waiting === 1 ? " tester's ticket waits" : " testers' tickets wait") + " for your OK"), h("div.faint", {}, "They're at the top. Open one to approve it for building or decline it.")) : null,
    list.length ? bar : null, box);
}
/** The ticket just closed, in view and outlined for a moment (again a moment later, in case the browser moved the page). */
function placeTicket(id) {
  const put = () => {
    const el = document.querySelector('[data-id="' + id + '"]');
    if (el) el.scrollIntoView({ block: "center" });
    else window.scrollTo(0, listY);
    return el;
  };
  const el = put();
  if (el) {
    el.classList.add("was-open");
    setTimeout(() => el.classList.remove("was-open"), 1500);
  }
  requestAnimationFrame(put);
  setTimeout(() => { if (here.tab === "inbox" && !here.arg) put(); }, 150);
}

/** A ticket's text, with Edit for the person who sent it (or the owner): change it after sending. */
function bodyBox(r, id) {
  const text = h("div.pre", { style: "margin-top:8px" }, r.body);
  const mine = ME.email !== "claude" && (r.author === ME.email || ME.owner) && (!isTester() || r.status === "Pending");
  if (!mine) return text;
  const box = h("div", {}, text);
  const edit = h("button.linkish", { type: "button", onclick: () => {
    const area = h("textarea", {});
    area.value = r.body;
    const save = h("button.btn.primary.small", { type: "button", onclick: async () => {
      if (!area.value.trim()) return toast("Write what it is");
      save.disabled = true;
      try { await post("/api/reports/" + id, { body: area.value }, "PATCH"); toast("Saved"); go("inbox", id); }
      catch (e) { toast(e.message); save.disabled = false; }
    } }, "Save");
    const cancel = h("button.btn.small", { type: "button", onclick: () => box.replaceChildren(text, edit) }, "Cancel");
    box.replaceChildren(h("label", {}, "Edit what you wrote"), area, h("div.row", { style: "margin-top:6px" }, save, cancel));
    area.focus();
  } }, "✎ Edit");
  box.append(edit);
  return box;
}

async function showOne(id) {
  const r = await api("/api/reports/" + id);
  markSeen(id, r.updated || r.created);
  if (lastList) updateTicketsBadge(lastList);
  const thread = h("div");
  // Sorting: the reporter or the owner can change which site / how soon / which part / which device.
  let sorting = null;
  if (ME.owner || (ME.email !== "claude" && r.author === ME.email)) {
    const sel = (label, list, key, none) => {
      const s = h("select", { "aria-label": label }, none ? h("option", { value: "" }, none) : null, list.map(([v, l]) => h("option", { value: v, selected: (key === "site" ? siteOf(r) : r[key]) === v }, l)));
      s.addEventListener("change", async () => {
        try { const res = await post("/api/reports/" + id, { [key]: s.value }, "PATCH"); markSeen(id, res.updated); toast("Saved"); } catch (e) { toast(e.message); }
      });
      return h("div", {}, h("label", {}, label), s);
    };
    sorting = h("details.card", {}, h("summary", { class: "faint" }, "Sorting: " + [labelOf(SITE_LIST, siteOf(r)), labelOf(PRIOS, r.priority || "normal"), r.area ? labelOf(AREA_LIST, r.area) : "", r.device ? labelOf(DEVICE_LIST, r.device) : ""].filter(Boolean).join(" · ")),
      sel("Which site?", SITE_LIST, "site"), sel("How soon?", PRIOS, "priority"), sel("Which part of the site?", AREA_LIST, "area", "Not set"), sel("On which device?", DEVICE_LIST, "device", "Not set"));
  }
  async function loadThread() {
    const cs = await api("/api/comments?thread=report:" + id);
    thread.replaceChildren(...cs.map((c) => h("div.comment" + (c.author === "claude" ? ".claude" : ""), {}, h("div.who", {}, who(c.author) + " · " + when(c.created)), h("div.pre", {}, c.body))));
  }
  const reply = h("textarea", { placeholder: "Ask or answer here…", style: "min-height:80px" });
  const asClaude = ME.owner ? h("input", { type: "checkbox", id: "asc" }) : null;
  const send = h("button.btn.primary", { type: "button", onclick: async () => {
    if (!reply.value.trim()) return;
    send.disabled = true;
    try { await post("/api/comments", { thread: "report:" + id, body: reply.value, asClaude: !!(asClaude && asClaude.checked) }); reply.value = ""; await loadThread(); const fresh = await api("/api/reports/" + id).catch(() => null); if (fresh) markSeen(id, fresh.updated); }
    catch (e) { toast(e.message); }
    send.disabled = false;
  } }, "Send");

  // Owner's session only: the status Claude sets (Claude works the inbox from this browser).
  let tools = null;
  if (ME.owner) {
    const sel = h("select", {}, ["New", "Seen", "Working", "Question", "Reopened", "Live", "Done", "Roadmap"].map((s) => h("option", { value: s, selected: s === r.status }, s)));
    const notes = h("textarea", { style: "min-height:70px" }); notes.value = r.notes || "";
    const link = h("input", { type: "url", placeholder: siteOf(r) === "library" ? "https://libraryacross.com/…" : "https://versesacross.com/…" }); link.value = r.live_url || "";
    const dup = h("input", { type: "text", placeholder: "Same as… e.g. #3fa2c1" });
    tools = h("details.card", {}, h("summary", { class: "faint" }, "Status and note (Claude)"),
      h("label", {}, "Status"), sel, h("label", {}, "Note"), notes, h("label", {}, "Test link"), link,
      h("button.btn", { type: "button", style: "margin-top:10px", onclick: async () => {
        try { await post("/api/reports/" + id, { status: sel.value, notes: notes.value, live_url: link.value }, "PATCH"); toast("Saved"); go("inbox", id); } catch (e) { toast(e.message); }
      } }, "Save"),
      h("label", {}, "A duplicate? Closes this one and points to the other"), dup,
      h("button.btn", { type: "button", style: "margin-top:8px", onclick: async () => {
        if (!dup.value.trim()) return toast("Type the other ticket's number");
        try { await post("/api/reports/" + id, { dup_of: dup.value }, "PATCH"); toast("Marked as a duplicate"); go("inbox", id); } catch (e) { toast(e.message); }
      } }, "Mark as duplicate"));
  }

  const picker = filePicker();
  const bar = h("div.bar.hidden", {}, h("i"));
  const addFiles = h("button.btn.small", { type: "button", onclick: async () => {
    const files = picker.files(); if (!files.length) return toast("Pick a file first");
    bar.classList.remove("hidden"); addFiles.disabled = true;
    try { await uploadFiles(files, "report", id, (p) => { bar.firstChild.style.width = Math.round(p * 100) + "%"; }); toast("Added"); picker.clear(); go("inbox", id); }
    catch (e) { toast(e.message); addFiles.disabled = false; }
  } }, "Upload");

  // Live: the reporter checks it on the site, then closes it (Resolved) or reopens it with a note.
  let close = null;
  if (r.status === "Live" && ME.email !== "claude") {
    const ok = h("input", { placeholder: "Anything to add? (optional)" });
    close = h("div.card", {}, h("div", { style: "font-weight:600" }, "Does it work now?"), ok,
      h("button.btn.primary", { type: "button", style: "margin-top:8px", onclick: async () => {
        try { await post("/api/reports/" + id + "/resolve", { note: ok.value }); toast("Closed. Thanks!"); go("inbox", id); } catch (e) { toast(e.message); }
      } }, "Fixed, close it"));
  }
  // A finished report that isn't really fixed: either of you sends it back with a note.
  let reopen = null;
  if (r.status === "Live" || (r.status === "Done" && !isTester())) {
    const why = h("textarea", { placeholder: "What's still wrong? e.g. fix not verified, still jumps on Psalm 24", style: "min-height:70px" });
    reopen = h("details.card", {}, h("summary", { class: "faint" }, "Not fixed? Reopen it"), why,
      h("button.btn", { type: "button", style: "margin-top:8px", onclick: async () => {
        if (!why.value.trim()) return toast("Say what's still wrong");
        try { await post("/api/reports/" + id + "/reopen", { note: why.value }); toast("Reopened. Claude will pick it up."); go("inbox", id); } catch (e) { toast(e.message); }
      } }, "Reopen"));
  }
  // A tester's ticket: Skylar or his brother approves it for building (or declines it); the tester sees that it waits.
  let okCard = null;
  if (r.status === "Pending" && isTeam()) {
    const note = h("input", { type: "text", placeholder: "A note for the tester (optional)" });
    const decide = (decision) => async (e) => {
      e.currentTarget.disabled = true;
      try { await post("/api/reports/" + id + "/approve", { decision, note: note.value }); toast(decision === "go" ? "Approved. Claude will pick it up." : "Declined"); go("inbox", id); }
      catch (err) { toast(err.message); e.currentTarget.disabled = false; }
    };
    okCard = h("div.card.wait-ok", {}, h("div", { style: "font-weight:600" }, "From a tester: build it?"),
      h("div.faint", { style: "margin:2px 0 8px" }, "Nothing a tester sends is built until one of you approves it."), note,
      h("div.try", {}, h("button.btn.primary", { type: "button", onclick: decide("go") }, "✓ Approve"), h("button.btn", { type: "button", onclick: decide("no") }, "Decline")));
  } else if (r.status === "Pending") {
    okCard = h("div.card.wait-ok", {}, h("b", {}, "Waiting for the team's OK"), h("div.faint", {}, "The team reads it and decides whether it gets built. You can still add details or files below."));
  }
  show(
    h("button.back", { onclick: () => go("inbox") }, "← " + (isTester() ? "Your tickets" : "Tickets")),
    okCard,
    h("div.card", {},
      h("div.row", {}, status(r.status), siteOf(r) !== "verses" ? h("span.tag", { style: "color:var(--accent);border-color:var(--accent)" }, labelOf(SITE_LIST, siteOf(r))) : null,
        r.priority === "urgent" ? h("span.tag", { style: "color:var(--bad);border-color:var(--bad)" }, "Urgent") : null,
        h("span.faint", {}, num(r.id) + " · " + r.type + " · " + who(r.author) + " · " + when(r.created))),
      r.place ? h("div.faint", { style: "margin-top:6px" }, "Where: " + r.place) : null,
      r.browser ? h("div.faint", { style: "margin-top:2px" }, "Sent from: " + r.browser) : null,
      r.dup_of ? h("p", { style: "margin:6px 0 0" }, h("a", { href: "#inbox/" + r.dup_of }, "Same as " + num(r.dup_of) + " →")) : null,
      bodyBox(r, id),
      r.files && r.files.length ? h("div.thumbs", {}, r.files.map(mediaEl)) : null,
      r.notes ? h("div.pre", { style: "margin-top:10px;border-top:1px solid var(--line);padding-top:8px" }, h("b", {}, "Claude"), r.updated ? h("span.faint", {}, " · " + when(r.updated)) : null, h("b", {}, ": "), r.notes) : null,
      r.status === "Live" && r.live_url ? h("p", {}, h("a", { href: r.live_url, target: "_blank", rel: "noopener" }, "Try it on the site →")) : null),
    close,
    reopen,
    sorting,
    tools,
    h("h3", {}, "Conversation"), thread, reply,
    ME.owner ? h("label", { style: "display:flex;gap:6px;align-items:center" }, asClaude, "Post as Claude") : null,
    h("div.row", { style: "margin-top:8px" }, send),
    h("h3", {}, "Add more photos, video or documents"), picker.el, bar, h("div", { style: "margin-top:8px" }, addFiles));
  await loadThread();
}

/* ---------- Test & chat (hub 94dcc186): what to try, with works / doesn't work per person, and the team chat ---------- */
let chatTimer = 0;
let chatSeen = (() => { try { return localStorage.getItem("hub-chat-seen:v1") || ""; } catch { return ""; } })();
function markChatSeen(at) { if (at > chatSeen) { chatSeen = at; try { localStorage.setItem("hub-chat-seen:v1", at); } catch {} } updateChatBadge([]); }
function updateChatBadge(msgs) {
  const n = msgs.filter((c) => c.created > chatSeen && c.author !== ME.email).length;
  const b = $("#chBadge");
  b.textContent = n > 9 ? "9+" : n;
  b.classList.toggle("hidden", !n);
}
async function showTest(part) {
  clearInterval(chatTimer);
  const mode = part === "chat" ? "chat" : "tests";
  const seg = h("div.seg", { role: "tablist", "aria-label": "Test and chat" },
    h("button", { type: "button", role: "tab", "aria-pressed": mode === "tests" ? "true" : "false", "aria-selected": mode === "tests" ? "true" : "false", onclick: () => go("test") }, "Tests"),
    h("button", { type: "button", role: "tab", "aria-pressed": mode === "chat" ? "true" : "false", "aria-selected": mode === "chat" ? "true" : "false", onclick: () => go("test", "chat") }, "Chat"));
  return mode === "chat" ? showChat(seg) : showTests(seg);
}

async function showTests(seg) {
  const { items, results } = await api("/api/uat");
  const mineOf = (t) => (results[t] || []).find((x) => x.author === ME.email);
  const card = (it) => {
    const res = results[it.target] || [];
    const mine = mineOf(it.target);
    const note = h("textarea", { placeholder: "What went wrong? Which page, which phone…", style: "min-height:70px;margin-top:8px", class: "hidden" });
    const sendFail = h("button.btn.small.hidden", { type: "button", style: "margin-top:6px" }, "Send");
    const answer = async (result, text) => {
      try { await post("/api/uat/result", { target: it.target, result, note: text || "" }); toast(result === "pass" ? "Thanks! Marked as working." : "Thanks. The team will look at it."); go("test"); }
      catch (e) { toast(e.message); }
    };
    sendFail.addEventListener("click", () => { if (!note.value.trim()) return toast("Say what went wrong"); answer("fail", note.value); });
    const tryRow = ME.role === "claude" ? null : h("div.try", {},
      h("button.btn" + (mine && mine.result === "pass" ? ".on-pass" : ""), { type: "button", onclick: () => answer("pass") }, "✓ Works"),
      h("button.btn" + (mine && mine.result === "fail" ? ".on-fail" : ""), { type: "button", onclick: () => { note.classList.toggle("hidden"); sendFail.classList.toggle("hidden"); if (!note.classList.contains("hidden")) note.focus(); } }, "✗ Doesn't work"));
    const close = it.kind === "test" && !isTester() ? h("button.linkish", { type: "button", onclick: async () => {
      try { await post("/api/uat/" + it.id, { closed: true }, "PATCH"); toast("Closed"); go("test"); } catch (e) { toast(e.message); }
    } }, "Close this test") : null;
    return h("div.card", {},
      h("div.test-kind", {}, it.kind === "ticket" ? "Just shipped · ticket " + num(it.id) + (it.site === "library" ? " · Library Across" : "") : "Test · added by " + who(it.by) + " · " + when(it.at)),
      h("div", { style: "font-weight:600;margin-top:2px" }, it.title),
      it.steps ? h("div.pre.muted", { style: "margin-top:6px;font-size:14px" }, it.steps) : null,
      it.url ? h("p", { style: "margin:8px 0 0" }, h("a", { href: it.url, target: "_blank", rel: "noopener" }, "Open it on the site ↗")) : null,
      res.length ? h("div.verdicts", {}, res.map((x) => h("span.verdict." + x.result, { title: x.note || "" }, (x.result === "pass" ? "✓ " : "✗ ") + who(x.author) + (x.note ? ": " + (x.note.length > 60 ? x.note.slice(0, 60) + "…" : x.note) : "")))) : null,
      tryRow, note, sendFail, close);
  };
  // the team (and Claude) add a test: what to try, how, and where
  let add = null;
  if (!isTester()) {
    const title = h("input", { type: "text", placeholder: "What to test, e.g. Search across all texts" });
    const steps = h("textarea", { placeholder: "Steps (optional): 1. Open Search  2. Pick All texts  3. Search mercy", style: "min-height:80px" });
    const link = h("input", { type: "url", placeholder: "https://versesacross.com/… (optional)" });
    add = h("details.card", {}, h("summary", { style: "cursor:pointer;font-weight:600" }, "+ Add a test"),
      h("label", {}, "What to test"), title, h("label", {}, "How"), steps, h("label", {}, "Where"), link,
      h("button.btn.primary", { type: "button", style: "margin-top:10px", onclick: async (e) => {
        if (!title.value.trim()) return toast("Say what to test");
        e.currentTarget.disabled = true;
        try { await post("/api/uat", { title: title.value, steps: steps.value, url: link.value }); toast("Added"); go("test"); } catch (err) { toast(err.message); e.currentTarget.disabled = false; }
      } }, "Add the test"));
  }
  const open = items.filter((it) => !mineOf(it.target));
  const done = items.filter((it) => mineOf(it.target));
  show(h("h2", {}, "Test & chat"), seg,
    h("p.muted", { style: "margin-top:0" }, "Try each one on the site, then tap ✓ Works or ✗ Doesn't work. Everyone sees the answers."),
    add,
    items.length ? null : h("p.muted", {}, "Nothing to test right now."),
    open.length ? h("h3", {}, "To try (" + open.length + ")") : null, open.map(card),
    done.length ? h("details", {}, h("summary", { class: "faint", style: "padding:10px 0;cursor:pointer" }, "You've tried " + done.length), done.map(card)) : null);
}

async function showChat(seg) {
  const list = h("div.chat", { "aria-live": "polite" });
  const box = h("textarea", { placeholder: "Message the team…", rows: 1, "aria-label": "Message" });
  const sendBtn = h("button.btn.primary", { type: "button" }, "Send");
  let last = "";
  const draw = (msgs) => {
    const key = msgs.length + ":" + (msgs.length ? msgs[msgs.length - 1].id : "");
    if (key === last) return;
    const atEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 120;
    last = key;
    let day = "";
    list.replaceChildren(...(msgs.length ? msgs.flatMap((c) => {
      const d = new Date(c.created).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
      const mine = c.author === ME.email;
      const out = [];
      if (d !== day) { day = d; out.push(h("div.day", {}, d)); }
      out.push(h("div.msg" + (mine ? ".me" : "") + (c.author === "claude" ? ".claude" : ""), {},
        h("div.who", {}, (mine ? "You" : who(c.author)) + " · " + new Date(c.created).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })),
        h("div.bub", {}, c.body)));
      return out;
    }) : [h("p.muted", { style: "text-align:center" }, "No messages yet. Say hello!")]));
    if (msgs.length) markChatSeen(msgs[msgs.length - 1].created);
    if (atEnd) window.scrollTo(0, document.body.scrollHeight);
  };
  const load = async () => { try { draw(await api("/api/comments?thread=chat:team")); } catch {} };
  const send = async () => {
    const text = box.value.trim();
    if (!text) return;
    sendBtn.disabled = true;
    try { await post("/api/comments", { thread: "chat:team", body: text }); box.value = ""; box.style.height = ""; await load(); window.scrollTo(0, document.body.scrollHeight); }
    catch (e) { toast(e.message); }
    sendBtn.disabled = false;
    box.focus();
  };
  sendBtn.addEventListener("click", send);
  // Enter sends on a computer; on a phone Enter makes a new line (the Send button sends)
  box.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); send(); } });
  box.addEventListener("input", () => { box.style.height = "auto"; box.style.height = Math.min(140, box.scrollHeight) + "px"; });
  show(h("h2", {}, "Test & chat"), seg, list, ME.role === "claude" ? null : h("div.composer", {}, box, sendBtn));
  await load();
  window.scrollTo(0, document.body.scrollHeight);
  // new messages every 8 seconds while the chat is open
  chatTimer = setInterval(() => { if (here.tab === "test" && here.arg === "chat" && !document.hidden) load(); else clearInterval(chatTimer); }, 8000);
}

/* ---------- Approvals ---------- */
async function showApprovals() {
  const [aps, fb, ls] = await Promise.all([api("/api/approvals"), api("/api/feedback").catch(() => []), api("/api/listings").catch(() => null)]);
  const decide = (a) => {
    if (!ME.approver) return h("p.faint", {}, a.status === "Waiting" ? "Waiting for Skylar or his brother." : "");
    const note = h("input", { type: "text", placeholder: "Note (what to change)…" });
    const btn = (label, cls) => h("button.btn.small" + cls, { type: "button", onclick: async () => {
      try { await post("/api/approvals/" + a.id, { decision: label, note: note.value }, "PATCH"); toast(label); go("approvals"); } catch (e) { toast(e.message); }
    } }, label === "Approved" ? "✓ Approve" : "Changes");
    return h("div", { style: "margin-top:8px" }, note, h("div.row", { style: "margin-top:6px" }, btn("Approved", ".primary"), btn("Changes", "")));
  };
  const apCards = aps.map((a) => h("div.card", {},
    h("div.row", {}, status(a.status), h("b.grow", {}, a.title)),
    a.detail ? h("div.pre.muted", { style: "margin-top:6px" }, a.detail) : null,
    a.files.length ? h("div.thumbs", { style: "grid-template-columns:1fr" }, a.files.map(mediaEl)) : null,
    a.status !== "Waiting" ? h("div.faint", { style: "margin-top:6px" }, a.status + (a.note ? ": " + a.note : "") + " · " + who(a.decided_by) + " · " + when(a.decided_at)) : decide(a)));
  const fbCards = fb.map((f) => {
    const card = h("div.card", {},
      h("div.row", {}, status(f.status), h("span.faint", {}, f.topic + " · " + (f.page || "no page") + " · " + when(f.received))),
      h("div.pre", { style: "margin-top:6px" }, f.message));
    if (ME.approver && f.status === "sheet") card.append(h("div.row", { style: "margin-top:8px" },
      ...["Go", "No"].map((d) => h("button.btn.small" + (d === "Go" ? ".primary" : ""), { type: "button", onclick: async (e) => {
        card.querySelectorAll("button").forEach((b) => (b.disabled = true)); // once (a second tap would decide twice)
        try { await post("/api/feedback/" + f.id, { decision: d }, "PATCH"); toast(d === "Go" ? "Go: it's a ticket for Claude now" : "No"); go("approvals"); }
        catch (err) { toast(err.message); card.querySelectorAll("button").forEach((b) => (b.disabled = false)); }
      } }, d))));
    return card;
  });
  // the open groups directory (Social phase 1): reported and under review first; what people typed is text only
  const LS_STATUS = { listed: ["Live", "Listed"], review: ["Question", "Under review"], hidden: ["Done", "Hidden"] };
  const lsCards = (ls ? ls.listings : []).map((l) => {
    const reps = ls.reports.filter((x) => x.lid === l.lid);
    const st = LS_STATUS[l.status] || ["New", l.status];
    const card = h("div.card", {},
      h("div.row", {}, h("span.status.s-" + st[0], {}, st[1]), h("b.grow", {}, l.name)),
      h("div.faint", { style: "margin-top:4px" }, (l.site === "library" ? "Library Across" : "Verses Across") + " · " + l.tradition + (l.work && l.book ? " · " + l.work + "/" + l.book : "") + (l.plan ? " · plan " + l.plan : "") + " · " + l.members + " member" + (l.members === 1 ? "" : "s") + (l.last_active ? " · active " + l.last_active : "") + " · listed " + when(l.created)),
      l.description ? h("div.pre", { style: "margin-top:6px" }, l.description) : null,
      reps.length ? h("div", { style: "margin-top:6px" }, reps.map((x) => h("div.pre.faint", {}, "Report (" + x.reason + ", " + when(x.received) + ")" + (x.note ? ": " + x.note : "")))) : null,
      l.mod_by ? h("div.faint", { style: "margin-top:6px" }, "Last decision: " + who(l.mod_by) + " · " + when(l.mod_at) + (l.mod_note ? " · " + l.mod_note : "")) : null);
    if (ME.approver) {
      const acts = [];
      if (l.status !== "hidden") acts.push(["hide", "Hide"]);
      if (l.status !== "listed") acts.push(["restore", "Restore"]);
      if (l.status === "review" || (l.status === "listed" && l.reports > 0)) acts.push(["dismiss", "Dismiss reports"]);
      const note = h("input", { type: "text", placeholder: "Note (why)…" });
      card.append(h("div", { style: "margin-top:8px" }, note, h("div.row", { style: "margin-top:6px" }, ...acts.map(([a, label]) => h("button.btn.small" + (a === "hide" ? ".primary" : ""), { type: "button", onclick: async () => {
        card.querySelectorAll("button").forEach((b) => (b.disabled = true)); // once (a second tap would decide twice)
        try { await post("/api/listings/" + l.lid, { action: a, note: note.value }, "PATCH"); toast(label); go("approvals"); }
        catch (err) { toast(err.message); card.querySelectorAll("button").forEach((b) => (b.disabled = false)); }
      } }, label)))));
    }
    return card;
  });
  // (Dec 22) reported chat messages: the words only when the reporter chose to send them; never who, never the group id
  const mrCards = (ls && ls.messageReports ? ls.messageReports : []).map((x) => {
    const card = h("div.card", {},
      h("div.row", {}, h("span.status.s-Question", {}, x.whisper ? "Whisper" : "Message"), h("b.grow", {}, x.listing ? "In " + x.listing : "In a private group (not in the directory)")),
      h("div.faint", { style: "margin-top:4px" }, x.reason + " · " + when(x.received) + (x.group_open > 1 ? " · " + x.group_open + " open reports in this group" : "")),
      // (Dec 29) a message its sender took back: which member sent it (a short form of their anonymous member number)
      x.sender ? h("div.faint", { style: "margin-top:4px" }, "Sender: member #" + x.sender + " (taken back)" + (x.sender_open > 1 ? " · " + x.sender_open + " open reports of this member" : "")) : null,
      x.text ? h("div.pre", { style: "margin-top:6px" }, "Words as the reporter sent them (can't be checked): " + x.text) : h("div.faint", { style: "margin-top:6px" }, "The reporter didn't send the words (the chat is sealed; the server can't read it)."),
      x.note ? h("div.pre.faint", { style: "margin-top:6px" }, "Note: " + x.note) : null);
    if (ME.approver) {
      const note = h("input", { type: "text", placeholder: "Note (why)…" });
      card.append(h("div", { style: "margin-top:8px" }, note, h("div.row", { style: "margin-top:6px" }, ...[["done", "Done"], ["dismiss", "Dismiss"]].map(([a, label]) => h("button.btn.small" + (a === "done" ? ".primary" : ""), { type: "button", onclick: async () => {
        card.querySelectorAll("button").forEach((b) => (b.disabled = true));
        try { await post("/api/message-reports/" + x.id, { action: a, note: note.value }, "PATCH"); toast(label); go("approvals"); }
        catch (err) { toast(err.message); card.querySelectorAll("button").forEach((b) => (b.disabled = false)); }
      } }, label)))));
    }
    return card;
  });
  let add = null;
  if (ME.owner) {
    const title = h("input", { type: "text", placeholder: "Title" });
    const detail = h("textarea", { placeholder: "What it is / where it will go", style: "min-height:70px" });
    const picker = filePicker();
    const bar = h("div.bar.hidden", {}, h("i"));
    const b = h("button.btn", { type: "button", style: "margin-top:8px", onclick: async () => {
      if (!title.value.trim()) return toast("Give it a title");
      b.disabled = true;
      try {
        const { id } = await post("/api/approvals", { kind: "clip", title: title.value, detail: detail.value });
        const files = picker.files();
        if (files.length) { bar.classList.remove("hidden"); await uploadFiles(files, "approval", id, (p) => { bar.firstChild.style.width = Math.round(p * 100) + "%"; }); }
        toast("Added"); picker.clear(); go("approvals");
      } catch (e) { toast(e.message); b.disabled = false; }
    } }, "Add for approval");
    add = h("details.card", {}, h("summary", { class: "faint" }, "Add a clip for approval (Claude)"), h("label", {}, "Title"), title, h("label", {}, "Detail"), detail, h("label", {}, "Clip"), picker.el, bar, b);
  }
  show(h("h2", {}, "Approvals"),
    h("p.muted", {}, ME.approver ? "Skylar and his brother both approve (equal say). Every decision is logged with who and when." : "Things waiting on the team's OK."),
    h("h3", {}, "Clips and other things"), apCards.length ? h("div", {}, apCards) : h("p.faint", {}, "Nothing waiting."), add,
    h("h3", {}, "Website feedback (Go makes it a ticket for Claude; No closes it)"), fbCards.length ? h("div", {}, fbCards) : h("p.faint", {}, "No website feedback waiting."),
    h("h3", {}, "Group listings (reported first)"),
    // (the numbers come from the site's LISTING, src/lib/open-groups.ts, via /api/listings)
    ls && ls.rules ? h("p.faint", {}, "Study groups listed in the open groups directory. " + ls.rules.reviewAt + " different people reporting one in " + ls.rules.reviewDays + " days takes it out of the list until you decide, and so does a site's new listings passing " + ls.rules.siteNewPerDay + " in a day (one person can list " + ls.rules.newPerDay + " a day). Hide takes it out for good; Restore puts it back (a hidden one once the leader lists it again from the group's Settings); Dismiss clears the reports.") : null,
    !ls ? h("div.card", { style: "border-color:var(--warn)" }, "Couldn't load the group listings just now.") : lsCards.length ? h("div", {}, lsCards) : h("p.faint", {}, "No open groups yet."),
    h("h3", {}, "Reported chat messages"),
    h("p.faint", {}, "A member reported one message in a study group's chat. Members can mute or hide on their own devices; removing someone from a group isn't built yet (docs/group-member-removal-plan.md). If the group is listed, Hide above takes it out of the directory."),
    ls ? (mrCards.length ? h("div", {}, mrCards) : h("p.faint", {}, "No reported messages.")) : null);
}

/* ---------- Roadmap ---------- */
/** Which site's roadmap shows (Nov 10: Verses Across and Library Across each have their own). Remembered on this device. */
let rmSite = (() => { try { return localStorage.getItem("hub-rm-site") === "library" ? "library" : "verses"; } catch (e) { return "verses"; } })();
const rmUrl = (site) => "/api/roadmap" + (site === "library" ? "?site=library" : "");
async function showRoadmap(item) {
  if (item) return showRoadmapItem(item);
  const sections = await api(rmUrl(rmSite));
  const pick = (site, label) => h("button.btn.small", { type: "button", "aria-pressed": rmSite === site ? "true" : "false",
    style: rmSite === site ? "border-color:var(--accent);color:var(--accent);font-weight:600" : "",
    onclick: () => { rmSite = site; try { localStorage.setItem("hub-rm-site", site); } catch (e) {} go("roadmap"); } }, label);
  show(h("h2", {}, "Roadmap"),
    h("div.row", { role: "group", "aria-label": "Which site", style: "gap:6px;margin-bottom:6px" }, pick("verses", "Verses Across"), pick("library", "Library Across")),
    h("p.muted", {}, (rmSite === "library" ? "From ROADMAP-LIBRARY.md" : "From ROADMAP.md") + " (Claude keeps it up to date). 👍 what you'd like next, or tap to comment."),
    ...sections.flatMap((s) => [h("h3", {}, s.name), ...s.items.map((it) => h("div.card", {},
      h("div.row", {}, h("span.faint", {}, it.id), h("b.grow", { class: "tap", onclick: () => go("roadmap", it.id) }, it.title),
        h("button.btn.small", { type: "button", "aria-pressed": it.mine ? "true" : "false", style: it.mine ? "border-color:var(--accent);color:var(--accent)" : "", onclick: async (e) => {
          try { await post("/api/roadmap/" + it.id + "/vote", {}); go("roadmap"); } catch (err) { toast(err.message); }
        } }, "👍 " + (it.votes || 0)),
        h("button.btn.small", { type: "button", onclick: () => go("roadmap", it.id) }, "💬 " + (it.comments || 0))),
      it.status ? h("div.faint", { style: "margin-top:4px" }, it.status) : null,
      notesText(it.notes)))]));
}
/** A roadmap card's notes: the first lines, and a tap on the text (or "Show more") opens the rest; tap again to close. */
function notesText(notes) {
  const long = notes.length > 260;
  const short = long ? notes.slice(0, 260).replace(/\\s+\\S*$/, "") + "…" : notes;
  const text = h("span", {}, short);
  const more = long ? h("button.linkish", { type: "button", "aria-expanded": "false" }, "Show more") : null;
  const box = h("div.muted" + (long ? ".tap" : ""), { style: "margin-top:4px;font-size:14px" }, text, more ? " " : null, more);
  if (long) {
    const toggle = (e) => {
      if (String(window.getSelection() || "")) return; // choosing text to copy, not tapping
      e.stopPropagation();
      const open = more.getAttribute("aria-expanded") !== "true";
      text.textContent = open ? notes : short;
      more.textContent = open ? "Show less" : "Show more";
      more.setAttribute("aria-expanded", open ? "true" : "false");
      // closing a long note: keep the card in view
      if (!open) box.closest(".card")?.scrollIntoView({ block: "nearest" });
    };
    box.addEventListener("click", toggle);
  }
  return box;
}
async function showRoadmapItem(id) {
  // the item can be on either site's roadmap (ids are unique across both)
  let it = (await api(rmUrl(rmSite))).flatMap((s) => s.items).find((x) => x.id === id);
  if (!it) it = (await api(rmUrl(rmSite === "library" ? "verses" : "library"))).flatMap((s) => s.items).find((x) => x.id === id);
  const thread = h("div");
  const load = async () => { const cs = await api("/api/comments?thread=roadmap:" + id); thread.replaceChildren(...cs.map((c) => h("div.comment" + (c.author === "claude" ? ".claude" : ""), {}, h("div.who", {}, who(c.author) + " · " + when(c.created)), h("div.pre", {}, c.body)))); };
  const reply = h("textarea", { placeholder: "Your thoughts on this…", style: "min-height:80px" });
  show(h("button.back", { onclick: () => go("roadmap") }, "← Roadmap"),
    h("div.card", {}, h("div.faint", {}, id + (it && it.status ? " · " + it.status : "")), h("b", {}, it ? it.title : id), it ? h("div.pre.muted", { style: "margin-top:6px" }, it.notes) : null),
    h("h3", {}, "Comments"), thread, reply,
    h("button.btn.primary", { type: "button", style: "margin-top:8px", onclick: async () => {
      if (!reply.value.trim()) return;
      try { await post("/api/comments", { thread: "roadmap:" + id, body: reply.value }); reply.value = ""; await load(); } catch (e) { toast(e.message); }
    } }, "Send"));
  await load();
}

/* ---------- Shipped ---------- */
/** Monday of the week a date falls in, as "Week of Nov 3". */
function weekOf(iso) {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
const weekLabel = (d) => {
  const thisWeek = weekOf(new Date().toISOString()).getTime();
  const lastWeek = weekOf(new Date(thisWeek - 3 * DAY).toISOString()).getTime(); // (not 7 x 24 h: clocks change)
  return d.getTime() === thisWeek ? "This week" : d.getTime() === lastWeek ? "Last week" : "Week of " + d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
/** Release notes: what shipped, grouped by week (plain-words notes first, then the site's changes). */
function byWeek(items, dateOf, render) {
  const groups = new Map();
  for (const it of items) {
    const k = weekOf(dateOf(it)).getTime();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  return [...groups].sort((a, z) => z[0] - a[0]).map(([k, list]) =>
    h("details.card", { open: k === weekOf(new Date().toISOString()).getTime() || null },
      h("summary", { style: "cursor:pointer;font-weight:600" }, weekLabel(new Date(k)) + " · " + list.length),
      h("div", { style: "margin-top:6px" }, list.map(render))));
}
async function showShipped() {
  const [s, hl, au, dg] = await Promise.all([api("/api/shipped"), api("/api/health").catch(() => null), api("/api/audit").catch(() => null), api("/api/digest").catch(() => null)]);
  const label = { view: "Chapters read", play: "Read-alongs started", download: "Downloads" };
  const kindName = (k) => (Object.hasOwn(label, k) ? label[k] : k);
  show(h("h2", {}, "Shipped"),
    s.totals.length ? h("div.grid2", {}, s.totals.map((t) => h("div.card", {}, h("div.faint", {}, kindName(t.kind)), h("div.num", {}, Number(t.week || 0).toLocaleString()), h("div.faint", {}, "this week · " + Number(t.month || 0).toLocaleString() + " in 30 days")))) : null,
    dg ? h("details.card", {}, h("summary", { style: "cursor:pointer;font-weight:600" }, "Weekly summary (the last 7 days)"), h("div.pre", { style: "margin-top:6px" }, dg.text)) : null,
    s.tickets && s.tickets.length ? h("h3", {}, "Tickets shipped, by week") : null,
    s.tickets && s.tickets.length ? byWeek(s.tickets, (t) => t.at, (t) => h("div.comment", {},
      h("div.who", {}, when(t.at) + " · " + (t.status === "Done" ? "Resolved" : t.status)),
      h("a", { href: "#inbox/" + t.id }, num(t.id) + " " + t.title),
      t.url ? h("div", {}, h("a", { href: t.url, target: "_blank", rel: "noopener" }, "Try it →")) : null)) : null,
    s.notes.length ? h("h3", {}, "In plain words, by week") : null,
    byWeek(s.notes, (n) => n.created, (n) => h("div.comment", {}, h("div.pre", {}, n.text), n.url ? h("a", { href: n.url, target: "_blank", rel: "noopener" }, "See it →") : null)),
    h("h3", {}, "Changes to the site, by week"),
    byWeek(s.commits, (c) => c.date, (c) => h("div.comment", {}, h("div.who", {}, when(c.date)), h("div", {}, c.text))),
    hl ? healthBox(hl, kindName) : null,
    au ? auditBox(au) : null);
}

/* ---------- Site health (HB5) ---------- */
function healthBox(hl, kindName) {
  const checks = hl.checks;
  const last = checks[0];
  const week = checks.filter((c) => Date.now() - new Date(c.at) < 7 * DAY);
  const up = week.length ? Math.round((week.filter((c) => c.ok).length / week.length) * 1000) / 10 : null;
  const downs = checks.filter((c) => !c.ok).slice(0, 5);
  // the last 48 hourly checks, oldest first: green answered, red failed
  const recent = checks.slice(0, 48).reverse();
  const ticks = h("div.ticks", { role: "img", "aria-label": "Last " + recent.length + " hourly checks: " + recent.filter((c) => !c.ok).length + " failed" },
    recent.map((c) => h("i" + (c.ok ? "" : ".down"), { title: new Date(c.at).toLocaleString() + (c.ok ? " · OK · " + c.ms + " ms" : " · " + c.detail) })));
  // chapters read per week (8 weeks)
  const views = hl.weeks.filter((w) => w.kind === "view");
  const max = Math.max(1, ...views.map((w) => Number(w.n)));
  const chart = views.length ? h("div.card", {}, h("div", { style: "font-weight:600;margin-bottom:6px" }, kindName("view") + " per week"),
    views.map((w) => h("div.hbar", {}, h("span.faint", {}, new Date(w.week + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })),
      h("span.track", {}, h("i", { style: "width:" + Math.max(1, Math.round((Number(w.n) / max) * 100)) + "%" })), h("span.n", {}, Number(w.n).toLocaleString())))) : null;
  const fb = hl.feedback.length ? h("div.faint", { style: "margin-top:6px" }, "Website feedback: " + hl.feedback.map((f) => f.topic + " " + f.week + " this week (" + f.month + " in 30 days)").join(" · ")) : null;
  const check = ME.owner ? h("button.btn.small", { type: "button", onclick: async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await post("/api/check", {}); toast(r.ok ? "Site is up (" + r.ms + " ms)" : "Problem: " + r.detail); go("shipped"); } catch (err) { toast(err.message); }
  } }, "Check now") : null;
  return h("div", {}, h("h3", {}, "Site health"),
    h("div.card", {},
      h("div.row", {}, h("b.grow", {}, !last ? "No checks yet" : last.ok ? "✓ The site is up" : "✗ The site had a problem"), check),
      last ? h("div.faint", {}, "Checked " + when(last.at) + (last.ok ? " · slowest page " + last.ms + " ms" : " · " + last.detail)) : null,
      recent.length ? ticks : null,
      up != null ? h("div.faint", {}, up + "% of hourly checks OK in the last 7 days") : null,
      downs.length ? h("div.faint", { style: "margin-top:4px" }, "Last problems: " + downs.map((c) => new Date(c.at).toLocaleString() + " (" + c.detail + ")").join("; ")) : null,
      h("div.faint", { style: "margin-top:4px" }, "Every hour the hub opens " + hl.pages.join(", ") + " on versesacross.com.")),
    chart, fb);
}

/* ---------- Audit and backups (HB6) ---------- */
function auditBox(au) {
  const what = (w) => w.startsWith("report:") ? h("a", { href: "#inbox/" + w.slice(7) }, "Ticket " + num(w.slice(7))) : w.startsWith("approval:") ? "Clip approval" : w.startsWith("feedback:") ? "Website feedback " + w.slice(9) : w.startsWith("badge:") ? "Badge " + w.slice(6, 10) : w;
  const backupNow = ME.owner ? h("button.btn.small", { type: "button", onclick: async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await post("/api/backup", {}); toast("Backed up (" + Math.round(r.bytes / 1024) + " KB)"); go("shipped"); } catch (err) { toast(err.message); }
  } }, "Back up now") : null;
  return h("div", {}, h("h3", {}, "Who did what"),
    h("details.card", {}, h("summary", { class: "faint", style: "cursor:pointer" }, "Decisions and status changes: " + au.log.length + " most recent"),
      au.log.map((d) => h("div.comment", {}, h("div.who", {}, who(d.by) + " · " + new Date(d.at).toLocaleString()), h("div", {}, what(d.what), " → " + (d.decision === "Done" ? "Resolved" : d.decision) + (d.note ? ": " + d.note : ""))))),
    h("h3", {}, "Backups"),
    h("div.card", {},
      h("div.row", {}, h("span.grow.faint", {}, "Every Sunday the hub's database and the site's feedback and reading totals are saved to private storage (the newest 12 are kept)."), backupNow),
      au.backups.length ? h("div.faint", { style: "margin-top:6px" }, "Last: " + new Date(au.backups[0].at).toLocaleString() + " · " + Math.round(au.backups[0].size / 1024) + " KB · " + au.backups.length + " kept") : h("div.faint", { style: "margin-top:6px" }, "None yet; the first runs this Sunday.")));
}

/* ---------- Badges (Nov 26): Skylar or his brother give a person a signed badge ---------- */
async function showBadges() {
  if (!ME.approver) return show(h("p.muted", {}, "Only Skylar or his brother give badges."));
  const d = await api("/api/badges");
  const kinds = Object.entries(d.kinds || {});
  const badge = h("select", { "aria-label": "Badge" }, kinds.map(([id, label]) => h("option", { value: id }, label)));
  const name = h("input", { type: "text", maxlength: "40", autocomplete: "off", placeholder: "Their name, as it should show on the badge" });
  const note = h("input", { type: "text", maxlength: "500", placeholder: "Why (seen by the team, and Claude, in the hub's log)" });
  const result = h("div");
  const issue = h("button.btn.primary", { type: "button", style: "margin-top:10px", onclick: async () => {
    if (!name.value.trim()) return toast("Type the name for the badge");
    issue.disabled = true;
    try {
      const r = await post("/api/badges/issue", { badge: badge.value, name: name.value, note: note.value });
      const link = h("input", { type: "text", readonly: true, value: r.link, "aria-label": "Badge link", onfocus: (e) => e.currentTarget.select() });
      const copy = h("button.btn.small", { type: "button", onclick: async () => {
        try { await navigator.clipboard.writeText(r.link); toast("Link copied"); } catch { link.focus(); toast("Select the link and copy it"); }
      } }, "Copy link");
      const share = navigator.share ? h("button.btn.small", { type: "button", onclick: () => navigator.share({ url: r.link }).catch(() => {}) }, "Share…") : null;
      result.replaceChildren(h("div.card", { style: "border-color:var(--accent)" },
        h("b", {}, "Badge made. Send this link to " + name.value.trim() + ":"),
        h("div", { style: "margin-top:8px" }, link),
        h("div.row", { style: "margin-top:8px" }, copy, share),
        h("div.faint", { style: "margin-top:8px" }, "The link is shown only now (the hub doesn't keep it). Send it only to them: it holds the key that proves the badge is theirs. Lost it? Revoke this one below and give a new one.")));
      name.value = ""; note.value = "";
      loadList();
    } catch (e) { toast(e.message); }
    issue.disabled = false;
  } }, "Give badge");
  const list = h("div");
  const labelOfKind = (k) => (d.kinds && d.kinds[k]) || k;
  async function loadList() {
    const fresh = await api("/api/badges").catch(() => null);
    const rows = fresh ? fresh.list : d.list;
    list.replaceChildren(...(rows.length ? rows.map((b) => {
      const revoke = b.revoked ? null : h("button.btn.small", { type: "button", onclick: async (e) => {
        const btn = e.currentTarget;
        if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = "Tap again to revoke"; setTimeout(() => { btn.dataset.sure = ""; btn.textContent = "Revoke"; }, 4000); return; }
        btn.disabled = true;
        try { await post("/api/badges/" + b.id + "/revoke", {}); toast("Revoked"); loadList(); } catch (err) { toast(err.message); btn.disabled = false; }
      } }, "Revoke");
      return h("div.card", {},
        h("div.row", {}, h("b.grow", {}, labelOfKind(b.badge) + " · " + b.name), revoke),
        h("div.faint", {}, "Given by " + who(b.by) + " · " + when(b.at) + (b.revoked ? " · revoked " + when(b.revoked) + " by " + who(b.revoked_by) : "")),
        b.note ? h("div.pre.muted", { style: "margin-top:4px" }, b.note) : null);
    }) : [h("p.faint", {}, "None given yet.")]));
  }
  show(h("h2", {}, "Badges"),
    h("p.muted", {}, "A badge is a mark next to a person's name on Verses Across (in study groups and the study lab). It's signed, so nobody can make one up or change the name on it."),
    d.ready ? null : h("div.card", { style: "border-color:var(--warn)" }, "Badges aren't set up yet: the signing key (BADGE_SIGNING_KEY) isn't on the hub."),
    h("div.card", {},
      h("label", {}, "Badge"), badge,
      h("label", {}, "Name on the badge (at most 40 letters)"), name,
      h("label", {}, "Note (optional; seen by the team, and Claude, in the hub's log)"), note,
      issue),
    result,
    h("h3", {}, "Given so far"),
    list);
  loadList();
}

/* ---------- Analytics (Nov 28, my brother's ask): how many people use the site, bots left out ---------- */
async function showAnalytics() {
  if (!(ME.approver || ME.role === "claude")) return show(h("p.muted", {}, "Only Skylar or his brother see Analytics."));
  const d = await api("/api/analytics");
  const n = (x) => Number(x || 0).toLocaleString();
  const dayLabel = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
  const bars = (rows) => {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return rows.map((r) => h("div.hbar.an", {}, h("span.faint.an-name", { title: r.name }, r.name),
      h("span.track", {}, h("i", { style: "width:" + Math.max(1, Math.round((r.n / max) * 100)) + "%" })), h("span.n", {}, n(r.n))));
  };
  // the most-read works: the name the site's left list shows, its tradition or shelf; hover or tap for a line about it
  // and a link to it on the site (names come from the hub's work-names.json, made from the site's catalog)
  const workBars = (rows) => {
    const max = Math.max(1, ...rows.map((w) => w.n));
    return rows.map((w) => {
      const label = (w.name || w.work) + (w.group ? " · " + w.group : "");
      const pop = h("div.an-pop", { role: "note" }, w.blurb ? h("div", {}, w.blurb) : null,
        w.url ? h("a", { href: w.url, target: "_blank", rel: "noopener" }, "Open it on " + (w.url.indexOf("libraryacross") >= 0 ? "Library Across" : "Verses Across")) : h("span.faint", {}, "(id: " + w.work + ")"));
      const row = h("div.hbar.an.an-work", {},
        h("button.an-name", { type: "button", title: label + (w.blurb ? ": " + w.blurb : ""), "aria-expanded": "false", onclick: (e) => {
          const open = !row.classList.contains("open");
          row.parentNode.querySelectorAll(".an-work.open").forEach((x) => { x.classList.remove("open"); x.firstChild.setAttribute("aria-expanded", "false"); });
          row.classList.toggle("open", open);
          e.currentTarget.setAttribute("aria-expanded", String(open));
        } }, w.name || w.work, w.group ? h("span.faint", {}, "· " + w.group) : null),
        h("span.track", {}, h("i", { style: "width:" + Math.max(1, Math.round((w.n / max) * 100)) + "%" })), h("span.n", {}, n(w.n)), pop);
      return row;
    });
  };
  const tile = (title, big, small) => h("div.card.an-tile", {}, h("div.faint", {}, title), h("div.num", {}, big), small ? h("div.faint", {}, small) : null);

  // 1. Visitors: real people's browsers (Cloudflare Web Analytics)
  const v = d.visitors || {};
  let people;
  if (!v.ready) {
    people = h("div.card", { style: "border-color:var(--warn)" },
      v.why === "token" ? "Visitor numbers need a read-only Cloudflare token: Skylar can add it (steps in the hub README)."
      : v.why === "account" ? "Visitor numbers need the Cloudflare account ID too (CF_ACCOUNT_ID): steps in the hub README."
      : "Cloudflare didn't send visitor numbers just now" + (v.error ? " (" + v.error + ")" : "") + ". Try again in a few minutes.");
  } else {
    const wk = v.week.visits, prev = v.prevWeek.visits;
    // the percent and the sentence come from the same numbers: the change in visits, rounded once
    const pct = prev ? Math.round(((wk - prev) / prev) * 100) : null;
    const dir = pct == null ? (wk ? "new" : "none") : pct > 0 ? "up" : pct < 0 ? "down" : "same";
    const perDay = (x) => { const a = x / 7; return a < 10 ? String(Math.round(a * 10) / 10) : n(Math.round(a)); }; // one decimal under 10
    const change = dir === "new" ? "new this week" : dir === "none" ? "" : dir === "same" ? "same as the 7 days before (" + n(prev) + ")" : (dir === "up" ? "▲ " : "▼ ") + Math.abs(pct) + "% vs the 7 days before (" + n(prev) + ")";
    const summary = dir === "none" ? "No visits counted in the last two weeks."
      : "About " + perDay(wk) + " visits a day this week" + (dir === "up" ? ", up " + pct + "% from " + perDay(prev) : dir === "down" ? ", down " + Math.abs(pct) + "% from " + perDay(prev) : dir === "same" ? ", the same as the week before" : "") + ".";
    // the last 30 days (UTC), with the days nobody came as 0; the last 7 are the bright bars
    const byDay = Object.fromEntries((v.days || []).map((x) => [x.day, x]));
    const days = [];
    for (let i = 29; i >= 0; i--) { const iso = new Date(Date.now() - i * DAY).toISOString().slice(0, 10); days.push(byDay[iso] || { day: iso, visits: 0, pageviews: 0 }); }
    const max = Math.max(1, ...days.map((x) => x.visits));
    const dayText = (x) => dayLabel(x.day) + ": " + n(x.visits) + " visit" + (x.visits === 1 ? "" : "s") + ", " + n(x.pageviews) + " pageview" + (x.pageviews === 1 ? "" : "s");
    const picked = h("div.an-picked", { "aria-live": "polite" }, dayText(days[29]) + " (UTC day)");
    const chart = h("div", {},
      h("div.an-chart", { role: "group", "aria-label": "Visits per day, last 30 days" },
        days.map((x, i) => h("button.an-bar" + (i >= 23 ? ".wk" : ""), { type: "button", title: dayText(x), "aria-label": dayText(x), onclick: (e) => {
          picked.textContent = dayText(x) + " (UTC day)";
          e.currentTarget.parentNode.querySelectorAll(".an-bar").forEach((b) => b.classList.toggle("on", b === e.currentTarget));
        } }, h("i", { style: "height:" + (x.visits ? Math.max(4, Math.round((x.visits / max) * 100)) : 0) + "%" })))),
      h("div.an-axis.faint", {}, h("span", {}, dayLabel(days[0].day)), h("span", {}, "busiest day: " + n(max)), h("span", {}, "today")),
      picked);
    const totalDev = (v.devices || []).reduce((s, x) => s + x.visits, 0) || 1;
    people = h("div", {},
      h("div.card", {},
        h("div.faint", {}, "Visits in the last 7 days"),
        h("div.an-hero", {}, n(wk)),
        change ? h("div", { class: "an-change " + (pct == null || pct === 0 ? "" : pct > 0 ? "up" : "down") }, change) : null,
        h("p", { style: "margin:8px 0 4px" }, summary),
        chart,
        h("div.faint", {}, "Visits per day, last 30 days (UTC days; the bright bars are this week). Tap a bar to see its day.")),
      h("div.grid3", {},
        tile("Today", n(v.today.visits), n(v.today.pageviews) + " pageviews"),
        tile("7 days", n(v.week.visits), n(v.week.pageviews) + " pageviews"),
        tile("30 days", n(v.month.visits), n(v.month.pageviews) + " pageviews")),
      h("div.faint", { style: "margin:0 0 10px" }, "A visit is one stay on the site (one person can visit several times); a pageview is each page opened."),
      v.pages && v.pages.length ? h("div.card", {}, h("b", {}, "Most opened pages, 30 days"), bars(v.pages.map((p) => ({ name: p.name, n: p.pageviews })))) : null,
      v.countries && v.countries.length ? h("div.card", {}, h("b", {}, "Where visits come from, 30 days"), bars(v.countries.map((c) => ({ name: c.name, n: c.visits })))) : null,
      v.devices && v.devices.length ? h("div.card", {}, h("b", {}, "Devices, 30 days"),
        h("div.faint", { style: "margin-top:4px" }, v.devices.map((x) => x.name.charAt(0).toUpperCase() + x.name.slice(1) + " " + Math.round((x.visits / totalDev) * 100) + "%").join(" · "))) : null);
  }

  // 2. Reading (the site's own anonymous totals)
  const r = d.reading || {};
  const pair = (x) => n(x && x.week) + " · " + n(x && x.month);
  const reading = !r.ready ? h("div.card", { style: "border-color:var(--warn)" }, "Couldn't load the reading totals just now. Try again in a few minutes.") : h("div", {},
    h("div.grid2", {},
      tile("Chapters opened", pair(r.chapters), "7 days · 30 days"),
      tile("Read-along plays", pair(r.plays), "7 days · 30 days"),
      tile("Offline downloads", pair(r.downloads), "7 days · 30 days"),
      tile("Articles opened", pair(r.articles), "7 days · 30 days")),
    h("div.faint", { style: "margin:0 0 10px" }, "Chapters opened: each chapter page someone opened. Read-along plays: each time read-aloud was started. Offline downloads: works saved to a phone for reading offline."),
    r.topWorks && r.topWorks.length ? h("div.card", {}, h("b", {}, "Most read, 30 days (chapters opened)"), workBars(r.topWorks),
      new Date(Date.now() - 29 * DAY).toISOString().slice(0, 10) < d.botsSkippedSince
        ? h("div.faint", { style: "margin-top:6px" }, "Totals before " + dayLabel(d.botsSkippedSince) + " include some crawler reads, so these run high until late December.") : null) : null,
    r.topArticles && r.topArticles.length ? h("div.card", {}, h("b", {}, "Most opened articles, 30 days"), bars(r.topArticles.map((a) => ({ name: a.slug, n: a.n })))) : null);

  // 3. Study groups (counted from the storage list only; what's inside is encrypted and never read)
  const g = d.groups || {};
  const groupsBox = g.ready
    ? h("div", {}, h("div.grid2", {},
        tile("Study groups", n(g.groups), n(g.members) + " member" + (g.members === 1 ? "" : "s")),
        tile("Active groups", n(g.active7) + " · " + n(g.active30), "7 days · 30 days")),
      h("div.faint", { style: "margin:0 0 10px" }, "Active means someone joined, changed the group, or chatted. Counted from the storage list only: what's inside is encrypted and never opened." + (g.complete ? "" : " (Counting stopped at 30,000 entries.)")))
    : g.error === "no SYNC binding" ? h("div.card.faint", {}, "Study group counts aren't available here yet (the hub needs the site's sync storage).")
    : h("div.card", { style: "border-color:var(--warn)" }, "Couldn't load the study group counts just now. Try again in a few minutes.");

  // open groups (the directory, Social phase 1): listed per site, from the site's database
  const og = d.openGroups || {};
  const openBox = og.ready
    ? h("div.grid2", {},
        tile("Open groups, Verses Across", n(og.scriptures.open), og.scriptures.review ? n(og.scriptures.review) + " under review" : "in the directory"),
        tile("Open groups, Library Across", n(og.library.open), og.library.review ? n(og.library.review) + " under review" : "in the directory"))
    : h("div.card", { style: "border-color:var(--warn)" }, "Couldn't load the open groups count just now.");

  const fb = d.feedback || {};
  // the last 30 days of real feedback (approvers and Claude only, like this tab); decisions stay on the Approvals tab.
  // The message is what a visitor typed: h() makes it a text node, never HTML.
  const FB_STATUS = { new: "New", sheet: "In the sheet", go: "Go", no: "No", ignored: "Ignored" };
  const fbList = h("div.card", {}, h("p.faint", {}, "Loading the messages…"));
  const fbRow = (f) => h("div.an-fb", {},
    h("div.row", {}, h("b", {}, FB_STATUS[f.status] || f.status), h("span.faint.grow", {}, new Date(f.received).toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " · " + f.topic + " · " + (f.page || "no page"))),
    h("div.pre", { style: "margin-top:4px" }, f.message));
  const loadFb = async (offset) => {
    try {
      const page = await api("/api/analytics/feedback?offset=" + offset);
      if (!offset) fbList.replaceChildren();
      fbList.querySelectorAll(".an-more").forEach((b) => b.remove());
      if (!page.items.length && !offset) fbList.append(h("p.faint", {}, "No messages in the last 30 days."));
      fbList.append(...page.items.map(fbRow));
      if (page.more) fbList.append(h("button.btn.small.an-more", { type: "button", style: "margin-top:8px", onclick: (e) => { e.currentTarget.disabled = true; loadFb(page.next); } }, "Show more"));
    } catch (e) { if (!offset) fbList.replaceChildren(h("p.faint", {}, "Couldn't load the messages just now (" + e.message + ").")); else toast(e.message); }
  };
  loadFb(0);
  show(h("h2", {}, "Analytics"),
    h("h3", {}, "People visiting"), people,
    h("h3", {}, "Reading"), reading,
    h("h3", {}, "Study groups"), groupsBox, openBox,
    h("h3", {}, "Website feedback"),
    !fb.ready ? h("div.card", { style: "border-color:var(--warn)" }, "Couldn't load the feedback count just now. Try again in a few minutes.") : h("div.card", {}, n(fb.month) + " message" + (fb.month === 1 ? "" : "s") + " in the last 30 days" + (fb.spam ? " (and " + n(fb.spam) + " spam caught)" : "") + "."),
    h("p.faint", {}, "Newest first, spam left out. Go / No decisions are on the ", h("a", { href: "#approvals" }, "Approvals tab"), "."),
    fbList,
    h("h3", {}, "About bots"),
    h("p.faint", {}, "Visitor numbers come from Cloudflare's beacon, a small script that runs in the visitor's browser; most bots and scrapers never run it. Reading counts skip known crawlers since " + dayLabel(d.botsSkippedSince) + ", and Meta's AI crawler is blocked since then too. Earlier days are noisier."),
    h("p.faint", {}, "Totals only: no IPs and nothing about any one person. Updated " + when(d.at) + "; refreshed every " + Math.round(d.cachedFor / 60) + " minutes."));
}

/* ---------- start ---------- */
(async () => {
  try { ME = await api("/api/me"); } catch { show(h("p", {}, "Not signed in.")); return; }
  $("#who").textContent = ME.name + (isTester() ? " · tester" : "");
  // a tester's tabs: Report, their tickets, Test & chat
  if (isTester()) for (const t of ["approvals", "roadmap", "shipped"]) { $('nav.tabs [data-tab="' + t + '"]').remove(); delete TABS[t]; }
  // Badges: only Skylar and his brother (never Claude or a tester)
  if (!ME.approver) { $('nav.tabs [data-tab="badges"]').remove(); delete TABS.badges; }
  // Analytics (Nov 28): Skylar and his brother (Claude may read it with its token); never a tester
  if (!(ME.approver || ME.role === "claude")) { $('nav.tabs [data-tab="analytics"]').remove(); delete TABS.analytics; }
  const tabCount = document.querySelectorAll("nav.tabs button").length;
  document.querySelector("nav.tabs").style.setProperty("--tabs", tabCount);
  if (tabCount >= 8) document.querySelector("nav.tabs").classList.add("many"); // 8 labels on a phone: a little smaller
  api("/api/reports").then((list) => { if (!lastList) updateTicketsBadge(list); }).catch(() => {});
  // the Approvals badge: clips waiting, plus group listings reported or under review
  if (!isTester()) Promise.all([api("/api/approvals"), api("/api/listings").catch(() => null)]).then(([a, ls]) => { const n = a.filter((x) => x.status === "Waiting").length + (ls ? ls.waiting : 0); const b = $("#apBadge"); if (n) { b.textContent = n; b.classList.remove("hidden"); } }).catch(() => {});
  const chatBadge = () => api("/api/comments?thread=chat:team").then((m) => { if (!(here.tab === "test" && here.arg === "chat")) updateChatBadge(m); }).catch(() => {});
  chatBadge();
  setInterval(() => { if (!document.hidden) chatBadge(); }, 60000);
  const [tab, arg] = location.hash.slice(1).split("/");
  go(Object.hasOwn(TABS, tab) ? tab : "report", arg);
})();
</script>
</body>
</html>`;
