import { PageHead } from "@/components/layout/Shell";
import { MemoryViewCard } from "@/components/admin/MemoryViewCard";
import { UserTable } from "@/components/admin/UserTable";

export default function AdminUsersPage() {
  return (
    <div>
      <PageHead title="People">Who has a memory here, and what their agents are told.</PageHead>
      <UserTable />
      <div className="mt-10">
        <MemoryViewCard userId="*" />
      </div>
    </div>
  );
}
