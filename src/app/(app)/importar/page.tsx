import Link from "next/link";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ImportWizard } from "@/components/ImportWizard";
import { PageHeader } from "@/components/PageHeader";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { confirmImport, previewImport, undoImport } from "../actions";

export const metadata = { title: "Importar extrato" };

export default async function ImportPage() {
  const user = await requireUser();
  const [accounts, categories, batches] = await Promise.all([
    db.financialAccount.findMany({ where: { userId: user.id, archived: false }, orderBy: { name: "asc" } }),
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    db.importBatch.findMany({ where: { userId: user.id }, include: { account: true }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);

  return (
    <>
      <PageHeader title="Importar extrato" subtitle="OFX (todos os bancos) ou CSV. As regras sugerem a categoria e os lançamentos repetidos ficam desmarcados." />
      <ImportWizard accounts={accounts} categories={categories} preview={previewImport} confirm={confirmImport} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5 text-sm">
          <h2 className="mb-2 font-semibold">Formatos aceitos</h2>
          <ul className="list-disc space-y-1 pl-5 text-slate-600">
            <li><b>OFX</b> 1.x (SGML) e 2.x (XML): o FITID evita importar o mesmo lançamento duas vezes.</li>
            <li><b>CSV</b> com separador <code>;</code>, <code>,</code> ou tab; colunas <i>Data</i>, <i>Descrição/Histórico</i> e <i>Valor</i> (ou <i>Crédito</i> e <i>Débito</i>).</li>
            <li>Datas dd/mm/aaaa ou aaaa-mm-dd; valores 1.234,56 ou 1234.56; linhas de saldo são ignoradas.</li>
          </ul>
          <p className="mt-3 text-slate-500">
            Arquivos de exemplo: <a className="text-brand-600 hover:underline" href="/exemplos/extrato-exemplo.ofx" download>OFX</a> ·{" "}
            <a className="text-brand-600 hover:underline" href="/exemplos/extrato-exemplo.csv" download>CSV</a>. Ajuste as regras em{" "}
            <Link className="text-brand-600 hover:underline" href="/categorias">Categorias e regras</Link>.
          </p>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Importações recentes</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {batches.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.fileName}</p>
                  <p className="text-xs text-slate-500">
                    {b.createdAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {b.account.name} · {b.imported} importados, {b.skipped} ignorados
                  </p>
                </div>
                <ConfirmButton action={undoImport.bind(null, b.id)} confirm={`Desfazer a importação de ${b.fileName}? Os ${b.imported} lançamentos serão apagados.`} className="btn-danger px-2 py-1 text-xs">
                  Desfazer
                </ConfirmButton>
              </li>
            ))}
            {batches.length === 0 && <li className="py-6 text-center text-slate-400">Nenhuma importação ainda.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
