import { normalize } from "./text";

export type MatchType = "CONTAINS" | "STARTS_WITH" | "EQUALS" | "REGEX";

export interface Rule {
  id?: string;
  pattern: string;
  matchType: MatchType;
  categoryId: string;
  priority: number;
  /** Se informado, a regra só vale para lançamentos desse tipo. */
  kind?: "INCOME" | "EXPENSE";
}

export function ruleMatches(rule: Rule, description: string): boolean {
  const text = normalize(description);
  const pattern = normalize(rule.pattern);
  if (!pattern) return false;
  switch (rule.matchType) {
    case "CONTAINS":
      return text.includes(pattern);
    case "STARTS_WITH":
      return text.startsWith(pattern);
    case "EQUALS":
      return text === pattern;
    case "REGEX":
      try {
        return new RegExp(rule.pattern, "i").test(normalize(description)) || new RegExp(rule.pattern, "i").test(description);
      } catch {
        return false;
      }
  }
}

/**
 * Devolve a primeira regra que casa, por prioridade (maior primeiro) e,
 * no empate, pelo padrão mais longo (mais específico).
 */
export function categorize(description: string, amountCents: number, rules: Rule[]): Rule | undefined {
  const kind = amountCents >= 0 ? "INCOME" : "EXPENSE";
  return [...rules]
    .sort((a, b) => b.priority - a.priority || b.pattern.length - a.pattern.length)
    .find((r) => (!r.kind || r.kind === kind) && ruleMatches(r, description));
}

export function isValidRegex(pattern: string): boolean {
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}
