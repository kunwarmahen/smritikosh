"use client";

import { useState } from "react";
import { Empty, Failed, Loading } from "@/components/states";
import { reach } from "@/components/memory/MemoryCard";
import { useBeliefEvidence, useRetractBelief } from "@/hooks/useBeliefs";
import { useIdentity } from "@/hooks/useIdentity";
import type { IdentityDimension, UserBelief } from "@/types";

const sure = (c: number) =>
  `${c >= 0.7 ? "Quite sure" : c >= 0.4 ? "Fairly sure" : "Not very sure"}, ${Math.round(c * 100)}%`;

const facts = (n: number) => `${n} ${n === 1 ? "fact" : "facts"}`;

function Dimension({ dim }: { dim: IdentityDimension }) {
  return (
    <div className="hang" style={reach(dim.confidence)}>
      <dt className="text-xs text-ink-3">{dim.category[0]?.toUpperCase() + dim.category.slice(1).replace(/_/g, " ")}</dt>
      <dd className="m-0 font-bold">{dim.dominant_value}</dd>
      <dd className="m-0 text-xs text-ink-3">{sure(dim.confidence)}, from {facts(dim.fact_count)}</dd>
    </div>
  );
}

function Evidence({ beliefId }: { beliefId: string }) {
  const { data, isLoading, isError } = useBeliefEvidence(beliefId);
  if (isLoading) return <Loading />;
  if (isError || !data) return <p className="text-xs text-clay">The memories behind it couldn&apos;t be read.</p>;
  if (data.evidence_events.length === 0) {
    return <p className="text-xs text-ink-2">The memories it came from weren&apos;t noted, or have been let go since.</p>;
  }
  return (
    <ul className="my-2 max-w-[75ch] list-none space-y-2 border-l-2 border-line p-0 pl-4">
      {data.evidence_events.map((e) => (
        <li key={e.event_id}>
          {e.text}
          {e.created_at && <span className="block text-xs text-ink-3">{new Date(e.created_at).toLocaleDateString()}</span>}
        </li>
      ))}
      {data.missing_event_ids.length > 0 && (
        <li className="text-xs text-ink-3">{data.missing_event_ids.length} more have been let go since.</li>
      )}
    </ul>
  );
}

function Belief({ belief }: { belief: UserBelief }) {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const retract = useRetractBelief();
  return (
    <article className="hang" style={reach(belief.confidence)}>
      <p className="max-w-[75ch] text-[17px]">{belief.statement}</p>
      <p className="text-xs text-ink-3">{sure(belief.confidence)}</p>
      <div className="flex flex-wrap items-center gap-x-5">
        <button className="go" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Hide why" : "Why it thinks so"}
        </button>
        {asking ? (
          <span className="flex flex-wrap items-center gap-x-4">
            <span className="text-xs">It won&apos;t be guessed again.</span>
            <button className="go bad" disabled={retract.isPending}
                    onClick={() => retract.mutate(belief.belief_id, { onSettled: () => setAsking(false) })}>
              {retract.isPending ? "Deleting…" : "Yes, it isn't true"}
            </button>
            <button className="go" onClick={() => setAsking(false)}>Keep it</button>
          </span>
        ) : (
          <button className="go bad" onClick={() => setAsking(true)}>Not true</button>
        )}
        {retract.isError && <span className="text-xs text-clay">It wasn&apos;t deleted. Try again.</span>}
      </div>
      {open && <Evidence beliefId={belief.belief_id} />}
    </article>
  );
}

export function IdentityProfilePanel() {
  const { data, isLoading, isError } = useIdentity();
  if (isLoading) return <Loading>Putting it together…</Loading>;
  if (isError) return <Failed>What is known about you couldn&apos;t be read.</Failed>;
  if (!data || data.is_empty) {
    return <Empty title="Nothing is known about you yet">It builds by itself as memories are kept.</Empty>;
  }
  return (
    <div className="space-y-10">
      <div className="boxed">
        <p className="max-w-[75ch] text-[17px]">{data.summary}</p>
        <p className="mt-2 text-xs text-ink-3">
          Written by the model from {facts(data.total_facts)}, {new Date(data.computed_at).toLocaleDateString()}
        </p>
      </div>
      {data.dimensions.length > 0 && (
        <section>
          <h3 className="section-heading mb-4">What it knows</h3>
          <dl className="m-0 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.dimensions.map((dim, i) => <Dimension key={i} dim={dim} />)}
          </dl>
        </section>
      )}
      {data.beliefs.length > 0 && (
        <section>
          <h3 className="section-heading">What it guesses</h3>
          <p className="mb-4 text-ink-2">Nobody said these. It drew them from your memories.</p>
          {data.beliefs.map((belief, i) => <Belief key={belief.belief_id || i} belief={belief} />)}
        </section>
      )}
    </div>
  );
}
