import { describe, expect, it } from "vitest";
import { escolherAno, opcoesDeAno } from "./ano";

describe("escolherAno", () => {
  it("usa o ano da URL quando válido", () => {
    expect(escolherAno("2027", [2026])).toBe(2027);
  });
  it("prefere o ano corrente quando ele já tem PEO", () => {
    expect(escolherAno(undefined, [2027, 2026], 2026)).toBe(2026);
  });
  it("senão cai no ano mais recente com PEO", () => {
    expect(escolherAno(undefined, [2026, 2025], 2028)).toBe(2026);
    expect(escolherAno("abc", [2026], 2026)).toBe(2026);
    expect(escolherAno(undefined, [], 2027)).toBe(2027);
  });
});

describe("opcoesDeAno", () => {
  it("oferece o próximo exercício", () => {
    expect(opcoesDeAno([2026], 2026)).toEqual([2027, 2026]);
    expect(opcoesDeAno([2026, 2025], 2025)).toEqual([2027, 2026, 2025]);
  });
});
