"use client";

import { Empty, Failed, Loading } from "@/components/states";
import { useDeleteProcedure, useProcedures, useUpdateProcedure } from "@/hooks/useProcedures";
import type { Procedure } from "@/types";

function ProcedureRow({ proc }: { proc: Procedure }) {
  const update = useUpdateProcedure();
  const del = useDeleteProcedure();

  async function handleDelete() {
    if (!confirm("Delete this instruction? This can't be undone.")) return;
    await del.mutateAsync(proc.procedure_id);
  }

  return (
    <article className="hang" style={{ "--mark": proc.is_active ? "var(--haldi)" : "var(--line)" } as React.CSSProperties}>
      <p className="font-bold">{proc.trigger}</p>
      <p className="max-w-[75ch]">{proc.instruction}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 text-xs text-ink-3">
        {proc.category && proc.category !== "general" && <span className="badge bg-sunk text-ink-2">{proc.category}</span>}
        <span>{proc.hit_count === 0 ? "Not used yet" : `Used ${proc.hit_count} ${proc.hit_count === 1 ? "time" : "times"}`}</span>
        <span>Priority {proc.priority} of 10</span>
        {!proc.is_active && <b className="text-ink-2">Off</b>}
      </div>
      <div className="mt-1 flex gap-5">
        <button className="go" disabled={update.isPending}
                onClick={() => update.mutate({ procedureId: proc.procedure_id, body: { is_active: !proc.is_active } })}>
          {proc.is_active ? "Turn off" : "Turn on"}
        </button>
        <button className="go bad" onClick={handleDelete} disabled={del.isPending}>Delete</button>
      </div>
    </article>
  );
}

export function ProcedureTable() {
  const { data, isLoading, isError, refetch } = useProcedures();
  const procedures = data ?? [];
  return (
    <div>
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>Your instructions couldn&apos;t be read.</Failed>}
      {!isLoading && !isError && procedures.length === 0 && (
        <Empty title="No standing instructions">
          For example: when I ask about food, remember that I&apos;m vegetarian.
        </Empty>
      )}
      {procedures.map((proc) => <ProcedureRow key={proc.procedure_id} proc={proc} />)}
    </div>
  );
}
