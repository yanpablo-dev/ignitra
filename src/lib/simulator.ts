export interface CategoryAverage {
  categoryId: string;
  name: string;
  color: string;
  /** Gasto médio mensal, em centavos (positivo). */
  avgCents: number;
}

export interface Projection {
  month: number;
  base: number;
  withCuts: number;
}

/** Economia mensal ao cortar `cuts[categoryId]`% do gasto médio de cada categoria. */
export function monthlySavings(categories: CategoryAverage[], cuts: Record<string, number>): number {
  return categories.reduce((s, c) => {
    const pct = Math.min(100, Math.max(0, cuts[c.categoryId] ?? 0));
    return s + Math.round((c.avgCents * pct) / 100);
  }, 0);
}

/**
 * Projeta o saldo acumulado mês a mês: começa em `startCents` e soma o
 * resultado médio do mês (renda − gastos), com e sem os cortes.
 */
export function project(startCents: number, avgResultCents: number, savingsCents: number, months = 12): Projection[] {
  return Array.from({ length: months + 1 }, (_, i) => ({
    month: i,
    base: startCents + avgResultCents * i,
    withCuts: startCents + (avgResultCents + savingsCents) * i,
  }));
}

/** Em quantos meses a meta é atingida (null se nunca, com resultado ≤ 0). */
export function monthsToGoal(startCents: number, perMonthCents: number, goalCents: number): number | null {
  if (startCents >= goalCents) return 0;
  if (perMonthCents <= 0) return null;
  return Math.ceil((goalCents - startCents) / perMonthCents);
}
