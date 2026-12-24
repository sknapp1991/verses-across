"""Checks for respell.py (no dependencies): python -I scripts/tts/test_respell.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from respell import respell  # noqa: E402

CHANGED = {
    "Matt. vi. 19": "Matt. 6. 19",
    "Rom. xii. 1": "Rom. 12. 1",
    "Ps. cxix. 105": "Ps. 119. 105",
    "Psalm cxxii. 1.": "Psalm 122. 1.",
    "1 St. John iii. 17.": "1 St. John 3. 17.",
    "St. Luke ii. 10, 11.": "St. Luke 2. 10, 11.",
    "2 Cor. ix. 6, 7.": "2 Cor. 9. 6, 7.",
    "Isa. lvii. 16, where": "Isa. 57. 16, where",
    "(John iv. 24)": "(John 4. 24)",
    "Luke viii. 8; vii. 6, which": "Luke 8. 8; 7. 6, which",
    "Matt. vi. 19; vii. 3, 4; x. 2.": "Matt. 6. 19; 7. 3, 4; 10. 2.",
    "see ch. iv.": "see ch. 4.",
    "(chap. xii)": "(chap. 12)",
    "Rom. XII. 1": "Rom. 12. 1",
    "Gen. i. 1": "Gen. 1. 1",
    "as in Rom. viii.": "as in Rom. 8.",
    "Rev. xxi, 3": "Rev. 21, 3",
    "Phœnicians and Œdipus": "Phoenicians and Oedipus",
    "Æschylus on dæmons": "Aeschylus on daemons",
}
SAME = [
    "I am the way.",
    "In the Acts I find this.",
    "Mark, I say unto you.",
    "Mark I, the first",
    "Job did not sin.",
    "John did 3 things.",
    "They are both civil.",
    "Is mix, 3 to 1.",
    "He was ill. 2 Days later",
    "King James I. reigned.",
    "King James I, 1603",
    "Pope John XXIII.",
    "Henry VIII. 5 wives",
    "Peter III.",
    "Roe v. Wade",
    "John v. Smith",
    "vi 19 editor",
    "John i.e. the Baptist",
    "Matt. 6. 19",
    "the chapter I have read",
    "Phoenicians, Aeschylus, daemons and Oedipus",
    "belovèd dianoëtic naïve façade",
]

bad = [f"{a!r} -> {respell(a)!r}, wanted {b!r}" for a, b in CHANGED.items() if respell(a) != b]
bad += [f"{a!r} -> {respell(a)!r}, wanted no change" for a in SAME if respell(a) != a]
if respell("Perunduṛai Śiva Kaṇṇan", "tamil-saivite-hymns") != "Perundurai Shiva Kannan":
    bad.append("tamil check")
if respell("Heimarmenē, Erōs, Aphroditē; belovèd", "hermetica") != "Heimarmene, Eros, Aphrodite; belovèd":
    bad.append("hermetica macron check")
for work, a, b in (
    ("siddur", "Cong. and Reader. On Chanukah; [Selichah]", "Congregation and Reader. On Hanukkah; [Selikha]"),
    ("zohar", "Prov. iii. 19; Cant. v. 2; §§ 42, 47, § 29, viz. Schimeon", "Proverbs 3. 19; Canticles 5. 2; sections  42, 47, section  29, namely Shimeon"),
    ("zohar", "He is. 2 more", "He is. 2 more"),
    ("zohar", "§§ 38-57; II=I×I", "sections  38 to 57; I I=I×I"),
    ("siddur", "Deut. vi. 4—9.", "Deut. 6. 4 to 9."),
    ("amitayurdhyana", "Amitâyus", "[Amitâyus](/ˌʌmɪtˈɑjʊs/)"),
    ("origin-of-man", "Ālaya-vijñāna", "Alaya-[vijnana](/vɪʤnjˈɑnə/)"),
    ("sukhavati-larger", "Ânanda, Gaṅgâ, Srâvakas, Sukhâvatî", "Ananda, Gangâ, Shravakas, Sukhâvatî"),
    ("amitayurdhyana", "Mañgusrî", "Manjushrî"),
    ("origin-of-man", "Açvaghoṣa's Çāstra, Avataṁsaka, Dharma-lakṣaṇa", "Ashvaghosha's Shastra, Avatamsaka, Dharma-lakshana"),
    ("ramcharitmanas", "Ráma of Ayodhyá, Siva's Mayá, 1,00,000 horses", "Ráma of [Ayodhyá](/əjˈOdjə/), Shiva's Maaya, 100,000 horses"),
):
    if respell(a, work) != b:
        bad.append(f"{work}: {a!r} -> {respell(a, work)!r}, wanted {b!r}")
if respell("Aphroditē") != "Aphroditē":
    bad.append("macrons kept outside hermetica")
print("\n".join(bad) or f"ok: {len(CHANGED)} changed, {len(SAME)} unchanged, tamil check, hermetica macrons")
sys.exit(1 if bad else 0)
