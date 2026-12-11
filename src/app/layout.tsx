import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "FinTrack", template: "%s · FinTrack" },
  description: "Controle financeiro pessoal com orçamento mensal e importação de extratos OFX/CSV.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Aplica o modo privacidade antes de pintar a tela, sem piscar os valores. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("fintrack-privacy")==="1")document.documentElement.classList.add("privacy")}catch(e){}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
