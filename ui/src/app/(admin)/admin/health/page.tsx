import { PageHead } from "@/components/layout/Shell";
import { HealthPanel } from "@/components/admin/HealthPanel";
import { EmbeddingHealthPanel } from "@/components/admin/EmbeddingHealthPanel";

export default function AdminHealthPage() {
  return (
    <div>
      <PageHead title="Health">Whether each part is working now.</PageHead>
      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
        <HealthPanel />
        <EmbeddingHealthPanel />
      </div>
    </div>
  );
}
