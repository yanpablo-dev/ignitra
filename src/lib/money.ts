/** Converte "1.234,56", "-R$ 12,30", "1234.56" ou "(45,00)" em centavos. */
export function parseMoney(input: string | number): number {
  if (typeof input === "number") return Math.round(input * 100);
  let s = input.trim().replace(/\s|R\$/gi, "");
  if (!s) throw new Error("Valor vazio");
  let negative = false;
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
  if (s.endsWith("-")) { negative = true; s = s.slice(0, -1); }
  if (s.startsWith("-")) { negative = !negative; s = s.slice(1); }
  if (s.startsWith("+")) s = s.slice(1);
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > lastDot) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (lastDot > lastComma && lastComma !== -1) {
    s = s.replace(/,/g, "");
  } else if (lastDot !== -1 && lastComma === -1) {
    // Só pontos: "1.234" (milhar) ou "12.34" (decimal)
    const parts = s.split(".");
    if (parts.length > 2 || parts[parts.length - 1].length === 3) s = parts.join("");
  }
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error(`Valor inválido: ${input}`);
  const cents = Math.round(parseFloat(s) * 100);
  return negative ? -cents : cents;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function formatMoney(cents: number): string {
  return brl.format(cents / 100);
}

/** Valor para um <input> de formulário: 1234,56 */
export function centsToInput(cents: number): string {
  return (Math.abs(cents) / 100).toFixed(2).replace(".", ",");
}
