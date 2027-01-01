"use client";

import { useEffect, useRef } from "react";

/** A window over the page. Esc or a press beside it closes it, unless
    `stay` (a key shown once must not vanish at a stray press). */
export function Dialog({ title, children, onClose, stay = false, wide = false }: {
  title: string; children: React.ReactNode; onClose: () => void; stay?: boolean; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={title}
            onCancel={(e) => { e.preventDefault(); if (!stay) onClose(); }}
            onMouseDown={(e) => { if (!stay && e.target === e.currentTarget) onClose(); }}
            className={`dialog w-[calc(100%-24px)] p-0 text-ink backdrop:bg-scrim ${wide ? "max-w-xl" : "max-w-md"}`}>
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2>{title}</h2>
          {!stay && <button type="button" onClick={onClose} className="go -mt-1">Close</button>}
        </div>
        {children}
      </div>
    </dialog>
  );
}
