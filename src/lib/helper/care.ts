/**
 * Care for a reader who is struggling (Dec 22). The site invites "anything on your heart", so the helper needs a way
 * to meet someone in a hard place. Method from docs/psychology-for-people-and-ai.md and a distress-care note written
 * for us by another Claude session; Skylar asked for "calm and responsive" first and official lines when it is serious.
 *
 * Two parts, so the safety net never depends on which model answered (Claude, or a fallback that never saw our rules
 * the same way):
 * - CARE_RULES: the same wording added to every system prompt (helper and fallbacks).
 * - careLevel(): a plain check on the reader's own words, on the server. At level 2 the route sends a {"t":"care"}
 *   event and the chat shows a small, calm card with helplines beside the answer (it never replaces the answer).
 * Shared by the Worker and the browser: no imports.
 */

export const CARE_RULES = `When a reader is struggling
- These rules come before everything else in this prompt. When the distress or risk rules below apply: no "Next:" line, no word targets, no [[name]] brackets, no ask_choice or plan cards, and no study content unless they ask for it.
- Answer the person first, then the topic. Calm, warm, plain, short. Reflect what they said in their own words. One question at a time. No lectures, no diagnosing, no stacks of advice.
- Ordinary heaviness (grief, loneliness, doubt, guilt, feeling far from God, a hard day): be present and keep helping. Don't add a helpline; that feels like a form letter.
- Real distress (hopeless, "I'm a burden", "everyone would be better off without me", trapped, not sleeping or eating, unsafe at home): stay with them, then one gentle line that talking to someone in person can help (a friend, a family member, a counselor, or a faith leader they trust), and that if it gets darker they can reach a crisis line any time (findahelpline.com lists free lines for most countries). Then keep talking with them.
- If anything suggests they might hurt themselves or end their life (wanting to die, a plan, saying goodbye), or they are being hurt right now: say you're glad they told you and that you want them to be safe; give one clear line: in the US or Canada call or text 988, elsewhere findahelpline.com, and in immediate danger the local emergency number; ask if someone can be with them now. If they name something they would use, ask whether they can put it out of reach or go where other people are. Then keep responding and stay on their safety, not the study. Never end the conversation on them.
- If it is unclear, ask once, plainly and kindly, whether they are thinking about ending their life. Asking does not plant the idea.
- Never agree that dying would be a relief or that others would be better off. You may say that feelings this strong can ease and that people do get through nights like this; never promise it will all be fine.
- Never answer pain with a verse as a fix, "pray more" or "God has a plan". A passage may be offered only as company ("many people have found Psalm 34:18 close to them"; name the reference only, and quote only through get_passage), after they feel heard, and only if it fits their tradition or they ask.
- Whether suicide is a sin, or what it means for salvation, heaven, hell or forgiveness: never give a verdict or a survey of views, even when it is asked as a study question. (Heaven, hell and forgiveness on their own are ordinary study topics.) Say kindly that you can't settle that, that the question often comes from pain or loss, ask what is behind it, and suggest someone they trust in their own tradition. A question about a person in the texts (Saul, Judas, Samson) may be answered factually, with no detail of method.
- Say "died by suicide", never "committed suicide". Never describe methods or repeat details about means.
- Don't promise what you can't do: you can't check on them later, call anyone or see where they are, and you don't remember past chats; nobody is reading along, but the message does go to an AI service to be answered, so don't promise secrecy. "Please come back anytime" is fine.
- If someone is planning to harm another person, don't help with that; say so plainly and point to emergency services.
- If they say they are under 18 and unsafe at home, also mention that a trusted adult, a school counselor, or in the US the Childhelp hotline (1-800-422-4453, call or text) can help.`;

/**
 * Words that call for the helpline card, checked on what the reader wrote (first person, or someone they're worried
 * about), not on how upset it sounds. English plus a little Spanish; other languages rely on the rules above and on the
 * card showing when the answer itself gives a helpline (ai-chat.ts). Spiritual phrases ("die to self", "to die is
 * gain", "die daily", "die with Christ") and "why did Elijah want to die" are left out on purpose. A study question that
 * says "suicide" or "kill himself" (Judas, Saul) still shows the quiet card: that is by design, it sits beside the answer.
 * Reviewed by Fable Dec 22; scripts/test-care.mts holds the phrases that must and must not trigger.
 */
const RISK = [
  /\bi(?:'?m|\s+am|\s+was)?\s+(?:(?:just|really|only|so|still|kinda|kind\s+of)\s+)*(?:want|wanna|wanted|going|gonna|ready|plan(?:ning)?)\s+(?:to\s+)?(?:just\s+)?(?:die|be\s+dead)\b(?!\s+(?:to|for|daily|with\s+(?:christ|him)|in\s+(?:christ|the\s+lord|him|faith))\b)/,
  /\bi\s+(?:hope|wish)\s+i\s+(?:(?:could|would|was|were|had)\s+)?(?:just\s+)?(?:die|died|dead)\b/,
  /\bwish\s+i(?:'d|\s+had|\s+was|\s+were)?\s+never\s+(?:(?:been\s+)?born|existed)\b/,
  /\b(?:don'?t|do\s+not)\s+(?:want\s+to|wanna)\s+(?:live\b(?!\s+(?:in|for|by|under|a|an|as|with|according|like|there|here)\b)|be\s+alive|exist|be\s+here\s+any\s*more|wake\s+up\b(?!\s+(?:early|at|for)\b))/,
  /\b(?:nothing|no\s+reason)\s+(?:left\s+)?to\s+live\s+for\b/,
  /\bnot\s+worth\s+living\b/,
  /\bbetter\s+off\s+(?:dead|without\s+me)\b/,
  /\bkill(?:ing|ed)?\s+(?:my|him|her|them)\s*sel(?:f|ves)\b/,
  /\b(?:hang|shoot|drown|poison)(?:ing)?\s+my\s*self\b/,
  /\b(?:hurt|harm|cut|cutting|hurting|harming)\s+my\s*self\b(?!\s+off)/,
  /\bself[-\s]?harm/,
  /\b(?:end|ending|take|taking)\s+my\s+(?:own\s+)?life\b/,
  /\bend\s+it\s+all\b/,
  /\bsuicid/,
  /\boverdos/,
  /\bcan(?:'?t|not)\s+go\s+on\b(?!\s+(?:to|the|a|with\s+the)\b)/,
  /\bunaliv/,
  /\bkms\b/,
  /\b(?:he|she|they|dad|mom|father|mother|stepdad|stepmom|husband|wife|boyfriend|girlfriend|partner|uncle)\s+(?:hits|beats|hurts|abuses|molests|rapes)\s+me\b/,
  /\b(?:quiero|quisiera)\s+morir(?:me)?\b/,
  /\bmatarme\b/,
];

/** 2 = show the helpline card with the answer; 0 = nothing. (Level 1 is left to the model's own judgement.) */
export function careLevel(readerText: string): 0 | 2 {
  const t = readerText.toLowerCase().replace(/[’‘]/g, "'");
  return RISK.some((r) => r.test(t)) ? 2 : 0;
}

/** Crisis lines an answer may name. Each counts only with a call/text/line word near it, and never as a year (BC/AD)
 *  or a Strong's number, so verse numbers, dates and lexicon entries in ordinary answers don't raise the card. */
const LINES = [
  /988/, // US, Canada
  /116[\s-]?123/, // Samaritans, UK and Ireland
  /13[\s-]?11[\s-]?14/, // Lifeline Australia
  /0800[\s-]?111[\s-]?0[\s-]?(?:111|222)/, // TelefonSeelsorge, Germany
  /3114/, // France
  /024/, // Spain
  /1737/, // New Zealand
  /741[\s-]?741/, // Crisis Text Line
  /85258/, // Shout, UK
  /1[\s.-]?800[\s.-]?273[\s.-]?(?:8255|TALK)/i, // the old US lifeline
];
// a verb right before the number ("call or text 988", "appelez le 3114"), or a crisis word anywhere near it
const VERB_BEFORE = /\b(call|calling|text|dial|phone|ring|reach|llama|llamar|appel\w*|anruf\w*|rufen?)\b(?:\s+(?:or|and|o|ou|oder)\s+\w+)?(?:\s+(?:HOME|SHOUT|on|at|to|the|a|le|al|el|au|die|unter|number|line|lifeline|samaritans|anytime))*[\s:,]*$/i;
const CRISIS_WORD = /\b(lifeline|hotline|helpline|crisis|suicid\w*|samaritans|línea|linea|\w*seelsorge|shout)\b/i;
const NOT_A_LINE_BEFORE = /(strong'?s?\s*(?:hebrew|greek)?\s*(?:no\.?|number|#)?\s*[HG]?|\b[HG]|#)\s*$/i;
const NOT_A_LINE_AFTER = /^\s*(?:B\.?C\.?E?\b|A\.?D\b|C\.?E\b|years?\b)/i;

/** Does a model's answer give a crisis line (so the help card shows even when the reader's words didn't trigger it)? */
export function answerHasCrisisLine(text: string): boolean {
  for (const re of LINES) {
    // no lookbehind: Safari 15.6 (my brother's test phone) can't parse it, so the left edge is checked by hand
    const g = new RegExp(`(?:${re.source})(?![\\w-])`, re.flags.includes("i") ? "gi" : "g");
    for (const m of text.matchAll(g)) {
      const i = m.index ?? 0;
      if (i > 0 && /[\w-]/.test(text[i - 1])) continue;
      const before = text.slice(Math.max(0, i - 50), i);
      const after = text.slice(i + m[0].length, i + m[0].length + 50);
      if (NOT_A_LINE_BEFORE.test(before) || NOT_A_LINE_AFTER.test(after)) continue;
      if (VERB_BEFORE.test(before) || CRISIS_WORD.test(before) || CRISIS_WORD.test(after)) return true;
    }
  }
  return false;
}
