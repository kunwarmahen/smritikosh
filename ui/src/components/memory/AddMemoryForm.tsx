"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import { useStoreFact } from "@/hooks/useMemory";
import { FACT_CATEGORIES } from "@/lib/fact-categories";

interface Props {
  onClose: () => void;
}

export function AddMemoryForm({ onClose }: Props) {
  const [category, setCategory] = useState("preference");
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const storeFact = useStoreFact();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!key.trim() || !value.trim()) return;

    await storeFact.mutateAsync({
      category,
      key: key.trim().toLowerCase().replace(/\s+/g, "_"),
      value: value.trim(),
      note: note.trim() || undefined,
    });

    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setKey("");
      setValue("");
      setNote("");
    }, 1500);
  }

  return (
    <Dialog title="Add a memory" onClose={onClose}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category */}
          <div>
            <label className="label">Kind</label>
            <select aria-label="Kind"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input"
            >
              {FACT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* Key + Value side by side */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">What about</label>
              <input aria-label="What about"
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="seat on a train"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">What is true</label>
              <input aria-label="What is true"
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="by the window"
                className="input"
                required
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="label">Anything else (you can leave it out)</label>
            <textarea aria-label="Anything else (you can leave it out)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="When it matters, or why"
              rows={2}
              className="input resize-none"
            />
          </div>

          {storeFact.isError && (
            <p className="text-xs text-clay">
              {storeFact.error?.message ?? "It wasn't saved. Try again."}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={storeFact.isPending || saved || !key.trim() || !value.trim()}
              className="btn-primary"
            >
              {saved ? (
                <><Check className="w-4 h-4" /> Saved</>
              ) : storeFact.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              ) : "Remember it"}
            </button>
          </div>
        </form>
    </Dialog>
  );
}
