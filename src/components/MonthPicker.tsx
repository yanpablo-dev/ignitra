"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { monthLabel, shiftMonth } from "@/lib/dates";

export function MonthPicker({ month }: { month: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const go = (m: string) => {
    const next = new URLSearchParams(params);
    next.set("mes", m);
    router.push(`${path}?${next}`);
  };
  return (
    <div className="inline-flex items-center rounded-full bg-white text-ink ring-1 ring-slate-200">
      <button type="button" onClick={() => go(shiftMonth(month, -1))} className="px-3 py-2 text-slate-400 hover:text-ink" aria-label="Mês anterior">‹</button>
      <span className="min-w-36 text-center text-sm font-medium">{monthLabel(month, true)}</span>
      <button type="button" onClick={() => go(shiftMonth(month, 1))} className="px-3 py-2 text-slate-400 hover:text-ink" aria-label="Próximo mês">›</button>
    </div>
  );
}
