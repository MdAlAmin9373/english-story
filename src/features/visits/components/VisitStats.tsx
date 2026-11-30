import { requireAdmin } from "@/features/auth/session";
import { toBnDigits } from "@/features/stories/labels";
import { getVisitCounts } from "../queries";

// Visitor counter shown at the top of the admin panel. Reads the session and the
// database, so it streams in behind Suspense like the story list.
export async function VisitStats() {
  await requireAdmin("/admin");
  const counts = await getVisitCounts();

  const items = [
    { label: "মোট ভিজিট", value: counts.total },
    { label: "অ্যাডমিন", value: counts.admin },
    { label: "ইউজার", value: counts.user },
    { label: "অতিথি", value: counts.guest },
  ];

  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h2 className="text-sm font-semibold text-ink-muted">ভিজিটর কাউন্টার</h2>
      <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-1">
            <dt className="text-xs text-ink-muted">{item.label}</dt>
            <dd className="text-2xl font-bold text-accent">{toBnDigits(item.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
