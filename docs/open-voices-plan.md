# Open voices: a male and a female computer voice for every language (Dec 22, 2026)

Goal (Skylar): use open voice models and this PC's GPU to read scripture aloud in every language over time, ideally
with a male and a female voice each, free on Verses Across and shareable (later Listen Across).

This is research and a plan. Nothing was downloaded, installed or run. **Checked** = read on the model card, repo or
paper on Dec 22. **Third-party** = a review or roundup. **Guess** = my estimate or memory; test before relying on it.
Companion docs: `multilingual-plan.md` (languages, Bible texts), `give-back-plan.md` (where audio can be shared),
`../../Listen Across/IDEA.md`.

## 1. Short answer

1. **The model you saw is ZONOS3 by Zyphra, not an NVIDIA model** (NVIDIA only posted about it on X; that post is from
   the VA session's note, I did not open it). **ZONOS3-Mini** is the one that fits this PC: Apache-2.0 weights, 43
   languages, voice cloning and voice design. It is the **first candidate to test**, not yet the winner: nothing of
   it has been heard here.
2. **Second candidate: VoxCPM2** (Apache-2.0, 30 languages incl. Swahili, makes a voice from a written description,
   ~8 GB). Slower, but no one's real voice is needed.
3. **Keep Kokoro** for English, Spanish, French, Italian, Portuguese. It is proven here, very fast, and does not
   invent or skip words.
4. **NVIDIA's own option is Magpie-Multilingual** (12 languages, commercial use OK). Worth one seat in the listening
   test; it covers nothing the others don't.
5. **For Bengali, Urdu, Tamil, Telugu, Marathi, Punjabi, Hausa, Yoruba, Swahili:** the **OpenBibleTTS** models
   (CC BY-SA 4.0, trained on Open Bible recordings) exist today.
6. **Real gap: Amharic.** Nothing licence-clean, and no usable Bible text either.

## 2. ZONOS3-Mini (checked: model card, voices list, GitHub, technical report)

| | |
|---|---|
| Licence | Weights Apache-2.0; code repo MIT (optional espeak "phonemize" extra is GPL-3.0). No use restrictions beyond Apache listed |
| Size | 0.9B params on disk, about 100M active per step |
| TTS languages (43) | en fr es de it pt nl el sv da no fi pl cs sk hu ro bg ru uk tr ar he ka zh ja ko vi id ms th tl hi bn ta te mr gu kn ml pa or ur. **Not** Persian, Swahili, Amharic, Yoruba, Hausa |
| Ready voices (27) | Female + male: English (several), German, Hindi, Italian, Korean, Mandarin, Portuguese, Spanish, Telugu. French: male only. Every other language: design one or clone one |
| Voice controls | Age, gender, accent, texture, pace, emotion, word-level tags |
| Output | 44.1 kHz; up to 10 minutes per generation |
| Text | Numbers etc. auto-expanded only for en zh ja ko de es fr it pt; we must spell them out for the rest |
| Speed / memory | Vendor figures are on an H100. One third-party tester: RTX 5080, quantized, about 18x real time, ~2.5 GB VRAM (4.2 GB with the full decoder) |
| Windows | Not mentioned by Zyphra. Python CUDA server targets Linux. Paths: the C++/ggml build (third-party: builds on Windows after a small compiler patch), `transformers` from source, or the in-browser WebGPU studio. 16 GB is ample |
| Word timings | Not from TTS. The repo has its own aligner (FuseAlign, ~1.3 GB; licence not checked) |

Vendor word-error rates (lower is better, speaker-embedding prompt): en 2.3, es 2.1, it 2.4, pt 2.6, fr 3.5, de 3.6,
pl 3.7, zh 4.1, id 4.6, vi 4.5, ko 5.0, ru 5.6, tr 6.5, uk 7.0, th 7.7, el 11, tl 11, hi 12.5, ar 12.8, he 15.1.
**These are not good enough to publish unchecked**: even 2% is one wrong word every few verses. No figures for bn, ur,
ta, te, mr, pa.

**Open questions:** who the 27 default voices are (the repo does not say; ask Zyphra, or design our own); whether
voice design works outside English; how non-English actually sounds.

**Already in motion:** Ari handed Local AI Claude a ZONOS3-Mini vs Kokoro test on Dec 22
(`Claude's Corner/town-hall/handoffs.md`). I found no results yet. **Do not download or test it twice**: add the
scripture checks in Phase 0 to that test.

## 3. NVIDIA's releases (checked: model card and licence)

| | Magpie TTS Multilingual 357M (v2607, Jul 2026) | Magpie TTS Zeroshot / Riva NIM |
|---|---|---|
| Weights | Open on Hugging Face | Access by approval; I found no open weights (third-party) |
| Licence | **NVIDIA Open Model License** (Oct 24, 2025): commercial use OK; NVIDIA claims no rights in output; an output is not a derivative model; redistributing the model needs the licence + notice; rights end if you bypass its guardrails without a substitute | NIM container terms (not checked) |
| Languages | ar de en es fr hi it ja ko pt vi zh | 12 (third-party) |
| Voices | 5: Sofia, Aria (female), Jason, Leo, John Van Stan (male); genders partly inferred from names. Card calls them English speakers used across all 12, so expect some accent (guess). NIM may offer more per language | Clones from 5-30 s |
| Runs here | NeMo on Linux, so WSL2 on this PC (guess). VRAM not stated on the card; serving at batch 8 is listed as 12.6 GB | - |
| Long text | 20 s per chunk, or sliding-window long mode. No word timings | - |

- "John Van Stan" is a real LibriVox reader's voice. Public-domain recordings are a licence, not his consent to be a
  synthetic Bible reader. **I'd skip that preset.**
- Magpie can be fine-tuned for a new language with NeMo (no stated data or VRAM minimum; examples use 8 GPUs).
- NVIDIA's other new speech releases (Nemotron 3.5 Transcribe) are speech-to-text, not voices.

## 4. The rest of the field

**Usable (commercial OK)**

| Model | Licence | Languages | Voices | 16 GB? | Notes |
|---|---|---|---|---|---|
| Kokoro-82M | Apache-2.0 (checked) | en es fr it pt hi ja zh (+ en-GB) | Fixed. French female only. Male voices grade C/D; hi, ja C; zh D | Yes, CPU is fine | Measured here: 36-41x real time |
| VoxCPM2 | Apache-2.0 (checked) | ar da de el en es fi fr he hi id it ja km ko lo ms my nl no pl pt ru sv sw th tl tr vi zh | Designed from a description, or cloned | Yes, ~8 GB | 48 kHz; speed 0.3x of audio length on a 4090; LoRA fine-tune from 5-10 min |
| Piper | Engine GPL-3.0; **each voice has its own licence** | ~40, incl. ar fa ru uk de fr es pt it el he vi zh sw ur | Fixed, per voice | Yes, CPU | Flat but steady. Table below |
| OpenBibleTTS (EveryVoice / VITS / F5) | CC BY-SA 4.0 on the cards spot-checked | 37: incl. ar bn gu ha hi kn ml mr ne om pa sw ta te tr ur vi yo, Igbo, Shona, Lingala. No Persian, no Amharic | Training-set speakers; genders not stated | Yes (likely) | Paper's mean word error 17% (EveryVoice, its best) to 45% (F5): listen hard. EveryVoice and VITS are trained from scratch; the F5 cards name F5-TTS as base, so I'd avoid F5 |
| Indic Parler-TTS | Apache-2.0, gated (needs an HF login and accept) | 21 incl. bn hi mr ta te ur ne; Punjabi unofficial | Named speakers (male/female pairs for bn hi mr pa; none listed for Urdu) | Yes (guess) | AI4Bharat |
| IndicF5 | MIT, gated | 11 Indian | Clone only | Yes (guess) | |
| Chatterbox Multilingual V3 | MIT (checked) | 23 incl. ar he hi ms ru sw tr zh | Clone only | Yes (~4 GB) | Audio carries an inaudible watermark; no longer maintained commercially (third-party) |
| Qwen3-TTS | Apache-2.0 (checked) | zh en ja ko de fr ru pt es it | Voice design + clone + presets | Yes (~8 GB) | Already used for the VA shorts narrator |
| CosyVoice 3 | Apache-2.0 (third-party) | zh en ja ko de es fr it ru | Clone | Yes (guess) | Adds no new language |
| MOSS-TTS v1.5 | Apache-2.0 (checked) | 31 incl. fa sw tl | Clone / direct | 8B model is tight or too big at full precision (guess); smaller variants exist | Back-up for Persian |
| Sesame CSM, Dia, Orpheus, Zonos v0.1 | Apache-2.0 (third-party) | Mostly English (Zonos 5 languages) | | Yes | Nothing we need |
| Persian community models | alifthi VITS CC BY 4.0; Audio8-TTS-Persian and MOSS-TTS-Nano-Persian Apache-2.0 | fa | | Yes | Trained on CC0 data (ManaTTS, Common Voice) |

**Not for open publishing**

| Model | Why |
|---|---|
| Meta MMS-TTS (1,100 languages) | CC BY-NC 4.0 (checked). Fine privately as a quality yardstick; never in CC0/CC BY uploads |
| OmniVoice (600+ languages) | Weights CC BY-NC (checked), though the code is Apache |
| omnivoice-amharic | Labelled Apache, but built on OmniVoice and the HiggsAudio tokenizer (separate Boson licence): **not clean** until the author explains |
| Coqui XTTS-v2 | CPML: non-commercial, including the output (from memory) |
| F5-TTS official weights, Voxtral TTS, Higgs v3, Fish S2, MaskGCT, Spark-TTS | Non-commercial or research licences (third-party; MaskGCT/Spark from memory) |
| IndexTTS, StyleTTS2 weights | Custom terms (not checked) |

**Piper voices worth using** (licences from each MODEL_CARD; genders from names and memory)

| Language | Clean (CC0 / PD / CC BY) | Avoid |
|---|---|---|
| es | davefx (M, CC0), sharvard (M+F, CC BY 3.0), es_MX claude (F, Apache) | |
| pt-BR | faber, cadu, jeff (M, CC0) | |
| fr | upmc jessica/pierre (F/M, CC BY-SA), siwis (F) | tom (AGPL) |
| de | thorsten (M, CC0), kerstin (F, CC0) | pavoque (NC) |
| it | paola (F, CC0) | |
| ru | dmitri, denis (M, CC0), natasha (F, CC BY) | irina (unknown), ruslan (NC) |
| uk | lada, tetiana (F), mykyta, oleksa (M) (Apache/CC0) | |
| ar | clartts (CC BY 4.0, classical Arabic, male) | kareem (licence unclear) |
| fa | amir, ganji, reza_ibrahim (CC0) | magnoliasis (none) |
| zh | chaowen (CC0) | huayan (unknown), xiao_ya (NC) |
| vi | vais1000 (CC BY 4.0) | vivos (NC) |
| ur | fasih, aegis_female (MIT; training data not stated) | |
| el | rapunzelina (F, CC0; in use) | joy (NC) |
| hi, id, ko, th, tr | none | all NC or restricted |

## 5. The licence of the audio is set by the text too

| Bible text (from `multilingual-plan.md`) | Audio can be released as |
|---|---|
| Public domain: es, pt, fr, de, ru, ar (Van Dyck), zh (CUV), ko 1910, vi 1934, fa OPV, uk Kulish, he WLC, el, la | **CC0** |
| CC BY-SA: hi bn ur ta te mr pa (IRV), yo ha (Biblica), sw, tl, id (TSI, OT partial) | **CC BY-SA 4.0** |
| NC: Tanzil translations, Indonesian AYT | Non-commercial only; keep out of the open library |
| ND: Turkish YTC, Polish UBG | Hold; reading aloud is arguably not a change, but I'm not sure. Ask the publisher |

OpenBibleTTS voice cards say CC BY-SA, so release their audio as CC BY-SA even over a PD text. CC0 only waives rights
we actually have (pure machine audio may carry none); it is the honest label. archive.org accepts all of these.

## 6. Voice matrix

First choice is a **candidate to audition**, not a verdict. Z = ZONOS3-Mini, V = VoxCPM2, K = Kokoro, M = Magpie,
P = Piper, OB = OpenBibleTTS, IP = Indic Parler. "design" = make our own voice from a description.

| Language | Female: first / backup | Male: first / backup | State |
|---|---|---|---|
| English | K af_heart (done) | K am_michael, bm_george (done) | Done |
| Spanish | K ef_dora (done) | Z Rodrigo / K em_alex, P davefx | On paper |
| Portuguese (BR) | K pf_dora (done) | Z Thiago / K pm_alex, P faber | On paper |
| French | K ff_siwis (done) | Z Gaspard / M Jason, P pierre | On paper |
| Italian | K if_sara (done) | Z Lorenzo / K im_nicola | On paper |
| German | Z Liesel / P kerstin | Z Wolfgang / P thorsten | On paper |
| Russian | V design / Z design, P natasha | V design / P dmitri | On paper |
| Hindi | Z Ananya / IP Divya, K hf_alpha | Z Arjun / IP Rohit | Test (12.5% error) |
| Arabic | M Sofia / Z or V design | P clartts / V design | Test (diacritics help; Z 12.8%) |
| Chinese (Mandarin) | Z Meilin / V design | Z Haoran / V design | Test tones; presets are "energetic" |
| Indonesian | Z design / V design | Z design / V design | Good on paper |
| Japanese | Z design / V, K jf_alpha | Z design / V, M | Test pitch accent |
| Korean | Z Seoyeon / M | Z Minjun / M | Test (1910 spelling may trip it, guess) |
| Vietnamese | V design / Z design, P vais1000 | V design / M | Good on paper (1934 spelling to check) |
| Tagalog | Z or V design | Z or V design | Test |
| Bengali | IP Sita / Z design, OB | IP Arjun / Z design, OB | Test |
| Urdu | Z design / OB, P aegis | Z design / OB, P fasih | Test |
| Persian | alifthi or Audio8 / MOSS | P amir / MOSS | **Weak**: Z unlisted (27% error), female unproven |
| Swahili | V design / OB | V design / OB | Test |
| Turkish | V design / Z design | V design / Z design | Voice fine; **text is ND** |
| Tamil | IP Jaya / Z design, OB | OB / Z design | Test |
| Telugu | Z Sravya / IP Lalitha | Z Chaitanya / IP Prakash | Good on paper |
| Marathi | IP Sunita / Z design, OB | IP Sanjay / Z design, OB | Test |
| Punjabi | IP Divjot (unofficial) / Z design, OB | IP Gurpreet / Z design, OB | Test |
| Thai | V design / Z design | V design / Z design | Test; **no full Thai Bible text picked** |
| Hausa | OB | OB | **Thin**: one family of models; check both genders exist |
| Yoruba | OB | OB | **Thin**; tone marks matter |
| Amharic | - | - | **Gap** (voice and text) |
| Ukrainian | P lada / Z design | P mykyta / Z design | On paper |
| Polish | V design / P gosia | V design / P darkman | Voice fine; **text is ND** (Cylkow PD covers part of the OT) |
| Hebrew | V design / Z design | V design / P saspeech (check its licence) | **Weak**: biblical Hebrew with points is not what modern voices learned |
| Greek / Latin | P rapunzelina / K Italian voice (done) | Z or V design | Greek male missing |

**Our own voices (recommended way to get male + female everywhere):** design one female and one male reader per
language with VoxCPM2 or Qwen3 (both Apache), pick by ear, save that short synthetic clip, then clone *from that clip*
for every verse. The voice stays the same across 31,000 verses (raw voice design varies run to run), it is ours, and
no real person is copied. Where ZONOS3 wins the listening test, the same clips feed it.

## 7. Making and adapting voices on 16 GB

| Route | Data needed | Cost on this PC (guesses) | Use for |
|---|---|---|---|
| Design a voice (no training) | None | Minutes | First choice everywhere the language is covered |
| LoRA on VoxCPM2 | 5-10 min claimed (card); 1-3 h more realistic | Hours | Fixing accent or register in a covered language |
| Fine-tune Piper (VITS) from a checkpoint | 1-3 h, one consenting reader | A night or two | A steady, fast voice; small languages |
| Train from scratch (VITS / EveryVoice) | 10-100 h aligned audio (OB used 63-128 h) | Days to weeks | Amharic, Ge'ez, others with nothing |
| Fine-tune Magpie / add a language | Not stated | Unknown; may not fit comfortably | Probably not worth it |

**Data sources**

| Source | Licence | Note |
|---|---|---|
| Google WaxalNLP (TTS subsets) | CC BY or BY-SA, **differs per language** | Studio recordings by consenting voice actors; Hausa, Yoruba, Swahili (BY-SA) |
| Open Bible / BibleTTS / OpenBibleTTS data | CC BY-SA 4.0 | Right domain, verse-aligned |
| ManaTTS (Persian, 114 h) | CC0 (checked) | Single speaker |
| Common Voice | CC0 | Via Mozilla Data Collective account; no re-hosting, no identifying speakers; mostly casual recordings, weak for narration |
| LibriVox | Public domain | Legal to train on; **ask the reader before imitating one person** |
| Our own recordings (family, friends, volunteers) | Written consent, we choose the licence | Best option for Amharic |

**Rules:** never clone a real person without their clear consent (a licence on a recording is not consent to copy a
voice). Never use the Claude C voice, in products or as a reference clip. Every file says "computer voice" and names
the model, voice, text edition and licence.

## 8. Accuracy: the part that matters most for scripture

The newer models (ZONOS3, VoxCPM2, Magpie, Qwen, Chatterbox) can **skip, repeat or invent words**. Kokoro and Piper
are far steadier. So every new voice needs:

1. **One verse per generation** (gives exact verse timings for the read-along, no aligner needed).
2. **Listen back with faster-whisper** on every verse; re-render over the error threshold; list what still fails. For
   small languages Whisper is weak itself, so failures there need a human.
3. **Word highlighting** from Whisper word times matched to our text (we already do this in `word-times.py`). Avoid
   aligners with NC weights (for example Meta's MMS aligner, from memory).
4. **A fluent listener** signs off 3 chapters per voice before it goes public.
5. Spell out numbers; keep a per-language name/pronunciation list.

**I would not machine-voice:** the Arabic Qur'an, Gurbani (Guru Granth Sahib), or chanted Torah/Vedic text. Those are
recitation traditions; a computer reading them is likely to hurt the people we mean to serve. Use human reciters with
permission. Translations of meaning are a separate, lesser question.

## 9. Phased plan

GPU hours per Bible (about 75 hours of audio; measured here: our WEB Kokoro set is 1.5 GB):

| Engine | Render hours per voice | Basis |
|---|---:|---|
| Kokoro | ~2 | Measured 36-41x (old PC) |
| Piper / EveryVoice / VITS | 2-4 | Guess |
| ZONOS3-Mini | 5-10 | Guess from one tester's 18x on an RTX 5080 |
| Magpie | 5-15 | Guess |
| VoxCPM2 | 40-60 | Guess from 0.3x on a 4090 |
| Qwen3 / Chatterbox | 40-100 | Guess |

Add about 3 hours for the Whisper check and timings, plus 5-10% re-renders. Time one book (Ruth or Jonah) before
booking a whole Bible. A New Testament is about a quarter.

**Phase 0 - listening test (one or two evenings).** Fold into Local AI Claude's ZONOS3 test: Psalm 23, a genealogy,
a numbers-heavy passage, John 1:1-18; Spanish, Hindi, Arabic, Chinese, Indonesian, Russian; male and female;
ZONOS3 vs VoxCPM2 vs Magpie vs Kokoro/Piper. Record speed, VRAM, Whisper error rate, whether it installs on Windows.
Skylar judges the sound; a native speaker judges the language.

**Phase 1 - languages with good quality now.** (a) Male Bibles in es, pt, it with Kokoro (~6 h total), French male
after the test. (b) de (ready voices), ru, then hi, zh, id, ko, vi, ar with the winning engine. (c) uk with Piper.
Item (b) is 16 voice-Bibles: about 80-160 GPU hours on ZONOS3, 640-960 on VoxCPM2 (guesses), so weeks or months of nights.

**Phase 2.** ja, tl, bn, ur, sw, ta, te, mr, pa, fa (NT or Psalms first as the pilot), then Qur'an *translation* and
other classics only where the text licence is open.

**Phase 3.** he, th, ha, yo (ready-made models, so move them up if someone can check them), other Open Bible languages,
Greek male, then Amharic and Ge'ez by recording consenting readers or finding a clean corpus. Publish to archive.org
(Skylar's account and clicks) and the Listen Across pipeline so others can run it.

**Storage:** about 1.4 GB per voice per Bible at 40 kbps; 30 languages x 2 voices is about 85 GB (R2 would be roughly
a dollar or two a month; price from memory).

**Shared-PC etiquette:** read `Claude HQ/state/heavy-jobs.md` and add a line first; one GPU job at a time; stay out of
the HOUSE-RULES quiet windows; keep ~4 GB RAM free; render per chapter so a stop loses nothing; kill leftover child
processes. Downloads get a note per HOUSE-RULES.

## 10. For Skylar to decide

1. Is "designed voices, never a real person's" the rule for Listen Across? (I recommend yes.)
2. CC BY-SA audio is fine for Hindi, Bengali, Urdu and the like, or CC0 only?
3. Do you know native listeners for any of these? That, more than GPU time, sets how fast languages can ship.
4. No machine voice for Qur'an Arabic, Gurbani or chant? (I recommend none.)
5. Ask Zyphra where the 27 default voices come from before publishing with them (a short public question; your click).

## 11. Sources

ZONOS3: <https://huggingface.co/Zyphra/ZONOS3-Mini> (+ `voices/voices.json`), <https://github.com/Zyphra/ZONOS3-Mini>,
<https://arxiv.org/html/2611.16525>, <https://www.zyphra.com/our-work/zonos3-mini>,
<https://aireiter.com/blog/zonos3-mini-review> (third-party). NVIDIA:
<https://huggingface.co/nvidia/magpie_tts_multilingual_357m>,
<https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-license/>,
<https://huggingface.co/blog/nvidia/magpie-tts-multilingual-voice-agents>,
<https://docs.nvidia.com/nemo/speech/nightly/tts/magpietts-finetuning.html>. Others:
<https://huggingface.co/openbmb/VoxCPM2>, <https://huggingface.co/hexgrad/Kokoro-82M> (VOICES.md),
<https://huggingface.co/rhasspy/piper-voices>, <https://arxiv.org/html/2606.09553>,
<https://huggingface.co/multilingual-tts>, <https://huggingface.co/ai4bharat/indic-parler-tts>,
<https://huggingface.co/ResembleAI/chatterbox>, <https://huggingface.co/OpenMOSS-Team/MOSS-TTS-v1.5>,
<https://huggingface.co/k2-fsa/OmniVoice>, <https://huggingface.co/african-low-resource/omnivoice-amharic>,
<https://huggingface.co/datasets/google/WaxalNLP>, <https://huggingface.co/datasets/MahtaFetrat/Mana-TTS>,
<https://wiki.librivox.org/index.php?title=LibriVox_and_Artificial_Intelligence_%28AI%29>.
