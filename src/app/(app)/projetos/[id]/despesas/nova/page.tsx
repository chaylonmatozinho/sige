import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { numeroProjeto } from "@/lib/projetos";
import { FormularioDespesa } from "../formulario";

export const metadata: Metadata = { title: "Nova despesa" };

export default async function NovaDespesaPage({
  params,
  searchParams,
}: PageProps<"/projetos/[id]/despesas/nova">) {
  const { id } = await params;
  const { ok, data } = await searchParams;
  const [projeto, categorias] = await Promise.all([buscarProjeto(id), listarCategorias()]);
  if (!projeto) notFound();
  const numero = numeroProjeto(projeto.numero, projeto.ano);
  return (
    <>
      <PageHeader
        titulo="Nova despesa"
        descricao={`${numero} · ${projeto.competicao}`}
        voltar={{ href: `/projetos/${id}#despesas`, rotulo: `Projeto ${numero}` }}
      />
      <FormularioDespesa
        key={ok ? String(projeto.despesas.length) : "nova"}
        projetoId={id}
        categorias={categorias}
        categoriasDoOrcamento={projeto.orcamento.map((o) => o.categoria_id)}
        adiantamentos={projeto.adiantamentos}
        aviso={ok ? "Despesa salva. Pode lançar a próxima." : undefined}
        dataPadrao={typeof data === "string" ? data : undefined}
      />
    </>
  );
}
