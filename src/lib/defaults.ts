import type { Prisma } from "@/generated/prisma/client";

type Kind = "INCOME" | "EXPENSE";

export const DEFAULT_CATEGORIES: { name: string; kind: Kind; color: string }[] = [
  { name: "Salário", kind: "INCOME", color: "#16a34a" },
  { name: "Freelas", kind: "INCOME", color: "#22c55e" },
  { name: "Rendimentos", kind: "INCOME", color: "#14b8a6" },
  { name: "Outras entradas", kind: "INCOME", color: "#84cc16" },
  { name: "Moradia", kind: "EXPENSE", color: "#6366f1" },
  { name: "Mercado", kind: "EXPENSE", color: "#f59e0b" },
  { name: "Alimentação fora", kind: "EXPENSE", color: "#f97316" },
  { name: "Transporte", kind: "EXPENSE", color: "#0ea5e9" },
  { name: "Contas da casa", kind: "EXPENSE", color: "#8b5cf6" },
  { name: "Saúde", kind: "EXPENSE", color: "#ef4444" },
  { name: "Educação", kind: "EXPENSE", color: "#3b82f6" },
  { name: "Lazer", kind: "EXPENSE", color: "#ec4899" },
  { name: "Assinaturas", kind: "EXPENSE", color: "#a855f7" },
  { name: "Compras", kind: "EXPENSE", color: "#eab308" },
  { name: "Outras despesas", kind: "EXPENSE", color: "#64748b" },
];

/** Regras iniciais: [padrão, categoria, tipo de comparação]. */
export const DEFAULT_RULES: [string, string, "CONTAINS" | "STARTS_WITH" | "REGEX"][] = [
  ["salario", "Salário", "CONTAINS"],
  ["rendimento", "Rendimentos", "CONTAINS"],
  ["aluguel", "Moradia", "CONTAINS"],
  ["condominio", "Moradia", "CONTAINS"],
  ["supermercado", "Mercado", "CONTAINS"],
  ["mercado", "Mercado", "CONTAINS"],
  ["padaria", "Alimentação fora", "CONTAINS"],
  ["ifood", "Alimentação fora", "CONTAINS"],
  ["restaurante", "Alimentação fora", "CONTAINS"],
  ["^(uber|99)\\b", "Transporte", "REGEX"],
  ["posto", "Transporte", "CONTAINS"],
  ["conta de luz", "Contas da casa", "CONTAINS"],
  ["internet", "Contas da casa", "CONTAINS"],
  ["agua", "Contas da casa", "CONTAINS"],
  ["farmacia", "Saúde", "CONTAINS"],
  ["academia", "Saúde", "CONTAINS"],
  ["livraria", "Educação", "CONTAINS"],
  ["curso", "Educação", "CONTAINS"],
  ["streaming", "Assinaturas", "CONTAINS"],
  ["cinema", "Lazer", "CONTAINS"],
];

/** Cria as categorias e regras padrão de um usuário novo. */
export async function createDefaults(tx: Prisma.TransactionClient, userId: string) {
  await tx.category.createMany({ data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })) });
  const cats = await tx.category.findMany({ where: { userId } });
  const byName = new Map(cats.map((c) => [c.name, c.id]));
  await tx.categoryRule.createMany({
    data: DEFAULT_RULES.map(([pattern, cat, matchType]) => ({ userId, pattern, matchType, categoryId: byName.get(cat)! })),
  });
  return byName;
}
