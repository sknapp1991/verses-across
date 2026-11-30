/**
 * The open groups directory: listed study groups on this site, filtered by tradition, book or plan. Never a group's
 * code or storage id (src/lib/group-listings-server.ts).
 */
import { listingsEnv, listOpen } from "@/lib/group-listings-server";

export async function GET(request: Request) {
  return listOpen(request, listingsEnv());
}
