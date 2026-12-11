"use client";

import { useEffect, useState } from "react";

const KEY = "fintrack-privacy";

export function PrivacyToggle() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => setHidden(document.documentElement.classList.contains("privacy")), []);
  const toggle = () => {
    const next = !hidden;
    setHidden(next);
    document.documentElement.classList.toggle("privacy", next);
    localStorage.setItem(KEY, next ? "1" : "0");
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={hidden}
      title={hidden ? "Mostrar valores" : "Esconder valores"}
      className="grid h-9 w-9 place-items-center rounded-full text-slate-400 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {hidden ? (
          <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c5 0 9 6 9 6a17 17 0 01-2.6 3.2M6.6 6.6C4.2 8.1 3 12 3 12s4 6 9 6a9 9 0 004.4-1.1M9.9 9.9a3 3 0 004.2 4.2" />
        ) : (
          <>
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
      </svg>
    </button>
  );
}
