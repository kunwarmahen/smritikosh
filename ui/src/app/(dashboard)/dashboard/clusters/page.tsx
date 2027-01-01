"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHead } from "@/components/layout/Shell";
import { MemoryCard } from "@/components/memory/MemoryCard";
import { Empty, Failed, Loading } from "@/components/states";
import { useRecentEvents } from "@/hooks/useMemory";
import type { MemoryEvent } from "@/types";

const LOOSE = "On their own";

function byTopic(events: MemoryEvent[]) {
  const map = new Map<string, MemoryEvent[]>();
  for (const e of events) {
    const key = e.cluster_label ?? LOOSE;
    map.set(key, [...(map.get(key) ?? []), e]);
  }
  return [...map.entries()].sort(([a, x], [b, y]) =>
    a === LOOSE ? 1 : b === LOOSE ? -1 : y.length - x.length || a.localeCompare(b));
}

export default function ClustersPage() {
  const router = useRouter();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const { data, isLoading, isError, refetch } = useRecentEvents({ limit: 200 });
  const topics = byTopic(data?.events ?? []);

  function toggle(label: string) {
    const next = new Set(open);
    if (!next.delete(label)) next.add(label);
    setOpen(next);
  }

  return (
    <div>
      <PageHead title="Topics">Your newest 200 memories, those about the same thing put together.</PageHead>
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>Your memories couldn&apos;t be read.</Failed>}
      {!isLoading && !isError && topics.length === 0 && (
        <Empty title="No topics yet">They form by themselves as memories are kept.</Empty>
      )}
      {topics.map(([label, events]) => (
        <section key={label} className={label === LOOSE ? "hang none !pl-0" : "hang"}>
          <h3>
            <button onClick={() => toggle(label)} aria-expanded={open.has(label)}
                    className="flex min-h-[40px] w-full items-baseline gap-3 text-left">
              <span className="font-title text-[22px] font-bold">{label}</span>
              <span className="text-xs text-ink-3">{events.length} {events.length === 1 ? "memory" : "memories"}</span>
              <span className="go ml-auto !min-h-0">{open.has(label) ? "Hide" : "Show"}</span>
            </button>
          </h3>
          {open.has(label) && (
            <div className="mt-2">
              {events.map((event) => (
                <MemoryCard key={event.event_id} event={event}
                            onViewGraph={(id) => router.push(`/dashboard/memories/${id}`)} />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
