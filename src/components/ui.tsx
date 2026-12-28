import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { FundoQuadra } from "./quadra";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Título da página sobre a faixa de piso de quadra, com ações à direita. */
export function PageHeader({
  titulo,
  descricao,
  voltar,
  children,
}: {
  titulo: ReactNode;
  descricao?: ReactNode;
  voltar?: { href: string; rotulo: string };
  children?: ReactNode;
}) {
  return (
    <div className="faixa mb-6 lg:mb-8">
      <FundoQuadra />
      <div className="flex flex-col gap-5 pt-6 pb-7 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:pt-10 lg:pb-10">
        <div className="min-w-0">
          {voltar && <Voltar {...voltar} />}
          <h1 className="letreiro text-3xl text-balance sm:text-4xl lg:text-5xl">{titulo}</h1>
          {descricao && (
            <p className="mt-3 max-w-2xl text-sm text-marca-50 sm:text-base">{descricao}</p>
          )}
        </div>
        {children && <div className="shrink-0">{children}</div>}
      </div>
    </div>
  );
}

export function Voltar({ href, rotulo }: { href: string; rotulo: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-marca-50 hover:text-white hover:underline"
    >
      <ArrowLeft size={16} aria-hidden /> {rotulo}
    </Link>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cx("overflow-hidden rounded-xl border border-transparent bg-white", className)}
      {...props}
    />
  );
}

export const inputClass =
  "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base outline-none transition-colors hover:border-slate-400 focus:border-marca-700 focus:ring-3 focus:ring-marca-100 disabled:bg-slate-100 sm:min-h-10 sm:text-sm";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(inputClass, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(inputClass, className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cx("mb-1 block text-[13px] font-medium text-slate-600", className)}
      {...props}
    />
  );
}

export function Badge({ ativo }: { ativo: boolean }) {
  return ativo ? (
    <span className="rounded-full bg-marca-100 px-2 py-0.5 text-xs font-medium text-marca-800">
      Ativo
    </span>
  ) : (
    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
      Inativo
    </span>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="p-6 text-center text-sm text-slate-500">{children}</p>;
}
