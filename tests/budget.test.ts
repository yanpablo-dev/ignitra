import { describe, expect, it } from "vitest";
import { budgetStatus, buildBudgetLines, totals } from "@/lib/budget";
import { invoiceMonth } from "@/lib/card";

describe("orçamento", () => {
  it("classifica ok, alerta (80%) e estourado", () => {
    expect(budgetStatus(7900, 10000)).toBe("ok");
    expect(budgetStatus(8000, 10000)).toBe("alerta");
    expect(budgetStatus(10000, 10000)).toBe("alerta");
    expect(budgetStatus(10001, 10000)).toBe("estourado");
    expect(budgetStatus(1, 0)).toBe("estourado");
  });

  it("monta as linhas ordenadas pelo percentual gasto", () => {
    const lines = buildBudgetLines(
      [{ categoryId: "a", amountCents: 10000 }, { categoryId: "b", amountCents: 20000 }, { categoryId: "sumiu", amountCents: 1 }],
      [{ id: "a", name: "Mercado", color: "#f00" }, { id: "b", name: "Lazer", color: "#0f0" }],
      new Map([["a", 5000], ["b", 25000]]),
    );
    expect(lines.map((l) => l.name)).toEqual(["Lazer", "Mercado"]);
    expect(lines[0]).toMatchObject({ percent: 125, remainingCents: -5000, status: "estourado" });
    expect(totals(lines)).toEqual({ budget: 30000, spent: 30000, remaining: 0, percent: 100 });
  });
});

describe("fatura do cartão", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  it("compra até o fechamento cai na fatura do mês do vencimento", () => {
    // fecha dia 3, vence dia 10 do mesmo mês
    expect(invoiceMonth(d("2026-12-02"), 3, 10)).toBe("2026-12");
    expect(invoiceMonth(d("2026-12-04"), 3, 10)).toBe("2027-01");
  });
  it("vencimento antes do fechamento joga para o mês seguinte", () => {
    // fecha dia 25, vence dia 5 do mês seguinte
    expect(invoiceMonth(d("2026-11-20"), 25, 5)).toBe("2026-12");
    expect(invoiceMonth(d("2026-11-26"), 25, 5)).toBe("2027-01");
  });
});
