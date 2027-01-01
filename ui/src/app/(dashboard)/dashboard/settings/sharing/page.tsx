"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHead } from "@/components/layout/Shell";
import { Empty, Failed, Loading } from "@/components/states";
import { Dialog } from "@/components/Dialog";
import { clsx } from "clsx";
import { ago } from "@/lib/ago";
import { useSession } from "next-auth/react";
import { useConsents, useGrantConsent, useRevokeConsent, type ConsentItem } from "@/hooks/useConsents";
import { FACT_CATEGORIES } from "@/lib/fact-categories";

// ── New grant modal ───────────────────────────────────────────────────────────

function NewGrantModal({ onClose }: { onClose: () => void }) {
  const { data: session } = useSession();
  const availableAppIds: string[] = session?.user?.appIds ?? ["default"];

  const [sourceApp, setSourceApp] = useState<string>(availableAppIds[0] ?? "");
  const [targetApp, setTargetApp] = useState<string>("");
  const [customTarget, setCustomTarget] = useState("");
  const [allCategories, setAllCategories] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [error, setError] = useState("");

  const grant = useGrantConsent();

  const effectiveTarget = customTarget.trim() || targetApp;

  function toggleCategory(value: string) {
    setSelectedCategories((prev) =>
      prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value]
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!sourceApp) { setError("Pick the app it was learned in."); return; }
    if (!effectiveTarget) { setError("Pick or type the app to share with."); return; }
    if (effectiveTarget === sourceApp) { setError("Those are the same app."); return; }
    if (!allCategories && selectedCategories.length === 0) {
      setError("Pick at least one kind, or share every kind.");
      return;
    }
    grant.mutate(
      {
        source_app_id: sourceApp,
        target_app_id: effectiveTarget,
        categories: allCategories ? [] : selectedCategories,
      },
      {
        onSuccess: onClose,
        onError: (err) => setError(err.message ?? "It wasn't shared. Try again."),
      },
    );
  }

  const appChip = (id: string, selected: boolean, onClick: () => void) => (
    <button
      key={id}
      type="button" aria-pressed={selected}
      onClick={onClick}
      className={clsx(
        "px-2.5 py-1 rounded-md text-xs font-mono border transition-colors",
        selected
          ? "bg-accent-soft border-accent text-accent-ink"
          : "bg-sunk border-line text-ink-3 hover:text-ink",
      )}
    >
      {id}
    </button>
  );

  return (
    <Dialog title="Share between apps" onClose={onClose}>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">What was learned in</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {availableAppIds.map((id) =>
                appChip(id, sourceApp === id, () => setSourceApp(id))
              )}
            </div>
          </div>

          <div>
            <label className="label">May be read by</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {availableAppIds
                .filter((id) => id !== sourceApp)
                .map((id) =>
                  appChip(id, !customTarget.trim() && targetApp === id, () => {
                    setTargetApp(id);
                    setCustomTarget("");
                  })
                )}
            </div>
            <input
              type="text"
              className="input mt-2"
              placeholder="Or type another app's name" aria-label="Another app's name"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Which facts</label>
            <div className="flex flex-wrap gap-2 mt-1 mb-2">
              <button
                type="button" aria-pressed={allCategories}
                onClick={() => setAllCategories(true)}
                className={clsx(
                  "px-2.5 py-1 rounded-md text-xs font-medium border transition-colors",
                  allCategories
                    ? "bg-accent-soft border-accent text-accent-ink"
                    : "bg-sunk border-line text-ink-3 hover:text-ink",
                )}
              >
                Every kind
              </button>
              <button
                type="button" aria-pressed={!allCategories}
                onClick={() => setAllCategories(false)}
                className={clsx(
                  "px-2.5 py-1 rounded-md text-xs font-medium border transition-colors",
                  !allCategories
                    ? "bg-accent-soft border-accent text-accent-ink"
                    : "bg-sunk border-line text-ink-3 hover:text-ink",
                )}
              >
                Only some
              </button>
            </div>
            {!allCategories && (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-lg border border-line bg-paper max-h-44 overflow-y-auto">
                {FACT_CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button" aria-pressed={selectedCategories.includes(c.value)}
                    onClick={() => toggleCategory(c.value)}
                    className={clsx(
                      "px-2 py-0.5 rounded-full text-xs border transition-colors",
                      selectedCategories.includes(c.value)
                        ? "bg-accent-soft border-accent text-accent-ink"
                        : "bg-sheet border-line text-ink-3 hover:text-ink",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-ink-3 mt-1.5">
              {allCategories
                ? "Every kind includes health, money and religion. To keep those back, pick only some."
                : "Only the kinds you pick are shared."}
            </p>
          </div>

          {error && (
            <p className="text-xs text-clay bg-clay-soft border border-clay rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={grant.isPending} className="btn-primary flex-1 justify-center">
              {grant.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Share
            </button>
          </div>
        </form>
    </Dialog>
  );
}

// ── Grant row ─────────────────────────────────────────────────────────────────

function GrantRow({ consent }: { consent: ConsentItem }) {
  const revoke = useRevokeConsent();
  const [asking, setAsking] = useState(false);
  const kind = (v: string) => FACT_CATEGORIES.find((c) => c.value === v)?.label ?? v;

  return (
    <article className="hang" style={{ "--mark": consent.active ? "var(--haldi)" : "var(--line)" } as React.CSSProperties}>
      <p><b>{consent.target_app_id}</b> may read what was learned in <b>{consent.source_app_id}</b></p>
      <p className="text-xs text-ink-2">
        {consent.categories.length === 0 ? "Every kind of fact, health, money and religion too" : consent.categories.map(kind).join(", ")}
      </p>
      <p className="text-xs text-ink-3">
        {consent.active ? `Since ${ago(consent.granted_at)}`
          : `Stopped ${consent.revoked_at ? ago(consent.revoked_at) : ""}`}
      </p>
      {consent.active && (asking ? (
        <div className="flex flex-wrap items-center gap-x-5">
          <button onClick={() => revoke.mutate({ source_app_id: consent.source_app_id, target_app_id: consent.target_app_id })}
                  disabled={revoke.isPending} className="go bad">
            {revoke.isPending ? "Stopping…" : "Yes, stop sharing"}
          </button>
          <button onClick={() => setAsking(false)} className="go">Keep sharing</button>
        </div>
      ) : <button onClick={() => setAsking(true)} className="go bad">Stop sharing</button>)}
      {revoke.isError && <p className="text-xs text-clay">It wasn&apos;t stopped. Try again.</p>}
    </article>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SharingPage() {
  const [adding, setAdding] = useState(false);
  const [showStopped, setShowStopped] = useState(false);
  const { data: consents = [], isLoading, isError, refetch } = useConsents(showStopped);

  return (
    <div>
      <PageHead title="Sharing" action={<button onClick={() => setAdding(true)} className="btn-primary">Share something</button>}>
        Each app knows only what it learned itself, until you let another one read it.
        Every such reading is kept under What happened.
      </PageHead>
      <label className="mb-4 flex min-h-[40px] w-fit cursor-pointer items-center gap-2 text-ink-2">
        <input type="checkbox" checked={showStopped} onChange={(e) => setShowStopped(e.target.checked)} />
        Show what I stopped sharing
      </label>
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>What you share couldn&apos;t be read.</Failed>}
      {!isLoading && !isError && consents.length === 0 && <Empty title="Nothing is shared">Every app keeps to itself.</Empty>}
      {consents.map((c) => <GrantRow key={c.consent_id} consent={c} />)}
      {adding && <NewGrantModal onClose={() => setAdding(false)} />}
    </div>
  );
}
