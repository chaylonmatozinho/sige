import { describe, expect, it } from "vitest";
import {
  destaque,
  diaDe,
  filtrar,
  hojeIso,
  inicioDoMes,
  lerVista,
  linkCalendario,
  noIntervalo,
  paraEvento,
  resumir,
  semanasDoMes,
  type Evento,
} from "./calendario";
import type { ProjetoResumo } from "./dados";

let seq = 0;
function evento(de: string, ate: string | null, extra: Partial<ProjetoResumo> = {}): Evento {
  seq++;
  return paraEvento({
    id: `p${seq}`,
    numero: seq,
    ano: 2027,
    competicao: "Copa",
    etapa: null,
    cidade: "Londrina",
    uf: "PR",
    data_inicio: de,
    data_fim: ate,
    responsavel: null,
    situacao: "aprovado",
    diarias_valor: 0,
    qtd_atletas: null,
    modalidade: { id: "m1", nome: "Futsal" },
    custo_clube: 100.1,
    anexos: 0,
    ...extra,
  })!;
}

describe("paraEvento", () => {
  it("deixa de fora projeto sem data e aceita só a data de início", () => {
    expect(evento("2027-05-10", null).datas).toBe("10/05/2027");
    expect(paraEvento({ data_inicio: null } as ProjetoResumo)).toBeNull();
  });
  it("mostra o período que vira o ano", () => {
    expect(evento("2026-12-29", "2027-01-03").datas).toBe("29/12 a 03/01/2027");
  });
});

describe("semanasDoMes", () => {
  it("vai de domingo a sábado e cobre o mês inteiro", () => {
    const s = semanasDoMes([], 2027, 4); // maio de 2027 começa num sábado
    expect(s).toHaveLength(6);
    expect(s[0].dias.map((d) => d.numero)).toEqual([25, 26, 27, 28, 29, 30, 1]);
    expect(s.flatMap((x) => x.dias).filter((d) => d.noMes)).toHaveLength(31);
  });
  it("divide a faixa na virada da semana", () => {
    const s = semanasDoMes([evento("2027-05-14", "2027-05-17")], 2027, 4);
    const barras = s.flatMap((x) => x.barras);
    expect(barras.map((b) => [b.coluna, b.dias, b.comeca, b.acaba])).toEqual([
      [6, 2, true, false],
      [1, 2, false, true],
    ]);
  });
  it("empilha as que coincidem e reaproveita a linha livre", () => {
    const s = semanasDoMes(
      [
        evento("2027-05-09", "2027-05-11"),
        evento("2027-05-11", "2027-05-12"),
        evento("2027-05-12", "2027-05-13"),
      ],
      2027,
      4,
    );
    expect(s[2].barras.map((b) => b.linha)).toEqual([1, 2, 1]);
  });
});

describe("filtrar e resumir", () => {
  const lazer = { id: "m2", nome: "Recreação e Lazer" };
  const lista = [
    evento("2027-05-01", null),
    evento("2027-05-02", null, { cidade: "CURITIBA " }),
    evento("2027-05-03", null, { situacao: "cancelado" }),
    evento("2027-05-04", null, { modalidade: lazer }),
    evento("2027-05-05", null, { cidade: null, custo_clube: 0.2 }),
  ];
  it("esconde recreação, a não ser que ela seja escolhida", () => {
    expect(filtrar(lista, "")).toHaveLength(4);
    expect(filtrar(lista, "m2")).toHaveLength(1);
  });
  it("não soma cancelados", () => {
    expect(resumir(filtrar(lista, ""))).toEqual({ qtd: 3, fora: 1, custo: 200.4 });
  });
});

describe("noIntervalo e destaque", () => {
  const a = evento("2026-12-29", "2027-01-03");
  const b = evento("2027-01-20", "2027-01-22");
  it("pega a competição que atravessa a virada do ano", () => {
    expect(noIntervalo([a, b], inicioDoMes(2027, 0), inicioDoMes(2027, 1) - 1)).toEqual([a, b]);
    expect(noIntervalo([a, b], inicioDoMes(2026, 11), inicioDoMes(2026, 12) - 1)).toEqual([a]);
  });
  it("escolhe a próxima; se todas passaram, a primeira", () => {
    expect(destaque([a, b], diaDe("2027-01-10"))).toBe(b);
    expect(destaque([a, b], diaDe("2027-03-01"))).toBe(a);
    expect(destaque([], 0)).toBeUndefined();
  });
});

describe("endereço da tela", () => {
  it("abre no mês de hoje e volta para o mesmo lugar", () => {
    expect(lerVista({}, "2026-12-31")).toEqual({ ano: 2026, mes: 11, visao: "mes", modalidade: "" });
    expect(lerVista({ ano: "2027" }, "2026-12-31").mes).toBe(0);
    const v = { ano: 2027, mes: 4, visao: "ano" as const, modalidade: "m1" };
    const q = Object.fromEntries(new URL(linkCalendario(v), "http://x").searchParams);
    expect(lerVista(q, "2026-12-31")).toEqual(v);
  });
  it("ignora valores inválidos", () => {
    expect(lerVista({ ano: "abc", mes: "13" }, "2026-12-31").mes).toBe(11);
  });
  it("usa o dia de Curitiba, não o do servidor", () => {
    expect(hojeIso(new Date("2027-01-01T01:00:00Z"))).toBe("2026-12-31");
  });
});
