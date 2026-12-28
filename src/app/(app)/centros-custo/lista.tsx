"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form";
import { Badge, Card, Input, Label, Vazio } from "@/components/ui";
import type { CentroComPeo } from "@/lib/dados";
import { UsoPeo } from "@/components/uso-peo";
import { formatBRL } from "@/lib/format";
import { linkGastos, SEM_CENTRO } from "@/lib/gastos";
import { copiarExercicio, criarCentro, editarCentro } from "./actions";

function valorParaCampo(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function NovoCentro({ ano }: { ano: number }) {
  return (
    <Card className="mt-6 p-4">
      <h2 className="mb-3 text-lg font-bold tracking-tight">Novo centro de custo oficial</h2>
      <ActionForm
        action={criarCentro}
        resetOnSuccess
        className="grid gap-3 sm:grid-cols-[1fr_8rem_10rem_auto] sm:items-end"
      >
        <input type="hidden" name="ano" value={ano} />
        <div>
          <Label htmlFor="novo-nome">Nome</Label>
          <Input id="novo-nome" name="nome" required />
        </div>
        <div>
          <Label htmlFor="novo-codigo">Código (opcional)</Label>
          <Input id="novo-codigo" name="codigo" />
        </div>
        <div>
          <Label htmlFor="novo-peo">PEO {ano} (R$)</Label>
          <Input id="novo-peo" name="valor_peo" inputMode="decimal" placeholder="0,00" />
        </div>
        <SubmitButton>Adicionar</SubmitButton>
      </ActionForm>
    </Card>
  );
}

export function CopiarExercicio({ de, para }: { de: number; para: number }) {
  return (
    <Card className="mb-6 border-amber-200 bg-amber-50 p-4">
      <ActionForm
        action={copiarExercicio}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <input type="hidden" name="de" value={de} />
        <input type="hidden" name="para" value={para} />
        <p className="flex-1 text-sm text-amber-900">
          O exercício {para} ainda não tem PEO. Quer começar com os valores de {de} e
          ajustar depois?
        </p>
        <SubmitButton variante="secundario">Copiar PEO de {de}</SubmitButton>
      </ActionForm>
    </Card>
  );
}

function Linha({ c, ano }: { c: CentroComPeo; ano: number }) {
  const [editando, setEditando] = useState(false);

  if (editando) {
    return (
      <li className="bg-marca-50/50 p-4">
        <ActionForm
          action={editarCentro}
          onSuccess={() => setEditando(false)}
          className="grid gap-3 sm:grid-cols-[1fr_8rem_10rem] sm:items-end"
        >
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="ano" value={ano} />
          <div>
            <Label>Nome</Label>
            <Input name="nome" defaultValue={c.nome} required />
          </div>
          <div>
            <Label>Código</Label>
            <Input name="codigo" defaultValue={c.codigo ?? ""} />
          </div>
          <div>
            <Label>PEO {ano} (R$)</Label>
            <Input
              name="valor_peo"
              inputMode="decimal"
              defaultValue={valorParaCampo(c.valor_peo)}
            />
          </div>
          <div className="flex items-center gap-4 sm:col-span-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="ativo" defaultChecked={c.ativo} /> Ativo
            </label>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => setEditando(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <SubmitButton>Salvar</SubmitButton>
            </div>
          </div>
        </ActionForm>
      </li>
    );
  }

  return (
    <li id={`centro-${c.id}`} className="flex scroll-mt-4 items-start gap-3 p-4 target:bg-marca-50 sm:p-5">
      <div className="min-w-0 flex-1">
        <p className={c.ativo ? "text-lg font-semibold" : "text-lg font-semibold text-slate-400"}>
          {c.nome}
          {c.codigo && <span className="ml-2 text-xs text-slate-400">{c.codigo}</span>}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          {c.modalidades.length
            ? c.modalidades.map((m) => m.nome).join(" · ")
            : "Nenhuma modalidade vinculada"}
        </p>
        <div className="mt-3">
          <UsoPeo
            peo={c.valor_peo}
            realizado={c.realizado}
            href={linkGastos({ tipo: "ano", ano }, { centro: c.id })}
          />
        </div>
      </div>
      {!c.ativo && <Badge ativo={false} />}
      <button
        aria-label={`Editar ${c.nome}`}
        onClick={() => setEditando(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
      >
        <Pencil size={16} />
      </button>
    </li>
  );
}

export function ListaCentros({
  centros,
  semCentro,
  ano,
}: {
  centros: CentroComPeo[];
  /** Gasto de modalidades ainda sem centro de custo. */
  semCentro: number;
  ano: number;
}) {
  const total = centros.reduce((s, c) => s + c.valor_peo, 0);
  const realizado = centros.reduce((s, c) => s + c.realizado, semCentro);
  return (
    <Card>
      <div className="border-b border-slate-200 p-4 sm:p-5">
        <h2 className="mb-2 text-lg font-bold tracking-tight">Total de {ano}</h2>
        <UsoPeo peo={total} realizado={realizado} href={linkGastos({ tipo: "ano", ano })} />
        <p className="mt-2 text-xs text-slate-500">
          Realizado = despesas lançadas nos projetos com nota de {ano}. As diárias dos técnicos e as
          receitas ainda não entram.
        </p>
      </div>
      {semCentro > 0 && (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Link
            href={linkGastos({ tipo: "ano", ano }, { centro: SEM_CENTRO })}
            className="font-bold tabular-nums underline"
          >
            {formatBRL(semCentro)}
          </Link>{" "}
          foram gastos em modalidades
          sem centro de custo. Entram no total, mas em nenhum centro abaixo.{" "}
          <Link href="/modalidades" className="font-medium underline">
            Definir centro
          </Link>
        </p>
      )}
      {centros.length ? (
        <ul className="divide-y divide-slate-100">
          {centros.map((c) => (
            <Linha key={c.id} c={c} ano={ano} />
          ))}
        </ul>
      ) : (
        <Vazio>Nenhum centro de custo cadastrado.</Vazio>
      )}
    </Card>
  );
}
