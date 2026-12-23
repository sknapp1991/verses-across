# Removing a member from a study group: plan (steps 1-3 built Dec 23; steps 4-6 not built)

Written Dec 22, 2026, with the first safety pass (mute, hide, "don't accept whispers", group norms, report a message;
docs/psychology-for-people-and-ai.md rec. 6 (v)). **Step 1 (the server-side block) and steps 2-3 (the
re-keying, and the chat history) were built Dec 23**; steps 4-6 (the directory listing following, the rest) are **not built** yet. This page says why, and how to build it.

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

   **Built Dec 23 (not yet reviewed by Fable).** Sealing and checking: src/lib/group-move.ts; the shared rules and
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
   - An open group is taken out of the directory once the move stands (step 4, the listing following, isn't built);
     the listing route refuses a moved group, and joining from the directory or the housekeeping drops its listing.
   - (Fable, Dec 23) Only the people the leader saw when confirming are handed the code; anyone who joined since
     (a removed person back under another name, say) needs a new invite. The new roles are written only if none are
     there, marked with the move's `n`, and a lost commit removes only what that request wrote. The commit is retried
     when only `joined` changed (a newcomer can't block a move).
   - **Not built:** cleanup (step 5's housekeeping). Hand-offs past 90 days are refused but stay in the bucket, and an
     unused new gid (a move that failed after writing its details and the leader's card) is never removed.

3. **The chat history.** The old log stays sealed under the old key, which Sam has: there is nothing to take back
   from what he already read. The new group starts with an empty chat and one pinned line ("The group moved to a
   new code. Earlier messages stay in the old chat for 90 days."). Re-sealing the old messages under key2 is possible
   on the leader's device, but it lets the leader rewrite history; leave it out.

4. **Open groups.** The directory hands out the code (`group_listings.code`). On a move, the leader's app PUTs the
   listing with C2 (gid2): a new route action that moves the row from gid to gid2, checked with the old code and the
   new one. A removed person can still join again from the directory. To slow that down: a per-listing block list of
   hashed ip64 values (`SHA-256(ip64 | lid | salt)`, as the reports use), filled from the removed person's last join
   if we have it. It is weak (a new network gets round it), and the plan should say so. For an open group the real
   answer stays the team: reports, then Hide.

5. **Races and edge cases.** Two leaders moving at once (compare-and-set on `moved`: the first wins, the second
   device follows the hand-off); a member offline for weeks (the hand-off stays at the old gid for 90 days, then
   housekeeping clears it); the removed person being the leader (not allowed: hand the group over first); a group of
   60 cards (the GET list limit; check it).

6. **Tests and review.** A script test (like scripts/test-group-listings.mts) for: only leaders can remove and move;
   the removed id can't post; the hand-off opens for every remaining member and not for the removed one; the listing
   follows; a double move does nothing more. Then a Fable security review before it ships, as with the directory.

## Size

Step 1: S (a day; built Dec 23). Steps 2-6: L. Step 1 alone is worth shipping first, with honest words: "Sam can't post here any
more. They can still read the chat and everyone's progress, new messages included. They still have the code and could
join again. To lock them out fully, move the group
to a new code."

## Known gaps in the first safety pass (Dec 22, from Fable's review)

- **"Don't accept whispers" and older apps.** The setting lives in my group entry (synced to my devices) and goes on my
  card as `nw`. A device of mine still running an older version of the app rewrites my card without `nw` when it opens
  the group, so for a while others' apps can whisper me again. Whispers stay hidden on my up-to-date devices, so it
  is a gap in the refusal, not in what I see. It closes once every device of mine has updated. Keeping `nw` against
  an old app's write would need the server to merge cards, which it can't (they're sealed).
- **Mutes are per member id.** Someone who leaves and joins again gets a new id (and maybe a new name), so a mute
  doesn't follow them. The chat's help says so. Only the re-keying above really fixes it.
