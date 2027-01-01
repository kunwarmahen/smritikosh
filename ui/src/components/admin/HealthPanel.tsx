"use client";

import { Failed, Loading } from "@/components/states";
import { useHealth } from "@/hooks/useAdmin";
import { Line, State } from "./bits";

export function HealthPanel() {
  const { data, isLoading, refetch, isFetching } = useHealth();
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="section-heading">The parts</h3>
        <button onClick={() => refetch()} disabled={isFetching} className="go">{isFetching ? "Looking…" : "Look again"}</button>
      </div>
      {isLoading ? <Loading /> : !data ? <Failed>The memory server doesn&apos;t answer.</Failed> : (
        <>
          <Line label="Altogether"><State status={data.status} /></Line>
          <Line label="PostgreSQL, the memories"><State status={data.postgres} /></Line>
          <Line label="Neo4j, the facts and how they join"><State status={data.neo4j} /></Line>
          <Line label="MongoDB, what happened"><State status={data.mongodb} /></Line>
          <Line label={`The model, ${data.llm_model}`}><State status={data.llm_status} /></Line>
          <Line label="Version">{data.version}</Line>
        </>
      )}
    </section>
  );
}
