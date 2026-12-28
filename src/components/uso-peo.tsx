import Link from "next/link";
import { cx } from "./ui";
import { formatBRL, formatPercent } from "@/lib/format";
import { faixaUso, saldoPeo } from "@/lib/orcamento";

const cores = {
  ok: "bg-marca-700",
  atencao: "bg-amber-500",
  estourou: "bg-red-600",
};

/** PEO, realizado, saldo e percentual usado de um centro de custo (H21). */
export function UsoPeo({
  peo,
  realizado,
  href,
}: {
  peo: number;
  realizado: number;
  /** Tela com as despesas que formam o realizado (H23). */
  href?: string;
}) {
  const s = saldoPeo(peo, realizado);
  const faixa = faixaUso(s);
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <div
          className={cx("h-2 rounded-full", cores[faixa])}
          style={{ width: `${Math.min(1, s.usado ?? (realizado > 0 ? 1 : 0)) * 100}%` }}
        />
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <Valor rotulo="PEO">{formatBRL(s.peo)}</Valor>
        <Valor rotulo="Realizado">
          {href && realizado > 0 ? (
            <Link href={href} className="text-marca-800 underline underline-offset-2">
              {formatBRL(s.realizado)}
            </Link>
          ) : (
            formatBRL(s.realizado)
          )}
        </Valor>
        <Valor rotulo="Saldo" alerta={s.saldo < 0}>
          {formatBRL(s.saldo)}
        </Valor>
        <Valor rotulo="Usado" alerta={faixa === "estourou"}>
          {s.usado === null ? "sem PEO" : formatPercent(s.usado)}
        </Valor>
      </dl>
    </div>
  );
}

function Valor({
  rotulo,
  alerta = false,
  children,
}: {
  rotulo: string;
  alerta?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{rotulo}</dt>
      <dd className={cx("font-medium tabular-nums", alerta && "text-red-700")}>{children}</dd>
    </div>
  );
}
