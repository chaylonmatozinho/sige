"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, Select, cx } from "@/components/ui";
import {
  destaque,
  filtrar,
  inicioDoMes,
  isoDe,
  linkCalendario,
  noIntervalo,
  resumir,
  semanasDoMes,
  type Evento,
  type Semana,
  type Vista,
} from "@/lib/calendario";
import { formatBRL, formatDate } from "@/lib/format";
import { MESES } from "@/lib/gastos";
import { SITUACOES, numeroProjeto } from "@/lib/projetos";

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const botao =
  "flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-white font-semibold transition-colors hover:bg-marca-50";

function competicoes(n: number) {
  return n === 1 ? "1 competição" : `${n} competições`;
}

export function Calendario({
  inicial,
  eventos,
  hoje,
}: {
  inicial: Vista;
  eventos: Evento[];
  hoje: number;
}) {
  const router = useRouter();
  const [vista, setVista] = useState(inicial);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [dia, setDia] = useState<number | null>(null);
  const { ano, mes, visao, modalidade } = vista;

  const lista = filtrar(eventos, modalidade);
  const doAno = noIntervalo(lista, inicioDoMes(ano, 0), inicioDoMes(ano, 12) - 1);
  const doMes = noIntervalo(lista, inicioDoMes(ano, mes), inicioDoMes(ano, mes + 1) - 1);
  const naTela = visao === "ano" ? doAno : doMes;
  const semanas = semanasDoMes(lista, ano, mes);
  const total = resumir(naTela);

  // A escolhida pode estar nos dias vizinhos que a grade mostra.
  const visiveis = visao === "ano" ? doAno : semanas.flatMap((s) => s.barras.map((b) => b.evento));
  const atual = visiveis.find((e) => e.id === escolhido) ?? destaque(naTela, hoje);
  const modalidades = [
    ...new Map(eventos.flatMap((e) => (e.modalidade ? [[e.modalidade.id, e.modalidade]] : []))).values(),
  ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  /** Guarda a vista no endereço, para o "voltar" do navegador cair no mesmo mês. */
  function mudar(nova: Partial<Vista>) {
    let v = { ...vista, ...nova };
    if (v.mes < 0) v = { ...v, ano: v.ano - 1, mes: 11 };
    if (v.mes > 11) v = { ...v, ano: v.ano + 1, mes: 0 };
    setDia(null);
    if (v.ano !== ano) {
      router.push(linkCalendario(v));
      return;
    }
    setVista(v);
    window.history.replaceState(null, "", linkCalendario(v));
  }

  function irParaHoje() {
    const [a, m] = isoDe(hoje).split("-").map(Number);
    mudar({ ano: a, mes: m - 1, visao: "mes" });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg bg-slate-200 p-1">
          {(["mes", "ano"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={visao === v}
              onClick={() => mudar({ visao: v })}
              className={cx(
                "min-h-10 rounded-md px-4 text-sm font-semibold",
                visao === v ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900",
              )}
            >
              {v === "mes" ? "Mês" : "Ano"}
            </button>
          ))}
        </div>
        {visao === "mes" && (
          <div className="order-last flex w-full items-center gap-1.5 sm:order-none sm:w-auto">
            <button
              type="button"
              aria-label="Mês anterior"
              onClick={() => mudar({ mes: mes - 1 })}
              className={botao}
            >
              <ChevronLeft size={20} aria-hidden />
            </button>
            <h2
              aria-live="polite"
              className="letreiro flex-1 text-center text-xl sm:w-64 sm:flex-none sm:text-2xl"
            >
              {MESES[mes]} {ano}
            </h2>
            <button
              type="button"
              aria-label="Próximo mês"
              onClick={() => mudar({ mes: mes + 1 })}
              className={botao}
            >
              <ChevronRight size={20} aria-hidden />
            </button>
            <button type="button" onClick={irParaHoje} className={cx(botao, "px-4 text-sm")}>
              Hoje
            </button>
          </div>
        )}
        <div className="ml-auto min-w-0 flex-1 sm:max-w-64">
          <Select
            aria-label="Modalidade"
            value={modalidade}
            onChange={(e) => mudar({ modalidade: e.target.value })}
          >
            <option value="">Todas as competições</option>
            {modalidades.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <p className="mb-4 flex flex-wrap gap-x-6 gap-y-1">
        <strong>{competicoes(total.qtd)}</strong>
        <span>{total.fora} fora de Curitiba</span>
        <span>
          <strong className="tabular-nums">{formatBRL(total.custo)}</strong> previstos
        </span>
      </p>

      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1">
          {visao === "ano" ? (
            <Ano
              eventos={doAno}
              ano={ano}
              atual={atual?.id}
              escolher={setEscolhido}
              verMes={(m) => mudar({ visao: "mes", mes: m })}
            />
          ) : (
            <>
              <Mes semanas={semanas} hoje={hoje} atual={atual?.id} escolher={setEscolhido} />
              <MesCelular
                semanas={semanas}
                hoje={hoje}
                dia={dia}
                escolherDia={setDia}
                eventos={dia === null ? doMes : noIntervalo(doMes, dia, dia)}
              />
            </>
          )}
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-slate-600">
            {SITUACOES.map((s) => (
              <li key={s.id} className="flex items-center gap-1.5">
                <span className={cx("h-2.5 w-2.5 rounded-full", s.cor)} aria-hidden /> {s.rotulo}
              </li>
            ))}
          </ul>
        </div>
        {atual && (
          <Painel
            evento={atual}
            juntas={noIntervalo(filtrar(eventos, ""), atual.ini, atual.fim).filter(
              (e) => e.id !== atual.id && !e.cancelado,
            )}
          />
        )}
      </div>
    </>
  );
}

function Mes({
  semanas,
  hoje,
  atual,
  escolher,
}: {
  semanas: Semana[];
  hoje: number;
  atual?: string;
  escolher: (id: string) => void;
}) {
  return (
    <Card className="hidden lg:block">
      <div className="grid grid-cols-7 text-[13px] font-semibold text-slate-500">
        {DIAS.map((d) => (
          <span key={d} className="p-3">
            {d}
          </span>
        ))}
      </div>
      {semanas.map((s) => (
        <div key={s.dias[0].dia} className="relative min-h-26 border-t border-slate-200">
          <div className="absolute inset-0 grid grid-cols-7">
            {s.dias.map((d) => (
              <span
                key={d.dia}
                className={cx(
                  "border-l border-slate-100 px-1.5 py-1 text-sm font-semibold first:border-l-0",
                  !d.noMes && "bg-slate-50 text-slate-400",
                )}
              >
                <span
                  aria-current={d.dia === hoje ? "date" : undefined}
                  className={cx(
                    "inline-grid h-6.5 min-w-6.5 place-items-center rounded-full",
                    d.dia === hoje && "bg-bola text-slate-900",
                  )}
                >
                  {d.numero}
                </span>
              </span>
            ))}
          </div>
          <div className="pointer-events-none relative grid grid-cols-7 gap-y-1 pt-9 pb-2">
            {s.barras.map(({ evento: e, coluna, dias, linha, comeca, acaba }) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={e.id === atual}
                title={`${e.titulo}, ${e.datas}, ${e.situacao.rotulo}`}
                onClick={() => escolher(e.id)}
                style={{ gridColumn: `${coluna} / span ${dias}`, gridRow: linha }}
                className={cx(
                  "pointer-events-auto min-h-11.5 min-w-0 px-2.5 py-1 text-left leading-tight",
                  e.situacao.fundo,
                  comeca && "ml-1 rounded-l-lg",
                  acaba && "mr-1 rounded-r-lg",
                  e.id === atual && "ring-2 ring-marca-800 ring-inset",
                )}
              >
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span
                    className={cx("h-2.5 w-2.5 shrink-0 rounded-full", e.situacao.cor)}
                    aria-hidden
                  />
                  <span className={cx("truncate", e.cancelado && "line-through")}>{e.titulo}</span>
                </span>
                <span className="block truncate text-[13px] text-slate-700">
                  {[e.modalidade?.nome, e.cidade].filter(Boolean).join(" · ")}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </Card>
  );
}

/** No celular: o mês com uma bolinha por competição e, embaixo, a lista. */
function MesCelular({
  semanas,
  hoje,
  dia,
  escolherDia,
  eventos,
}: {
  semanas: Semana[];
  hoje: number;
  dia: number | null;
  escolherDia: (d: number | null) => void;
  eventos: Evento[];
}) {
  return (
    <div className="lg:hidden">
      <Card className="p-2">
        <div className="grid grid-cols-7 text-center">
          {DIAS.map((d) => (
            <span key={d} className="py-1 text-xs font-semibold text-slate-500">
              {d}
            </span>
          ))}
          {semanas.flatMap((s) =>
            s.dias.map((d) => {
              if (!d.noMes) return <span key={d.dia} />;
              const doDia = s.barras.filter((b) => b.evento.ini <= d.dia && b.evento.fim >= d.dia);
              return (
                <button
                  key={d.dia}
                  type="button"
                  aria-pressed={d.dia === dia}
                  aria-label={`${formatDate(isoDe(d.dia))}, ${competicoes(doDia.length)}`}
                  onClick={() => escolherDia(d.dia === dia ? null : d.dia)}
                  className={cx(
                    "flex h-12 flex-col items-center gap-1 rounded-lg pt-1",
                    d.dia === dia && "bg-marca-100",
                  )}
                >
                  <span
                    className={cx(
                      "grid h-6.5 min-w-6.5 place-items-center rounded-full text-[15px] font-semibold",
                      d.dia === hoje && "bg-bola",
                    )}
                  >
                    {d.numero}
                  </span>
                  <span className="flex gap-0.5">
                    {doDia.slice(0, 4).map((b) => (
                      <span
                        key={b.evento.id}
                        className={cx("h-1.5 w-1.5 rounded-full", b.evento.situacao.cor)}
                      />
                    ))}
                  </span>
                </button>
              );
            }),
          )}
        </div>
      </Card>
      {dia !== null && (
        <div className="mt-3 flex items-center justify-between">
          <h3 className="font-bold">Dia {formatDate(isoDe(dia))}</h3>
          <button
            type="button"
            onClick={() => escolherDia(null)}
            className="min-h-11 text-sm font-semibold text-marca-800"
          >
            Ver o mês todo
          </button>
        </div>
      )}
      <ul className="mt-3 flex flex-col gap-2.5">
        {eventos.map((e) => (
          <li key={e.id}>
            <Link href={`/projetos/${e.id}`} className="flex gap-3 rounded-xl bg-white p-3.5">
              <span className="w-15 shrink-0">
                <span className="letreiro block text-2xl text-marca-800">
                  {formatDate(isoDe(e.ini)).slice(0, 2)}
                </span>
                <span className="mt-1 block text-[13px] text-slate-600">
                  {e.fim > e.ini
                    ? `a ${formatDate(isoDe(e.fim)).slice(0, 5)}`
                    : formatDate(isoDe(e.ini)).slice(0, 5)}
                </span>
              </span>
              <span className="min-w-0">
                {e.modalidade && (
                  <span className="block text-[13px] text-slate-600">{e.modalidade.nome}</span>
                )}
                <span
                  className={cx("block leading-snug font-bold", e.cancelado && "line-through")}
                >
                  {e.titulo}
                </span>
                {e.local && <span className="mt-0.5 block text-sm">{e.local}</span>}
                <span className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
                  <span
                    className={cx("h-2.5 w-2.5 rounded-full", e.situacao.cor)}
                    aria-hidden
                  />
                  {e.situacao.rotulo}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {!eventos.length && (
          <li className="py-4 text-center text-sm text-slate-600">Nenhuma competição.</li>
        )}
      </ul>
    </div>
  );
}

function Ano({
  eventos,
  ano,
  atual,
  escolher,
  verMes,
}: {
  eventos: Evento[];
  ano: number;
  atual?: string;
  escolher: (id: string) => void;
  verMes: (mes: number) => void;
}) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
      {MESES.map((nome, m) => {
        // Cada competição entra uma vez, no mês em que começa. A que vem do
        // ano anterior entra em janeiro.
        const doMes = eventos.filter(
          (e) => (m === 0 || e.ini >= inicioDoMes(ano, m)) && e.ini < inicioDoMes(ano, m + 1),
        );
        return (
          <Card key={nome} className="p-3.5">
            <h3>
              <button
                type="button"
                title={`Ver ${nome.toLowerCase()}`}
                onClick={() => verMes(m)}
                className="flex min-h-10 w-full items-baseline justify-between gap-2 text-left hover:text-marca-800"
              >
                <span className="letreiro text-lg">{nome}</span>
                {doMes.length > 0 && (
                  <span className="text-[13px] text-slate-500 tabular-nums">
                    {formatBRL(resumir(doMes).custo)}
                  </span>
                )}
              </button>
            </h3>
            <ul>
              {doMes.map((e) => {
                const conteudo = (
                  <>
                    <span
                      className={cx("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", e.situacao.cor)}
                      aria-hidden
                    />
                    <span className="min-w-0 leading-snug">
                      <span
                        className={cx("block text-sm font-semibold", e.cancelado && "line-through")}
                      >
                        {e.titulo}
                      </span>
                      <span className="block text-[13px] text-slate-600">{e.modalidade?.nome}</span>
                      <span className="block text-[13px] text-slate-600">
                        {[e.datasCurtas, e.cidade].filter(Boolean).join(" · ")}
                      </span>
                      <span className="sr-only">{e.situacao.rotulo}</span>
                    </span>
                  </>
                );
                const linha = "w-full gap-2 border-t border-slate-100 px-1.5 py-2 text-left";
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      aria-pressed={e.id === atual}
                      onClick={() => escolher(e.id)}
                      className={cx(
                        linha,
                        "hidden hover:bg-slate-50 lg:flex",
                        e.id === atual && "bg-marca-50 hover:bg-marca-50",
                      )}
                    >
                      {conteudo}
                    </button>
                    {/* No celular não há painel ao lado: abre o projeto. */}
                    <Link href={`/projetos/${e.id}`} className={cx(linha, "flex lg:hidden")}>
                      {conteudo}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {!doMes.length && <p className="text-sm text-slate-500">Nenhuma competição.</p>}
          </Card>
        );
      })}
    </div>
  );
}

function Painel({ evento: e, juntas }: { evento: Evento; juntas: Evento[] }) {
  const linhas: [string, string | number | null][] = [
    ["Datas", e.datas],
    ["Local", e.local || null],
    ["Responsável", e.responsavel],
    ["Atletas", e.atletas],
    ["Previsto", formatBRL(e.custo)],
  ];
  return (
    <aside
      aria-label="Competição escolhida"
      className="sticky top-4 hidden w-72 shrink-0 rounded-xl bg-white p-5 lg:block xl:w-80"
    >
      <p className="letreiro text-4xl text-marca-800">
        {numeroProjeto(e.numero, e.ano).slice(0, -3)}
        <span className="align-top text-[0.45em] text-slate-400">
          {numeroProjeto(e.numero, e.ano).slice(-3)}
        </span>
      </p>
      {e.modalidade && <p className="mt-2 text-sm text-slate-500">{e.modalidade.nome}</p>}
      <h3 className="text-lg leading-tight font-bold">{e.titulo}</h3>
      <p
        className={cx(
          "mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold",
          e.situacao.fundo,
        )}
      >
        <span className={cx("h-2.5 w-2.5 rounded-full", e.situacao.cor)} aria-hidden />
        {e.situacao.rotulo}
      </p>
      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[15px]">
        {linhas
          .filter(([, valor]) => valor !== null)
          .map(([nome, valor]) => (
            <div key={nome} className="contents">
              <dt className="text-slate-500">{nome}</dt>
              <dd className="font-medium">{valor}</dd>
            </div>
          ))}
      </dl>
      <Link
        href={`/projetos/${e.id}`}
        className="mt-5 flex min-h-11 items-center justify-center rounded-lg bg-marca-800 font-semibold text-white transition-colors hover:bg-marca-900"
      >
        Abrir projeto
      </Link>
      <h4 className="mt-5 border-t border-slate-200 pt-4 text-sm font-bold">Nas mesmas datas</h4>
      {juntas.length ? (
        <ul>
          {juntas.map((j) => (
            <li key={j.id}>
              <Link href={`/projetos/${j.id}`} className="group block py-2 leading-snug">
                <span className="block text-sm font-semibold text-marca-700 group-hover:underline">
                  {j.modalidade?.nome ?? j.titulo}
                </span>
                <span className="text-[13px] text-slate-600">
                  {[j.datasCurtas, j.cidade].filter(Boolean).join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-slate-500">Nenhuma outra competição.</p>
      )}
    </aside>
  );
}
