import { ActionForm } from "@/components/ActionForm";
import { CopyBudgetButton } from "@/components/CopyBudgetButton";
import { Money } from "@/components/Money";
import { MonthPicker } from "@/components/MonthPicker";
import { PageHeader } from "@/components/PageHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { SubmitButton } from "@/components/SubmitButton";
import { budgetStatus } from "@/lib/budget";
import { monthLabel, shiftMonth } from "@/lib/dates";
import { db } from "@/lib/db";
import { centsToInput } from "@/lib/money";
import { monthParam, type SearchParams } from "@/lib/params";
import { expensesByCategory } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { copyBudgets, saveBudgets } from "../actions";

export const metadata = { title: "Orçamento" };

export default async function BudgetPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const month = monthParam(await searchParams);
  const prev = shiftMonth(month, -1);
  const [categories, budgets, { spent }, prevSpent] = await Promise.all([
    db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" }, orderBy: { name: "asc" } }),
    db.budget.findMany({ where: { userId: user.id, month } }),
    expensesByCategory(user.id, month),
    expensesByCategory(user.id, prev),
  ]);
  const byCat = new Map(budgets.map((b) => [b.categoryId, b.amountCents]));
  const totalBudget = budgets.reduce((s, b) => s + b.amountCents, 0);
  const totalSpent = categories.reduce((s, c) => s + (spent.get(c.id) ?? 0), 0);

  return (
    <>
      <PageHeader title="Orçamento mensal" subtitle="Defina quanto pretende gastar em cada categoria. Alerta a partir de 80%.">
        <CopyBudgetButton action={copyBudgets.bind(null, prev, month)} label={`Copiar de ${monthLabel(prev)}`} />
        <MonthPicker month={month} />
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-sm text-slate-500">Orçado</p><Money cents={totalBudget} className="text-2xl font-bold" /></div>
        <div className="card p-5"><p className="text-sm text-slate-500">Gasto</p><Money cents={totalSpent} className="text-2xl font-bold" /></div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Disponível</p>
          <Money cents={totalBudget - totalSpent} colored className="text-2xl font-bold" />
        </div>
      </div>

      <ActionForm action={saveBudgets} resetOnSuccess={false} className="card overflow-x-auto">
        <input type="hidden" name="month" value={month} />
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">Categoria</th>
              <th className="th w-40">Orçamento (R$)</th>
              <th className="th text-right">Gasto</th>
              <th className="th w-1/3">Progresso</th>
              <th className="th text-right">{monthLabel(prev)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((c) => {
              const b = byCat.get(c.id) ?? 0;
              const s = spent.get(c.id) ?? 0;
              const pct = b ? Math.round((s / b) * 100) : 0;
              return (
                <tr key={c.id}>
                  <td className="td"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.name}</td>
                  <td className="td"><input className="input py-1.5" name={`budget_${c.id}`} inputMode="decimal" defaultValue={b ? centsToInput(b) : ""} placeholder="—" /></td>
                  <td className="td text-right"><Money cents={s} /></td>
                  <td className="td">
                    {b > 0 ? (
                      <div className="flex items-center gap-3">
                        <ProgressBar percent={pct} status={budgetStatus(s, b)} />
                        <span className={`w-12 text-right text-xs tabular-nums ${pct > 100 ? "font-semibold text-red-600" : "text-slate-500"}`}>{pct}%</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">sem orçamento</span>
                    )}
                  </td>
                  <td className="td text-right text-slate-500"><Money cents={prevSpent.spent.get(c.id) ?? 0} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex justify-end border-t border-slate-200 p-4"><SubmitButton>Salvar orçamento</SubmitButton></div>
      </ActionForm>
    </>
  );
}
