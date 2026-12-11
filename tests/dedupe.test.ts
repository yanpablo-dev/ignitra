import { describe, expect, it } from "vitest";
import { findDuplicates } from "@/lib/dedupe";

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe("detecção de duplicados", () => {
  it("usa o FITID quando existe", () => {
    const existing = [{ date: d("2026-11-01"), amountCents: -100, description: "A", fitId: "X1" }];
    const incoming = [
      { date: d("2026-11-01"), amountCents: -100, description: "A", fitId: "X1" },
      { date: d("2026-11-01"), amountCents: -100, description: "A", fitId: "X2" },
    ];
    expect(findDuplicates(incoming, existing)).toEqual([true, false]);
  });

  it("sem FITID compara data, valor e descrição normalizada", () => {
    const existing = [{ date: d("2026-11-01"), amountCents: -2500, description: "Padaria  Pão" }];
    const incoming = [
      { date: d("2026-11-01"), amountCents: -2500, description: "PADARIA PAO" },
      { date: d("2026-11-02"), amountCents: -2500, description: "PADARIA PAO" },
    ];
    expect(findDuplicates(incoming, existing)).toEqual([true, false]);
  });

  it("duas compras iguais no mesmo dia: só uma é duplicada se só uma já existe", () => {
    const existing = [{ date: d("2026-11-01"), amountCents: -500, description: "Café" }];
    const incoming = [
      { date: d("2026-11-01"), amountCents: -500, description: "Café" },
      { date: d("2026-11-01"), amountCents: -500, description: "Café" },
    ];
    expect(findDuplicates(incoming, existing)).toEqual([true, false]);
  });
});
