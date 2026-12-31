// Regras das receitas que não dependem do banco (testadas em receitas.test.ts).

import { previstoRealizado, type DespesaBase } from "./despesas";

/** Mesmos ids da restrição "origem" em projeto_receitas. */
export const ORIGENS = [
  { id: "pais", rotulo: "Pais" },
  { id: "projeto_receita", rotulo: "Projeto de receita" },
  { id: "patrocinio", rotulo: "Patrocínio" },
  { id: "outra", rotulo: "Outra origem" },
] as const;

export type Origem = (typeof ORIGENS)[number]["id"];

export function ehOrigem(s: unknown): s is Origem {
  return ORIGENS.some((o) => o.id === s);
}

export function rotuloOrigem(s: string): string {
  return ORIGENS.find((o) => o.id === s)?.rotulo ?? s;
}

/** Linha das receitas que valem para o projeto todo, sem um item. */
export const SEM_ITEM = "";
export const ROTULO_SEM_ITEM = "Projeto todo (sem item)";

function arred(n: number) {
  return Math.round(n * 100) / 100;
}

/**
 * Previsto x realizado com despesas e receitas por item, como no formulário do
 * clube: custo CMP = despesas − receitas; saldo = custo CMP previsto − real.
 */
export function quadroDoProjeto(
  orcamento: { categoria_id: string; despesa_prevista: number; receita_prevista: number }[],
  despesas: DespesaBase[],
  receitas: { categoria_id: string | null; valor: number }[],
) {
  const comp = previstoRealizado(orcamento, despesas);
  const prevista = new Map<string, number>();
  const recebida = new Map<string, number>();
  const somar = (m: Map<string, number>, id: string, v: number) =>
    m.set(id, arred((m.get(id) ?? 0) + Number(v)));
  for (const o of orcamento) somar(prevista, o.categoria_id, o.receita_prevista);
  for (const r of receitas) somar(recebida, r.categoria_id ?? SEM_ITEM, r.valor);

  // Item que só aparece nas receitas também ganha linha; "sem item" fica no fim.
  const jaTem = new Set(comp.linhas.map((l) => l.categoria_id));
  const novos = [...recebida.keys()]
    .filter((id) => !jaTem.has(id))
    .sort((a, b) => Number(a === SEM_ITEM) - Number(b === SEM_ITEM));
  const linhas = [
    ...comp.linhas,
    ...novos.map((categoria_id) => ({ categoria_id, previsto: 0, realizado: 0, diferenca: 0 })),
  ].map((l) => ({
    ...l,
    receitaPrevista: prevista.get(l.categoria_id) ?? 0,
    receitaRecebida: recebida.get(l.categoria_id) ?? 0,
  }));

  const receitaPrevista = arred(linhas.reduce((s, l) => s + l.receitaPrevista, 0));
  const receitaRecebida = arred(linhas.reduce((s, l) => s + l.receitaRecebida, 0));
  const cmpPrevisto = arred(comp.previsto - receitaPrevista);
  const cmpReal = arred(comp.realizado - receitaRecebida);
  return {
    ...comp,
    linhas,
    receitaPrevista,
    receitaRecebida,
    cmpPrevisto,
    cmpReal,
    saldo: arred(cmpPrevisto - cmpReal),
  };
}
