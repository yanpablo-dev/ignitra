import { normalize } from "./text";

export interface Comparable {
  date: Date;
  amountCents: number;
  description: string;
  fitId?: string | null;
}

export function fingerprint(t: Comparable): string {
  return `${t.date.toISOString().slice(0, 10)}|${t.amountCents}|${normalize(t.description)}`;
}

/**
 * Marca quais lançamentos novos já existem na conta: pelo FITID do OFX quando
 * houver, senão por data + valor + descrição. Lançamentos idênticos no mesmo
 * arquivo (duas compras iguais no dia) contam separadamente.
 */
export function findDuplicates(incoming: Comparable[], existing: Comparable[]): boolean[] {
  const fitIds = new Set(existing.map((e) => e.fitId).filter(Boolean));
  const counts = new Map<string, number>();
  for (const e of existing) counts.set(fingerprint(e), (counts.get(fingerprint(e)) ?? 0) + 1);
  return incoming.map((t) => {
    if (t.fitId) return fitIds.has(t.fitId);
    const key = fingerprint(t);
    const left = counts.get(key) ?? 0;
    if (left > 0) {
      counts.set(key, left - 1);
      return true;
    }
    return false;
  });
}
