import "server-only";
import { db } from "@/lib/db";

export type VisitCounts = {
  total: number;
  admin: number;
  user: number;
  guest: number;
};

// Admin-only read; call after requireAdmin() inside a <Suspense> boundary.
export async function getVisitCounts(): Promise<VisitCounts> {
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
}
