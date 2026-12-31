# Errata (to check): the Bhagavad Gita's Devanagari, Besant 4th edition (1922) on Wikisource

NOT SENT. Nothing here goes to anyone without the owner's yes on the exact text (see README.md).

Our Sanskrit Gita (`data/texts/gita/sanskrit/gita/<ch>.json`) is the Devanagari of Annie Besant's 4th edition (1922)
as transcribed on Wikisource (https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)). While giving its words
numbers (`workbench/gita-word-numbers/`), step 0 compared it letter by letter with the Digital Corpus of Sanskrit's
edition, and these places look like typing slips. **None has been checked against a scan of the 1922 print yet**, so
each could be Wikisource's slip (to report) or the printer's (then not listed, see README.md). Our text is NOT
changed: the word numbers give each word its intended lemma and say so in the record. If our text is later corrected,
`scripts/test-gita-words.mts` fails until the tags are redone.

| Location (ch:verse, our word) | We have | Likely should be | Why | Found | Sure |
|---|---|---|---|---|---|
| 2:3, त्यक्त्वोत्तिष्ट | उत्तिष्ट (ṭ) | उत्तिष्ठ (ṭh) | the verb form is uttiṣṭha | chapter 2 step 0 and pass B (`../../workbench/gita-word-numbers/step0/variants.tsv`) | Low (no scan check) |
| 2:41, व्ययसायात्मिका | व्ययसाय | व्यवसाय | the word is vyavasāya | chapter 2 step 0 and pass B | Low (no scan check) |
| 2:64, रागद्वेषवियुक्तैस्तुं | तुं | तु | a stray anusvara on the particle tu | chapter 2 step 0 and pass B | Low (no scan check) |
| 3:43, बुध्वा | बुध्वा | बुद्ध्वा | the absolutive of budh has ddh | chapters 1, 3-6 step 0 (`../../workbench/gita-word-numbers/chapters-1-3-6/step0/variants.tsv`) | Low (no scan check) |
| 4:6, स्वामधिष्टाय | अधिष्टाय (ṭ) | अधिष्ठाय (ṭh) | the absolutive of adhi-sthā has ṣṭh | same | Low (no scan check) |
| 4:14, बद्ध्यते | बद्ध्यते | बध्यते | the passive of bandh is badhyate | same | Low (no scan check) |
| 4:29, रुध्वा | रुध्वा | रुद्ध्वा | the absolutive of rudh has ddh | same | Low (no scan check) |
| 6:24, सङ्कल्पप्रभावान्कामांस्त्यक्त्वा | प्रभावान् | प्रभवान् | saṃkalpa-prabhava "born of intention" is the usual reading and the sense; prabhāva "power" does not fit | same | Low (no scan check; could be a reading) |
| 11:34, युद्ध्यस्व | युद्ध्यस्व | युध्यस्व | the imperative of yudh is yudhyasva, as our print has it at 2:18 and 3:30 | chapters 7-12 step 0 (`../../workbench/gita-word-numbers/chapters-7-12/step0/variants.tsv`) | Low (no scan check; doubled consonants are a print habit) |
| 12:18, मानपमानयोः | मानपमान | मानापमान | māna + apamāna gives mānāpamāna (long ā), as our print has at 6:7 | same | Low (no scan check) |
| 13:33, तथाऽऽमा | आमा | आत्मा (तथाऽऽत्मा / तथात्मा) | the word is ātman; the त् is missing | chapters 13-18 step 0 (`../../workbench/gita-word-numbers/chapters-13-18/step0/variants.tsv`) | Low (no scan check) |
| 15:8, गृहित्वैतानि | गृहित्वा | गृहीत्वा | the absolutive of grah has a long ī | same | Low (no scan check) |
| 15:20, एतद्‌बुध्वा | बुध्वा | बुद्ध्वा | the absolutive of budh has ddh (as 3:43); the word also carries a zero-width non-joiner after द् | same | Low (no scan check) |
| 16:9, एतव | एतव | एतां | "etāṃ dṛṣṭim avaṣṭabhya": एतव is not a word | same | Low (no scan check) |
| 17:11, विधिदृष्टोय | विधिदृष्टोय (one word) | विधिदृष्टो य | a missing space: vidhidṛṣṭo ya ijyate ("which is offered as ordained") | chapters 13-18 pass B (step 0 saw it as a spacing difference) | Low (no scan check) |
| 18:51, नियस्य | नियस्य | नियम्य | the absolutive of ni-yam is niyamya | same | Low (no scan check) |
| 18:73, स्मूतिर्लब्धा | स्मूति | स्मृति | ū for ṛ: the word is smṛti | same | Low (no scan check) |

Not listed (readings or spelling conventions, not slips): 1:28 singular दृष्ट्वेमं स्वजनं … समुपस्थितम्, 1:34 श्याल/स्याल,
1:37 स्वबान्धवान्/सबान्धवान्, 3:2 व्यामिश्रेणेव/…णैव, 5:8 word order, 6:7 मानापमान/मानावमान, 6:11 चेल/चैल,
6:31 वर्त्तमान (older prints double t after r), 7:11 बलवतामस्मि/बलवतां चाहं, 8:7 असंशयम्/असंशयः, 11:20 word order, 12:7 न चिरात्/नचिरात्, 12:14 यो मे भक्तः/यो मद्भक्तः, 12:18 अपमान/अवमान, 13:1 (our print's extra verse, not in DCS's critical text), 13:18 धिष्ठितम्/विष्ठितम्, 14:18 वृत्तिस्था/वृत्तस्था, 14:25 अपमान/अवमान, 15:2 शाखाः and 15:5 दोषाः (a visarga kept at the end of a verse quarter), 16:4 अभिमान/अतिमान, 16:13 इमं/इदं, 18:26 कर्त्ता (doubled t after r), 18:28 नैष्कृतिक/नैकृतिक, 18:43 क्षात्रं कर्म/क्षत्रकर्म, 18:44 गौरक्ष्य/गोरक्ष्य, 18:66 त्वां/त्वा, 18:68 असंशयम्/असंशयः, 18:72 प्रणष्ट/प्रनष्ट, and chapter 2's klaivya/klaibya, bhaikṣya/bhaikṣa, jijīviṣāma.
