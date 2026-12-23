# Removing a member from a study group: plan (not built)

Written Dec 22, 2026, with the first safety pass (mute, hide, "don't accept whispers", group norms, report a message;
docs/psychology-for-people-and-ai.md rec. 6 (v)). This step is size L and is **not built** yet. This page says why,
and how to build it.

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

Step 1: S (a day). Steps 2-6: L. Step 1 alone is worth shipping first, with honest words: "Sam can't post here any
more. They can still read past messages, and could join again with the code. To lock them out fully, move the group
to a new code."

## Known gaps in the first safety pass (Dec 22, from Fable's review)

- **"Don't accept whispers" and older apps.** The setting lives in my group entry (synced to my devices) and goes on my
  card as `nw`. A device of mine still running an older version of the app rewrites my card without `nw` when it opens
  the group, so for a while others' apps can whisper me again. Whispers stay hidden on my up-to-date devices, so it
  is a gap in the refusal, not in what I see. It closes once every device of mine has updated. Keeping `nw` against
  an old app's write would need the server to merge cards, which it can't (they're sealed).
- **Mutes are per member id.** Someone who leaves and joins again gets a new id (and maybe a new name), so a mute
  doesn't follow them. The chat's help says so. Only the re-keying above really fixes it.
