import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias, listarModalidades } from "@/lib/dados";
import { numeroProjeto } from "@/lib/projetos";
import { editarProjeto } from "../../actions";
import { FormularioProjeto } from "../../formulario";
import { ExcluirProjeto } from "./excluir";

export const metadata: Metadata = { title: "Editar projeto" };

export default async function EditarProjetoPage({ params }: PageProps<"/projetos/[id]/editar">) {
  const { id } = await params;
  const [projeto, modalidades, categorias] = await Promise.all([
    buscarProjeto(id),
    listarModalidades(),
    listarCategorias(),
  ]);
  if (!projeto) notFound();
  return (
    <>
      <PageHeader
        titulo={`Editar projeto ${numeroProjeto(projeto.numero, projeto.ano)}`}
        descricao={projeto.competicao}
        voltar={{ href: `/projetos/${projeto.id}`, rotulo: "Voltar ao projeto" }}
      />
      <FormularioProjeto
        action={editarProjeto}
        modalidades={modalidades}
        categorias={categorias}
        projeto={projeto}
      />
      <ExcluirProjeto id={projeto.id} />
    </>
  );
}
