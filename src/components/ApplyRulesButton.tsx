"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/lib/form";

export function ApplyRulesButton({ action }: { action: () => Promise<ActionState> }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <div className="flex items-center gap-3">
      {msg && <span className="text-sm text-emerald-700">{msg}</span>}
      <button className="btn-ghost" disabled={pending} onClick={() => start(async () => setMsg((await action())?.message))}>
        {pending ? "Aplicando..." : "Aplicar regras aos sem categoria"}
      </button>
    </div>
  );
}
