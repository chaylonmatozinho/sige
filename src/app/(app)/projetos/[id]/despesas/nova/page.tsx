import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { iaAtiva } from "@/lib/ia";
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
      <Link
        href={`/projetos/${id}#despesas`}
        className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Projeto {numero}
      </Link>
      <PageHeader titulo="Nova despesa" descricao={`${numero} · ${projeto.competicao}`} />
      <FormularioDespesa
        key={ok ? String(projeto.despesas.length) : "nova"}
        projetoId={id}
        categorias={categorias}
        categoriasDoOrcamento={projeto.orcamento.map((o) => o.categoria_id)}
        adiantamentos={projeto.adiantamentos}
        iaAtiva={iaAtiva()}
        aviso={ok ? "Despesa salva. Pode lançar a próxima." : undefined}
        dataPadrao={typeof data === "string" ? data : undefined}
      />
    </>
  );
}
