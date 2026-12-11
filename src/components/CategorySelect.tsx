"use client";

import { useTransition } from "react";

/** Troca a categoria direto na tabela de lançamentos. */
export function CategorySelect({
  value,
  options,
  onChange,
}: {
  value: string | null;
  options: { id: string; name: string }[];
  onChange: (categoryId: string | null) => Promise<void>;
}) {
  const [pending, start] = useTransition();
  return (
    <select
      className={`w-full max-w-44 rounded-md border bg-transparent px-2 py-1 text-xs ${value ? "border-transparent hover:border-slate-200" : "border-amber-300 bg-amber-50 text-amber-800"}`}
      value={value ?? ""}
      disabled={pending}
      onChange={(e) => start(() => onChange(e.target.value || null))}
    >
      <option value="">Sem categoria</option>
      {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  );
}
