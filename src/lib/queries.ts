import { db } from "./db";
import { monthRange, shiftMonth, toMonthKey } from "./dates";

export const ACCOUNT_TYPES = {
  CHECKING: "Conta corrente",
  SAVINGS: "Poupança",
  CREDIT_CARD: "Cartão de crédito",
  CASH: "Dinheiro",
  INVESTMENT: "Investimento",
} as const;

export async function accountsWithBalance(userId: string, includeArchived = false) {
  const [accounts, sums] = await Promise.all([
    db.financialAccount.findMany({
      where: { userId, ...(includeArchived ? {} : { archived: false }) },
      orderBy: [{ archived: "asc" }, { type: "asc" }, { name: "asc" }],
    }),
    db.transaction.groupBy({ by: ["accountId"], where: { userId }, _sum: { amountCents: true } }),
  ]);
  const byAccount = new Map(sums.map((s) => [s.accountId, s._sum.amountCents ?? 0]));
  return accounts.map((a) => ({ ...a, balanceCents: a.initialBalanceCents + (byAccount.get(a.id) ?? 0) }));
}

/** Receitas e despesas do mês, sem contar transferências entre contas. */
export async function monthTotals(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const rows = await db.transaction.findMany({
    where: { userId, transferId: null, date: { gte: start, lt: end } },
    select: { amountCents: true },
  });
  let income = 0;
  let expense = 0;
  for (const r of rows) {
    if (r.amountCents >= 0) income += r.amountCents;
    else expense += -r.amountCents;
  }
  return { income, expense, result: income - expense };
}

/** Gasto líquido por categoria de despesa no mês (estornos abatem o gasto). */
export async function expensesByCategory(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const [groups, categories] = await Promise.all([
    db.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, transferId: null, date: { gte: start, lt: end }, OR: [{ category: { kind: "EXPENSE" } }, { categoryId: null, amountCents: { lt: 0 } }] },
      _sum: { amountCents: true },
    }),
    db.category.findMany({ where: { userId } }),
  ]);
  const byId = new Map(categories.map((c) => [c.id, c]));
  const spent = new Map<string, number>();
  const list = groups
    .map((g) => {
      const value = -(g._sum.amountCents ?? 0);
      const cat = g.categoryId ? byId.get(g.categoryId) : undefined;
      if (g.categoryId) spent.set(g.categoryId, value);
      return { categoryId: g.categoryId, name: cat?.name ?? "Sem categoria", color: cat?.color ?? "#cbd5e1", value };
    })
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  return { list, spent };
}

/** Receitas x despesas dos últimos N meses terminando em `month`. */
export async function monthlyHistory(userId: string, month: string, months = 6) {
  const first = shiftMonth(month, -(months - 1));
  const rows = await db.transaction.findMany({
    where: { userId, transferId: null, date: { gte: monthRange(first).start, lt: monthRange(month).end } },
    select: { date: true, amountCents: true },
  });
  const keys = Array.from({ length: months }, (_, i) => shiftMonth(first, i));
  const map = new Map(keys.map((k) => [k, { month: k, income: 0, expense: 0 }]));
  for (const r of rows) {
    const m = map.get(toMonthKey(r.date));
    if (!m) continue;
    if (r.amountCents >= 0) m.income += r.amountCents;
    else m.expense += -r.amountCents;
  }
  return keys.map((k) => map.get(k)!);
}

/**
 * Médias mensais dos `n` meses fechados antes de `month`: renda, gastos e
 * gasto por categoria de despesa. Base do simulador de economia.
 */
export async function monthlyAverages(userId: string, month: string, n = 3) {
  const start = monthRange(shiftMonth(month, -n)).start;
  const end = monthRange(month).start;
  const [rows, categories] = await Promise.all([
    db.transaction.findMany({
      where: { userId, transferId: null, date: { gte: start, lt: end } },
      select: { amountCents: true, categoryId: true, date: true },
    }),
    db.category.findMany({ where: { userId, kind: "EXPENSE" } }),
  ]);
  const monthsWithData = new Set(rows.map((r) => toMonthKey(r.date))).size || 1;
  let income = 0;
  let expense = 0;
  const byCat = new Map<string, number>();
  for (const r of rows) {
    if (r.amountCents >= 0) income += r.amountCents;
    else expense -= r.amountCents;
    if (r.categoryId && r.amountCents < 0) byCat.set(r.categoryId, (byCat.get(r.categoryId) ?? 0) - r.amountCents);
  }
  return {
    months: monthsWithData,
    incomeCents: Math.round(income / monthsWithData),
    expenseCents: Math.round(expense / monthsWithData),
    categories: categories
      .map((c) => ({ categoryId: c.id, name: c.name, color: c.color, avgCents: Math.round((byCat.get(c.id) ?? 0) / monthsWithData) }))
      .filter((c) => c.avgCents > 0)
      .sort((a, b) => b.avgCents - a.avgCents),
  };
}
