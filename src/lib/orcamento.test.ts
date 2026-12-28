import { describe, expect, it } from "vitest";
import { faixaUso, gastoPorCentro, saldoPeo } from "./orcamento";

describe("saldoPeo", () => {
  it("calcula saldo e percentual usado", () => {
    expect(saldoPeo(1000, 250.1)).toEqual({ peo: 1000, realizado: 250.1, saldo: 749.9, usado: 0.2501 });
  });
  it("sem PEO não tem percentual, e gasto deixa o saldo negativo", () => {
    expect(saldoPeo(0, 50)).toEqual({ peo: 0, realizado: 50, saldo: -50, usado: null });
  });
  it("classifica a faixa de uso", () => {
    expect(faixaUso(saldoPeo(100, 79))).toBe("ok");
    expect(faixaUso(saldoPeo(100, 80))).toBe("atencao");
    expect(faixaUso(saldoPeo(100, 100))).toBe("atencao");
    expect(faixaUso(saldoPeo(100, 100.01))).toBe("estourou");
    expect(faixaUso(saldoPeo(0, 1))).toBe("estourou");
    expect(faixaUso(saldoPeo(0, 0))).toBe("ok");
  });
});

describe("gastoPorCentro", () => {
  it("junta as modalidades do mesmo centro e separa as que não têm centro", () => {
    const r = gastoPorCentro(
      [
        { modalidade_id: "sub17", total: 0.1 },
        { modalidade_id: "sub19", total: 0.2 },
        { modalidade_id: "master", total: 30 },
      ],
      [
        { id: "sub17", centro_custo_id: "volei" },
        { id: "sub19", centro_custo_id: "volei" },
        { id: "master", centro_custo_id: null },
      ],
    );
    expect([...r.porCentro]).toEqual([["volei", 0.3]]);
    expect(r.semCentro).toBe(30);
  });
});
