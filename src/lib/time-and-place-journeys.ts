/**
 * Journeys for the Time and place page (study lab, hub 7a62bb28): curated stop lists. Each stop names an
 * OpenBible.info place id (coordinates come from that data, resolved by scripts/build-places.mts, which also checks
 * that every verse reference exists in the KJV) and the KJV verses for that step. `modern` picks one of OpenBible's
 * proposed locations by its modern name when a route follows a particular proposal.
 */
import type { StopMark } from "./time-and-place";

export type StopSource = {
  /** OpenBible ancient place id (the "a…" part). */
  p: string;
  /** KJV references: "gen 12:6" or "gen 12:6-8"; several separated by ";". */
  refs: string;
  /** Use this proposed modern location instead of the best-scored one. */
  modern?: string;
  /** The name the cited verse uses, when OpenBible's (or the book-wide spelling) differs. */
  name?: string;
  /** A spot OpenBible files as a region: describe it as a wider area instead. */
  area?: true;
  /** A short line for this step: what happens there. */
  note?: string;
  /**
   * The pin isn't firm: "tradition" (a long-held site that the text alone can't prove), "debated" (scholars disagree)
   * or "approximate" (a region or a general area). `why` says so in one line.
   */
  mark?: StopMark;
  why?: string;
};
export type { StopMark };
export type RouteSource = { id: string; label: string; note?: string; stops: StopSource[] };
export type JourneyGroup = "Old Testament" | "The Gospels" | "Paul";
/** `era`: an ERAS id (time-and-place-eras.ts). */
export type JourneySource = { id: string; title: string; summary: string; group: JourneyGroup; era: string; caution?: string; routes: RouteSource[] };

export const JOURNEYS: JourneySource[] = [
  {
    id: "abraham",
    group: "Old Testament",
    era: "patriarchs",
    title: "Abraham",
    summary: "From Ur of the Chaldees to Haran, into Canaan, down to Egypt in a famine and back (Genesis 11 to 13).",
    caution: "Ur's identification with Tell el-Muqayyar is the usual view, but some scholars propose a northern Ur, and a living tradition places Abraham's Ur at Urfa (Sanliurfa) in Turkey.",
    routes: [
      {
        id: "abraham",
        label: "Abraham's journey",
        stops: [
          { p: "a6cf75c", refs: "gen 11:28-31", note: "Terah's family leaves Ur of the Chaldees.", mark: "debated", why: "Usually Tell el-Muqayyar in southern Iraq; some scholars propose a northern Ur, and a living tradition places it at Urfa (Sanliurfa) in Turkey." },
          { p: "a6d9af3", refs: "gen 11:31-32; gen 12:4-5", note: "They settle in Haran; Terah dies there." },
          { p: "adf74d4", name: "Sichem", refs: "gen 12:6-7", note: "In Canaan, at Sichem, by the plain of Moreh." },
          { p: "a64f355", refs: "gen 12:8", note: "An altar between Beth-el and Hai." },
          { p: "af301ca", refs: "gen 12:10-20", note: "Down to Egypt because of famine." },
          { p: "a64f355", refs: "gen 13:1-4", note: "Back to the altar at Beth-el." },
          { p: "a85151a", refs: "gen 13:18", note: "He settles by the plain of Mamre, in Hebron." },
        ],
      },
    ],
  },
  {
    id: "jacob",
    group: "Old Testament",
    era: "patriarchs",
    title: "Jacob",
    summary: "From Beer-sheba to Haran and home again, twenty years later (Genesis 28 to 35).",
    caution: "The places come from the text; several sites beyond the Jordan are not firmly identified.",
    routes: [
      {
        id: "jacob",
        label: "Jacob's journey",
        stops: [
          { p: "a075d61", refs: "gen 28:10", note: "Jacob leaves Beer-sheba for Haran." },
          { p: "a64f355", refs: "gen 28:11-19", note: "He dreams of a ladder and names the place Beth-el." },
          { p: "a6d9af3", refs: "gen 29:4-5", note: "In Haran he serves Laban for Leah and Rachel." },
          { p: "a694ea2", refs: "gen 31:47-48", note: "A heap of stones marks peace with Laban.", mark: "debated", why: "Galeed is somewhere in the hills of Gilead; the exact spot is unknown." },
          { p: "ae5bfe9", refs: "gen 32:1-2", note: "Angels of God meet him: Mahanaim.", mark: "debated", why: "Tell edh-Dhahab el-Gharbi is one of several proposals." },
          { p: "a8a9ff9", refs: "gen 32:30-31", note: "He wrestles until dawn at Peniel.", mark: "debated", why: "Usually placed on the Jabbok; the site is not certain." },
          { p: "a0905b5", refs: "gen 33:17", note: "He builds booths at Succoth.", mark: "debated", why: "Tell Deir Alla is the usual proposal." },
          { p: "adf74d4", refs: "gen 33:18-20", note: "He buys land before Shechem." },
          { p: "a64f355", refs: "gen 35:1-7", note: "Back to Beth-el, where he builds an altar." },
          { p: "a112427", refs: "gen 35:16-19", note: "Rachel dies on the way to Ephrath, which is Beth-lehem.", mark: "tradition", why: "Rachel's tomb is shown by Bethlehem; 1 Samuel 10:2 places it near Benjamin's border." },
          { p: "a85151a", refs: "gen 35:27", note: "He comes to his father Isaac at Hebron." },
        ],
      },
    ],
  },
  {
    id: "exodus",
    group: "Old Testament",
    era: "exodus",
    title: "The Exodus",
    summary: "From Rameses in Egypt through the wilderness to Mount Sinai, and on to the plains of Moab (Exodus to Deuteronomy).",
    caution:
      "The route of the Exodus and the location of Mount Sinai are debated. These are three scholarly proposals, not settled facts; an Arabian route (Sinai in Midian) has also been proposed but isn't drawn here. Many stops along the way are uncertain.",
    routes: [
      {
        id: "south",
        label: "Jebel Musa (southern Sinai, traditional)",
        note: "A southern route: Mount Sinai at Jebel Musa, as monastic tradition holds.",
        stops: [
          { p: "a079b21", refs: "exo 12:37", note: "They set out from Rameses." },
          { p: "aa28709", refs: "exo 12:37; exo 13:20", note: "The first camp after leaving Rameses.", mark: "debated", why: "Tell el-Maskhuta is one proposal; the biblical Succoth of the Exodus is not firmly located." },
          { p: "a27d0e0", refs: "exo 13:20", note: "Camped at Etham, on the edge of the wilderness.", mark: "debated", why: "Etham has not been identified; the dot is one proposal." },
          { p: "ababfd2", refs: "exo 14:2,9", note: "By the sea, before Pi-hahiroth.", mark: "debated", why: "Pi-hahiroth and the crossing place are unknown; several routes across the lakes and the sea are proposed." },
          { p: "ad3970d", refs: "exo 15:23", note: "Bitter waters at Marah.", mark: "tradition", why: "Ain Hawara is the traditional Marah; no text or find fixes it." },
          { p: "a2410c1", refs: "exo 15:27", note: "Twelve wells and seventy palms.", mark: "tradition", why: "Wadi Gharandal is the usual traditional Elim on the southern route." },
          { p: "a0f54e4", name: "Wilderness of Sin", refs: "exo 16:1", note: "The wilderness of Sin: manna.", mark: "approximate", why: "A stretch of wilderness, not one spot, and its place depends on where Sinai was." },
          { p: "a05ebb7", refs: "exo 17:1,8", note: "Water from the rock; battle with Amalek.", mark: "debated", why: "Rephidim depends on which mountain is Sinai." },
          { p: "abfba2a", refs: "exo 19:1-2,20", modern: "Jebel Musa", note: "At Mount Sinai: the law is given.", mark: "tradition", why: "Jebel Musa has been honoured as Sinai since at least the 4th century; scholars debate it." },
          { p: "ac2cef0", refs: "num 13:26; num 20:1", note: "Kadesh, where the spies return.", mark: "debated", why: "Ain el-Qudeirat is the usual identification of Kadesh-barnea; Ain Qadeis nearby was proposed earlier, and an old tradition put Kadesh near Petra." },
          { p: "ad8027f", refs: "num 20:22-28", note: "Aaron dies on Mount Hor.", mark: "debated", why: "Tradition puts Mount Hor at Jebel Harun near Petra; this dot follows a Negev proposal." },
          { p: "aca767b", refs: "num 22:1", note: "The plains of Moab, by Jordan near Jericho.", mark: "approximate", why: "A plain beside the Jordan, not one spot." },
          { p: "aefaa2d", refs: "deu 34:1-5", note: "Moses sees the land from Nebo.", mark: "tradition", why: "The ridge of Jebel Neba in Jordan has long been shown as Nebo." },
        ],
      },
      {
        id: "central",
        label: "Har Karkom (Negev)",
        note: "A proposal: Mount Sinai at Har Karkom, in the Negev highlands, as some archaeologists suggest. Only the main points are drawn.",
        stops: [
          { p: "a079b21", refs: "exo 12:37", note: "They set out from Rameses." },
          { p: "aa28709", refs: "exo 12:37", note: "The first camp.", mark: "debated", why: "Tell el-Maskhuta is one proposal for Succoth; it is not firmly located." },
          { p: "abfba2a", refs: "exo 19:1-2", modern: "Har Karkom", note: "Sinai, on this proposal.", mark: "debated", why: "Har Karkom is a minority proposal." },
          { p: "ac2cef0", refs: "num 20:1", note: "Kadesh, a long stay.", mark: "debated", why: "Ain el-Qudeirat is the usual identification of Kadesh-barnea; Ain Qadeis nearby was proposed earlier, and an old tradition put Kadesh near Petra." },
          { p: "aca767b", refs: "num 22:1", note: "The last camp before the Jordan.", mark: "approximate", why: "A plain beside the Jordan, not one spot." },
          { p: "aefaa2d", refs: "deu 34:1,5", note: "Moses sees the land and dies.", mark: "tradition", why: "Jebel Neba has long been shown as Nebo." },
        ],
      },
      {
        id: "north",
        label: "Jebel Sin Bishar (west-central Sinai)",
        note: "A proposal: Mount Sinai at Jebel Sin Bishar, in west-central Sinai, as some scholars suggest. Only the main points are drawn.",
        stops: [
          { p: "a079b21", refs: "exo 12:37", note: "They set out from Rameses." },
          { p: "aa28709", refs: "exo 12:37", note: "The first camp.", mark: "debated", why: "Tell el-Maskhuta is one proposal for Succoth; it is not firmly located." },
          { p: "abfba2a", refs: "exo 19:1-2", modern: "Jebel Sin Bishar", note: "Sinai, on this proposal.", mark: "debated", why: "Jebel Sin Bishar is a minority proposal." },
          { p: "ac2cef0", refs: "num 20:1", note: "Kadesh, a long stay.", mark: "debated", why: "Ain el-Qudeirat is the usual identification of Kadesh-barnea; Ain Qadeis nearby was proposed earlier, and an old tradition put Kadesh near Petra." },
          { p: "aca767b", refs: "num 22:1", note: "The last camp before the Jordan.", mark: "approximate", why: "A plain beside the Jordan, not one spot." },
          { p: "aefaa2d", refs: "deu 34:1,5", note: "Moses sees the land and dies.", mark: "tradition", why: "Jebel Neba has long been shown as Nebo." },
        ],
      },
    ],
  },
  {
    id: "david",
    group: "Old Testament",
    era: "united",
    title: "David on the run",
    summary: "From Saul's anger to the throne at Hebron (1 Samuel 19 to 2 Samuel 2).",
    caution: "The main stops in order; the story also passes through places nobody can locate now.",
    routes: [
      {
        id: "david",
        label: "David's flight",
        stops: [
          { p: "a90f6e1", refs: "1sa 19:18", note: "David flees to Samuel at Ramah.", mark: "debated", why: "Ramah is usually placed at er-Ram; other sites are proposed." },
          { p: "afdda14", refs: "1sa 21:1-6", note: "The priest at Nob gives him the holy bread.", mark: "debated", why: "Nob was near Jerusalem; its exact site is unknown." },
          { p: "a18873f", refs: "1sa 21:10-15", note: "He goes to Achish of Gath and feigns madness.", mark: "debated", why: "Tell es-Safi is the usual identification of Gath; Tel Erani and other mounds were proposed earlier." },
          { p: "af82614", refs: "1sa 22:1-2", note: "In the cave of Adullam men gather to him." },
          { p: "ac702f1", refs: "1sa 22:3-4", note: "He leaves his parents with the king of Moab at Mizpeh.", mark: "approximate", why: "Mizpeh of Moab is unknown; the dot stands in Moab." },
          { p: "ad9df93", refs: "1sa 23:1-13", note: "He saves Keilah from the Philistines." },
          { p: "a9b852f", refs: "1sa 23:14-24", note: "He hides in the wilderness of Ziph." },
          { p: "a6845b1", refs: "1sa 23:24-28", note: "Saul closes in by the wilderness of Maon." },
          { p: "a51df0e", area: true, refs: "1sa 23:29; 1sa 24:1-7", note: "At En-gedi David spares Saul's life." },
          { p: "a0ed7ff", refs: "1sa 27:5-6", note: "Achish gives him Ziklag.", mark: "debated", why: "Several mounds are proposed for Ziklag." },
          { p: "a85151a", refs: "2sa 2:1-4", note: "Anointed king over Judah at Hebron." },
        ],
      },
    ],
  },
  {
    id: "elijah",
    group: "Old Testament",
    era: "divided",
    title: "Elijah",
    summary: "From the brook Cherith to Mount Carmel and Horeb (1 Kings 17 to 19).",
    caution: "The places come from the text; Cherith and Horeb are not firmly identified.",
    routes: [
      {
        id: "elijah",
        label: "Elijah's road",
        stops: [
          { p: "aa7bee8", refs: "1ki 17:3-6", note: "Ravens feed him by the brook Cherith.", mark: "debated", why: "Traditionally Wadi Qelt, near Jericho; Wadi al-Yabis, east of the Jordan and shown here, is another proposal." },
          { p: "a6fa2d3", refs: "1ki 17:9-24", note: "A widow at Zarephath; her son is restored." },
          { p: "a3e21c6", refs: "1ki 18:19-39", note: "The contest on Mount Carmel.", mark: "approximate", why: "A long ridge: the text does not say which spot." },
          { p: "ae0bf4a", refs: "1ki 18:45-46", note: "He runs ahead of Ahab to Jezreel." },
          { p: "ad2f6c2", refs: "1ki 19:3", note: "He flees south to Beer-sheba." },
          { p: "a9bb03e", refs: "1ki 19:8-13", note: "At Horeb he hears a still small voice.", mark: "tradition", why: "Horeb is another name for Sinai, traditionally Jebel Musa; scholars debate it." },
          { p: "a69c1d4", refs: "1ki 19:15", note: "He is sent back toward the wilderness of Damascus." },
        ],
      },
    ],
  },
  {
    id: "exile",
    group: "Old Testament",
    era: "exile",
    title: "Exile and return",
    summary: "From Jerusalem to Babylon, and Ezra's road home (2 Kings 24 and 25, Ezekiel 1, Ezra 7 and 8).",
    caution: "The exile and the return are well over a century apart. The roads between are not described; the lines only join the places.",
    routes: [
      {
        id: "exile",
        label: "Exile and return",
        stops: [
          { p: "a15257a", refs: "2ki 24:10-16", note: "Nebuchadnezzar takes Jehoiachin and many of the people to Babylon: the first deportation, in 597 BCE." },
          { p: "a3d2f0a", refs: "ezk 1:1-3", note: "Among those first exiles, Ezekiel sees visions by the river Chebar, before Jerusalem has fallen.", mark: "debated", why: "Usually taken as the Kabar canal near Nippur; some older readers took it to be the Khabur river in northern Mesopotamia." },
          { p: "a15257a", refs: "2ki 25:1-4", note: "Some years later Babylon besieges Jerusalem again, and the city falls." },
          { p: "ab2bde8", refs: "2ki 25:6-7", note: "King Zedekiah is judged at Riblah." },
          { p: "a217d18", refs: "2ki 25:11", note: "The people are carried away to Babylon." },
          { p: "a6c3859", refs: "ezr 8:15,21", note: "Ezra gathers the returning exiles at Ahava and fasts.", mark: "debated", why: "A canal or river in Babylonia, not located." },
          { p: "a15257a", refs: "ezr 8:32", note: "They reach Jerusalem." },
        ],
      },
    ],
  },
  {
    id: "jesus",
    group: "The Gospels",
    era: "roman",
    title: "Jesus' ministry",
    summary: "From Bethlehem and Nazareth through Galilee to Jerusalem.",
    caution:
      "An approximate sequence: the Gospels order events differently (John, for example, has several visits to Jerusalem), so this follows one broad outline, not a fixed itinerary.",
    routes: [
      {
        id: "jesus",
        label: "Jesus' ministry (approximate order)",
        stops: [
          { p: "a112427", name: "Bethlehem", refs: "mat 2:1; luk 2:4-7", note: "Born in Bethlehem of Judaea." },
          { p: "af301ca", refs: "mat 2:13-15", note: "The flight into Egypt." },
          { p: "af5884f", refs: "mat 2:23; luk 2:39-40", note: "Grows up in Nazareth." },
          { p: "ae686c9", refs: "mat 3:13; mrk 1:9", note: "Baptised in the Jordan.", mark: "debated", why: "John names Bethabara beyond Jordan; the exact place on the river is not known." },
          { p: "a031bda", refs: "jhn 2:1-11", note: "Water into wine at Cana.", mark: "debated", why: "Khirbet Qana and Kafr Kanna are both shown as Cana." },
          { p: "a27b472", refs: "jhn 4:5-7", note: "On the way back to Galilee: the woman at the well, by Sychar." },
          { p: "af2161c", refs: "mat 4:13; mrk 1:21", note: "Makes his home in Capernaum." },
          { p: "a562fcc", refs: "mat 4:18-22", note: "Calls fishermen by the sea of Galilee." },
          { p: "aee679c", refs: "luk 7:11-15", note: "The widow's son at Nain." },
          { p: "afed46a", refs: "mat 8:28", note: "The country of the Gergesenes, across the lake.", mark: "debated", why: "The Gospels read Gergesenes or Gadarenes; this dot is at Gadara (Umm Qais), and Kursi on the shore is also proposed." },
          { p: "a160272", refs: "mrk 7:24-31", note: "The borders of Tyre and Sidon." },
          { p: "a9fc13a", refs: "mrk 8:22-26", note: "A blind man healed at Bethsaida.", mark: "debated", why: "Et-Tell and El-Araj, both near the lake, are proposed for Bethsaida." },
          { p: "ab7bf48", refs: "mat 16:13-16", note: "“Whom say ye that I am?”" },
          { p: "aaf03fa", refs: "luk 19:1-5", note: "Zacchaeus in Jericho." },
          { p: "a4f35bc", refs: "jhn 11:1,43-44; jhn 12:1", note: "Lazarus raised at Bethany." },
          { p: "a15257a", refs: "mat 21:10", note: "Into Jerusalem." },
          { p: "a42418f", refs: "mat 26:36", note: "Prayer in Gethsemane.", mark: "tradition", why: "Gethsemane is shown at the foot of the Mount of Olives; the exact garden can't be proved." },
          { p: "a631d35", refs: "mat 27:33; jhn 19:17", note: "Crucified at Golgotha.", mark: "tradition", why: "The Church of the Holy Sepulchre is the long-held site; the Garden Tomb is a later proposal." },
          { p: "ae7274b", refs: "luk 24:13-15", note: "On the road to Emmaus.", mark: "debated", why: "Several villages are proposed for Emmaus." },
        ],
      },
    ],
  },
  {
    id: "paul1",
    group: "Paul",
    era: "roman",
    title: "Paul's first journey",
    summary: "With Barnabas: Cyprus and the cities of southern Asia Minor, and back to Antioch (Acts 13 to 14).",
    routes: [
      {
        id: "paul1",
        label: "First journey",
        stops: [
          { p: "ae41ab4", name: "Syrian Antioch", refs: "act 13:1-3", note: "Sent out from the church at Antioch." },
          { p: "a6d306d", refs: "act 13:4", note: "The port of Antioch: they sail for Cyprus." },
          { p: "afa863b", refs: "act 13:5", note: "They preach in the synagogues of Salamis, on Cyprus." },
          { p: "a314765", refs: "act 13:6-12", note: "Paphos: the proconsul believes." },
          { p: "aff04b8", refs: "act 13:13", note: "They cross to the mainland; John Mark leaves them." },
          { p: "a6c704a", name: "Pisidian Antioch", refs: "act 13:14-49", note: "Antioch in Pisidia: Paul's sermon." },
          { p: "ae425aa", refs: "act 13:51; act 14:1,4", note: "Iconium: many believe, and the city is divided." },
          { p: "af0719d", refs: "act 14:6-19", note: "Lystra: Paul is stoned." },
          { p: "aa401a9", refs: "act 14:20", note: "Derbe, the farthest point of the journey." },
          { p: "af0719d", refs: "act 14:21", note: "Back through Lystra, strengthening the believers." },
          { p: "ae425aa", refs: "act 14:21", note: "Back through Iconium." },
          { p: "a6c704a", name: "Pisidian Antioch", refs: "act 14:21", note: "Back through Antioch in Pisidia." },
          { p: "aff04b8", refs: "act 14:25", note: "They preach the word in Perga." },
          { p: "ac744c1", refs: "act 14:25", note: "From the port of Attalia they sail back." },
          { p: "ae41ab4", name: "Syrian Antioch", refs: "act 14:26-28", note: "Home to Antioch." },
        ],
      },
    ],
  },
  {
    id: "paul2",
    group: "Paul",
    era: "roman",
    title: "Paul's second journey",
    summary: "With Silas: through Asia Minor, across to Macedonia and Greece (Acts 15 to 18).",
    routes: [
      {
        id: "paul2",
        label: "Second journey",
        stops: [
          { p: "ae41ab4", name: "Syrian Antioch", refs: "act 15:35-36,40", note: "Paul and Barnabas part, and Paul chooses Silas." },
          { p: "aa401a9", refs: "act 16:1", note: "Back to Derbe." },
          { p: "af0719d", refs: "act 16:1-3", note: "Timothy joins them." },
          { p: "a91c509", refs: "act 16:8-10", note: "The vision of the man of Macedonia." },
          { p: "a68750d", refs: "act 16:11", note: "A straight run by ship to Samothracia." },
          { p: "a6a7150", refs: "act 16:11", note: "They land in Europe at Neapolis." },
          { p: "a49e1d0", refs: "act 16:12-40", note: "Philippi: Lydia, and the jailer." },
          { p: "a4bdea7", refs: "act 17:1", note: "They pass through Amphipolis." },
          { p: "ab20df9", refs: "act 17:1", note: "They pass through Apollonia." },
          { p: "afa9d8e", refs: "act 17:1-9", note: "Three sabbaths in the synagogue, then a riot." },
          { p: "a62fe31", refs: "act 17:10-13", note: "The Bereans search the scriptures daily." },
          { p: "a1fe6e7", refs: "act 17:15-34", note: "Athens: on Mars' hill." },
          { p: "a6f437a", refs: "act 18:1-11", note: "A year and a half in Corinth." },
          { p: "aa31dd3", refs: "act 18:18", note: "Paul has his head shorn at Cenchrea, for a vow." },
          { p: "a5feb15", refs: "act 18:19-21", note: "A short first visit to Ephesus." },
          { p: "a58735e", refs: "act 18:22", note: "He lands at Caesarea." },
          { p: "ae41ab4", name: "Syrian Antioch", refs: "act 18:22", note: "Back to Antioch." },
        ],
      },
    ],
  },
  {
    id: "paul3",
    group: "Paul",
    era: "roman",
    title: "Paul's third journey",
    summary: "Through Galatia and Phrygia to Ephesus, on to Macedonia and Greece, and back to Jerusalem (Acts 18 to 21).",
    routes: [
      {
        id: "paul3",
        label: "Third journey",
        stops: [
          { p: "ae41ab4", name: "Syrian Antioch", refs: "act 18:22-23", note: "He sets out again from Antioch." },
          { p: "a0f440a", refs: "act 18:23", note: "Through Galatia and Phrygia (a region: the dot is approximate).", mark: "approximate", why: "A region: the dot is only roughly where it lay." },
          { p: "a5feb15", refs: "act 19:1-10", note: "Two years in Ephesus." },
          { p: "a69e1b8", refs: "act 20:1", note: "Macedonia (a region).", mark: "approximate", why: "A region: the dot is only roughly where it lay." },
          { p: "a4492a0", name: "Greece", refs: "act 20:2-3", note: "Three months in Greece (a region).", mark: "approximate", why: "A region (Greece): the dot is only roughly where it lay." },
          { p: "a49e1d0", refs: "act 20:6", note: "He sails from Philippi after Passover." },
          { p: "a91c509", refs: "act 20:6-12", note: "Troas: Eutychus." },
          { p: "a0a2ca7", refs: "act 20:13-14", note: "Paul walks to Assos and boards there." },
          { p: "a33910d", refs: "act 20:14", note: "On by ship to Mitylene." },
          { p: "a4c2c75", refs: "act 20:15", note: "They pass Chios." },
          { p: "acf6ec0", refs: "act 20:15", note: "They touch at Samos." },
          { p: "a55027d", refs: "act 20:15-38", note: "Farewell to the Ephesian elders." },
          { p: "a398e5d", refs: "act 21:1", note: "A straight run to Coos." },
          { p: "a4218ee", refs: "act 21:1", note: "Then to Rhodes." },
          { p: "ade301b", refs: "act 21:1-2", note: "At Patara they change ships." },
          { p: "a160272", refs: "act 21:3-6", note: "Seven days with the disciples at Tyre." },
          { p: "abc2af0", refs: "act 21:7", note: "One day with the believers at Ptolemais." },
          { p: "a58735e", refs: "act 21:8-14", note: "At Philip's house; Agabus warns Paul." },
          { p: "a15257a", refs: "act 21:15-17", note: "He arrives in Jerusalem." },
        ],
      },
    ],
  },
  {
    id: "rome",
    group: "Paul",
    era: "roman",
    title: "Paul's voyage to Rome",
    summary: "As a prisoner from Caesarea, through storm and shipwreck on Melita, to Rome (Acts 27 to 28).",
    routes: [
      {
        id: "rome",
        label: "Voyage to Rome",
        stops: [
          { p: "a58735e", refs: "act 25:4; act 27:1-2", note: "Paul, held a prisoner here, is put aboard a ship for Italy." },
          { p: "a98e4d7", name: "Sidon", refs: "act 27:3", note: "At Sidon Julius lets Paul visit his friends." },
          { p: "aa4b3e2", refs: "act 27:5-6", note: "At Myra they change to a ship of Alexandria." },
          { p: "ab793ce", refs: "act 27:7", note: "Slow going past Cnidus." },
          { p: "a1c44ea", refs: "act 27:7", note: "They sail under Crete, past Salmone." },
          { p: "aae626a", refs: "act 27:8-12", note: "Paul advises wintering here; the ship sails on." },
          { p: "aca2b0a", refs: "act 27:16", note: "The storm drives them past Clauda." },
          { p: "a57835d", refs: "act 28:1-10", note: "Shipwrecked on Melita." },
          { p: "a1e3697", refs: "act 28:12", note: "Three days at Syracuse." },
          { p: "a63bb26", refs: "act 28:13", note: "On to Rhegium." },
          { p: "a4488e9", refs: "act 28:13-14", note: "They land at Puteoli and stay seven days." },
          { p: "a121d5e", refs: "act 28:15", note: "Believers from Rome come to meet him at Appii Forum." },
          { p: "afef438", refs: "act 28:15", note: "More meet him at the Three Taverns." },
          { p: "afc8e7a", refs: "act 28:16,30-31", note: "Two years in Rome." },
        ],
      },
    ],
  },
];

/** Resolved, as built into public/places/journeys.json. */
export type JourneyStop = {
  id: string; // OpenBible id/slug (the index's id)
  n: string;
  m?: string;
  x: number;
  y: number;
  c: number;
  /** g: a region (Egypt, Grecia), shown as "the region of"; a: the dot stands for a wider area (an island, a river, a circle of uncertainty). */
  g?: 1;
  a?: 1;
  /** [book, chapter, first verse, last verse] */
  r: [string, number, number, number][];
  note?: string;
  mark?: StopMark;
  why?: string;
};
/** In public/places/<book>.json: per chapter, the journeys that pass through it: [id, title, route, stop]. */
export type ChapterJourneys = Record<string, [string, string, number, number][]>;
export type JourneyRoute = { id: string; label: string; note?: string; stops: JourneyStop[] };
export type Journey = { id: string; title: string; summary: string; group: JourneyGroup; era: string; caution?: string; routes: JourneyRoute[] };
