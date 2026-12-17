import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, cx } from "@/components/ui";
import { anosComPeo, centrosComPeo } from "@/lib/dados";
import { escolherAno, opcoesDeAno } from "@/lib/ano";
import { CopiarExercicio, ListaCentros, NovoCentro } from "./lista";

export const metadata: Metadata = { title: "Centros de custo" };

export default async function CentrosPage({ searchParams }: PageProps<"/centros-custo">) {
  const { ano: anoUrl } = await searchParams;
  const anos = await anosComPeo();
  const ano = escolherAno(anoUrl, anos);
  const centros = await centrosComPeo(ano);
  const anterior = anos.find((a) => a < ano);

  return (
    <>
      <PageHeader
        titulo="Centros de custo"
        descricao="Centros oficiais do Financeiro e o PEO aprovado em cada exercício."
      >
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
      </PageHeader>
      {!anos.includes(ano) && anterior && <CopiarExercicio de={anterior} para={ano} />}
      <NovoCentro ano={ano} />
      <ListaCentros centros={centros} ano={ano} />
    </>
  );
}
