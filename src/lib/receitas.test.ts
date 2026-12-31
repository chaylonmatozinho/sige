import { describe, expect, it } from "vitest";
import { SEM_ITEM, quadroDoProjeto } from "./receitas";

// Projeto 171-26 do formulário: transporte de 5.500 com 2.250 pagos pelos pais.
const orcamento = [
  { categoria_id: "alim", despesa_prevista: 880, receita_prevista: 0 },
  { categoria_id: "transp", despesa_prevista: 5500, receita_prevista: 2250 },
  { categoria_id: "arb", despesa_prevista: 1250, receita_prevista: 0 },
  { categoria_id: "extra", despesa_prevista: 200, receita_prevista: 0 },
];
const transporte = { categoria_id: "transp", adiantamento_id: null, valor: 5500 };

describe("quadroDoProjeto", () => {
  it("previsto igual ao formulário do clube, sem nada lançado", () => {
    const q = quadroDoProjeto(orcamento, [], []);
    expect(q).toMatchObject({ previsto: 7830, receitaPrevista: 2250, cmpPrevisto: 5580, cmpReal: 0 });
  });
  it("custo CMP real desconta as receitas recebidas", () => {
    const q = quadroDoProjeto(
      orcamento,
      [transporte],
      [
        { categoria_id: "transp", valor: 2000 },
        { categoria_id: "transp", valor: 250.1 },
      ],
    );
    expect(q.linhas[1]).toMatchObject({ realizado: 5500, receitaPrevista: 2250, receitaRecebida: 2250.1 });
    expect(q).toMatchObject({ receitaRecebida: 2250.1, cmpReal: 3249.9, saldo: 2330.1 });
  });
  it("receita sem item, ou de item fora do orçamento, entra no fim e no total", () => {
    const q = quadroDoProjeto(
      orcamento,
      [transporte],
      [
        { categoria_id: null, valor: 1000 },
        { categoria_id: "hosp", valor: 300 },
      ],
    );
    expect(q.linhas.slice(4).map((l) => l.categoria_id)).toEqual(["hosp", SEM_ITEM]);
    expect(q.receitaRecebida).toBe(1300);
    expect(q.cmpReal).toBe(4200);
  });
});
