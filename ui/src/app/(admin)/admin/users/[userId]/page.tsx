"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Line } from "@/components/admin/bits";
import { PageHead } from "@/components/layout/Shell";
import { Failed, Loading } from "@/components/states";
import { ago } from "@/lib/ago";
import { useMutation } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { createApiClient } from "@/lib/api-client";
import { useAdminUser, useAdminPatchUser } from "@/hooks/useAdmin";
import { MemoryViewCard } from "@/components/admin/MemoryViewCard";

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId: username } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  const token = session?.accessToken;

  const { data: user, isLoading, isError, refetch } = useAdminUser(username);
  const patch = useAdminPatchUser();

  const deleteMemory = useMutation({
    mutationFn: () => createApiClient(token).deleteUserMemory(username),
  });
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  function toggleActive() {
    if (!user) return;
    patch.mutate({ username, body: { is_active: !user.is_active } }, { onSuccess: () => refetch() });
  }

  function toggleRole() {
    if (!user) return;
    patch.mutate(
      { username, body: { role: user.role === "admin" ? "user" : "admin" } },
      { onSuccess: () => refetch() },
    );
  }

  return (
    <div>
      <PageHead title={username} action={<button onClick={() => router.back()} className="btn-secondary">Back</button>} />
      {isLoading && <Loading />}
      {isError && <Failed retry={refetch}>This person couldn&apos;t be read.</Failed>}
      {user && (
        <div className="space-y-10">
          <section>
            <Line label="Can sign in" hint="When they can't, their memory is kept but nobody reads it here.">
              <button onClick={toggleActive} disabled={patch.isPending} className={user.is_active ? "btn-danger" : "btn-primary"}>
                {user.is_active ? "Stop sign-in" : "Let them sign in"}
              </button>
            </Line>
            <Line label={user.role === "admin" ? "Looks after everyone's memory" : "Sees only their own memory"}
                  hint="Someone who looks after everyone's can read, run and delete all of it.">
              <button onClick={toggleRole} disabled={patch.isPending} className="btn-secondary">
                {user.role === "admin" ? "Only their own" : "Let them look after everyone's"}
              </button>
            </Line>
            <Line label="Apps">{(user.app_ids ?? []).join(", ")}</Line>
            {user.email && <Line label="Email">{user.email}</Line>}
            <Line label="Since">{ago(user.created_at)}</Line>
            <Line label="What happened to their memory">
              <Link href={`/admin/audit?user=${encodeURIComponent(username)}`} className="go">See it</Link>
            </Line>
          </section>
          <MemoryViewCard userId={username} />
          <section>
            <h3 className="section-heading mb-3">Delete their memory</h3>
            <div className="note bad">
              <p className="mb-3">Every memory of theirs, and the facts drawn from them. This can&apos;t be undone.</p>
              {!deleteConfirm
                ? <button onClick={() => setDeleteConfirm(true)} className="btn-danger">Delete all of it</button>
                : (
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => deleteMemory.mutate(undefined, { onSuccess: () => setDeleteConfirm(false) })}
                            disabled={deleteMemory.isPending} className="btn-danger">
                      {deleteMemory.isPending ? "Deleting…" : `Yes, delete everything of ${username}'s`}
                    </button>
                    <button onClick={() => setDeleteConfirm(false)} className="btn-secondary">Keep it</button>
                  </div>
                )}
              {deleteMemory.isSuccess && <p className="mt-2" role="status">Deleted.</p>}
              {deleteMemory.isError && <p className="mt-2" role="alert">It wasn&apos;t deleted. Try again.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
