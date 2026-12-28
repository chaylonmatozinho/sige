// Saldo por centro de custo (H21), sem depender do banco (testado em orcamento.test.ts).

function arred(n: number) {
  return Math.round(n * 100) / 100;
}

/**
 * Saldo = PEO aprovado − realizado. As receitas recebidas entram na conta
 * quando o sistema passar a registrá-las.
 * `usado` é a fração do PEO (1 = 100%), ou null quando não há PEO no ano.
 */
export function saldoPeo(peo: number, realizado: number) {
  return {
    peo: arred(peo),
    realizado: arred(realizado),
    saldo: arred(peo - realizado),
    usado: peo > 0 ? realizado / peo : null,
  };
}

export type SaldoPeo = ReturnType<typeof saldoPeo>;

/** Faixa para a cor da barra: atenção a partir de 80%, estourou acima do PEO. */
export function faixaUso(s: SaldoPeo): "ok" | "atencao" | "estourou" {
  if (s.saldo < 0) return "estourou";
  return s.usado !== null && s.usado >= 0.8 ? "atencao" : "ok";
}

/** Soma o gasto das modalidades no centro de custo de cada uma. */
export function gastoPorCentro(
  gastos: { modalidade_id: string; total: number }[],
  modalidades: { id: string; centro_custo_id: string | null }[],
) {
  const centroDe = new Map(modalidades.map((m) => [m.id, m.centro_custo_id]));
  const porCentro = new Map<string, number>();
  let semCentro = 0;
  for (const g of gastos) {
    const centro = centroDe.get(g.modalidade_id);
    if (centro) porCentro.set(centro, arred((porCentro.get(centro) ?? 0) + g.total));
    else semCentro = arred(semCentro + g.total);
  }
  return { porCentro, semCentro };
}
