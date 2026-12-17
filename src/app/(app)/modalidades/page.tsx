import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { listarCentros, listarModalidades } from "@/lib/dados";
import { ListaModalidades, NovaModalidade } from "./lista";

export const metadata: Metadata = { title: "Modalidades" };

export default async function ModalidadesPage() {
  const [modalidades, centros] = await Promise.all([listarModalidades(), listarCentros()]);
  return (
    <>
      <PageHeader
        titulo="Modalidades e unidades gerenciais"
        descricao="Cada unidade consolida seus gastos no centro de custo oficial do Financeiro."
      />
      <NovaModalidade centros={centros} />
      <ListaModalidades modalidades={modalidades} centros={centros} />
    </>
  );
}
