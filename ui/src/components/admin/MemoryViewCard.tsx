"use client";

/**
 * What an agent's prompt is given about a user, and what keeps a memory
 * from ageing -- for one user, or for everyone ("*"). Each switch can
 * also follow the default: a user's row overrides only what it sets.
 */

import { Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { Line } from "./bits";
import { useMemoryView, useSetMemoryView } from "@/hooks/useAdmin";
import type { MemoryViewOverrides } from "@/lib/api-client";

type Switch = "show_facts" | "show_beliefs" | "show_memories";

const SWITCHES: { key: Switch; label: string; hint: string }[] = [
  { key: "show_facts", label: "Facts",
    hint: "Who they are, where they live, what they prefer, and the facts that match the question." },
  { key: "show_beliefs", label: "Beliefs",
    hint: "Patterns found across their memories, given as guesses." },
  { key: "show_memories", label: "Memories",
    hint: "What they told the agent that no fact covers yet." },
];

export function MemoryViewCard({ userId }: { userId: string }) {
  const everyone = userId === "*";
  const { data, isLoading, isError } = useMemoryView(userId);
  const save = useSetMemoryView();

  function set(change: Partial<MemoryViewOverrides>) {
    if (!data) return;
    save.mutate({ userId, body: { ...data.overrides, ...change } });
  }

  // Everyone's row has nothing above it but the built-in default, so
  // "inherit" there reads "default (on)".
  const inherited = (key: keyof MemoryViewOverrides) => {
    if (!data) return "";
    const value = data.effective[key];
    const shown = typeof value === "boolean" ? (value ? "on" : "off") : value;
    return data.source[key] === "user" ? "" : `${everyone ? "As it comes" : "As for everyone"}: ${shown}`;
  };

  return (
    <section>
      <p className="section-heading mb-1">What agents are told</p>
      <p className="text-xs text-ink-3 mb-3">
        {everyone
          ? "For everyone who has no setting of their own."
          : "Only for them. What is left alone follows everyone's."}
      </p>
      {isLoading && <Loader2 className="w-4 h-4 animate-spin text-ink-3" />}
      {isError && <p className="text-xs text-clay">Couldn&apos;t load these settings.</p>}
      {data && (
        <div className="space-y-0">
          {SWITCHES.map(({ key, label, hint }) => (
            <Row key={key} label={label} hint={hint} note={inherited(key)}>
              <Choice
                value={data.overrides[key] === null ? "inherit" : data.overrides[key] ? "on" : "off"}
                options={[["inherit", "As usual"], ["on", "On"], ["off", "Off"]]}
                disabled={save.isPending}
                onChange={(v) => set({ [key]: v === "inherit" ? null : v === "on" })}
              />
            </Row>
          ))}
          <Row label="What keeps a memory from fading"
               hint="Used: only an answer that leaned on it. Shown: being given to an agent is enough, so nothing shown is ever let go."
               note={inherited("keep_by")}>
            <Choice
              value={data.overrides.keep_by ?? "inherit"}
              options={[["inherit", "As usual"], ["used", "Used"], ["shown", "Shown"]]}
              disabled={save.isPending}
              onChange={(v) => set({ keep_by: v === "inherit" ? null : (v as "used" | "shown") })}
            />
          </Row>
        </div>
      )}
      {save.isError && <p className="text-xs text-clay mt-2">Not saved: {String(save.error)}</p>}
    </section>
  );
}

function Row({ label, hint, note, children }: {
  label: string; hint: string; note: string; children: React.ReactNode;
}) {
  return (
    <Line label={label} hint={<>{hint}{note && <span className="block text-ink-3">{note}</span>}</>}>{children}</Line>
  );
}

function Choice({ value, options, disabled, onChange }: {
  value: string; options: [string, string][]; disabled: boolean; onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-shrink-0 rounded-lg border border-line overflow-hidden">
      {options.map(([v, label]) => (
        <button key={v} aria-pressed={value === v} disabled={disabled} onClick={() => onChange(v)}
                className={clsx("min-h-[38px] px-3 py-1 text-xs font-bold transition-colors",
                  value === v
                    ? "bg-accent text-on-accent"
                    : "text-ink-3 hover:text-ink")}>
          {label}
        </button>
      ))}
    </div>
  );
}
