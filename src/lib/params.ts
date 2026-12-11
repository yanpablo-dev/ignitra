import { currentMonthKey, isMonthKey } from "./dates";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function param(sp: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const v = sp[key];
  return Array.isArray(v) ? v[0] : v;
}

export function monthParam(sp: Record<string, string | string[] | undefined>): string {
  const m = param(sp, "mes");
  return isMonthKey(m) ? m : currentMonthKey();
}
