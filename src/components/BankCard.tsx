"use client";

import Link from "next/link";
import { useRef } from "react";
import { formatMoney } from "@/lib/money";

const TYPE: Record<string, string> = {
  CHECKING: "Corrente",
  SAVINGS: "Poupança",
  CREDIT_CARD: "Crédito",
  CASH: "Dinheiro",
  INVESTMENT: "Investimento",
};

/** Conta desenhada como um cartão de prata escovada; o reflexo segue o mouse. */
export function BankCard({
  account,
  href,
  footer,
}: {
  account: { id: string; name: string; institution: string | null; type: string; color: string; balanceCents: number; creditLimitCents: number | null };
  href?: string;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isCard = account.type === "CREDIT_CARD";
  const used = isCard ? Math.max(0, -account.balanceCents) : 0;
  const limit = account.creditLimitCents ?? 0;
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    const r = el?.getBoundingClientRect();
    if (!el || !r) return;
    el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const body = (
    <div
      ref={ref}
      onPointerMove={move}
      className="silver-metal group relative flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-[22px] p-5 transition duration-300 hover:-translate-y-1"
    >
      {/* brilho que atravessa o cartão no hover */}
      <div className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_40%,rgba(255,255,255,.55)_50%,transparent_60%)] transition-transform duration-[1100ms] ease-out group-hover:translate-x-full" />
      {/* padrão gravado */}
      <svg className="pointer-events-none absolute -right-10 -top-12 h-[140%] opacity-[0.09]" viewBox="0 0 200 200" aria-hidden>
        {Array.from({ length: 8 }).map((_, i) => (
          <circle key={i} cx="150" cy="50" r={18 + i * 15} fill="none" stroke="#1b1c1f" strokeWidth="0.9" />
        ))}
      </svg>

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#4a4c52]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: account.color }} />
            <span className="truncate">{account.institution ?? TYPE[account.type]}</span>
          </p>
          <p className="engraved mt-0.5 truncate font-semibold">{account.name}</p>
        </div>
        {isCard ? (
          <span className="flex shrink-0 items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#3a3c41]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="M7 8.5a5 5 0 010 7M10.5 5.5a9 9 0 010 13M14 2.5a13 13 0 010 19" />
            </svg>
            <span className="relative h-7 w-9 overflow-hidden rounded-[5px] bg-[linear-gradient(135deg,#efe7c8_0%,#c3b582_35%,#ebe2bf_55%,#a99a66_80%,#d8cda4_100%)] shadow-[inset_0_0_0_1px_rgba(0,0,0,.2)]">
              <svg viewBox="0 0 44 32" className="absolute inset-0 h-full w-full opacity-50" aria-hidden>
                <g fill="none" stroke="#5c5230" strokeWidth="1.2">
                  <rect x="15" y="9" width="14" height="14" rx="2" />
                  <path d="M0 11h15M0 21h15M29 11h15M29 21h15M22 0v9M22 23v9" />
                </g>
              </svg>
            </span>
          </span>
        ) : (
          <span className="engraved shrink-0 pt-0.5 text-[9px] font-bold uppercase tracking-[0.24em] text-[#3a3c41]">{TYPE[account.type]}</span>
        )}
      </div>

      <div className="relative">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#4a4c52]">{isCard ? "Fatura em aberto" : "Saldo"}</p>
        <p className={`engraved sensitive text-2xl font-bold leading-tight tabular-nums ${!isCard && account.balanceCents < 0 ? "text-red-700" : "text-[#16171a]"}`}>
          {formatMoney(isCard ? used : account.balanceCents)}
        </p>
        {isCard && limit > 0 && (
          <div className="mt-2">
            <div className="h-1 overflow-hidden rounded-full bg-black/10 shadow-[inset_0_1px_1px_rgba(0,0,0,.15)]">
              <div className="h-full rounded-full bg-[linear-gradient(90deg,#3a3c41,#16171a)]" style={{ width: `${pct}%` }} />
            </div>
            <p className="sensitive mt-1 truncate text-[10px] text-[#4a4c52]">Disponível {formatMoney(limit - used)}</p>
          </div>
        )}
        {footer}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-500">{body}</Link> : body;
}
