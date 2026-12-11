import Link from "next/link";
import { BankCard } from "@/components/BankCard";
import { CategoryExplorer, IncomeExpenseBars } from "@/components/Charts";
import { SavingsSimulator } from "@/components/SavingsSimulator";
import { Money } from "@/components/Money";
import { MonthPicker } from "@/components/MonthPicker";
import { PrivacyToggle } from "@/components/PrivacyToggle";
import { ProgressBar } from "@/components/ProgressBar";
import { buildBudgetLines, totals } from "@/lib/budget";
import { formatDate, monthRange } from "@/lib/dates";
import { db } from "@/lib/db";
import { monthParam, type SearchParams } from "@/lib/params";
import { accountsWithBalance, expensesByCategory, monthlyAverages, monthlyHistory, monthTotals } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Início" };

const actions = [
  { href: "/lancamentos?novo=1", label: "Novo lançamento", icon: "M12 5v14M5 12h14" },
  { href: "/lancamentos?novo=transferencia", label: "Transferir", icon: "M4 8h13l-3-3M20 16H7l3 3" },
  { href: "/importar", label: "Importar extrato", icon: "M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" },
  { href: "/orcamento", label: "Orçamento", icon: "M4 19V9m6 10V5m6 14v-7m4 7H2" },
];

/** Extratos vêm em CAIXA ALTA: deixa só a primeira letra de cada palavra maiúscula. */
function prettyDescription(s: string) {
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

function dayLabel(d: Date) {
  const today = new Date();
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((t - d.getTime()) / 86400000);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Ontem";
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const month = monthParam(await searchParams);
  const { start, end } = monthRange(month);
  const [accounts, sums, byCategory, history, budgets, categories, recent, uncategorized, averages, monthTx] = await Promise.all([
    accountsWithBalance(user.id),
    monthTotals(user.id, month),
    expensesByCategory(user.id, month),
    monthlyHistory(user.id, month),
    db.budget.findMany({ where: { userId: user.id, month } }),
    db.category.findMany({ where: { userId: user.id } }),
    db.transaction.findMany({ where: { userId: user.id }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 12, include: { category: true, account: true } }),
    db.transaction.count({ where: { userId: user.id, categoryId: null, transferId: null } }),
    monthlyAverages(user.id, month),
    db.transaction.findMany({
      where: { userId: user.id, transferId: null, amountCents: { lt: 0 }, date: { gte: start, lt: end } },
      select: { id: true, date: true, description: true, amountCents: true, categoryId: true },
      orderBy: { amountCents: "asc" },
    }),
  ]);
  const cash = accounts.filter((a) => a.type !== "CREDIT_CARD").reduce((s, a) => s + a.balanceCents, 0);
  const lines = buildBudgetLines(budgets, categories, byCategory.spent);
  const bt = totals(lines);

  // Movimentações agrupadas por dia, como no extrato do app do banco.
  const groups: { label: string; items: typeof recent }[] = [];
  for (const t of recent) {
    const label = dayLabel(t.date);
    const g = groups.at(-1);
    if (g?.label === label) g.items.push(t);
    else groups.push({ label, items: [t] });
  }

  return (
    <>
      {/* Cabeçalho: saldo grande, resumo do mês e atalhos */}
      <section className="relative mb-10 overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[linear-gradient(135deg,rgba(255,255,255,.06)_0%,rgba(255,255,255,.015)_45%,rgba(255,255,255,.04)_100%)] p-8 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(220,224,232,.18),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-96 rounded-full bg-[radial-gradient(circle,rgba(160,166,178,.10),transparent_65%)]" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-sm text-slate-500">Olá, {user.name.split(" ")[0]}</p>
            <p className="mt-5 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
              Saldo disponível <PrivacyToggle />
            </p>
            <p className="text-silver mt-1 text-6xl font-bold tracking-tight tabular-nums">
              <Money cents={cash} />
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="text-slate-500">Entradas</span> <Money cents={sums.income} className="font-semibold text-ink" />
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                <span className="text-slate-500">Saídas</span> <Money cents={sums.expense} className="font-semibold text-ink" />
              </span>
            </div>
          </div>
          <MonthPicker month={month} />
        </div>
        <div className="relative mt-8 flex gap-3 overflow-x-auto">
          {actions.map((a) => (
            <Link key={a.label} href={a.href} className="group flex shrink-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] py-2.5 pl-2.5 pr-5 text-sm text-slate-600 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-ink">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[linear-gradient(180deg,#f4f4f6_0%,#a9adb5_100%)] text-[#0b0b0c] shadow-[inset_0_1px_0_rgba(255,255,255,.7)] transition group-hover:scale-105">
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d={a.icon} /></svg>
              </span>
              {a.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Contas como cartões de banco */}
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-lg font-bold text-ink">Minhas contas</h2>
        <Link href="/contas" className="text-sm font-semibold text-brand-600 hover:underline">Gerenciar</Link>
      </div>
      <section className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {accounts.slice(0, 4).map((a) => (
          <BankCard key={a.id} account={a} href={`/lancamentos?conta=${a.id}`} />
        ))}
      </section>

      {uncategorized > 0 && (
        <Link href="/lancamentos?categoria=nenhuma" className="mb-6 flex items-center justify-between rounded-2xl bg-brand-50 px-5 py-3 text-sm text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100">
          <span><b>{uncategorized}</b> movimentação(ões) sem categoria</span>
          <span className="font-semibold">Revisar →</span>
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Movimentações */}
        <section className="card p-6 lg:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Movimentações</h2>
            <Link href="/lancamentos" className="text-sm font-semibold text-brand-600 hover:underline">Ver extrato</Link>
          </div>
          {groups.map((g) => (
            <div key={g.label} className="mt-4">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{g.label}</p>
              <ul>
                {g.items.map((t) => {
                  const color = t.transferId ? "#64748b" : (t.category?.color ?? "#cbd5e1");
                  return (
                    <li key={t.id}>
                      <Link href={`/lancamentos/${t.id}`} className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-slate-50">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold" style={{ background: `${color}1f`, color }}>
                          {t.transferId ? "⇄" : (t.category?.name ?? "?").charAt(0)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{prettyDescription(t.description)}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {t.transferId ? "Transferência" : (t.category?.name ?? "Sem categoria")} · {t.account.name}
                          </span>
                        </span>
                        <Money cents={t.amountCents} className={`text-sm font-semibold ${t.amountCents > 0 ? "text-emerald-600" : "text-ink"}`} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {recent.length === 0 && <p className="py-10 text-center text-sm text-slate-400">Nenhuma movimentação ainda.</p>}
        </section>

        <div className="space-y-6 lg:col-span-2">
          {/* Resumo do mês */}
          <section className="card p-6">
            <h2 className="text-lg font-bold text-ink">Resumo do mês</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-slate-500"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Entradas</dt>
                <dd><Money cents={sums.income} className="font-semibold" /></dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-slate-500"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" />Saídas</dt>
                <dd><Money cents={sums.expense} className="font-semibold" /></dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <dt className="font-semibold text-ink">Sobrou</dt>
                <dd><Money cents={sums.result} colored className="text-lg font-bold" /></dd>
              </div>
            </dl>
            {sums.income > 0 && (
              <p className="mt-2 text-xs text-slate-400">
                Você {sums.result >= 0 ? "guardou" : "gastou além de"} {Math.abs(Math.round((sums.result / sums.income) * 100))}% da renda do mês.
              </p>
            )}
          </section>

          {/* Orçamento */}
          <section className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Orçamento</h2>
              <Link href={`/orcamento?mes=${month}`} className="text-sm font-semibold text-brand-600 hover:underline">Ajustar</Link>
            </div>
            {lines.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">Nenhum orçamento neste mês.</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-slate-500">
                  <Money cents={bt.spent} /> de <Money cents={bt.budget} /> ({bt.percent}%)
                </p>
                <ul className="mt-4 space-y-3">
                  {lines.slice(0, 5).map((l) => (
                    <li key={l.categoryId}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{l.name}</span>
                        <span className={l.status === "estourado" ? "font-semibold text-red-600" : "text-slate-500"}>{l.percent}%</span>
                      </div>
                      <ProgressBar percent={l.percent} status={l.status} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-lg font-bold text-ink">Para onde foi o dinheiro</h2>
          <CategoryExplorer
            key={month}
            month={month}
            data={byCategory.list}
            transactions={monthTx.map((t) => ({ ...t, date: t.date.toISOString() }))}
          />
        </section>
        <section className="card p-6 lg:col-span-3">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-ink">Entradas e saídas · 6 meses</h2>
            <span className="text-xs text-slate-400">Clique num mês para abri-lo</span>
          </div>
          <IncomeExpenseBars data={history} selected={month} />
        </section>
      </div>

      <section className="card mt-6 p-6">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-ink">E se eu economizar?</h2>
          <p className="text-sm text-slate-500">Simule cortes nos gastos e veja quando chega na sua meta.</p>
        </div>
        <SavingsSimulator
          categories={averages.categories}
          incomeCents={averages.incomeCents}
          expenseCents={averages.expenseCents}
          startCents={cash}
          basedOn={averages.months}
        />
      </section>

      <p className="mt-8 text-center text-xs text-slate-400">Atualizado em {formatDate(new Date())} · dados fictícios de demonstração</p>
    </>
  );
}
