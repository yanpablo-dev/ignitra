"use client";

import { useState } from "react";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";
import type { ActionState } from "@/lib/form";

type Kind = "EXPENSE" | "INCOME" | "TRANSFER";
interface Option { id: string; name: string }

export interface TransactionInitial {
  id: string;
  kind: Kind;
  accountId: string;
  toAccountId?: string;
  categoryId?: string | null;
  date: string;
  description: string;
  amount: string;
  notes?: string | null;
}

const kinds: { value: Kind; label: string; active: string }[] = [
  { value: "EXPENSE", label: "Despesa", active: "bg-white text-rose-600 shadow-sm" },
  { value: "INCOME", label: "Receita", active: "bg-white text-emerald-600 shadow-sm" },
  { value: "TRANSFER", label: "Transferência", active: "bg-white text-ink shadow-sm" },
];

export function TransactionForm({
  action,
  accounts,
  categories,
  initial,
  today,
  defaultKind = "EXPENSE",
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  accounts: Option[];
  categories: (Option & { kind: "INCOME" | "EXPENSE" })[];
  initial?: TransactionInitial;
  today: string;
  defaultKind?: Kind;
}) {
  const [kind, setKind] = useState<Kind>(initial?.kind ?? defaultKind);
  return (
    <ActionForm action={action} resetOnSuccess={!initial}>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="kind" value={kind} />
      <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
        {kinds.map((k) => (
          <button
            key={k.value}
            type="button"
            onClick={() => setKind(k.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${kind === k.value ? k.active : "text-slate-600 hover:text-slate-900"}`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label className="label">Descrição</label>
          <input className="input" name="description" required maxLength={200} defaultValue={initial?.description} placeholder="Ex.: Supermercado" />
        </div>
        <div>
          <label className="label">Valor (R$)</label>
          <input className="input" name="amount" required inputMode="decimal" defaultValue={initial?.amount} placeholder="0,00" />
        </div>
        <div>
          <label className="label">Data</label>
          <input className="input" name="date" type="date" required defaultValue={initial?.date ?? today} />
        </div>
        <div>
          <label className="label">{kind === "TRANSFER" ? "De (origem)" : "Conta"}</label>
          <select className="input" name="accountId" required defaultValue={initial?.accountId}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        {kind === "TRANSFER" ? (
          <div>
            <label className="label">Para (destino)</label>
            <select className="input" name="toAccountId" required defaultValue={initial?.toAccountId ?? accounts[1]?.id}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        ) : (
          <div>
            <label className="label">Categoria</label>
            <select className="input" name="categoryId" key={kind} defaultValue={initial?.kind === kind ? (initial?.categoryId ?? "") : ""}>
              <option value="">Sem categoria</option>
              {categories.filter((c) => c.kind === kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div className="sm:col-span-2 lg:col-span-5">
          <label className="label">Observação</label>
          <input className="input" name="notes" maxLength={500} defaultValue={initial?.notes ?? ""} />
        </div>
        <div className="flex items-end">
          <SubmitButton className="btn-primary w-full">{initial ? "Salvar" : "Adicionar"}</SubmitButton>
        </div>
      </div>
      {kind === "TRANSFER" && (
        <p className="mt-3 text-xs text-slate-500">Use para pagar a fatura do cartão ou mover dinheiro entre contas: não conta como receita nem despesa.</p>
      )}
    </ActionForm>
  );
}
