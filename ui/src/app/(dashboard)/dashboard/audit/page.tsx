import { PageHead } from "@/components/layout/Shell";
import { AuditStatsBar } from "@/components/audit/AuditStatsBar";
import { AuditTimeline } from "@/components/audit/AuditTimeline";

export default function AuditPage() {
  return (
    <div>
      <PageHead title="What happened">Every change to your memory, and every time it was used.</PageHead>
      <AuditStatsBar />
      <AuditTimeline />
    </div>
  );
}
