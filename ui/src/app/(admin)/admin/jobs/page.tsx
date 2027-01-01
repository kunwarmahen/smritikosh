"use client";

import { PageHead } from "@/components/layout/Shell";
import { useState } from "react";
import { useAdminUsers } from "@/hooks/useAdmin";
import { JobTriggerPanel } from "@/components/admin/JobTriggerPanel";

export default function AdminJobsPage() {
  const [userId, setUserId] = useState("");
  const { data } = useAdminUsers({ limit: 200 });

  return (
    <div>
      <PageHead title="Upkeep">Run by itself on a schedule. Start one now if you can&apos;t wait.</PageHead>

      <div className="mb-6 max-w-xs">
        <label className="label" htmlFor="whose">Whose memory</label>
        <select id="whose" className="input" value={userId} onChange={(e) => setUserId(e.target.value)}>
          <option value="">Pick someone</option>
          {(data?.users ?? []).map((u) => <option key={u.username} value={u.username}>{u.username}</option>)}
        </select>
      </div>
      {userId && <JobTriggerPanel key={userId} userId={userId} />}
    </div>
  );
}
