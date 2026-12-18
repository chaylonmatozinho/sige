"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { excluirDespesa } from "@/app/(app)/projetos/despesas-actions";

export function ExcluirDespesa({ id }: { id: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  return (
    <div className="mt-8 border-t border-slate-200 pt-4">
      {confirmando ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>Apagar esta despesa e a nota anexada?</span>
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              startTransition(async () => {
                const r = await excluirDespesa(id);
                if (r?.erro) setErro(r.erro);
              })
            }
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            {pendente ? "Apagando…" : "Sim, apagar"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmando(false)}
            className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
          >
            Não
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className="inline-flex items-center gap-1 text-sm text-red-700 hover:underline"
        >
          <Trash2 size={14} /> Apagar despesa
        </button>
      )}
      {erro && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {erro}
        </p>
      )}
    </div>
  );
}
