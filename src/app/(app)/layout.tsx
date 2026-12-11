import { TopNav } from "@/components/TopNav";
import { requireUser } from "@/lib/session";
import { logout } from "../(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="relative min-h-screen">
      <div className="app-backdrop" aria-hidden />
      <TopNav name={user.name} logout={logout} />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">{children}</main>
    </div>
  );
}
