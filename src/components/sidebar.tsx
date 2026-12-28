"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { House, SquareKanban, Layers, Landmark, Tags, ChartColumn, Menu, X, LogOut } from "lucide-react";
import { cx } from "./ui";

const itens = [
  { href: "/", rotulo: "Início", icone: House },
  { href: "/projetos", rotulo: "Projetos", icone: SquareKanban },
  { href: "/gastos", rotulo: "Gastos", icone: ChartColumn },
  { href: "/modalidades", rotulo: "Modalidades", icone: Layers },
  { href: "/centros-custo", rotulo: "Centros de custo", icone: Landmark },
  { href: "/categorias", rotulo: "Categorias de despesa", icone: Tags },
];

export function Sidebar({ email, sair }: { email: string; sair: () => Promise<void> }) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {itens.map(({ href, rotulo, icone: Icone }) => {
        const ativo = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setAberto(false)}
            className={cx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
              ativo ? "bg-marca-800 text-white" : "text-marca-50/90 hover:bg-marca-800/60",
            )}
          >
            <Icone size={18} aria-hidden />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );

  const rodape = (
    <div className="border-t border-marca-800 p-3">
      <p className="truncate px-3 pb-2 text-xs text-marca-100/80" title={email}>
        {email}
      </p>
      <form action={sair}>
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-marca-50/90 hover:bg-marca-800/60">
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </form>
    </div>
  );

  const marca = (
    <div className="flex items-center gap-2 px-6 py-5">
      <span className="rounded-md bg-white px-1.5 py-0.5 text-xs font-bold text-marca-900">
        SIGE
      </span>
      <span className="text-sm font-semibold text-white">Gestão Esportiva</span>
    </div>
  );

  return (
    <>
      {/* Barra superior no celular */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-marca-900 px-4 py-3 lg:hidden">
        <span className="text-sm font-semibold text-white">SIGE · Gestão Esportiva</span>
        <button
          aria-label="Abrir menu"
          onClick={() => setAberto(true)}
          className="rounded-md p-1 text-white"
        >
          <Menu size={22} />
        </button>
      </header>

      {/* Menu lateral fixo no computador */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-marca-900 lg:flex">
        {marca}
        {nav}
        {rodape}
      </aside>

      {/* Gaveta no celular */}
      {aberto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAberto(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-marca-900">
            <div className="flex items-center justify-between pr-3">
              {marca}
              <button
                aria-label="Fechar menu"
                onClick={() => setAberto(false)}
                className="rounded-md p-1 text-white"
              >
                <X size={22} />
              </button>
            </div>
            {nav}
            {rodape}
          </aside>
        </div>
      )}
    </>
  );
}
