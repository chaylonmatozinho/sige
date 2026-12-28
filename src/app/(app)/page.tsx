import Link from "next/link";
import { UsoPeo } from "@/components/uso-peo";
import { Card, PageHeader, Vazio, cx } from "@/components/ui";
import { anosComPeo, centrosComPeo, listarModalidades } from "@/lib/dados";
import { formatBRL, formatPercent } from "@/lib/format";
import { escolherAno } from "@/lib/ano";
import { linkGastos } from "@/lib/gastos";
import { saldoPeo } from "@/lib/orcamento";

export default async function InicioPage() {
  const anos = await anosComPeo();
  const ano = escolherAno(undefined, anos);
  const [{ centros, semCentro: gastoSemCentro }, modalidades] = await Promise.all([
    centrosComPeo(ano),
    listarModalidades(),
  ]);
  const s = saldoPeo(
    centros.reduce((t, c) => t + c.valor_peo, 0),
    centros.reduce((t, c) => t + c.realizado, gastoSemCentro),
  );
  const semCentro = modalidades.filter((m) => m.ativo && !m.centro_custo_id);
  // Os que mais usaram o PEO primeiro; sem PEO e com gasto vai para o topo.
  const uso = (c: (typeof centros)[number]) =>
    saldoPeo(c.valor_peo, c.realizado).usado ?? Number.MAX_VALUE;
  const comGasto = centros
    .filter((c) => c.realizado > 0)
    .sort((a, b) => uso(b) - uso(a))
    .slice(0, 5);

  const cards = [
    { rotulo: `PEO aprovado ${ano}`, valor: formatBRL(s.peo) },
    {
      rotulo: "Realizado",
      valor: formatBRL(s.realizado),
      href: linkGastos({ tipo: "ano", ano }),
    },
    { rotulo: "Saldo", valor: formatBRL(s.saldo), alerta: s.saldo < 0 },
    { rotulo: "PEO usado", valor: s.usado === null ? "sem PEO" : formatPercent(s.usado) },
  ];

  return (
    <>
      <PageHeader
        titulo="Início"
        descricao="Gastos e saldo do esporte do Círculo Militar do Paraná."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.rotulo} href={c.href ?? `/centros-custo?ano=${ano}`}>
            <Card className="h-full p-4 transition hover:border-marca-600">
              <p className="text-xs font-medium text-slate-500">{c.rotulo}</p>
              <p
                className={cx(
                  "mt-1 text-lg font-semibold tabular-nums sm:text-2xl",
                  c.alerta && "text-red-700",
                )}
              >
                {c.valor}
              </p>
            </Card>
          </Link>
        ))}
      </div>

      {semCentro.length > 0 && (
        <Card className="mt-6 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>
            {semCentro.length}{" "}
            {semCentro.length === 1 ? "modalidade sem" : "modalidades sem"} centro de custo:
          </strong>{" "}
          {semCentro.map((m) => m.nome).join(", ")}.{" "}
          <Link href="/modalidades" className="font-medium underline">
            Definir agora
          </Link>
        </Card>
      )}

      <Card className="mt-6">
        <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">
          Centros de custo que mais usaram o PEO de {ano}
        </h2>
        {comGasto.length ? (
          <ul className="divide-y divide-slate-100">
            {comGasto.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <p className="mb-2 text-sm font-medium">{c.nome}</p>
                <UsoPeo
                  peo={c.valor_peo}
                  realizado={c.realizado}
                  href={linkGastos({ tipo: "ano", ano }, { centro: c.id })}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Vazio>Nenhuma despesa lançada com nota de {ano}.</Vazio>
        )}
      </Card>
    </>
  );
}
