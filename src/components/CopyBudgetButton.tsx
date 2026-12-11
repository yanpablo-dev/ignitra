"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/lib/form";

export function CopyBudgetButton({ action, label }: { action: () => Promise<ActionState>; label: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>();
  return (
    <span className="flex items-center gap-2">
      {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      <button type="button" className="btn-ghost" disabled={pending} onClick={() => start(async () => setState(await action()))}>
        {pending ? "Copiando..." : label}
      </button>
    </span>
  );
}
