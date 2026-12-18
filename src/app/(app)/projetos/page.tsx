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
        descricao="Viagens e competições. Arraste os cartões entre as colunas para mudar a situação."
      >
        <Link
          href="/projetos/novo"
          className="inline-flex items-center gap-1 rounded-lg bg-marca-800 px-3 py-2 text-sm font-medium text-white hover:bg-marca-900"
        >
          <Plus size={16} /> Novo projeto
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <nav aria-label="Ano" className="flex gap-1 rounded-lg bg-slate-200 p-1">
          {opcoesAno.map((a) => (
            <Link
              key={a}
              href={link(a)}
              className={cx(
                "rounded-md px-3 py-1 text-sm font-medium",
                a === ano ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900",
              )}
            >
              {a}
            </Link>
          ))}
        </nav>
        {usadas.size > 1 && (
          <nav aria-label="Modalidade" className="flex flex-wrap gap-1 text-sm">
            <Link
              href={link(ano, "")}
              className={cx(
                "rounded-full px-3 py-1",
                !filtro ? "bg-marca-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200",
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
                    "rounded-full px-3 py-1",
                    filtro === m.id
                      ? "bg-marca-800 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200",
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
