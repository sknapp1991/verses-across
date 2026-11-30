/**
 * Join a listed group: its code, to at most LISTING.joinsPerHour different people in any 60 minutes for one listing
 * (repeats from the same person within the hour don't count twice). The work, and what is kept, is in joinOpen
 * (src/lib/group-listings-server.ts).
 */
import { joinOpen, listingsEnv } from "@/lib/group-listings-server";

type Ctx = { params: Promise<{ lid: string }> };

export async function POST(request: Request, ctx: Ctx) {
  return joinOpen(request, (await ctx.params).lid, listingsEnv());
}
