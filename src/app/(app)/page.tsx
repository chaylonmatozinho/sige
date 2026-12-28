import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { MapaPeo } from "@/components/mapa-peo";
import { FundoQuadra } from "@/components/quadra";
import { SeletorAno } from "@/components/seletor-ano";
import { UsoPeo } from "@/components/uso-peo";
import { Card, Vazio, cx } from "@/components/ui";
import {
  anosComGastos,
  anosComPeo,
  centrosComPeo,
  listarModalidades,
  listarProjetos,
} from "@/lib/dados";
import { formatBRL, formatDate, formatPercent } from "@/lib/format";
import { escolherAno, opcoesDeAno } from "@/lib/ano";
import { linkGastos } from "@/lib/gastos";
import { saldoPeo } from "@/lib/orcamento";
import { numeroProjeto, SITUACOES } from "@/lib/projetos";

// O que pede atenção primeiro: viagem acontecendo, conta a prestar, viagem a caminho.
const EM_CURSO = ["em_andamento", "prestacao_contas", "aprovado"];

export default async function InicioPage({ searchParams }: PageProps<"/">) {
  const [{ ano: anoUrl }, anos, anosGastos] = await Promise.all([
    searchParams,
    anosComPeo(),
    anosComGastos(),
  ]);
  const ano = escolherAno(anoUrl, anos);
  const [{ centros, semCentro: gastoSemCentro }, modalidades, projetos] = await Promise.all([
    centrosComPeo(ano),
    listarModalidades(),
    listarProjetos(ano),
  ]);
  const s = saldoPeo(
    centros.reduce((t, c) => t + c.valor_peo, 0),
    centros.reduce((t, c) => t + c.realizado, gastoSemCentro),
  );
  const temPeo = s.peo > 0;
  const semCentro = modalidades.filter((m) => m.ativo && !m.centro_custo_id);
  // Os que mais usaram o PEO primeiro; sem PEO e com gasto vai para o topo.
  const uso = (c: (typeof centros)[number]) =>
    saldoPeo(c.valor_peo, c.realizado).usado ?? Number.MAX_VALUE;
  const comGasto = centros
    .filter((c) => c.realizado > 0)
    .sort((a, b) => uso(b) - uso(a))
    .slice(0, 5);
  const emCurso = projetos
    .filter((p) => EM_CURSO.includes(p.situacao))
    .sort(
      (a, b) =>
        EM_CURSO.indexOf(a.situacao) - EM_CURSO.indexOf(b.situacao) ||
        (a.data_inicio ?? "9999").localeCompare(b.data_inicio ?? "9999"),
    )
    .slice(0, 6);

  return (
    <>
      <section className="faixa mb-8">
        <FundoQuadra />
        <div className="pt-5 lg:pt-8">
          <SeletorAno
            anos={opcoesDeAno(anosGastos, ano)}
            atual={ano}
            href={(a) => `/?ano=${a}`}
          />
        </div>
        <div className="grid gap-x-12 gap-y-6 pt-5 pb-6 lg:grid-cols-[1fr_auto] lg:items-end lg:pt-7 lg:pb-8">
          <div>
            <h1 className="text-base font-medium text-marca-50">
              {temPeo ? "Saldo" : "Gasto"} do esporte em {ano}
            </h1>
            <p
              className={cx(
                "letreiro mt-2 text-[clamp(1.9rem,9.4vw,5rem)] whitespace-nowrap tabular-nums lg:text-[clamp(3.5rem,5.6vw,5.25rem)]",
                temPeo && s.saldo < 0 && "text-bola",
              )}
            >
              {formatBRL(temPeo ? s.saldo : s.realizado)}
            </p>
          </div>
          {temPeo && (
            <dl className="grid grid-cols-[auto_auto_auto] justify-between gap-x-5 lg:gap-x-10">
              <Placar rotulo="PEO aprovado">{formatBRL(s.peo)}</Placar>
              <Placar rotulo="Realizado">
                <Link
                  href={linkGastos({ tipo: "ano", ano })}
                  className="underline decoration-white/50 underline-offset-4 hover:decoration-bola"
                >
                  {formatBRL(s.realizado)}
                </Link>
              </Placar>
              <Placar rotulo="Usado">{s.usado === null ? "sem PEO" : formatPercent(s.usado)}</Placar>
            </dl>
          )}
        </div>
        {!temPeo && (
          <div className="flex flex-col items-start gap-4 border-t border-white/25 py-6 sm:flex-row sm:items-center sm:justify-between lg:py-8">
            <p className="max-w-xl">
              O PEO de {ano} ainda não foi cadastrado. Sem ele não há saldo para mostrar.
            </p>
            <Link
              href={`/centros-custo?ano=${ano}`}
              className="inline-flex min-h-12 items-center rounded-lg bg-bola px-5 font-bold text-slate-900 transition-colors hover:bg-bola-forte"
            >
              Cadastrar PEO de {ano}
            </Link>
          </div>
        )}
        {temPeo && (
          <div className="pb-7 lg:pb-10">
            <MapaPeo centros={centros} ano={ano} />
            <p className="mt-3 text-sm text-marca-50">
              Cada bloco é um centro de custo: o tamanho é o PEO e a barra embaixo, quanto já
              foi usado. Laranja passou de 80%; vermelho estourou.
            </p>
          </div>
        )}
      </section>

      {semCentro.length > 0 && (
        <div className="mb-8 flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <TriangleAlert size={18} className="mt-px shrink-0" aria-hidden />
          <p>
            <strong>
              {semCentro.length}{" "}
              {semCentro.length === 1 ? "modalidade sem" : "modalidades sem"} centro de custo:
            </strong>{" "}
            {semCentro.map((m) => m.nome).join(", ")}.{" "}
            <Link href="/modalidades" className="font-semibold underline">
              Definir agora
            </Link>
          </p>
        </div>
      )}

      <div className="grid items-start gap-8 *:min-w-0 lg:grid-cols-2">
        <section>
          <Titulo href={`/projetos?ano=${ano}`} link="Todos os projetos">
            Viagens em curso
          </Titulo>
          <Card>
            {emCurso.length ? (
              <ul className="divide-y divide-slate-200">
                {emCurso.map((p) => {
                  const situacao = SITUACOES.find((x) => x.id === p.situacao);
                  return (
                    <li key={p.id}>
                      <Link
                        href={`/projetos/${p.id}`}
                        className="group flex items-center gap-4 p-4 transition-colors hover:bg-marca-50"
                      >
                        <span className="letreiro w-20 shrink-0 text-3xl text-marca-800">
                          {String(p.numero).padStart(3, "0")}
                          <span className="sr-only">
                            {" "}
                            (projeto {numeroProjeto(p.numero, p.ano)})
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold group-hover:underline">
                            {p.competicao}
                          </span>
                          <span className="block truncate text-sm text-slate-500">
                            {[p.modalidade?.nome, p.cidade, formatDate(p.data_inicio)]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                            <span className={cx("h-2 w-2 rounded-full", situacao?.cor)} aria-hidden />
                            {situacao?.rotulo}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Vazio>Nenhum projeto aprovado, em andamento ou em prestação de contas.</Vazio>
            )}
          </Card>
        </section>

        <section>
          <Titulo href={`/centros-custo?ano=${ano}`} link="Todos os centros">
            Quem mais usou o PEO
          </Titulo>
          <Card>
            {comGasto.length ? (
              <ul className="divide-y divide-slate-200">
                {comGasto.map((c) => (
                  <li key={c.id} className="p-4">
                    <p className="mb-2 font-semibold">{c.nome}</p>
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
        </section>
      </div>
    </>
  );
}

function Placar({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-marca-50 sm:text-sm">{rotulo}</dt>
      <dd className="mt-0.5 text-[15px] font-semibold tabular-nums sm:text-xl">{children}</dd>
    </div>
  );
}

function Titulo({
  href,
  link,
  children,
}: {
  href: string;
  link: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="letreiro text-lg sm:text-2xl">{children}</h2>
      <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-marca-800 hover:underline"
      >
        {link} <ArrowRight size={15} aria-hidden />
      </Link>
    </div>
  );
}
