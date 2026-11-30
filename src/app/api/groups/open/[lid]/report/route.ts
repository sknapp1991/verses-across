/** Report a listed group to the team; the same reply whatever happens (src/lib/group-listings-server.ts). */
import { listingsEnv, reportOpen } from "@/lib/group-listings-server";

type Ctx = { params: Promise<{ lid: string }> };

export async function POST(request: Request, ctx: Ctx) {
  return reportOpen(request, (await ctx.params).lid, listingsEnv());
}
