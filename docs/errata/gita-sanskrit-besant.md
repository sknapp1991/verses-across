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

Not listed (readings or spelling conventions, not slips): 1:28 singular दृष्ट्वेमं स्वजनं … समुपस्थितम्, 1:34 श्याल/स्याल,
1:37 स्वबान्धवान्/सबान्धवान्, 3:2 व्यामिश्रेणेव/…णैव, 5:8 word order, 6:7 मानापमान/मानावमान, 6:11 चेल/चैल,
6:31 वर्त्तमान (older prints double t after r), 7:11 बलवतामस्मि/बलवतां चाहं, 8:7 असंशयम्/असंशयः, 11:20 word order, 12:7 न चिरात्/नचिरात्, 12:14 यो मे भक्तः/यो मद्भक्तः, 12:18 अपमान/अवमान, and chapter 2's klaivya/klaibya, bhaikṣya/bhaikṣa, jijīviṣāma.
