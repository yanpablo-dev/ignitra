export type BudgetStatus = "ok" | "alerta" | "estourado";

export interface BudgetLine {
  categoryId: string;
  name: string;
  color: string;
  budgetCents: number;
  spentCents: number;
  remainingCents: number;
  percent: number;
  status: BudgetStatus;
}

/** Alerta a partir de 80% do orçamento; estourado acima de 100%. */
export function budgetStatus(spentCents: number, budgetCents: number): BudgetStatus {
  if (budgetCents <= 0) return spentCents > 0 ? "estourado" : "ok";
  const ratio = spentCents / budgetCents;
  if (ratio > 1) return "estourado";
  if (ratio >= 0.8) return "alerta";
  return "ok";
}

export function buildBudgetLines(
  budgets: { categoryId: string; amountCents: number }[],
  categories: { id: string; name: string; color: string }[],
  spentByCategory: Map<string, number>,
): BudgetLine[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  return budgets
    .filter((b) => byId.has(b.categoryId))
    .map((b) => {
      const cat = byId.get(b.categoryId)!;
      const spent = spentByCategory.get(b.categoryId) ?? 0;
      return {
        categoryId: b.categoryId,
        name: cat.name,
        color: cat.color,
        budgetCents: b.amountCents,
        spentCents: spent,
        remainingCents: b.amountCents - spent,
        percent: b.amountCents > 0 ? Math.round((spent / b.amountCents) * 100) : 0,
        status: budgetStatus(spent, b.amountCents),
      };
    })
    .sort((a, b) => b.percent - a.percent);
}

export function totals(lines: BudgetLine[]) {
  const budget = lines.reduce((s, l) => s + l.budgetCents, 0);
  const spent = lines.reduce((s, l) => s + l.spentCents, 0);
  return { budget, spent, remaining: budget - spent, percent: budget ? Math.round((spent / budget) * 100) : 0 };
}
