"use client";

import { useRef } from "react";

const INK = "#1b1c1f";
const ENGRAVED = "0 1px 0 rgba(255,255,255,.75), 0 -1px 0 rgba(0,0,0,.25)";

/**
 * Cartão de crédito em prata escovada (ilustração da tela de login, dados fictícios).
 * Inclina e muda o reflexo conforme a posição do mouse.
 */
export function SilverCard() {
  const ref = useRef<HTMLDivElement>(null);

  const set = (rx: number, ry: number, gx: number, gy: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
    el.style.setProperty("--gx", `${gx}%`);
    el.style.setProperty("--gy", `${gy}%`);
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    set(-y * 14, x * 18, (x + 0.5) * 100, (y + 0.5) * 100);
  };

  return (
    <div className="group [perspective:1400px]" onPointerMove={move} onPointerLeave={() => set(7, -14, 28, 18)}>
      <div
        ref={ref}
        role="img"
        aria-label="Cartão Ignitra Platinum (ilustração)"
        className="relative aspect-[1.586] w-full max-w-[520px] overflow-hidden rounded-[28px] transition-transform duration-300 ease-out [transform:rotateX(var(--rx,7deg))_rotateY(var(--ry,-14deg))] [transform-style:preserve-3d]"
        style={{
          color: INK,
          boxShadow:
            "0 50px 80px -30px rgba(0,0,0,.9), 0 20px 30px -20px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.9), inset 0 -2px 0 rgba(0,0,0,.25), inset 0 0 0 1px rgba(255,255,255,.35)",
          background:
            // reflexo que acompanha o mouse
            "radial-gradient(circle at var(--gx,28%) var(--gy,18%), rgba(255,255,255,.85) 0%, rgba(255,255,255,0) 42%)," +
            // metal escovado
            "repeating-linear-gradient(92deg, rgba(255,255,255,.07) 0 1px, rgba(0,0,0,.035) 1px 2px, rgba(255,255,255,0) 2px 3px)," +
            // faixas de luz do metal
            "linear-gradient(125deg, #f6f7f8 0%, #cfd2d7 18%, #a3a7ae 38%, #e4e6e9 52%, #b4b8be 68%, #eceef0 82%, #8f939a 100%)",
        }}
      >
        {/* brilho que atravessa o cartão ao passar o mouse */}
        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_40%,rgba(255,255,255,.55)_50%,transparent_60%)] transition-transform duration-[1200ms] ease-out group-hover:translate-x-full" />
        {/* padrão gravado no fundo */}
        <svg className="pointer-events-none absolute -right-16 -top-20 h-[130%] opacity-[0.10]" viewBox="0 0 200 200" aria-hidden>
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx="140" cy="60" r={20 + i * 14} fill="none" stroke={INK} strokeWidth="0.8" />
          ))}
        </svg>

        <div className="relative flex h-full flex-col justify-between p-8">
          {/* topo: marca e categoria */}
          <div className="flex items-start justify-between">
            <span className="flex items-center gap-2.5">
              <svg viewBox="0 0 32 32" className="h-8 w-8 drop-shadow-sm" aria-hidden>
                <rect width="32" height="32" rx="9" fill={INK} />
                <path d="M9 21.5l5-5 3.5 3 6-7.5" stroke="#dfe1e5" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-xl font-bold tracking-tight" style={{ textShadow: ENGRAVED }}>Ignitra</span>
            </span>
            <span className="text-right">
              <span className="block text-[11px] font-bold uppercase tracking-[0.35em]" style={{ textShadow: ENGRAVED }}>Platinum</span>
              <span className="block text-[9px] uppercase tracking-[0.3em] text-[#4a4c52]">Crédito</span>
            </span>
          </div>

          {/* chip, aproximação e holograma */}
          <div className="flex items-center gap-5">
            <div className="relative h-12 w-16 overflow-hidden rounded-lg shadow-[inset_0_0_0_1px_rgba(0,0,0,.22),0_1px_0_rgba(255,255,255,.6)] bg-[linear-gradient(135deg,#efe7c8_0%,#c3b582_35%,#ebe2bf_55%,#a99a66_80%,#d8cda4_100%)]">
              <svg viewBox="0 0 64 48" className="absolute inset-0 h-full w-full opacity-55" aria-hidden>
                <g fill="none" stroke="#5c5230" strokeWidth="1">
                  <rect x="22" y="14" width="20" height="20" rx="3" />
                  <path d="M0 16h22M0 32h22M42 16h22M42 32h22M32 0v14M32 34v14M22 24H0M42 24h22" />
                </g>
              </svg>
            </div>
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#3a3c41]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-label="Pagamento por aproximação">
              <path d="M7 8.5a5 5 0 010 7M10.5 5.5a9 9 0 010 13M14 2.5a13 13 0 010 19" />
            </svg>
            <span
              className="ml-auto h-10 w-14 rounded-md opacity-80 shadow-[inset_0_0_0_1px_rgba(255,255,255,.5)]"
              style={{ background: "conic-gradient(from 40deg at 50% 50%, #e7c6ff, #b5f0ff, #d0ffd6, #fff3b0, #ffc9de, #e7c6ff)" }}
              aria-hidden
            />
          </div>

          {/* número em relevo */}
          <p className="font-mono text-[28px] font-semibold tracking-[0.16em] text-[#2b2d31]" style={{ textShadow: ENGRAVED }}>
            ••••&nbsp;&nbsp;••••&nbsp;&nbsp;••••&nbsp;&nbsp;2026
          </p>

          {/* titular, validade e bandeira */}
          <div className="flex items-end justify-between">
            <div className="flex gap-10">
              <div>
                <p className="text-[9px] uppercase tracking-[0.3em] text-[#4a4c52]">Titular</p>
                <p className="mt-0.5 text-sm font-semibold uppercase tracking-[0.18em]" style={{ textShadow: ENGRAVED }}>Ana Demonstração</p>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-[0.3em] text-[#4a4c52]">Válido até</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tracking-[0.18em]" style={{ textShadow: ENGRAVED }}>12/31</p>
              </div>
            </div>
            <span className="flex items-center" aria-hidden>
              <span className="h-10 w-10 rounded-full bg-[radial-gradient(circle_at_35%_35%,#4a4c52,#16171a)] shadow-[inset_0_1px_0_rgba(255,255,255,.25)]" />
              <span className="-ml-4 h-10 w-10 rounded-full bg-[radial-gradient(circle_at_35%_35%,#f4f5f7,#8e9198)] opacity-90 mix-blend-multiply" />
            </span>
          </div>
        </div>
      </div>
      <p className="mt-6 text-center text-[11px] uppercase tracking-[0.35em] text-slate-400">Passe o mouse no cartão</p>
    </div>
  );
}
