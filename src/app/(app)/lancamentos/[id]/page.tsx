import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { TransactionForm } from "@/components/TransactionForm";
import { toInputDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { centsToInput } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { saveTransaction } from "../../actions";

export const metadata = { title: "Editar lançamento" };

export default async function EditTransaction({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const t = await db.transaction.findFirst({ where: { id, userId: user.id } });
  if (!t) notFound();
  const [accounts, categories, pair] = await Promise.all([
    db.financialAccount.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    t.transferId ? db.transaction.findFirst({ where: { transferId: t.transferId, NOT: { id: t.id } } }) : null,
  ]);
  // Na transferência, a origem é a perna negativa.
  const from = pair && t.amountCents > 0 ? pair : t;
  const to = pair && t.amountCents > 0 ? t : pair;

  return (
    <>
      <PageHeader title="Editar lançamento">
        <Link href="/lancamentos" className="btn-ghost">Voltar</Link>
      </PageHeader>
      <div className="card p-5">
        <TransactionForm
          action={saveTransaction}
          accounts={accounts}
          categories={categories}
          today={toInputDate(new Date())}
          initial={{
            id: from.id,
            kind: t.transferId ? "TRANSFER" : t.amountCents < 0 ? "EXPENSE" : "INCOME",
            accountId: from.accountId,
            toAccountId: to?.accountId,
            categoryId: t.categoryId,
            date: toInputDate(t.date),
            description: t.description,
            amount: centsToInput(t.amountCents),
            notes: t.notes,
          }}
        />
      </div>
    </>
  );
}
