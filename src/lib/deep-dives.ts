/**
 * Deep dives for the Pop culture Bible page (my brother asked for the first, Nov 28): essay-style readings of one film's
 * biblical themes and motifs. Data-driven so more films can be added: each part has a heading, paragraphs and the
 * verses it points to (each ref checked against the KJV on disk, `kjv` copied exactly from its first verse range).
 * The films are paraphrased, never quoted at length, and readings that are not the makers' stated intent say so.
 */
import type { PopRef } from "./pop-culture";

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
};

const r = (book: string, chapter: number, verse: string, label: string, kjv?: string) => ({ book, chapter, verse, label, kjv });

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
];
