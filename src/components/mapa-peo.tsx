import Link from "next/link";
import type { CentroComPeo } from "@/lib/dados";
import { formatBRL, formatPercent } from "@/lib/format";
import { mapaDeBlocos } from "@/lib/mapa";
import { faixaUso, saldoPeo } from "@/lib/orcamento";
import { cx } from "./ui";

const cores = {
  ok: { bloco: "bg-marca-900 text-white hover:bg-marca-950", barra: "bg-bola" },
  atencao: { bloco: "bg-amber-500 text-slate-900 hover:bg-amber-300", barra: "bg-slate-900" },
  estourou: { bloco: "bg-red-600 text-white hover:bg-red-700", barra: "bg-white" },
};

/** PEO do ano dividido entre os centros: tamanho = PEO, cor e barra = quanto já foi usado. */
export function MapaPeo({ centros, ano }: { centros: CentroComPeo[]; ano: number }) {
  return (
    <>
      <Mapa centros={centros} ano={ano} largura={360} altura={440} className="h-[27rem] sm:hidden" />
      <Mapa centros={centros} ano={ano} largura={1200} altura={360} className="hidden h-96 sm:block" />
    </>
  );
}

function Mapa({
  centros,
  ano,
  largura,
  altura,
  className,
}: {
  centros: CentroComPeo[];
  ano: number;
  largura: number;
  altura: number;
  className: string;
}) {
  return (
    <ul className={cx("relative", className)}>
      {mapaDeBlocos(centros, (c) => c.valor_peo, largura, altura).map(({ item: c, x, y, w, h }) => {
        const s = saldoPeo(c.valor_peo, c.realizado);
        const usado = s.usado ?? 0;
        const cor = cores[faixaUso(s)];
        return (
          <li
            key={c.id}
            className="absolute p-[1.5px]"
            style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
          >
            <Link
              href={`/centros-custo?ano=${ano}#centro-${c.id}`}
              title={`${c.nome}: ${formatPercent(usado)} de ${formatBRL(s.peo)}`}
              aria-label={`${c.nome}: ${formatPercent(usado)} de ${formatBRL(s.peo)}`}
              className={cx(
                "[container-type:size] relative block h-full w-full overflow-hidden transition-colors",
                cor.bloco,
              )}
            >
              {/* O texto só aparece onde cabe; os blocos pequenos ficam na lista abaixo. */}
              <span className="absolute inset-0 hidden flex-col p-2 [@container(min-width:70px)_and_(min-height:44px)]:flex">
                <span className="line-clamp-2 text-[13px] leading-tight font-semibold wrap-anywhere hyphens-auto">{c.nome}</span>
                <span className="letreiro mt-auto hidden pb-1.5 text-xl [@container(min-width:84px)_and_(min-height:92px)]:block [@container(min-width:200px)_and_(min-height:150px)]:text-4xl">
                  {formatPercent(usado)}
                </span>
              </span>
              <span
                className={cx("cresce absolute bottom-0 left-0 h-1.5", cor.barra)}
                style={{ width: `${Math.min(1, usado) * 100}%` }}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
