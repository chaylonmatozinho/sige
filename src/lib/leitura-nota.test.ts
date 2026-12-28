import { describe, expect, it } from "vitest";
import { conferirLeitura, pareceDuplicada, type LeituraBruta } from "./leitura-nota";

const categorias = [
  { codigo: "c1", id: "uuid-alimentacao" },
  { codigo: "c2", id: "uuid-transporte" },
];
const boa: LeituraBruta = {
  eh_comprovante: true,
  fornecedor: " Churrascaria Exemplo Ltda ",
  documento_fornecedor: "11.222.333/0001-81",
  data: "2026-12-20",
  numero_nota: "000123",
  valor_total: 1234.5,
  categoria: "c1",
  descricao: "12 almoços",
  campos_duvidosos: [],
};
const ler = (b: Partial<LeituraBruta>) => conferirLeitura({ ...boa, ...b }, categorias, "2026-12-28");

describe("conferirLeitura", () => {
  it("prepara os campos no formato do formulário", () => {
    expect(ler({})).toEqual({
      valores: {
        data: "2026-12-20",
        valor: "1.234,50",
        categoria_id: "uuid-alimentacao",
        fornecedor: "Churrascaria Exemplo Ltda",
        cnpj: "11.222.333/0001-81",
        numero_nota: "000123",
        descricao: "12 almoços",
      },
      conferir: [],
    });
  });
  it("deixa em branco e marca o CNPJ com dígito errado", () => {
    const r = ler({ documento_fornecedor: "11.222.333/0001-82" });
    expect(r.valores.cnpj).toBe("");
    expect(r.conferir).toEqual(["cnpj"]);
  });
  it("recusa data que não existe, futura ou fora do formato", () => {
    for (const data of ["2026-02-30", "2027-01-01", "20/12/2026", null]) {
      const r = ler({ data });
      expect(r.valores.data).toBe("");
      expect(r.conferir).toEqual(["data"]);
    }
  });
  it("recusa valor zerado, negativo ou ausente", () => {
    for (const valor_total of [0, -5, null, NaN]) {
      expect(ler({ valor_total }).conferir).toEqual(["valor"]);
    }
  });
  it("recusa categoria fora da lista", () => {
    expect(ler({ categoria: "c9" }).conferir).toEqual(["categoria_id"]);
  });
  it("mantém o valor lido com dúvida, mas marca para conferir", () => {
    const r = ler({ campos_duvidosos: ["valor_total", "desconhecido"] });
    expect(r.valores.valor).toBe("1.234,50");
    expect(r.conferir).toEqual(["valor"]);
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
