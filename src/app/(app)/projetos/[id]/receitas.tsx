"use client";

import { useState, useTransition } from "react";
import { PiggyBank, Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Input, Select } from "@/components/ui";
import type { Receita } from "@/lib/dados";
import { formatBRL, formatDate } from "@/lib/format";
import { ORIGENS, ROTULO_SEM_ITEM, rotuloOrigem } from "@/lib/receitas";
import { excluirReceita, salvarReceita } from "../receitas-actions";

export type ItemReceita = { id: string; nome: string };

const hoje = () => new Date().toLocaleDateString("en-CA");

function Formulario({
  projetoId,
  itens,
  receita,
  fechar,
}: {
  projetoId: string;
  itens: ItemReceita[];
  receita?: Receita;
  fechar: () => void;
}) {
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  return (
    <ActionForm action={salvarReceita} onSuccess={fechar} className="space-y-3 bg-slate-50 p-4">
      {receita && <input type="hidden" name="id" value={receita.id} />}
      <input type="hidden" name="projeto_id" value={projetoId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="block max-sm:col-span-2">
          <span className="mb-1 block text-xs text-slate-600">De onde veio</span>
          <Select name="origem" required defaultValue={receita?.origem ?? "pais"}>
            {ORIGENS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rotulo}
              </option>
            ))}
          </Select>
        </label>
        <label className="block max-sm:col-span-2">
          <span className="mb-1 block text-xs text-slate-600">Ajuda a pagar</span>
          <Select name="categoria_id" defaultValue={receita?.categoria_id ?? ""}>
            <option value="">{ROTULO_SEM_ITEM}</option>
            {itens.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nome}
              </option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-600">Valor (R$)</span>
          <Input
            name="valor"
            required
            inputMode="decimal"
            placeholder="2.250,00"
            defaultValue={
              receita?.valor.toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }) ?? ""
            }
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-600">Recebida em</span>
          <Input type="date" name="data" required defaultValue={receita?.data ?? hoje()} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs text-slate-600">Descrição (opcional)</span>
        <Input
          name="descricao"
          placeholder="Colônia de férias de julho, rateio do ônibus…"
          defaultValue={receita?.descricao ?? ""}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton>Salvar receita</SubmitButton>
        <button
          type="button"
          onClick={fechar}
          className="min-h-11 px-2 text-sm text-slate-600 sm:min-h-10"
        >
          Cancelar
        </button>
        {receita && (
          <button
            type="button"
            disabled={pendente}
            onClick={() => {
              if (!apagando) return setApagando(true);
              startTransition(async () => {
                const r = await excluirReceita(receita.id);
                if (r.erro) setErro(r.erro);
              });
            }}
            className="ml-auto min-h-11 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60 sm:min-h-10"
          >
            {apagando ? "Confirmar: apagar" : "Apagar"}
          </button>
        )}
      </div>
      {erro && (
        <p role="alert" className="text-sm text-red-700">
          {erro}
        </p>
      )}
    </ActionForm>
  );
}

export function Receitas({
  projetoId,
  receitas,
  itens,
  nomes,
}: {
  projetoId: string;
  receitas: Receita[];
  /** Itens que podem ser escolhidos, os do orçamento primeiro. */
  itens: ItemReceita[];
  nomes: Record<string, string>;
}) {
  /** Id da receita aberta para alterar, "nova" ou nenhuma. */
  const [aberta, setAberta] = useState<string | null>(null);
  const fechar = () => setAberta(null);

  return (
    <Card id="receitas" className="scroll-mt-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2">
        <h2 className="flex min-h-10 items-center gap-2 text-lg font-bold tracking-tight">
          <PiggyBank size={16} aria-hidden /> Receitas ({receitas.length})
        </h2>
        {aberta !== "nova" && (
          <button
            type="button"
            onClick={() => setAberta("nova")}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Plus size={14} aria-hidden /> Lançar receita
          </button>
        )}
      </div>
      {aberta === "nova" && <Formulario projetoId={projetoId} itens={itens} fechar={fechar} />}
      {receitas.length > 0 ? (
        <ul className="divide-y divide-slate-100">
          {receitas.map((r) =>
            aberta === r.id ? (
              <li key={r.id}>
                <Formulario projetoId={projetoId} itens={itens} receita={r} fechar={fechar} />
              </li>
            ) : (
              <li key={r.id}>
                <button
                  type="button"
                  title="Editar"
                  onClick={() => setAberta(r.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {rotuloOrigem(r.origem)}
                      {r.descricao ? ` · ${r.descricao}` : ""}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {formatDate(r.data)} ·{" "}
                      {r.categoria_id ? (nomes[r.categoria_id] ?? "—") : ROTULO_SEM_ITEM}
                    </span>
                  </span>
                  <span className="text-right text-sm font-semibold tabular-nums">
                    {formatBRL(r.valor)}
                  </span>
                </button>
              </li>
            ),
          )}
        </ul>
      ) : (
        aberta !== "nova" && (
          <p className="p-4 text-sm text-slate-500">
            Nenhuma receita recebida. Lance aqui o dinheiro dos pais, da colônia de férias e de
            outras origens.
          </p>
        )
      )}
    </Card>
  );
}
