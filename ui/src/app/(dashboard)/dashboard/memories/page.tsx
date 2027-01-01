import { PageHead } from "@/components/layout/Shell";
import { MemoryTimeline } from "@/components/memory/MemoryTimeline";

export default function MemoriesPage() {
  return (
    <div>
      <PageHead title="Memories">Everything kept, newest first. The longer a memory hangs, the more it matters.</PageHead>
      <MemoryTimeline />
    </div>
  );
}
