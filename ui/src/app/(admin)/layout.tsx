import { redirect } from "next/navigation";
import { auth } from "../../../auth";
import { Shell } from "@/components/layout/Shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  if (session.user?.role !== "admin") {
    redirect("/dashboard");
  }

  return <Shell>{children}</Shell>;
}
