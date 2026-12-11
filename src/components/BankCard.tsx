import Link from "next/link";
import { formatMoney } from "@/lib/money";

const TYPE: Record<string, string> = {
  CHECKING: "Conta corrente",
  SAVINGS: "Poupança",
  CREDIT_CARD: "Cartão de crédito",
  CASH: "Dinheiro",
  INVESTMENT: "Investimento",
};

/** Conta desenhada como um cartão de banco, em tom pastel da cor escolhida para ela. */
export function BankCard({
  account,
  href,
  footer,
}: {
  account: { id: string; name: string; institution: string | null; type: string; color: string; balanceCents: number; creditLimitCents: number | null };
  href?: string;
  footer?: React.ReactNode;
}) {
  const isCard = account.type === "CREDIT_CARD";
  const used = isCard ? Math.max(0, -account.balanceCents) : 0;
  const limit = account.creditLimitCents ?? 0;
  const body = (
    <div className="relative flex aspect-[1.6] flex-col justify-between overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#26262b_0%,#121214_55%,#070708_100%)] p-5 text-ink ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:ring-white/25">
      {/* brilho metálico na diagonal */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,.07)_50%,transparent_65%)]" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: account.color }} />
            {account.institution ?? TYPE[account.type]}
          </p>
          <p className="mt-0.5 font-semibold">{account.name}</p>
        </div>
        {isCard ? (
          <span className="h-7 w-10 rounded-md bg-[linear-gradient(135deg,#f1f2f4,#9ea1a9_60%,#d9dbe0)] opacity-90" aria-hidden />
        ) : (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-slate-500">{TYPE[account.type]}</span>
        )}
      </div>
      <div className="relative">
        <p className="text-xs text-slate-500">{isCard ? "Fatura e compras em aberto" : "Saldo"}</p>
        <p className={`sensitive text-2xl font-bold tabular-nums ${!isCard && account.balanceCents < 0 ? "text-red-600" : "text-silver"}`}>
          {formatMoney(isCard ? used : account.balanceCents)}
        </p>
        {isCard && limit > 0 && (
          <div className="mt-2">
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-[linear-gradient(90deg,#9ea1a9,#f1f2f4)]" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
            </div>
            <p className="sensitive mt-1 text-[11px] text-slate-500">Disponível {formatMoney(limit - used)}</p>
          </div>
        )}
        {footer}
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
