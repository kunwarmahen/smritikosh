"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { Failed, Loading } from "@/components/states";
import { Dialog } from "@/components/Dialog";
import { clsx } from "clsx";
import { ago } from "@/lib/ago";
import { useMutation } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { createApiClient } from "@/lib/api-client";
import { useAdminUsers, useAdminPatchUser } from "@/hooks/useAdmin";
import type { AdminUser } from "@/types";

const PAGE_SIZE = 20;

// ── New user modal ─────────────────────────────────────────────────────────────
interface NewUserForm {
  username: string; password: string;
  role: "user" | "admin"; email: string; app_id: string;
}
const EMPTY: NewUserForm = { username: "", password: "", role: "user", email: "", app_id: "default" };

function NewUserModal({ onClose }: { onClose: () => void }) {
  const { data: session } = useSession();
  const token = session?.accessToken;
  const [form, setForm] = useState<NewUserForm>(EMPTY);
  const [error, setError] = useState("");

  const register = useMutation({
    mutationFn: (body: NewUserForm) => createApiClient(token).register(body),
    onSuccess: () => onClose(),
    onError: (err: Error) => setError(err.message ?? "The account wasn't made. Try again."),
  });

  function f(patch: Partial<NewUserForm>) { setForm((p) => ({ ...p, ...patch })); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.username.trim() || !form.password.trim()) {
      setError("They need a name and a password.");
      return;
    }
    register.mutate(form);
  }

  return (
    <Dialog title="New person" onClose={onClose}>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Name to sign in with</label>
              <input aria-label="Name to sign in with" type="text" className="input" value={form.username}
                onChange={(e) => f({ username: e.target.value })} placeholder="alice" autoFocus />
            </div>
            <div>
              <label className="label">Password</label>
              <input aria-label="Password" type="password" className="input" value={form.password}
                onChange={(e) => f({ password: e.target.value })} />
            </div>
            <div>
              <label className="label">May</label>
              <select aria-label="May" className="input" value={form.role}
                onChange={(e) => f({ role: e.target.value as "user" | "admin" })}>
                <option value="user">See their own memory</option>
                <option value="admin">Look after everyone's</option>
              </select>
            </div>
            <div>
              <label className="label">App</label>
              <input aria-label="App" type="text" className="input" value={form.app_id}
                onChange={(e) => f({ app_id: e.target.value })} placeholder="default" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Email (you can leave it out)</label>
              <input aria-label="Email (you can leave it out)" type="email" className="input" value={form.email}
                onChange={(e) => f({ email: e.target.value })} placeholder="alice@example.com" />
            </div>
          </div>

          {error && (
            <p className="text-xs text-clay bg-clay-soft border border-clay rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={register.isPending} className="btn-primary flex-1 justify-center">
              {register.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Add them
            </button>
          </div>
        </form>
    </Dialog>
  );
}

// ── User row ──────────────────────────────────────────────────────────────────
function UserRow({ user }: { user: AdminUser }) {
  const patch = useAdminPatchUser();
  return (
    <article className="hang" style={{ "--mark": user.is_active ? "var(--haldi)" : "var(--line)" } as React.CSSProperties}>
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <div className="min-w-0">
          <Link href={`/admin/users/${encodeURIComponent(user.username)}`} className="text-[17px] font-bold [overflow-wrap:anywhere]">{user.username}</Link>
          <div className="flex flex-wrap gap-x-4 text-xs text-ink-3">
            {user.role === "admin" && <b className="text-ink-2">Looks after everyone&apos;s</b>}
            <span>{user.app_ids.join(", ")}</span>
            {user.email && <span>{user.email}</span>}
            <span>Since {ago(user.created_at)}</span>
            {!user.is_active && <b className="text-clay">Can&apos;t sign in</b>}
          </div>
        </div>
        <button className={clsx("go", user.is_active && "bad")} disabled={patch.isPending}
                onClick={() => patch.mutate({ username: user.username, body: { is_active: !user.is_active } })}>
          {user.is_active ? "Stop sign-in" : "Let them sign in"}
        </button>
      </div>
    </article>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export function UserTable() {
  const [offset, setOffset] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const { data, isLoading, isError, refetch } = useAdminUsers({ limit: PAGE_SIZE, offset });
  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-ink-2">{total > 0 && `${total} ${total === 1 ? "person" : "people"}`}</p>
        <button onClick={() => setShowForm(true)} className="btn-primary">New person</button>
      </div>
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>The list couldn&apos;t be read.</Failed>}
      {users.map((u) => <UserRow key={u.username} user={u} />)}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center gap-4">
          <button onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))} disabled={offset === 0} className="btn-secondary">Back</button>
          <span className="text-ink-2">Page {currentPage} of {totalPages}</span>
          <button onClick={() => setOffset((o) => o + PAGE_SIZE)} disabled={offset + PAGE_SIZE >= total} className="btn-secondary">Next</button>
        </div>
      )}
      {showForm && <NewUserModal onClose={() => { setShowForm(false); refetch(); }} />}
    </div>
  );
}
