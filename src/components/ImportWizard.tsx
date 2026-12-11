"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import type { ActionState } from "@/lib/form";
import type { PreviewState, PreviewRow } from "@/app/(app)/actions";

type Cat = { id: string; name: string; kind: "INCOME" | "EXPENSE" };
type Row = PreviewRow & { include: boolean };

export function ImportWizard({
  accounts,
  categories,
  preview,
  confirm,
}: {
  accounts: { id: string; name: string }[];
  categories: Cat[];
  preview: (s: PreviewState, f: FormData) => Promise<PreviewState>;
  confirm: (p: {
    accountId: string;
    fileName: string;
    format: "OFX" | "CSV";
    rows: { date: string; description: string; amountCents: number; fitId?: string; categoryId: string | null; include: boolean }[];
  }) => Promise<ActionState>;
}) {
  const router = useRouter();
  const [state, previewAction, loading] = useActionState(preview, undefined);
  const [rows, setRows] = useState<Row[]>([]);
  const [result, setResult] = useState<ActionState>();
  const [saving, start] = useTransition();

  useEffect(() => {
    setRows(state?.preview?.rows.map((r) => ({ ...r, include: !r.duplicate })) ?? []);
    setResult(undefined);
  }, [state]);

  const stats = useMemo(() => {
    const chosen = rows.filter((r) => r.include);
    return {
      chosen: chosen.length,
      dup: rows.filter((r) => r.duplicate).length,
      auto: rows.filter((r) => r.ruleId).length,
      none: chosen.filter((r) => !r.categoryId).length,
      sum: chosen.reduce((s, r) => s + r.amountCents, 0),
    };
  }, [rows]);

  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const p = state?.preview;

  return (
    <div className="space-y-6">
      <form action={previewAction} className="card grid gap-4 p-5 sm:grid-cols-[1fr_2fr_auto]">
        <div>
          <label className="label">Conta do extrato</label>
          <select className="input" name="accountId" required key={state?.preview?.accountId} defaultValue={state?.preview?.accountId}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Arquivo OFX ou CSV (até 2 MB)</label>
          <input className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-700" type="file" name="file" accept=".ofx,.qfx,.csv,.txt" required />
        </div>
        <div className="flex items-end">
          <button className="btn-primary w-full" disabled={loading}>{loading ? "Lendo..." : "Pré-visualizar"}</button>
        </div>
        {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-3">{state.error}</p>}
      </form>

      {result?.ok && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {result.message} <a href="/lancamentos" className="font-medium underline">Ver lançamentos</a>
        </div>
      )}

      {p && rows.length > 0 && !result?.ok && (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div className="text-sm">
              <p className="font-semibold">{p.fileName} <span className="badge ml-1 bg-slate-100 text-slate-600">{p.format}</span></p>
              <p className="text-slate-500">
                {rows.length} lidos · {stats.auto} categorizados pelas regras · {stats.dup} já existiam · {stats.none} ficarão sem categoria
              </p>
              {p.warnings.length > 0 && <p className="text-amber-700">{p.warnings.length} linha(s) ignorada(s): {p.warnings.slice(0, 3).join("; ")}</p>}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">{stats.chosen} selecionados · <span className="font-medium text-slate-800">{formatMoney(stats.sum)}</span></span>
              <button
                className="btn-primary"
                disabled={saving || stats.chosen === 0}
                onClick={() =>
                  start(async () => {
                    const r = await confirm({
                      accountId: p.accountId,
                      fileName: p.fileName,
                      format: p.format as "OFX" | "CSV",
                      rows: rows.map(({ date, description, amountCents, fitId, categoryId, include }) => ({ date, description, amountCents, fitId, categoryId, include })),
                    });
                    setResult(r);
                    if (r?.ok) router.refresh();
                  })
                }
              >
                {saving ? "Importando..." : `Importar ${stats.chosen}`}
              </button>
            </div>
          </div>
          {result?.error && <p className="bg-red-50 px-4 py-2 text-sm text-red-700">{result.error}</p>}
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th w-10">
                    <input type="checkbox" checked={stats.chosen === rows.length} onChange={(e) => setRows((rs) => rs.map((r) => ({ ...r, include: e.target.checked })))} aria-label="Selecionar todos" />
                  </th>
                  <th className="th">Data</th>
                  <th className="th">Descrição</th>
                  <th className="th">Categoria</th>
                  <th className="th text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, i) => (
                  <tr key={i} className={r.include ? "" : "bg-slate-50 text-slate-400"}>
                    <td className="td"><input type="checkbox" checked={r.include} onChange={(e) => update(i, { include: e.target.checked })} /></td>
                    <td className="td whitespace-nowrap">{r.date.split("-").reverse().join("/")}</td>
                    <td className="td">
                      {r.description}
                      {r.duplicate && <span className="badge ml-2 bg-amber-100 text-amber-800">já importado</span>}
                    </td>
                    <td className="td">
                      <select
                        className={`input py-1 text-xs ${r.categoryId ? "" : "border-amber-300 bg-amber-50"}`}
                        value={r.categoryId ?? ""}
                        onChange={(e) => update(i, { categoryId: e.target.value || null, ruleId: undefined })}
                      >
                        <option value="">Sem categoria</option>
                        {categories.filter((c) => c.kind === (r.amountCents >= 0 ? "INCOME" : "EXPENSE")).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      {r.ruleId && <span className="mt-0.5 block text-[11px] text-brand-600">pela regra</span>}
                    </td>
                    <td className={`td whitespace-nowrap text-right tabular-nums font-medium ${r.amountCents < 0 ? "text-red-600" : "text-emerald-600"}`}>{formatMoney(r.amountCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
