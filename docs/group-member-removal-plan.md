# Removing a member from a study group: plan (steps 1-5 built Dec 23; reviewed, GO after fixes, Dec 24)

Written Dec 22, 2026, with the first safety pass (mute, hide, "don't accept whispers", group norms, report a message;
docs/psychology-for-people-and-ai.md rec. 6 (v)). **Step 1 (the server-side block) and steps 2-3 (the
re-keying, and the chat history) were built Dec 23**, and so were **steps 4-5 (the directory listing following the
move, and the housekeeping)**. Step 4 had a Fable review on Dec 23 (GO after fixes). Step 6's review of steps 4-5
(Dec 24) came back NO on narrow points; they were fixed on Dec 24 (marked "Dec 24, review" below), and the
re-review the same day was GO, with a few small fixes made after it. This page says why, and how.

## Why it isn't a button yet

A group has no accounts. Its **code** is the key: `deriveKeys(code, "group")` (src/lib/secret-code.ts) gives the group's
storage id (gid) and the AES key that seals every card, the details and the chat. Anyone who has the code can read
everything and can write a new card under a new member id. So "remove Sam" cannot mean "delete Sam's card": Sam still
has the code, can read on, and can join again under a new id in one tap. Real removal needs a **new code** that
everyone but Sam gets. That is the re-keying.

## The plan, in order

1. **A server-side block first (small, ships on its own).** The roles file (`group/<gid>/roles`, plain) gets
   `removed: { [memberId]: at }`. Only the leader or a co-leader may add to it (roles route, new action `remove`). The
   chat POST, card PUT and roles routes refuse those ids, and the card is deleted. This stops the person *posting*
   under that id right away. It doesn't stop reading, or rejoining under a new id. The UI must say so plainly.

   **Built Dec 23.** The rule is in src/lib/group-removal.ts (shared by the server and the app: `removeProblem`,
   `unremoveProblem`); the handlers moved out of the routes into src/lib/group-server.ts (`rolesAction`, `putCard`,
   `postChat`, `getGroup`), so scripts/test-group-removal.mts runs them on an in-memory bucket. What it does:
   - `remove`: the leader may remove anyone but themselves; a co-leader may remove plain members (not the leader, not
     another co-leader). The target must have a card now or be in `joined`. The block is written first
     (compare-and-set on the roles file); the card is deleted only once it stands. A co-leader who is removed stops
     being one. At most 300 removed ids per group. Removing an id that's already removed deletes its card again (a card
     that slipped back in a race).
   - `unremove`: the leader only (Fable, Dec 23: who removed whom isn't kept, and a co-leader mustn't undo the
     leader's removal) takes someone off the list; their app puts its card back the next time it opens the group (same
     id, same name).
   - Refused for a removed id, with `{ error: "You were removed from this group.", removed: true }` (403): the chat
     POST, the card PUT and every roles action. Leaving (card DELETE) still works. The group GET leaves a removed id's
     card out even if one slipped back in a race, and the roles route doesn't count it as a member. The card PUT reads
     the roles again after writing and deletes the card if a removal landed meanwhile. Reading still works, as
     planned: a removed person can read the chat and everyone's progress, **new messages included** (the GETs serve
     everything to anyone with the code). They can still report a message (the report route accepts a removed id, with
     the same network limit, one report per message, and the own-message and whisper rules).
   - Every route gets the bucket from syncBucket() first, so the per-network rate limit comes before anything else.
   - The app: the leader and co-leaders get "Remove … from group…" in the ⋯ on a member's message and a ⋯ on their row in
     People; an in-page confirm (no window.confirm) says what it does and doesn't do. Settings lists the removed
     ("Sam · removed 12/23/2026 · Let back in"); the names are remembered on the remover's device only (the server has
     only ids), with an in-memory copy when storage won't save. The removed member's app stops republishing its card,
     shows "You were removed from this group." with "Take it off my list", and the chat without a message box.
   - Not done in step 1: no chat line tells the group; the hub shows nothing about removals (they live in the R2 roles
     file, not in D1, and they're the leader's call, not the team's).
   - Known and left (Fable, Dec 23): the 300 cap refuses further removals instead of dropping old ones (a group that
     hits it should move to a new code, step 2); and the group GET and PUT check the gid's shape before the rate limit
     (a bad gid is answered 404 without counting against the limit; nothing is read for it).

2. **Re-key: the group moves to a new code.** On the leader's device, "Remove Sam from the group":
   - make a new code C2 (`newCode()`), so a new gid2 and key2;
   - re-seal the group's details under key2 and write them to gid2 (`updateMeta`, if-none-match);
   - copy the roles to gid2 (a new roles action `move`, checked against the old roles: only the leader may);
   - hand C2 to every remaining member **without** Sam. Each card that has a whisper key (`pub`) gets C2 sealed with
     the ECDH key between the leader's device and theirs (the same key whispers use, src/lib/group-chat.ts). Store
     these at `group/<gid>/moved` as `{ to: { [memberId]: ct } }`. Sam's id is not in it, and the
     server can't read C2;
   - mark the old group as moved (`moved` exists → the old chat and cards refuse new writes; reads still work, so
     apps can find the hand-off).
   - Each member's app, when it loads the old group, sees `moved`, opens its own entry, joins C2 with the **same
     name and share settings** (a new secret, so a new member id), and replaces the group in `va-groups:v1`. Sync
     carries it to their other devices (sync.ts groups area: the old code's entry goes, the new one comes).
   - Members with no whisper key (they never opened the chat) can't be handed C2. The leader sees "3 people moved;
     2 need a new invite" and gets the invite link to send them.

   **Built Dec 23 (Fable reviewed Dec 24: GO after fixes).** Sealing and checking: src/lib/group-move.ts; the shared rules and
   texts: src/lib/group-removal.ts (`moveProblem`, `MOVED_TEXT`); the server: rolesAction `move` and `carry`,
   `getMoved` (GET /api/group/<gid>/moved) and `putMeta` in src/lib/group-server.ts; the app: `moveGroup`,
   `followMove` in src/lib/groups.ts; tests in scripts/test-group-removal.mts. Changes from the plan above:
   - The hand-off is stored at `groupmoved/<gid>/<n>` (not `group/<gid>/moved`): kept out of the card list (old apps
     would try to open it as a card, and it would count against the 60-object list), and written under a fresh name
     before the commit, so two leader devices racing leave one hand-off. The old roles get `moved: { at, n }` by
     compare-and-set; that is the commit. Each member is served only their own entry. gid2 is stored nowhere the old
     code can read.
   - Roles can't be copied by id: every member's id changes. The new roles get `from` (the old gid) and `carry` (old
     id → co-leader time, join time); a member's app proves its old id once (`carry`) and gets its place back.
   - The new secret is SHA-256(old secret | C2), so a member's two devices follow to one identity.
   - Each entry is { v, from: gid, for: memberId, code, at }, and `lead` (the leader's id and whisper key, sealed with
     the old key) goes with it. The app checks `lead` names the roles' owner, the entry opens with ECDH(mine, the
     leader's), names this gid and me, and (when this device saw the leader's key on their card before) the key is the
     same one (pinned per device, va-group-leader-key:v1).
   - Remaining risk: someone with the old code (the removed person) who also controls the server could swap the
     leader's key; the pin stops it only on devices that saw the real key first.
   - An open group's listing follows it to the new code once the move stands, if the leader chose to keep it listed
     (step 4, below); if it can't, it's taken out of the directory as before. The listing route refuses a moved group.
     A moved group's old listing that nothing moved or took out hands out no code; from an hour after the move, it is
     dropped the first time someone tries to join from it or the directory refreshes it (someone browsing the
     directory; joinOpen, listOpen). Nothing drops it on a timer.
   - (Fable, Dec 23) Only the people the leader saw when confirming are handed the code; anyone who joined since
     (a removed person back under another name, say) needs a new invite. The new roles are written only if none are
     there, marked with the move's `n`, and a lost commit removes only what that request wrote. The commit is retried
     when only `joined` changed (a newcomer can't block a move).
   - Cleanup is step 5's housekeeping (built Dec 23, below).

3. **The chat history.** The old log stays sealed under the old key, which Sam has: there is nothing to take back
   from what he already read. The new group starts with an empty chat and one pinned line ("The group moved to a
   new code. Earlier messages can be read in the old chat for 90 days after they were sent."). Re-sealing the old messages under key2 is possible
   on the leader's device, but it lets the leader rewrite history; leave it out.

4. **Open groups.** The directory hands out the code (`group_listings.code`). On a move, the leader's app PUTs the
   listing with C2 (gid2): a new route action that moves the row from gid to gid2, checked with the old code and the
   new one. A removed person can still join again from the directory. To slow that down: a per-listing block list of
   hashed ip64 values (`SHA-256(ip64 | lid | salt)`, as the reports use), filled from the removed person's last join
   if we have it. It is weak (a new network gets round it), and the plan should say so. For an open group the real
   answer stays the team: reports, then Hide.

   **Built Dec 23 (Fable reviewed: GO after the fixes below).** `moveListing` in src/lib/group-listings-server.ts (POST
   /api/group/<gid>/listing `{ action: "move", to }`); the app's side is `followListing` in
   src/lib/group-listing-follow.ts, called by `moveGroup` (src/lib/groups.ts) once the move stands; tests in
   scripts/test-group-listings.mts (section 10e), through real moves (moveAction) and the app's side against the real
   handlers. `moveGroup` itself (browser storage) isn't run by a script.
   - (Fable) The codes go only when the listing is open: the first request carries the new gid alone; a listing that
     holds a code answers 409 `{ needCode: true }`, and only then does the app send both codes (checked against both
     gids). A row with no code moves without either code ever being sent, and a code sent anyway isn't kept.
   - (Fable) When the move's reply doesn't clearly say yes, the app looks at the NEW group's listing before telling the
     leader anything: moved ("relisted"), or not and the old one was in the directory, so it takes the old one out
     ("unlisted"), or it can't check ("unknown": the leader is told nobody can join from the old listing, that it comes
     out the first time someone tries to join from it or the directory refreshes it, from an hour after the move, and to
     look in Settings). Listings that weren't in the directory move quietly.
   - (Dec 24, review) **The leader chooses.** A listed group keeps handing its code to anyone who asks, so a listing
     that follows the move hands the new code to the removed person too. The move's confirm (and "Remove … and move
     the group") asks the directory first; when the group is listed, the leader picks "Take it out of the directory"
     (the default) or "Keep it in the open directory", and keeping it says plainly: "This group is in the open
     directory, so Sam could join again from there." Taken out, the app DELETEs the old listing after the move (the
     new code is never sent; a row kept for reports or review stays at the old gid without a code) and the leader is
     told "It's out of the open groups directory now, as you chose" ("takenOut"). When the check doesn't answer, the
     confirm says a listed group comes out of the directory, and it does. The confirm texts no longer promise a
     lockout: "the app doesn't hand the new code to Sam", plus the directory line when it stays listed. The
     "relisted" note says anyone can join from the directory, someone removed included.
   - (Dec 24, review) **A lost reply.** If the move stands but its reply is lost, moveGroup throws, and the leader's
     app later follows the hand-off like any member's (followMove). Before sending, moveGroup keeps a record on the
     leader's device (`va-group-move-mine:v1`: the new code, the directory choice, the names handed the code and
     needing an invite; at most 20, 90 days). followMove, for the old group's leader, follows the listing as the record
     says and shows the move's note with the needs-invite list. With no record for that very move (another of the
     leader's devices made it), the listing is taken out and no list is shown. Known: if two of the leader's devices
     both lose a reply, the one that follows first decides the listing, so a device with no record can override the
     other's "keep" by taking the listing out. That is the safe side (nobody gets the new code from the directory),
     and the leader is told it's out. The record is forgotten when the leader leaves the old group (or takes it off
     their list) and when the move gets a definite no.
   - Checked: x-member-key is the old group's leader, x-new-member-key leads the new group; both codes are worked out
     again to their gids (as PUT does); the old group has moved; the new group's roles say `from` the old gid, and it is
     the move that stood (its roles' `mv`, or the move's note `groupmoving/<gid2>/<n>`, names the old roles'
     `moved.n`), so a leftover new group from a failed attempt can't take the listing. Not for a hidden listing, nor
     when the new group already has one. The row keeps its lid, reports and join counts; its gid and code change by
     compare-and-set on the old gid. Sent twice, the second answers "done".
   - What the server learns: nothing new. The directory already stored a listed group's code (that's what it hands
     out); now it stores the new code instead, and the old one is forgotten. A row whose code was already taken out (the
     leader unlisted it, reports kept the row) moves with no code and stays unlisted.
   - The race with the directory: a moved group's listing is no longer dropped at once. For an hour after the move
     (MOVE_RELIST_GRACE_MS) it waits for the leader's app; joining from it is refused meanwhile ("moving to a new code,
     try again in a few minutes"), and the old code is never handed out. After the hour, the old drop is the fallback.
     The app tries 3 times (only for network errors, 429 and 5xx); if it can't, it unlists the old listing as before.
   - Hide can't be undone by moving: a group whose `from` chain (up to HIDDEN_HOPS = 32 moves back) has a hidden
     listing, or one under the team's review, can't be listed fresh. Known: a longer chain gets past it (each move takes
     the whole group along, for what a brand-new group gives anyway). The site only ever drops listed rows, so a moved group's
     listing that is under review stays (its code stored but never handed out, since joins need 'listed') and keeps
     blocking a fresh listing. If the team restores it, the next join sees the move and drops it.
   - **Skipped: the per-listing block list.** Nothing links a removed member id to a network: a directory join records
     only `SHA-256(ip64 | lid | salt)` for 2 hours, and the card PUT that follows it carries no listing. Filling a block
     list would mean recording each member's network at join time, against their member id, which the server doesn't
     learn today. That's more than the plan's "never learn more" allows, for a block a new network gets round. The real
     answer stays the move (the removed person never gets the new code) and, for open groups, reports and Hide.

5. **Races and edge cases.** Two leaders moving at once (compare-and-set on `moved`: the first wins, the second
   device follows the hand-off); a member offline for weeks (the hand-off stays at the old gid for 90 days, then
   housekeeping clears it); the removed person being the leader (not allowed: hand the group over first); a group of
   60 cards (the GET list limit; check it).

   **Built Dec 23 (Fable reviewed Dec 24: GO after fixes): the housekeeping.** src/lib/group-housekeeping.ts, run once a day at
   03:00 UTC by the Verses Across Worker's hourly cron (custom-worker.ts; Library Across shares the bucket and has no
   cron). Tests at the end of scripts/test-group-removal.mts. It never opens anything sealed.
   - The move request now leaves a note, `groupmoving/<gid2>/<n>` = `{ from, owner, at }`, once it knows gid2 is
     this owner's fresh group and (Dec 24, review) the rest of the request is valid. No route serves it; nothing the old code reaches names
     gid2. The listing's follow (step 4) also uses it as proof.
   - Hand-offs: the move's own (the old roles' `moved.n`) goes 90 days after the move, and (Fable) a tiny
     `groupmoved/<gid>/gone` is left for good in its place, so the hub (list only) still counts the old gid as moved;
     any other hand-off (a lost race that couldn't tidy up) goes a day after it was written; one whose group has no
     readable roles after 90 days.
   - (Fable) Limits per run: 5 pages of 1,000 keys per list, 2,000 deletes and 800 bucket calls (the Worker's
     subrequest cap), checked on every delete as well as between items; each list starts at a random point and wraps round, so a backlog past the limits doesn't always
     stop at the same keys.
   - An unused new group goes only once every note for it is a day old (MOVE_SETTLE_MS), no note's move stood (the
     `from` roles are readable and their `moved.n` isn't the note's), it holds only `meta`, the notes' owners' cards,
     and roles carrying one of the notes' `mv`; nothing in it was written 10 minutes after the newest note; and it has
     no chat and no hand-off of its own. Otherwise it's left alone (its notes go after 90 days). Cards, details, roles
     are deleted first and the notes last, so a run stopped halfway is finished by the next one. A list cut short leaves
     its last new group for the next run.
   - The hub's Analytics (LIST ONLY, hub/src/index.ts `groups()`) counts a moved group once, under its new code (gids
     with a hand-off, or the `gone` marker, are left out), and reports how many moved. Not tested by a script: hub/test.mjs
     checks Analytics only against a running local hub, and its bucket is the real one, so the moved/gone rule there is
     checked by reading the code only. The site's directory housekeeping (dropReason) treats a
     just-moved group as moving, not broken (above).
   - (Dec 24, review) The note is written only once the whole request is checked (lead, entries), and at most 5
     notes per gid2 (MOVE_NOTES_MAX; past that, 429 and nothing written). The housekeeping checks its call budget on
     every note it reads too, and drops a stood move's own note last, so a run stopped part way keeps the proof that
     gid2 is live. Known: a gid2 with more notes than one run's budget (only possible from before the cap) is never
     settled; it's left alone, as are its notes.
   - **Not covered:** a move whose request never reached the server, was refused as invalid, or stopped before the
     new group had both its details and the leader's card, leaves those one or two objects with no note. They look exactly like a new
     one-person group made before roles, so they're left alone. And R2 has no conditional delete: the orphan check and
     the deletes aren't one step; that is safe only because nobody but the server knows an unused gid2 (its code lived
     only in the leader's app, which drops it when the move fails).
   - Left for a later decision: the old group itself (its cards, details and read-only chat) isn't removed after 90
     days. Its chat is only pruned when someone writes to it, and nothing writes to a moved group, so the old messages
     stay in the bucket (sealed) past the 90 days the app's line mentions.

6. **Tests and review.** A script test (like scripts/test-group-listings.mts) for: only leaders can remove and move;
   the removed id can't post; the hand-off opens for every remaining member and not for the removed one; the listing
   follows; a double move does nothing more. Then a Fable security review before it ships, as with the directory.

## Size

Step 1: S (a day; built Dec 23). Steps 2-6: L. Step 1 alone is worth shipping first, with honest words: "Sam can't post here any
more. They can still read the chat and everyone's progress, new messages included. They still have the code and could
join again. To lock them out, move the group
to a new code (and take it out of the open directory, if it's there)."

## Known gaps in the first safety pass (Dec 22, from Fable's review)

- **"Don't accept whispers" and older apps.** The setting lives in my group entry (synced to my devices) and goes on my
  card as `nw`. A device of mine still running an older version of the app rewrites my card without `nw` when it opens
  the group, so for a while others' apps can whisper me again. Whispers stay hidden on my up-to-date devices, so it
  is a gap in the refusal, not in what I see. It closes once every device of mine has updated. Keeping `nw` against
  an old app's write would need the server to merge cards, which it can't (they're sealed).
- **Mutes are per member id.** Someone who leaves and joins again gets a new id (and maybe a new name), so a mute
  doesn't follow them. The chat's help says so. Only the re-keying above really fixes it.
