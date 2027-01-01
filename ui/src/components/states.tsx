import { Loader2 } from "lucide-react";

export const Loading = ({ children = "Loading…" }: { children?: React.ReactNode }) => (
  <p className="flex items-center gap-2 py-10 text-ink-3" role="status">
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> {children}
  </p>
);

export const Failed = ({ children, retry }: { children: React.ReactNode; retry?: () => void }) => (
  <div className="note bad flex flex-wrap items-center gap-3" role="alert">
    <span>{children}</span>
    {retry && <button onClick={() => retry()} className="btn-danger">Try again</button>}
  </div>
);

export const Empty = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="empty">
    <p className="font-title text-[22px] font-bold text-ink">{title}</p>
    {children && <p className="mt-1">{children}</p>}
  </div>
);
