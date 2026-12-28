"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { ActionForm, SubmitButton, type FormState } from "@/components/form";
import { Card, Input, Select, inputClass, cx } from "@/components/ui";
import type { Categoria, Modalidade, Projeto } from "@/lib/dados";
import { formatBRL, parseBRL } from "@/lib/format";
import { numeroProjeto, SITUACOES, totaisOrcamento } from "@/lib/projetos";

type Linha = { chave: number; categoria_id: string; despesa: string; receita: string };

function paraCampo(v: number) {
  return v ? v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
}

let seq = 0;
const novaLinha = (): Linha => ({ chave: ++seq, categoria_id: "", despesa: "", receita: "" });

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 text-lg font-bold tracking-tight">{titulo}</h2>
      {children}
    </Card>
  );
}

function Campo({
  rotulo,
  className,
  children,
}: {
  rotulo: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1 block text-[13px] font-medium text-slate-600">{rotulo}</span>
      {children}
    </label>
  );
}

export function FormularioProjeto({
  action,
  modalidades,
  categorias,
  projeto,
  numeroSugerido,
}: {
  action: (p: FormState, f: FormData) => Promise<FormState>;
  modalidades: Modalidade[];
  categorias: Categoria[];
  projeto?: Projeto;
  numeroSugerido?: string;
}) {
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    projeto?.orcamento.length
      ? projeto.orcamento.map((o) => ({
          chave: ++seq,
          categoria_id: o.categoria_id,
          despesa: paraCampo(o.despesa_prevista),
          receita: paraCampo(o.receita_prevista),
        }))
      : [novaLinha(), novaLinha(), novaLinha()],
  );
  const [diarias, setDiarias] = useState(paraCampo(projeto?.diarias_valor ?? 0));

  const totais = totaisOrcamento(
    linhas.map((l) => ({
      despesa_prevista: parseBRL(l.despesa) ?? 0,
      receita_prevista: parseBRL(l.receita) ?? 0,
    })),
    parseBRL(diarias) ?? 0,
  );

  // Categorias ativas em ordem alfabética, com subcategorias como "Sub (Pai)". Mantém a categoria
  // já usada no projeto mesmo que tenha sido desativada depois.
  const usadas = new Set(projeto?.orcamento.map((o) => o.categoria_id));
  const nomePai = new Map(categorias.map((c) => [c.id, c.nome]));
  const opcoesCat = categorias
    .filter((c) => c.ativo || usadas.has(c.id))
    .map((c) => ({
      id: c.id,
      nome: c.parent_id ? `${c.nome} (${nomePai.get(c.parent_id)})` : c.nome,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const modalidadesAtivas = modalidades.filter(
    (m) => m.ativo || m.id === projeto?.modalidade_id,
  );

  function mudar(chave: number, campo: keyof Linha, valor: string) {
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)));
  }

  return (
    <ActionForm action={action} className="space-y-4">
      {projeto && <input type="hidden" name="id" value={projeto.id} />}

      <Secao titulo="Identificação">
        <div className="grid gap-3 sm:grid-cols-4">
          <Campo rotulo="Número do projeto">
            <Input
              name="numero"
              required
              placeholder="171-26"
              defaultValue={projeto ? numeroProjeto(projeto.numero, projeto.ano) : numeroSugerido}
            />
          </Campo>
          <Campo rotulo="Data do projeto">
            <Input type="date" name="data_projeto" defaultValue={projeto?.data_projeto ?? ""} />
          </Campo>
          <Campo rotulo="Modalidade" className="sm:col-span-2">
            <Select name="modalidade_id" required defaultValue={projeto?.modalidade_id ?? ""}>
              <option value="" disabled>
                Escolha…
              </option>
              {modalidadesAtivas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </Select>
          </Campo>
          <Campo rotulo="Competição ou evento" className="sm:col-span-3">
            <Input
              name="competicao"
              required
              placeholder="Campeonato Estadual Paranaense Sub 19 – Feminino"
              defaultValue={projeto?.competicao}
            />
          </Campo>
          <Campo rotulo="Etapa">
            <Input name="etapa" placeholder="4ª etapa" defaultValue={projeto?.etapa ?? ""} />
          </Campo>
          {!projeto && (
            <Campo rotulo="Situação inicial">
              <Select name="situacao" defaultValue="elaboracao">
                {SITUACOES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.rotulo}
                  </option>
                ))}
              </Select>
            </Campo>
          )}
        </div>
      </Secao>

      <Secao titulo="Local, datas e pessoas">
        <div className="grid gap-3 sm:grid-cols-4">
          <Campo rotulo="Cidade" className="sm:col-span-2">
            <Input name="cidade" placeholder="Chopinzinho" defaultValue={projeto?.cidade ?? ""} />
          </Campo>
          <Campo rotulo="UF">
            <Input
              name="uf"
              maxLength={2}
              placeholder="PR"
              className="uppercase"
              defaultValue={projeto?.uf ?? ""}
            />
          </Campo>
          <div className="hidden sm:block" />
          <Campo rotulo="Início">
            <Input type="date" name="data_inicio" defaultValue={projeto?.data_inicio ?? ""} />
          </Campo>
          <Campo rotulo="Término">
            <Input type="date" name="data_fim" defaultValue={projeto?.data_fim ?? ""} />
          </Campo>
          <Campo rotulo="Responsável (professor)" className="sm:col-span-2">
            <Input name="responsavel" defaultValue={projeto?.responsavel ?? ""} />
          </Campo>
          <Campo rotulo="Atletas (quantidade)">
            <Input
              type="number"
              min={0}
              name="qtd_atletas"
              defaultValue={projeto?.qtd_atletas ?? ""}
            />
          </Campo>
          <Campo rotulo="Comissão técnica">
            <Input
              type="number"
              min={0}
              name="qtd_comissao"
              defaultValue={projeto?.qtd_comissao ?? ""}
            />
          </Campo>
          <Campo rotulo="Nomes dos atletas (opcional, um por linha)" className="sm:col-span-4">
            <textarea
              name="atletas"
              rows={3}
              className={inputClass}
              defaultValue={projeto?.atletas ?? ""}
            />
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Justificativa e objetivos">
        <div className="grid gap-3">
          <Campo rotulo="Justificativa">
            <textarea
              name="justificativa"
              rows={4}
              className={inputClass}
              defaultValue={projeto?.justificativa ?? ""}
            />
          </Campo>
          <Campo rotulo="Objetivos e metas">
            <Input
              name="objetivos"
              placeholder="Ficar entre os 4 melhores do estado"
              defaultValue={projeto?.objetivos ?? ""}
            />
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Custos do projeto (orçamento previsto)">
        <div className="hidden grid-cols-[1fr_9rem_9rem_2.5rem] gap-2 px-1 pb-1 text-xs font-medium text-slate-600 sm:grid">
          <span>Item</span>
          <span>Despesa (R$)</span>
          <span>Receita (R$)</span>
          <span />
        </div>
        <ul className="space-y-3 sm:space-y-2">
          {linhas.map((l, i) => (
            <li
              key={l.chave}
              className="grid grid-cols-[1fr_1fr_2.5rem] gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-[1fr_9rem_9rem_2.5rem] sm:border-0 sm:p-0"
            >
              <Select
                name="orc_categoria"
                aria-label={`Categoria do item ${i + 1}`}
                value={l.categoria_id}
                onChange={(e) => mudar(l.chave, "categoria_id", e.target.value)}
                className="col-span-3 sm:col-span-1"
              >
                <option value="">Escolha a categoria…</option>
                {opcoesCat.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </Select>
              <Input
                name="orc_despesa"
                inputMode="decimal"
                placeholder="Despesa"
                aria-label={`Despesa prevista do item ${i + 1}`}
                value={l.despesa}
                onChange={(e) => mudar(l.chave, "despesa", e.target.value)}
              />
              <Input
                name="orc_receita"
                inputMode="decimal"
                placeholder="Receita"
                aria-label={`Receita prevista do item ${i + 1}`}
                value={l.receita}
                onChange={(e) => mudar(l.chave, "receita", e.target.value)}
              />
              <button
                type="button"
                aria-label={`Remover item ${i + 1}`}
                onClick={() =>
                  setLinhas((ls) => {
                    const resto = ls.filter((x) => x.chave !== l.chave);
                    return resto.length ? resto : [novaLinha()];
                  })
                }
                className="flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setLinhas((ls) => [...ls, novaLinha()])}
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-marca-800 hover:underline"
        >
          <Plus size={16} /> Adicionar item
        </button>

        <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4">
          <Campo rotulo="Diárias: técnicos">
            <Input
              type="number"
              min={0}
              name="diarias_tecnicos"
              defaultValue={projeto?.diarias_tecnicos || ""}
            />
          </Campo>
          <Campo rotulo="Diárias: dias">
            <Input
              type="number"
              min={0}
              name="diarias_dias"
              defaultValue={projeto?.diarias_dias || ""}
            />
          </Campo>
          <Campo rotulo="Valor total das diárias (R$)" className="sm:col-span-2">
            <Input
              name="diarias_valor"
              inputMode="decimal"
              placeholder="0,00"
              value={diarias}
              onChange={(e) => setDiarias(e.target.value)}
            />
          </Campo>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-[1fr_auto]">
          <dt className="text-slate-600">Total de despesas</dt>
          <dd className="text-right tabular-nums">{formatBRL(totais.despesas)}</dd>
          <dt className="text-slate-600">Total de receitas</dt>
          <dd className="text-right tabular-nums">− {formatBRL(totais.receitas)}</dd>
          <dt className="text-slate-600">Custo CMP previsto</dt>
          <dd className="text-right tabular-nums">{formatBRL(totais.custoCmp)}</dd>
          <dt className="text-slate-600">Diárias</dt>
          <dd className="text-right tabular-nums">+ {formatBRL(totais.diarias)}</dd>
          <dt className="font-semibold">Custo previsto do clube</dt>
          <dd className="text-right font-semibold tabular-nums">{formatBRL(totais.custoClube)}</dd>
        </dl>
      </Secao>

      <Secao titulo="Observações">
        <textarea
          name="observacoes"
          rows={3}
          aria-label="Observações"
          className={inputClass}
          defaultValue={projeto?.observacoes ?? ""}
        />
      </Secao>

      <div className="flex justify-end gap-2">
        <Link
          href={projeto ? `/projetos/${projeto.id}` : "/projetos"}
          className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
        >
          Cancelar
        </Link>
        <SubmitButton>{projeto ? "Salvar alterações" : "Criar projeto"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

