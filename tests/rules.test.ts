import { describe, expect, it } from "vitest";
import { categorize, ruleMatches, type Rule } from "@/lib/rules";

const r = (pattern: string, categoryId: string, extra: Partial<Rule> = {}): Rule => ({
  pattern, categoryId, matchType: "CONTAINS", priority: 0, ...extra,
});

describe("regras de categorização", () => {
  it("ignora maiúsculas e acentos", () => {
    expect(ruleMatches(r("padaria", "x"), "PADARIA PÃO QUENTE")).toBe(true);
    expect(ruleMatches(r("farmácia", "x"), "FARMACIA SAO JOAO")).toBe(true);
  });

  it("suporta começa com, igual e regex", () => {
    expect(ruleMatches(r("pix", "x", { matchType: "STARTS_WITH" }), "PIX ENVIADO")).toBe(true);
    expect(ruleMatches(r("pix", "x", { matchType: "STARTS_WITH" }), "RECEBIDO PIX")).toBe(false);
    expect(ruleMatches(r("salario", "x", { matchType: "EQUALS" }), "Salário")).toBe(true);
    expect(ruleMatches(r("^uber\\s*(trip|\\*)", "x", { matchType: "REGEX" }), "UBER *TRIP 1234")).toBe(true);
    expect(ruleMatches(r("([", "x", { matchType: "REGEX" }), "qualquer")).toBe(false);
  });

  it("escolhe pela prioridade e depois pelo padrão mais específico", () => {
    const rules = [r("posto", "combustivel"), r("posto shell conveniencia", "lanche"), r("ifood", "delivery", { priority: 5 })];
    expect(categorize("POSTO SHELL CONVENIENCIA", -1000, rules)?.categoryId).toBe("lanche");
    expect(categorize("POSTO IPIRANGA", -1000, rules)?.categoryId).toBe("combustivel");
    expect(categorize("IFOOD POSTO", -1000, rules)?.categoryId).toBe("delivery");
  });

  it("respeita o tipo da categoria (entrada ou saída)", () => {
    const rules = [r("pix", "transferencia-recebida", { kind: "INCOME" }), r("pix", "transferencia-enviada", { kind: "EXPENSE" })];
    expect(categorize("PIX JOAO", 5000, rules)?.categoryId).toBe("transferencia-recebida");
    expect(categorize("PIX JOAO", -5000, rules)?.categoryId).toBe("transferencia-enviada");
  });

  it("devolve undefined quando nada casa", () => {
    expect(categorize("ALGO NOVO", -100, [r("mercado", "m")])).toBeUndefined();
  });
});
