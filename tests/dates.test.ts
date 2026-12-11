import { describe, expect, it } from "vitest";
import { monthLabel, monthRange, parseDate, shiftMonth } from "@/lib/dates";

describe("datas", () => {
  it("lê os formatos dos bancos", () => {
    expect(parseDate("31/12/2026").toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(parseDate("05/01/26").toISOString()).toBe("2026-01-05T00:00:00.000Z");
    expect(parseDate("2026-02-28").toISOString()).toBe("2026-02-28T00:00:00.000Z");
    expect(parseDate("20261130120000[-3:BRT]").toISOString()).toBe("2026-11-30T00:00:00.000Z");
  });

  it("recusa data que não existe", () => {
    expect(() => parseDate("31/02/2026")).toThrow();
  });

  it("navega entre meses passando a virada do ano", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    const { start, end } = monthRange("2026-12");
    expect(start.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(monthLabel("2026-03")).toBe("mar/26");
  });
});
