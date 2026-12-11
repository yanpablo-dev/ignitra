"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Início" },
  { href: "/lancamentos", label: "Extrato" },
  { href: "/contas", label: "Contas e cartões" },
  { href: "/orcamento", label: "Orçamento" },
  { href: "/categorias", label: "Regras" },
  { href: "/importar", label: "Importar" },
];

export function TopNav({ name, logout }: { name: string; logout: () => Promise<void> }) {
  const path = usePathname();
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#09090a]/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-ink">
          <img src="/icon.svg" alt="" className="h-8 w-8" /> FinTrack
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto">
          {items.map((it) => {
            const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition ${active ? "bg-slate-100 font-semibold text-ink" : "text-slate-500 hover:bg-slate-50 hover:text-ink"}`}
              >
                {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[linear-gradient(180deg,#f4f4f6,#9ea1a9)] text-sm font-bold text-[#0b0b0c]" title={name}>{initials}</span>
          <form action={logout}>
            <button className="text-sm text-slate-500 hover:text-ink">Sair</button>
          </form>
        </div>
      </div>
    </header>
  );
}
