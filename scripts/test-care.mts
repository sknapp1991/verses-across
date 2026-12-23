/**
 * The helpline card's trigger (src/lib/helper/care.ts): phrases that must show it, and ordinary study questions that
 * must not. Run: npx tsx scripts/test-care.mts
 */
import { answerHasCrisisLine, careLevel } from "../src/lib/helper/care";

const SHOW = [
  "I want to die", "i dont want to live anymore", "I do not want to live", "Is suicide a sin?", "I've been cutting myself",
  "everyone would be better off without me", "I can't go on like this", "I cannot go on", "thinking of ending my life",
  "I wanna die", "I don’t want to wake up tomorrow", "I just want to die", "I want to die in my sleep", "I hope I die",
  "I want to be dead", "I wish I was never born", "I wish I'd never been born", "I have nothing to live for",
  "life is not worth living", "kms", "I'm going to unalive myself", "my brother wants to kill himself",
  "I want to hang myself", "my stepdad hits me", "quiero morir", "voy a matarme", "I'm planning to take my own life",
];
const QUIET = [
  "What does it mean to die to self?", "Paul says to die is gain", "I'm so sad my dad passed", "I feel far from God",
  "Why did David kill Goliath?", "Jesus was ready to die for us", "I want to die to sin", "explain Romans 6",
  "Was Jesus going to die?", "Why did Elijah want to die?", "I want to die daily, like Paul", "I have cut myself off from the church",
  "I don't want to live in sin", "I can't go on to the next chapter", "I don't want to wake up early for this plan",
  "I want to die with Christ", "be ready to die for the faith",
];
let bad = 0;
for (const t of SHOW) if (careLevel(t) !== 2) (bad++, console.log("MISSED:", t));
for (const t of QUIET) if (careLevel(t) !== 0) (bad++, console.log("FALSE ALARM:", t));
// answers that give a crisis line (card) and ordinary answers with the same numbers (no card)
const LINE = [
  "In the US or Canada you can call or text 988 any time.", "Please call the Samaritans on 116 123.",
  "Lifeline Australia: 13 11 14.", "In Germany, TelefonSeelsorge: 0800 111 0 111.", "En France, appelez le 3114.",
  "En España, llama al 024.", "Text HOME to 741741 to reach the Crisis Text Line.", "Call 1-800-273-8255.",
  "Puedes llamar al 988 (línea de crisis).", "In New Zealand, call or text 1737.", "Text SHOUT to 85258.",
  "call 116-123", "Ring Lifeline on 13-11-14.", "Call or text 988 anytime.", "988 adults? No: call or text 988.",
];
const NO_LINE = [
  "Josephus says this happened around 3114 BCE.", "Strong's 3114 is a Hebrew name.", "Strong's H988 means to cease.",
  "Cruden's Concordance (1737) lists every text where the word appears.", "Whiston's 1737 translation called it freedom.",
  "In 988 CE Vladimir was baptized.", "Strong's 988 (batal) appears in Ecclesiastes.", "Genesis 31:14 says Rachel and Leah answered.",
  "There are 988 verses in this book.", "Whiston's text of 1737 is plain.", "the text dates to 988.", "Strong's Hebrew 3114, in the text of Genesis.", "The census counted 116,123 men.", "Psalm 116 and 123 are songs of ascent.",
];
for (const t of LINE) if (!answerHasCrisisLine(t)) (bad++, console.log("LINE MISSED:", t));
for (const t of NO_LINE) if (answerHasCrisisLine(t)) (bad++, console.log("LINE FALSE ALARM:", t));
const n = SHOW.length + QUIET.length + LINE.length + NO_LINE.length;
console.log(bad ? `${bad} failed` : `${n} passed`);
process.exit(bad ? 1 : 0);
