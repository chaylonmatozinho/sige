"use client";

import { useState, useTransition } from "react";
import { HandCoins, Trash2 } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Input, cx } from "@/components/ui";
import type { Adiantamento, Despesa } from "@/lib/dados";
import { resumoAdiantamento } from "@/lib/despesas";
import { formatBRL, formatDate } from "@/lib/format";
import {
  criarAdiantamento,
  excluirAdiantamento,
  registrarDevolucao,
} from "../despesas-actions";

function paraCampo(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Item({
  projetoId,
  a,
  despesas,
}: {
  projetoId: string;
  a: Adiantamento;
  despesas: Despesa[];
}) {
  const r = resumoAdiantamento(a, despesas);
  const [devolvendo, setDevolvendo] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();
  const notas = despesas.filter((d) => d.adiantamento_id === a.id).length;

  return (
    <li className="space-y-2 px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{a.responsavel}</p>
          <p className="text-xs text-slate-500">
            {a.data ? `Recebeu em ${formatDate(a.data)}` : "Data não informada"}
            {a.observacoes ? ` · ${a.observacoes}` : ""}
          </p>
        </div>
        {apagando ? (
          <span className="flex gap-1 text-xs">
            <button
              type="button"
              disabled={pendente}
              onClick={() =>
                startTransition(async () => {
                  const res = await excluirAdiantamento(a.id);
                  if (res.erro) setErro(res.erro);
                  setApagando(false);
                })
              }
              className="rounded px-2 py-1 font-medium text-red-700 hover:bg-red-50"
            >
              Apagar
            </button>
            <button
              type="button"
              onClick={() => setApagando(false)}
              className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
            >
              Não
            </button>
          </span>
        ) : (
          <button
            type="button"
            aria-label={`Apagar adiantamento de ${a.responsavel}`}
            onClick={() => setApagando(true)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
      {apagando && notas > 0 && (
        <p className="text-xs text-amber-700">
          {notas} despesa(s) estão ligadas a ele e passam a contar como pagas pelo clube.
        </p>
      )}

      <dl className="grid grid-cols-[1fr_auto] gap-y-0.5 text-sm">
        <dt className="text-slate-600">Recebido</dt>
        <dd className="text-right tabular-nums">{formatBRL(r.recebido)}</dd>
        <dt className="text-slate-600">Gasto com notas ({notas})</dt>
        <dd className="text-right tabular-nums">− {formatBRL(r.gasto)}</dd>
        <dt className="border-t border-slate-200 pt-0.5 font-semibold">
          {r.saldo >= 0 ? "A devolver" : "Gastou a mais"}
        </dt>
        <dd
          className={cx(
            "border-t border-slate-200 pt-0.5 text-right font-semibold tabular-nums",
            r.saldo < 0 && "text-red-700",
          )}
        >
          {formatBRL(Math.abs(r.saldo))}
        </dd>
        {r.devolvido != null && (
          <>
            <dt className="text-slate-600">
              Devolvido{a.data_devolucao ? ` em ${formatDate(a.data_devolucao)}` : ""}
            </dt>
            <dd className="text-right tabular-nums">{formatBRL(r.devolvido)}</dd>
            <dt className="font-medium">{r.pendente === 0 ? "Acertado" : "Ainda falta"}</dt>
            <dd
              className={cx(
                "text-right font-medium tabular-nums",
                r.pendente === 0 ? "text-marca-800" : "text-amber-700",
              )}
            >
              {r.pendente === 0 ? "✓" : formatBRL(r.pendente)}
            </dd>
          </>
        )}
      </dl>

      {devolvendo ? (
        <ActionForm
          action={registrarDevolucao}
          onSuccess={() => setDevolvendo(false)}
          className="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-2"
        >
          <input type="hidden" name="id" value={a.id} />
          <input type="hidden" name="projeto_id" value={projetoId} />
          <label className="min-w-24 flex-1">
            <span className="mb-1 block text-xs text-slate-600">Valor devolvido</span>
            <Input
              name="valor_devolvido"
              inputMode="decimal"
              defaultValue={paraCampo(r.devolvido ?? Math.max(r.saldo, 0))}
            />
          </label>
          <label className="min-w-32 flex-1">
            <span className="mb-1 block text-xs text-slate-600">Data</span>
            <Input
              type="date"
              name="data_devolucao"
              defaultValue={a.data_devolucao ?? new Date().toISOString().slice(0, 10)}
            />
          </label>
          <SubmitButton>Salvar</SubmitButton>
          <button
            type="button"
            onClick={() => setDevolvendo(false)}
            className="px-2 py-2 text-sm text-slate-500"
          >
            Cancelar
          </button>
          <p className="w-full text-xs text-slate-400">Deixe o valor vazio para desfazer.</p>
        </ActionForm>
      ) : (
        <button
          type="button"
          onClick={() => setDevolvendo(true)}
          className="text-sm font-medium text-marca-800 hover:underline"
        >
          {r.devolvido == null ? "Registrar devolução" : "Alterar devolução"}
        </button>
      )}
      {erro && (
        <p role="alert" className="text-sm text-red-700">
          {erro}
        </p>
      )}
    </li>
  );
}

export function Adiantamentos({
  projetoId,
  adiantamentos,
  despesas,
  responsavelPadrao,
}: {
  projetoId: string;
  adiantamentos: Adiantamento[];
  despesas: Despesa[];
  responsavelPadrao: string | null;
}) {
  const [novo, setNovo] = useState(false);

  return (
    <Card>
      <h2 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-lg font-bold tracking-tight">
        <HandCoins size={16} aria-hidden /> Adiantamentos
      </h2>
      {adiantamentos.length > 0 ? (
        <ul className="divide-y divide-slate-100">
          {adiantamentos.map((a) => (
            <Item key={a.id} projetoId={projetoId} a={a} despesas={despesas} />
          ))}
        </ul>
      ) : (
        !novo && (
          <p className="px-4 pt-3 text-sm text-slate-500">
            Registre o dinheiro entregue ao professor para calcular quanto ele devolve.
          </p>
        )
      )}
      <div className="border-t border-slate-100 p-4 first:border-t-0">
        {novo ? (
          <ActionForm
            action={criarAdiantamento}
            resetOnSuccess
            onSuccess={() => setNovo(false)}
            className="space-y-2"
          >
            <input type="hidden" name="projeto_id" value={projetoId} />
            <label className="block">
              <span className="mb-1 block text-xs text-slate-600">Quem recebeu</span>
              <Input name="responsavel" required defaultValue={responsavelPadrao ?? ""} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-xs text-slate-600">Valor (R$)</span>
                <Input name="valor" required inputMode="decimal" placeholder="1.600,00" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-600">Data</span>
                <Input type="date" name="data" />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-600">Observação (opcional)</span>
              <Input name="observacoes" placeholder="Alimentação e combustível" />
            </label>
            <div className="flex gap-2">
              <SubmitButton>Salvar</SubmitButton>
              <button
                type="button"
                onClick={() => setNovo(false)}
                className="px-2 text-sm text-slate-500"
              >
                Cancelar
              </button>
            </div>
          </ActionForm>
        ) : (
          <button
            type="button"
            onClick={() => setNovo(true)}
            className="text-sm font-medium text-marca-800 hover:underline"
          >
            + Novo adiantamento
          </button>
        )}
      </div>
    </Card>
  );
}
