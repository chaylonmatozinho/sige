"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  House,
  SquareKanban,
  CalendarDays,
  Layers,
  Landmark,
  Tags,
  ChartColumn,
  Ellipsis,
  X,
  LogOut,
} from "lucide-react";
import { cx } from "./ui";

/** `curto`: nome na barra do celular. Sem ele, o item fica dentro de "Mais". */
const itens = [
  { href: "/", rotulo: "Início", curto: "Início", icone: House },
  { href: "/projetos", rotulo: "Projetos", curto: "Projetos", icone: SquareKanban },
  { href: "/calendario", rotulo: "Calendário", curto: "Calendário", icone: CalendarDays },
  { href: "/gastos", rotulo: "Gastos", curto: "Gastos", icone: ChartColumn },
  { href: "/centros-custo", rotulo: "Centros de custo", icone: Landmark },
  { href: "/modalidades", rotulo: "Modalidades", icone: Layers },
  { href: "/categorias", rotulo: "Categorias", icone: Tags },
];

const naBarra = itens.filter((i) => i.curto);
const emMais = itens.filter((i) => !i.curto);

/** Navegação: no topo no computador, na base da tela (ao alcance do polegar) no celular. */
export function Sidebar({ email, sair }: { email: string; sair: () => Promise<void> }) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const painel = useRef<HTMLDivElement>(null);
  const ativo = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => {
    if (!aberto) return;
    painel.current?.querySelector<HTMLElement>("a, button")?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberto]);

  const aba = (atual: boolean) =>
    cx(
      "relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium",
      atual ? "text-marca-800" : "text-slate-500",
    );

  return (
    <>
      <header className="relative z-20 bg-marca-800 text-white">
        <div className="flex h-14 items-center gap-8 border-b border-white/20 px-4 sm:px-6 lg:h-16 lg:px-8">
          <Link href="/" className="flex items-baseline gap-2.5">
            <span className="letreiro text-2xl">SIGE</span>
            <span className="text-xs text-marca-50">Círculo Militar do Paraná</span>
          </Link>
          <nav aria-label="Principal" className="ml-auto hidden h-full gap-1 lg:flex">
            {itens.map(({ href, rotulo }) => (
              <Link
                key={href}
                href={href}
                aria-current={ativo(href) ? "page" : undefined}
                className={cx(
                  "relative flex items-center px-3 text-sm font-medium transition-colors",
                  ativo(href)
                    ? "text-white after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:bg-bola"
                    : "text-marca-50 hover:text-white",
                )}
              >
                {rotulo}
              </Link>
            ))}
          </nav>
          <form action={sair} className="hidden lg:block">
            <button
              title={`Sair (${email})`}
              className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-marca-50 transition-colors hover:bg-marca-900 hover:text-white"
            >
              <LogOut size={16} aria-hidden /> Sair
            </button>
          </form>
        </div>
      </header>

      {aberto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-marca-950/60" onClick={() => setAberto(false)} />
          <div
            ref={painel}
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções"
            className="entra absolute inset-x-0 bottom-0 rounded-t-2xl bg-white px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between pb-2">
              <p className="truncate text-sm text-slate-500">{email}</p>
              <button
                aria-label="Fechar"
                onClick={() => setAberto(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600"
              >
                <X size={22} />
              </button>
            </div>
            {emMais.map(({ href, rotulo, icone: Icone }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setAberto(false)}
                className="flex min-h-14 items-center gap-3 border-t border-slate-200 text-lg font-semibold"
              >
                <Icone size={20} className="text-marca-700" aria-hidden /> {rotulo}
              </Link>
            ))}
            <form action={sair}>
              <button className="flex min-h-14 w-full items-center gap-3 border-t border-slate-200 text-lg font-semibold">
                <LogOut size={20} className="text-marca-700" aria-hidden /> Sair
              </button>
            </form>
          </div>
        </div>
      )}

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="flex">
          {naBarra.map(({ href, curto, icone: Icone }) => (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={ativo(href) ? "page" : undefined}
                className={aba(ativo(href))}
              >
                {ativo(href) && <span className="absolute inset-x-5 top-0 h-1 bg-marca-800" />}
                <Icone size={22} aria-hidden />
                {curto}
              </Link>
            </li>
          ))}
          <li className="flex-1">
            <button
              type="button"
              aria-expanded={aberto}
              onClick={() => setAberto(true)}
              className={aba(emMais.some((i) => ativo(i.href)))}
            >
              <Ellipsis size={22} aria-hidden />
              Mais
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
