// Regras da prestação de contas (H19, H20) que não dependem do banco nem do
// navegador (testadas em prestacao.test.ts).

import { resumoAdiantamento, type AdiantamentoBase, type DespesaBase } from "./despesas";
import { formatBRL } from "./format";

/** O que ainda falta para fechar a prestação. É aviso: não impede de conferir. */
export function pendenciasPrestacao(p: {
  despesas: (DespesaBase & { nota_caminho: string | null })[];
  adiantamentos: (AdiantamentoBase & { responsavel: string })[];
}): string[] {
  const lista: string[] = [];
  if (!p.despesas.length) lista.push("Nenhuma despesa lançada");
  const semNota = p.despesas.filter((d) => !d.nota_caminho).length;
  if (semNota) lista.push(semNota === 1 ? "1 despesa sem nota" : `${semNota} despesas sem nota`);
  for (const a of p.adiantamentos) {
    const { pendente } = resumoAdiantamento(a, p.despesas);
    if (pendente) lista.push(acerto(pendente, a.responsavel));
  }
  return lista;
}

/** Frase do acerto: positivo = falta devolver; negativo = o clube deve à pessoa. */
export function acerto(pendente: number, responsavel: string): string {
  return pendente > 0
    ? `${responsavel} precisa devolver ${formatBRL(pendente)}`
    : `Clube deve ${formatBRL(-pendente)} a ${responsavel}`;
}

const EXTRAS_WINANSI = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";

/** As fontes padrão do PDF só têm letras latinas: troca o resto para não falhar. */
export function textoPdf(t: string): string {
  return [...t.normalize("NFC").replace(/\u2212/g, "-").replace(/\s+/g, " ")]
    .map((c) => (/[\x20-\x7e\u00a1-\u00ff]/.test(c) || EXTRAS_WINANSI.includes(c) ? c : "?"))
    .join("")
    .trim();
}
