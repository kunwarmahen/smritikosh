"use client";

import { useState } from "react";
import { IdentityFactGraph } from "@/components/identity/IdentityFactGraph";
import { IdentityProfilePanel } from "@/components/identity/IdentityProfile";
import { PageHead } from "@/components/layout/Shell";

export default function IdentityPage() {
  const [showGraph, setShowGraph] = useState(false);
  return (
    <div>
      <PageHead title="About you"
                action={<button onClick={() => setShowGraph(!showGraph)} className="btn-secondary">
                  {showGraph ? "Back to the words" : "See it as a map"}
                </button>}>
        {showGraph ? "Press a fact to see the memories it came from."
                   : "Who your agents think you are. Delete a guess that isn't true and it's never guessed again."}
      </PageHead>
      {showGraph
        ? <div className="night h-[72vh] min-h-[420px] overflow-hidden rounded-xl"><IdentityFactGraph /></div>
        : <IdentityProfilePanel />}
    </div>
  );
}
