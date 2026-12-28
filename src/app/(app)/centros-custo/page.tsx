import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, cx } from "@/components/ui";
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
          <nav aria-label="Exercício" className="inline-flex gap-1 rounded-lg bg-marca-900 p-1">
            {opcoesDeAno(anos, ano).map((a) => (
              <Link
                key={a}
                href={`/centros-custo?ano=${a}`}
                className={cx(
                  "flex min-h-10 items-center rounded-md px-4 text-sm font-semibold",
                  a === ano ? "bg-white text-slate-900" : "text-marca-50 hover:text-white",
                )}
              >
                {a}
              </Link>
            ))}
          </nav>
        </div>
      </PageHeader>
      {!anos.includes(ano) && anterior && <CopiarExercicio de={anterior} para={ano} />}
      <ListaCentros centros={centros} semCentro={semCentro} ano={ano} />
      <NovoCentro ano={ano} />
    </>
  );
}
