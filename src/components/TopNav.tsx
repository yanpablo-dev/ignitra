"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";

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
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#060607]/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-ink">
          <Logo size={32} />
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto rounded-full border border-white/[0.06] bg-white/[0.02] p-1">
          {items.map((it) => {
            const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-slate-500 ${active ? "bg-[linear-gradient(180deg,#f4f4f6_0%,#b9bcc4_100%)] font-semibold text-[#0b0b0c] shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_4px_14px_-6px_rgba(220,224,232,.5)]" : "text-slate-500 hover:bg-white/[0.05] hover:text-ink"}`}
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
