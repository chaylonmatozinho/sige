import type { Metadata } from "next";
import { SeletorAno } from "@/components/seletor-ano";
import { PageHeader } from "@/components/ui";
import { anosComPeo, centrosComPeo } from "@/lib/dados";
import { escolherAno, opcoesDeAno } from "@/lib/ano";
import { ExportarCentros } from "../gastos/exportar";
import { CopiarExercicio, ListaCentros, NovoCentro } from "./lista";

export const metadata: Metadata = { title: "Centros de custo" };

export default async function CentrosPage({ searchParams }: PageProps<"/centros-custo">) {
  const { ano: anoUrl } = await searchParams;
  const anos = await anosComPeo();
  const ano = escolherAno(anoUrl, anos);
  const { centros, semCentro } = await centrosComPeo(ano);
  const anterior = anos.find((a) => a < ano);

  return (
    <>
      <PageHeader
        titulo="Centros de custo"
        descricao="PEO aprovado, realizado e saldo de cada centro oficial no exercício."
      >
        <div className="flex flex-wrap items-center gap-3">
          <ExportarCentros ano={ano} />
          <SeletorAno
            anos={opcoesDeAno(anos, ano)}
            atual={ano}
            href={(a) => `/centros-custo?ano=${a}`}
          />
        </div>
      </PageHeader>
      {!anos.includes(ano) && anterior && <CopiarExercicio de={anterior} para={ano} />}
      <ListaCentros centros={centros} semCentro={semCentro} ano={ano} />
      <NovoCentro ano={ano} />
    </>
  );
}
