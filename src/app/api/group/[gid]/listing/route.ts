/**
 * A study group's listing in the open groups directory: GET (any member sees whether it's listed), PUT (the leader
 * lists or updates it), DELETE (the leader or a co-leader takes it out), POST { action: "move" } (Dec 23: the leader's
 * app moves the listing to the group's new code after a move). The work is in src/lib/group-listings-server.ts.
 */
import { deleteListing, getListing, listingsEnv, moveListing, putListing } from "@/lib/group-listings-server";

type Ctx = { params: Promise<{ gid: string }> };

export async function GET(request: Request, ctx: Ctx) {
  return getListing(request, (await ctx.params).gid, listingsEnv());
}

export async function PUT(request: Request, ctx: Ctx) {
  return putListing(request, (await ctx.params).gid, listingsEnv());
}

export async function DELETE(request: Request, ctx: Ctx) {
  return deleteListing(request, (await ctx.params).gid, listingsEnv());
}

export async function POST(request: Request, ctx: Ctx) {
  return moveListing(request, (await ctx.params).gid, listingsEnv());
}
