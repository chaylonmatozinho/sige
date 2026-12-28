import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { iaAtiva } from "@/lib/ia";
import { numeroProjeto } from "@/lib/projetos";
import { VariasNotas } from "./varias-notas";

export const metadata: Metadata = { title: "Várias notas" };

export default async function VariasNotasPage({
  params,
}: PageProps<"/projetos/[id]/despesas/varias">) {
  const { id } = await params;
  if (!iaAtiva()) redirect(`/projetos/${id}/despesas/nova`);
  const [projeto, categorias] = await Promise.all([buscarProjeto(id), listarCategorias()]);
  if (!projeto) notFound();
  const numero = numeroProjeto(projeto.numero, projeto.ano);
  return (
    <>
      <Link
        href={`/projetos/${id}#despesas`}
        className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Projeto {numero}
      </Link>
      <PageHeader titulo="Várias notas" descricao={`${numero} · ${projeto.competicao}`} />
      <VariasNotas
        projetoId={id}
        categorias={categorias}
        categoriasDoOrcamento={projeto.orcamento.map((o) => o.categoria_id)}
        adiantamentos={projeto.adiantamentos}
      />
    </>
  );
}
