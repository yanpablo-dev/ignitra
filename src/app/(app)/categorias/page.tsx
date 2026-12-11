import { ActionForm } from "@/components/ActionForm";
import { ApplyRulesButton } from "@/components/ApplyRulesButton";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/SubmitButton";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { applyRules, deleteCategory, deleteRule, saveCategory, saveRule } from "../actions";

export const metadata = { title: "Categorias e regras" };

const MATCH = { CONTAINS: "contém", STARTS_WITH: "começa com", EQUALS: "é igual a", REGEX: "regex" } as const;

export default async function CategoriesPage() {
  const user = await requireUser();
  const [categories, counts, rules] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    db.transaction.groupBy({ by: ["categoryId"], where: { userId: user.id }, _count: true }),
    db.categoryRule.findMany({ where: { userId: user.id }, include: { category: true }, orderBy: [{ priority: "desc" }, { pattern: "asc" }] }),
  ]);
  const used = new Map(counts.map((c) => [c.categoryId, c._count]));

  return (
    <>
      <PageHeader title="Categorias e regras" subtitle="As regras categorizam sozinhas os lançamentos importados do extrato." />

      <div className="grid gap-6 lg:grid-cols-2">
        {(["EXPENSE", "INCOME"] as const).map((kind) => (
          <section key={kind} className="card p-5">
            <h2 className="mb-3 font-semibold">{kind === "EXPENSE" ? "Despesas" : "Receitas"}</h2>
            <ul className="divide-y divide-slate-100">
              {categories.filter((c) => c.kind === kind).map((c) => (
                <li key={c.id} className="py-1.5">
                  <ActionForm action={saveCategory} resetOnSuccess={false} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="kind" value={c.kind} />
                    <input type="color" name="color" defaultValue={c.color} className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0" />
                    <input name="name" defaultValue={c.name} className="flex-1 rounded-md border border-transparent px-2 py-1 text-sm hover:border-slate-200 focus:border-brand-500 focus:outline-none" />
                    <span className="text-xs text-slate-400">{used.get(c.id) ?? 0} lanç.</span>
                    <SubmitButton className="btn-ghost px-2 py-1 text-xs">Salvar</SubmitButton>
                    <ConfirmButton action={deleteCategory.bind(null, c.id)} confirm={`Excluir "${c.name}"? Os lançamentos ficam sem categoria.`} className="btn-danger px-2 py-1 text-xs">
                      ✕
                    </ConfirmButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
            <ActionForm action={saveCategory} className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
              <input type="hidden" name="kind" value={kind} />
              <input type="color" name="color" defaultValue={kind === "EXPENSE" ? "#f97316" : "#16a34a"} className="h-[38px] w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
              <input className="input" name="name" required maxLength={40} placeholder="Nova categoria" />
              <SubmitButton>Adicionar</SubmitButton>
            </ActionForm>
          </section>
        ))}
      </div>

      <section className="card mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Regras de categorização</h2>
            <p className="text-sm text-slate-500">Sem diferença entre maiúsculas e acentos. Vale a de maior prioridade; no empate, o padrão mais longo.</p>
          </div>
          <ApplyRulesButton action={applyRules} />
        </div>

        <ActionForm action={saveRule} className="mb-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label">Quando a descrição</label>
            <select className="input" name="matchType" defaultValue="CONTAINS">
              {Object.entries(MATCH).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Texto</label>
            <input className="input" name="pattern" required placeholder="ex.: ifood" />
          </div>
          <div>
            <label className="label">Categoria</label>
            <select className="input" name="categoryId" required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.kind === "EXPENSE" ? "despesa" : "receita"})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Prioridade</label>
            <input className="input" name="priority" type="number" defaultValue={0} min={-100} max={100} />
          </div>
          <div className="flex items-end"><SubmitButton className="btn-primary w-full">Criar regra</SubmitButton></div>
        </ActionForm>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200">
              <tr><th className="th">Quando a descrição</th><th className="th">Categoria</th><th className="th">Prioridade</th><th className="th" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((r) => (
                <tr key={r.id}>
                  <td className="td"><span className="text-slate-500">{MATCH[r.matchType]}</span> <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{r.pattern}</code></td>
                  <td className="td"><span className="badge" style={{ background: `${r.category.color}22`, color: r.category.color }}>{r.category.name}</span></td>
                  <td className="td text-slate-500">{r.priority}</td>
                  <td className="td text-right"><ConfirmButton action={deleteRule.bind(null, r.id)} className="btn-danger px-2 py-1 text-xs">Excluir</ConfirmButton></td>
                </tr>
              ))}
              {rules.length === 0 && <tr><td colSpan={4} className="td py-8 text-center text-slate-400">Nenhuma regra.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
