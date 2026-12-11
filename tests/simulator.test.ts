import { describe, expect, it } from "vitest";
import { monthlySavings, monthsToGoal, project } from "@/lib/simulator";

const cats = [
  { categoryId: "a", name: "Mercado", color: "#000", avgCents: 100000 },
  { categoryId: "b", name: "Lazer", color: "#000", avgCents: 30000 },
];

describe("simulador de economia", () => {
  it("soma o corte percentual de cada categoria", () => {
    expect(monthlySavings(cats, { a: 10, b: 50 })).toBe(10000 + 15000);
    expect(monthlySavings(cats, {})).toBe(0);
  });

  it("limita o corte entre 0% e 100%", () => {
    expect(monthlySavings(cats, { a: 150, b: -20 })).toBe(100000);
  });

  it("projeta o saldo com e sem os cortes", () => {
    const p = project(500000, 200000, 25000, 3);
    expect(p).toHaveLength(4);
    expect(p[0]).toEqual({ month: 0, base: 500000, withCuts: 500000 });
    expect(p[3]).toEqual({ month: 3, base: 1100000, withCuts: 1175000 });
  });

  it("calcula em quantos meses chega na meta", () => {
    expect(monthsToGoal(0, 100000, 250000)).toBe(3);
    expect(monthsToGoal(300000, 100000, 250000)).toBe(0);
    expect(monthsToGoal(0, -500, 250000)).toBeNull();
  });
});
