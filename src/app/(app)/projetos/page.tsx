import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader, cx } from "@/components/ui";
import { anosComProjetos, listarModalidades, listarProjetos } from "@/lib/dados";
import { escolherAno } from "@/lib/ano";
import { Kanban } from "./kanban";

export const metadata: Metadata = { title: "Projetos" };

export default async function ProjetosPage({ searchParams }: PageProps<"/projetos">) {
  const { ano: anoUrl, modalidade } = await searchParams;
  const anos = await anosComProjetos();
  const ano = escolherAno(anoUrl, anos);
  const [projetos, modalidades] = await Promise.all([listarProjetos(ano), listarModalidades()]);
  const filtro = typeof modalidade === "string" ? modalidade : "";
  const visiveis = filtro ? projetos.filter((p) => p.modalidade?.id === filtro) : projetos;
  const hoje = new Date().getFullYear();
  const opcoesAno = [...new Set([...anos, ano, hoje, hoje + 1])].sort((a, b) => b - a);
  const usadas = new Set(projetos.map((p) => p.modalidade?.id));

  const link = (a: number, m = filtro) =>
    `/projetos?ano=${a}${m ? `&modalidade=${m}` : ""}`;

  return (
    // data-tela-larga: o layout libera a largura toda para o Kanban.
    <div data-tela-larga>
      <PageHeader
        titulo="Projetos"
        descricao="Viagens e competições, da elaboração à prestação de contas."
      >
        <Link
          href="/projetos/novo"
          className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-bola px-5 font-bold text-slate-900 transition-colors hover:bg-bola-forte"
        >
          <Plus size={18} aria-hidden /> Novo projeto
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center [&>nav]:max-w-[100vw]">
        <nav aria-label="Ano" className="flex gap-1 rounded-lg bg-slate-200 p-1">
          {opcoesAno.map((a) => (
            <Link
              key={a}
              href={link(a)}
              className={cx(
                "flex min-h-9 items-center rounded-md px-3 text-sm font-semibold",
                a === ano ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900",
              )}
            >
              {a}
            </Link>
          ))}
        </nav>
        {usadas.size > 1 && (
          <nav aria-label="Modalidade" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 text-sm whitespace-nowrap sm:mx-0 sm:flex-wrap sm:px-0">
            <Link
              href={link(ano, "")}
              className={cx(
                "flex min-h-9 items-center rounded-lg px-3 font-medium",
                !filtro ? "bg-marca-800 text-white" : "bg-white text-slate-700 hover:bg-marca-50",
              )}
            >
              Todas
            </Link>
            {modalidades
              .filter((m) => usadas.has(m.id))
              .map((m) => (
                <Link
                  key={m.id}
                  href={link(ano, m.id)}
                  className={cx(
                    "flex min-h-9 items-center rounded-lg px-3 font-medium",
                    filtro === m.id
                      ? "bg-marca-800 text-white"
                      : "bg-white text-slate-700 hover:bg-marca-50",
                  )}
                >
                  {m.nome}
                </Link>
              ))}
          </nav>
        )}
      </div>

      <Kanban projetos={visiveis} />
    </div>
  );
}
