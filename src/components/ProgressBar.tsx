import type { BudgetStatus } from "@/lib/budget";

const colors: Record<BudgetStatus, string> = { ok: "bg-[linear-gradient(90deg,#7d8088,#eceef1)]", alerta: "bg-[linear-gradient(90deg,#a16207,#fbbf24)]", estourado: "bg-[linear-gradient(90deg,#991b1b,#f87171)]" };

export function ProgressBar({ percent, status }: { percent: number; status: BudgetStatus }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${colors[status]}`} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}
