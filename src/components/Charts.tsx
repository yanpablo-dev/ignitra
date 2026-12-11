"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "@/lib/money";
import { formatDate, monthLabel } from "@/lib/dates";

export const TOOLTIP = { background: "#141416", border: "1px solid #2c2c31", borderRadius: 12, color: "#f4f4f5" };

const short = (cents: number) => {
  const v = cents / 100;
  return v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : `R$ ${v.toFixed(0)}`;
};

interface Slice { categoryId: string | null; name: string; color: string; value: number }
interface Tx { id: string; date: string; description: string; amountCents: number; categoryId: string | null }

/** Rosca de despesas: clicar numa fatia (ou na legenda) mostra as compras daquela categoria. */
export function CategoryExplorer({ data, transactions, month }: { data: Slice[]; transactions: Tx[]; month: string }) {
  const [selected, setSelected] = useState<string | null | undefined>(undefined);
  if (!data.length) return <p className="py-16 text-center text-sm text-slate-400">Sem despesas neste mês.</p>;
  const total = data.reduce((s, d) => s + d.value, 0);
  const current = selected === undefined ? undefined : data.find((d) => d.categoryId === selected);
  const toggle = (id: string | null) => setSelected((s) => (s === id ? undefined : id));
  const items = current ? transactions.filter((t) => t.categoryId === current.categoryId && t.amountCents < 0) : [];

  return (
    <div>
      <div className="relative h-52">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="96%"
              paddingAngle={2}
              stroke="none"
              cursor="pointer"
              onClick={(_, i) => toggle(data[i].categoryId)}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} opacity={current && current.categoryId !== d.categoryId ? 0.25 : 1} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-slate-500">{current ? current.name : "Total do mês"}</span>
          <span className="sensitive text-lg font-bold text-ink">{formatMoney(current ? current.value : total)}</span>
          {current && <span className="text-xs text-slate-400">{Math.round((current.value / total) * 100)}% das saídas</span>}
        </div>
      </div>

      {current ? (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => setSelected(undefined)} className="text-sm text-slate-500 hover:text-ink">← Todas</button>
            {current.categoryId && (
              <Link href={`/lancamentos?mes=${month}&categoria=${current.categoryId}`} className="text-sm font-semibold text-brand-600 hover:underline">
                Ver no extrato
              </Link>
            )}
          </div>
          <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto text-sm">
            {items.map((t) => (
              <li key={t.id} className="flex justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate">{t.description}</span>
                  <span className="text-xs text-slate-400">{formatDate(new Date(t.date))}</span>
                </span>
                <span className="sensitive whitespace-nowrap font-medium tabular-nums">{formatMoney(-t.amountCents)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {data.map((d) => (
            <li key={d.name}>
              <button type="button" onClick={() => toggle(d.categoryId)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left hover:bg-slate-50">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                  <span className="truncate">{d.name}</span>
                </span>
                <span className="tabular-nums text-slate-400">{Math.round((d.value / total) * 100)}%</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!current && <p className="mt-3 text-center text-xs text-slate-400">Clique numa categoria para ver as compras</p>}
    </div>
  );
}

/** Barras dos últimos meses: clicar num mês leva o painel para ele. */
export function IncomeExpenseBars({ data, selected }: { data: { month: string; income: number; expense: number }[]; selected?: string }) {
  const router = useRouter();
  const go = (entry: unknown) => {
    const month = (entry as { payload?: { month?: string } })?.payload?.month;
    if (month) router.push(`/?mes=${month}`);
  };
  return (
    <div className="h-64">
      <ResponsiveContainer>
        <BarChart data={data.map((d) => ({ ...d, label: monthLabel(d.month) }))} barGap={4}>
          <CartesianGrid vertical={false} stroke="#232327" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis tickFormatter={short} tickLine={false} axisLine={false} fontSize={11} width={80} />
          <Tooltip formatter={(v) => formatMoney(Number(v))} cursor={{ fill: "#1c1c20", radius: 8 }} contentStyle={TOOLTIP} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="income" name="Entradas" fill="#e4e6ea" radius={[6, 6, 0, 0]} cursor="pointer" onClick={go}>
            {data.map((d) => <Cell key={d.month} opacity={!selected || d.month === selected ? 1 : 0.35} />)}
          </Bar>
          <Bar dataKey="expense" name="Saídas" fill="#5c5e66" radius={[6, 6, 0, 0]} cursor="pointer" onClick={go}>
            {data.map((d) => <Cell key={d.month} opacity={!selected || d.month === selected ? 1 : 0.35} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
