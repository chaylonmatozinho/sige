import { describe, expect, it } from "vitest";
import { formatBRL, formatDate, formatDiaLocal, formatPercent, parseBRL } from "./format";

describe("formatBRL", () => {
  it("formata em reais", () => {
    expect(formatBRL(601375)).toBe("R$ 601.375,00");
    expect(formatBRL("1600.5")).toBe("R$ 1.600,50");
    expect(formatBRL(null)).toBe("R$ 0,00");
  });
});

describe("formatDate", () => {
  it("usa DD/MM/AAAA", () => {
    expect(formatDate("2027-01-04")).toBe("04/01/2027");
    expect(formatDate("2027-01-04T23:30:00Z")).toBe("04/01/2027");
    expect(formatDate(new Date(2026, 11, 17))).toBe("17/12/2026");
    expect(formatDate(null)).toBe("");
  });
});

describe("formatPercent", () => {
  it("formata percentual", () => {
    expect(formatPercent(0.255)).toBe("25,5%");
  });
});

describe("parseBRL", () => {
  it("aceita formatos comuns", () => {
    expect(parseBRL("1.234,56")).toBe(1234.56);
    expect(parseBRL("R$ 92.435,00")).toBe(92435);
    expect(parseBRL("1234,5")).toBe(1234.5);
    expect(parseBRL("1234.56")).toBe(1234.56);
    expect(parseBRL("15.800")).toBe(15800);
    expect(parseBRL("1600")).toBe(1600);
  });
  it("rejeita texto inválido", () => {
    expect(parseBRL("")).toBeNull();
    expect(parseBRL("abc")).toBeNull();
    expect(parseBRL("1,2,3")).toBeNull();
  });
});

describe("formatDiaLocal", () => {
  it("usa o dia de Curitiba, não o de UTC", () => {
    expect(formatDiaLocal("2026-12-29T01:30:00+00:00")).toBe("28/12/2026");
    expect(formatDiaLocal(null)).toBe("");
  });
});
