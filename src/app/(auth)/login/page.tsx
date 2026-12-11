import Link from "next/link";
import { LoginForm } from "./form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <div className="w-full max-w-sm space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Entrar</h2>
        <p className="text-sm text-slate-500">Demonstração: demo@fintrack.local / demo1234</p>
      </div>
      <LoginForm />
      <p className="text-center text-sm text-slate-500">
        Não tem conta? <Link href="/cadastro" className="font-medium text-brand-600 hover:underline">Criar conta</Link>
      </p>
    </div>
  );
}
