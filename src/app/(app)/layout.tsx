import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { getUser } from "@/lib/supabase/server";
import { sair } from "../login/actions";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen overflow-x-clip">
      <Sidebar email={user.email ?? ""} sair={sair} />
      {/* No celular sobra espaço embaixo para a barra de navegação. */}
      <main className="mx-auto max-w-[80rem] px-4 pt-(--topo) pb-28 sm:px-6 lg:px-8 lg:pb-16 has-[[data-tela-larga]]:max-w-[110rem]">
        {children}
      </main>
    </div>
  );
}
