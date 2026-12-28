"use client";

import {
  createContext,
  startTransition,
  use,
  useActionState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { cx } from "./ui";

export type FormState = { erro?: string; ok?: boolean; t?: number };

const Enviando = createContext(false);

const variantes = {
  primario: "bg-marca-800 text-white hover:bg-marca-900",
  secundario: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  perigo: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  link: "text-marca-800 hover:underline px-0 py-0",
};

export function SubmitButton({
  children,
  variante = "primario",
  className,
}: {
  children: ReactNode;
  variante?: keyof typeof variantes;
  className?: string;
}) {
  const pending = use(Enviando);
  return (
    <button
      type="submit"
      disabled={pending}
      className={cx(
        "inline-flex items-center justify-center min-h-11 rounded-lg px-4 py-2 text-sm font-semibold transition sm:min-h-10 disabled:opacity-60",
        variantes[variante],
        className,
      )}
    >
      {pending ? "Aguarde…" : children}
    </button>
  );
}

/**
 * Formulário ligado a uma Server Action que devolve FormState.
 * Mostra o erro, e limpa os campos (resetOnSuccess) ou chama onSuccess.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  onSuccess,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.();
    }
    // state.t muda a cada envio, para reagir mesmo a sucessos repetidos
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.t]);

  return (
    // onSubmit em vez de action={...}: o React limpa o formulário depois de
    // toda action, o que apagaria o que a pessoa digitou quando há erro.
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => formAction(dados));
      }}
    >
      <Enviando value={pending}>{children}</Enviando>
      {state.erro && (
        <p role="alert" className="mt-2 w-full text-sm text-red-700">
          {state.erro}
        </p>
      )}
    </form>
  );
}
