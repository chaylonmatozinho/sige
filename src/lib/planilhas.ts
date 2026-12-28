// Planilhas de Excel (H24). Monta só os dados; o arquivo é gerado no navegador
// por planilha-cliente.ts. Os totais vão como valor, não como fórmula, para
// aparecerem também na pré-visualização do celular e do WhatsApp.

import type { Cell, Sheet } from "write-excel-file/browser";
import { nomesDeCategorias, formatarDocumento } from "./despesas";
import {
  MESES,
  porCategoria,
  porModalidade,
  principalDe,
  somar,
  totaisPorMes,
  type Gasto,
} from "./gastos";
import { saldoPeo } from "./orcamento";

type Modalidade = { id: string; nome: string; centro_custo_id: string | null };
type Categoria = { id: string; nome: string; parent_id: string | null };
type Centro = { id: string; nome: string };
export type Cadastro = { modalidades: Modalidade[]; categorias: Categoria[]; centros: Centro[] };
export type Aba = Sheet<Blob>;

const REAIS = '#,##0.00;[Red]-#,##0.00;"-"';
const PERCENTUAL = "0.0%";
const CABECALHO = { fontWeight: "bold", backgroundColor: "#166534", textColor: "#FFFFFF" } as const;
const TOTAL = { fontWeight: "bold", backgroundColor: "#DCFCE7" } as const;

const txt = (value: string | null | undefined, estilo = {}): Cell =>
  value ? { value, type: String, ...estilo } : { value: undefined, ...estilo };
const reais = (value: number, estilo = {}): Cell => ({ value, type: Number, format: REAIS, ...estilo });
const pct = (value: number | null, estilo = {}): Cell =>
  value === null ? { value: undefined, ...estilo } : { value, type: Number, format: PERCENTUAL, ...estilo };
const inteiro = (value: number, estilo = {}): Cell => ({ value, type: Number, format: "0", ...estilo });

const cabecalho = (nomes: string[], textos = 1): Cell[] =>
  nomes.map((n, i) => txt(n, { ...CABECALHO, align: i < textos ? "left" : "right", wrap: true }));

const titulo = (t: string, sub: string): Cell[][] => [
  [txt(t, { fontWeight: "bold", fontSize: 14 })],
  [txt(sub, { textColor: "#475569" })],
  [],
];

const larguras = (...l: number[]) => l.map((width) => ({ width }));

/** Lista de despesas com cabeçalho na primeira linha, pronta para filtrar no Excel. */
function abaDespesas(gastos: Gasto[], { modalidades, categorias, centros }: Cadastro): Aba {
  const modalidade = new Map(modalidades.map((m) => [m.id, m]));
  const centro = new Map(centros.map((c) => [c.id, c.nome]));
  const categoria = nomesDeCategorias(categorias);
  return {
    sheet: "Despesas",
    stickyRowsCount: 1,
    autoFilter: { from: { row: 1, column: 1 }, to: { row: gastos.length + 1, column: 11 } },
    columns: larguras(12, 11, 34, 30, 26, 32, 34, 20, 14, 34, 14),
    data: [
      [
        ...cabecalho(
          ["Data", "Projeto", "Competição", "Modalidade", "Centro de custo", "Categoria",
            "Fornecedor", "CNPJ/CPF", "Nota", "Descrição"],
          10,
        ),
        txt("Valor (R$)", { ...CABECALHO, align: "right" }),
      ],
      ...gastos.map((g) => {
        const m = modalidade.get(g.modalidade_id);
        return [
          { value: new Date(`${g.data}T00:00:00Z`), type: Date, format: "dd/mm/yyyy" },
          txt(g.projeto),
          txt(g.competicao),
          txt(m?.nome),
          txt(m?.centro_custo_id ? centro.get(m.centro_custo_id) : "Sem centro de custo"),
          txt(categoria.get(g.categoria_id)),
          txt(g.fornecedor),
          txt(formatarDocumento(g.cnpj)),
          txt(g.numero_nota),
          txt(g.descricao),
          reais(g.valor),
        ] as Cell[];
      }),
    ],
  };
}

const COLUNAS_MESES = MESES.map((m) => m.slice(0, 3));

/** Linhas de janeiro a dezembro com o total no fim. */
function linhasMensais(
  grupos: { id: string; nome: string }[],
  gastos: Gasto[],
  chave: (g: Gasto) => string,
): Cell[][] {
  const linha = (nome: string, lista: Gasto[], estilo = {}) => [
    txt(nome, estilo),
    ...totaisPorMes(lista).map((v) => reais(v, estilo)),
    reais(somar(lista), estilo),
  ];
  return [
    ...grupos.map((x) => linha(x.nome, gastos.filter((g) => chave(g) === x.id))),
    linha("Total", gastos, TOTAL),
  ];
}

/** Acompanhamento do PEO no ano, com as colunas do relatório do Financeiro. */
export function planilhaCentros(
  ano: number,
  centros: (Centro & { valor_peo: number })[],
  gastos: Gasto[],
  cadastro: Omit<Cadastro, "centros">,
): Aba[] {
  const { modalidades, categorias } = cadastro;
  const centroDe = new Map(modalidades.map((m) => [m.id, m.centro_custo_id]));
  const linha = (nome: string, peo: number, lista: Gasto[], estilo = {}): Cell[] => {
    const s = saldoPeo(peo, somar(lista));
    return [
      txt(nome, estilo),
      reais(s.peo, estilo),
      ...totaisPorMes(lista).map((v) => reais(v, estilo)),
      reais(s.realizado, estilo),
      reais(s.saldo, estilo),
      pct(s.usado, estilo),
      pct(s.usado === null ? null : s.saldo / s.peo, estilo),
    ];
  };
  const semCentro = gastos.filter((g) => !centroDe.get(g.modalidade_id));
  const principal = principalDe(categorias);
  const mensal = (sheet: string, t: string, coluna: string, linhas: Cell[][]): Aba => ({
    sheet,
    stickyRowsCount: 4,
    stickyColumnsCount: 1,
    orientation: "landscape",
    columns: larguras(34, ...Array<number>(12).fill(12), 14),
    data: [
      ...titulo(`${t} em ${ano}`, "Valores em reais, pela data da nota."),
      cabecalho([coluna, ...COLUNAS_MESES, "Total"]),
      ...linhas,
    ],
  });
  return [
    {
      sheet: "Centros de custo",
      stickyRowsCount: 4,
      stickyColumnsCount: 1,
      orientation: "landscape",
      columns: larguras(28, 14, ...Array<number>(12).fill(12), 14, 14, 10, 10),
      data: [
        ...titulo(
          `Acompanhamento do PEO ${ano} por centro de custo`,
          "Valores em reais, pela data da nota. Diárias dos técnicos e receitas ainda não entram.",
        ),
        cabecalho(["Centro de custo", "PEO aprovado", ...COLUNAS_MESES, "Realizado", "Saldo", "% usado", "% saldo"]),
        ...centros.map((c) =>
          linha(c.nome, c.valor_peo, gastos.filter((g) => centroDe.get(g.modalidade_id) === c.id)),
        ),
        ...(semCentro.length ? [linha("Sem centro de custo", 0, semCentro)] : []),
        linha("Total", centros.reduce((s, c) => s + c.valor_peo, 0), gastos, TOTAL),
      ],
    },
    mensal("Modalidades", "Gastos por modalidade", "Modalidade",
      linhasMensais(porModalidade(gastos, modalidades), gastos, (g) => g.modalidade_id)),
    mensal("Categorias", "Gastos por categoria", "Categoria",
      linhasMensais(porCategoria(gastos, categorias), gastos, (g) => principal(g.categoria_id))),
    abaDespesas(gastos, { ...cadastro, centros }),
  ];
}

/** O que está na tela de gastos: por modalidade, por categoria, o cruzamento e as despesas. */
export function planilhaGastos(descricao: string, gastos: Gasto[], cadastro: Cadastro): Aba[] {
  const total = somar(gastos);
  const modalidades = porModalidade(gastos, cadastro.modalidades);
  const categorias = porCategoria(gastos, cadastro.categorias);
  const principal = principalDe(cadastro.categorias);
  const parte = (v: number) => (total ? v / total : null);
  const grupos = (sheet: string, t: string, coluna: string, linhas: Cell[][]): Aba => ({
    sheet,
    stickyRowsCount: 4,
    columns: larguras(40, 14, 12, 12),
    data: [
      ...titulo(t, descricao),
      cabecalho([coluna, "Total (R$)", "% do total", "Despesas"]),
      ...linhas,
      [txt("Total", TOTAL), reais(total, TOTAL), pct(parte(total), TOTAL), inteiro(gastos.length, TOTAL)],
    ],
  });
  const linha = (g: { nome: string; total: number; despesas: number }, estilo = {}): Cell[] => [
    txt(g.nome, estilo),
    reais(g.total),
    pct(parte(g.total)),
    inteiro(g.despesas),
  ];
  return [
    grupos("Por modalidade", "Gastos por modalidade", "Modalidade", modalidades.map((m) => linha(m))),
    // As subcategorias ficam recuadas e já estão somadas na principal.
    grupos("Por categoria", "Gastos por categoria", "Categoria",
      categorias.flatMap((c) => [linha(c), ...c.subs.map((s) => linha(s, { indent: 2, textColor: "#64748B" }))])),
    {
      sheet: "Modalidade x categoria",
      stickyRowsCount: 4,
      stickyColumnsCount: 1,
      orientation: "landscape",
      columns: larguras(34, ...categorias.map(() => 16), 14),
      data: [
        ...titulo("Gastos de cada modalidade por categoria", descricao),
        cabecalho(["Modalidade", ...categorias.map((c) => c.nome), "Total"]),
        ...modalidades.map((m) => {
          const dela = gastos.filter((g) => g.modalidade_id === m.id);
          return [
            txt(m.nome),
            ...categorias.map((c) => reais(somar(dela.filter((g) => principal(g.categoria_id) === c.id)))),
            reais(m.total, { fontWeight: "bold" }),
          ];
        }),
        [txt("Total", TOTAL), ...categorias.map((c) => reais(c.total, TOTAL)), reais(total, TOTAL)],
      ],
    },
    abaDespesas(gastos, cadastro),
  ];
}
