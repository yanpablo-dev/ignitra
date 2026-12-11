import { formatMoney } from "@/lib/money";

export function Money({ cents, colored = false, className = "" }: { cents: number; colored?: boolean; className?: string }) {
  const color = colored ? (cents < 0 ? "text-red-600" : cents > 0 ? "text-emerald-600" : "text-slate-500") : "";
  return <span className={`sensitive tabular-nums whitespace-nowrap ${color} ${className}`}>{formatMoney(cents)}</span>;
}
