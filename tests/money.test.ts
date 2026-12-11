import { describe, expect, it } from "vitest";
import { formatMoney, parseMoney } from "@/lib/money";

describe("parseMoney", () => {
  it.each([
    ["1.234,56", 123456],
    ["-1.234,56", -123456],
    ["R$ 12,30", 1230],
    ["-R$ 12,30", -1230],
    ["1234.56", 123456],
    ["1,234.56", 123456],
    ["(45,00)", -4500],
    ["45,00-", -4500],
    ["1.234", 123400],
    ["12.5", 1250],
    ["0,01", 1],
  ])("%s → %i centavos", (input, cents) => {
    expect(parseMoney(input)).toBe(cents);
  });

  it("rejeita texto que não é valor", () => {
    expect(() => parseMoney("abc")).toThrow();
    expect(() => parseMoney("")).toThrow();
  });

  it("formata em reais", () => {
    expect(formatMoney(123456).replace(/\s/g, " ")).toBe("R$ 1.234,56");
  });
});
