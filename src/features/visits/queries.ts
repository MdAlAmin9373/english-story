import "server-only";
import { db } from "@/lib/db";

export type VisitCounts = {
  total: number;
  admin: number;
  user: number;
  guest: number;
};

const ZERO: VisitCounts = { total: 0, admin: 0, user: 0, guest: 0 };

// Admin-only read; call after requireAdmin() inside a <Suspense> boundary.
// Never throws: the counter must not take down the admin panel — e.g. while the
// SiteVisit table does not exist yet because the migration has not been applied.
export async function getVisitCounts(): Promise<VisitCounts> {
  try {
    const [rows, total] = await Promise.all([
      db.siteVisit.groupBy({ by: ["kind"], _count: { _all: true } }),
      db.siteVisit.count(),
    ]);

    const byKind: Record<string, number> = {};
    for (const row of rows) byKind[row.kind] = row._count._all;

    return {
      total,
      admin: byKind.ADMIN ?? 0,
      user: byKind.USER ?? 0,
      guest: byKind.GUEST ?? 0,
    };
  } catch (err) {
    console.error("[visits] getVisitCounts failed:", (err as Error).message);
    return ZERO;
  }
}
