import { recordVisit } from "@/features/visits/record";

// Called once per page view by VisitTracker. POST is never cached.
export async function POST() {
  await recordVisit();
  return new Response(null, { status: 204 });
}
