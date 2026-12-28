"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form";
import { Badge, Card, Input, Label, Select, Vazio } from "@/components/ui";
import type { CentroCusto, Modalidade } from "@/lib/dados";
import { criarModalidade, editarModalidade } from "./actions";

function OpcoesCentro({ centros }: { centros: CentroCusto[] }) {
  return (
    <>
      <option value="">— A definir —</option>
      {centros.map((c) => (
        <option key={c.id} value={c.id}>
          {c.nome}
          {c.ativo ? "" : " (inativo)"}
        </option>
      ))}
    </>
  );
}

export function NovaModalidade({ centros }: { centros: CentroCusto[] }) {
  return (
    <Card className="mb-6 p-4">
      <h2 className="mb-3 text-lg font-bold tracking-tight">Nova modalidade ou unidade gerencial</h2>
      <ActionForm
        action={criarModalidade}
        resetOnSuccess
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div>
          <Label htmlFor="nova-nome">Nome</Label>
          <Input id="nova-nome" name="nome" placeholder="Ex.: Futsal Sub-15" required />
        </div>
        <div>
          <Label htmlFor="nova-centro">Centro de custo oficial</Label>
          <Select id="nova-centro" name="centro_custo_id" defaultValue="">
            <OpcoesCentro centros={centros.filter((c) => c.ativo)} />
          </Select>
        </div>
        <SubmitButton>Adicionar</SubmitButton>
      </ActionForm>
    </Card>
  );
}

function Linha({ m, centros }: { m: Modalidade; centros: CentroCusto[] }) {
  const [editando, setEditando] = useState(false);
  const centro = centros.find((c) => c.id === m.centro_custo_id);

  if (editando) {
    return (
      <li className="bg-marca-50/50 p-4">
        <ActionForm
          action={editarModalidade}
          onSuccess={() => setEditando(false)}
          className="grid gap-3 sm:grid-cols-[5rem_1fr_1fr] sm:items-end"
        >
          <input type="hidden" name="id" value={m.id} />
          <div>
            <Label>Nº</Label>
            <Input name="numero" type="number" defaultValue={m.numero ?? ""} />
          </div>
          <div>
            <Label>Nome</Label>
            <Input name="nome" defaultValue={m.nome} required />
          </div>
          <div>
            <Label>Centro de custo oficial</Label>
            <Select name="centro_custo_id" defaultValue={m.centro_custo_id ?? ""}>
              <OpcoesCentro centros={centros} />
            </Select>
          </div>
          <div className="flex items-center gap-4 sm:col-span-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="ativo" defaultChecked={m.ativo} /> Ativa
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
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="letreiro w-10 shrink-0 text-xl tabular-nums text-marca-700">
        {m.numero != null ? String(m.numero).padStart(2, "0") : "—"}
      </span>
      <div className="min-w-0 flex-1">
        <p className={m.ativo ? "font-medium" : "font-medium text-slate-400"}>{m.nome}</p>
        <p className="text-xs text-slate-500">
          {centro ? (
            <>Centro de custo: {centro.nome}</>
          ) : (
            <span className="text-amber-700">Centro de custo a definir</span>
          )}
        </p>
      </div>
      {!m.ativo && <Badge ativo={false} />}
      <button
        aria-label={`Editar ${m.nome}`}
        onClick={() => setEditando(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
      >
        <Pencil size={16} />
      </button>
    </li>
  );
}

export function ListaModalidades({
  modalidades,
  centros,
}: {
  modalidades: Modalidade[];
  centros: CentroCusto[];
}) {
  const [mostrarInativas, setMostrarInativas] = useState(false);
  const visiveis = mostrarInativas ? modalidades : modalidades.filter((m) => m.ativo);
  const inativas = modalidades.length - modalidades.filter((m) => m.ativo).length;

  return (
    <Card>
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-lg font-bold tracking-tight">
          {visiveis.length} {visiveis.length === 1 ? "modalidade" : "modalidades"}
        </h2>
        {inativas > 0 && (
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={mostrarInativas}
              onChange={(e) => setMostrarInativas(e.target.checked)}
            />
            Mostrar inativas ({inativas})
          </label>
        )}
      </div>
      {visiveis.length ? (
        <ul className="divide-y divide-slate-100">
          {visiveis.map((m) => (
            <Linha key={m.id} m={m} centros={centros} />
          ))}
        </ul>
      ) : (
        <Vazio>Nenhuma modalidade cadastrada.</Vazio>
      )}
    </Card>
  );
}
