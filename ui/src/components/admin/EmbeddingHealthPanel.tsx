"use client";

import { useState } from "react";
import { Failed, Loading } from "@/components/states";
import { useAdminReEmbed, useEmbeddingHealth } from "@/hooks/useAdmin";
import { Line } from "./bits";

/** Memories are found by meaning through a row of numbers each has. A new
    embedding model makes rows of another length, and the old ones stop matching. */
export function EmbeddingHealthPanel() {
  const { data, isLoading, refetch, isFetching } = useEmbeddingHealth();
  const again = useAdminReEmbed();
  const [said, setSaid] = useState("");

  async function reEmbed() {
    setSaid("");
    try {
      const { queued } = await again.mutateAsync();
      setSaid(queued === 0 ? "There was nothing to do." : `Started, for ${queued} ${queued === 1 ? "memory" : "memories"}.`);
    } catch { setSaid("It didn't start. Try again."); }
  }
  const stale = !!data && (data.stale_events > 0 || data.null_embeddings > 0);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="section-heading">Finding by meaning</h3>
        <button onClick={() => refetch()} disabled={isFetching} className="go">{isFetching ? "Looking…" : "Look again"}</button>
      </div>
      {isLoading ? <Loading /> : !data ? <Failed>This couldn&apos;t be read.</Failed> : (
        <>
          <Line label="Memories that can be found"><b>{data.total_embedded.toLocaleString()}</b></Line>
          <Line label="Made with another model"><b className={data.stale_events ? "text-clay" : ""}>{data.stale_events}</b></Line>
          <Line label="Not ready yet"><b className={data.null_embeddings ? "text-clay" : ""}>{data.null_embeddings}</b></Line>
          <Line label="Length of each row of numbers">{data.configured_dim}</Line>
          {stale && (
            <div className="note mt-3">
              <p className="mb-2">Some memories can&apos;t be found by meaning until they are made ready again.</p>
              <button onClick={reEmbed} disabled={again.isPending} className="btn-primary">Make them ready</button>
            </div>
          )}
          {said && <p className="mt-2 text-ink-2" role="status">{said}</p>}
        </>
      )}
    </section>
  );
}
