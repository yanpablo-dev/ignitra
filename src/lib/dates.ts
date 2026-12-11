/** Mês no formato "2026-12". Tudo em UTC, porque as datas do banco são @db.Date. */
export function toMonthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function currentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function isMonthKey(s: string | undefined | null): s is string {
  return !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

export function monthRange(month: string): { start: Date; end: Date } {
  const [y, m] = month.split("-").map(Number);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return toMonthKey(d);
}

const nomes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export function monthLabel(month: string, long = false): string {
  const [y, m] = month.split("-").map(Number);
  if (long) {
    const full = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
    return full.charAt(0).toUpperCase() + full.slice(1);
  }
  return `${nomes[m - 1]}/${String(y).slice(2)}`;
}

/** Aceita "31/12/2026", "31/12/26", "2026-12-31" e "20261231". */
export function parseDate(input: string): Date {
  const s = input.trim();
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    return utc(y, Number(m[2]), Number(m[1]), input);
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return utc(Number(m[1]), Number(m[2]), Number(m[3]), input);
  m = s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (m) return utc(Number(m[1]), Number(m[2]), Number(m[3]), input);
  throw new Error(`Data inválida: ${input}`);
}

function utc(y: number, mo: number, d: number, raw: string): Date {
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) throw new Error(`Data inválida: ${raw}`);
  return date;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

export function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
