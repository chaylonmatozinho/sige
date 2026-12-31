// Regras dos projetos que não dependem do banco (testadas em projetos.test.ts).

/** `cor`: bolinha; `fundo`: tom claro para faixas com texto (Calendário). */
export const SITUACOES = [
  { id: "elaboracao", rotulo: "Em elaboração", cor: "bg-slate-400", fundo: "bg-slate-200" },
  { id: "aprovado", rotulo: "Aprovado", cor: "bg-sky-500", fundo: "bg-sky-100" },
  { id: "em_andamento", rotulo: "Em andamento", cor: "bg-amber-500", fundo: "bg-amber-200" },
  { id: "prestacao_contas", rotulo: "Prestação de contas", cor: "bg-violet-500", fundo: "bg-violet-200" },
  { id: "finalizado", rotulo: "Finalizado", cor: "bg-marca-600", fundo: "bg-marca-100" },
  { id: "cancelado", rotulo: "Cancelado", cor: "bg-red-400", fundo: "bg-red-100" },
] as const;

export type Situacao = (typeof SITUACOES)[number]["id"];

export function ehSituacao(s: unknown): s is Situacao {
  return SITUACOES.some((x) => x.id === s);
}

export function rotuloSituacao(s: string): string {
  return SITUACOES.find((x) => x.id === s)?.rotulo ?? s;
}

/** 171 + 2026 → "171-26" (padrão do departamento). */
export function numeroProjeto(numero: number, ano: number): string {
  return `${String(numero).padStart(3, "0")}-${String(ano % 100).padStart(2, "0")}`;
}

/**
 * Lê o número digitado: "171-26", "171/26", "001/27", "171-2026".
 * Retorna null se não estiver no padrão número-ano.
 */
export function lerNumeroProjeto(texto: string): { numero: number; ano: number } | null {
  const m = /^\s*(\d{1,4})\s*[-/]\s*(\d{2}|\d{4})\s*$/.exec(texto);
  if (!m) return null;
  const numero = Number(m[1]);
  const ano = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
  if (numero < 1 || ano < 2000 || ano > 2100) return null;
  return { numero, ano };
}

export type ItemOrcamento = { despesa_prevista: number; receita_prevista: number };

/**
 * Totais como no formulário do clube:
 * custo CMP previsto = despesas − receitas; custo do clube = custo CMP + diárias.
 */
export function totaisOrcamento(itens: ItemOrcamento[], diarias: number) {
  const despesas = soma(itens.map((i) => Number(i.despesa_prevista)));
  const receitas = soma(itens.map((i) => Number(i.receita_prevista)));
  const custoCmp = arred(despesas - receitas);
  return { despesas, receitas, custoCmp, diarias, custoClube: arred(custoCmp + diarias) };
}

function arred(n: number) {
  return Math.round(n * 100) / 100;
}

function soma(v: number[]) {
  return arred(v.reduce((s, n) => s + (Number.isFinite(n) ? n : 0), 0));
}
