import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { Card, Input, Label, PageHeader, Vazio, cx } from "@/components/ui";
import {
  anosComGastos,
  listarCategorias,
  listarCentros,
  listarGastos,
  listarModalidades,
} from "@/lib/dados";
import { nomesDeCategorias } from "@/lib/despesas";
import { formatBRL, formatDate, formatPercent } from "@/lib/format";
import {
  MESES,
  filtrarGastos,
  lerFiltro,
  lerPeriodo,
  linkGastos,
  noPeriodo,
  porCategoria,
  porModalidade,
  rotuloPeriodo,
  rotulosFiltro,
  somar,
  totaisPorMes,
  type Filtro,
  type Gasto,
  type Grupo,
} from "@/lib/gastos";
import { ExportarGastos } from "./exportar";

export const metadata: Metadata = { title: "Gastos" };

/** Despesas mostradas de início; o resto aparece com "Mostrar todas". */
const LIMITE = 100;

export default async function GastosPage({ searchParams }: PageProps<"/gastos">) {
  const params = await searchParams;
  const [anos, modalidades, categorias, centros] = await Promise.all([
    anosComGastos(),
    listarModalidades(),
    listarCategorias(),
    listarCentros(),
  ]);
  const periodo = lerPeriodo(params, anos);
  const filtro = lerFiltro(params, { modalidades, categorias, centros });
  const porAno = periodo.tipo === "ano";
  // Com um mês escolhido, o gráfico continua mostrando o ano inteiro.
  const carregados = filtrarGastos(
    porAno
      ? await listarGastos(`${periodo.ano}-01-01`, `${periodo.ano}-12-31`)
      : await listarGastos(periodo.de, periodo.ate),
    filtro,
    modalidades,
    categorias,
  );
  const gastos = noPeriodo(carregados, periodo);
  const total = somar(gastos);
  const filtros = rotulosFiltro(filtro, { modalidades, categorias, centros });
  const grupos = porCategoria(gastos, categorias);
  // Já filtrada por uma categoria sem divisão, a lista teria uma linha só.
  const mostrarCategorias = !filtro.categoria || grupos.some((g) => g.subs.length > 1);
  const mostrarDespesas = filtros.length > 0 || params.ver !== undefined;
  const projetos = new Set(gastos.map((g) => g.projeto_id)).size;
  const anosDoSeletor = porAno ? [...new Set([...anos, periodo.ano])].sort((a, b) => b - a) : anos;

  return (
    <>
      <PageHeader
        titulo="Gastos"
        descricao="Despesas lançadas nos projetos, pela data da nota. Toque num valor para ver do que ele é formado."
      >
        {gastos.length > 0 && <ExportarGastos periodo={periodo} filtro={filtro} />}
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <nav aria-label="Ano" className="flex flex-wrap gap-1 rounded-lg bg-slate-200 p-1">
          {anosDoSeletor.map((a) => (
            <Link
              key={a}
              href={linkGastos({ tipo: "ano", ano: a }, filtro)}
              className={cx(
                "rounded-md px-3 py-1 text-sm font-medium",
                porAno && a === periodo.ano
                  ? "bg-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              {a}
            </Link>
          ))}
        </nav>
        <details className="text-sm" open={!porAno}>
          <summary className="cursor-pointer rounded-md px-1 py-1 font-medium text-slate-600 hover:text-slate-900">
            Escolher datas
          </summary>
          <form action="/gastos" className="mt-2 flex flex-wrap items-end gap-2">
            {Object.entries(filtro).map(
              ([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />,
            )}
            <div>
              <Label htmlFor="de">De</Label>
              <Input id="de" name="de" type="date" required defaultValue={periodo.de} key={periodo.de} />
            </div>
            <div>
              <Label htmlFor="ate">Até</Label>
              <Input id="ate" name="ate" type="date" required defaultValue={periodo.ate} key={periodo.ate} />
            </div>
            <button className="rounded-lg bg-marca-800 px-3 py-2 font-medium text-white hover:bg-marca-900">
              Aplicar
            </button>
          </form>
        </details>
      </div>

      {filtros.length > 0 && (
        <ul aria-label="Filtros" className="mb-4 flex flex-wrap gap-2 text-sm">
          {filtros.map((f) => (
            <li key={f.chave}>
              <Link
                href={linkGastos(periodo, { ...filtro, [f.chave]: undefined })}
                aria-label={`Tirar o filtro ${f.rotulo}`}
                className="inline-flex items-center gap-1 rounded-full bg-marca-800 py-1 pl-3 pr-2 text-white hover:bg-marca-900"
              >
                {f.rotulo} <X size={14} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Card className="mb-6 p-4">
        <p className="text-xs font-medium text-slate-500">
          Total gasto · {rotuloPeriodo(periodo)}
          {porAno && periodo.mes && (
            <Link
              href={linkGastos({ tipo: "ano", ano: periodo.ano }, filtro)}
              className="ml-2 text-marca-800 underline"
            >
              ver o ano todo
            </Link>
          )}
        </p>
        <p className="mt-1 text-2xl font-semibold">{formatBRL(total)}</p>
        <p className="mt-1 text-sm text-slate-600">
          {gastos.length} {gastos.length === 1 ? "despesa" : "despesas"} em {projetos}{" "}
          {projetos === 1 ? "projeto" : "projetos"}
          {!mostrarDespesas && gastos.length > 0 && (
            <>
              {" · "}
              <Link
                href={`${linkGastos(periodo, filtro, { ver: "despesas" })}#despesas`}
                className="text-marca-800 underline"
              >
                ver despesas
              </Link>
            </>
          )}
        </p>
        {porAno && (
          <PorMes ano={periodo.ano} mes={periodo.mes} filtro={filtro} totais={totaisPorMes(carregados)} />
        )}
      </Card>

      {gastos.length === 0 ? (
        <Card>
          <Vazio>Nenhuma despesa com nota neste período{filtros.length > 0 && " e filtro"}.</Vazio>
        </Card>
      ) : (
        <div className="space-y-6">
          <div
            className={cx(
              "grid items-start gap-6 empty:hidden",
              !filtro.modalidade && mostrarCategorias && "lg:grid-cols-2",
            )}
          >
            {!filtro.modalidade && (
              <Lista titulo="Por modalidade">
                {porModalidade(gastos, modalidades).map((g) => (
                  <Linha
                    key={g.id}
                    grupo={g}
                    total={total}
                    href={linkGastos(periodo, { ...filtro, modalidade: g.id })}
                  />
                ))}
              </Lista>
            )}
            {mostrarCategorias && (
              <Lista titulo="Por categoria">
                {grupos.map((g) => (
                  <Linha
                    key={g.id}
                    grupo={g}
                    total={total}
                    href={linkGastos(periodo, { ...filtro, categoria: g.id })}
                  >
                    {g.subs.length > 0 && (
                      <ul className="mb-2 ml-4 border-l border-slate-200 pl-3">
                        {g.subs.map((s) => (
                          <li key={s.id}>
                            <Link
                              href={linkGastos(periodo, { ...filtro, categoria: s.id })}
                              className="flex justify-between gap-3 rounded py-1 pr-1 text-sm text-slate-600 hover:text-marca-800 hover:underline"
                            >
                              <span className="min-w-0">{s.nome}</span>
                              <span className="shrink-0 tabular-nums">{formatBRL(s.total)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Linha>
                ))}
              </Lista>
            )}
          </div>
          {mostrarDespesas && (
            <Despesas
              gastos={params.ver === "todas" ? gastos : gastos.slice(0, LIMITE)}
              quantidade={gastos.length}
              total={total}
              todas={`${linkGastos(periodo, filtro, { ver: "todas" })}#despesas`}
              modalidades={new Map(modalidades.map((m) => [m.id, m.nome]))}
              categorias={nomesDeCategorias(categorias)}
            />
          )}
        </div>
      )}
    </>
  );
}

/** Barras de janeiro a dezembro; tocar num mês filtra por ele. */
function PorMes({
  ano,
  mes,
  filtro,
  totais,
}: {
  ano: number;
  mes: number | null;
  filtro: Filtro;
  totais: number[];
}) {
  const maior = Math.max(...totais);
  if (!maior) return null;
  return (
    <ol aria-label={`Gasto por mês de ${ano}`} className="mt-4 grid grid-cols-12 gap-0.5 sm:gap-2">
      {totais.map((v, i) => {
        const nome = MESES[i];
        const escolhido = mes === i + 1;
        return (
          <li key={nome}>
            <Link
              href={linkGastos({ tipo: "ano", ano, mes: escolhido ? null : i + 1 }, filtro)}
              scroll={false}
              aria-label={`${nome}: ${formatBRL(v)}`}
              aria-current={escolhido || undefined}
              className="group relative block rounded pt-6 outline-offset-2"
            >
              <span
                className={cx(
                  "pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded bg-slate-800 px-2 py-0.5 text-xs tabular-nums text-white group-hover:block group-focus-visible:block",
                  i < 2 ? "left-0" : i > 9 ? "right-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                {formatBRL(v)}
              </span>
              <span className="flex h-24 items-end justify-center border-b border-slate-300">
                <span
                  className={cx(
                    "w-full max-w-6 rounded-t group-hover:bg-marca-900",
                    mes && !escolhido ? "bg-marca-700/35" : "bg-marca-700",
                  )}
                  style={{ height: v ? `max(2px, ${(v / maior) * 100}%)` : 0 }}
                />
              </span>
              <span
                className={cx(
                  "mt-1 block text-center text-[11px] sm:text-xs",
                  escolhido ? "font-semibold text-slate-900" : "text-slate-500",
                )}
              >
                {nome.slice(0, 3)}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function Lista({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">{titulo}</h2>
      <ul className="divide-y divide-slate-100">{children}</ul>
    </Card>
  );
}

function Linha({
  grupo,
  total,
  href,
  children,
}: {
  grupo: Grupo;
  total: number;
  href: string;
  children?: React.ReactNode;
}) {
  const parte = grupo.total / total;
  return (
    <li className="px-4">
      <Link href={href} className="group block py-3">
        <span className="flex items-baseline justify-between gap-3 text-sm">
          <span className="min-w-0 font-medium group-hover:underline">{grupo.nome}</span>
          <span className="shrink-0 font-medium tabular-nums text-marca-800">
            {formatBRL(grupo.total)}
            <ChevronRight size={14} aria-hidden className="ml-1 inline text-slate-400" />
          </span>
        </span>
        <span className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          <span
            className="block h-2 rounded-full bg-marca-700"
            style={{ width: `${parte * 100}%` }}
          />
        </span>
        <span className="mt-1 block text-xs text-slate-500">
          {formatPercent(parte)} · {grupo.despesas} {grupo.despesas === 1 ? "despesa" : "despesas"}
        </span>
      </Link>
      {children}
    </li>
  );
}

function Despesas({
  gastos,
  quantidade,
  total,
  todas,
  modalidades,
  categorias,
}: {
  gastos: Gasto[];
  quantidade: number;
  total: number;
  todas: string;
  modalidades: Map<string, string>;
  categorias: Map<string, string>;
}) {
  return (
    <Card id="despesas" className="scroll-mt-16">
      <h2 className="flex justify-between gap-3 border-b border-slate-200 px-4 py-3 text-sm font-semibold">
        Despesas que formam este valor
        <span className="shrink-0 tabular-nums">{formatBRL(total)}</span>
      </h2>
      <ul className="divide-y divide-slate-100">
        {gastos.map((g) => (
          <li key={g.id}>
            <Link
              href={`/projetos/${g.projeto_id}/despesas/${g.id}`}
              className="flex gap-3 px-4 py-3 text-sm hover:bg-slate-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{g.fornecedor}</span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {formatDate(g.data)} · {categorias.get(g.categoria_id)}
                  {g.numero_nota && ` · nota ${g.numero_nota}`}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {g.projeto} · {g.competicao} · {modalidades.get(g.modalidade_id)}
                </span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">{formatBRL(g.valor)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {gastos.length < quantidade && (
        <p className="border-t border-slate-200 px-4 py-3 text-center text-sm text-slate-600">
          Mostrando as {gastos.length} mais recentes de {quantidade}.{" "}
          <Link href={todas} className="font-medium text-marca-800 underline">
            Mostrar todas
          </Link>
        </p>
      )}
    </Card>
  );
}
