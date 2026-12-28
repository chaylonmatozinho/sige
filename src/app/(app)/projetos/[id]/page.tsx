import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Files, Pencil, Plus, Receipt } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { formatBRL, formatDate, formatPercent } from "@/lib/format";
import { previstoRealizado } from "@/lib/despesas";
import { iaAtiva } from "@/lib/ia";
import { numeroProjeto, totaisOrcamento } from "@/lib/projetos";
import { Adiantamentos } from "./adiantamentos";
import { Anexos } from "./anexos";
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

export default async function ProjetoPage({ params }: PageProps<"/projetos/[id]">) {
  const { id } = await params;
  const [projeto, categorias] = await Promise.all([buscarProjeto(id), listarCategorias()]);
  if (!projeto) notFound();

  const nomePai = new Map(categorias.map((c) => [c.id, c.nome]));
  const nomeCat = new Map(
    categorias.map((c) => [
      c.id,
      c.parent_id ? `${c.nome} (${nomePai.get(c.parent_id)})` : c.nome,
    ]),
  );
  const ordem = new Map(categorias.map((c) => [c.id, c.ordem]));
  const itens = [...projeto.orcamento].sort(
    (a, b) => (ordem.get(a.categoria_id) ?? 0) - (ordem.get(b.categoria_id) ?? 0),
  );
  const t = totaisOrcamento(itens, projeto.diarias_valor);
  const comp = previstoRealizado(itens, projeto.despesas);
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
      <Link
        href={`/projetos?ano=${projeto.ano}`}
        className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Projetos
      </Link>
      <PageHeader
        titulo={`${numero} · ${projeto.competicao}`}
        descricao={[projeto.modalidade?.nome, projeto.etapa].filter(Boolean).join(" · ")}
      >
        <div className="flex gap-2">
          <MudarSituacao id={projeto.id} situacao={projeto.situacao} />
          <Link
            href={`/projetos/${projeto.id}/editar`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil size={14} /> Editar
          </Link>
        </div>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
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
            <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">
              Previsto x realizado
            </h2>
            {comp.linhas.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500">
                      <th className="px-4 py-2 font-medium">Item</th>
                      <th className="px-4 py-2 text-right font-medium">Previsto</th>
                      <th className="px-4 py-2 text-right font-medium">Realizado</th>
                      <th className="px-4 py-2 text-right font-medium">Diferença</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comp.linhas.map((l) => (
                      <tr key={l.categoria_id}>
                        <td className="px-4 py-2">{nomeCat.get(l.categoria_id) ?? "—"}</td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {l.previsto ? formatBRL(l.previsto) : "—"}
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {l.realizado ? formatBRL(l.realizado) : "—"}
                        </td>
                        <td
                          className={`px-4 py-2 text-right tabular-nums ${l.diferenca < 0 ? "text-red-700" : "text-slate-600"}`}
                        >
                          {formatBRL(l.diferenca)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-slate-200 font-medium">
                    <tr>
                      <td className="px-4 py-2">Total de despesas</td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatBRL(comp.previsto)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatBRL(comp.realizado)}</td>
                      <td
                        className={`px-4 py-2 text-right tabular-nums ${comp.diferenca < 0 ? "text-red-700" : ""}`}
                      >
                        {formatBRL(comp.diferenca)}
                      </td>
                    </tr>
                    {t.receitas > 0 && (
                      <tr className="text-slate-600">
                        <td className="px-4 py-1 font-normal">Receitas previstas</td>
                        <td className="px-4 py-1 text-right font-normal tabular-nums">
                          {formatBRL(t.receitas)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    )}
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="p-4 text-sm text-slate-500">Nenhum item no orçamento.</p>
            )}
            <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">
              Diferença negativa (em vermelho) = gastou mais do que o previsto.
            </p>
          </Card>

          <Card id="despesas" className="scroll-mt-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Receipt size={16} aria-hidden /> Despesas ({projeto.despesas.length})
              </h2>
              <div className="flex flex-wrap justify-end gap-2">
                {iaAtiva() && (
                  <Link
                    href={`/projetos/${projeto.id}/despesas/varias`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Files size={14} /> Várias notas
                  </Link>
                )}
                <Link
                  href={`/projetos/${projeto.id}/despesas/nova`}
                  className="inline-flex items-center gap-1 rounded-lg bg-marca-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-marca-900"
                >
                  <Plus size={14} /> Lançar despesa
                </Link>
              </div>
            </div>
            {projeto.despesas.length ? (
              <ul className="divide-y divide-slate-100">
                {projeto.despesas.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 px-4 py-2">
                    <Link
                      href={`/projetos/${projeto.id}/despesas/${d.id}`}
                      className="min-w-0 flex-1"
                      title="Editar"
                    >
                      <p className="truncate text-sm font-medium text-marca-800 hover:underline">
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
                    <span className="w-24 text-right text-sm tabular-nums">{formatBRL(d.valor)}</span>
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

        <div className="space-y-4">
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold">Custo previsto</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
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
              <dt className="mt-1 border-t border-slate-200 pt-1 font-semibold">Custo do clube</dt>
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
            </dl>
          </Card>
          <Adiantamentos
            projetoId={projeto.id}
            adiantamentos={projeto.adiantamentos}
            despesas={projeto.despesas}
            responsavelPadrao={projeto.responsavel}
          />
          <Anexos projetoId={projeto.id} anexos={projeto.anexos} />
        </div>
      </div>
    </>
  );
}
