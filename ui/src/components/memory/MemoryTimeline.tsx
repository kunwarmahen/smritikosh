"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Empty, Failed, Loading } from "@/components/states";
import { useRecentEvents } from "@/hooks/useMemory";
import { MemoryCard } from "./MemoryCard";
import { MemorySearch } from "./MemorySearch";
import { AddMemoryForm } from "./AddMemoryForm";
import { UploadMediaForm } from "./UploadMediaForm";
import type { MemoryEvent, SearchResultItem } from "@/types";

export function MemoryTimeline() {
  const router = useRouter();
  const [limit, setLimit] = useState(20);
  const [searchResults, setSearchResults] = useState<SearchResultItem[] | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } = useRecentEvents({ limit });

  const isSearching = searchResults !== null;

  // Convert SearchResultItem → MemoryEvent shape for display
  const searchEvents: MemoryEvent[] = (searchResults ?? []).map((r) => ({
    event_id:         r.event_id,
    user_id:          "",
    raw_text:         r.raw_text,
    summary:          r.summary ?? null,
    importance_score: r.importance_score,
    consolidated:     r.consolidated,
    created_at:       r.created_at,
    hybrid_score:     r.hybrid_score,
    similarity_score: r.similarity_score,
  }));

  const events: MemoryEvent[] = isSearching ? searchEvents : (data?.events ?? []);

  return (
    <div className="space-y-4">
      {showAddForm && <AddMemoryForm onClose={() => setShowAddForm(false)} />}
      {showUploadForm && <UploadMediaForm onClose={() => setShowUploadForm(false)} />}

      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-[240px] flex-1">
          <MemorySearch onResults={setSearchResults} />
        </div>
        <button onClick={() => setShowAddForm(true)} className="btn-primary">Add a memory</button>
        <button onClick={() => setShowUploadForm(true)} className="btn-secondary">From a file</button>
      </div>

      {isSearching && (
        <p className="text-xs text-ink-3" role="status">
          {searchResults!.length} {searchResults!.length === 1 ? "memory" : "memories"} found
        </p>
      )}
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>Your memories couldn&apos;t be read.</Failed>}
      {!isLoading && !isError && events.length === 0 && (
        isSearching
          ? <Empty title="Nothing like that is remembered">Try other words.</Empty>
          : <Empty title="Nothing is remembered yet">Talk with your agents, or add something yourself.</Empty>
      )}

      {/* Event list */}
      <div>
        {events.map((event) => (
          <MemoryCard
            key={event.event_id}
            event={event}
            onViewGraph={(id) => router.push(`/dashboard/memories/${id}`)}
          />
        ))}
      </div>

      {/* Load more */}
      {!isSearching && events.length > 0 && events.length >= limit && (
        <div className="text-center pt-2">
          <button
            onClick={() => setLimit((l) => l + 20)}
            disabled={isFetching}
            className="btn-secondary"
          >
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Show more"}
          </button>
        </div>
      )}
    </div>
  );
}
