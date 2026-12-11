import { parseDate } from "../dates";
import { parseMoney } from "../money";
import { normalize } from "../text";
import type { ParseResult, ParsedTransaction } from "./types";

/** Divide uma linha CSV respeitando aspas ("a;b" fica inteiro e "" vira "). */
export function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function detectSeparator(header: string): string {
  const counts = [";", ",", "\t"].map((s) => [s, splitCsvLine(header, s).length] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][0];
}

const COLS = {
  date: ["data", "date", "data lancamento", "data do lancamento", "dt lancamento", "data movimento"],
  description: ["descricao", "historico", "description", "lancamento", "memo", "estabelecimento", "titulo", "detalhes"],
  amount: ["valor", "amount", "valor (r$)", "valor r$", "quantia"],
  credit: ["credito", "entrada", "credito (r$)"],
  debit: ["debito", "saida", "debito (r$)"],
};

function findCol(headers: string[], names: string[]): number {
  return headers.findIndex((h) => names.includes(h));
}

/**
 * Lê extratos CSV de bancos brasileiros: separador ; , ou tab, datas dd/mm/aaaa
 * ou aaaa-mm-dd, valor único com sinal ou colunas separadas de crédito e débito.
 */
export function parseCsv(content: string): ParseResult {
  const lines = content.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) throw new Error("O CSV precisa de um cabeçalho e ao menos uma linha");

  // O cabeçalho pode não ser a primeira linha (alguns bancos põem o nome da conta antes).
  let headerIdx = -1;
  let sep = ";";
  let headers: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const s = detectSeparator(lines[i]);
    const h = splitCsvLine(lines[i], s).map(normalize);
    if (findCol(h, COLS.date) !== -1 && findCol(h, COLS.description) !== -1) {
      headerIdx = i; sep = s; headers = h;
      break;
    }
  }
  if (headerIdx === -1) throw new Error("Não achei as colunas de data e descrição no cabeçalho do CSV");

  const iDate = findCol(headers, COLS.date);
  const iDesc = findCol(headers, COLS.description);
  const iAmount = findCol(headers, COLS.amount);
  const iCredit = findCol(headers, COLS.credit);
  const iDebit = findCol(headers, COLS.debit);
  if (iAmount === -1 && iCredit === -1 && iDebit === -1) throw new Error("Não achei a coluna de valor (ou de crédito/débito)");

  const transactions: ParsedTransaction[] = [];
  const warnings: string[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], sep);
    const lineNo = i + 1;
    try {
      const rawDate = cols[iDate] ?? "";
      if (!rawDate) continue;
      const description = cols[iDesc] || "Sem descrição";
      if (/^saldo\b/i.test(normalize(description))) continue; // linhas de saldo não são lançamentos
      let amountCents: number;
      if (iAmount !== -1 && cols[iAmount]) {
        amountCents = parseMoney(cols[iAmount]);
      } else {
        const credit = iCredit !== -1 && cols[iCredit] ? Math.abs(parseMoney(cols[iCredit])) : 0;
        const debit = iDebit !== -1 && cols[iDebit] ? Math.abs(parseMoney(cols[iDebit])) : 0;
        amountCents = credit - debit;
      }
      if (amountCents === 0) continue;
      transactions.push({ date: parseDate(rawDate), description, amountCents });
    } catch (e) {
      warnings.push(`Linha ${lineNo}: ${(e as Error).message}`);
    }
  }
  return { transactions, warnings };
}
