import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Money } from "@/components/Money";
import { PageHeader } from "@/components/PageHeader";
import { BankCard } from "@/components/BankCard";
import { formatMoney } from "@/lib/money";
import { invoiceMonth } from "@/lib/card";
import { monthLabel } from "@/lib/dates";
import { db } from "@/lib/db";
import { ACCOUNT_TYPES, accountsWithBalance } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { saveAccount, toggleArchiveAccount } from "../actions";

export const metadata = { title: "Contas e cartões" };

export default async function AccountsPage() {
  const user = await requireUser();
  const accounts = await accountsWithBalance(user.id, true);

  // Fatura atual de cada cartão: compras (sem transferências) que caem na fatura do próximo vencimento.
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  const invoices = new Map<string, { month: string; cents: number }>();
  for (const card of accounts.filter((a) => a.type === "CREDIT_CARD" && a.closingDay && a.dueDay)) {
    const month = invoiceMonth(todayUtc, card.closingDay!, card.dueDay!);
    const since = new Date(todayUtc);
    since.setUTCMonth(since.getUTCMonth() - 2);
    const purchases = await db.transaction.findMany({ where: { accountId: card.id, transferId: null, date: { gte: since } }, select: { date: true, amountCents: true } });
    const cents = purchases.filter((p) => invoiceMonth(p.date, card.closingDay!, card.dueDay!) === month).reduce((s, p) => s - p.amountCents, 0);
    invoices.set(card.id, { month, cents });
  }

  const active = accounts.filter((a) => !a.archived);
  const archived = accounts.filter((a) => a.archived);
  const net = active.reduce((s, a) => s + a.balanceCents, 0);

  return (
    <>
      <PageHeader title="Contas e cartões" subtitle="Patrimônio líquido (contas − cartões)">
        <Money cents={net} className="text-3xl font-bold" />
      </PageHeader>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {active.map((a) => {
          const inv = invoices.get(a.id);
          return (
            <div key={a.id}>
              <BankCard
                account={a}
                href={`/lancamentos?conta=${a.id}`}
                footer={inv ? <p className="sensitive mt-1 text-[10px] text-[#4a4c52]">Fatura de {monthLabel(inv.month)}: {formatMoney(inv.cents)} · vence dia {a.dueDay}</p> : undefined}
              />
              <div className="mt-2 flex items-center justify-between px-2 text-sm">
                <span className="text-slate-500">{ACCOUNT_TYPES[a.type]}</span>
                <span className="flex gap-1">
                  <Link href={`/contas/${a.id}`} className="btn-ghost px-3 py-1 text-xs">Editar</Link>
                  <ConfirmButton action={toggleArchiveAccount.bind(null, a.id)} className="btn-ghost px-3 py-1 text-xs">Arquivar</ConfirmButton>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <section className="card mt-8 p-6">
        <h2 className="mb-4 font-semibold">Nova conta ou cartão</h2>
        <AccountForm action={saveAccount} />
      </section>

      {archived.length > 0 && (
        <section className="card mt-8 p-6">
          <h2 className="mb-3 font-semibold text-slate-500">Arquivadas</h2>
          <ul className="divide-y divide-slate-100">
            {archived.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                <span>{a.name} · <Money cents={a.balanceCents} /></span>
                <ConfirmButton action={toggleArchiveAccount.bind(null, a.id)} className="btn-ghost px-2 py-1 text-xs">Reativar</ConfirmButton>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
