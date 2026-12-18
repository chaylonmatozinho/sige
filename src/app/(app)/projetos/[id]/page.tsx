import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { formatBRL, formatDate } from "@/lib/format";
import { numeroProjeto, totaisOrcamento } from "@/lib/projetos";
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

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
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
              Orçamento previsto
            </h2>
            {itens.length ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500">
                    <th className="px-4 py-2 font-medium">Item</th>
                    <th className="px-4 py-2 text-right font-medium">Despesa</th>
                    <th className="px-4 py-2 text-right font-medium">Receita</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {itens.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2">{nomeCat.get(o.categoria_id) ?? "—"}</td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {formatBRL(o.despesa_prevista)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {o.receita_prevista ? formatBRL(o.receita_prevista) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-200 font-medium">
                  <tr>
                    <td className="px-4 py-2">Total geral</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatBRL(t.despesas)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatBRL(t.receitas)}</td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <p className="p-4 text-sm text-slate-500">Nenhum item no orçamento.</p>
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
            </dl>
          </Card>
          <Anexos projetoId={projeto.id} anexos={projeto.anexos} />
        </div>
      </div>
    </>
  );
}
