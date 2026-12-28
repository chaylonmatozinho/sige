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
          <nav aria-label="Exercício" className="flex gap-1 rounded-lg bg-slate-200 p-1">
            {opcoesDeAno(anos, ano).map((a) => (
              <Link
                key={a}
                href={`/centros-custo?ano=${a}`}
                className={cx(
                  "rounded-md px-3 py-1 text-sm font-medium",
                  a === ano ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900",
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
