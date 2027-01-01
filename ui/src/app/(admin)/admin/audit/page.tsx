"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuditStatsBar } from "@/components/audit/AuditStatsBar";
import { AuditTimeline } from "@/components/audit/AuditTimeline";
import { PageHead } from "@/components/layout/Shell";

// The server keeps this by person, so it's one person's at a time: the one
// named in the address (?user=), or else your own.
function Log() {
  const user = useSearchParams().get("user") ?? undefined;
  return (
    <>
      <PageHead title={user ? `What happened, for ${user}` : "What happened"}>
        {user ? "Every change to their memory, and every time it was used."
              : "This is your own. Open someone under People to see theirs."}
      </PageHead>
      <AuditStatsBar userId={user} />
      <AuditTimeline userId={user} />
    </>
  );
}

export default function AdminAuditPage() {
  return <Suspense><Log /></Suspense>;
}
