import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { listarCategorias } from "@/lib/dados";
import { ListaCategorias, NovaCategoria } from "./lista";

export const metadata: Metadata = { title: "Categorias de despesa" };

export default async function CategoriasPage() {
  const categorias = await listarCategorias();
  return (
    <>
      <PageHeader
        titulo="Categorias de despesa"
        descricao="Usadas para classificar cada despesa dos projetos. Desative em vez de apagar, para manter o histórico."
      />
      <NovaCategoria principais={categorias.filter((c) => !c.parent_id)} />
      <ListaCategorias categorias={categorias} />
    </>
  );
}
