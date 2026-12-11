import Link from "next/link";
import { RegisterForm } from "./form";

export const metadata = { title: "Criar conta" };

export default function RegisterPage() {
  return (
    <div className="w-full max-w-sm space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Criar conta</h2>
        <p className="text-sm text-slate-500">Já vem com categorias e regras de categorização prontas.</p>
      </div>
      <RegisterForm />
      <p className="text-center text-sm text-slate-500">
        Já tem conta? <Link href="/login" className="font-medium text-brand-600 hover:underline">Entrar</Link>
      </p>
    </div>
  );
}
