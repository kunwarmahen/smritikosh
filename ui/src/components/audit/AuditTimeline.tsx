"use client";

import { useState } from "react";
import { Empty, Failed, Loading } from "@/components/states";
import { useAuditTimeline } from "@/hooks/useAudit";
import { ago } from "@/lib/ago";
import { EVENT_TYPE_LABELS, eventMark, type AuditEvent } from "@/types";

const inWords = (key: string) => {
  const s = key.replace(/_/g, " ");
  return s[0].toUpperCase() + s.slice(1);
};

function AuditRow({ event }: { event: AuditEvent }) {
  const details = Object.entries(event.payload ?? {});
  return (
    <div className="hang" style={eventMark(event.event_type)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <b>{EVENT_TYPE_LABELS[event.event_type] ?? event.event_type}</b>
        <span className="text-xs text-ink-3">{ago(event.timestamp) || "time not kept"}</span>
      </div>
      {(details.length > 0 || event.event_id) && (
        <details>
          <summary className="w-fit cursor-pointer py-1 text-xs font-bold text-accent-ink">Details</summary>
          <dl className="mt-1 grid gap-x-5 gap-y-1 text-xs sm:grid-cols-[190px_1fr]">
            {event.event_id && <><dt className="text-ink-3">Memory</dt><dd className="mono m-0 break-all">{event.event_id}</dd></>}
            {details.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-ink-3">{inWords(k)}</dt>
                <dd className="m-0 break-words [overflow-wrap:anywhere]">
                  {v !== null && typeof v === "object" ? JSON.stringify(v) : String(v ?? "none")}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}

export function AuditTimeline({ userId }: { userId?: string }) {
  const [eventType, setEventType] = useState("");
  const [limit, setLimit] = useState(30);
  const { data, isLoading, isError, refetch, isFetching } = useAuditTimeline({
    userId,
    event_type: eventType || undefined,
    // "Everything" leaves out job runs that changed nothing; picking one
    // of the two "Looked for" shows every run.
    hide_noop: !eventType,
    limit,
  });
  const events = data ?? [];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select value={eventType} aria-label="Show only"
                onChange={(e) => { setEventType(e.target.value); setLimit(30); }}
                className="input w-auto max-w-full">
          <option value="">Everything</option>
          {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button onClick={() => refetch()} disabled={isFetching} className="btn-ghost">
          {isFetching ? "Looking…" : "Look again"}
        </button>
      </div>
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>What happened couldn&apos;t be read. It&apos;s kept only when MongoDB is set up.</Failed>}
      {!isLoading && !isError && events.length === 0 && (
        <Empty title="Nothing here">{eventType ? "Pick something else to show." : "It fills as memories are kept and used."}</Empty>
      )}
      {events.map((event, i) => <AuditRow key={`${event.event_type}-${event.timestamp}-${i}`} event={event} />)}
      {events.length > 0 && events.length >= limit && (
        <button onClick={() => setLimit((l) => l + 30)} disabled={isFetching} className="btn-secondary mt-4">Show more</button>
      )}
    </div>
  );
}
