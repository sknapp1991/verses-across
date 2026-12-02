/**
 * The order the helper's services are tried in (src/app/api/ask/route.ts): Claude first, then Gemini, then OpenAI's
 * gpt-oss on Workers AI, silently: the reader never picks one. A service that isn't set up is left out of the list;
 * one that errors (or says it's unavailable) hands over to the next, and any answer text it had already sent is
 * thrown away first ("reset"). A refusal is an answer (it isn't retried on another service).
 */
import type { HelperEvent } from "./protocol";

export type ProviderOutcome = "ok" | "refused" | "unavailable";
export type Provider = { name: string; run: (emit: (e: HelperEvent) => void) => Promise<ProviderOutcome> };

/** Runs the providers in order; returns the name of the one that answered, or null when none could. */
export async function runProviders(list: Provider[], emit: (e: HelperEvent) => void, log: (msg: string, data?: unknown) => void = () => {}): Promise<string | null> {
  for (const p of list) {
    let sent = false;
    const wrapped = (e: HelperEvent) => {
      if (e.t === "text") sent = true;
      if (e.t === "reset") sent = false;
      emit(e);
    };
    try {
      const r = await p.run(wrapped);
      if (r !== "unavailable") return p.name;
      log(`helper: ${p.name} unavailable, trying the next service`);
    } catch (e) {
      log(`helper: ${p.name} failed, trying the next service`, String(e).slice(0, 200));
    }
    if (sent) emit({ t: "reset" });
  }
  return null;
}

/** Which services to try, in order, from what is configured. */
export function providerOrder(have: { claude: boolean; gemini: boolean; workersAi: boolean }): ("claude" | "gemini" | "workers-ai")[] {
  return [...(have.claude ? (["claude"] as const) : []), ...(have.gemini ? (["gemini"] as const) : []), ...(have.workersAi ? (["workers-ai"] as const) : [])];
}
