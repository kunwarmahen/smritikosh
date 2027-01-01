"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHead } from "@/components/layout/Shell";
import { reach } from "@/components/memory/MemoryCard";
import { isAutoExtracted, SourceBadge, sourceName } from "@/components/memory/SourceBadge";
import { Empty, Failed, Loading } from "@/components/states";
import { useContradictions, useResolveContradiction } from "@/hooks/useFacts";
import { useDeleteEvent, useRecentEvents, useSubmitFeedback } from "@/hooks/useMemory";
import { ago } from "@/lib/ago";
import type { MemoryEvent } from "@/types";

function ToCheck({ event, onRight }: { event: MemoryEvent; onRight: () => void }) {
  const router = useRouter();
  const feedback = useSubmitFeedback();
  const remove = useDeleteEvent();

  async function right() {
    await feedback.mutateAsync({ event_id: event.event_id, feedback_type: "positive" });
    onRight();
  }
  async function wrong() {
    if (!confirm("Delete this memory? This can't be undone.")) return;
    await remove.mutateAsync(event.event_id);
  }

  return (
    <article className="hang" style={reach(event.importance_score)}>
      <p className="max-w-[75ch] text-[17px] [overflow-wrap:anywhere]">{event.raw_text}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
        {event.source_type && <SourceBadge sourceType={event.source_type} />}
        <span>{ago(event.created_at)}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className="btn-primary" onClick={right} disabled={feedback.isPending}>That&apos;s right</button>
        <button className="btn-danger" onClick={wrong} disabled={remove.isPending}>Delete</button>
        <button className="go" onClick={() => router.push(`/dashboard/memories/${event.event_id}`)}>What it led to</button>
        {(feedback.isError || remove.isError) && <span className="text-xs text-clay">That didn&apos;t work. Try again.</span>}
      </div>
    </article>
  );
}

interface Two {
  id: string; category: string; key: string; created_at: string;
  existing_value: string; existing_confidence: number;
  candidate_value: string; candidate_source: string; candidate_confidence: number;
}

function TwoAnswers({ two, onSettled }: { two: Two; onSettled: () => void }) {
  const [writing, setWriting] = useState(false);
  const [value, setValue] = useState("");
  const resolve = useResolveContradiction();

  async function keep(which: "existing" | "candidate" | "merge") {
    await resolve.mutateAsync({ id: two.id, keep: which, merged_value: which === "merge" ? value.trim() : undefined });
    onSettled();
  }
  const side = (title: string, text: string, about: string, which: "existing" | "candidate") => (
    <div className="boxed flex flex-col items-start gap-1">
      <span className="text-xs text-ink-3">{title}</span>
      <b className="text-[17px] [overflow-wrap:anywhere]">{text}</b>
      <span className="text-xs text-ink-3">{about}</span>
      <button className="btn-secondary mt-auto" disabled={resolve.isPending} onClick={() => keep(which)}>This one</button>
    </div>
  );

  return (
    <article className="hang" style={{ "--mark": "var(--clay)" } as React.CSSProperties}>
      <h4 className="mb-3 font-bold">
        Which is true? <span className="font-normal text-ink-2">{two.key.replace(/_/g, " ")} ({two.category}), {ago(two.created_at)}</span>
      </h4>
      <div className="grid gap-3 sm:grid-cols-2">
        {side("Known until now", two.existing_value, `${Math.round(two.existing_confidence * 100)}% sure`, "existing")}
        {side("Newly heard", two.candidate_value,
              `${Math.round(two.candidate_confidence * 100)}% sure. ${sourceName(two.candidate_source)}`, "candidate")}
      </div>
      {writing ? (
        <form className="mt-3 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); if (value.trim()) keep("merge"); }}>
          <input className="input min-w-[220px] flex-1" autoFocus value={value} aria-label="What is true"
                 placeholder="What is true, in your words" onChange={(e) => setValue(e.target.value)} />
          <button className="btn-primary" disabled={!value.trim() || resolve.isPending}>Save</button>
          <button type="button" className="btn-ghost" onClick={() => setWriting(false)}>Cancel</button>
        </form>
      ) : (
        <button className="go mt-1" onClick={() => setWriting(true)}>Neither, I&apos;ll write it</button>
      )}
      {resolve.isError && <p className="text-xs text-clay">It wasn&apos;t saved. Try again.</p>}
    </article>
  );
}

export default function ReviewPage() {
  const [source, setSource] = useState("");
  const [right, setRight] = useState<Set<string>>(new Set());
  const [settled, setSettled] = useState<Set<string>>(new Set());
  const { data, isLoading, isError, refetch } = useRecentEvents({ limit: 100 });
  const { data: conflicts } = useContradictions();

  const waiting = useMemo(
    () => (data?.events ?? []).filter((e: MemoryEvent) => isAutoExtracted(e.source_type) && !right.has(e.event_id)),
    [data, right]);
  const counts = useMemo(() => {
    const by = new Map<string, number>();
    for (const e of waiting) by.set(e.source_type!, (by.get(e.source_type!) ?? 0) + 1);
    return [...by.entries()];
  }, [waiting]);
  const shown = counts.some(([s]) => s === source) ? waiting.filter((e) => e.source_type === source) : waiting;
  const unsettled = (conflicts?.contradictions ?? []).filter((c) => !settled.has(c.id));

  return (
    <div>
      <PageHead title="To check">
        What was kept without your asking. Say what&apos;s right, and delete what isn&apos;t.
      </PageHead>
      {unsettled.length > 0 && (
        <section className="mb-9">
          <h3 className="section-heading mb-4">Two answers to one thing</h3>
          {unsettled.map((c) => (
            <TwoAnswers key={c.id} two={c} onSettled={() => setSettled(new Set([...settled, c.id]))} />
          ))}
        </section>
      )}
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>Your memories couldn&apos;t be read.</Failed>}
      {!isLoading && !isError && waiting.length === 0 && unsettled.length === 0 && (
        <Empty title="Nothing to check">What your agents pick up by themselves comes here first.</Empty>
      )}
      {waiting.length > 0 && (
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="section-heading">Picked up by itself <span className="font-sans text-sm font-normal text-ink-3">{waiting.length} waiting</span></h3>
            {counts.length > 1 && (
              <select className="input w-auto max-w-full" aria-label="Where from" value={source}
                      onChange={(e) => setSource(e.target.value)}>
                <option value="">From anywhere</option>
                {counts.map(([s, n]) => <option key={s} value={s}>{sourceName(s)} ({n})</option>)}
              </select>
            )}
          </div>
          {shown.map((event) => (
            <ToCheck key={event.event_id} event={event} onRight={() => setRight((r) => new Set([...r, event.event_id]))} />
          ))}
        </section>
      )}
    </div>
  );
}
