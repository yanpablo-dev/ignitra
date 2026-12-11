"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { parseMoney } from "@/lib/money";
import { isMonthKey, parseDate } from "@/lib/dates";
import { categorize, isValidRegex, type Rule } from "@/lib/rules";
import { findDuplicates } from "@/lib/dedupe";
import { parseStatement } from "@/lib/import";
import { fail, zodMessage, type ActionState } from "@/lib/form";

const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

function refresh() {
  revalidatePath("/", "layout");
}

async function ownAccount(userId: string, id: string) {
  const acc = await db.financialAccount.findFirst({ where: { id, userId } });
  if (!acc) throw new Error("Conta não encontrada.");
  return acc;
}

async function ownCategory(userId: string, id: string | null | undefined) {
  if (!id) return null;
  const cat = await db.category.findFirst({ where: { id, userId } });
  if (!cat) throw new Error("Categoria não encontrada.");
  return cat;
}

const money = z.string().trim().min(1, "Informe o valor.").transform((v, ctx) => {
  try {
    return parseMoney(v);
  } catch {
    ctx.addIssue({ code: "custom", message: "Valor inválido." });
    return z.NEVER;
  }
});

const optionalMoney = z.string().trim().optional().transform((v, ctx) => {
  if (!v) return null;
  try {
    return parseMoney(v);
  } catch {
    ctx.addIssue({ code: "custom", message: "Valor inválido." });
    return z.NEVER;
  }
});

const date = z.string().min(1, "Informe a data.").transform((v, ctx) => {
  try {
    return parseDate(v);
  } catch {
    ctx.addIssue({ code: "custom", message: "Data inválida." });
    return z.NEVER;
  }
});

// ---------------------------------------------------------------- Lançamentos

const transactionSchema = z.object({
  id: z.string().optional(),
  kind: z.enum(["EXPENSE", "INCOME", "TRANSFER"]),
  accountId: z.string().min(1, "Escolha a conta."),
  toAccountId: z.string().optional(),
  categoryId: z.string().optional(),
  date,
  description: z.string().trim().min(1, "Informe a descrição.").max(200),
  amount: money,
  notes: z.string().trim().max(500).optional(),
});

export async function saveTransaction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = transactionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return zodMessage(parsed.error);
  const t = parsed.data;
  const value = Math.abs(t.amount);
  if (value === 0) return fail("O valor não pode ser zero.");

  try {
    await ownAccount(user.id, t.accountId);
    const existing = t.id ? await db.transaction.findFirst({ where: { id: t.id, userId: user.id } }) : null;
    if (t.id && !existing) return fail("Lançamento não encontrado.");

    if (t.kind === "TRANSFER") {
      if (!t.toAccountId || t.toAccountId === t.accountId) return fail("Escolha uma conta de destino diferente da origem.");
      await ownAccount(user.id, t.toAccountId);
      const transferId = existing?.transferId ?? randomUUID();
      const base = { userId: user.id, date: t.date, description: t.description, notes: t.notes || null, transferId, categoryId: null };
      await db.$transaction([
        db.transaction.deleteMany({ where: { userId: user.id, OR: [{ id: t.id ?? "" }, { transferId }] } }),
        db.transaction.create({ data: { ...base, accountId: t.accountId, amountCents: -value } }),
        db.transaction.create({ data: { ...base, accountId: t.toAccountId, amountCents: value } }),
      ]);
    } else {
      const cat = await ownCategory(user.id, t.categoryId);
      if (cat && cat.kind !== t.kind) return fail("A categoria não combina com o tipo do lançamento.");
      const data = {
        accountId: t.accountId,
        categoryId: cat?.id ?? null,
        date: t.date,
        description: t.description,
        notes: t.notes || null,
        amountCents: t.kind === "EXPENSE" ? -value : value,
      };
      if (existing?.transferId) {
        // Virou lançamento comum: remove a outra perna da transferência.
        await db.$transaction([
          db.transaction.deleteMany({ where: { transferId: existing.transferId, NOT: { id: existing.id } } }),
          db.transaction.update({ where: { id: existing.id }, data: { ...data, transferId: null } }),
        ]);
      } else if (existing) {
        await db.transaction.update({ where: { id: existing.id }, data });
      } else {
        await db.transaction.create({ data: { ...data, userId: user.id } });
      }
    }
  } catch (e) {
    return fail((e as Error).message);
  }
  refresh();
  return { ok: true, message: t.id ? "Lançamento atualizado." : "Lançamento criado." };
}

export async function deleteTransaction(id: string) {
  const user = await requireUser();
  const t = await db.transaction.findFirst({ where: { id, userId: user.id } });
  if (!t) return;
  await db.transaction.deleteMany({ where: t.transferId ? { userId: user.id, transferId: t.transferId } : { id: t.id } });
  refresh();
}

export async function setTransactionCategory(id: string, categoryId: string | null) {
  const user = await requireUser();
  const t = await db.transaction.findFirst({ where: { id, userId: user.id } });
  if (!t || t.transferId) return;
  const cat = await ownCategory(user.id, categoryId);
  await db.transaction.update({ where: { id }, data: { categoryId: cat?.id ?? null } });
  refresh();
}

// ---------------------------------------------------------------- Contas e cartões

const accountSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(1, "Informe o nome.").max(60),
    institution: z.string().trim().max(60).optional(),
    type: z.enum(["CHECKING", "SAVINGS", "CREDIT_CARD", "CASH", "INVESTMENT"]),
    initialBalance: optionalMoney,
    creditLimit: optionalMoney,
    closingDay: z.coerce.number().int().min(1).max(31).optional().or(z.literal("").transform(() => undefined)),
    dueDay: z.coerce.number().int().min(1).max(31).optional().or(z.literal("").transform(() => undefined)),
    color: z.string().regex(/^#[0-9a-f]{6}$/i).default("#6366f1"),
  })
  .refine((a) => a.type !== "CREDIT_CARD" || (a.closingDay && a.dueDay), {
    message: "Cartão de crédito precisa do dia de fechamento e do vencimento.",
  });

export async function saveAccount(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = accountSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return zodMessage(parsed.error);
  const a = parsed.data;
  const isCard = a.type === "CREDIT_CARD";
  const data = {
    name: a.name,
    institution: a.institution || null,
    type: a.type,
    initialBalanceCents: a.initialBalance ?? 0,
    creditLimitCents: isCard ? Math.abs(a.creditLimit ?? 0) : null,
    closingDay: isCard ? (a.closingDay ?? null) : null,
    dueDay: isCard ? (a.dueDay ?? null) : null,
    color: a.color,
  };
  if (a.id) {
    await ownAccount(user.id, a.id);
    await db.financialAccount.update({ where: { id: a.id }, data });
  } else {
    await db.financialAccount.create({ data: { ...data, userId: user.id } });
  }
  refresh();
  if (a.id) redirect("/contas");
  return { ok: true, message: "Conta criada." };
}

export async function toggleArchiveAccount(id: string) {
  const user = await requireUser();
  const acc = await ownAccount(user.id, id);
  await db.financialAccount.update({ where: { id }, data: { archived: !acc.archived } });
  refresh();
}

export async function deleteAccount(id: string) {
  const user = await requireUser();
  await ownAccount(user.id, id);
  // Apaga também a outra perna das transferências que envolvem esta conta.
  const transfers = await db.transaction.findMany({ where: { accountId: id, transferId: { not: null } }, select: { transferId: true } });
  await db.$transaction([
    db.transaction.deleteMany({ where: { userId: user.id, transferId: { in: transfers.map((t) => t.transferId!) } } }),
    db.financialAccount.delete({ where: { id } }),
  ]);
  refresh();
  redirect("/contas");
}

// ---------------------------------------------------------------- Categorias e regras

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Informe o nome.").max(40),
  kind: z.enum(["INCOME", "EXPENSE"]),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Cor inválida."),
});

export async function saveCategory(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = categorySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return zodMessage(parsed.error);
  const c = parsed.data;
  const clash = await db.category.findFirst({ where: { userId: user.id, name: c.name, kind: c.kind, NOT: { id: c.id ?? "" } } });
  if (clash) return fail("Já existe uma categoria com esse nome.");
  if (c.id) {
    const cat = await ownCategory(user.id, c.id);
    if (cat!.kind !== c.kind && (await db.transaction.count({ where: { categoryId: c.id } })) > 0) {
      return fail("Não dá para mudar o tipo de uma categoria que já tem lançamentos.");
    }
    await db.category.update({ where: { id: c.id }, data: { name: c.name, kind: c.kind, color: c.color } });
  } else {
    await db.category.create({ data: { userId: user.id, name: c.name, kind: c.kind, color: c.color } });
  }
  refresh();
  return { ok: true, message: c.id ? "Categoria atualizada." : "Categoria criada." };
}

export async function deleteCategory(id: string) {
  const user = await requireUser();
  await ownCategory(user.id, id);
  await db.category.delete({ where: { id } });
  refresh();
}

const ruleSchema = z.object({
  pattern: z.string().trim().min(2, "O padrão precisa de ao menos 2 caracteres.").max(100),
  matchType: z.enum(["CONTAINS", "STARTS_WITH", "EQUALS", "REGEX"]),
  categoryId: z.string().min(1, "Escolha a categoria."),
  priority: z.coerce.number().int().min(-100).max(100).default(0),
});

export async function saveRule(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = ruleSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return zodMessage(parsed.error);
  const r = parsed.data;
  if (r.matchType === "REGEX" && !isValidRegex(r.pattern)) return fail("Expressão regular inválida.");
  try {
    await ownCategory(user.id, r.categoryId);
  } catch (e) {
    return fail((e as Error).message);
  }
  await db.categoryRule.create({ data: { ...r, userId: user.id } });
  refresh();
  return { ok: true, message: "Regra criada." };
}

export async function deleteRule(id: string) {
  const user = await requireUser();
  await db.categoryRule.deleteMany({ where: { id, userId: user.id } });
  refresh();
}

async function loadRules(userId: string): Promise<Rule[]> {
  const rules = await db.categoryRule.findMany({ where: { userId }, include: { category: true } });
  return rules.map((r) => ({ id: r.id, pattern: r.pattern, matchType: r.matchType, categoryId: r.categoryId, priority: r.priority, kind: r.category.kind }));
}

/** Aplica as regras aos lançamentos que ainda estão sem categoria. */
export async function applyRules(): Promise<ActionState> {
  const user = await requireUser();
  const rules = await loadRules(user.id);
  const pending = await db.transaction.findMany({ where: { userId: user.id, categoryId: null, transferId: null } });
  let n = 0;
  for (const t of pending) {
    const rule = categorize(t.description, t.amountCents, rules);
    if (rule) {
      await db.transaction.update({ where: { id: t.id }, data: { categoryId: rule.categoryId } });
      n++;
    }
  }
  refresh();
  return { ok: true, message: n ? `${n} lançamento(s) categorizado(s).` : "Nenhum lançamento sem categoria casou com as regras." };
}

// ---------------------------------------------------------------- Orçamento

export async function saveBudgets(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const month = String(form.get("month"));
  if (!isMonthKey(month)) return fail("Mês inválido.");
  const categories = await db.category.findMany({ where: { userId: user.id, kind: "EXPENSE" } });
  const ops = [];
  for (const c of categories) {
    const raw = String(form.get(`budget_${c.id}`) ?? "").trim();
    const key = { userId_categoryId_month: { userId: user.id, categoryId: c.id, month } };
    if (!raw || raw === "0" || raw === "0,00") {
      ops.push(db.budget.deleteMany({ where: { userId: user.id, categoryId: c.id, month } }));
      continue;
    }
    let cents: number;
    try {
      cents = Math.abs(parseMoney(raw));
    } catch {
      return fail(`Valor inválido em ${c.name}.`);
    }
    ops.push(db.budget.upsert({ where: key, create: { userId: user.id, categoryId: c.id, month, amountCents: cents }, update: { amountCents: cents } }));
  }
  await db.$transaction(ops);
  refresh();
  return { ok: true, message: "Orçamento salvo." };
}

export async function copyBudgets(fromMonth: string, toMonth: string): Promise<ActionState> {
  const user = await requireUser();
  if (!isMonthKey(fromMonth) || !isMonthKey(toMonth)) return fail("Mês inválido.");
  const source = await db.budget.findMany({ where: { userId: user.id, month: fromMonth } });
  if (!source.length) return fail("O mês anterior não tem orçamento para copiar.");
  await db.$transaction(
    source.map((b) =>
      db.budget.upsert({
        where: { userId_categoryId_month: { userId: user.id, categoryId: b.categoryId, month: toMonth } },
        create: { userId: user.id, categoryId: b.categoryId, month: toMonth, amountCents: b.amountCents },
        update: { amountCents: b.amountCents },
      }),
    ),
  );
  refresh();
  return { ok: true, message: `${source.length} categoria(s) copiada(s).` };
}

// ---------------------------------------------------------------- Importação de extrato

export interface PreviewRow {
  date: string;
  description: string;
  amountCents: number;
  fitId?: string;
  categoryId: string | null;
  ruleId?: string;
  duplicate: boolean;
}

export type PreviewState =
  | { error?: string; preview?: { accountId: string; fileName: string; format: string; rows: PreviewRow[]; warnings: string[] } }
  | undefined;

export async function previewImport(_: PreviewState, form: FormData): Promise<PreviewState> {
  const user = await requireUser();
  const accountId = String(form.get("accountId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha um arquivo OFX ou CSV." };
  if (file.size > MAX_IMPORT_BYTES) return { error: "Arquivo grande demais (máximo 2 MB)." };
  try {
    await ownAccount(user.id, accountId);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  // Bancos brasileiros ainda exportam em Latin-1; se o UTF-8 vier com caracteres inválidos, relê.
  let content = buffer.toString("utf8");
  if (content.includes("�")) content = buffer.toString("latin1");

  let parsed;
  try {
    parsed = parseStatement(file.name, content);
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!parsed.transactions.length) return { error: "Nenhum lançamento encontrado no arquivo." };

  const dates = parsed.transactions.map((t) => t.date.getTime());
  const [rules, existing] = await Promise.all([
    loadRules(user.id),
    db.transaction.findMany({
      where: { accountId, date: { gte: new Date(Math.min(...dates)), lte: new Date(Math.max(...dates)) } },
      select: { date: true, amountCents: true, description: true, fitId: true },
    }),
  ]);
  const dup = findDuplicates(parsed.transactions, existing);
  const rows: PreviewRow[] = parsed.transactions.map((t, i) => {
    const rule = categorize(t.description, t.amountCents, rules);
    return {
      date: t.date.toISOString().slice(0, 10),
      description: t.description,
      amountCents: t.amountCents,
      fitId: t.fitId,
      categoryId: rule?.categoryId ?? null,
      ruleId: rule?.id,
      duplicate: dup[i],
    };
  });
  return { preview: { accountId, fileName: file.name, format: parsed.format, rows, warnings: parsed.warnings } };
}

const confirmSchema = z.object({
  accountId: z.string(),
  fileName: z.string().max(200),
  format: z.enum(["OFX", "CSV"]),
  rows: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        description: z.string().min(1).max(200),
        amountCents: z.number().int(),
        fitId: z.string().max(100).optional(),
        categoryId: z.string().nullable(),
        include: z.boolean(),
      }),
    )
    .max(5000),
});

export async function confirmImport(payload: z.input<typeof confirmSchema>): Promise<ActionState> {
  const user = await requireUser();
  const parsed = confirmSchema.safeParse(payload);
  if (!parsed.success) return fail("Dados da importação inválidos.");
  const { accountId, fileName, format, rows } = parsed.data;
  try {
    await ownAccount(user.id, accountId);
  } catch (e) {
    return fail((e as Error).message);
  }
  const categories = await db.category.findMany({ where: { userId: user.id }, select: { id: true } });
  const valid = new Set(categories.map((c) => c.id));
  const chosen = rows.filter((r) => r.include);
  if (!chosen.length) return fail("Nenhum lançamento selecionado.");

  const batch = await db.$transaction(async (tx) => {
    const b = await tx.importBatch.create({
      data: { userId: user.id, accountId, fileName, format, imported: chosen.length, skipped: rows.length - chosen.length },
    });
    await tx.transaction.createMany({
      data: chosen.map((r) => ({
        userId: user.id,
        accountId,
        importId: b.id,
        date: new Date(`${r.date}T00:00:00Z`),
        description: r.description,
        amountCents: r.amountCents,
        fitId: r.fitId ?? null,
        categoryId: r.categoryId && valid.has(r.categoryId) ? r.categoryId : null,
      })),
    });
    return b;
  });
  refresh();
  return { ok: true, message: `${chosen.length} lançamento(s) importado(s) de ${batch.fileName}.` };
}

export async function undoImport(id: string) {
  const user = await requireUser();
  const batch = await db.importBatch.findFirst({ where: { id, userId: user.id } });
  if (!batch) return;
  await db.$transaction([db.transaction.deleteMany({ where: { importId: id, userId: user.id } }), db.importBatch.delete({ where: { id } })]);
  refresh();
}
