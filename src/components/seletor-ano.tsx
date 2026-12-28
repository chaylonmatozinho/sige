import Link from "next/link";
import { cx } from "./ui";

/** Escolha do ano sobre a faixa verde. `href` monta o link de cada ano. */
export function SeletorAno({
  anos,
  atual,
  href,
}: {
  anos: number[];
  /** null quando a tela não está mostrando um ano inteiro. */
  atual: number | null;
  href: (ano: number) => string;
}) {
  return (
    <nav aria-label="Ano" className="inline-flex flex-wrap gap-1 rounded-lg bg-marca-900 p-1">
      {anos.map((a) => (
        <Link
          key={a}
          href={href(a)}
          aria-current={a === atual ? "true" : undefined}
          className={cx(
            "flex min-h-10 items-center rounded-md px-4 text-sm font-semibold",
            a === atual ? "bg-white text-slate-900" : "text-marca-50 hover:text-white",
          )}
        >
          {a}
        </Link>
      ))}
    </nav>
  );
}
