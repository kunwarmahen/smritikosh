"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "@/hooks/useTheme";

type Tab = { href: string; label: string };

const YOURS: Tab[] = [
  { href: "/dashboard/memories", label: "Memories" },
  { href: "/dashboard/review", label: "To check" },
  { href: "/dashboard/identity", label: "About you" },
  { href: "/dashboard/clusters", label: "Topics" },
  { href: "/dashboard/procedures", label: "Standing instructions" },
  { href: "/dashboard/audit", label: "What happened" },
];
const SETTINGS: Tab[] = [
  { href: "/dashboard/settings/api-keys", label: "Keys" },
  { href: "/dashboard/settings/sharing", label: "Sharing" },
  { href: "/dashboard/settings/voice-enrollment", label: "Your voice" },
  { href: "/dashboard/settings/password", label: "Password" },
];
const ADMIN: Tab[] = [
  { href: "/admin/users", label: "People" },
  { href: "/admin/jobs", label: "Upkeep" },
  { href: "/admin/audit", label: "What happened" },
  { href: "/admin/health", label: "Health" },
];

/** Every signed-in page's frame: the name on its line, the tabs, who you are. */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data: session } = useSession();
  const { dark, toggle } = useTheme();
  const inSettings = path.startsWith("/dashboard/settings");
  const inAdmin = path.startsWith("/admin");
  const under = inSettings ? SETTINGS : inAdmin ? ADMIN : null;
  const link = (t: Tab, here: boolean, className?: string) => (
    <Link key={t.href} href={t.href} className={className} aria-current={here ? "page" : undefined}>
      {t.label}
    </Link>
  );

  return (
    <div className="view">
      <span className="word" lang="hi" aria-hidden="true">स्मृति</span>
      <header className="section-head">
        <h1>Memory</h1>
        <p className="lede">What your agents remember about you.</p>
        <div className="who">
          <span>{session?.user?.id}</span>
          <button onClick={toggle}>{dark ? "Light" : "Dark"}</button>
          <button onClick={() => signOut({ callbackUrl: "/login" })}>Sign out</button>
        </div>
      </header>
      <nav className="tabs" aria-label="Memory">
        {YOURS.map((t) => link(t, path.startsWith(t.href)))}
        {link({ href: SETTINGS[0].href, label: "Settings" }, inSettings, "apart")}
        {session?.user?.role === "admin" && link({ href: ADMIN[0].href, label: "Everyone" }, inAdmin)}
      </nav>
      {under && (
        <nav className="subtabs" aria-label={inAdmin ? "Everyone" : "Settings"}>
          {under.map((t) => link(t, path.startsWith(t.href)))}
        </nav>
      )}
      {children}
    </div>
  );
}

/** A page's own name and what it is for, with what can be done beside it. */
export function PageHead({ title, children, action }: {
  title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div><h2>{title}</h2>{children && <p>{children}</p>}</div>
      {action}
    </div>
  );
}
