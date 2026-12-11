import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseOfx } from "@/lib/import/ofx";
import { detectFormat } from "@/lib/import";

const sgml = `OFXHEADER:100
DATA:OFXSGML
VERSION:102

<OFX>
<BANKMSGSRSV1><STMTTRNRS><STMTRS>
<BANKTRANLIST>
<DTSTART>20261101
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261103120000[-3:BRT]
<TRNAMT>-89.90
<FITID>A001
<MEMO>SUPERMERCADO BOM PRECO
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261105
<TRNAMT>3500.00
<FITID>A002
<NAME>SALARIO
<MEMO>EMPRESA FICTICIA &amp; CIA
</BANKTRANLIST>
</STMTRS></STMTTRNRS></BANKMSGSRSV1>
</OFX>`;

describe("parseOfx", () => {
  it("lê OFX 1.x (SGML, sem tags de fechamento)", () => {
    const { transactions, warnings } = parseOfx(sgml);
    expect(warnings).toEqual([]);
    expect(transactions).toHaveLength(2);
    expect(transactions[0]).toMatchObject({ amountCents: -8990, fitId: "A001", description: "SUPERMERCADO BOM PRECO" });
    expect(transactions[0].date.toISOString().slice(0, 10)).toBe("2026-11-03");
    expect(transactions[1].description).toBe("SALARIO - EMPRESA FICTICIA & CIA");
  });

  it("lê OFX 2.x (XML) do arquivo de exemplo", () => {
    const xml = readFileSync("public/exemplos/extrato-exemplo.ofx", "utf8");
    const { transactions } = parseOfx(xml);
    expect(transactions.length).toBeGreaterThan(5);
    expect(transactions.every((t) => t.fitId)).toBe(true);
  });

  it("rejeita arquivo que não é OFX", () => {
    expect(() => parseOfx("data;valor")).toThrow(/OFX/);
  });

  it("detecta o formato pelo nome ou conteúdo", () => {
    expect(detectFormat("extrato.ofx", "")).toBe("OFX");
    expect(detectFormat("arquivo.txt", "<OFX>")).toBe("OFX");
    expect(detectFormat("extrato.csv", "Data;Valor")).toBe("CSV");
  });
});
