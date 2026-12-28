import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { iaAtiva } from "@/lib/ia";
import { numeroProjeto } from "@/lib/projetos";
import { FormularioDespesa } from "../formulario";
import { ExcluirDespesa } from "./excluir";

export const metadata: Metadata = { title: "Editar despesa" };

export default async function EditarDespesaPage({
  params,
}: PageProps<"/projetos/[id]/despesas/[despesaId]">) {
  const { id, despesaId } = await params;
  const [projeto, categorias] = await Promise.all([buscarProjeto(id), listarCategorias()]);
  const despesa = projeto?.despesas.find((d) => d.id === despesaId);
  if (!projeto || !despesa) notFound();
  const numero = numeroProjeto(projeto.numero, projeto.ano);
  return (
    <>
      <Link
        href={`/projetos/${id}#despesas`}
        className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Projeto {numero}
      </Link>
      <PageHeader titulo="Editar despesa" descricao={`${numero} · ${projeto.competicao}`} />
      <FormularioDespesa
        projetoId={id}
        categorias={categorias}
        categoriasDoOrcamento={projeto.orcamento.map((o) => o.categoria_id)}
        adiantamentos={projeto.adiantamentos}
        iaAtiva={iaAtiva()}
        despesa={despesa}
      />
      <ExcluirDespesa id={despesa.id} />
    </>
  );
}
