import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { getUser } from "@/lib/supabase/server";
import { sair } from "../login/actions";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen">
      <Sidebar email={user.email ?? ""} sair={sair} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8 has-[[data-tela-larga]]:max-w-none">{children}</main>
      </div>
    </div>
  );
}
