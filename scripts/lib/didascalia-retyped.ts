/**
 * The Ethiopic Didascalia (Harden 1920): passages the archive.org OCR could not read, retyped from the page
 * images of the same scan (archive.org cu31924096083336, the PDF; `page` = Harden's printed page).
 *
 * Each entry replaces, in its chapter, the imported text from `from` to `to` (both included, matched exactly in the
 * OCR import) with `text`, typed from the page: Harden's words, spelling and brackets; his footnote numbers and the
 * section references to the Apostolic Constitutions ("[iii., 5.]") left out, as in the rest of the import.
 * A "\n" in `text` starts a new paragraph (= a new verse), where Harden starts one.
 * Used by scripts/import-ethiopian.ts (didascalia); an entry that no longer matches stops the import.
 */
/** `footnote`: the span also holds one of Harden's footnotes that the OCR read into the text (removed here). */
export type Retyped = { chapter: number; page: string; from: string; to: string; text: string; footnote?: true };

export const RETYPED: Retyped[] = [
  {
    chapter: 4,
    page: "24",
    from: "sin of the: eople",
    to: "nen deci a everyone shall",
    text:
      "sin of the people, and Lot was not consumed in the fire of Sodom, nor Rahab for the sake of Jericho, nor the children of Israel for the sake of the Egyptians. We ought not to follow the steps and the works of the extortioners and the unjust and murderers, who seek occasions for evil, men of hatred, who are ready to (inflict) death, for everyone shall",
  },
  {
    chapter: 6,
    page: "29-30",
    from: "Let us appoin them",
    to: "that the may get gifts and bribes,",
    text:
      "Let us appoint them a fixed time of years, according to the greatness of their sin, wherein they shall repent: and when they repent, let us receive them, even as fathers shew mercy towards their children.\n" +
      "But if bishops, and others in authority, have on them any defilement or stain, and on account of them the people are put to shame; and (if) they judge not uprightly for the orphan, and the poor, and the widow, but show favour in judgment, that they may get gifts and bribes,",
  },
  {
    chapter: 7,
    page: "38",
    from: "ought to judge upright and",
    to: "fortod ident righteously",
    text: "ought to judge uprightly, and follow after God and do His will, for God judgeth righteously",
  },
  {
    chapter: 9,
    page: "52-53",
    footnote: true, from: "prophet of the bishop.: Wherefore it",
    to: "do anything without the counsel of the bishop.",
    text: "prophet of the bishop.\nWherefore it is not right that he should do anything without the counsel of the bishop.",
  },
  {
    chapter: 9,
    page: "53",
    from: "the ruler of thy people.",
    to: "the Mest Hieh",
    text:
      "the ruler of thy people.” For this law was not ordained concerning stones and trees which the Gentiles worship, but rather with respect to priests and wise men. For to these He said, “Ye are gods, and all of you sons of the Most High.”",
  },
  { chapter: 12, page: "73", footnote: true, from: "holy, without sary to read", to: "neophytes. blemish", text: "holy, without blemish" },
  { chapter: 12, page: "74", from: "Acts of the Apostles and the -\nEpistles", to: "Acts of the Apostles and the -\nEpistles", text: "Acts of the Apostles and the Epistles" },
  { chapter: 13, page: "83-84", footnote: true, from: "for the doings I follow the punctuation", to: "Eccl 4, of a sluggard", text: "for the doings of a sluggard" },
  {
    chapter: 14,
    page: "86-88",
    from: "For our Lord hath comaes",
    to: "seek words of faith and deeds of soe an Mgr good hope",
    text:
      "For our Lord hath commanded in the Scriptures that we should be merciful to the poor, for He saith by the mouth of Isaiah the prophet, “Break thy bread to the hungry, and give the poor to eat, and make him to dwell in the shadow of thy house. And if thou seest one that is naked, clothe him; and shut not thine eyes (to him that is) of the seed of thy house.” And Daniel also saith, “Therefore let my counsel be pleasing unto thee, O King, and by almsgiving in righteousness thou shalt be saved, and (atone for) thy sin by shewing mercy to the poor, until God pardon thine iniquity.” And again Solomon saith, “By faith and by mercy sin shall be blotted out.” And moreover David saith, “Blessed is he that considereth the poor and needy: the Lord shall deliver him from the day of evil.” And again he saith, “He hath scattered abroad, and given to the poor: and his righteousness remaineth for ever.” And again Solomon saith once more, “He that sheweth mercy to the poor lendeth unto the Lord, and he shall be recompensed even as he hath given. For he that stoppeth his ear, lest he hear the cry of the poor, and he that covereth his eye, lest he see the oppressed, to him also shall the Lord be deaf.”\n" +
      "Widows ought to be patient, not talkative, (women) in whom is no evil nor anger, but pure, and worshipping God in righteousness. And whensoever they see evil deeds, or hear evil words, let them be silent, as if they saw and heard not. Let the widow have no care except to pray and entreat for those that come and make offerings to the Church. And if there be anyone who seeketh after idle words of vanity, let them not answer him, but let them receive those that seek words of faith and deeds of righteousness, and a good hope",
  },
  {
    chapter: 14,
    page: "88",
    from: "to learn and O hear",
    to: "to learn and O hear",
    text: "to learn and hear",
  },
  {
    chapter: 17,
    page: "94",
    from: "be secret. Thus let the widow ra anes",
    to: "she sean Roe but returneth",
    text:
      "be secret.” Thus let the widow pray for them that have given unto her and bestowed alms upon her, for she is as the sanctuary, and thy Father, who seeth thee in secret, shall reward thee openly. But widows who walk not after the commandment of God are envious of him who hath given alms to their sister, (and) they ask, and say, Who is it that hath shown this mercy towards her? And then when they understand and know, they go to him that hath given alms to their sister to trouble him, and say unto him, Why hast thou given first unto her, while we are far more destitute than she? For they are foolish who say thus, thinking it is a gift from man, whereas the gift of favour is from God. But if she was manifestly in want, they ought not to go to trouble him that showeth mercy, but rather is it right that they should remain at home, and fall down on their faces, and repent and pray to God. For God sheweth mercy to them that proclaim His goodness. Our Lord saith, “When ye enter into a house, say, Peace be to this house, and if a son of peace be there, your peace shall rest upon it; and, if not, your peace shall return to you.”\n" +
      "But if peace find not (a place) prepared (for her) where she may rest, she abideth not there, but returneth",
  },
  { chapter: 21, page: "101-102", footnote: true, from: "defiled in spirit. Those ing a esene", to: "let him not rethat make sacrifice thus", text: "defiled in spirit. Those that make sacrifice thus" },
  { chapter: 21, page: "102", from: "is unclean 3, Teceive it", to: "is unclean 3, Teceive it", text: "is unclean; receive it" },
  { chapter: 21, page: "103", from: "pardon their sin.” 22, And", to: "pardon their sin.” 22, And", text: "pardon their sin.” And" },
  {
    chapter: 25,
    page: "113-114",
    footnote: true, from: "the reward of the martyrs\n(II) a fresh chapter",
    to: "Gabriel said unto Daniel, ‘Many",
    text: "the reward of the martyrs Gabriel said unto Daniel, “Many",
  },
  { chapter: 25, page: "114", from: "possess your souls. For at the last day", to: "possess your souls. For at the last day", text: "possess your souls.” For at the last day" },
  {
    chapter: 26,
    page: "119-120",
    from: "who honour the mart",
    to: "Kingdom of heaven.: pee ay ne",
    text:
      "who honour the martyrs and the faithful who have fought a good fight and finished their course, and died for Christ’s sake in the right faith, shall win a good reward and eternal life. And those who were martyrs in truth, and judged uprightly, and pleased God in their lives—such shall inherit the Kingdom of heaven.",
  },
  { chapter: 27, page: "120", from: "we giv good counsel", to: "impure edi ad hearing", text: "we give you good counsel, that ye keep far from impure speech and hearing" },
  { chapter: 27, page: "120", from: "no profit Work", to: "no profit Work", text: "no profit. Work" },
  { chapter: 27, page: "120", from: "‘Serve the Lord", to: "with trembling.", text: "“Serve the Lord with fear and rejoice unto Him with trembling.”" },
  { chapter: 27, page: "120", from: "(falsé)", to: "(falsé)", text: "(false)" },
  { chapter: 27, page: "120", from: "abideth on them.;", to: "abideth on them.;", text: "abideth on them." },
  {
    chapter: 28,
    page: "120-121",
    footnote: true, from: "make mention of their The title",
    to: "nor b ow before them",
    text: "make mention of their names with our lips, nor bow before them",
  },
  {
    chapter: 28,
    page: "121",
    from: "For God said concerning the children of",
    to: "even as Ezekiel saith,",
    text:
      "For God said concerning the children of Israel, “They have forsaken me, and have sworn by strange gods, and have provoked me to anger by their gods.” For despised and hateful and impure (is accounted) in the Scriptures every one that worshippeth and serveth (false) gods, and that sweareth by their names.\n" +
      "And not these only (are so accounted), but also astrologers and magicians who practise superstition. [Serve them not nor worship them.] And moreover it is said, “When thou regardest the heavens, worship not the sun, and the moon, and the stars.” (And elsewhere it is said), “Walk not then in the way of the nations, nor learn their works, nor fear the signs of the heaven.” For (God) created the sun, and the moon, and the stars, to give light to men, and not that they should worship them. For Israel in the wilderness bowed down before the idol, the molten calf, and they worshipped also the stars and the sun, even as Ezekiel saith,",
  },
  { chapter: 29, page: "128", from: "know His name,t Behold have sought", to: "know His name,t Behold have sought", text: "know His name, Behold I have sought" },
  {
    chapter: 29,
    page: "128-129",
    footnote: true, from: "the prophecies of the from Isaiah.",
    to: "must be read. prophets that",
    text: "the prophecies of the prophets that",
  },
  { chapter: 30, page: "133", footnote: true, from: "weep and mourn. sative in A.", to: "Bar 3, 36ff.", text: "weep and mourn." },
  { chapter: 32, page: "143-144", footnote: true, from: "bishop in the a corrupt form", to: "text is found in E. city of Rome", text: "bishop in the city of Rome" },
  { chapter: 32, page: "141", from: "called Gitthae t Now", to: "called Gitthae t Now", text: "called Gitthae Now" }, // no full stop in the print (the dagger and footnote 1 stand there)
  { chapter: 32, page: "145-146", footnote: true, from: "some who without\nThe reading of A", to: "It is a shame openly", text: "some who without shame openly" },
  { chapter: 33, page: "147", from: "and James,\nBible translates", to: "the bishop of Jerusalem", text: "and James, the bishop of Jerusalem" },
  { chapter: 33, page: "147", from: "Barsabbas t, and", to: "Barsabbas t, and", text: "Barsabbas, and" },
  { chapter: 33, page: "148", from: "arid the day af judgment", to: "arid the day af judgment", text: "and the day of judgment" },
  { chapter: 33, page: "148", footnote: true, from: "his works. first letter", to: "‘‘letter above. For the whole", text: "his works. For the whole" },
  { chapter: 10, page: "56", from: "(slain 57]", to: "(slain 57]", text: "(slain)" },
  { chapter: 14, page: "84", from: "duties of the wigows", to: "duties of the wigows", text: "duties of the widows" },
  { chapter: 14, page: "88", from: "in their foll a (it) i dishonour and a shame.: But teach", to: "in their foll a (it) i dishonour and a shame.: But teach", text: "in their folly count (it) a dishonour and a shame.\nBut teach" },
  { chapter: 14, page: "89", from: "men’s houses 77,", to: "men’s houses 77,", text: "men’s houses;" },
  { chapter: 25, page: "108", from: "whatsvever", to: "whatsvever", text: "whatsoever" },
  { chapter: 3, page: "10", from: "“TE any man", to: "“TE any man", text: "“If any man" },
  { chapter: 4, page: "18-19", from: "as Achan t 7, who", to: "as Achan t 7, who", text: "as Achan, who" },
  { chapter: 25, page: "108", from: "for IT was hungry", to: "for IT was hungry", text: "for I was hungry" },
  { chapter: 31, page: "137", from: "for him to do. t But Eleazar", to: "for him to do. t But Eleazar", text: "for him to do. But Eleazar" },
  { chapter: 31, page: "138", from: "“TI have left", to: "“TI have left", text: "“I have left" },
  { chapter: 33, page: "156", from: "“TE thou wilt", to: "“TE thou wilt", text: "“If thou wilt" },
  { chapter: 35, page: "171", from: "Saul persecuted t David", to: "Saul persecuted t David", text: "Saul persecuted David" },
  {
    chapter: 33,
    page: "158",
    from: "from the land of Egypt” They worshi",
    to: "he made sweet the fo",
    text:
      "from the land of Egypt?” They worshipped a calf in (their) ungodliness, and forsook God who had sent Moses, and brought them out of sore affliction. And behold God wrought signs by the hand of Moses his servant, and with the rod which destroyed the Egyptians with the ten plagues, and wherewith he smote the Red Sea, and made them pass through it on dry ground as it were a course for horses; but he overwhelmed his enemies therein; and he made sweet the fo",
  },
  {
    chapter: 33,
    page: "158-159",
    from: "made sweet the fountain",
    to: "saying, “lear, O Israel,",
    text:
      "made sweet the fountain of bitter water; and he clave the rock and made water to pour forth for them; he overshadowed them by day with a cloud, and by night with a pillar of fire; and he enlightened them and led them—but they knew not whither they were going; he brought down from heaven manna for them to eat and (sent them) flesh as the dust; and he gave them the law in the desert, and made them ready to hear His voice. They forsook him who had done all this, and said to Aaron, “Make us gods who shall go with us.” And (Aaron) made a calf for them, and they bowed down before it. And God knew that they felt no gratitude for all that He had done for them, so they were bound with bonds that could not be loosed, and were cast into a net, whence was no escape. (And God said unto them), “When ye make an altar, offer up thereon sacrifices at all times.” For He saith, Thou didst forget God who saved thee, and gavest no thanks to my name. Offer then your offerings that there ye may remember to give thanks to my name. And substitute not an unclean beast for a clean, for if ye do thus, I will bring upon you sore punishment as (on) an evil and slothful and foolish servant, and ye shall [not] be bound with the bonds of the commandment. Take heed then and fall not into the error of (having) many gods, lest there come upon you the word which saith, “Where is thy God, O Israel?” And remember what is written, saying, “Hear, O Israel,",
  },
  {
    chapter: 38,
    page: "178",
    from: "the world by? Jesus",
    to: "through the sea on dry ground, and",
    text:
      "the world by Jesus Christ our Saviour, and didst appoint the Sabbath, and rest thereon from all Thy work, and hast commanded us to rest (on it) from all the work of our hands, and to be ready to serve and do Thy commandments; and hast given us feast days (for) the joy of our souls; and that we should remember the skill of Thy wisdom, that God the word was pleased to be born of a woman for our sakes, and appeared manifestly in this world (?); and was baptized as man, though He was God, and endured patiently the sufferings of the Cross, died and rose from the dead in great might. Wherefore we keep as a feast the holy day of His resurrection, and honour the first day of the week, and give glory, and sing praise to Him who conquered death and gave light to the whole world, and hath bestowed on us incorruptible honour and glory, and hath gathered the scattered people, and made them to be one pure flock, and hath blessed them, even as He blessed Israel. (It was) Thou, O Lord, who broughtest our fathers from the land of Egypt, and didst deliver them from bitter bondage, and didst save them from the sea, and from the labour of the brick-kiln, and didst bring them forth from the power of Pharaoh and his hosts; and leddest them through the sea on dry ground, and",
  },
  { chapter: 35, page: "171", from: "while I] was on the sea, Whercfcre", to: "while I] was on the sea, Whercfcre", text: "while I was on the sea, Wherefore" },
  {
    chapter: 35,
    page: "171-172",
    from: "[vii., And fear the King",
    to: "Lord Jesus Christ.: pea werah glove",
    text:
      "And fear the King, and know that his position is from the Lord; and honour rulers, for they are ministers of God.\n" +
      "And offer not a sacrifice whilst thou doest evil, before thou repentest of the evil of thy doings. This is the way of death and (the way) of life; and may God make you worthy to follow the way of our Lord Jesus Christ.",
  },
  {
    chapter: 36,
    page: "172",
    from: "Thou shalt give thanks thus: We gi",
    to: "receive him as a disciple Cause a if",
    text:
      "Thou shalt give thanks thus: We give thanks to Thee, Creator of all things, for the savour of this chrism, and for this oil of immortality, which Thou hast revealed to us by Jesus Christ Thy Son. For Thine is the glory, and the kingdom, and the power for ever and ever. Amen.\n" +
      "And whosoever cometh to you, and giveth thanks thus, receive him as a disciple of Christ; and if",
  },
  { chapter: 36, page: "172", from: "appoint as is fitting for ye", to: "appoint as is fitting for ye", text: "appoint as is fitting, for ye" },
  { chapter: 36, page: "174", from: "“T will multiply", to: "“T will multiply", text: "“I will multiply" },
  { chapter: 36, page: "174-175", footnote: true, from: "known Christ in son instead of the second. etc. our father", to: "known Christ in son instead of the second. etc. our father", text: "known Christ in our father" },
  { chapter: 40, page: "184-185", footnote: true, from: "O Lord our God, the lieve", to: "eae Almighty,", text: "O Lord our God, the Almighty," },
  { chapter: 40, page: "185", from: "He hath saved the\n- whole world", to: "He hath saved the\n- whole world", text: "He hath saved the whole world" },
  { chapter: 40, page: "185", from: "and praise t! Thee", to: "and praise t! Thee", text: "and praise Thee" },
  {
    chapter: 41,
    page: "185-186",
    from: "O Lord Gon, the Lord",
    to: "mercy is for ever.” Secs",
    text:
      "O Lord God, the Lord of the whole Creation, Who hast granted us the sweet savour of this chrism, even to all the nations who believe in Thee, (grant) also the efficacy of this chrism as a mystery (?) to those that are baptized into Thy name.\n" +
      "And after this he shall stand, and pray this prayer which our Lord hath taught us: “Our Father who art in heaven,” unto the end thereof. Then let the priest turn towards the East, and raise his eyes to heaven, and say, “Glorify the Lord, for the Lord is good; and sing to His name, for it is good, for His mercy is for ever.”",
  },
  { chapter: 42, page: "186", from: "have been ba tized shall this prayer", to: "have been ba tized shall this prayer", text: "have been baptized shall pray this prayer" },
  { chapter: 43, page: "186", from: "Zacchzus", to: "Zacchzus", text: "Zacchæus" },
  { chapter: 43, page: "187", from: "Iynatius", to: "Iynatius", text: "Ignatius" },
  { chapter: 43, page: "187", from: "the son of Lois t;", to: "the son of Lois t;", text: "the son of Lois;" },
  { chapter: 43, page: "187", from: "Pheenicia, Marthones.t", to: "Pheenicia, Marthones.t", text: "Phœnicia, Marthones." },
  { chapter: 43, page: "187", from: "Church 6f Aegina", to: "Church 6f Aegina", text: "Church of Aegina" },
  {
    chapter: 43,
    page: "188",
    from: "for ever, and ever, and ever.\nSaibe it",
    to: "Amen and Amen. So be it.",
    text:
      "for ever, and ever, and ever. Amen and Amen. So be it.\n" +
      "Here endeth the doctrine of the Didascalia of the holy fathers the Apostles. Their prayer and their blessing be with their beloved Bǎkaffa and with his wife, Wǎld Sǎala, for ever and ever. Amen.",
  },
];
