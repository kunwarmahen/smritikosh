"use client";

import { useState } from "react";
import { PageHead } from "@/components/layout/Shell";
import { NewProcedureDrawer } from "@/components/procedures/NewProcedureDrawer";
import { ProcedureTable } from "@/components/procedures/ProcedureTable";

export default function ProceduresPage() {
  const [adding, setAdding] = useState(false);
  return (
    <div>
      <PageHead title="Standing instructions"
                action={<button className="btn-primary" onClick={() => setAdding(true)}>New instruction</button>}>
        What an agent should always do when something comes up.
      </PageHead>
      <ProcedureTable />
      {adding && <NewProcedureDrawer onClose={() => setAdding(false)} />}
    </div>
  );
}
