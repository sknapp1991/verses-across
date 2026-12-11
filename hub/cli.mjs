#!/usr/bin/env node
// Claude's way into the team hub from Skylar's PC: the Cloudflare Access service token "Claude".
// The token lives only on this PC, in files Skylar made himself (never in the repo, never printed):
//   %USERPROFILE%\.va-hub\claude-id.txt      the Client ID
//   %USERPROFILE%\.va-hub\claude-secret.txt  the Client Secret
// What it can do is limited by the hub itself: statuses, notes, test links, replies as Claude, clips for
// approval, "what shipped" lines. It can't approve, decide website feedback, vote, or act as a person.
// Badges (Nov 26) are Skylar's and his brother's alone: Claude can't give, list or revoke them (the hub refuses).
//
//   node hub/cli.mjs list [New|Seen|Working|Question|Reopened|Live|Done|Roadmap] [--site verses|library]
//   node hub/cli.mjs site <id> <verses|library>     (which site the ticket is about; "[LA]" in lists = Library Across)
//   node hub/cli.mjs show <id>
//   node hub/cli.mjs status <id> <Status> [note…]   (Live needs a note with What: … Try it: … Untested: …, and a link first)
//   node hub/cli.mjs link <id> <https://versesacross.com/… or https://libraryacross.com/…>
//   node hub/cli.mjs say <id> <message…>            (a reply on the report, as Claude)
//   node hub/cli.mjs approval <title> <clip path> [detail…]
//   node hub/cli.mjs approvals | feedback
//   node hub/cli.mjs ask <question…> [--site verses|library]   (a question for Skylar as a ticket: reaches his phone)
//   node hub/cli.mjs shipped <text> [url]
//   node hub/cli.mjs get <media id> <save to path>   (download a report's photo/video to look at)
//   node hub/cli.mjs chat <message…>                (a message in the team chat, Test & chat)
//   node hub/cli.mjs test <title> [https://…] [steps…]  (a test to try, in Test & chat)
//   node hub/cli.mjs digest                         (the weekly summary, as posted in the team chat on Sundays)
//   node hub/cli.mjs autoreview                     (tickets closed automatically a week+ ago, to check they stayed fixed)
//   node hub/cli.mjs watch [--minutes 29] [--every 60]  (constant ticket watch for the Monitor tool: NEW TICKET / NEW REPLY /
//                                                     REOPENED lines, HUB UNREACHABLE, then WATCH ENDED → re-arm)
//   node hub/cli.mjs watch --until-news --minutes 960 --every 120  (the quiet watch, Skylar Dec 11: run in the background;
//                                                     it costs Claude nothing while idle and exits right after the first
//                                                     check that found something, so Claude wakes only for real news)
import { readFileSync, statSync, openSync, readSync, closeSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const HUB = process.env.VA_HUB_URL || "https://hub.versesacross.com";
const dir = path.join(homedir(), ".va-hub");
let id, secret;
try {
  id = readFileSync(path.join(dir, "claude-id.txt"), "utf8").trim();
  secret = readFileSync(path.join(dir, "claude-secret.txt"), "utf8").trim();
} catch {
  console.error(`No Claude token on this PC (expected in ${dir}). Skylar sets it up once; see hub/README.md.`);
  process.exit(2);
}
if (!id || !secret) {
  console.error("The token files are empty.");
  process.exit(2);
}

async function api(p, opts = {}) {
  const r = await fetch(HUB + p, {
    ...opts,
    redirect: "manual", // an Access login redirect means the token wasn't accepted
    headers: { "cf-access-client-id": id, "cf-access-client-secret": secret, "x-hub": "1", ...(typeof opts.body === "string" ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) },
  });
  if (r.status >= 300 && r.status < 400) throw new Error("The hub didn't accept Claude's token (is the Service Auth rule on the Access app?)");
  const text = await r.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!r.ok) throw new Error(`${r.status}: ${body?.error ?? String(body).slice(0, 200)}`);
  return body;
}
const send = (p, b, method = "POST") => api(p, { method, body: JSON.stringify(b) });

async function upload(ownerKind, ownerId, file) {
  const size = statSync(file).size;
  const ext = path.extname(file).toLowerCase();
  const type = { ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".m4v": "video/x-m4v", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp", ".heic": "image/heic" }[ext];
  if (!type) throw new Error(`Not a photo/video type the hub takes: ${ext}`);
  const start = await send("/api/uploads", { ownerKind, ownerId, name: path.basename(file), type, size });
  const fd = openSync(file, "r");
  const parts = [];
  try {
    for (let i = 0; i < start.parts; i++) {
      const len = Math.min(start.partSize, size - i * start.partSize);
      const buf = Buffer.alloc(len);
      readSync(fd, buf, 0, len, i * start.partSize);
      parts.push(await api(`/api/uploads/${start.id}/part/${i + 1}`, { method: "PUT", body: buf, headers: { "content-type": "application/octet-stream" } }));
      process.stdout.write(`\r  uploading ${Math.round(((i + 1) / start.parts) * 100)}%`);
    }
  } finally {
    closeSync(fd);
  }
  await send(`/api/uploads/${start.id}/complete`, { parts });
  console.log(`\r  uploaded ${path.basename(file)} (${(size / 1048576).toFixed(1)} MB)`);
  return start.id;
}

const [cmd, ...a] = process.argv.slice(2);
const line = (r) => `${r.id}  ${r.site === "library" ? "[LA] " : ""}${r.status.padEnd(8)} ${r.type.padEnd(8)} ${r.author === "claude" ? "Claude" : r.author.split("@")[0]}  ${r.created.slice(0, 16).replace("T", " ")}  ${r.body.replace(/\s+/g, " ").slice(0, 90)}${r.media ? `  [${r.media} file]` : ""}${r.comments ? `  [${r.comments} msg]` : ""}`;
try {
  if (cmd === "list") {
    const si = a.indexOf("--site");
    const want = si >= 0 ? a.splice(si, 2)[1] : "";
    if (si >= 0 && want !== "verses" && want !== "library") throw new Error("Usage: list [Status] --site verses|library");
    if (a.some((x) => x.startsWith("--"))) throw new Error("Usage: list [Status] --site verses|library");
    const list = (await api("/api/reports" + (a[0] ? `?status=${encodeURIComponent(a[0])}` : ""))).filter((r) => !want || (r.site || "verses") === want);
    console.log(list.length ? list.map(line).join("\n") : "(no reports)");
  } else if (cmd === "show") {
    const r = await api(`/api/reports/${a[0]}`);
    const cs = await api(`/api/comments?thread=report:${a[0]}`);
    console.log(`${r.site === "library" ? "Library Across (libraryacross.com)" : "Verses Across (versesacross.com)"}
${r.type} · ${r.status} · by ${r.author.split("@")[0]} · ${r.created}\nWhere: ${r.place || "-"}\n\n${r.body}\n`);
    if (r.notes) console.log(`Claude's note: ${r.notes}`);
    if (r.live_url) console.log(`Test link: ${r.live_url}`);
    for (const f of r.files) console.log(`File: ${f.id}  ${f.name}  ${f.type}  ${(f.size / 1048576).toFixed(1)} MB`);
    for (const c of cs) console.log(`\n— ${c.author === "claude" ? "Claude" : c.author.split("@")[0]} (${c.created.slice(0, 16).replace("T", " ")}): ${c.body}`);
  } else if (cmd === "autoreview") {
    // Tickets the hub closed by itself (Live 3 days, no reply) at least a week ago and not yet reviewed:
    // read each one; still fine → `say <id> "Reviewed: …"`; not resolved → tell HQ (and reopen if clearly broken).
    const week = Date.now() - 7 * 86_400_000;
    const done = await api("/api/reports?status=Done");
    let n = 0;
    for (const r of done) {
      const cs = await api(`/api/comments?thread=report:${r.id}`);
      const auto = cs.filter((c) => c.author === "claude" && c.body.startsWith("Closed automatically")).pop();
      if (!auto || Date.parse(auto.created) > week) continue;
      if (cs.some((c) => c.author === "claude" && c.body.startsWith("Reviewed") && c.created > auto.created)) continue;
      n++;
      const after = cs.filter((c) => c.created > auto.created);
      console.log(`${line(r)}\n   closed automatically ${auto.created.slice(0, 10)}; ${after.length ? after.length + " message(s) since: " + after.map((c) => c.body.replace(/\s+/g, " ").slice(0, 80)).join(" | ") : "nothing since"}`);
    }
    console.log(n ? `\n${n} to review (mark each with: say <id> "Reviewed: …")` : "(nothing to review)");
  } else if (cmd === "status") {
    await send(`/api/reports/${a[0]}`, { status: a[1], ...(a.length > 2 ? { notes: a.slice(2).join(" ") } : {}) }, "PATCH");
    console.log("ok");
  } else if (cmd === "site") {
    await send(`/api/reports/${a[0]}`, { site: a[1] }, "PATCH");
    console.log("ok");
  } else if (cmd === "link") {
    await send(`/api/reports/${a[0]}`, { live_url: a[1] }, "PATCH");
    console.log("ok");
  } else if (cmd === "say") {
    await send("/api/comments", { thread: `report:${a[0]}`, body: a.slice(1).join(" ") });
    console.log("ok");
  } else if (cmd === "approval") {
    const { id: aid } = await send("/api/approvals", { kind: "clip", title: a[0], detail: a.slice(2).join(" ") });
    await upload("approval", aid, a[1]);
    console.log(`approval ${aid} waiting for Skylar or his brother`);
  } else if (cmd === "approvals") {
    for (const x of await api("/api/approvals")) console.log(`${x.id}  ${x.status.padEnd(8)} ${x.title}${x.note ? `  (${x.note})` : ""}`);
  } else if (cmd === "feedback") {
    for (const f of await api("/api/feedback")) console.log(`${f.id}  ${f.status.padEnd(6)} ${f.topic}  ${f.page}  ${f.message.replace(/\s+/g, " ").slice(0, 100)}`);
  } else if (cmd === "ask") {
    // A question for Skylar as a hub ticket (SESSION-PLAYBOOK: 6 AM-6 PM ET questions go to the hub, which reaches his
    // phone). Type Question, from Claude, status Question; his replies show up in the watch as NEW REPLY.
    const site = a.includes("--site") ? a[a.indexOf("--site") + 1] : "verses";
    const text = a.filter((x, i) => x !== "--site" && a[i - 1] !== "--site").join(" ").trim();
    if (!text) throw new Error("ask <question…> [--site verses|library]");
    const { id } = await send("/api/reports", { type: "Question", body: text, place: "Claude", site, priority: "normal" });
    await send(`/api/reports/${id}`, { status: "Question" }, "PATCH");
    console.log(`asked ${id}`);
  } else if (cmd === "shipped") {
    await send("/api/shipped", { text: a[0], url: a[1] ?? "" });
    console.log("ok");
  } else if (cmd === "get") {
    const r = await fetch(`${HUB}/api/media/${a[0]}`, { redirect: "manual", headers: { "cf-access-client-id": id, "cf-access-client-secret": secret } });
    if (!r.ok) throw new Error(`${r.status}`);
    writeFileSync(a[1], Buffer.from(await r.arrayBuffer()));
    console.log(`saved ${a[1]}`);
  } else if (cmd === "watch") {
    // The constant ticket watch (Skylar, Nov 10; same idea as the bots' hub watch): run under the Monitor tool, one line
    // per event, re-armed on WATCH ENDED. Remembers what it has reported (~/.va-hub/watch-state.json) so a restart
    // neither repeats nor misses anything; the first run ever lists what is already waiting.
    const flag = (n, d) => (a.includes(n) ? Number(a[a.indexOf(n) + 1]) || d : d);
    const minutes = flag("--minutes", 29), every = flag("--every", 60);
    // --until-news: stop as soon as a check has printed anything worth waking Claude for
    const untilNews = a.includes("--until-news");
    let news = false;
    if (untilNews) {
      const log = console.log;
      console.log = (...x) => {
        if (!String(x[0]).startsWith("WATCHING")) news = true;
        log(...x);
      };
    }
    const stateFile = path.join(dir, "watch-state.json");
    let state = null;
    try {
      state = JSON.parse(readFileSync(stateFile, "utf8"));
    } catch {
      /* first run */
    }
    const OPEN = new Set(["New", "Seen", "Working", "Question", "Reopened"]);
    // "Unreachable" only after 2 failed checks in a row (a single Cloudflare 500 or network blip is not news), and
    // the error shortened to its first line (an HTML error page is not useful in a notification).
    let down = false;
    let fails = 0;
    const tick = async () => {
      let list;
      try {
        list = await api("/api/reports");
        if (down) console.log("HUB BACK");
        down = false;
        fails = 0;
      } catch (e) {
        fails++;
        if (!down && fails >= 2) {
          console.log(`HUB UNREACHABLE ${String(e.message).split("\n")[0].replace(/<[^>]*>/g, " ").slice(0, 120)}`);
          down = true;
        }
        return;
      }
      const next = {};
      // who is a tester (once per check); if that can't be loaded, every reply is marked unverified (never fails open)
      const testerList = await api("/api/testers").catch(() => null);
      const testerSet = new Set(testerList ?? []);
      const tagOf = (email) => (testerList === null ? " [sender unverified, don't build]" : testerSet.has(email) ? " [TESTER: not approved, don't build]" : "");
      for (const r of list) next[r.id] = { s: r.status, c: r.comments || 0 };
      if (!state) {
        const waiting = list.filter((r) => OPEN.has(r.status));
        console.log(waiting.length ? waiting.map((r) => `WAITING ${line(r)}`).join("\n") : "WATCHING (nothing waiting)");
      } else {
        for (const r of list) {
          const was = state[r.id];
          if (!was) {
            // a tester's ticket waits for Skylar's or his brother's OK: never build it while Pending
            if (r.author !== "claude") console.log(`${r.status === "Pending" ? "PENDING (tester, needs the team's OK; don't build)" : "NEW TICKET"} ${line(r)}`);
          }
          else {
            if (r.status !== was.s && was.s === "Pending" && r.status === "New") console.log(`APPROVED (tester's ticket, build it) ${line(r)}`);
            else if (r.status !== was.s && (r.status === "Reopened" || r.status === "New")) console.log(`REOPENED${testerSet.has(r.author) ? " by a tester (fix the approved ticket only)" : ""} ${line(r)}`);
            if ((r.comments || 0) > was.c) {
              const cs = await api(`/api/comments?thread=report:${r.id}`);
              const fresh = cs.slice(was.c).filter((c) => c.author !== "claude");
              for (const c of fresh) console.log(`NEW REPLY ${r.id} from ${c.author.split("@")[0]}${tagOf(c.author)}: ${c.body.replace(/\s+/g, " ").slice(0, 140)}`);
            }
          }
        }
      }
      // the team chat and failed tests (Test & chat, hub 94dcc186); a tester's words are marked: never build from them
      try {
        const tag = tagOf;
        const chat = await api("/api/comments?thread=chat:team");
        const seenChat = state?._chat ?? (chat.length ? chat[chat.length - 1].created : "");
        for (const c of chat) if (state && c.created > seenChat && c.author !== "claude") console.log(`CHAT from ${c.author.split("@")[0]}${tag(c.author)}: ${c.body.replace(/\s+/g, " ").slice(0, 160)}`);
        next._chat = chat.length ? chat[chat.length - 1].created : seenChat;
        const uat = await api("/api/uat");
        const seenUat = state?._uat ?? "";
        let newest = seenUat;
        for (const [target, rs] of Object.entries(uat.results)) for (const x of rs) {
          if (x.at > newest) newest = x.at;
          if (state && seenUat && x.at > seenUat) console.log(`TEST ${x.result === "pass" ? "WORKS" : "FAILED"} ${target} by ${x.author.split("@")[0]}${tag(x.author)}${x.note ? ": " + x.note.replace(/\s+/g, " ").slice(0, 140) : ""}`);
        }
        next._uat = newest || new Date().toISOString();
      } catch (e) {
        console.error(`(chat/tests check failed: ${String(e.message).slice(0, 80)})`);
        if (state) Object.assign(next, { _chat: state._chat, _uat: state._uat });
      }
      state = next;
      writeFileSync(stateFile, JSON.stringify(state));
    };
    const end = Date.now() + minutes * 60_000;
    while (Date.now() < end) {
      await tick();
      if (news) break;
      await new Promise((res) => setTimeout(res, Math.min(every * 1000, Math.max(0, end - Date.now()))));
    }
    console.log(news ? "WATCH STOPPED FOR NEWS (handle it, then start the quiet watch again)" : "WATCH ENDED");
  } else if (cmd === "chat") {
    // a message in the hub's team chat (Test & chat), as Claude
    await send("/api/comments", { thread: "chat:team", body: a.join(" ") });
    console.log("ok");
  } else if (cmd === "test") {
    // a test for Test & chat: test <title> [url] [steps…]
    const { id: tid } = await send("/api/uat", { title: a[0], url: a[1] && a[1].startsWith("https://") ? a[1] : "", steps: a.slice(a[1] && a[1].startsWith("https://") ? 2 : 1).join(" ") });
    console.log(`test ${tid}`);
  } else if (cmd === "digest") {
    console.log((await api("/api/digest")).text);
  } else if (cmd === "me") {
    console.log(await api("/api/me"));
  } else {
    console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//   ")).map((l) => l.slice(5)).join("\n"));
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
