/**
 * Panchasiddhantika (Thibaut & Dvivedi 1889): the tables scripts/import-jyotisha.ts reads for this book (chapter starts, stanza numbers the OCR
 * misread, and the FIXES list from proofreading against the page scans). Line numbers point into the OCR file.
 */

/**
 * Where each of Thibaut's eighteen chapters starts in dli.csl.6388 (line numbers; checked one by one). The OCR lost
 * the CHAPTER line of I, II, IV, V and X: a negative entry is a chapter that opens straight with its stanza 1.
 */
export const HEADS: Record<number, number> = {
  17868: -1, 18072: 2, 18359: 3, 18776: -4, 19962: 5, 20153: 6, 20373: 7, 20459: 8, 20802: 9, 21300: -10, 21434: 11, 21480: 12, 21578: 13,
  21842: 14, 22395: 15, 22571: 16, 22682: 17, 22886: 18,
};

/** Stanza numbers the OCR misread, and Thibaut's summaries of stanzas he does not translate ("32 _ 37. [Six stanzas …]"). */
export const STARTS: Record<string, string> = {
  "3:10": "10 — .11.", "3:29": "29.",
  "4:37": "37.", "4:43": "‘ 43.", "4:44": "I 44.",
  "5:2": "■2.", "5:3": "... 3‘. _",
  "6:10": "* 10.",
  "9:1": "1. '",
  "10:2": "2 a.",
  "12:4": "4a,",
  "13:1": "j 1.", "13:8": "• • 8.", "13:35": "i 35..", "13:36": "3&",
  "14:29": "=moon) in a", "14:9": "9. 10a.", "14:11": "106. 11.", "14:17": "17.",
  "15:1": "* 1.", "16:10": "=be deducted from that of Jupiter", "18:69": "=tnrough) fifty degrees", "15:5": "5. •",
  "18:30": "=In Taurus, Gemin", "18:52": "=In Aquarius he passes",
};

/** Thibaut's chapter titles (I, IV and X have none printed). */
export const TITLES: Record<number, string> = {
  1: "Introductory", 2: "Determination of Nakshatras, Etc.", 3: "Pauliśa Siddhânta", 5: "On the Moon's Becoming Visible",
  6: "Lunar Eclipses (according to the Pauliśa Siddhânta)", 7: "Solar Eclipses, according to the Pauliśa Siddhânta",
  8: "Solar Eclipses, according to the Romaka Siddhânta", 9: "Solar Eclipses according to the Sûrya Siddhânta",
  10: "Lunar Eclipses, according to the Sûrya Siddhânta", 11: "(On the projection of eclipses according to the Sûrya Siddhânta)",
  12: "Paitâmaha Siddhânta", 13: "On the Constitution of the Universe", 14: "On Astronomical Instruments, Observations and the Like",
  15: "The Secrets of Astronomy", 16: "The Mean Motions of the Planets, according to the Sûrya Siddhânta", 17: "The True Motions of the Planets",
  18: "On the Courses of the Planets",
};

/** Proofreading fixes for the Panchasiddhantika ("ch:v" → [printed, OCR] …), checked against the scan. */
export const FIXES: Record<string, [string, string][]> = {
  "1:1": [["Sûrya","Surya"], ["Vasishṭha","Vasishtha"], ["S'âstra","S&stra"]],
  "1:2": [["(bîja)","(bija)"]],
  "1:3": [["Siddhântas","Siddhantas"], ["Pauliśa","Paulina"], ["Vâsishṭha","Vasishtha"], ["Paitâmaha","Paitamaha"], ["Lâṭadeva","Latadeva"]],
  "1:4": [["Siddhânta","Siddhanta"], ["Siddhânta","Siddhanta"], ["Pauliśa","Paulisa"], ["Sâvitra","Savitra"]],
  "1:6": [["(i. e., beginning","(i, e., beginning"], ["longitude;","longitude; •"]],
  "1:7": [["; other","; 'other"], ["topics,","topics, % <"]],
  "1:8": [["(i. e.,","(i. e„"], ["ahargaṇa","ahargana"]],
  "1:9": [["(i. e.,","(i, e„"], ["adhimâsas","adhimasas"], ["(i. e.,","(i. e„"]],
  "1:10": [["ahargaṇa","ahargaija"], ["(sâvana)","(savana)"], ["Siddhânta","Siddhanta"], ["Pauliśa","Paulisa"], ["older (?)","older"]],
  "1:11": [["ahargaṇa","ahargaija"], ["Pauliśa","Paulina"], ["Siddhânta","Siddhanta"]],
  "1:14": [["Siddhânta","Siddhanta"], ["intercalary","Intercalary"]],
  "1:15": [["adhimâsas","adhimasas"], ["days.","days,"]],
  "1:16": [["sâvana","savana"], ["measure. The lunar synodical months","measure. s The lunar synodical. months"], ["months.","months, \\"]],
  "1:17": [["","¬ "], ["ahargaṇa","ahargana"]],
  "1:18": [["beginning from","beginning. from"]],
  "1:19": [["ahargaṇa","ahargana"]],
  "1:20": [["ahargaṇa","ahargaija"], ["horâs","hor&s"], ["multiplying","multiply* ing"], ["(horâ)","(hora)"]],
  "1:22": [["horâ-tantra","hor&- tantra"]],
  "1:23": [["ahargaṇa","ahargana"]],
  "1:24": [["Prajâpati","Prajapati"], ["Mânya (?), Vâsas (?), Lakshmî","M&nya, Vasas, Lakshmi"], ["Sûrya","Surya"], ["Nirṛiti","Nirriti"]],
  "1:25": [["Varuṇa","Varuna"], ["Vâyu","Vayu"], ["Vâch, S'ri","Vach, Sri"], ["Bhûmi","Bhumi"], ["(Vishṇu)","(Vishnu)"]],
  "2:2": [["ahargaṇa","ahargana"]],
  "2:3": [["by 16;","by 1 6;"]],
  "2:4": [["five","fi ve"], ["124","1 24"]],
  "2:5": [["liptâs","liptfts"]],
  "2:6": [["minutes (?).","minutes."]],
  "2:7": [["muhûrtas.","muhurtas."], ["muhûrta","muhrirta"]],
  "2:8": [["sâvana","savana"]],
  "2:10": [["","¬ "]],
  "2:11": [["the lagna","the ■ lagna"], ["signs, and","signs,. and"]],
  "2:13": [["","¬ "], ["Vâsishṭha Siddhânta","Vasishtha Siddhanta"]],
  "3:1": [["ahargaṇa","ahargana"], ["anomaly;","anomaly; *"]],
  "3:2": [["viz. 11, 48, 69, 69, 54, 25; and again: 10, 48, 70, 71, 54, 25. Through them the mean longitude of the sun is turned into the true longitude.","viz. and again:."]],
  "3:4": [["Six","- Six"]],
  "3:10": [["vinâḍikâs of ascensional difference. Beginning from the day of the (vernal) equinox there takes place an increase of the length of the day, which is to be determined for the three signs beginning with Aries by means of the quantities (khanda) (determined above) being added, while they are to be subtracted from each other successively for the three signs beginning with Cancer; a decrease (to be determined in an analogous way) takes place in the six signs beginning with Libra.","vinadikas of ascensional difference. of the (vernal) equinox there takes place an increase the length of the day, which is to be determined for the three signs beginning with Aries by means of the quantities (Jchanda) (determined above) added, while they are to be subtracted from each other three signs beginning with Cancer; a decrease (to be deter logous way) takes place in the six signs beginning with Libra."]],
  "3:12": [["vinâḍikâs","vin&dMs"], ["Himâlaya","Himalaya"]],
  "3:13": [["nâḍikâs","nadikas"]],
  "3:14": [["nâḍikâs","nddikas"]],
  "3:15": [["","¬ "], ["difference.","difference.."], ["nâḍikâs","nadikas"], ["nâḍikâs","n4dikas"]],
  "3:16": [["","¬ "]],
  "3:17": [["nought, one","nought,, one"]],
  "3:18": [["longitude of the moon","longitude MINIS, of the moon"]],
  "3:19": [["Nâga","N&ga"]],
  "3:20": [["plus ten nakshatras","plus ten ’’ nakshatras"]],
  "3:21": [["Punarvasu.","Punarvasu.. *"], ["i. e.,","i. e„"]],
  "3:22": [["(i. e., when the degrees","(*, e., when the degrees"], ["half a circle.","half a circle itude^ * * \""]],
  "3:23": [["Shaḍaśîtimukhas","Shadasitimukhas"]],
  "3:25": [["","¬ "], ["of Capricorn","o£ Capricorn"], ["S'iśira","S'i^ira"]],
  "3:26": [["nâḍikâs","n&dik&s"], ["nâḍikâs which constitute","nâḍikâs' which.constitute"]],
  "3:28": [["ahargaṇa","ahargaaja"], ["Râhu","Rahu"], ["by 151; the quotient","by 1.51 the.quotient"]],
  "3:29": [["Râhu","Rahu"]],
  "3:30": [["Râhu","Rahu"], ["Râhu","Rahu"]],
  "3:31": [["Râhu","Rahu"]],
  "3:32": [["","¬ "]],
  "4:1": [["","¬ "]],
  "4:5": [["(i. e. Radius)","(L e. Radius)"]],
  "4:7": [["succession)","suooession)"]],
  "4:8": [["35; 39; 43","35; 30; 43"]],
  "4:16": [["referring to the moon","referring to* the moon"]],
  "4:19": [["aṅgulis","angulis"]],
  "4:25": [["(at the same","(at ' the same"]],
  "4:26": [["vinâḍikâs","vinadikas"]],
  "4:29": [["vinâḍikâs","vinadikAs"]],
  "4:30": [["vinâḍikâs","vinadikas"]],
  "4:34": [["day-diameter. The entire","day-diameter. >r *** The entire"]],
  "4:35": [["","¬ "]],
  "4:36": [["the sun crosses","the sum crosses"]],
  "4:37": [["calculations even an ignorant","calculations ' even an, ignorant"], ["with a piece","with, a piece"]],
  "4:38": [["shadow of the gnomon","shadow of' the gnomon"], ["east-west line","east- west line"]],
  "4:39": [["from the east-west line","from, the east- west line"], ["(on the given day)","(on. the given day)"]],
  "4:40": [["by 120 and","by $'20 and"], ["(i. e. by","(i. <e by"], ["colatitude. Deduct","colatitude Deduct"]],
  "4:41": [["","¬ "], ["vinadikas to which the ascensional difference","vinadikas- to which the ascensional! j + difference"], ["twentieth part","twentieth. part"], ["as the sun has northern","as- the sun has northern"], ["(i. e. the","(i, e. the"], ["vinâḍikâs","vinadikas"], ["nâḍikâs","nddikds"], ["nâḍikâs","nadik4s"]],
  "4:42": [["nâḍikâs","nadikas"], ["nâḍikâs","n&dik&s"]],
  "4:43": [["day-diameter","day- ^ (^diameter"]],
  "4:44": [["the square root of the remainder","the *■ ^square root of the remainder"]],
  "4:45": [["(prathama-jiva).","(prathama-jiva). *"]],
  "4:47": [["which had been put down","which had been 2r (A J /f put down"], ["the two corresponding","the two 2rC corresponding"], ["northern declination","northern 3 C declination"], ["southern declination","southern decli- 6o *x/2 nation"], ["nâḍikâs","nddikas"]],
  "4:48": [["added to them","added\"1 to them"], ["nâḍikâs","nddikds"], ["nâḍikâs","nddikds"], ["aṅgulis","angulis"], ["aṅgulis","angulis"]],
  "4:49": [[""," '5 = f-d- - <j + n zt J The above rule for finding the length of the shadow for any given time is merely the reversal of the rule given in stanza 48. From the formula given there we derive n&dik&s (12 + shad,—noon shad.) = 6x measure of day shad- = 6X nldik&a ^ “12+ noon shad."], ["nâḍikâs","n&dik&s"]],
  "4:50": [["nâḍikâs","nadikas"], ["nâḍikâs","nadikas"]],
  "4:51": [["nâḍikâs","n&dik&s"]],
  "4:52": [["latitude and divide by the sine of colatitude.","latitude- and divide b-y the sine of colatitude."], ["colatitude;","colatit ude;"], ["in the case of the sun having","in the ease of the sun paving"], ["(resp. sum)","(resp, sum)"], ["aṅgulis","angulis"], ["koṭi","koti"], ["koṭi","koti"], ["koṭi","koti"], ["bâhu","bahu"]],
  "4:55": [["śaṅku","6anku"], ["(i. e., if one","(i. e,, if one"], ["koṭi","koti"]],
  "5:1": [["","¬ "]],
  "5:2": [["declinations;","decimations;"]],
  "5:3": [["","¬ "], ["If that","that"], ["which we infer","UOh infer"], ["from the sun—; then","from the sun; then"], [""," rule for determining the distance from the sun at which the moon becomes visible after new moon. Let (fig. 2) E S represent a segment of the Ecliptic, in which S is the place of the sun and E the point in which the moon’s circle of latitude cuts the ecliptic. The moon’s place is in. E B is a segment of the day circle—parallel to the Equator—described by the point E of the Ecliptic; B S a segment of the sun’s circle of declination; md a segment of the moon’s circle of declination. Treating all the arcs as straight lines, we have in the right angled triangle E B S E B = v/E S’ - B S’=v/1 (E S + B S) (E S - B S)"], ["nâḍikâs","nadikds"]],
  "5:5": [["","¬ "]],
  "5:6": [["aṅgulis","angulis"], ["aṅguli","anguli"]],
  "5:7": [["centre of the moon","centreof the moon"]],
  "5:8": [["southern or northern","southern pr northern"]],
  "6:1": [["nâḍikâs","nadikas"]],
  "6:2": [["Râhu","Rahu"], ["Râhu","Rahu"]],
  "6:4": [["vinâḍikâs","vinadikas"], ["Râhu","Rahu"], ["Râhu","Rahu"]],
  "6:7": [["of the eclipse","o^the eclipse"]],
  "6:9": [["moon;","mteon;"], ["the case","the.case"]],
  "6:11": [["viz.,","viz.'"], ["the circle of the shadow","the circle of the shadow"], ["the circle of duration with a string equal in length","thecircleof duration with a string equalinlength"]],
  "6:12": [["Laṅkâ","Lank&"]],
  "6:14": [["of the sun.","of the.sun."]],
  "7:1": [["nâḍikâs","nadikas"]],
  "7:5": [["Râhu","R4hu"], ["Râhu","Rahu"]],
  "8:1": [["ahargaṇa","ahargana"], ["Siddhânta","Siddhanta"], ["i. e.","i, e."]],
  "8:4": [["1984, and divide","1984,. and- divide"], ["ahargaṇa","ahargana"]],
  "8:5": [["3031; the","3031. the"], ["kendra at sunset","kendraat sunset"], ["ahargaṇa","ahargana"]],
  "8:6": [["(minutes); four times eighteen (i. e., seventy-two)","(minutes)'; four times- eighteen (i„ e., seventy-two)"], ["(30); and","(30);. and"], ["by one.","by one.."]],
  "8:7": [["The daily motion of the moon","The d'aily motion of\" the moon"], ["to 784. By","to 784: By"], ["(i. e. nychthemeron).","(rh e. nychthemeron).."]],
  "8:8": [["ahargaṇa","ahargana"], ["Râhu","R4hu"]],
  "8:9": [["nâḍikâs","n4dik4s"], ["nâḍikâs","nAdikas"]],
  "8:10": [["nâḍikâs","nadikas"]],
  "8:17": [["aṅgulis","ahgulis"]],
  "9:1": [["ahargaṇa","ahargana"], ["Siddhânta","SiddhAnta"], ["Sûrya","Silrya"]],
  "9:2": [["ahargaṇa","ahargana"]],
  "9:3": [["ahargaṇa","ahargana"]],
  "9:5": [["ahargaṇa","ahargana"], ["Râhu","R4hu"]],
  "9:6": [["Râhu","R4hu"], ["Râhu","R4hu"], ["Râhu","R&hu"]],
  "9:9": [["equation, which had been put","equation/which had\" been put"], ["divide by 21600, and","divide by 21600,. and"], ["in the case of the sun as","in the case of 'the sun as"], ["add it if the equation of the centre","add; it if the' equation of the cehtre"], ["in the opposite case).","in. the opposite case)>"], ["Proceed in the case of the moon analogously to the operation in the case of the sun.","Proved in the case of the moon analogously to, the operation in tlmcase of the sun."]],
  "9:10": [["53⅓ yojanas to the east or west (of the prime meridian)","53J yojanas. to the east or west' (of the prime meridian.)"], ["nâḍikâ","nadika"]],
  "9:11": [["59' 8\".","59' 8\".."]],
  "9:12": [["is to be calculated","is to* be calculated"], ["one-third","onedhird"]],
  "9:13": [["(the motion of the anomaly)","(the motion, of the anomaly)"], ["in the six signs beginning with Capricorn","in* the six signs beginning with Capricorn"], ["Cancer.","Cancer. '"]],
  "9:14": [["is to be known","is to- be known"], ["consecutive","consecur tive"], ["you thus","you. thus"]],
  "9:15": [[".",", By the term ‘ kakshd,’ which in later terminology (also in that of the modern Sfirya Siddhanta) denotes the orbit of a planet, we have in the above rule clearly to understand the distance of the planet from the earth in yojanas. The rule thus teaches how to calculate from the true distance of the planet expressed in terms of the Radius—which was found in stanza 14—the true distance in yojanas (the later so-called sphuta-yojanakarna). The mean distance of the sun in yojanas is put equal to 5347, that of the moon to 360"], ["kakshâ","kakslia"], ["kakshâ","kaksh&"]],
  "9:17": [["","¬ "]],
  "9:21": [["","¬ "], ["Radius; multiply","Kadius; multiply"], ["divide by the Radius","divide by the Kadius"], ["", " measure =—o> 30 x true dist."], ["(S'aṅku)", "(Sanku)"]],
  "9:22": [["aṅgulis","ahgulis"]],
  "9:23": [["","¬ "]],
  "9:24": [["time—by 18","time—.by 18"]],
  "9:26": [["","¬ "]],
  "9:27": [["","¬ "]],
  "10:2": [["","¬ "]],
  "10:3": [["by 120, and divide","by 120, ful divide"], ["nâḍikâs","nadikas"]],
  "10:4": [["duration.","duration* A rule for calculating the duration of a lunar eclipse. At first we calculate the socalled bhuja, which is one of the sides of a right angled triangle, of which the hypothenuse is formed by the sum of the Radii of moon and shadow, and the other side by the latitude of the moon at the moment of contact* As however that latitude is not yet known, the moon’s latitude at the moment of conjunction is substituted for it. Thereupon a proportion is established Minutes of difference of motion of sun and moon: 60 n&dik&s = minutes, of bhuja: half duration of eclipse *. Half duration = 60 x bhuja minute* of diff.’"]],
  "10:5": [["nâḍikâs","nftdik&s"]],
  "10:7": [["Take (1)","Take(l)"]],
  "11:1": [["aṅgulis","ahgulis"]],
  "11:2": [["","^"]],
  "11:4": [[" "," ' "]],
  "11:6": [["aṅguli","anguli"]],
  "12:1": [["Pitâmaha","Pitamaha"], ["adhimâsas","adhimasas"]],
  "12:2": [["ahargaṇa","ahargana"], ["ahargaṇa","ahargana"], ["light half of Maghâ.","light. „ half of Mdgha."]],
  "12:3": [["ahargaṇa","ahargana"], ["ahargaṇa","ahargana"], ["ahargaṇa","ahargana"]],
  "12:5": [["","¬ "], ["twelve.","twelve, ^ A rule for finding the length of any given day of the year. The supposition being that the length of the shortest day is twelve muhurtas, and that of the longest day eighteen muMrtas, and each ay ana comprising 183 days, the length of any day of the year is found by adding to twelve the product of six and the number of the day, divided by 183. In the case of the uttarfiyaija the number of the day is counted forward from the winter solstice, while in the case of a day in the dakshin&yana it is counted backward from the same point of time. We then transform the expression for the length of the day in the following manner -£(12 x 61 + day)- 12 = £-(732 + da^) - 12."], ["to come;","to come.;"]],
  "13:4": [["","¬ "]],
  "13:8": [["agreement with","agreemewt-with"], ["moons rising","moons* rising"], ["how then","hew then"], ["by means of a line","by means of 'a -line"]],
  "13:9": [["Laṅkâ","Lanka"]],
  "13:17": [["Laṅkâ","Lank&"], ["Ujjayinî","Ujjayini"]],
  "13:19": [["586⅔ yojanas north from Avanti","58 6f yojanas north from.Avanti"], ["Laṅkâ","Lank&"]],
  "13:21": [["373½","373j"], ["Ujjayinî","Ujjayini"]],
  "13:22": [["nâḍikâs","n&dik&s"]],
  "13:26": [["Laṅkâ","Lanka"]],
  "13:27": [["for the Asuras","fopthe Asuras"], ["ecliptic).","ecliptic). * >"]],
  "13:28": [["all belong","all. belong"]],
  "13:29": [["sphere is right. Day and night","sphere is right-Bay and night"], ["nâḍikâs","nadikas"], ["Laṅkâ","Lanka"]],
  "13:30": [["placed","plaeed"]],
  "13:31": [["gnomon, is","gnomon,, is"], ["joining the eye and the pole star.","joining; the eye and the pole star,."]],
  "13:32": [["‘upright, and","‘upright,, and"], ["intermediate regions with one inclined","intermediate-regions with one: inclined"], ["Laṅkâ","Lanka"]],
  "13:33": [["sine of latitude; the distance","sine of latitude r the distance"], ["sine of colatitude.","sine of colatitude- #"]],
  "13:34": [["By such means the learned","By such means the: learned"]],
  "13:35": [["placed","plaeed"], ["rays, while","rays,, while"], ["moon’s own","moon’s, own"], ["standing in the sun light.","standing, in the sun light.-"]],
  "13:36": [["","¬ "], ["sun falling","sum falling"], ["reflected","rejected"], ["house.","house.."]],
  "13:37": [["As the moon","As the- moon"], ["to the sun, her","t©> the sun,, her"], ["in the afternoon more and more of","in the afternoon, more and more: of"]],
  "13:38": [["fortnight.—Those","fortnight. _ Those"]],
  "13:39": [["","¬ "], ["Above the moon","Aboyp the moon"]],
  "13:41": [["below the sphere","below the^ sphere"]],
  "14:1": [["aṅgulis","angulis"]],
  "14:3": [["","¬ "]],
  "14:4": [["vinâḍikâs","vin&dik&s"], ["vinâḍikâs","vinadikas"]],
  "14:5": [["nâḍikâs","nadikas"], ["nâḍikâs","nadikas"]],
  "14:6": [["nâḍikâs","nMikis"]],
  "14:7": [["","¬ "], ["which constitutes","w-hich constitutes"], ["vinâḍikâs","vinfldikas"]],
  "14:9": [["latitude.—In the same","latitude-In the same"]],
  "14:19": [["nâḍikâs","n&dik&s"]],
  "14:20": [["nâḍikâs","nadikas"]],
  "14:21": [["the 360 degrees are evenly marked, whose","the- 350. degrees., are evenly marked1, whose"], ["in the circumference allow","in the- circumference allow"], ["lower half","lower-half"], ["aṅguli","anguli"]],
  "14:23": [["(kâlabhoga)","(k&iabhoga)"], ["points where","points, where"], ["solstices).","solstices),"]],
  "14:25": [["Raise this","Kaise this"], ["north, to","north* to"], ["intervening between","intervening- between"], ["horizon.","horizon.."], ["nâḍikâs","nadikas"], ["nâḍikâs","nadikas"]],
  "14:26": [["","¬ "]],
  "14:27": [["arrangements of all","arrangements. hi* all"], ["a tortoise, a man","avtortoi&wf a man"]],
  "14:29": [["Let the astronomer observe (the position of the moon) in a given locality, (at that time when, according to calculation, full moon takes","moon) in a moon takes"], ["Aries","A.ries"], ["Laṅkâ","Lanka"]],
  "14:31": [["nâḍikâ","nadika"]],
  "14:32": [["nâḍikâ","nadika"]],
  "14:33": [[""," coven 29. 30. Let the astronomer observe (the position of the locality, fat that time when, according to calculation, full"]],
  "14:34": [["yogatârâ","yogat&rfl"], ["krittikâ","krittika"]],
  "14:36": [["Of Âśleshâ","Of A'4lesh&"], ["Of Maghâ","Of Magha"]],
  "14:37": [["aṅgulis","angulis"], ["yogatârâ","yogat4r4"], ["Chitrâ","Chitri"]],
  "14:38": [["aṅgulis","angulis"]],
  "14:39": [["vinâḍikâs","vin&dik&s"]],
  "14:40": [["","¬ "], ["","¬ "], ["","¬ "], ["","¬ "], ["","¬ "], ["Siddhânta","Siddhanta"], ["Siddhânta","SiddMnta"], ["Sûrya","Surya"], ["Sûrya","Shrya"], ["Varâha","Varaha"], [" "," ' "], [""," s A rule for calculating the time of the heliacal rising of Agastya (Canopus) in a given latitude. In order to explain its rationale, we at first apply the longitude and \"Thtitude of A g a St y a giveninthe modern Sûrya Siddhânta, viz. 90° longit. southern latit.- Let H H' be the horizon, P the pole of the equator, E E' an arc of the equator, A L an arc of the Ecliptic, C the place of Canopus on the horizon, G.the last point of Gemini (on first point, of Cancer) which has the same longitude as Canopus, viz. 90°; P G C' C a circle of declination (on which according to Hindu practice the latitude is measured). The segment C' S' of the equator represents the time which Canopus must rise before the sun in order to be visible in the morning. It divides itself into three parts, viz., C' B representing the ascensional difference of Agastya, B G\" representing the ascensional difference of the last point of Gemini, and G\" S' representing the amount to which the sun must be below, the horizon in order that a star may be visible at its rising. This latter amount the Hindus always measure on the ecliptic (instead of measuring it, as would be proper, on a vertical circle). The modern Sûrya Siddhânta assumes it to be equal to 12°; but Varâha Mihira—as we understand him—to 15°. In order to find BG\" we make use of the statement made above in III. 11 viz., that at the end of Gemini the ascensional difference amounts to 21 palas in those places where the equinoctial shadow is equal to one. We thus obtain file following expression Required ascens. diff. = 21 x equinoct. shad."]],
  "15:1": [["","¬ "]],
  "15:2": [["","¬ "]],
  "15:3": [["i. e.,","i. e„"]],
  "15:7": [["low (?) and","low and"], ["sun.","sun,"]],
  "15:8": [["midday.","midday,"]],
  "15:9": [["midday.","midday. •"]],
  "15:10": [["Râhu","R&hu"], ["Râhu","RaMu"], ["Saṃhitâ","SamhitA"]],
  "15:11": [["directions,","directions',"]],
  "15:13": [["nâḍikâs","mldik&s"]],
  "15:14": [["nâḍikâs","nfidikas"]],
  "15:15": [["muhûrtas","muh urtas"], ["never see","never;see"]],
  "15:16": [["nâḍikâs","nadikas"]],
  "15:17": [["","¬ "]],
  "15:18": [["ahargaṇa","ahargapa"], ["ahargaṇa","ahargana"], ["ahargaṇa","ahargana"], ["Laṅkâ","Lanka"], ["muhûrtas","muhurtas"]],
  "15:20": [["Laṅkâ","Lanka"], ["Laṅkâ","Lanka"]],
  "15:22": [["Bhâratavarsha","Bharatavarsha"], ["at the same time","at t to\" 'same time"], ["Bhadrâsvas","Bhadrasvas"], ["Ketumâlâ","Ketumala"]],
  "15:23": [["Laṅkâ","Lanka"], ["Yamakoṭi","Yamakoti"]],
  "15:25": [["","¬ "], ["Laṅkâ","Laiik&"]],
  "15:26": [["neither any traditional","• neither any. traditional"], ["ahargaṇa","ahargana"]],
  "15:27": [["Owing to","Owing: to"], ["Lord of the day.","Lord of the"]],
  "15:28": [["the horâs is","the horas is"], ["first horâ belongs","first hora belongs"]],
  "16:1": [["Siddhânta","Siddhftnta"]],
  "16:2": [["ahargaṇa","ahargana"], ["ahargaṇa","ahargana"]],
  "16:3": [["ahargaṇa","ahargana"]],
  "16:4": [["For each revolution of Jupiter","F or each revolution of J upiter"], ["Saturn.","Saturn. ^ **,"]],
  "16:7": [["ahargaṇa","ahargana"], ["half tatparas.","half tatparas. 1 '"]],
  "16:8": [["ahargaṇa","ahargana"]],
  "16:9": [["i. e. four","i. e\\ four"], ["(the S'ighra","(the. S'ighra"], ["Venus 332961","Yenus 332961"]],
  "16:10": [["Seventeen seconds are to be added for each year to the mean place of Mars; ten to be deducted from that of Jupiter; seven and a half to be added to that of Saturn.","be deducted from that of Jupiter; seven and a half * %£r\\ that of Saturn, piclUt? to be added"]],
  "17:2": [["Mandochchas","Mandoehchas"]],
  "17:3": [["132, 72, 260, 40.","132, 72,"], ["(S'ighraparidhi)","(ffighraparidhi)"]],
  "17:4": [["koṭi","koti"]],
  "17:5": [["viz., the","viz.,. the"], ["phala).","phala)..."], ["and to be deducted","and to. be deducted"], ["Cancer.","Cancer.."], ["koṭijyâ","kotijya"], ["koṭijyâ","kotijya"], ["bhujajyâ","bhujajya"], ["bhujajyâ","bhujajya"], ["koṭi","koti"]],
  "17:6": [["and to be added to it","and ta be added to. it"]],
  "17:7": [["and the sine","and’ the sine"], ["bâhu","bahu"]],
  "17:8": [["terms of the epicycle","terms - of the epicycle"], ["—the mean planet.","—^the mean planet.."]],
  "17:9": [["","¬ "], ["‘true-mean’ (","‘ true-mean * ("], ["made true","mad'e true"], ["is concerned","is - concerned"], ["śîghrochcha","Sighrochcha"]],
  "17:10": [["śîghrochcha","sighrochcha"], ["śîghrochcha","Sighrochcha"]],
  "18:1": [["","¬ "], ["ahargaṇa","ahargana"]],
  "18:6": [["nâḍikâs","n&dikas"], ["ahargaṇa","ahargana"]],
  "18:9": [["1486","I486"]],
  "18:11": [["In the case of the first quantity there are 9½ degrees of Virgo (i. e. 5s 9° 30')","In the ease of the first quantity there are 9^ degrees of Virgo ({, e. 5s 9° 30')"], ["13 degrees.","13 degrees,"]],
  "18:12": [["twenty-four days","twenty -four days"]],
  "18:13": [["through twelve","trough twelve"], ["forty-five days","forty -five days"]],
  "18:14": [["ahargaṇa","aihargapa"], ["150½","150J"]],
  "18:15": [["Deduct from","I)educt from"], ["and divide","apd diyide"]],
  "18:16": [["additive quantity of 2406","additive quantify of 2406"], ["subtractive quantity of 2509","subtractive quantify of 2509"], ["amounts to 127.","amounts fo 127."]],
  "18:18": [["nine minutes (= 1s 15° 51');","nine niinutes (= Is 15° jjl')?"], ["twenty-seven degrees","twenty -seven degrees"]],
  "18:19": [["seven degrees plus twenty-eight","seven degrees twenty-eight"]],
  "18:21": [["nâḍikâs","nadikas"], ["ahargaṇa","ahargania"]],
  "18:22": [["","¬ "], ["vinâḍikâs","vinadikas"]],
  "18:24": [["to be added to the days","to be' added to the days"]],
  "18:26": [["niraṃśa","niramsa"]],
  "18:29": [["anugati.","anugati. - ^"]],
  "18:30": [["beginning from (?) the retrograde motion.","beginning from the retrograde motion,"]],
  "18:31": [["retrograde one.","retrograde one,"]],
  "18:32": [["threefold course.","threefold course,"]],
  "18:34": [["(S'ighragati)","(Slghragati)"], ["four (?).","four•"]],
  "18:35": [["days. The motion","days, The motion"]],
  "18:36": [["","¬ "], ["nâḍikâs","nMikas"], ["ahargaṇa","ahargapa"], [" "," ' "], ["forty-three","forty -three"], ["Mercury.—Mercury passes","Mercury. -^-Mercury passes"], ["true degrees.","true degrees,"]],
  "18:39": [["eighty-one","eighty -one"], ["eighty-eight days","eighty weight days"], ["thirty degrees.","thirty degrees,"]],
  "18:40": [["twenty-three degrees","twepty-three degrees"], ["degrees. These","degrees, These"], ["of Mercury.","of Mercury,"]],
  "18:41": [["follows.","follows. t' ^fS ^! W j® > v ' ' 1* < J |, l.S ’«,"]],
  "18:44": [["","¬ "]],
  "18:45": [["","¬ "]],
  "18:47": [["","¬ "]],
  "18:48": [["","¬ "]],
  "18:50": [["","¬ "], ["thirty-five degrees","thirty -five degrees"]],
  "18:53": [["","¬ "]],
  "18:57": [["(sine of the planet’s) latitude—","(sine of the * planet’s), latitude—"]],
  "18:59": [["vinâḍikâs","vina,dikas"]],
  "18:61": [["","¬ "], ["Varâha","Varaha"]],
  "18:63": [["Varâha","Vardha"]],
  "18:64": [["","¬ "]],
  "18:65": [["","¬ "], ["Varâha","Var&ha"]],
  "18:67": [["ahargaṇa","ahargana"], ["i. e.","i. e,"]],
  "18:68": [["degrees;","degrees.;"]],
  "18:69": [["In sixty-eight days (through) fifty degrees; in two hundred and forty days (through) seventy degrees. Then it sets; (passes) thereupon in fifty-six days (through) fifteen degrees and becomes niraṃśa.","tnrough) fifty degrees; in two hundred and seventy degrees. Then it sets; (passes) thereupon in -six days (through) fifteen degrees and becomes niramsa."]],
  "18:70": [["ahargaṇa","ahargana"]],
  "18:71": [["he falls behind by ten","he falls behind *by ten"], ["and again rises","and again, rises"]],
  "18:72": [["niraṃśa","niramsa"]],
  "18:73": [["ahargaṇa","ahargana"], ["niraṃśa","niramsa"]],
  "18:75": [["niraṃśa","niramsa"]],
  "18:76": [["ahargaṇa","ahargana"], ["niraṃśa","niramsa"]],
  "18:78": [["","¬ "], ["niraṃśa","niramsa"], ["niraṃśa","niramsa"]],
  "18:79": [["","¬ "], ["ahargaṇa","ahargana"]],
  "18:80": [["","¬ "]],
  "18:81": [["niraṃśa","niramsa"]],
};

/** Stanza numbers Thibaut's translation does not print at all ("ch:v"; checked against the scan). */
export const ABSENT: string[] = ["4:13", "4:14", "14:30", "18:25", "18:27", "18:28", "18:33", "18:54", "18:55", "18:56"];

/**
 * Stanzas the OCR lost, typed from the scan (also listed in ABSENT so the parser skips the gap). 4:13 is printed
 * "13. In Aries the seconds are 51; 49; 45; 39; 30; 22; 9......" (leaf 251; the main OCR dropped it; text as in wg1078);
 * 4:14 is printed "14. ......" only, so it stays absent like the bare "?" stanzas of chapter 18.
 */
export const ADDED: Record<string, string> = {
  "4:13": "In Aries the seconds are 51; 49; 45; 39; 30; 22; 9......",
};

/** Printed groups the parser reads as one number: 14:29 is printed "29. 30." */
export const RANGES: Record<string, number> = { "14:29": 30 };

/** Text the parser dropped (a line starting "99." was read as a stanza number; leaf 326). */
FIXES["18:17"] = [
  [
    "if (the pada amounts to) 99. Multiply the risings of Saturn by 31, and divide by 32; (the resulting minutes) are to be added to the negative quantity.",
    "if (the pada amounts to)",
  ],
];

if (FIXES["3:29"]) FIXES["3:29"].push(["vṛiśchika-bhâgâḥ","vrischika-bMg&h"]); else FIXES["3:29"] = [["vṛiśchika-bhâgâḥ","vrischika-bMg&h"]];
if (FIXES["4:30"]) FIXES["4:30"].push(["and 323","and< 323"], ["taken in reverse","taken' reverse"]); else FIXES["4:30"] = [["and 323","and< 323"], ["taken in reverse","taken' reverse"]];
if (FIXES["4:35"]) FIXES["4:35"].push(["śaṅku (i. e.","sanku {%. e."], ["śaṅku","6anku"]); else FIXES["4:35"] = [["śaṅku (i. e.","sanku {%. e."], ["śaṅku","6anku"]];
if (FIXES["4:45"]) FIXES["4:45"].push(["prathama-jîvâ","prathama-jiva"]); else FIXES["4:45"] = [["prathama-jîvâ","prathama-jiva"]];
if (FIXES["4:52"]) FIXES["4:52"].push(["bâhu","b&hu"]); else FIXES["4:52"] = [["bâhu","b&hu"]];
if (FIXES["11:2"]) FIXES["11:2"].push(["of the degrees","of > the degrees"]); else FIXES["11:2"] = [["of the degrees","of > the degrees"]];
if (FIXES["12:4"]) FIXES["12:4"].push(["Commentary]. Multiply the ahargaṇa by 12, and divide by 305; the result are the vyatipâtas.","Commentary]."]); else FIXES["12:4"] = [["Commentary]. Multiply the ahargaṇa by 12, and divide by 305; the result are the vyatipâtas.","Commentary]."]];
if (FIXES["13:23"]) FIXES["13:23"].push(["403 5/9 yojanas","403§ yojanas"]); else FIXES["13:23"] = [["403 5/9 yojanas","403§ yojanas"]];
if (FIXES["13:25"]) FIXES["13:25"].push(["586—1/3 yojanas","586—J yojanas"]); else FIXES["13:25"] = [["586—1/3 yojanas","586—J yojanas"]];
if (FIXES["14:32"]) FIXES["14:32"].push(["nâḍikâ","n&dik&"]); else FIXES["14:32"] = [["nâḍikâ","n&dik&"]];
if (FIXES["14:34"]) FIXES["14:34"].push(["kṛittikâ","krittikâ"], ["Rohiṇî","Rohini"], ["of the ecliptic;","of / the ecliptic;"]); else FIXES["14:34"] = [["kṛittikâ","krittikâ"], ["Rohiṇî","Rohini"], ["of the ecliptic;","of / the ecliptic;"]];
if (FIXES["15:22"]) FIXES["15:22"].push(["Bhadrâśvas","Bhadrâsvas"]); else FIXES["15:22"] = [["Bhadrâśvas","Bhadrâsvas"]];
if (FIXES["18:64"]) FIXES["18:64"].push(["them;","them>"]); else FIXES["18:64"] = [["them;","them>"]];
if (FIXES["18:65"]) FIXES["18:65"].push(["âryâs","&ry&s"]); else FIXES["18:65"] = [["âryâs","&ry&s"]];
if (FIXES["18:66"]) FIXES["18:66"].push(["360 is to be","36X1 is to be"], ["the given time","the 'given time"]); else FIXES["18:66"] = [["360 is to be","36X1 is to be"], ["the given time","the 'given time"]];
if (FIXES["18:79"]) FIXES["18:79"].push(["1118.","111 8V"], ["(The result","•(The result"], ["16518 (?),","16518,"]); else FIXES["18:79"] = [["1118.","111 8V"], ["(The result","•(The result"], ["16518 (?),","16518,"]];
if (FIXES["16:7"]) FIXES["16:7"].push(["S'îghra","S'ighra"]); else FIXES["16:7"] = [["S'îghra","S'ighra"]];
if (FIXES["16:8"]) FIXES["16:8"].push(["S'îghra","S'ighra"]); else FIXES["16:8"] = [["S'îghra","S'ighra"]];
if (FIXES["16:9"]) FIXES["16:9"].push(["S'îghra","S'ighra"], ["S'îghra","S'ighra"]); else FIXES["16:9"] = [["S'îghra","S'ighra"], ["S'îghra","S'ighra"]];
if (FIXES["17:1"]) FIXES["17:1"].push(["S'îghra","S'ighra"]); else FIXES["17:1"] = [["S'îghra","S'ighra"]];
if (FIXES["17:3"]) FIXES["17:3"].push(["S'îghra","S'ighra"]); else FIXES["17:3"] = [["S'îghra","S'ighra"]];
if (FIXES["17:4"]) FIXES["17:4"].push(["S'îghra","S'ighra"]); else FIXES["17:4"] = [["S'îghra","S'ighra"]];
if (FIXES["18:34"]) FIXES["18:34"].push(["S'îghra","S'ighra"]); else FIXES["18:34"] = [["S'îghra","S'ighra"]];
FIXES["14:3"].push(["(i. e.", "({. e."]);
FIXES["4:36"].push(["of the sun.", "of the sun.."]);
FIXES["4:51"].push(["reasoning.", "reasoning.."]);
FIXES["9:26"].push(["a tithi.", "a tithi.."]);
FIXES["4:55"].push(["amplitude.", "amplitude..."]);

/** Review fixes (Dec 8 2026): OCR slips, each checked against the second OCR (wg1078) or the page image. Left as
 *  printed: 1:10 "Siddhânta, So", 4:40 "found in 114", 4:42 "nothern", 14:8 "no shadow Cp.", 14:34 "kṛittikâ". */
const REVIEW: Record<string, [string, string][]> = {
  "1:5": [["sun I am", "sun 1 am"]],
  "4:2": [["(dhruva);", "(dhruva)';"]],
  "4:3": [["double of the arc", "double of the are"]],
  "4:8": [["13; 19", "13;. 19"]],
  "4:19": [["the west-east", "the', west-east"]],
  "4:27": [["(kujyâ)", "(kujyA)"]],
  "4:52": [["amplitude. Deduct", "amplitude. _ Deduct"]],
  "14:26": [["From what", "Prom what"]],
};
for (const [at, list] of Object.entries(REVIEW)) (FIXES[at] ??= []).push(...list);
