import { PDFDocument, StandardFonts, degrees } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import type { Despesa, Projeto } from "./dados";
import { pendenciasPrestacao, textoPdf } from "./prestacao";
import { gerarPrestacaoPdf } from "./prestacao-pdf";

const despesa = (id: string, mais: Partial<Despesa> = {}): Despesa => ({
  id,
  categoria_id: "c1",
  adiantamento_id: "a1",
  data: "2026-11-11",
  fornecedor: "Churrascaria São João",
  cnpj: "11222333000181",
  numero_nota: "123",
  descricao: null,
  valor: 100,
  nota_caminho: `p/despesas/${id}`,
  nota_nome: null,
  nota_mime: null,
  nota_tamanho: null,
  nota_url: null,
  ...mais,
});
const adiantamento = {
  id: "a1",
  responsavel: "Luis",
  data: null,
  valor: 300,
  valor_devolvido: null as number | null,
  data_devolucao: null,
  observacoes: null,
};
const projeto = (mais: Partial<Projeto>) =>
  ({
    numero: 171,
    ano: 2026,
    competicao: "Estadual 🏐 Sub 19",
    modalidade: { id: "m", nome: "Vôlei", centro: null },
    orcamento: [{ id: "o", categoria_id: "c1", despesa_prevista: 80, receita_prevista: 0 }],
    diarias_valor: 0,
    despesas: [],
    adiantamentos: [],
    receitas: [],
    ...mais,
  }) as unknown as Projeto;

describe("pendenciasPrestacao", () => {
  it("aponta despesa sem nota e valor a devolver", () => {
    const despesas = [despesa("1"), despesa("2", { nota_caminho: null })];
    expect(pendenciasPrestacao({ despesas, adiantamentos: [adiantamento] })).toEqual([
      "1 despesa sem nota",
      "Luis precisa devolver R$ 100,00",
    ]);
  });
  it("aponta quando o clube deve ao professor", () => {
    const despesas = [despesa("1", { valor: 350 })];
    expect(pendenciasPrestacao({ despesas, adiantamentos: [adiantamento] })).toEqual([
      "Clube deve R$ 50,00 a Luis",
    ]);
  });
  it("não aponta nada com notas e devolução acertadas", () => {
    const despesas = [despesa("1")];
    const adiantamentos = [{ ...adiantamento, valor_devolvido: 200 }];
    expect(pendenciasPrestacao({ despesas, adiantamentos })).toEqual([]);
  });
  it("avisa quando não há despesas", () => {
    expect(pendenciasPrestacao({ despesas: [], adiantamentos: [] })).toHaveLength(1);
  });
});

describe("textoPdf", () => {
  it("mantém acentos e troca o que a fonte não tem", () => {
    expect(textoPdf("Ação\n nº 1 – “ok” € −5 🏐")).toBe("Ação nº 1 – “ok” € -5 ?");
    expect(textoPdf("Sa\u0303o")).toBe("São");
  });
});

describe("gerarPrestacaoPdf", () => {
  async function pdfDeNota(paginas: number, girar = 0) {
    const doc = await PDFDocument.create();
    const fonte = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 0; i < paginas; i++) {
      const pg = doc.addPage([300, 500]);
      pg.drawText("nota", { x: 20, y: 400, font: fonte });
      pg.setRotation(degrees(girar));
    }
    return doc.save();
  }
  const gerar = (p: Projeto, baixar: Parameters<typeof gerarPrestacaoPdf>[1]) =>
    gerarPrestacaoPdf({ projeto: p, categorias: { c1: "Alimentação" } }, baixar, "2026-12-28");
  const paginas = async (pdf: Uint8Array) => (await PDFDocument.load(pdf)).getPageCount();

  it("inclui todas as páginas das notas, na ordem das despesas", async () => {
    const pedidas: string[] = [];
    const p = projeto({ despesas: [despesa("1"), despesa("2"), despesa("3", { nota_caminho: null })] });
    const r = await gerar(p, async (d) => {
      pedidas.push(d.id);
      return { tipo: "pdf", bytes: await pdfDeNota(d.id === "1" ? 2 : 1, 90) };
    });
    expect(r.falhas).toEqual([]);
    expect(pedidas).toEqual(["1", "2"]);
    expect(await paginas(r.pdf)).toBe(1 + 3);
  });
  it("nota que não abre vira uma página de aviso, sem perder as outras", async () => {
    const p = projeto({ despesas: [despesa("1"), despesa("2"), despesa("3")] });
    const r = await gerar(p, async (d) => {
      if (d.id === "1") return null;
      return { tipo: "pdf", bytes: d.id === "2" ? new Uint8Array([1, 2, 3]) : await pdfDeNota(1) };
    });
    expect(r.falhas).toEqual(["Nota 1 (Churrascaria São João)", "Nota 2 (Churrascaria São João)"]);
    expect(await paginas(r.pdf)).toBe(1 + 3);
  });
  it("aceita receitas com e sem item", async () => {
    const receita = { id: "r", origem: "pais", descricao: null, data: "2026-11-01", valor: 40 };
    const receitas = [
      { ...receita, categoria_id: "c1" },
      { ...receita, categoria_id: null, origem: "projeto_receita", descricao: "Colônia de férias" },
    ];
    const r = await gerar(projeto({ receitas }), async () => null);
    expect(await paginas(r.pdf)).toBe(1);
  });
  it("aceita muitas despesas e textos longos", async () => {
    const despesas = Array.from({ length: 80 }, (_, i) =>
      despesa(String(i), { nota_caminho: null, fornecedor: "X".repeat(120), descricao: "almoço ".repeat(30) }),
    );
    const r = await gerar(projeto({ despesas }), async () => null);
    expect(await paginas(r.pdf)).toBeGreaterThan(5);
  });
});
