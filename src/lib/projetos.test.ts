import { describe, expect, it } from "vitest";
import { lerNumeroProjeto, numeroProjeto, totaisOrcamento } from "./projetos";

describe("numeroProjeto", () => {
  it("usa o padrão número-ano com 2 dígitos", () => {
    expect(numeroProjeto(171, 2026)).toBe("171-26");
    expect(numeroProjeto(1, 2027)).toBe("001-27");
  });
});

describe("lerNumeroProjeto", () => {
  it("aceita as formas usadas pelo André", () => {
    expect(lerNumeroProjeto("171-26")).toEqual({ numero: 171, ano: 2026 });
    expect(lerNumeroProjeto("001/27")).toEqual({ numero: 1, ano: 2027 });
    expect(lerNumeroProjeto(" 171 - 2026 ")).toEqual({ numero: 171, ano: 2026 });
  });
  it("rejeita fora do padrão", () => {
    expect(lerNumeroProjeto("171")).toBeNull();
    expect(lerNumeroProjeto("0-26")).toBeNull();
    expect(lerNumeroProjeto("abc-26")).toBeNull();
  });
});

describe("totaisOrcamento", () => {
  it("bate com o formulário do projeto 171-26", () => {
    const itens = [
      { despesa_prevista: 880, receita_prevista: 0 }, // alimentação comissão
      { despesa_prevista: 1250, receita_prevista: 0 }, // arbitragem
      { despesa_prevista: 5500, receita_prevista: 2250 }, // transporte
      { despesa_prevista: 200, receita_prevista: 0 }, // extra
    ];
    expect(totaisOrcamento(itens, 1400)).toEqual({
      despesas: 7830,
      receitas: 2250,
      custoCmp: 5580,
      diarias: 1400,
      custoClube: 6980,
    });
  });
});
