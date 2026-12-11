/** Marca do Ignitra: símbolo (chama com seta de crescimento) e nome em prata. */
export function Logo({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img src="/icon.svg" alt="" width={size} height={size} className="shrink-0 drop-shadow-[0_4px_12px_rgba(220,224,232,.18)]" />
      <span
        className="bg-[linear-gradient(180deg,#ffffff_0%,#d9dbe0_45%,#9ea2aa_100%)] bg-clip-text font-bold tracking-[-0.02em] text-transparent"
        style={{ fontSize: size * 0.62 }}
      >
        Ignitra
      </span>
    </span>
  );
}
