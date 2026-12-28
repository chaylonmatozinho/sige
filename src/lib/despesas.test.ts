import { describe, expect, it } from "vitest";
import {
  formatarDocumento,
  lerDocumento,
  nomesDeCategorias,
  pareceDuplicada,
  previstoRealizado,
  resumoAdiantamento,
} from "./despesas";

describe("lerDocumento", () => {
  it("aceita CNPJ válido com ou sem pontuação", () => {
    expect(lerDocumento("11.222.333/0001-81")).toBe("11222333000181");
    expect(lerDocumento("11222333000181")).toBe("11222333000181");
  });
  it("aceita CPF válido", () => {
    expect(lerDocumento("529.982.247-25")).toBe("52998224725");
  });
  it("recusa dígito errado, tamanho errado e repetidos", () => {
    expect(lerDocumento("11.222.333/0001-82")).toBeNull();
    expect(lerDocumento("1234")).toBeNull();
    expect(lerDocumento("00000000000000")).toBeNull();
    expect(lerDocumento("abc")).toBeNull();
  });
  it("vazio é permitido", () => {
    expect(lerDocumento("  ")).toBe("");
  });
});

describe("formatarDocumento", () => {
  it("formata CNPJ e CPF", () => {
    expect(formatarDocumento("11222333000181")).toBe("11.222.333/0001-81");
    expect(formatarDocumento("52998224725")).toBe("529.982.247-25");
    expect(formatarDocumento(null)).toBe("");
  });
});

describe("resumoAdiantamento", () => {
  const despesas = [
    { categoria_id: "alim", adiantamento_id: "a1", valor: 1000 },
    { categoria_id: "transp", adiantamento_id: "a1", valor: 500.1 },
    { categoria_id: "insc", adiantamento_id: null, valor: 800 },
  ];
  it("calcula o valor a devolver (exemplo do André: 1.600 − 1.500,10)", () => {
    const r = resumoAdiantamento({ id: "a1", valor: 1600, valor_devolvido: null }, despesas);
    expect(r).toEqual({ recebido: 1600, gasto: 1500.1, saldo: 99.9, devolvido: null, pendente: 99.9 });
  });
  it("zera o pendente depois da devolução", () => {
    const r = resumoAdiantamento({ id: "a1", valor: 1600, valor_devolvido: 99.9 }, despesas);
    expect(r.pendente).toBe(0);
  });
  it("saldo negativo quando gastou mais do que recebeu", () => {
    const r = resumoAdiantamento({ id: "a1", valor: 1000, valor_devolvido: null }, despesas);
    expect(r.saldo).toBe(-500.1);
  });
});

describe("previstoRealizado", () => {
  it("junta orçamento e despesas por categoria", () => {
    const r = previstoRealizado(
      [
        { categoria_id: "alim", despesa_prevista: 1100 },
        { categoria_id: "transp", despesa_prevista: 500 },
      ],
      [
        { categoria_id: "alim", adiantamento_id: null, valor: 600 },
        { categoria_id: "alim", adiantamento_id: null, valor: 450.5 },
        { categoria_id: "insc", adiantamento_id: null, valor: 200 },
      ],
    );
    expect(r.linhas.map((l) => l.categoria_id)).toEqual(["alim", "transp", "insc"]);
    expect(r.linhas[0]).toEqual({ categoria_id: "alim", previsto: 1100, realizado: 1050.5, diferenca: 49.5 });
    expect(r.linhas[2].diferenca).toBe(-200);
    expect(r.previsto).toBe(1600);
    expect(r.realizado).toBe(1250.5);
    expect(r.diferenca).toBe(349.5);
  });
});

describe("pareceDuplicada", () => {
  const nota = {
    data: "2026-12-20",
    valor: 150.9,
    fornecedor: "Posto São João Ltda",
    cnpj: "11222333000181",
    numero_nota: "000123",
  };
  it("mesmo CNPJ e número, mesmo com zeros à esquerda e valor diferente", () => {
    expect(pareceDuplicada(nota, { ...nota, numero_nota: "123", valor: 15.9 })).toBe(true);
  });
  it("mesmo valor, data e CNPJ quando falta o número em uma", () => {
    expect(pareceDuplicada(nota, { ...nota, numero_nota: null })).toBe(true);
  });
  it("números diferentes não são duplicata", () => {
    expect(pareceDuplicada(nota, { ...nota, numero_nota: "124" })).toBe(false);
  });
  it("sem CNPJ em uma delas, compara o nome", () => {
    const sem = { ...nota, cnpj: null, numero_nota: null };
    expect(pareceDuplicada(nota, { ...sem, fornecedor: "POSTO SAO JOAO LTDA." })).toBe(true);
    expect(pareceDuplicada(nota, { ...sem, fornecedor: "Outro posto" })).toBe(false);
  });
  it("outro fornecedor, dia ou valor não é duplicata", () => {
    const s = { ...nota, numero_nota: null };
    expect(pareceDuplicada(s, { ...s, cnpj: "11444777000161" })).toBe(false);
    expect(pareceDuplicada(s, { ...s, data: "2026-12-21" })).toBe(false);
    expect(pareceDuplicada(s, { ...s, valor: 150.91 })).toBe(false);
  });
});

describe("nomesDeCategorias", () => {
  it("mostra a categoria principal junto da subcategoria", () => {
    const nomes = nomesDeCategorias([
      { id: "1", nome: "Outras despesas", parent_id: null },
      { id: "2", nome: "Extra", parent_id: "1" },
    ]);
    expect([...nomes.values()]).toEqual(["Outras despesas", "Extra (Outras despesas)"]);
  });
});
