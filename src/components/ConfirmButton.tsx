"use client";

import { useTransition } from "react";

/** Botão que pede confirmação e chama uma server action sem formulário. */
export function ConfirmButton({
  action,
  confirm,
  children,
  className = "btn-danger px-2 py-1",
  title,
}: {
  action: () => Promise<unknown>;
  confirm?: string;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      title={title}
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          await action();
        });
      }}
    >
      {pending ? "..." : children}
    </button>
  );
}
