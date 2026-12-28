"use client";

import { useState } from "react";
import { CornerDownRight, Pencil } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form";
import { Badge, Card, Input, Label, Select, Vazio, cx } from "@/components/ui";
import type { Categoria } from "@/lib/dados";
import { criarCategoria, editarCategoria } from "./actions";

export function NovaCategoria({ principais }: { principais: Categoria[] }) {
  return (
    <Card className="mb-6 p-4">
      <h2 className="mb-3 text-lg font-bold tracking-tight">Nova categoria ou subcategoria</h2>
      <ActionForm
        action={criarCategoria}
        resetOnSuccess
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div>
          <Label htmlFor="cat-nome">Nome</Label>
          <Input id="cat-nome" name="nome" placeholder="Ex.: Lavanderia" required />
        </div>
        <div>
          <Label htmlFor="cat-pai">Dentro de (opcional)</Label>
          <Select id="cat-pai" name="parent_id" defaultValue="">
            <option value="">— Categoria principal —</option>
            {principais
              .filter((c) => c.ativo)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
          </Select>
        </div>
        <SubmitButton>Adicionar</SubmitButton>
      </ActionForm>
    </Card>
  );
}

function Linha({
  c,
  sub = false,
  principais,
  temFilhos = false,
}: {
  c: Categoria;
  sub?: boolean;
  principais: Categoria[];
  temFilhos?: boolean;
}) {
  const [editando, setEditando] = useState(false);

  if (editando) {
    return (
      <div className={cx("bg-marca-50/50 p-3", sub && "pl-10")}>
        <ActionForm
          action={editarCategoria}
          onSuccess={() => setEditando(false)}
          className="flex flex-wrap items-center gap-3"
        >
          <input type="hidden" name="id" value={c.id} />
          <Input
            name="nome"
            defaultValue={c.nome}
            required
            aria-label="Nome"
            className="min-w-48 flex-1"
          />
          {!temFilhos && (
            <Select
              name="parent_id"
              defaultValue={c.parent_id ?? ""}
              aria-label="Dentro de"
              className="w-auto min-w-48"
            >
              <option value="">— Categoria principal —</option>
              {principais
                .filter((p) => p.id !== c.id && (p.ativo || p.id === c.parent_id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    Dentro de: {p.nome}
                  </option>
                ))}
            </Select>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="ativo" defaultChecked={c.ativo} /> Ativa
          </label>
          <button
            type="button"
            onClick={() => setEditando(false)}
            className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            Cancelar
          </button>
          <SubmitButton>Salvar</SubmitButton>
        </ActionForm>
      </div>
    );
  }

  return (
    <div className={cx("flex items-center gap-3 px-4 py-2.5", sub && "pl-10")}>
      {sub && <CornerDownRight size={14} className="text-slate-400" aria-hidden />}
      <span
        className={cx(
          "flex-1",
          sub ? "text-sm" : "font-medium",
          !c.ativo && "text-slate-400",
        )}
      >
        {c.nome}
      </span>
      {!c.ativo && <Badge ativo={false} />}
      <button
        aria-label={`Editar ${c.nome}`}
        onClick={() => setEditando(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
      >
        <Pencil size={16} />
      </button>
    </div>
  );
}

export function ListaCategorias({ categorias }: { categorias: Categoria[] }) {
  const [mostrarInativas, setMostrarInativas] = useState(false);
  const visiveis = mostrarInativas ? categorias : categorias.filter((c) => c.ativo);
  const principais = visiveis.filter((c) => !c.parent_id);
  const todasPrincipais = categorias.filter((c) => !c.parent_id);
  const inativas = categorias.filter((c) => !c.ativo).length;

  return (
    <Card>
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-lg font-bold tracking-tight">{principais.length} categorias</h2>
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
      {principais.length ? (
        <ul className="divide-y divide-slate-100">
          {principais.map((c) => (
            <li key={c.id}>
              <Linha
                c={c}
                principais={todasPrincipais}
                temFilhos={categorias.some((s) => s.parent_id === c.id)}
              />
              {visiveis
                .filter((s) => s.parent_id === c.id)
                .map((s) => (
                  <Linha key={s.id} c={s} sub principais={todasPrincipais} />
                ))}
            </li>
          ))}
        </ul>
      ) : (
        <Vazio>Nenhuma categoria cadastrada.</Vazio>
      )}
    </Card>
  );
}
