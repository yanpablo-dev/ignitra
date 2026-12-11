import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseCsv, splitCsvLine } from "@/lib/import/csv";

describe("parseCsv", () => {
  it("lê valor único com sinal e separador ;", () => {
    const csv = "Data;Descrição;Valor\n03/11/2026;Padaria Pão Quente;-12,50\n05/11/2026;Salário;3.500,00\n";
    const { transactions } = parseCsv(csv);
    expect(transactions.map((t) => t.amountCents)).toEqual([-1250, 350000]);
    expect(transactions[0].description).toBe("Padaria Pão Quente");
  });

  it("lê colunas separadas de crédito e débito", () => {
    const csv = "Data,Histórico,Crédito,Débito\n2026-11-03,PIX RECEBIDO,150.00,\n2026-11-04,CONTA DE LUZ,,210.35";
    const { transactions } = parseCsv(csv);
    expect(transactions.map((t) => t.amountCents)).toEqual([15000, -21035]);
  });

  it("pula linhas de saldo e cabeçalho fora da primeira linha", () => {
    const csv = "Conta corrente 12345-6\n\nData;Histórico;Valor\n01/11/2026;Saldo anterior;1.000,00\n02/11/2026;Farmácia;-30,00";
    const { transactions } = parseCsv(csv);
    expect(transactions).toHaveLength(1);
    expect(transactions[0].amountCents).toBe(-3000);
  });

  it("avisa a linha com erro sem perder as outras", () => {
    const csv = "Data;Descrição;Valor\n31/02/2026;Errada;-1,00\n01/03/2026;Certa;-2,00";
    const { transactions, warnings } = parseCsv(csv);
    expect(transactions).toHaveLength(1);
    expect(warnings[0]).toMatch(/Linha 2/);
  });

  it("respeita aspas com separador dentro", () => {
    expect(splitCsvLine('01/11/2026;"Loja; Filial ""Centro""";-5,00', ";")).toEqual(["01/11/2026", 'Loja; Filial "Centro"', "-5,00"]);
  });

  it("recusa CSV sem as colunas necessárias", () => {
    expect(() => parseCsv("a;b\n1;2")).toThrow(/colunas/);
  });

  it("lê o arquivo de exemplo", () => {
    const { transactions, warnings } = parseCsv(readFileSync("public/exemplos/extrato-exemplo.csv", "utf8"));
    expect(warnings).toEqual([]);
    expect(transactions.length).toBeGreaterThan(5);
  });
});
