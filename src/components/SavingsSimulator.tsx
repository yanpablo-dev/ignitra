"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney, parseMoney } from "@/lib/money";
import { TOOLTIP } from "./Charts";
import { monthlySavings, monthsToGoal, project, type CategoryAverage } from "@/lib/simulator";

const short = (cents: number) => `R$ ${(cents / 100000).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mil`;

function months(n: number | null) {
  if (n === null) return "não chega";
  if (n === 0) return "já atingida";
  if (n < 12) return `${n} ${n === 1 ? "mês" : "meses"}`;
  const y = Math.floor(n / 12);
  const m = n % 12;
  return `${y} ano${y > 1 ? "s" : ""}${m ? ` e ${m} m` : ""}`;
}

/** "E se eu economizar?": cortes por categoria e projeção de 12 meses, recalculados na hora. */
export function SavingsSimulator({
  categories,
  incomeCents,
  expenseCents,
  startCents,
  basedOn,
}: {
  categories: CategoryAverage[];
  incomeCents: number;
  expenseCents: number;
  startCents: number;
  basedOn: number;
}) {
  const top = categories.slice(0, 6);
  const [cuts, setCuts] = useState<Record<string, number>>({});
  const [goalText, setGoalText] = useState("30.000,00");
  const goal = useMemo(() => {
    try {
      return Math.abs(parseMoney(goalText));
    } catch {
      return 0;
    }
  }, [goalText]);

  const result = incomeCents - expenseCents;
  const savings = monthlySavings(top, cuts);
  const data = project(startCents, result, savings, 12);
  const before = monthsToGoal(startCents, result, goal);
  const after = monthsToGoal(startCents, result + savings, goal);
  const touched = savings > 0;

  if (!top.length) return <p className="py-10 text-center text-sm text-slate-400">Ainda não há meses fechados com gastos para simular.</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <p className="mb-4 text-sm text-slate-500">
          Arraste para cortar parte do gasto médio de cada categoria (média dos últimos {basedOn} {basedOn === 1 ? "mês" : "meses"}).
        </p>
        <ul className="space-y-4">
          {top.map((c) => {
            const pct = cuts[c.categoryId] ?? 0;
            return (
              <li key={c.categoryId}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                    {c.name}
                    <span className="sensitive text-xs text-slate-400">{formatMoney(c.avgCents)}/mês</span>
                  </span>
                  <span className={`tabular-nums text-xs font-semibold ${pct ? "text-brand-600" : "text-slate-400"}`}>−{pct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={5}
                  value={pct}
                  onChange={(e) => setCuts((s) => ({ ...s, [c.categoryId]: Number(e.target.value) }))}
                  className="range w-full"
                  style={{ ["--p" as string]: `${pct * 2}%` }}
                  aria-label={`Corte em ${c.name}`}
                />
              </li>
            );
          })}
        </ul>
        {touched && (
          <button type="button" onClick={() => setCuts({})} className="mt-4 text-sm text-slate-500 hover:text-ink">
            Zerar cortes
          </button>
        )}
      </div>

      <div className="lg:col-span-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-brand-50 p-4">
            <p className="text-xs text-brand-700">Economia por mês</p>
            <p className="sensitive text-xl font-bold text-brand-700">{formatMoney(savings)}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Em 12 meses</p>
            <p className="sensitive text-xl font-bold text-ink">{formatMoney(savings * 12)}</p>
          </div>
          <label className="rounded-2xl bg-slate-50 p-4">
            <span className="block text-xs text-slate-500">Meta de reserva (R$)</span>
            <input
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              inputMode="decimal"
              className="sensitive w-full bg-transparent text-xl font-bold text-ink outline-none"
            />
          </label>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          Meta de <b className="sensitive">{formatMoney(goal)}</b>: hoje em <b>{months(before)}</b>
          {touched && (
            <>
              {" "}→ com os cortes em <b className="text-brand-600">{months(after)}</b>
            </>
          )}
          .
        </p>

        <div className="mt-4 h-56">
          <ResponsiveContainer>
            <AreaChart data={data}>
              <defs>
                <linearGradient id="gCuts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d9dce2" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#d9dce2" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#232327" />
              <XAxis dataKey="month" tickFormatter={(m) => (m === 0 ? "hoje" : `+${m}m`)} tickLine={false} axisLine={false} fontSize={11} />
              <YAxis tickFormatter={short} tickLine={false} axisLine={false} fontSize={11} width={70} />
              <Tooltip contentStyle={TOOLTIP} formatter={(v, n) => [formatMoney(Number(v)), n === "base" ? "Sem cortes" : "Com cortes"]} labelFormatter={(m) => (m === 0 ? "Hoje" : `Daqui a ${m} meses`)} />
              <Area type="monotone" dataKey="base" stroke="#5c5e66" strokeDasharray="5 4" fill="none" strokeWidth={2} />
              <Area type="monotone" dataKey="withCuts" stroke="#e4e6ea" fill="url(#gCuts)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-1 text-xs text-slate-400">Linha tracejada: mantendo os gastos de hoje. Projeção simples, sem rendimentos.</p>
      </div>
    </div>
  );
}
