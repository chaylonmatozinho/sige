import { describe, expect, it } from "vitest";
import writeExcelFile from "write-excel-file/universal";
import {
  SEM_CENTRO,
  filtrarGastos,
  lerFiltro,
  lerPeriodo,
  linkGastos,
  noPeriodo,
  porCategoria,
  porModalidade,
  rotuloPeriodo,
  rotulosFiltro,
  totaisPorMes,
  type Gasto,
} from "./gastos";
import { planilhaCentros, planilhaGastos } from "./planilhas";

const modalidades = [
  { id: "volei-f", nome: "Vôlei Feminino", centro_custo_id: "volei" },
  { id: "volei-m", nome: "Vôlei Masculino", centro_custo_id: "volei" },
  { id: "master", nome: "Basquete Master", centro_custo_id: null },
];
const categorias = [
  { id: "alim", nome: "Alimentação", parent_id: null },
  { id: "almoco", nome: "Almoço", parent_id: "alim" },
  { id: "transp", nome: "Transporte", parent_id: null },
];
const centros = [
  { id: "volei", nome: "Vôlei", valor_peo: 100 },
  { id: "tenis", nome: "Tênis", valor_peo: 0 },
];
const gasto = (id: string, modalidade_id: string, categoria_id: string, data: string, valor: number): Gasto => ({
  id, modalidade_id, categoria_id, data, valor,
  projeto_id: "p", projeto: "171-26", competicao: "Copa", fornecedor: "Posto",
  cnpj: null, numero_nota: null, descricao: null,
});
const gastos = [
  gasto("1", "volei-f", "alim", "2026-01-31", 0.1),
  gasto("2", "volei-f", "almoco", "2026-02-01", 0.2),
  gasto("3", "volei-m", "transp", "2026-02-28", 50),
  gasto("4", "master", "transp", "2026-12-31", 30),
];
const ids = (l: Gasto[]) => l.map((g) => g.id).join("");
const filtrar = (f: Parameters<typeof filtrarGastos>[1]) =>
  ids(filtrarGastos(gastos, f, modalidades, categorias));

describe("lerPeriodo", () => {
  it("usa o ano inteiro ou o mês pedido, com o último dia certo", () => {
    expect(lerPeriodo({}, [2026], 2026)).toMatchObject({ de: "2026-01-01", ate: "2026-12-31", mes: null });
    expect(lerPeriodo({ ano: "2028", mes: "2" }, [2026])).toMatchObject({ de: "2028-02-01", ate: "2028-02-29" });
    expect(lerPeriodo({ ano: "2026", mes: "13" }, [2026])).toMatchObject({ mes: null });
  });
  it("aceita duas datas, em qualquer ordem, e ignora data que não existe", () => {
    expect(lerPeriodo({ de: "2026-03-10", ate: "2025-12-01" }, [])).toEqual({
      tipo: "datas", de: "2025-12-01", ate: "2026-03-10",
    });
    expect(lerPeriodo({ de: "2026-02-30", ate: "2026-03-01" }, [2026], 2026).tipo).toBe("ano");
  });
  it("inclui o primeiro e o último dia, e o link volta ao mesmo período", () => {
    const p = lerPeriodo({ ano: "2026", mes: "2" }, []);
    expect(ids(noPeriodo(gastos, p))).toBe("23");
    expect(rotuloPeriodo(p)).toBe("Fevereiro de 2026");
    expect(linkGastos(p, { centro: "volei", modalidade: undefined })).toBe("/gastos?ano=2026&mes=2&centro=volei");
  });
});

describe("filtros", () => {
  it("a categoria principal inclui as subcategorias", () => {
    expect(filtrar({ categoria: "alim" })).toBe("12");
    expect(filtrar({ categoria: "so-alim" })).toBe("1");
    expect(filtrar({ categoria: "almoco" })).toBe("2");
  });
  it("combina modalidade, centro e categoria", () => {
    expect(filtrar({ centro: "volei", categoria: "transp" })).toBe("3");
    expect(filtrar({ centro: SEM_CENTRO })).toBe("4");
  });
  it("ignora filtro que não existe no cadastro", () => {
    const cadastro = { modalidades, categorias, centros };
    expect(lerFiltro({ modalidade: "x", categoria: "so-x", centro: ["volei"] }, cadastro)).toEqual({});
    const f = lerFiltro({ categoria: "so-alim", centro: SEM_CENTRO }, cadastro);
    expect(rotulosFiltro(f, cadastro).map((r) => r.rotulo)).toEqual([
      "Sem centro de custo",
      "Categoria: Alimentação (sem subcategoria)",
    ]);
  });
});

describe("agrupamentos", () => {
  it("soma por modalidade, da maior para a menor", () => {
    expect(porModalidade(gastos, modalidades).map((g) => [g.nome, g.total])).toEqual([
      ["Vôlei Masculino", 50],
      ["Basquete Master", 30],
      ["Vôlei Feminino", 0.3],
    ]);
  });
  it("soma as subcategorias na principal e separa o que ficou sem subcategoria", () => {
    const [transp, alim] = porCategoria(gastos, categorias);
    expect(transp).toMatchObject({ total: 80, despesas: 2, subs: [] });
    expect(alim.total).toBe(0.3);
    expect(alim.subs.map((s) => [s.id, s.nome, s.total])).toEqual([
      ["almoco", "Almoço", 0.2],
      ["so-alim", "Sem subcategoria", 0.1],
    ]);
  });
  it("soma por mês", () => {
    expect(totaisPorMes(gastos)).toEqual([0.1, 50.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30]);
  });
});

describe("planilhas", () => {
  type C = { value?: unknown } | null;
  const valores = (aba: object) =>
    ((aba as { data: C[][] }).data).map((l) => l.map((c) => c?.value ?? null));

  it("centros de custo: meses, realizado, saldo e o gasto sem centro no total", () => {
    const abas = planilhaCentros(2026, centros, gastos, { modalidades, categorias });
    const linhas = valores(abas[0]);
    const zeros = (n: number) => Array(n).fill(0);
    expect(linhas[4]).toEqual(["Vôlei", 100, 0.1, 50.2, ...zeros(10), 50.3, 49.7, 0.503, expect.closeTo(0.497)]);
    expect(linhas[5]).toEqual(["Tênis", 0, ...zeros(12), 0, 0, null, null]);
    expect(linhas[6].slice(0, 2)).toEqual(["Sem centro de custo", 0]);
    expect(linhas[7].slice(-4, -2)).toEqual([80.3, 19.7]);
    // Todas as abas fecham no mesmo total.
    expect(valores(abas[1]).at(-1)!.at(-1)).toBe(80.3);
    expect(valores(abas[2]).at(-1)!.at(-1)).toBe(80.3);
  });
  it("gastos: cruza modalidade com categoria", () => {
    const abas = planilhaGastos("Ano de 2026", gastos, { modalidades, categorias, centros });
    expect(valores(abas[2]).slice(3)).toEqual([
      ["Modalidade", "Transporte", "Alimentação", "Total"],
      ["Vôlei Masculino", 50, 0, 50],
      ["Basquete Master", 30, 0, 30],
      ["Vôlei Feminino", 0, 0.3, 0.3],
      ["Total", 80, 0.3, 80.3],
    ]);
    expect(valores(abas[3])).toHaveLength(5);
  });
  it("gera os dois arquivos sem erro, também sem nenhuma despesa", async () => {
    const cadastro = { modalidades, categorias, centros };
    for (const lista of [gastos, []]) {
      for (const abas of [planilhaCentros(2026, centros, lista, cadastro), planilhaGastos("x", lista, cadastro)]) {
        const xlsx = await writeExcelFile(abas, { worker: false }).toArrayBuffer();
        expect(xlsx.byteLength).toBeGreaterThan(1000);
      }
    }
  });
});
