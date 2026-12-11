"use client";

import { useState } from "react";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";
import type { ActionState } from "@/lib/form";

const TYPES = [
  ["CHECKING", "Conta corrente"],
  ["SAVINGS", "Poupança"],
  ["CREDIT_CARD", "Cartão de crédito"],
  ["CASH", "Dinheiro"],
  ["INVESTMENT", "Investimento"],
] as const;

export interface AccountInitial {
  id: string;
  name: string;
  institution: string | null;
  type: string;
  initialBalance: string;
  creditLimit: string;
  closingDay: number | null;
  dueDay: number | null;
  color: string;
}

export function AccountForm({ action, initial }: { action: (s: ActionState, f: FormData) => Promise<ActionState>; initial?: AccountInitial }) {
  const [type, setType] = useState(initial?.type ?? "CHECKING");
  const card = type === "CREDIT_CARD";
  return (
    <ActionForm action={action} resetOnSuccess={!initial}>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label">Nome</label>
          <input className="input" name="name" required maxLength={60} defaultValue={initial?.name} placeholder="Ex.: Conta principal" />
        </div>
        <div>
          <label className="label">Instituição</label>
          <input className="input" name="institution" maxLength={60} defaultValue={initial?.institution ?? ""} />
        </div>
        <div>
          <label className="label">Tipo</label>
          <select className="input" name="type" value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="label">{card ? "Saldo inicial (fatura em aberto, negativa)" : "Saldo inicial"}</label>
            <input className="input" name="initialBalance" inputMode="decimal" defaultValue={initial?.initialBalance ?? ""} placeholder="0,00" />
          </div>
          <div>
            <label className="label">Cor</label>
            <input type="color" name="color" defaultValue={initial?.color ?? "#6366f1"} className="h-[38px] w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
          </div>
        </div>
        {card && (
          <>
            <div>
              <label className="label">Limite</label>
              <input className="input" name="creditLimit" inputMode="decimal" defaultValue={initial?.creditLimit ?? ""} placeholder="0,00" />
            </div>
            <div>
              <label className="label">Dia do fechamento</label>
              <input className="input" name="closingDay" type="number" min={1} max={31} required defaultValue={initial?.closingDay ?? ""} />
            </div>
            <div>
              <label className="label">Dia do vencimento</label>
              <input className="input" name="dueDay" type="number" min={1} max={31} required defaultValue={initial?.dueDay ?? ""} />
            </div>
          </>
        )}
        <div className="flex items-end">
          <SubmitButton className="btn-primary w-full">{initial ? "Salvar" : "Adicionar conta"}</SubmitButton>
        </div>
      </div>
    </ActionForm>
  );
}
