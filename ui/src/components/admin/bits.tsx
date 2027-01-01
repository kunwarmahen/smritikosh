/** One line: what it is, and its value or its control. */
export function Line({ label, hint, children }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t-2 border-line py-3">
      <div className="min-w-0 flex-1 basis-[220px]">
        <p className={hint ? "font-bold" : "text-ink-2"}>{label}</p>
        {hint && <p className="text-xs text-ink-2">{hint}</p>}
      </div>
      <div className="[overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

const SAID = { ok: ["Working", "text-ok"], degraded: ["Working, but not fully", "text-accent-ink"],
               error: ["Not working", "text-clay"], not_configured: ["Not set up", "text-ink-3"] } as const;

export function State({ status }: { status: keyof typeof SAID }) {
  const [words, tone] = SAID[status] ?? SAID.error;
  return <b className={tone}>{words}</b>;
}
