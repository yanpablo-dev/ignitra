import type { BudgetStatus } from "@/lib/budget";

const colors: Record<BudgetStatus, string> = { ok: "bg-emerald-500", alerta: "bg-amber-500", estourado: "bg-red-500" };

export function ProgressBar({ percent, status }: { percent: number; status: BudgetStatus }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${colors[status]}`} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}
