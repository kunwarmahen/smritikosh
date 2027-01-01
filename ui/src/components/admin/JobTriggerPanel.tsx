"use client";

import { useState } from "react";
import { Line } from "./bits";
import {
  useAdminConsolidate,
  useAdminPrune,
  useAdminCluster,
  useAdminMineBeliefs,
} from "@/hooks/useAdmin";

type JobStatus = "idle" | "running" | "ok" | "error";

function JobRow({ title, description, status, onRun }: {
  title: string; description: string; status: JobStatus; onRun: () => void;
}) {
  return (
    <Line label={title} hint={description}>
      <span className="flex items-center gap-4">
        {status === "ok" && <b className="text-ok" role="status">Done</b>}
        {status === "error" && <b className="text-clay" role="status">Failed</b>}
        <button onClick={onRun} disabled={status === "running"} className="btn-secondary">
          {status === "running" ? "Running…" : "Run now"}
        </button>
      </span>
    </Line>
  );
}

export function JobTriggerPanel({ userId }: { userId: string }) {
  const consolidate = useAdminConsolidate();
  const prune       = useAdminPrune();
  const cluster     = useAdminCluster();
  const mineBeliefs = useAdminMineBeliefs();

  type JobKey = "consolidate" | "prune" | "cluster" | "mine";
  const [statuses, setStatuses] = useState<Record<JobKey, JobStatus>>({
    consolidate: "idle",
    prune:       "idle",
    cluster:     "idle",
    mine:        "idle",
  });

  async function runJob(key: JobKey, fn: () => Promise<unknown>) {
    setStatuses((s) => ({ ...s, [key]: "running" }));
    try {
      await fn();
      setStatuses((s) => ({ ...s, [key]: "ok" }));
    } catch {
      setStatuses((s) => ({ ...s, [key]: "error" }));
    }
  }

  const jobs: { key: JobKey; title: string; description: string; fn: () => Promise<unknown> }[] = [
    {
      key: "consolidate",
      title: "Put memories in short",
      description: "Sums up what was said, and finds the facts in it.",
      fn: () => consolidate.mutateAsync({ userId }),
    },
    {
      key: "prune",
      title: "Let go of what doesn't matter",
      description: "Deletes old memories that matter little and were never used.",
      fn: () => prune.mutateAsync({ userId }),
    },
    {
      key: "cluster",
      title: "Sort into topics",
      description: "Puts memories about the same thing together.",
      fn: () => cluster.mutateAsync({ userId }),
    },
    {
      key: "mine",
      title: "Guess beliefs",
      description: "Draws what they seem to care about from their memories.",
      fn: () => mineBeliefs.mutateAsync({ userId }),
    },
  ];

  return (
    <div>
      {jobs.map(({ key, title, description, fn }) => (
        <JobRow key={key} title={title} description={description} status={statuses[key]} onRun={() => runJob(key, fn)} />
      ))}
    </div>
  );
}
