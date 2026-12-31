import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Pencil, Plus, Receipt } from "lucide-react";
import { FundoQuadra } from "@/components/quadra";
import { Card, Voltar, cx } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { formatBRL, formatDate, formatPercent } from "@/lib/format";
import { nomesDeCategorias } from "@/lib/despesas";
import { pendenciasPrestacao } from "@/lib/prestacao";
import { numeroProjeto, totaisOrcamento } from "@/lib/projetos";
import { ROTULO_SEM_ITEM, SEM_ITEM, quadroDoProjeto } from "@/lib/receitas";
import { Adiantamentos } from "./adiantamentos";
import { Anexos } from "./anexos";
import { Prestacao } from "./prestacao";
import { Receitas } from "./receitas";
import { MudarSituacao } from "./situacao";

export async function generateMetadata({ params }: PageProps<"/projetos/[id]">): Promise<Metadata> {
  const projeto = await buscarProjeto((await params).id);
  return { title: projeto ? `Projeto ${numeroProjeto(projeto.numero, projeto.ano)}` : "Projeto" };
}

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{rotulo}</dt>
      <dd className="mt-0.5 whitespace-pre-line text-sm">{children}</dd>
    </div>
  );
}

/** Realizado (cheio) sobre o previsto (claro), na escala do maior item; o excesso em vermelho. */
function BarraItem({
  previsto,
  realizado,
  maior,
}: {
  previsto: number;
  realizado: number;
  maior: number;
}) {
  const pct = (v: number) => `${(v / maior) * 100}%`;
  return (
    <span className="relative mt-1.5 block h-1.5 max-w-64" aria-hidden>
      <span className="absolute inset-y-0 left-0 bg-marca-200" style={{ width: pct(previsto) }} />
      {realizado > previsto && (
        <span className="cresce absolute inset-y-0 left-0 bg-red-600" style={{ width: pct(realizado) }} />
      )}
      <span
        className="cresce absolute inset-y-0 left-0 bg-marca-700"
        style={{ width: pct(Math.min(previsto, realizado)) }}
      />
    </span>
  );
}

function Placar({
  rotulo,
  alerta = false,
  detalhe,
  children,
}: {
  rotulo: string;
  detalhe?: React.ReactNode;
  alerta?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-marca-50 sm:text-sm">{rotulo}</dt>
      <dd className={cx("letreiro mt-1.5 text-xl tabular-nums sm:text-3xl", alerta && "text-bola")}>
        {children}
      </dd>
      {detalhe && <dd className="mt-1.5 text-xs text-marca-50">{detalhe}</dd>}
    </div>
  );
}

/** Despesa e receita de um item, previstas e realizadas. */
function LinhaQuadro({
  valores: v,
  children,
}: {
  valores: {
    previsto: number;
    realizado: number;
    diferenca: number;
    receitaPrevista: number;
    receitaRecebida: number;
  };
  children: React.ReactNode;
}) {
  const semReceita = !v.receitaPrevista && !v.receitaRecebida;
  const valor = (rotulo: string, n: number, posicao: string, esconder = false) => (
    <td
      className={cx(
        "px-3 py-2 text-right whitespace-nowrap tabular-nums max-sm:flex max-sm:justify-between max-sm:px-4 max-sm:py-1",
        posicao,
        esconder && "max-sm:hidden",
      )}
    >
      <span className="text-xs font-normal text-slate-500 sm:hidden">{rotulo}</span>
      {n ? formatBRL(n) : "—"}
    </td>
  );
  return (
    <tr className="max-sm:grid max-sm:grid-cols-2 max-sm:py-1.5">
      <td className="px-4 py-2.5 max-sm:col-span-2 max-sm:py-1">{children}</td>
      {valor("Despesa", v.previsto, "max-sm:col-start-1 max-sm:row-start-2")}
      {valor("Receita", v.receitaPrevista, "max-sm:col-start-1 max-sm:row-start-3", semReceita)}
      {valor("Despesa", v.realizado, "max-sm:col-start-2 max-sm:row-start-2")}
      {valor("Receita", v.receitaRecebida, "max-sm:col-start-2 max-sm:row-start-3", semReceita)}
      <td
        className={cx(
          "px-4 py-2 text-right whitespace-nowrap tabular-nums max-sm:col-span-2 max-sm:row-start-4 max-sm:py-1",
          v.diferenca < 0 ? "text-red-700" : "text-slate-600",
        )}
      >
        <span className="text-xs font-normal text-slate-500 sm:hidden">Diferença </span>
        {formatBRL(v.diferenca)}
      </td>
    </tr>
  );
}

export default async function ProjetoPage({ params }: PageProps<"/projetos/[id]">) {
  const { id } = await params;
  const [projeto, categorias] = await Promise.all([buscarProjeto(id), listarCategorias()]);
  if (!projeto) notFound();

  const nomeCat = nomesDeCategorias(categorias);
  const ordem = new Map(categorias.map((c) => [c.id, c.ordem]));
  const itens = [...projeto.orcamento].sort(
    (a, b) => (ordem.get(a.categoria_id) ?? 0) - (ordem.get(b.categoria_id) ?? 0),
  );
  const t = totaisOrcamento(itens, projeto.diarias_valor);
  const comp = quadroDoProjeto(itens, projeto.despesas, projeto.receitas);
  // Itens para ligar uma receita: os do projeto primeiro, depois as outras categorias.
  const doProjeto = new Set(comp.linhas.map((l) => l.categoria_id));
  const itensReceita = categorias
    .filter((c) => c.ativo || doProjeto.has(c.id))
    .map((c) => ({ id: c.id, nome: nomeCat.get(c.id) ?? c.nome }))
    .sort(
      (a, b) =>
        Number(doProjeto.has(b.id)) - Number(doProjeto.has(a.id)) || a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const maior = Math.max(1, ...comp.linhas.flatMap((l) => [l.previsto, l.realizado]));
  const nomeAdiant = new Map(projeto.adiantamentos.map((a) => [a.id, a.responsavel]));
  const numero = numeroProjeto(projeto.numero, projeto.ano);
  const periodo = [formatDate(projeto.data_inicio), formatDate(projeto.data_fim)]
    .filter(Boolean)
    .join(" a ");
  const publico = [
    projeto.qtd_atletas != null && `${projeto.qtd_atletas} atletas`,
    projeto.qtd_comissao != null && `${projeto.qtd_comissao} da comissão técnica`,
  ]
    .filter(Boolean)
    .join(" e ");

  return (
    <>
      <section className="faixa mb-6 lg:mb-8">
        <FundoQuadra />
        <div className="pt-6 lg:pt-8">
          <Voltar href={`/projetos?ano=${projeto.ano}`} rotulo="Projetos" />
          <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-end">
            <p className="letreiro text-[clamp(4rem,21vw,6rem)] lg:text-[8.5rem]">
              {String(projeto.numero).padStart(3, "0")}
              <span className="align-top text-[0.32em] text-bola">
                -{String(projeto.ano % 100).padStart(2, "0")}
              </span>
            </p>
            <div className="min-w-0 lg:pb-3">
              <h1 className="text-2xl leading-tight font-bold text-balance sm:text-3xl">
                {projeto.competicao}
              </h1>
              <p className="mt-2 text-marca-50">
                {[projeto.modalidade?.nome, projeto.etapa].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-slate-900 lg:pb-3">
              <MudarSituacao key={projeto.situacao} id={projeto.id} situacao={projeto.situacao} />
              <Link
                href={`/projetos/${projeto.id}/editar`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/50 px-4 text-sm font-semibold text-white transition-colors hover:bg-marca-900"
              >
                <Pencil size={14} aria-hidden /> Editar
              </Link>
            </div>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/25 py-5 lg:grid-cols-4 lg:py-6">
          <Placar rotulo="Custo previsto do clube">{formatBRL(t.custoClube)}</Placar>
          <Placar rotulo="Despesas previstas">{formatBRL(comp.previsto)}</Placar>
          <Placar
            rotulo="Despesas lançadas"
            detalhe={
              comp.receitaRecebida > 0 &&
              (comp.cmpReal > 0
                ? `${formatBRL(comp.cmpReal)} do clube + ${formatBRL(comp.receitaRecebida)} de receitas`
                : `${formatBRL(comp.receitaRecebida)} de receitas recebidas`)
            }
          >
            {formatBRL(comp.realizado)}
          </Placar>
          <Placar rotulo={comp.diferenca < 0 ? "Passou do previsto" : "Ainda disponível"} alerta={comp.diferenca < 0}>
            {formatBRL(Math.abs(comp.diferenca))}
          </Placar>
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-6">
        <div className="min-w-0 space-y-4 lg:space-y-6">
          <Card className="p-4">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dado rotulo="Período">{periodo}</Dado>
              <Dado rotulo="Local">{[projeto.cidade, projeto.uf].filter(Boolean).join(" - ")}</Dado>
              <Dado rotulo="Público envolvido">{publico}</Dado>
              <Dado rotulo="Responsável">{projeto.responsavel}</Dado>
              <Dado rotulo="Data do projeto">{formatDate(projeto.data_projeto)}</Dado>
            </dl>
            {(projeto.justificativa || projeto.objetivos || projeto.atletas || projeto.observacoes) && (
              <dl className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                <Dado rotulo="Justificativa">{projeto.justificativa}</Dado>
                <Dado rotulo="Objetivos e metas">{projeto.objetivos}</Dado>
                <Dado rotulo="Atletas">{projeto.atletas}</Dado>
                <Dado rotulo="Observações">{projeto.observacoes}</Dado>
              </dl>
            )}
          </Card>

          <Card>
            <h2 className="border-b border-slate-200 px-4 py-3 text-lg font-bold tracking-tight">
              Previsto x realizado
            </h2>
            {comp.linhas.length ? (
              <div className="overflow-x-auto">
                {/* No celular: nome e diferença em cima, previsto à esquerda e realizado à direita. */}
                <table className="w-full text-sm max-sm:block">
                  <thead className="text-xs text-slate-500 max-sm:block">
                    <tr className="max-sm:grid max-sm:grid-cols-2">
                      <th rowSpan={2} className="px-4 py-2 text-left align-bottom font-medium max-sm:hidden">
                        Item
                      </th>
                      <th colSpan={2} className="px-4 pt-2 text-right font-semibold max-sm:pb-2 sm:border-l sm:border-slate-100 sm:text-center">
                        Previsto
                      </th>
                      <th colSpan={2} className="px-4 pt-2 text-right font-semibold max-sm:pb-2 sm:border-l sm:border-slate-100 sm:text-center">
                        Realizado
                      </th>
                      <th rowSpan={2} className="px-4 py-2 text-right align-bottom font-medium max-sm:hidden sm:border-l sm:border-slate-100">
                        Diferença
                      </th>
                    </tr>
                    <tr className="max-sm:hidden">
                      <th className="px-3 py-2 text-right font-medium sm:border-l sm:border-slate-100">Despesa</th>
                      <th className="px-3 py-2 text-right font-medium">Receita</th>
                      <th className="px-3 py-2 text-right font-medium sm:border-l sm:border-slate-100">Despesa</th>
                      <th className="px-3 py-2 text-right font-medium">Receita</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 max-sm:block">
                    {comp.linhas.map((l) => (
                      <LinhaQuadro key={l.categoria_id} valores={l}>
                        {l.categoria_id === SEM_ITEM ? ROTULO_SEM_ITEM : (nomeCat.get(l.categoria_id) ?? "—")}
                        {(l.previsto > 0 || l.realizado > 0) && (
                          <BarraItem previsto={l.previsto} realizado={l.realizado} maior={maior} />
                        )}
                      </LinhaQuadro>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-slate-200 font-semibold max-sm:block">
                    <LinhaQuadro valores={comp}>Total</LinhaQuadro>
                    <tr className="border-t border-slate-200 bg-slate-50 max-sm:grid max-sm:grid-cols-2">
                      <td className="px-4 py-2.5 max-sm:col-span-2 max-sm:pb-0">
                        Custo CMP
                        <span className="block text-xs font-normal text-slate-500">despesas − receitas</span>
                      </td>
                      <td colSpan={2} className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums max-sm:px-4">
                        {formatBRL(comp.cmpPrevisto)}
                      </td>
                      <td colSpan={2} className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums max-sm:px-4">
                        {formatBRL(comp.cmpReal)}
                      </td>
                      <td
                        className={cx(
                          "px-4 py-2.5 text-right whitespace-nowrap tabular-nums max-sm:col-span-2 max-sm:pt-0",
                          comp.saldo < 0 && "text-red-700",
                        )}
                      >
                        <span className="font-normal text-slate-500 sm:hidden">Saldo </span>
                        {formatBRL(comp.saldo)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="p-4 text-sm text-slate-500">Nenhum item no orçamento.</p>
            )}
            <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">
              Diferença = despesa prevista − realizada. Em vermelho, gastou mais do que o previsto.
            </p>
          </Card>

          <Receitas
            projetoId={projeto.id}
            receitas={projeto.receitas}
            itens={itensReceita}
            nomes={Object.fromEntries(nomeCat)}
          />

          <Card id="despesas" className="scroll-mt-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
                <Receipt size={16} aria-hidden /> Despesas ({projeto.despesas.length})
              </h2>
              <Link
                href={`/projetos/${projeto.id}/despesas/nova`}
                className="hidden min-h-10 items-center gap-1 rounded-lg bg-bola px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-bola-forte lg:inline-flex"
              >
                <Plus size={14} /> Lançar despesa
              </Link>
            </div>
            {projeto.despesas.length ? (
              <ul className="divide-y divide-slate-100">
                {projeto.despesas.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50">
                    <Link
                      href={`/projetos/${projeto.id}/despesas/${d.id}`}
                      className="min-w-0 flex-1"
                      title="Editar"
                    >
                      <p className="truncate text-sm font-semibold hover:underline">
                        {d.fornecedor}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {formatDate(d.data)} · {nomeCat.get(d.categoria_id) ?? "—"} ·{" "}
                        {d.adiantamento_id
                          ? `adiant. ${nomeAdiant.get(d.adiantamento_id) ?? ""}`
                          : "pago pelo clube"}
                        {d.descricao ? ` · ${d.descricao}` : ""}
                      </p>
                    </Link>
                    {d.nota_url ? (
                      <a
                        href={d.nota_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Abrir nota"
                        title="Abrir nota"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-marca-800"
                      >
                        <FileText size={16} />
                      </a>
                    ) : (
                      <span className="text-xs text-amber-700" title="Nota não anexada">
                        sem nota
                      </span>
                    )}
                    <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatBRL(d.valor)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-slate-500">
                Nenhuma despesa lançada. Use “Lançar despesa” para cada nota da viagem.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:space-y-6">
          <Card className="p-4">
            <h2 className="mb-3 text-lg font-bold tracking-tight">Quem paga a conta</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
              <dt className="text-slate-600">Despesas previstas</dt>
              <dd className="text-right tabular-nums">{formatBRL(t.despesas)}</dd>
              <dt className="text-slate-600">Receitas previstas</dt>
              <dd className="text-right tabular-nums">− {formatBRL(t.receitas)}</dd>
              <dt className="text-slate-600">Custo CMP previsto</dt>
              <dd className="text-right tabular-nums">{formatBRL(t.custoCmp)}</dd>
              <dt className="text-slate-600">
                Diárias
                {projeto.diarias_tecnicos > 0 && (
                  <span className="text-xs text-slate-400">
                    {" "}
                    ({projeto.diarias_tecnicos} téc. × {projeto.diarias_dias} dias)
                  </span>
                )}
              </dt>
              <dd className="text-right tabular-nums">{formatBRL(t.diarias)}</dd>
              <dt className="mt-1 border-t border-slate-200 pt-1 font-semibold">Custo previsto do clube</dt>
              <dd className="mt-1 border-t border-slate-200 pt-1 text-right font-semibold tabular-nums">
                {formatBRL(t.custoClube)}
              </dd>
              <dt className="mt-3 text-slate-600">Despesas lançadas</dt>
              <dd className="mt-3 text-right tabular-nums">
                {formatBRL(comp.realizado)}
                {comp.previsto > 0 && (
                  <span className="block text-xs text-slate-400">
                    {formatPercent(comp.realizado / comp.previsto)} do previsto
                  </span>
                )}
              </dd>
              <dt className="text-slate-600">Receitas recebidas</dt>
              <dd className="text-right tabular-nums">− {formatBRL(comp.receitaRecebida)}</dd>
              <dt className="mt-1 border-t border-slate-200 pt-1 font-semibold">Custo CMP real</dt>
              <dd className="mt-1 border-t border-slate-200 pt-1 text-right font-semibold tabular-nums">
                {formatBRL(comp.cmpReal)}
              </dd>
            </dl>
          </Card>
          <Adiantamentos
            projetoId={projeto.id}
            adiantamentos={projeto.adiantamentos}
            despesas={projeto.despesas}
            responsavelPadrao={projeto.responsavel}
          />
          <Prestacao
            projetoId={projeto.id}
            numero={numero}
            situacao={projeto.situacao}
            conferidaEm={projeto.prestacao_conferida_em}
            pendencias={pendenciasPrestacao(projeto)}
          />
          <Anexos projetoId={projeto.id} anexos={projeto.anexos} />
        </div>
      </div>

      {/* A ação mais usada em viagem, sempre ao alcance do polegar. */}
      <Link
        href={`/projetos/${projeto.id}/despesas/nova`}
        className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 inline-flex min-h-13 items-center gap-2 rounded-full bg-bola px-5 font-bold text-slate-900 shadow-lg shadow-marca-950/25 lg:hidden"
      >
        <Plus size={20} aria-hidden /> Lançar despesa
      </Link>
    </>
  );
}
