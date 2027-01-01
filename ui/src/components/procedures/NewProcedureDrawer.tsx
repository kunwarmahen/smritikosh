"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import { useCreateProcedure } from "@/hooks/useProcedures";

interface Props {
  onClose: () => void;
}

export function NewProcedureDrawer({ onClose }: Props) {
  const create = useCreateProcedure();
  const [trigger, setTrigger]       = useState("");
  const [instruction, setInstruction] = useState("");
  const [category, setCategory]     = useState("general");
  const [priority, setPriority]     = useState(5);
  const [error, setError]           = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!trigger.trim() || !instruction.trim()) {
      setError("Say when, and what it should always do.");
      return;
    }
    try {
      await create.mutateAsync({ trigger, instruction, category, priority });
      setTrigger("");
      setInstruction("");
      setCategory("general");
      setPriority(5);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "It wasn't saved. Try again.");
    }
  }

  return (
    <Dialog title="New instruction" onClose={onClose}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">When</label>
            <input aria-label="When"
              type="text"
              className="input mt-1"
              placeholder="I ask about food"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Always</label>
            <textarea aria-label="Always"
              className="input mt-1 h-24 resize-none"
              placeholder="remember that I'm vegetarian"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Kind</label>
              <input aria-label="Kind"
                type="text"
                className="input mt-1"
                placeholder="general"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Priority, 1 to 10</label>
              <input aria-label="Priority, 1 to 10"
                type="number"
                className="input mt-1"
                min={1}
                max={10}
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-clay">{error}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button
              type="submit"
              disabled={create.isPending}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {create.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save
            </button>
          </div>
        </form>
    </Dialog>
  );
}
