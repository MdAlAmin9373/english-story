import "server-only";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/features/auth/session";
import { visitorKind } from "./kind";

// Records one page view. Never throws: a failed counter write must never break
// the page the visitor is loading.
export async function recordVisit(): Promise<void> {
  try {
    const user = await getCurrentUser();
    await db.siteVisit.create({
      data: { kind: visitorKind(user?.role ?? null), userId: user?.id ?? null },
    });
  } catch (err) {
    console.error("[visits] recordVisit failed:", (err as Error).message);
  }
}
