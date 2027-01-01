"use client";

import { useAuditStats } from "@/hooks/useAudit";
import { EVENT_TYPE_LABELS } from "@/types";

/** How often each thing happened, longest line first. */
export function AuditStatsBar({ userId }: { userId?: string }) {
  const { data } = useAuditStats(userId);
  const rows = Object.entries(data ?? {}).sort(([, a], [, b]) => b - a);
  if (!rows.length) return null;
  const most = rows[0][1] || 1;

  return (
    <dl className="mb-8 grid gap-x-10 sm:grid-cols-2">
      {rows.map(([type, count]) => (
        <div key={type} className="py-1.5">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-2">{EVENT_TYPE_LABELS[type] ?? type}</dt>
            <dd className="m-0 font-bold tabular-nums">{count.toLocaleString()}</dd>
          </div>
          <div className="mt-1 h-[3px] bg-line">
            <div className="h-full bg-accent" style={{ width: `${Math.max(1, (100 * count) / most)}%` }} />
          </div>
        </div>
      ))}
    </dl>
  );
}
