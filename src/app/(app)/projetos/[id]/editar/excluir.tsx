"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Input } from "@/components/ui";
import { excluirProjeto } from "../../actions";

export function ExcluirProjeto({ id }: { id: string }) {
  const [aberto, setAberto] = useState(false);
  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="mt-8 text-sm text-red-700 hover:underline"
      >
        Excluir este projeto…
      </button>
    );
  }
  return (
    <Card className="mt-8 border-red-200 p-4">
      <p className="mb-3 text-sm text-red-800">
        Excluir apaga o projeto, o orçamento e todos os anexos. Não dá para desfazer. Se o
        projeto só não vai acontecer, prefira movê-lo para <strong>Cancelado</strong>.
      </p>
      <ActionForm action={excluirProjeto} className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="id" value={id} />
        <Input name="confirmar" placeholder="Digite EXCLUIR" className="sm:max-w-48" />
        <SubmitButton variante="perigo">Excluir definitivamente</SubmitButton>
      </ActionForm>
    </Card>
  );
}
