/**
 * Fatura de cartão: compras até o dia de fechamento entram na fatura que vence
 * no mês corrente (ou no seguinte, se o vencimento for antes do fechamento).
 * Retorna o mês de vencimento ("2026-12") da fatura em que a compra cai.
 */
export function invoiceMonth(purchase: Date, closingDay: number, dueDay: number): string {
  let y = purchase.getUTCFullYear();
  let m = purchase.getUTCMonth(); // 0-11: mês do fechamento
  if (purchase.getUTCDate() > closingDay) m += 1;
  if (dueDay <= closingDay) m += 1; // vence no mês seguinte ao fechamento
  y += Math.floor(m / 12);
  m = m % 12;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}
