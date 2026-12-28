"use client";

import { useState, useTransition } from "react";
import { cx } from "@/components/ui";
import { SITUACOES } from "@/lib/projetos";
import { moverProjeto } from "../actions";

export function MudarSituacao({ id, situacao }: { id: string; situacao: string }) {
  const [valor, setValor] = useState(situacao);
  const [pendente, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const cor = SITUACOES.find((s) => s.id === valor)?.cor;

  return (
    <div>
      <label className="relative flex items-center">
        <span className={cx("absolute left-3 h-2.5 w-2.5 rounded-full", cor)} aria-hidden />
        <select
          aria-label="Situação do projeto"
          value={valor}
          disabled={pendente}
          onChange={(e) => {
            const nova = e.target.value;
            const antiga = valor;
            setValor(nova);
            setErro(null);
            startTransition(async () => {
              const r = await moverProjeto(id, nova);
              if (r.erro) {
                setValor(antiga);
                setErro(r.erro);
              }
            });
          }}
          className="min-h-11 rounded-lg border border-transparent bg-white py-2 pr-3 pl-8 text-sm font-semibold disabled:opacity-60"
        >
          {SITUACOES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.rotulo}
            </option>
          ))}
        </select>
      </label>
      {erro && <p className="mt-1 rounded bg-white px-2 py-1 text-xs text-red-700">{erro}</p>}
    </div>
  );
}
