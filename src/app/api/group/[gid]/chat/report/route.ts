/** Report one chat message to the team (Dec 22, safety in groups); the same reply whatever happens (src/lib/group-listings-server.ts reportMessage). */
import { listingsEnv, reportMessage } from "@/lib/group-listings-server";

type Ctx = { params: Promise<{ gid: string }> };

export async function POST(request: Request, ctx: Ctx) {
  return reportMessage(request, (await ctx.params).gid, listingsEnv());
}
