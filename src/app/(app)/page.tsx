import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { anosComPeo, centrosComPeo, listarCategorias, listarModalidades } from "@/lib/dados";
import { formatBRL, formatPercent } from "@/lib/format";
import { escolherAno } from "@/lib/ano";

export default async function InicioPage() {
  const anos = await anosComPeo();
  const ano = escolherAno(undefined, anos);
  const [centros, modalidades, categorias] = await Promise.all([
    centrosComPeo(ano),
    listarModalidades(),
    listarCategorias(),
  ]);
  const ativos = centros.filter((c) => c.ativo);
  const total = ativos.reduce((s, c) => s + c.valor_peo, 0);
  const semCentro = modalidades.filter((m) => m.ativo && !m.centro_custo_id);
  const maiores = [...ativos].sort((a, b) => b.valor_peo - a.valor_peo).slice(0, 5);

  const cards = [
    { rotulo: `PEO aprovado ${ano}`, valor: formatBRL(total), href: "/centros-custo" },
    { rotulo: "Centros de custo", valor: String(ativos.length), href: "/centros-custo" },
    {
      rotulo: "Modalidades",
      valor: String(modalidades.filter((m) => m.ativo).length),
      href: "/modalidades",
    },
    {
      rotulo: "Categorias de despesa",
      valor: String(categorias.filter((c) => c.ativo && !c.parent_id).length),
      href: "/categorias",
    },
  ];

  return (
    <>
      <PageHeader
        titulo="Início"
        descricao="Visão geral dos cadastros do esporte do Círculo Militar do Paraná."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.rotulo} href={c.href}>
            <Card className="h-full p-4 transition hover:border-marca-600">
              <p className="text-xs font-medium text-slate-500">{c.rotulo}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{c.valor}</p>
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
          Maiores PEOs de {ano}
        </h2>
        <ul className="divide-y divide-slate-100">
          {maiores.map((c) => (
            <li key={c.id} className="px-4 py-3">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{c.nome}</span>
                <span className="tabular-nums">{formatBRL(c.valor_peo)}</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-marca-700"
                  style={{ width: total ? `${(c.valor_peo / total) * 100}%` : 0 }}
                  title={total ? formatPercent(c.valor_peo / total) : undefined}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
