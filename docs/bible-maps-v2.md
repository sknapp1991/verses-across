# Bible maps, version 2 (my brother, hub 8d67bf83)

"Bible maps" is Time and place (`/time-and-place`, `src/components/time-and-place*.tsx`, data in `public/places/`).

## Audit (Dec 23, before the refresh)

Already good: real Natural Earth geography, 1,170 places from OpenBible.info with a sureness label, every verse that
names a place, seven map views, terrain, search, place pages, links from the reader.

Thin or wrong:

- The map was flat: in the dark theme, sea and land were hard to tell apart.
- On a phone it was a short strip (about 270 px), with the buttons over a third of its width.
- Simple mode (every phone's first visit) showed all seven views and every switch.
- Seven journeys only; many stops had no line about what happens.
- Contested sites (Cana, Emmaus, Golgotha, Bethsaida, the Exodus camps) looked as firm as any other.
- Journeys and eras had no text version of the map; the view tabs had no arrow keys.
- "On the map" from a verse opened the chapter, not the verse's place. A chapter did not say it was on a journey.
- The voyage to Rome cited Acts 25:13 for the sailing; the sailing is Acts 27:1-2.

## Plan, ranked (S = an hour or so, M = half a day, L = days)

| # | Item | Size | State |
|---|------|------|-------|
| 1 | Parchment look of the Study paths map: sea, coast, land, rivers (light and dark) | S | done |
| 2 | Square map on phones, 44 px buttons, never panned off the drawn map | S | done |
| 3 | Journeys: Jacob, David on the run, Elijah, Exile and return (11 in all), a line for every stop, eras | M | done |
| 4 | "Traditional site", "Scholars debate", "Approximate" with a reason, dashed pins | S | done |
| 5 | Reader and map: verse opens its place; a chapter offers the journeys through it | S | done |
| 6 | Simple mode: By chapter and Journeys, then "More views" | S | done |
| 7 | Access: stop lists, era place list, arrow keys on the view tabs | S | done |
| 8 | Ancient coastlines and lake levels (Persian Gulf head, Dead Sea, Huleh, harbours); needs a licensed source | L | left |
| 9 | Tribal lands and kingdom borders by era, drawn as approximate | L | left |
| 10 | Jerusalem close-up (gates, pools, Temple Mount) for the Gospels and Nehemiah | L | left |
| 11 | Routes along the old roads and sea lanes, not straight lines | M | left |
| 12 | Keyboard focus on the pins themselves (today the lists are the keyboard way) | M | left |
| 13 | Shareable address for one stop of a journey | S | left |

## Notes

- After editing journeys run `npx tsx scripts/build-places.mts` (needs `data/raw/places/`), then
  `npx tsx scripts/test-bible-maps.mts`.
- The build warns twice and both are expected: the wilderness of Maon (1 Samuel 23) is listed by OpenBible under
  another entry, and Caesarea is named in Acts 25, not 27.
- The parchment and the square phone map are in the shared `MapView`, so the maps in the genealogies, kingdoms, battles
  and miracles views get them too.
