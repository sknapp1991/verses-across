/**
 * The helpline card's trigger (src/lib/helper/care.ts): phrases that must show it, and ordinary study questions that
 * must not. Run: npx tsx scripts/test-care.mts
 */
import { careLevel } from "../src/lib/helper/care";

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
console.log(bad ? `${bad} failed` : `${SHOW.length + QUIET.length} passed`);
process.exit(bad ? 1 : 0);
