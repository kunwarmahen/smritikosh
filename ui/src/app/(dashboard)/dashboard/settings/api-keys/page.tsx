"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { PageHead } from "@/components/layout/Shell";
import { Empty, Failed, Loading } from "@/components/states";
import { Dialog } from "@/components/Dialog";
import { clsx } from "clsx";
import { ago } from "@/lib/ago";
import { useSession } from "next-auth/react";
import { useApiKeys, useCreateApiKey, useRevokeApiKey, type ApiKeyItem } from "@/hooks/useApiKeys";

const BASE_SCOPES = [
  { value: "read",  label: "Read",  description: "Search and see what is remembered" },
  { value: "write", label: "Write", description: "Add, change and delete memories" },
];
const ADMIN_SCOPE = { value: "admin", label: "Admin", description: "Manage everyone's accounts and upkeep" };

// ── New key modal ──────────────────────────────────────────────────────────────

function NewKeyModal({ onClose }: { onClose: () => void }) {
  const { data: session } = useSession();
  const availableAppIds: string[] = session?.user?.appIds ?? ["default"];
  const isAdmin = session?.user?.role === "admin";
  const ALL_SCOPES = isAdmin ? [...BASE_SCOPES, ADMIN_SCOPE] : BASE_SCOPES;

  const [name, setName] = useState("");
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>(availableAppIds);
  const [selectedScopes, setSelectedScopes] = useState<string[]>(["read", "write"]);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const create = useCreateApiKey();

  function toggleAppId(id: string) {
    setSelectedAppIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleScope(scope: string) {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((x) => x !== scope) : [...prev, scope]
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) { setError("Give it a name."); return; }
    if (selectedAppIds.length === 0) { setError("Pick at least one app."); return; }
    if (selectedScopes.length === 0) { setError("Pick at least one thing it may do."); return; }
    create.mutate(
      { name: name.trim(), app_ids: selectedAppIds, scopes: selectedScopes },
      {
        onSuccess: (data) => setCreatedKey(data.key),
        onError: (err) => setError(err.message ?? "The key wasn't made. Try again."),
      },
    );
  }

  async function copyKey() {
    if (!createdKey) return;
    await navigator.clipboard.writeText(createdKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog title={createdKey ? "Your new key" : "New key"} onClose={onClose} stay={!!createdKey}>
        {createdKey ? (
          <div className="space-y-4">
            <p className="note mb-0"><b>Copy it now.</b> It&apos;s shown only this once. If you lose it, delete it and make another.</p>
            <div className="bg-paper border border-line rounded-lg p-3 flex items-center gap-2">
              <code className="flex-1 text-xs text-accent-ink font-mono break-all">{createdKey}</code>
              <button onClick={copyKey} className="go flex-shrink-0">{copied ? "Copied" : "Copy"}</button>
            </div>

            <button onClick={onClose} className="btn-primary w-full justify-center">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">What it is for</label>
              <input aria-label="What it is for"
                type="text"
                className="input"
                placeholder="My own script"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label className="label">Which apps&apos; memory</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {availableAppIds.map((id) => (
                  <button
                    key={id}
                    type="button" aria-pressed={selectedAppIds.includes(id)}
                    onClick={() => toggleAppId(id)}
                    className={clsx(
                      "px-2.5 py-1 rounded-md text-xs font-mono border transition-colors",
                      selectedAppIds.includes(id)
                        ? "bg-accent-soft border-accent text-accent-ink"
                        : "bg-sunk border-line text-ink-3 hover:text-ink",
                    )}
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">What it may do</label>
              <div className="space-y-2 mt-1">
                {ALL_SCOPES.map((s) => (
                  <button
                    key={s.value}
                    type="button" aria-pressed={selectedScopes.includes(s.value)}
                    onClick={() => toggleScope(s.value)}
                    className={clsx(
                      "w-full flex items-start gap-3 px-3 py-2.5 rounded-lg border text-left transition-colors",
                      selectedScopes.includes(s.value)
                        ? "bg-accent-soft border-accent"
                        : "bg-paper border-line hover:border-ink-3",
                    )}
                  >
                    <input type="checkbox" readOnly tabIndex={-1} aria-hidden="true" checked={selectedScopes.includes(s.value)} className="pointer-events-none mt-1 flex-shrink-0" />
                    <div>
                      <p className={clsx(
                        "text-xs font-medium",
                        selectedScopes.includes(s.value)
                          ? "text-accent-ink"
                          : "text-ink",
                      )}>
                        {s.label}
                      </p>
                      <p className="text-xs text-ink-3 mt-0.5">{s.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs text-clay bg-clay-soft border border-clay rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={create.isPending} className="btn-primary flex-1 justify-center">
                {create.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Make the key
              </button>
            </div>
          </form>
        )}
    </Dialog>
  );
}

// ── Key row ───────────────────────────────────────────────────────────────────

function KeyRow({ apiKey }: { apiKey: ApiKeyItem }) {
  const revoke = useRevokeApiKey();
  const [asking, setAsking] = useState(false);
  const may = apiKey.scopes ?? ["read", "write"];

  return (
    <article className="hang" style={{ "--mark": may.includes("admin") ? "var(--clay)" : "var(--haldi)" } as React.CSSProperties}>
      <p className="font-bold">{apiKey.name}</p>
      <div className="flex flex-wrap gap-x-4 text-xs text-ink-3">
        <span className="mono">sk-smriti-{apiKey.key_prefix}…</span>
        <span>May {may.join(", ")}</span>
        <span>{apiKey.app_ids.join(", ")}</span>
        <span>{apiKey.last_used_at ? `Used ${ago(apiKey.last_used_at)}` : "Never used"}</span>
      </div>
      {asking ? (
        <div className="flex flex-wrap items-center gap-x-5">
          <span className="text-xs">What uses it stops working.</span>
          <button onClick={() => revoke.mutate(apiKey.id)} disabled={revoke.isPending} className="go bad">
            {revoke.isPending ? "Deleting…" : "Yes, delete it"}
          </button>
          <button onClick={() => setAsking(false)} className="go">Keep it</button>
        </div>
      ) : <button onClick={() => setAsking(true)} className="go bad">Delete</button>}
      {revoke.isError && <p className="text-xs text-clay">It wasn&apos;t deleted. Try again.</p>}
    </article>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function ApiKeysPage() {
  const [adding, setAdding] = useState(false);
  const { data: keys = [], isLoading, isError, refetch } = useApiKeys();

  return (
    <div>
      <PageHead title="Keys" action={<button onClick={() => setAdding(true)} className="btn-primary">New key</button>}>
        What a program needs to read or add to your memory. A key works until you delete it.
      </PageHead>
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>Your keys couldn&apos;t be read.</Failed>}
      {!isLoading && !isError && keys.length === 0 && <Empty title="No keys yet">Make one when a program asks for it.</Empty>}
      {keys.map((k) => <KeyRow key={k.id} apiKey={k} />)}
      <p className="mt-8 max-w-[66ch] text-ink-2">
        A program sends its key with each request, as <code className="[overflow-wrap:anywhere]">Authorization: Bearer sk-smriti-…</code>
      </p>
      {adding && <NewKeyModal onClose={() => setAdding(false)} />}
    </div>
  );
}
