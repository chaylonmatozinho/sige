import { describe, expect, it } from "vitest";
import { mapaDeBlocos } from "./mapa";

const mapa = (v: number[]) => mapaDeBlocos(v, (n) => n, 1200, 340);

describe("mapaDeBlocos", () => {
  it("dá a cada bloco área proporcional ao valor", () => {
    const valores = [142970, 90000, 60000, 16500, 3000, 500];
    const total = valores.reduce((a, b) => a + b, 0);
    for (const b of mapa(valores)) {
      expect((b.w * b.h) / 10000).toBeCloseTo(b.item / total, 8);
    }
  });

  it("não sobrepõe blocos nem passa da borda", () => {
    const bs = mapa([50, 40, 30, 20, 10, 5, 5, 1]);
    for (const [i, a] of bs.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(100.0001);
      expect(a.y + a.h).toBeLessThanOrEqual(100.0001);
      for (const b of bs.slice(i + 1)) {
        const sobrepoe =
          a.x + a.w > b.x + 1e-6 && b.x + b.w > a.x + 1e-6 &&
          a.y + a.h > b.y + 1e-6 && b.y + b.h > a.y + 1e-6;
        expect(sobrepoe).toBe(false);
      }
    }
  });

  it("ignora valores zerados e aceita lista vazia", () => {
    expect(mapa([])).toEqual([]);
    expect(mapa([0, 0])).toEqual([]);
    expect(mapa([0, 10])).toHaveLength(1);
  });
});
