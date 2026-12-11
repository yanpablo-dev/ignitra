import { SilverCard } from "@/components/SilverCard";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between border-r border-white/5 bg-[radial-gradient(ellipse_at_top_left,#26262b_0%,#09090a_60%)] p-12 text-ink lg:flex">
        <div className="flex items-center gap-3 text-lg font-semibold">
          <img src="/icon.svg" alt="" className="h-9 w-9" /> Ignitra
        </div>
        <div className="mx-auto w-full max-w-[520px] space-y-4">
          <div className="mb-12">
            <SilverCard />
          </div>
          <h1 className="text-silver text-4xl font-bold leading-tight">Seu dinheiro organizado,<br />mês a mês.</h1>
          <p className="text-slate-500">
            Contas e cartões, orçamento por categoria e importação de extratos OFX ou CSV com categorização automática.
          </p>
        </div>
        <p className="text-sm text-slate-400">Projeto de portfólio · dados fictícios</p>
      </section>
      <section className="flex items-center justify-center p-6">{children}</section>
    </main>
  );
}
