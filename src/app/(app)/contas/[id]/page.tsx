import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageHeader } from "@/components/PageHeader";
import { db } from "@/lib/db";
import { centsToInput } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { deleteAccount, saveAccount } from "../../actions";

export const metadata = { title: "Editar conta" };

export default async function EditAccount({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const a = await db.financialAccount.findFirst({ where: { id, userId: user.id } });
  if (!a) notFound();
  const count = await db.transaction.count({ where: { accountId: a.id } });
  return (
    <>
      <PageHeader title={`Editar ${a.name}`}>
        <Link href="/contas" className="btn-ghost">Voltar</Link>
      </PageHeader>
      <div className="card p-5">
        <AccountForm
          action={saveAccount}
          initial={{
            id: a.id,
            name: a.name,
            institution: a.institution,
            type: a.type,
            initialBalance: (a.initialBalanceCents < 0 ? "-" : "") + centsToInput(a.initialBalanceCents),
            creditLimit: a.creditLimitCents ? centsToInput(a.creditLimitCents) : "",
            closingDay: a.closingDay,
            dueDay: a.dueDay,
            color: a.color,
          }}
        />
      </div>
      <div className="card mt-6 border-red-200 p-5">
        <h2 className="font-semibold text-red-700">Excluir conta</h2>
        <p className="mt-1 text-sm text-slate-500">Apaga a conta e os {count} lançamento(s) dela. Se só quer escondê-la, use Arquivar.</p>
        <ConfirmButton action={deleteAccount.bind(null, a.id)} confirm={`Excluir ${a.name} e ${count} lançamento(s)? Não dá para desfazer.`} className="btn mt-3 bg-red-600 text-white hover:bg-red-700">
          Excluir conta
        </ConfirmButton>
      </div>
    </>
  );
}
