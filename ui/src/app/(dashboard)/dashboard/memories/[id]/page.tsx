"use client";

import { useRouter } from "next/navigation";
import { use } from "react";
import { PageHead } from "@/components/layout/Shell";
import { reach } from "@/components/memory/MemoryCard";
import { MemoryGraphView } from "@/components/memory/MemoryGraphView";
import { useEventLineage } from "@/hooks/useAudit";
import { useMemoryEvent } from "@/hooks/useMemoryGraph";
import { ago } from "@/lib/ago";
import { EVENT_TYPE_LABELS, eventMark } from "@/types";

export default function MemoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: event } = useMemoryEvent(id);
  const happened = useEventLineage(id).data ?? [];

  return (
    <div>
      <PageHead title="One memory" action={<button onClick={() => router.back()} className="btn-secondary">Back</button>} />
      {event && (
        <div className="hang mb-8" style={reach(event.importance_score)}>
          <p className="max-w-[75ch] text-[19px] [overflow-wrap:anywhere]">{event.raw_text}</p>
          {event.summary && <p className="mt-1 max-w-[75ch] text-ink-2"><b>In short:</b> {event.summary}</p>}
          <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-ink-3">
            <span>{ago(event.created_at)}</span>
            <span>Matters {Math.round(event.importance_score * 100)}</span>
            {event.cluster_label && <span className="badge bg-accent-soft text-accent-ink">{event.cluster_label}</span>}
          </div>
        </div>
      )}
      <section className="mb-9">
        <h3 className="section-heading mb-4">What it led to</h3>
        <MemoryGraphView eventId={id} />
      </section>
      {happened.length > 0 && (
        <section>
          <h3 className="section-heading mb-4">What happened to it</h3>
          {happened.map((evt) => (
            <div key={evt.id} className="hang flex flex-wrap justify-between gap-x-4" style={eventMark(evt.event_type)}>
              <b>{EVENT_TYPE_LABELS[evt.event_type] ?? evt.event_type}</b>
              <span className="text-xs text-ink-3">{ago(evt.timestamp)}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
