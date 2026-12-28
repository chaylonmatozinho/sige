// Gastos por modalidade e categoria (H22, H23), sem depender do banco
// (testado em gastos.test.ts).

import { escolherAno } from "./ano";
import { formatDate } from "./format";

export const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
] as const;

export type Gasto = {
  id: string;
  projeto_id: string;
  /** Número no padrão 171-26. */
  projeto: string;
  competicao: string;
  modalidade_id: string;
  categoria_id: string;
  data: string;
  fornecedor: string;
  cnpj: string | null;
  numero_nota: string | null;
  descricao: string | null;
  valor: number;
};

type Params = Record<string, string | string[] | undefined>;
type ModalidadeBase = { id: string; nome: string; centro_custo_id: string | null };
type CategoriaBase = { id: string; nome: string; parent_id: string | null };

function arred(n: number) {
  return Math.round(n * 100) / 100;
}

export function somar(gastos: { valor: number }[]): number {
  return arred(gastos.reduce((s, g) => s + g.valor, 0));
}

// ---------- Período ----------

export type Periodo =
  | { tipo: "ano"; ano: number; mes: number | null; de: string; ate: string }
  | { tipo: "datas"; de: string; ate: string };

function lerData(v: string | string[] | undefined): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : null;
}

/**
 * Período pedido na URL: `de` e `ate` (as duas datas entram na conta), ou
 * `ano` com `mes` opcional. Sem nada válido, vale o ano escolhido por escolherAno.
 */
export function lerPeriodo(params: Params, anos: number[], hoje?: number): Periodo {
  const a = lerData(params.de);
  const b = lerData(params.ate);
  if (a && b) return a <= b ? { tipo: "datas", de: a, ate: b } : { tipo: "datas", de: b, ate: a };
  const ano = escolherAno(params.ano, anos, hoje);
  const m = Number(params.mes);
  const mes = typeof params.mes === "string" && Number.isInteger(m) && m >= 1 && m <= 12 ? m : null;
  if (!mes) return { tipo: "ano", ano, mes, de: `${ano}-01-01`, ate: `${ano}-12-31` };
  const mm = String(mes).padStart(2, "0");
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return { tipo: "ano", ano, mes, de: `${ano}-${mm}-01`, ate: `${ano}-${mm}-${ultimo}` };
}

export function rotuloPeriodo(p: Periodo): string {
  if (p.tipo === "datas") return `${formatDate(p.de)} a ${formatDate(p.ate)}`;
  return p.mes ? `${MESES[p.mes - 1]} de ${p.ano}` : `Ano de ${p.ano}`;
}

export function noPeriodo<T extends { data: string }>(gastos: T[], p: { de: string; ate: string }) {
  return gastos.filter((g) => g.data >= p.de && g.data <= p.ate);
}

/** Total de cada mês, de janeiro a dezembro. */
export function totaisPorMes(gastos: { data: string; valor: number }[]): number[] {
  const meses = Array<number>(12).fill(0);
  for (const g of gastos) meses[Number(g.data.slice(5, 7)) - 1] += g.valor;
  return meses.map(arred);
}

// ---------- Filtros ----------

/** Valor de `centro` para as modalidades sem centro de custo. */
export const SEM_CENTRO = "nenhum";
/** Prefixo de `categoria` para o que foi lançado direto na principal. */
const SO_PRINCIPAL = "so-";

export type Filtro = { modalidade?: string; categoria?: string; centro?: string };

/** Lê os filtros da URL, ignorando os que não existem no cadastro. */
export function lerFiltro(
  params: Params,
  cadastro: { modalidades: { id: string }[]; categorias: { id: string }[]; centros: { id: string }[] },
): Filtro {
  const valido = (v: string | string[] | undefined, lista: { id: string }[], id = v) =>
    typeof v === "string" && lista.some((x) => x.id === id) ? v : undefined;
  const cat = params.categoria;
  return {
    modalidade: valido(params.modalidade, cadastro.modalidades),
    categoria: valido(
      cat,
      cadastro.categorias,
      typeof cat === "string" && cat.startsWith(SO_PRINCIPAL) ? cat.slice(SO_PRINCIPAL.length) : cat,
    ),
    centro: params.centro === SEM_CENTRO ? SEM_CENTRO : valido(params.centro, cadastro.centros),
  };
}

/** Uma categoria principal inclui as subcategorias dela. */
export function filtrarGastos(
  gastos: Gasto[],
  filtro: Filtro,
  modalidades: ModalidadeBase[],
  categorias: CategoriaBase[],
): Gasto[] {
  const centroDe = new Map(modalidades.map((m) => [m.id, m.centro_custo_id]));
  const { modalidade, categoria, centro } = filtro;
  const aceitas =
    categoria === undefined
      ? null
      : categoria.startsWith(SO_PRINCIPAL)
        ? new Set([categoria.slice(SO_PRINCIPAL.length)])
        : new Set([
            categoria,
            ...categorias.filter((c) => c.parent_id === categoria).map((c) => c.id),
          ]);
  return gastos.filter(
    (g) =>
      (!modalidade || g.modalidade_id === modalidade) &&
      (!aceitas || aceitas.has(g.categoria_id)) &&
      (!centro || (centroDe.get(g.modalidade_id) ?? SEM_CENTRO) === centro),
  );
}

/** Nome de cada filtro ligado, para mostrar na tela e na planilha. */
export function rotulosFiltro(
  filtro: Filtro,
  cadastro: {
    modalidades: ModalidadeBase[];
    categorias: CategoriaBase[];
    centros: { id: string; nome: string }[];
  },
): { chave: keyof Filtro; rotulo: string }[] {
  const lista: { chave: keyof Filtro; rotulo: string }[] = [];
  const nome = (l: { id: string; nome: string }[], id: string) =>
    l.find((x) => x.id === id)?.nome ?? "";
  if (filtro.centro) {
    lista.push({
      chave: "centro",
      rotulo:
        filtro.centro === SEM_CENTRO
          ? "Sem centro de custo"
          : `Centro de custo: ${nome(cadastro.centros, filtro.centro)}`,
    });
  }
  if (filtro.modalidade) {
    lista.push({
      chave: "modalidade",
      rotulo: `Modalidade: ${nome(cadastro.modalidades, filtro.modalidade)}`,
    });
  }
  if (filtro.categoria) {
    const direta = filtro.categoria.startsWith(SO_PRINCIPAL);
    const id = direta ? filtro.categoria.slice(SO_PRINCIPAL.length) : filtro.categoria;
    lista.push({
      chave: "categoria",
      rotulo: `Categoria: ${nome(cadastro.categorias, id)}${direta ? " (sem subcategoria)" : ""}`,
    });
  }
  return lista;
}

/** Endereço da tela de gastos com o período e os filtros. */
export function linkGastos(
  p: Periodo | { tipo: "ano"; ano: number; mes?: number | null },
  filtro: Filtro = {},
  extra: Record<string, string> = {},
): string {
  const q = new URLSearchParams();
  if (p.tipo === "datas") {
    q.set("de", p.de);
    q.set("ate", p.ate);
  } else {
    q.set("ano", String(p.ano));
    if (p.mes) q.set("mes", String(p.mes));
  }
  for (const [k, v] of Object.entries({ ...filtro, ...extra })) if (v) q.set(k, v);
  return `/gastos?${q}`;
}

// ---------- Agrupamentos ----------

export type Grupo = { id: string; nome: string; total: number; despesas: number };
export type GrupoCategoria = Grupo & { subs: Grupo[] };

function agrupar(gastos: Gasto[], chave: (g: Gasto) => string, nome: (id: string) => string): Grupo[] {
  const grupos = new Map<string, Gasto[]>();
  for (const g of gastos) {
    const id = chave(g);
    const lista = grupos.get(id);
    if (lista) lista.push(g);
    else grupos.set(id, [g]);
  }
  return [...grupos]
    .map(([id, lista]) => ({ id, nome: nome(id), total: somar(lista), despesas: lista.length }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
}

export function porModalidade(gastos: Gasto[], modalidades: { id: string; nome: string }[]): Grupo[] {
  const nomes = new Map(modalidades.map((m) => [m.id, m.nome]));
  return agrupar(gastos, (g) => g.modalidade_id, (id) => nomes.get(id) ?? "");
}

/** Categoria principal de cada categoria (ela mesma quando não é subcategoria). */
export function principalDe(categorias: CategoriaBase[]): (id: string) => string {
  const pai = new Map(categorias.map((c) => [c.id, c.parent_id]));
  return (id) => pai.get(id) ?? id;
}

/**
 * Soma na categoria principal. `subs` só vem preenchido quando há gasto em
 * subcategoria; o que foi lançado direto na principal vira "Sem subcategoria",
 * para as linhas de dentro fecharem com o total.
 */
export function porCategoria(gastos: Gasto[], categorias: CategoriaBase[]): GrupoCategoria[] {
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]));
  const principal = principalDe(categorias);
  return agrupar(gastos, (g) => principal(g.categoria_id), (id) => nomes.get(id) ?? "").map((grupo) => {
    const dentro = gastos.filter((g) => principal(g.categoria_id) === grupo.id);
    const temSub = dentro.some((g) => g.categoria_id !== grupo.id);
    return {
      ...grupo,
      subs: temSub
        ? agrupar(
            dentro,
            (g) => (g.categoria_id === grupo.id ? SO_PRINCIPAL + grupo.id : g.categoria_id),
            (id) => nomes.get(id) ?? "Sem subcategoria",
          )
        : [],
    };
  });
}
