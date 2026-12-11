import Link from "next/link";
import { CategorySelect } from "@/components/CategorySelect";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Money } from "@/components/Money";
import { MonthPicker } from "@/components/MonthPicker";
import { PageHeader } from "@/components/PageHeader";
import { TransactionForm } from "@/components/TransactionForm";
import { formatDate, monthRange, toInputDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { monthParam, param, type SearchParams } from "@/lib/params";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";
import { deleteTransaction, saveTransaction, setTransactionCategory } from "../actions";

export const metadata = { title: "Lançamentos" };

export default async function TransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const month = monthParam(sp);
  const conta = param(sp, "conta");
  const categoria = param(sp, "categoria");
  const tipo = param(sp, "tipo");
  const q = param(sp, "q")?.trim();
  const novo = param(sp, "novo");
  const { start, end } = monthRange(month);

  const where: Prisma.TransactionWhereInput = { userId: user.id, date: { gte: start, lt: end } };
  if (conta) where.accountId = conta;
  if (categoria === "nenhuma") {
    where.categoryId = null;
    where.transferId = null;
    delete where.date; // pendências de todos os meses
  } else if (categoria) where.categoryId = categoria;
  if (tipo === "receitas") Object.assign(where, { amountCents: { gt: 0 }, transferId: null });
  if (tipo === "despesas") Object.assign(where, { amountCents: { lt: 0 }, transferId: null });
  if (tipo === "transferencias") where.transferId = { not: null };
  if (q) where.description = { contains: q, mode: "insensitive" };

  const [accounts, categories, transactions] = await Promise.all([
    db.financialAccount.findMany({ where: { userId: user.id, archived: false }, orderBy: { name: "asc" } }),
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    db.transaction.findMany({ where, orderBy: [{ date: "desc" }, { createdAt: "desc" }], include: { account: true }, take: 500 }),
  ]);
  const income = transactions.filter((t) => !t.transferId && t.amountCents > 0).reduce((s, t) => s + t.amountCents, 0);
  const expense = transactions.filter((t) => !t.transferId && t.amountCents < 0).reduce((s, t) => s + t.amountCents, 0);

  return (
    <>
      <PageHeader title="Extrato" subtitle={categoria === "nenhuma" ? "Sem categoria (todos os meses)" : undefined}>
        <MonthPicker month={month} />
      </PageHeader>

      <details className="card mb-6 p-6" open={!!novo || transactions.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Novo lançamento</summary>
        <div className="mt-4">
          {accounts.length ? (
            <TransactionForm action={saveTransaction} accounts={accounts} categories={categories} today={toInputDate(new Date())} defaultKind={novo === "transferencia" ? "TRANSFER" : "EXPENSE"} />
          ) : (
            <p className="text-sm text-slate-500">Cadastre uma conta primeiro em <Link href="/contas" className="text-brand-600">Contas e cartões</Link>.</p>
          )}
        </div>
      </details>

      <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input type="hidden" name="mes" value={month} />
        <input className="input lg:col-span-2" name="q" defaultValue={q} placeholder="Buscar pela descrição" />
        <select className="input" name="conta" defaultValue={conta ?? ""}>
          <option value="">Todas as contas</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="input" name="categoria" defaultValue={categoria ?? ""}>
          <option value="">Todas as categorias</option>
          <option value="nenhuma">Sem categoria</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex gap-2">
          <select className="input" name="tipo" defaultValue={tipo ?? ""}>
            <option value="">Tudo</option>
            <option value="receitas">Receitas</option>
            <option value="despesas">Despesas</option>
            <option value="transferencias">Transferências</option>
          </select>
          <button className="btn-ghost">Filtrar</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">Data</th>
              <th className="th">Descrição</th>
              <th className="th">Conta</th>
              <th className="th">Categoria</th>
              <th className="th text-right">Valor</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="td whitespace-nowrap text-slate-500">{formatDate(t.date)}</td>
                <td className="td">
                  <span className="font-medium">{t.description}</span>
                  {t.importId && <span className="badge ml-2 bg-slate-100 text-slate-500">importado</span>}
                </td>
                <td className="td whitespace-nowrap">
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: t.account.color }} />
                  {t.account.name}
                </td>
                <td className="td">
                  {t.transferId ? (
                    <span className="badge bg-brand-50 text-brand-700">Transferência</span>
                  ) : (
                    <CategorySelect
                      value={t.categoryId}
                      options={categories.filter((c) => (t.amountCents >= 0 ? c.kind === "INCOME" : c.kind === "EXPENSE"))}
                      onChange={setTransactionCategory.bind(null, t.id)}
                    />
                  )}
                </td>
                <td className="td text-right font-medium"><Money cents={t.amountCents} colored={!t.transferId} /></td>
                <td className="td whitespace-nowrap text-right">
                  <Link href={`/lancamentos/${t.id}`} className="btn-ghost px-2 py-1 text-xs">Editar</Link>
                  <ConfirmButton action={deleteTransaction.bind(null, t.id)} confirm={t.transferId ? "Excluir a transferência (as duas contas)?" : "Excluir este lançamento?"} className="btn-danger px-2 py-1 text-xs">
                    Excluir
                  </ConfirmButton>
                </td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr><td colSpan={6} className="td py-12 text-center text-slate-400">Nenhum lançamento encontrado.</td></tr>
            )}
          </tbody>
          {transactions.length > 0 && (
            <tfoot className="border-t border-slate-200 bg-slate-50 text-sm">
              <tr>
                <td className="td" colSpan={4}>{transactions.length} lançamento(s) · receitas <Money cents={income} /> · despesas <Money cents={-expense} /></td>
                <td className="td text-right font-semibold"><Money cents={income + expense} colored /></td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
