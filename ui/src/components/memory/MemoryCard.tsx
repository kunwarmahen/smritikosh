"use client";

import { useState } from "react";
import { useDeleteEvent, useSubmitFeedback } from "@/hooks/useMemory";
import { ago } from "@/lib/ago";
import { SourceBadge } from "./SourceBadge";
import type { MemoryEvent } from "@/types";

interface Props {
  event: MemoryEvent;
  onViewGraph?: (eventId: string) => void;
}

/** How far a memory's mark hangs: 10px when it hardly matters, 64 when it matters most. */
export const reach = (score: number) =>
  ({ "--reach": `${Math.round(10 + 54 * Math.min(1, Math.max(0, score)))}px` }) as React.CSSProperties;

export function MemoryCard({ event, onViewGraph }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [said, setSaid] = useState<"positive" | "negative" | null>(null);
  const feedback = useSubmitFeedback();
  const remove = useDeleteEvent();

  const isLong = event.raw_text.length > 220;
  const text = expanded || !isLong ? event.raw_text : event.raw_text.slice(0, 220) + "…";
  const matters = Math.round(event.importance_score * 100);

  async function say(type: "positive" | "negative") {
    if (said) return;
    setSaid(type);
    try {
      await feedback.mutateAsync({ event_id: event.event_id, feedback_type: type });
    } catch { setSaid(null); }
  }

  async function handleDelete() {
    if (!confirm("Delete this memory? This can't be undone.")) return;
    await remove.mutateAsync(event.event_id);
  }

  return (
    <article className="hang" style={reach(event.importance_score)}>
      <p className="max-w-[75ch] text-[17px] [overflow-wrap:anywhere]">{text}</p>
      {isLong && (
        <button onClick={() => setExpanded(!expanded)} className="go" aria-expanded={expanded}>
          {expanded ? "Show less" : "Show all of it"}
        </button>
      )}
      {event.summary && event.consolidated && (
        <p className="mt-1 max-w-[75ch] text-sm text-ink-2"><b>In short:</b> {event.summary}</p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
        <span>{ago(event.created_at)}</span>
        <span title="How much it matters, from 0 to 100">Matters {matters}</span>
        {event.hybrid_score !== undefined && (
          <span className="font-bold text-accent-ink">{Math.round(event.hybrid_score * 100)}% match</span>
        )}
        {event.cluster_label && <span className="badge bg-accent-soft text-accent-ink">{event.cluster_label}</span>}
        {event.source_type && event.source_type !== "api_explicit" && <SourceBadge sourceType={event.source_type} />}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-5">
        {said ? (
          <span className="flex min-h-[36px] items-center text-xs text-ink-2" role="status">
            {said === "positive" ? "Noted: it matters more now" : "Noted: it matters less now"}
          </span>
        ) : (
          <>
            <button className="go" onClick={() => say("positive")}>Useful</button>
            <button className="go" onClick={() => say("negative")}>Not useful</button>
          </>
        )}
        {onViewGraph && (
          <button className="go" onClick={() => onViewGraph(event.event_id)}>What it led to</button>
        )}
        <button className="go bad" onClick={handleDelete} disabled={remove.isPending}>Delete</button>
        {remove.isError && <span className="text-xs text-clay">It wasn&apos;t deleted. Try again.</span>}
      </div>
    </article>
  );
}
