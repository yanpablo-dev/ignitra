import { parseDate } from "../dates";
import type { ParseResult, ParsedTransaction } from "./types";

/**
 * Lê OFX 1.x (SGML, sem tags de fechamento) e 2.x (XML).
 * Extrai cada <STMTTRN> com DTPOSTED, TRNAMT, FITID e MEMO/NAME.
 */
export function parseOfx(content: string): ParseResult {
  const transactions: ParsedTransaction[] = [];
  const warnings: string[] = [];
  const blocks = content.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi) ?? [];
  if (!/<OFX>/i.test(content)) throw new Error("O arquivo não parece ser um OFX");

  blocks.forEach((block, i) => {
    const tag = (name: string) => {
      const m = block.match(new RegExp(`<${name}>([^<\\r\\n]*)`, "i"));
      return m ? decodeEntities(m[1].trim()) : undefined;
    };
    const dt = tag("DTPOSTED");
    const amt = tag("TRNAMT");
    const memo = tag("MEMO");
    const name = tag("NAME");
    if (!dt || !amt) {
      warnings.push(`Lançamento ${i + 1}: sem data ou valor`);
      return;
    }
    const value = Number(amt.replace(",", "."));
    if (!Number.isFinite(value)) {
      warnings.push(`Lançamento ${i + 1}: valor inválido (${amt})`);
      return;
    }
    const description = [name, memo].filter(Boolean).filter((v, idx, arr) => arr.indexOf(v) === idx).join(" - ");
    transactions.push({
      date: parseDate(dt.slice(0, 8)),
      amountCents: Math.round(value * 100),
      description: description || "Sem descrição",
      fitId: tag("FITID") || undefined,
    });
  });

  return { transactions, warnings };
}

function decodeEntities(s: string): string {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}
