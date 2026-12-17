import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { listarCategorias, listarModalidades, proximoNumero } from "@/lib/dados";
import { numeroProjeto } from "@/lib/projetos";
import { criarProjeto } from "../actions";
import { FormularioProjeto } from "../formulario";

export const metadata: Metadata = { title: "Novo projeto" };

export default async function NovoProjetoPage() {
  const ano = new Date().getFullYear();
  const [modalidades, categorias, numero] = await Promise.all([
    listarModalidades(),
    listarCategorias(),
    proximoNumero(ano),
  ]);
  return (
    <>
      <PageHeader
        titulo="Novo projeto"
        descricao="Mesmos campos do Formulário Projeto Esportes. O número sugerido é o próximo do ano; troque se precisar."
      />
      <FormularioProjeto
        action={criarProjeto}
        modalidades={modalidades}
        categorias={categorias}
        numeroSugerido={numeroProjeto(numero, ano)}
      />
    </>
  );
}
