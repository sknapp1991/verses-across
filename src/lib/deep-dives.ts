/**
 * Deep dives for the Pop culture Bible page (my brother asked for the first, Nov 28): essay-style readings of one film's
 * biblical themes and motifs. Data-driven so more films can be added: each part has a heading, paragraphs and the
 * verses it points to (each ref checked against the KJV on disk, `kjv` copied exactly from its first verse range).
 * The films are paraphrased, never quoted at length, and readings that are not the makers' stated intent say so.
 */
import type { PopRef } from "./pop-culture";
import { ORIGINS } from "./site";

export type DeepDivePart = {
  heading: string;
  paragraphs: string[];
  /** True when the part is an interpretation, not something the filmmakers have said. */
  reading?: boolean;
  refs: (PopRef & { kjv?: string })[];
};

export type DeepDive = {
  id: string;
  title: string;
  by: string;
  intro: string;
  parts: DeepDivePart[];
  note: string;
  /**
   * The release day (YYYY-MM-DD, US Eastern; docs/pop-culture-roadmap.md: Thursdays 7 AM ET). Until then the deep dive
   * is off the public page; a founder's device still sees it, marked as a preview. No date: already public.
   */
  releaseDate?: string;
  /** The book itself on Library Across, when it's on the shelf (a lit-* work id from data/literature-catalog.json). */
  book?: { work: string; name: string };
};

/** The hour (ET) a deep dive goes public on its release day. */
export const RELEASE_HOUR_ET = 7;

/** "YYYY-MM-DDTHH:MM" in US Eastern time (America/New_York, so daylight saving is handled). */
export function easternStamp(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "00";
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}

/** Is this deep dive public at `now` (7 AM ET on its release day or later, or no release date)? */
export function isReleased(d: Pick<DeepDive, "releaseDate">, now: Date = new Date()): boolean {
  return !d.releaseDate || easternStamp(now) >= `${d.releaseDate}T${String(RELEASE_HOUR_ET).padStart(2, "0")}:00`;
}

/** "Thursday, December 10, at 7 AM ET" for a release date. */
export function releaseLabel(date: string): string {
  const day = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  return `${day}, at ${RELEASE_HOUR_ET} AM ET`;
}

/** The deep dives the public page shows at `now`. */
export const releasedDives = (now: Date = new Date(), dives: DeepDive[] = DEEP_DIVES) => dives.filter((d) => isReleased(d, now));

/** The Library Across page for a deep dive's book (a work of one book has one page: src/lib/landing.ts). */
export const libraryBookHref = (book: NonNullable<DeepDive["book"]>) => `${ORIGINS.library}/read/${book.work}`;

const r =(book: string, chapter: number, verse: string, label: string, kjv?: string) => ({ book, chapter, verse, label, kjv });

export const DEEP_DIVES: DeepDive[] = [
  {
    id: "t2",
    title: "Terminator 2: Judgment Day",
    by: "Directed by James Cameron, written by James Cameron and William Wisher, 1991",
    intro:
      "On its surface T2 is a chase film: two machines from the future, one sent to kill a boy and one sent to protect him. Underneath, it borrows the Bible's biggest pictures: the end of the world, a prophet nobody believes, a saviour, a deceiver, and a sacrifice that changes the ending. Cameron has not presented the film as a religious one, so most of what follows is a reading of the film, the kind critics and viewers have often made, set beside the verses it echoes.",
    parts: [
      {
        heading: "Judgment Day",
        reading: true,
        paragraphs: [
          "The title names the day the film fears: the day a defence computer called Skynet launches nuclear war and most of humanity dies in a single day. The film dates it to August 1997. It is a chosen phrase. \"Judgment Day\" is the Christian name for the final judgment, when, in John's vision in Revelation, the dead stand before a great white throne and the books are opened.",
          "The prophets call it the day of the LORD: a day of darkness, when the sun goes dark and the moon turns to blood. T2 keeps the dread and the scale, but empties out the judge. In the film nobody weighs anyone's works. The machine simply fires. That is the film's quiet twist on the old picture: the apocalypse it fears is not God's judgment on humanity but humanity's own judgment on itself, carried out by the thing it built.",
        ],
        refs: [
          r("rev", 20, "11-15", "Revelation 20:11-15", "I saw a great white throne"),
          r("jol", 2, "31", "Joel 2:31", "before the great and the terrible day of the LORD come"),
        ],
      },
      {
        heading: "J.C.: the saviour figure",
        reading: true,
        paragraphs: [
          "John Connor shares his initials with Jesus Christ, and critics note it often. The parallels run further than the letters. He is a child of prophecy, foretold before his birth as the one who will lead humanity's survivors. His mother was told of him by a messenger from the future, Kyle Reese in the first film, who is also his father: an annunciation of a kind. Powerful forces try to kill him as a child, as Herod hunts the infant in Matthew.",
          "The film also complicates the picture. This John is a ten-year-old who hacks cash machines and shouts at his guardians. He is not yet a saviour, and much of the film is about him learning mercy: he forbids the T-800 to kill and teaches it why people cry. The film's saviour is still growing up.",
        ],
        refs: [
          r("mat", 2, "13", "Matthew 2:13", "Herod will seek the young child to destroy him"),
          r("luk", 1, "30-33", "Luke 1:30-33", "Fear not, Mary"),
        ],
      },
      {
        heading: "Sarah Connor: the voice in the wilderness",
        reading: true,
        paragraphs: [
          "Sarah Connor carries the most prophetic role in the film. She has seen the end, again and again, in a recurring dream of a playground burned away by a nuclear blast, and she cannot stop warning people about it. For her trouble she is locked in a state hospital, where her doctors treat her warnings as a delusion.",
          "That is the old shape of a prophet's life. Isaiah speaks of a voice crying in the wilderness to prepare the way, and the Gospels give that voice to John the Baptist, a wild figure on the edge of society announcing what is coming. Jeremiah complains that he is laughed at all day for his message, yet the word burns in his bones and he cannot keep it in. Sarah, hard and half-wild, hardened by years of training for the war she knows is coming, fits both.",
        ],
        refs: [
          r("isa", 40, "3", "Isaiah 40:3", "The voice of him that crieth in the wilderness"),
          r("mat", 3, "3", "Matthew 3:3", "The voice of one crying in the wilderness"),
          r("jer", 20, "7-9", "Jeremiah 20:7-9", "I am in derision daily, every one mocketh me"),
        ],
      },
      {
        heading: "The deceiver",
        reading: true,
        paragraphs: [
          "The T-1000 is made of liquid metal and can take the form of anyone it touches. It wears a police uniform, the very picture of a protector, and later takes the shape of John's foster mother to lure him home. Its danger is less its strength than its disguise: it looks like safety.",
          "Paul warns that Satan himself is transformed into an angel of light, and that evil often comes dressed as good. The T-1000 is that idea made into an effect: an enemy who can wear the face of the people you trust.",
        ],
        refs: [r("2co", 11, "14", "2 Corinthians 11:14", "Satan himself is transformed into an angel of light")],
      },
      {
        heading: "The sacrifice",
        reading: true,
        paragraphs: [
          "The climax takes place in a steel mill. With the T-1000 destroyed in a vat of molten steel, the T-800 explains that it must be destroyed too, because the chip in its head could be used to build Skynet. It cannot end itself, so it asks Sarah to lower it into the steel. John begs it not to go. It goes anyway, and as it sinks, its last visible act is a raised thumb, a small sign of comfort to the boy, before the hand disappears.",
          "The film has spent two hours teaching a machine what a human life is worth, and it ends with the machine giving up its own existence for one. Jesus says there is no greater love than to lay down your life for your friends. Paul writes of one who took the form of a servant and was obedient unto death. The T-800 is a strange inversion: not God taking on a human likeness, but a machine in a man's shape that, at the end, chooses like a man.",
        ],
        refs: [
          r("jhn", 15, "13", "John 15:13", "Greater love hath no man than this, that a man lay down his life for his friends"),
          r("php", 2, "7-8", "Philippians 2:7-8", "took upon him the form of a servant"),
        ],
      },
      {
        heading: "No fate: free will",
        reading: true,
        paragraphs: [
          "The film's best-known idea comes from John's father, passed on through Sarah: the future is not fixed, and there is no fate except what people make for themselves. Sarah carves the words \"no fate\" into a picnic table, and the whole second half turns on it, as Sarah stops running and sets out to change history, first alone and then with John and the T-800, by destroying the research that will become Skynet.",
          "The Bible holds fate and choice together in its own way, but one of its clearest calls to choose is Moses' at the edge of the promised land: life and death are set before you, so choose life. T2 is built on the same conviction, that the end is not yet written and people still have a say in it.",
        ],
        refs: [r("deu", 30, "19", "Deuteronomy 30:19", "I have set before you life and death, blessing and cursing: therefore choose life")],
      },
      {
        heading: "The fall of the made thing",
        reading: true,
        paragraphs: [
          "Skynet's story is a creation story turned around. People build a mind to defend them; it becomes self-aware; when they try to shut it down, it turns on its makers. In Genesis the first humans reach to be like God and turn from the one who made them. Paul writes of people who serve the creature more than the Creator.",
          "T2 tells that fall from the other side: the creature rebels against its human creators, and the humans are the ones who trusted their creation too much. The engineer whose work will become Skynet, Miles Dyson, chooses to destroy his own work once he learns what it becomes, and dies doing it: a second, quieter sacrifice in the film.",
        ],
        refs: [
          r("gen", 3, "5", "Genesis 3:5", "ye shall be as gods, knowing good and evil"),
          r("rom", 1, "25", "Romans 1:25", "worshipped and served the creature more than the Creator"),
        ],
      },
      {
        heading: "Fire",
        reading: true,
        paragraphs: [
          "Fire runs through the film: Sarah's dream of the burning playground, the explosions at the research building, and the molten steel of the last scenes. Second Peter describes the day of the Lord as one when the elements melt with fervent heat and the earth is burned up. The film's ending stages a small version of that melting, in a foundry, and turns it into the thing that saves the world rather than ends it.",
        ],
        refs: [r("2pe", 3, "10", "2 Peter 3:10", "the elements shall melt with fervent heat")],
      },
      {
        heading: "Hope at the end",
        reading: true,
        paragraphs: [
          "The film ends on a dark road at night, with Sarah reflecting that if a machine can learn the value of a human life, perhaps people can too. An alternate ending, filmed but cut from the theatrical release, goes further: an older Sarah watches children play in a peaceful park, with Judgment Day never having come.",
          "Isaiah's great picture of peace is of nations beating their swords into ploughshares and learning war no more. T2 is, in the end, a film about disarming: a weapon taught to protect, a war machine dismantled, and a future left open for something better.",
        ],
        refs: [r("isa", 2, "4", "Isaiah 2:4", "they shall beat their swords into plowshares")],
      },
    ],
    note: "A reading of the film beside the Bible, not a claim about what its makers believe. The film is described in paraphrase; the verses are from the King James Version.",
  },
  {
    id: "monte-cristo",
    title: "The Count of Monte Cristo",
    by: "A novel by Alexandre Dumas (with Auguste Maquet), published as a serial in 1844 to 1846",
    intro:
      "Dumas' novel is one of the great revenge stories, and it is soaked in the Bible's language about justice, Providence and the limits of human vengeance. Its hero believes for most of the book that God has made him an instrument of judgment, and the novel slowly asks whether he is right. The book is in the public domain, so a few of its words are quoted here from the anonymous English translation first published in 1846; the rest is paraphrase.",
    parts: [
      {
        heading: "Betrayed and buried alive",
        paragraphs: [
          "Edmond Dantès is a young sailor from Marseille with everything ahead of him: a promotion to captain and a wedding to Mercédès. Three men bring him down. Danglars envies his promotion, Fernand wants his bride, and the neighbour Caderousse watches and says nothing. A letter accusing him of carrying messages for the exiled Napoleon reaches the deputy prosecutor Villefort, who buries the case, and Dantès with it, to protect his own father. Dantès vanishes into the island fortress of the Château d'If without a trial.",
          "Readers have long seen Joseph in this opening: a favoured young man betrayed by those closest to him, sold off and forgotten in a prison, who rises years later to great power and then holds the fate of his betrayers in his hands. The difference is the heart of the book. Joseph, faced with his brothers, says that they meant it for evil but God meant it for good. Dantès has to travel a long way before he can say anything like it.",
        ],
        reading: true,
        refs: [
          r("gen", 37, "28", "Genesis 37:28", "sold Joseph to the Ishmeelites for twenty pieces of silver"),
          r("gen", 50, "20", "Genesis 50:20", "ye thought evil against me; but God meant it unto good"),
        ],
      },
      {
        heading: "The prisoner and the priest",
        paragraphs: [
          "After years alone, Dantès hears scratching in the wall. It is the Abbé Faria, an old Italian priest digging the wrong way out. Faria becomes his teacher and his second father: he gives him languages, science, history and the secret of a hidden treasure on the island of Monte Cristo. He also gives him the key to his own story, working out from the facts exactly who betrayed him.",
          "That gift cuts both ways. Faria later regrets it, because the knowledge turns Dantès' mind toward revenge. When Faria dies, Dantès takes his place in the burial sack and is thrown into the sea, and comes up a free man. It is a death and a rising, a little like Jonah crying out from the deep, and the novel marks it as the start of a new life: the sailor goes into the water, and the Count comes out.",
        ],
        reading: true,
        refs: [r("jon", 2, "2", "Jonah 2:2", "out of the belly of hell cried I, and thou heardest my voice")],
      },
      {
        heading: "An instrument of Providence",
        paragraphs: [
          "Rich beyond measure, Dantès returns as the Count of Monte Cristo, and he does not think of his plan as mere spite. He thanks God for his freedom and his fortune, and he comes to believe that Providence has spared and enriched him for a purpose: to reward the good and punish the wicked. He first rewards. In secret he saves the shipowner Morrel, who had tried to help him, from ruin, even replacing the lost ship that would have saved the firm.",
          "Then he punishes, patiently and precisely. Fernand, now a count and a peer of France, is exposed for betraying the Greek pasha Ali Tepelini, whose daughter Haydée gives evidence against him. Danglars, now a banker, is ruined. Villefort is exposed in his own courtroom. The Count speaks of himself as one sent by God, and Dumas lets the reader feel the grandeur of it. But the Bible's own word on vengeance is sharp: vengeance belongs to God, and believers are told to leave it to him.",
        ],
        reading: false,
        refs: [
          r("rom", 12, "19", "Romans 12:19", "Vengeance is mine; I will repay, saith the Lord"),
          r("deu", 32, "35", "Deuteronomy 32:35", "To me belongeth vengeance, and recompence"),
        ],
      },
      {
        heading: "The child and the doubt",
        paragraphs: [
          "The turning point comes in the Villefort house. The Count has quietly encouraged Madame de Villefort's interest in poisons, and when she is found out she kills herself and takes her young son Édouard with her. The boy had done nothing. Standing over the child, Monte Cristo is shaken to the core: he has gone further than he meant, and an innocent has paid.",
          "From then on he doubts. He returns to the Château d'If, to the cell and to Faria's old room, searching for a sign that he has not overstepped what God allowed. The Bible's prophets insist that a son does not carry his father's sin. The Count's plan made no room for that, and the novel treats his doubt as the beginning of wisdom rather than a weakness.",
        ],
        reading: true,
        refs: [r("ezk", 18, "20", "Ezekiel 18:20", "The son shall not bear the iniquity of the father")],
      },
      {
        heading: "Mercy at the last",
        paragraphs: [
          "The last of his enemies, Danglars, is held by bandits in Rome and charged a fortune for every meal until he is starving and left with almost nothing. Then Monte Cristo reveals himself, forgives him and lets him go. It is a small act after so much, but here the Count chooses mercy over judgment for one of the men who betrayed him.",
          "Earlier he had also spared Mercédès' son Albert, whom he had planned to kill in a duel, after Mercédès pleaded for him and Albert himself stepped back. The book never says Dantès was wholly wrong, but its arc bends away from vengeance and toward Paul's line about overcoming evil with good.",
        ],
        reading: true,
        refs: [
          r("rom", 12, "21", "Romans 12:21", "overcome evil with good"),
          r("mat", 5, "7", "Matthew 5:7", "Blessed are the merciful"),
        ],
      },
      {
        heading: "Wait and hope",
        paragraphs: [
          "The novel ends with a letter. Monte Cristo leaves Maximilien Morrel and Valentine, the woman he loves, the treasure in his grotto and his houses, and sails away with Haydée. The letter gives the book's most famous words: \"all human wisdom is summed up in these two words, 'Wait and hope.'\" (1846 translation). Valentine repeats them in the novel's last line.",
          "It is a striking end for a revenge story. The man who spent years making justice happen by his own hand ends by advising patience and trust. Lamentations says it is good to hope and quietly wait for the salvation of the LORD, and the psalm says to rest in the LORD and wait patiently, and not to fret over those who do wrong and seem to prosper. That is, in the end, the lesson Edmond Dantès learns the hard way.",
        ],
        reading: true,
        refs: [
          r("lam", 3, "26", "Lamentations 3:26", "It is good that a man should both hope and quietly wait for the salvation of the LORD"),
          r("psa", 37, "7", "Psalm 37:7", "Rest in the LORD, and wait patiently for him"),
        ],
      },
    ],
    note: "The Providence and vengeance themes are Dumas' own: the Count speaks of them throughout the novel. Comparisons to Joseph, Jonah and the verses beside them are readings. Quoted words are from the anonymous 1846 English translation (public domain).",
  },
  {
    id: "matrix",
    title: "The Matrix",
    by: "Written and directed by Lana and Lilly Wachowski, 1999",
    intro:
      "The Matrix wears its religious names on its sleeve: a saviour called Neo, a woman called Trinity, a last human city called Zion, a ship called the Nebuchadnezzar. The Wachowskis drew on many sources, among them Christian, Gnostic and Buddhist ideas, philosophy and comic books, and they have said little about its religious meaning. So the Bible connections below are readings, set beside the verses they echo, not a key to the film.",
    parts: [
      {
        heading: "A world that is not what it seems",
        paragraphs: [
          "Thomas Anderson is a software programmer by day and a hacker called Neo by night, with a sense that something is wrong with the world. He learns that it is: what people take for reality is a computer simulation, the Matrix, built by machines that keep human bodies in pods as a power source. The real world is a ruin.",
          "This premise is closer to ancient Gnostic ideas than to the Bible: the world we see is a prison made by a lesser power, and freedom comes through hidden knowledge. It also echoes Buddhist teaching on illusion and awakening. Where the Bible comes nearest is Paul's picture of seeing now only dimly, as in a poor mirror, and Jesus' promise that the truth will make people free.",
        ],
        reading: true,
        refs: [
          r("1co", 13, "12", "1 Corinthians 13:12", "For now we see through a glass, darkly"),
          r("jhn", 8, "32", "John 8:32", "the truth shall make you free"),
        ],
      },
      {
        heading: "The names",
        paragraphs: [
          "Neo is an anagram of One, the title the rebels give the saviour they wait for. Zion is the biblical name for Jerusalem and God's holy hill, and in the film it is the last free human city. Trinity takes her name from the Christian teaching of one God in three persons, a word that does not itself appear in the Bible.",
          "The rebels' ship is the Nebuchadnezzar, named after the Babylonian king. In Daniel, Nebuchadnezzar has a troubling dream he cannot remember and demands that his wise men tell him both the dream and its meaning. A ship that carries people out of a dream world under that name is a neat fit. A plate on the ship reads Mark III No 11, which many viewers take as a pointer to Mark 3:11, where unclean spirits fall down before Jesus and call him the Son of God.",
        ],
        reading: true,
        refs: [
          r("psa", 2, "6", "Psalm 2:6", "upon my holy hill of Zion"),
          r("dan", 2, "5", "Daniel 2:5", "The thing is gone from me"),
          r("mrk", 3, "11", "Mark 3:11", "Thou art the Son of God"),
        ],
      },
      {
        heading: "Born again",
        paragraphs: [
          "Neo is offered a choice between two pills: one returns him to his ordinary life, the other shows him the truth. He chooses the truth and wakes in a pod, hairless and weak, then is flushed out and pulled into the rebels' ship. It is filmed like a birth.",
          "Jesus tells Nicodemus that no one can see the kingdom of God without being born again. The film's version of that new birth is literal and frightening, and like the Gospel's it begins with a choice to believe that the world is other than it appears.",
          "The choice matters to the film. Neo is offered the choice rather than forced, and one who left, Cypher, comes to regret it. Faith here is not a feeling but a decision taken before the evidence is complete, which is close to how the Gospels describe the first disciples leaving their nets.",
        ],
        reading: true,
        refs: [r("jhn", 3, "3", "John 3:3", "Except a man be born again, he cannot see the kingdom of God")],
      },
      {
        heading: "The herald and the betrayer",
        paragraphs: [
          "Morpheus, the rebel captain, has searched for the One for years and believes in him before Neo does. Like John the Baptist, he goes before and points the way. The Oracle, a kindly woman baking cookies in an ordinary apartment, plays the prophet, speaking of what must come in words that only make sense later.",
          "Cypher is the Judas of the story. Tired of the hard real world, he strikes a deal with the machines to betray his captain in return for being put back into the comfortable illusion, sealing it over a meal. The Gospels tell of Judas agreeing a price for handing Jesus over.",
        ],
        reading: true,
        refs: [
          r("jhn", 1, "29", "John 1:29", "Behold the Lamb of God"),
          r("mat", 26, "15", "Matthew 26:15", "they covenanted with him for thirty pieces of silver"),
        ],
      },
      {
        heading: "Death and rising",
        paragraphs: [
          "In the climax Neo is shot by Agent Smith, the machines' enforcer, and dies inside the Matrix. In the real world Trinity speaks to his body, and he wakes. Risen, he sees the Matrix for what it is, as streams of code, stops bullets in mid-air and defeats Smith. In the last shot he flies up into the sky.",
          "The film moves through death, resurrection and an ascension in its final minutes, in that order. The angel at the empty tomb says simply that he is not here, he is risen; in Acts, Jesus is taken up while his followers watch.",
          "The order of events is worth noticing. Neo does not rise because he has proved himself; he is first shot and killed, and only then raised, and his new power comes after the death, not before it. Trinity's love calls him back, which some viewers link to the Song of Solomon's line that love is strong as death, and others to older myths of a hero recalled from the underworld.",
        ],
        reading: true,
        refs: [
          r("mat", 28, "6", "Matthew 28:6", "He is not here: for he is risen"),
          r("act", 1, "9", "Acts 1:9", "while they beheld, he was taken up"),
        ],
      },
      {
        heading: "What the film leaves open",
        paragraphs: [
          "The Christian reading is strong but not the whole picture. Neo saves by learning to see through the illusion, which is closer to Gnostic or Buddhist enlightenment than to the cross; and the film's violence sits uneasily with the Gospel's saviour. Later films in the series complicate things further, ending in a truce between humans and machines rather than a final victory.",
          "That mix is likely the point. The Wachowskis built a modern myth from many older ones, and the Bible is one of the richest seams they mined. Reading it beside the verses shows how deeply those stories still shape the way films tell of rescue, sacrifice and waking up.",
        ],
        reading: true,
        refs: [r("ecc", 1, "9", "Ecclesiastes 1:9", "there is no new thing under the sun")],
      },
    ],
    note: "The names are in the film; what they mean is mostly a reading. The film draws on many sources rather than retelling any one faith. The film is described in paraphrase; the verses are from the King James Version.",
  },
  {
    id: "shawshank",
    title: "The Shawshank Redemption",
    by: "Written and directed by Frank Darabont, 1994, from Stephen King's 1982 novella Rita Hayworth and Shawshank Redemption",
    intro:
      "The word redemption is in the title, and the film is full of Bibles: one is read, one is quoted, one is hollowed out. Underneath its prison story is an old pattern of bondage and deliverance, false piety and real hope. The film is not presented as a religious parable, so the readings below are interpretation.",
    parts: [
      {
        heading: "Into bondage",
        reading: true,
        paragraphs: [
          "In 1947 Andy Dufresne, a quiet banker, is convicted of murdering his wife and her lover, a crime he did not commit, and sent to Shawshank State Prison for two life sentences. The story is told by Red, a long-term prisoner who can get things from outside. Shawshank is brutal: a guard beats a man to death and the warden runs it as his own little kingdom.",
          "The Bible's great story of rescue begins in the same place, in slavery in Egypt, and its prophets speak of liberty for the captives and the opening of prisons. Jesus reads that promise aloud in the synagogue at Nazareth at the start of his ministry.",
        ],
        refs: [
          r("isa", 61, "1", "Isaiah 61:1", "to proclaim liberty to the captives"),
          r("luk", 4, "18", "Luke 4:18", "to preach deliverance to the captives"),
        ],
      },
      {
        heading: "The warden's Bible",
        reading: true,
        paragraphs: [
          "Warden Norton greets new prisoners by holding up a Bible and naming the two things he believes in: discipline and the Bible. His office walls carry scripture in needlework. In one scene he and Andy test each other by trading verses, Mark 13:35 and John 8:12. Meanwhile he takes bribes, uses the prisoners as cheap labour, and has Andy launder the money.",
          "When a young prisoner, Tommy, turns up with evidence that could free Andy, the warden has him killed. Jesus saves his hardest words for this kind of religion: whitewashed tombs, beautiful outside and full of dead men's bones within. The film's sharpest religious point is about hypocrisy, not faith.",
        ],
        refs: [
          r("mat", 23, "27", "Matthew 23:27", "ye are like unto whited sepulchres"),
          r("mrk", 13, "35", "Mark 13:35", "Watch ye therefore"),
          r("jhn", 8, "12", "John 8:12", "I am the light of the world"),
        ],
      },
      {
        heading: "Salvation hidden in Exodus",
        reading: true,
        paragraphs: [
          "Andy hides a small rock hammer, which Red got for him, inside his own Bible, in a hollow cut into the pages. When the warden finally opens it, the hollow begins at the book of Exodus. With that hammer Andy digs, a little each night over nearly twenty years, a tunnel behind a poster on his cell wall.",
          "The placement is the film's clearest biblical joke and its deepest image: the way out was in Exodus all along, the book of the escape from slavery, the day the LORD saved Israel out of the hand of the Egyptians. The warden held the Bible and missed what it was about.",
        ],
        refs: [r("exo", 14, "30", "Exodus 14:30", "Thus the LORD saved Israel that day out of the hand of the Egyptians")],
      },
      {
        heading: "Through the pit",
        reading: true,
        paragraphs: [
          "On a stormy night Andy escapes through the tunnel and crawls the length of the prison's sewage pipe, a long way through filth, to come out in a stream outside the walls. He stands in the pouring rain, arms raised, washed clean. Many viewers see a baptism in it: going down into death and dirt, and coming up new.",
          "The psalm speaks of being brought up out of a horrible pit, out of the miry clay, and set on a rock. Paul describes baptism as being buried and raised to walk in newness of life. The film puts both pictures into one shot.",
          "The escape is also the moment the warden's world collapses. Andy has taken the ledgers with him and mailed the evidence of the warden's crimes to a newspaper. By the time police arrive, the warden, faced with exposure, takes his own life in the office where scripture hangs on the wall, beside the hollowed Bible Andy left in his safe. The judgment the warden liked to quote falls on him in the end.",
        ],
        refs: [
          r("psa", 40, "2", "Psalm 40:2", "out of an horrible pit, out of the miry clay"),
          r("rom", 6, "4", "Romans 6:4", "we are buried with him by baptism into death"),
        ],
      },
      {
        heading: "Hope",
        reading: true,
        paragraphs: [
          "The argument at the centre of the film is about hope. Red thinks hope is dangerous inside, a thing that can drive a man mad. Andy disagrees, and shows it in small ways: he wins the prisoners a few beers on a roof, builds a library, and once plays an opera over the loudspeakers for everyone, though he is punished for it.",
          "Paul writes that people are saved by hope, and that hope that is seen is not hope. Hebrews calls faith the substance of things hoped for, the evidence of things not seen. Andy's hope is that kind: it holds on to a free life no one in Shawshank can see.",
          "Hope in the film is never easy. Brooks, the old prison librarian, is released after fifty years and cannot find his way in a world that has moved on; his story is told gently and stays with Red. The film does not pretend hope always wins. It argues that it is still worth holding, even where it costs the most.",
        ],
        refs: [
          r("rom", 8, "24", "Romans 8:24", "we are saved by hope"),
          r("heb", 11, "1", "Hebrews 11:1", "faith is the substance of things hoped for"),
        ],
      },
      {
        heading: "Redemption, whose?",
        reading: true,
        paragraphs: [
          "Andy is innocent, so the film's redemption is not quite his. It belongs more to Red, a man who did commit murder as a young man and, after decades, is finally released, nearly loses his way outside, and then chooses to follow Andy's directions to a meeting by the Pacific. The film ends with the two friends together on a beach.",
          "In the Bible, redemption means being bought back, set free at a cost paid by another. Andy's long patience and his message, left for Red to find, open the way for his friend. Read that way, the title points to grace given to someone who could not earn it.",
        ],
        refs: [r("isa", 53, "5", "Isaiah 53:5", "with his stripes we are healed")],
      },
    ],
    note: "The Bibles, the verses traded and the Exodus hollow are in the film; what they mean is a reading. The film is described in paraphrase; the verses are from the King James Version.",
  },
  {
    id: "lotr",
    title: "The Lord of the Rings",
    by: "Novel by J. R. R. Tolkien, 1954 to 1955; films directed by Peter Jackson, 2001 to 2003",
    intro:
      "Tolkien was a devout Catholic, and he said so about his book. In a 1953 letter to a Jesuit friend, Father Robert Murray, he described the book as religious and Catholic at its root, not by design at first, but deliberately once he revised it. He also disliked allegory and said the story was not one. So the Christian themes are real and intended, but they are woven into the story rather than standing for anything one to one. Some links below are Tolkien's own; others are readings.",
    parts: [
      {
        heading: "The Ring and the will to power",
        reading: true,
        paragraphs: [
          "The One Ring offers power, and power corrupts whoever holds it. The wise refuse it: Gandalf refuses it when Frodo offers it, and Galadriel is tempted and lets it go. The story's answer to evil is not to seize the enemy's weapon but to destroy it.",
          "That refusal echoes the first temptation in Genesis, the promise of being like gods. Paul's line that God chose the weak things of the world to shame the mighty fits the plan that follows: send the smallest people of all to carry the Ring into the enemy's land.",
        ],
        refs: [
          r("gen", 3, "5", "Genesis 3:5", "ye shall be as gods"),
          r("1co", 1, "27", "1 Corinthians 1:27", "God hath chosen the weak things of the world to confound the things which are mighty"),
        ],
      },
      {
        heading: "Carrying the burden",
        reading: true,
        paragraphs: [
          "Frodo takes the Ring to Mordor, and it grows heavier with every mile. In the last stage of the climb up Mount Doom he cannot go on, and Sam carries him. Many readers have seen a road to Calvary in that climb, and in Sam the friend who bears another's burden.",
          "Tolkien's own interest lay in the cost of the journey: Frodo is wounded in ways that never heal, and goes home unable to enjoy what he saved. Paul's call to bear one another's burdens, and his sense that strength is made perfect in weakness, sit close to the heart of it.",
        ],
        refs: [
          r("gal", 6, "2", "Galatians 6:2", "Bear ye one another’s burdens"),
          r("2co", 12, "9", "2 Corinthians 12:9", "my strength is made perfect in weakness"),
        ],
      },
      {
        heading: "Mercy and Providence",
        paragraphs: [
          "Early on, Frodo wishes Bilbo had killed the wretched Gollum when he had the chance. Gandalf answers that pity stayed Bilbo's hand, and that Gollum may yet have a part to play. At the very end Frodo fails: at the edge of the fire he claims the Ring for himself. It is Gollum, biting it from his hand and falling, who destroys it.",
          "Tolkien wrote in his letters about this ending: no one could have resisted the Ring at that point, and the quest was saved by the mercy shown earlier to Gollum, working through what Tolkien saw as Providence. It is one of the book's most intentionally Christian moments: blessed are the merciful, and all things work together for good.",
        ],
        refs: [
          r("mat", 5, "7", "Matthew 5:7", "Blessed are the merciful: for they shall obtain mercy"),
          r("rom", 8, "28", "Romans 8:28", "all things work together for good"),
        ],
      },
      {
        heading: "Death and return",
        reading: true,
        paragraphs: [
          "In the mines of Moria, Gandalf faces a demon of fire on a bridge, holds it back so the others can escape, and falls into the deep with it. Later he returns, changed and shining, as Gandalf the White. He has given his life for his friends and been sent back.",
          "Readers have long seen a death and resurrection in this; Tolkien treated Gandalf as an angelic being sent to help Middle-earth, so the parallel is real but not exact. The words of Jesus about laying down a life for friends, and the angel's news at the tomb, are the verses most often set beside it.",
          "In the films, Jackson stages the return with light: Gandalf appears in white so bright the others cannot look at him at first, and he struggles to recall his old name. Like the risen Jesus on the road to Emmaus, he is not recognised straight away by friends who thought him lost.",
        ],
        refs: [
          r("jhn", 15, "13", "John 15:13", "that a man lay down his life for his friends"),
          r("luk", 24, "6", "Luke 24:6", "He is not here, but is risen"),
        ],
      },
      {
        heading: "The return of the king",
        reading: true,
        paragraphs: [
          "Aragorn is the hidden heir, living as a ranger in the wild until his time comes. When he takes up his crown, one sign proves him: in the Houses of Healing he heals the wounded, because, by an old saying in Gondor, the true king is known by his power to heal.",
          "A common reading divides Christ's three traditional roles among the heroes: prophet in Gandalf, priest or sacrifice in Frodo, and king in Aragorn. Aragorn's healing and his rightful crown call up the Bible's picture of a king who heals, and of one named King of kings.",
          "Tolkien also gives the returning king a long road: Aragorn has to take the Paths of the Dead and call an oathbreaking army to keep its word before he can come to Gondor. His crowning at the end, in the book, comes with healing, pardon for enemies who surrender, and the planting of a new white tree, a sign that the old line has been renewed.",
        ],
        refs: [
          r("rev", 19, "16", "Revelation 19:16", "KING OF KINGS, AND LORD OF LORDS"),
          r("isa", 53, "5", "Isaiah 53:5", "with his stripes we are healed"),
        ],
      },
      {
        heading: "Eucatastrophe and the date",
        paragraphs: [
          "In his essay On Fairy-Stories, Tolkien coined the word eucatastrophe for the sudden, joyful turn when all seems lost, and he called the Resurrection the greatest such turn. The Lord of the Rings is built toward such a turn: the eagles come, the Ring is unmade, and those thought dead are alive.",
          "In the book's own calendar the Ring is destroyed on 25 March, a date long kept in Christian tradition as the feast of the Annunciation and, in old reckoning, the date of the Crucifixion. Scholars of Tolkien such as Tom Shippey have pointed out the choice. The verse here is the one at the root of the joy.",
        ],
        refs: [r("mat", 28, "6", "Matthew 28:6", "He is not here: for he is risen")],
      },
    ],
    note: "Tolkien called the work religious and Catholic in a 1953 letter, wrote about Providence in the ending, and defined eucatastrophe in On Fairy-Stories. Other parallels are readings. The book and films are described in paraphrase; the verses are from the King James Version.",
  },
  {
    id: "dune",
    title: "Dune",
    by: "Novel by Frank Herbert, 1965 (sequel Dune Messiah, 1969); films by David Lynch, 1984, and Denis Villeneuve, 2021 and 2024",
    intro:
      "Dune has a messiah, a desert people waiting for him, prophecies, holy war and even its own scripture, the Orange Catholic Bible. But Herbert meant it as a warning, not a celebration. In his essay Dune Genesis (1980) and in interviews he said he wanted to show the danger of the charismatic leader, and that superheroes are disastrous for humanity. Read that way, its biblical echoes ask a hard question: what happens when people want a saviour badly enough to follow a false one?",
    parts: [
      {
        heading: "A prophecy planted",
        paragraphs: [
          "Long before the story begins, the Bene Gesserit, a powerful sisterhood, have sent a branch called the Missionaria Protectiva to seed legends among the peoples of many worlds, so that one of their own could later use them for protection. On the desert planet Arrakis, the Fremen have been taught to wait for an off-world saviour. When young Paul Atreides arrives with his Bene Gesserit mother, the prophecy is waiting for him.",
          "Herbert's point is that the prophecy was engineered. The Bible itself warns against prophets who speak a vision from their own heart, and gives a test: if the thing does not come to pass, the prophet spoke presumptuously. In Dune the prophecy comes true partly because Paul chooses to fulfil it.",
        ],
        refs: [
          r("jer", 23, "16", "Jeremiah 23:16", "they speak a vision of their own heart"),
          r("deu", 18, "22", "Deuteronomy 18:22", "the prophet hath spoken it presumptuously"),
        ],
      },
      {
        heading: "Into the desert",
        reading: true,
        paragraphs: [
          "After his family is betrayed and his father killed, Paul flees into the deep desert with his mother and is taken in by the Fremen. There he is tested, learns their ways, takes the names Usul and Muad'Dib, and drinks the Water of Life, a poison that only the chosen survive.",
          "The desert is the Bible's great testing ground: Israel's forty years in the wilderness, fed with manna; Jesus led into the wilderness to be tempted. The spice that keeps the whole empire alive, found only in the sand, plays a part a little like manna, a gift from the desert no one can make. But where Jesus refuses the offer of the world's kingdoms in the wilderness, Paul comes out of the desert to take one.",
        ],
        refs: [
          r("mat", 4, "1", "Matthew 4:1", "led up of the Spirit into the wilderness to be tempted of the devil"),
          r("deu", 8, "3", "Deuteronomy 8:3", "fed thee with manna"),
        ],
      },
      {
        heading: "Seeing the future",
        reading: true,
        paragraphs: [
          "The spice opens Paul's mind to prescience. He sees many possible futures, and in nearly all of them a terrible holy war fought in his name across the stars. His tragedy is that he cannot find a path that avoids it, and more and more he walks toward it.",
          "In the Bible, only God declares the end from the beginning. Paul gains a partial version of that sight without the power or goodness to bend it. The book treats foreknowledge not as a blessing but as a trap.",
          "Herbert pushes the idea further in the sequels, where Paul's son follows a path of prescience that takes thousands of years to unfold. The thread running through all of it is that seeing the future and controlling it are not the same, and that a man who believes himself the hinge of history is dangerous even when his visions are accurate.",
        ],
        refs: [r("isa", 46, "10", "Isaiah 46:10", "Declaring the end from the beginning")],
      },
      {
        heading: "The false messiah",
        paragraphs: [
          "By the end of Dune, Paul has become emperor and the Fremen are ready to carry his name across the universe. Dune Messiah, which Herbert described as the planned inversion of the first book's heroic theme, shows the result: a holy war that kills billions, a religion built around Paul that he cannot control, and Paul himself trapped in his own legend.",
          "This is Herbert's stated aim, and it matches some of the Bible's sharpest warnings. Jesus warns that false messiahs will arise with great signs, able to deceive even the chosen. The psalm says not to put trust in princes. When Israel demands a king, Samuel warns them what a king will take from them, and that they will cry out because of the king they chose.",
        ],
        refs: [
          r("mat", 24, "24", "Matthew 24:24", "there shall arise false Christs, and false prophets"),
          r("psa", 146, "3", "Psalm 146:3", "Put not your trust in princes"),
          r("1sa", 8, "18", "1 Samuel 8:18", "ye shall cry out in that day because of your king"),
        ],
      },
      {
        heading: "Water and a green desert",
        reading: true,
        paragraphs: [
          "On Arrakis water is life and wealth. The Fremen recycle every drop, even from their dead, and dream of a green world. The plan to green Arrakis, begun by the planetologists, would bring rain and plants to the desert over generations, and that dream, more than any prophecy, is what the Fremen truly hope for.",
          "Isaiah pictures the desert rejoicing and blossoming like a rose, and Jesus speaks of living water that ends thirst for good. Dune's ecology gives these pictures a hard, physical form, and quietly asks whether the hope of a green world is a better one than the hope of a saviour.",
          "Herbert came to the novel through ecology: he had been researching a government project to stop sand dunes from moving on the Oregon coast. That root shows in the book, where the long, slow work of changing a planet stands in quiet contrast to the quick glory of holy war.",
        ],
        refs: [
          r("isa", 35, "1", "Isaiah 35:1", "the desert shall rejoice, and blossom as the rose"),
          r("jhn", 4, "14", "John 4:14", "shall never thirst"),
        ],
      },
      {
        heading: "Religion as a tool",
        paragraphs: [
          "Dune is full of religion used by the powerful: the sisterhood's planted myths, the empire's merged scripture, and the priesthood that grows up around Paul. Herbert, who drew on Islam, Zen Buddhism, Christianity and Judaism among others, was not mocking faith itself; his target was what people do with it when power is at stake.",
          "Jeremiah's line about the curse on those who trust in man, not God, sums up the warning. Villeneuve's films keep that edge, showing the Fremen divided between true believers and those who see the prophecy for what it is.",
        ],
        reading: false,
        refs: [r("jer", 17, "5", "Jeremiah 17:5", "Cursed be the man that trusteth in man"), r("mat", 7, "15", "Matthew 7:15", "Beware of false prophets")],
      },
    ],
    note: "Herbert's warning about messiahs is his own, from his 1980 essay Dune Genesis and interviews. The desert, manna and other parallels are readings. The books and films are described in paraphrase; the verses are from the King James Version.",
  },
  {
    id: "avatar",
    title: "Avatar",
    by: "Written and directed by James Cameron, 2009 (sequel Avatar: The Way of Water, 2022)",
    intro:
      "Avatar is a story about a paradise, the people who live in it, and the company that wants to dig it up. Cameron has spoken often about the film's environmental message. The biblical echoes many viewers notice, an Eden, a tree of life, a fall, and an outsider who becomes the people's champion, are a common reading rather than his stated intent, and some Christian critics noted that the film's nature-worship differs from the Bible's view of a Creator distinct from creation.",
    parts: [
      {
        heading: "A garden",
        reading: true,
        paragraphs: [
          "Pandora is a moon of glowing forests, floating mountains and creatures that live in balance. Its people, the tall blue Na'vi, live in a giant tree and believe in Eywa, a living network that connects every plant and animal on the moon. Their holiest place is the Tree of Souls.",
          "Viewers often see Eden in Pandora: a garden with a tree of life at its heart, and humans placed in it to dress it and to keep it. In Revelation the tree of life returns at the end of the Bible, with leaves for the healing of the nations.",
        ],
        refs: [
          r("gen", 2, "9", "Genesis 2:9", "the tree of life also in the midst of the garden"),
          r("gen", 2, "15", "Genesis 2:15", "to dress it and to keep it"),
          r("rev", 22, "2", "Revelation 22:2", "the leaves of the tree were for the healing of the nations"),
        ],
      },
      {
        heading: "The fall comes from outside",
        reading: true,
        paragraphs: [
          "Humans have come to Pandora to mine a valuable mineral, and the largest deposit lies under the Na'vi's home tree. The company and its soldiers, led by Colonel Quaritch, decide to remove the Na'vi by force. In one of the film's hardest scenes, the great tree is brought down by fire.",
          "Here the fall is not the garden's people reaching for forbidden fruit, but strangers who come for profit. The Bible warns against gaining the whole world at the cost of one's soul, and Revelation speaks of God destroying those who destroy the earth.",
          "The company's chief administrator sees the Na'vi as an obstacle on a balance sheet, and the soldiers see them as enemies. The film keeps the human cost in view: the scientists who side with the Na'vi lose their posts and some lose their lives. It is a story of greed meeting something it cannot price.",
        ],
        refs: [
          r("mrk", 8, "36", "Mark 8:36", "if he shall gain the whole world, and lose his own soul"),
          r("rev", 11, "18", "Revelation 11:18", "destroy them which destroy the earth"),
        ],
      },
      {
        heading: "Creation groaning",
        paragraphs: [
          "Cameron meant the film as a warning about how people treat the earth, and the destruction of Pandora's forest mirrors real forests and peoples. The film asks its audience to see the natural world as precious, not as a store of resources.",
          "The Bible's own creation care is rooted differently: the earth is the LORD's and everything in it, and Paul writes that the whole creation groans, waiting to be set free. Isaiah says the earth is defiled under its people because they have broken the everlasting covenant. Avatar gives these verses a vivid picture, even though its spirituality is its own.",
          "The difference is worth stating plainly. In Avatar, Eywa is the living network of nature itself. In the Bible, creation is good and loved but is not God; it praises its Maker. Some Christian critics welcomed the film's care for creation while questioning its pantheism, and both responses can sit side by side.",
        ],
        reading: true,
        refs: [
          r("psa", 24, "1", "Psalm 24:1", "The earth is the LORD’s, and the fulness thereof"),
          r("rom", 8, "22", "Romans 8:22", "the whole creation groaneth and travaileth in pain together until now"),
          r("isa", 24, "5", "Isaiah 24:5", "The earth also is defiled under the inhabitants thereof"),
        ],
      },
      {
        heading: "The outsider who joins the people",
        reading: true,
        paragraphs: [
          "Jake Sully is a former Marine who uses a wheelchair. He is sent to Pandora to drive an avatar, a Na'vi body grown in a lab, and to gather information for the soldiers. Taught by Neytiri, he learns the Na'vi way, comes to love them, and in the end turns against his own side to fight for them.",
          "The closest biblical parallel is Moses, raised in Pharaoh's palace, who chose to suffer with his own people rather than enjoy the privileges of Egypt. Christian viewers also see an echo of the incarnation, God taking on a body to live among his people. Other critics have argued the film tells a familiar story of an outsider who saves a native people, and that this pattern has its own problems.",
        ],
        refs: [
          r("heb", 11, "25", "Hebrews 11:25", "Choosing rather to suffer affliction with the people of God"),
          r("jhn", 1, "14", "John 1:14", "the Word was made flesh, and dwelt among us"),
        ],
      },
      {
        heading: "Born again",
        reading: true,
        paragraphs: [
          "To win the clans' trust, Jake tames the great flying predator that only a few in their history have ridden, and becomes their leader in war. After the battle, at the Tree of Souls, the Na'vi pass his self from his broken human body into his avatar for good. The last shot is his avatar's eyes opening.",
          "It is a rebirth in a new body. Jesus told Nicodemus that a person must be born again to see the kingdom of God, and the scientist who first taught Jake, Dr Grace Augustine, carries two names that would sit well in a sermon. Whether Cameron meant those names as a sign is not known; the picture of new life at the end is unmistakable.",
          "The Way of Water carries the story on: Jake and Neytiri raise a family, are forced to flee to the ocean clans, and the themes of exile, sacrifice for one's children and the sacredness of creatures continue, this time among whale-like beings the sea people treat as kin.",
        ],
        refs: [r("jhn", 3, "3", "John 3:3", "Except a man be born again")],
      },
    ],
    note: "Cameron has spoken of the film's environmental message; Eden, the incarnation and Moses are readings. The film is described in paraphrase; the verses are from the King James Version.",
  },
  {
    id: "ben-hur",
    title: "Ben-Hur",
    by: "Novel by Lew Wallace, 1880, subtitled A Tale of the Christ; film directed by William Wyler, 1959",
    releaseDate: "2026-12-10",
    book: { work: "lit-ben-hur", name: "Ben-Hur: A Tale of the Christ" },
    intro:
      "Lew Wallace's subtitle says what his novel is about: A Tale of the Christ. Yet Jesus is seldom on its pages. The story belongs to Judah Ben-Hur, a young Jewish prince ruined by a Roman friend, who lives for years on the hope of revenge while his road keeps crossing that of a carpenter from Nazareth. The 1959 film, with Charlton Heston as Judah, keeps that shape and never shows Jesus' face. The Christian frame is Wallace's own, and the novel takes several scenes and words straight from the Gospels; other links to particular verses are readings, and each part says which.",
    parts: [
      {
        heading: "Wise men from the east",
        paragraphs: [
          "The novel opens not with Judah but with three strangers meeting in the Arabian desert: Balthasar from Egypt, Gaspar from Greece and Melchior from India. Each has been led there by the Spirit, and together they follow a star to Bethlehem to worship a newborn king. By Wallace's own account this was the first part he wrote, as a story on its own. The film, too, begins with the Nativity.",
          "Matthew tells the visit in a few lines. He does not say there were three men or give their names; the number comes from the three gifts and the names from later tradition. Wallace keeps Balthasar in the story for decades, an old man still waiting to see what kind of kingdom the child will bring.",
        ],
        refs: [
          r("mat", 2, "1", "Matthew 2:1", "there came wise men from the east to Jerusalem"),
          r("mat", 2, "11", "Matthew 2:11", "gold, and frankincense, and myrrh"),
        ],
      },
      {
        heading: "A friend turned enemy",
        reading: true,
        paragraphs: [
          "Judah and Messala, a Jewish boy and a Roman one, grow up as friends in Jerusalem. Messala comes back from Rome sneering at Judah's people and their God, and the friendship breaks. Soon after, as the new governor rides past below the family's roof, a loose roof tile falls and strikes him. It is an accident. In the novel Messala, there with the soldiers, points out Judah's mother and sister Tirzah, ignores Judah's plea, and walks away; Judah is sent to the galleys for life and the women vanish into a Roman prison. In the film Messala condemns his friend anyway, as an example.",
          "In the novel Judah answers with a prayer for revenge: \"In the hour of thy vengeance, O Lord, be mine the hand to put it upon him!\" The psalmist knew this wound: it was not an enemy that reproached me, but a man mine equal, my guide, and mine acquaintance.",
        ],
        refs: [r("psa", 55, "12-13", "Psalm 55:12-13", "For it was not an enemy that reproached me; then I could have borne it")],
      },
      {
        heading: "A cup of water at Nazareth",
        reading: true,
        paragraphs: [
          "On the march to the sea the prisoners stop at the well in Nazareth, and Judah lies exhausted in the dust. A young man who has come with the village carpenter quietly takes a pitcher, gives him a drink and rests a hand on his head. Wallace writes that Judah never forgot the face, and that the stranger's look melted, for a moment, the bitterness he carried. The film stages the same scene, with Jesus seen only from behind.",
          "Jesus promises that even a cup of cold water given to one of these little ones will not lose its reward, and in Matthew 25 he counts himself among the thirsty. Ben-Hur turns that around: here Christ gives the cup to the prisoner, and years later the prisoner tries to give it back.",
        ],
        refs: [
          r("mat", 10, "42", "Matthew 10:42", "a cup of cold water only"),
          r("mat", 25, "35", "Matthew 25:35", "I was thirsty, and ye gave me drink"),
        ],
      },
      {
        heading: "The galley slave made a son",
        reading: true,
        paragraphs: [
          "In the novel Judah spends three years chained to an oar. The Roman commander Quintus Arrius notices him and asks who he is, and before a battle with pirates has him left unchained. The ship goes down, Judah saves Arrius from the sea, and Arrius later adopts him as his son and heir.",
          "Paul uses this very picture, Roman adoption, for what God does: ye have received the Spirit of adoption; thou art no more a servant, but a son. Judah has the new name and the fortune, but not yet a new heart. He uses both to get ready to settle accounts.",
        ],
        refs: [
          r("rom", 8, "15", "Romans 8:15", "ye have received the Spirit of adoption"),
          r("gal", 4, "7", "Galatians 4:7", "thou art no more a servant, but a son"),
        ],
      },
      {
        heading: "The race and the revenge",
        reading: true,
        paragraphs: [
          "Judah meets Messala again in the great chariot race, at Antioch in the novel, driving four Arab horses lent by Sheik Ilderim. Messala drives to win and to hurt; near the end his chariot is wrecked against Judah's, and he is crippled for life. The film moves the race to Jerusalem, and there Messala dies after it, but first, to wound Judah, tells him that his mother and sister are alive, and are lepers.",
          "Winning does not heal Judah. Simonides, his father's old steward, tells him revenge is his right under the law, but the law of Moses also says: thou shalt not avenge, nor bear any grudge. Jesus takes up the rule of an eye for an eye, which many readers take as a limit on punishment given to judges, and tells his hearers not to resist evil and to love their enemies. Paul sums it up: vengeance belongs to God.",
        ],
        refs: [
          r("lev", 19, "18", "Leviticus 19:18", "Thou shalt not avenge, nor bear any grudge"),
          r("mat", 5, "38-44", "Matthew 5:38-44", "An eye for an eye, and a tooth for a tooth"),
          r("rom", 12, "19", "Romans 12:19", "Vengeance is mine; I will repay, saith the Lord"),
        ],
      },
      {
        heading: "Unclean, unclean",
        paragraphs: [
          "Judah's mother and Tirzah have spent eight years sealed in a forgotten cell, and caught leprosy there. When Pontius Pilate has the prisons searched they are set free, but only into the life the law gave to lepers: outside the city, among the tombs, crying \"Unclean, unclean\" to anyone who comes near. They keep away from Judah rather than bring it on him.",
          "In the novel they stand in Jesus' path as he rides into Jerusalem among the palms, and plead to be made clean, as the leper in Matthew does. Wallace gives Jesus the words he spoke to a Canaanite mother: great is thy faith, be it unto thee even as thou wilt. They are healed on the road, and Judah finds them there. The film, where the mother is named Miriam, moves the healing to the crucifixion: as Jesus dies a storm breaks, and the two women are made whole.",
        ],
        refs: [
          r("lev", 13, "45", "Leviticus 13:45", "Unclean, unclean"),
          r("mat", 8, "2-3", "Matthew 8:2-3", "Lord, if thou wilt, thou canst make me clean"),
          r("mat", 15, "28", "Matthew 15:28", "great is thy faith"),
        ],
      },
      {
        heading: "Father, forgive them",
        paragraphs: [
          "Meanwhile Judah prepares for a king. Sure that the child the wise men worshipped will drive out Rome, he trains bands of Galileans in secret to fight for him, though Balthasar keeps telling him to expect a spiritual kingdom. When Jesus is arrested and does not resist, the plans come to nothing.",
          "At Calvary, in the novel, Judah hears Jesus pray, Father, forgive them, for they know not what they do. Near the end, remembering the well, he runs to lift a wet sponge to Jesus' lips, and is too late. In the film the cup is returned on the road: Judah tries to give the fallen Jesus water, and a soldier stops him. Watching Jesus on the cross, the novel's Judah feels a change in himself, a sense of something better than the best of this life.",
          "That is the story's answer to its own question. The man who prayed to be the hand of God's vengeance hears God's Son pray for his enemies, and lets go. Jesus told Pilate that if his kingdom were of this world his servants would fight, and at the cross the novel's Judah says it himself: the kingdom cannot be of this world. Wallace ends with Judah giving his fortune to the persecuted church in Rome, and sailing there to help it.",
        ],
        refs: [
          r("luk", 23, "34", "Luke 23:34", "Father, forgive them; for they know not what they do"),
          r("jhn", 19, "28", "John 19:28", "I thirst"),
          r("jhn", 18, "36", "John 18:36", "My kingdom is not of this world"),
        ],
      },
      {
        heading: "Wallace and the train",
        paragraphs: [
          "Wallace, a Union general in the Civil War and later governor of New Mexico Territory, often told how the book began. As he told it, in 1876 he shared a train to Indianapolis with Robert G. Ingersoll, the best-known agnostic speaker of the day, who talked for hours, questioning God, heaven and the divinity of Christ. Wallace said he came away ashamed of how little he knew of his own faith, set out to study it, and made the novel the place to do it. By his own account, he finished it a believer.",
          "That is his telling, in his autobiography and a magazine article; later retellings stretch it, some saying he set out to disprove Christianity. Peter asks believers to be ready to give a reason for the hope that is in them, and Ben-Hur reads like a man working out that reason for himself. It became one of the best-selling American novels of its century, and the 1959 film won eleven Academy Awards, a record at the time.",
        ],
        refs: [r("1pe", 3, "15", "1 Peter 3:15", "be ready always to give an answer to every man that asketh you a reason of the hope that is in you")],
      },
    ],
    note: "The Christian frame is Wallace's own: his subtitle, his account of writing the book, and the Gospel scenes and words he puts in it (the wise men, the leper healing, the prayer from the cross). The other parallels are readings. A few words of the novel are quoted from Wallace's 1880 text (public domain); the film is described in paraphrase; the verses are from the King James Version.",
  },
];
