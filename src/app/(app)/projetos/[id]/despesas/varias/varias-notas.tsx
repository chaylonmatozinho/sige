"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Files, LoaderCircle } from "lucide-react";
import { Card, cx } from "@/components/ui";
import type { Adiantamento, Categoria } from "@/lib/dados";
import type { Leitura } from "@/lib/leitura-nota";
import { lerNotaComIa } from "@/lib/ler-nota-cliente";
import { FormularioDespesa } from "../formulario";

const MAX_NOTAS = 20;
const EM_PARALELO = 3;

type Nota = {
  id: string;
  arquivo: File;
  situacao: "fila" | "lendo" | "conferir" | "salva";
  leitura: Leitura | null;
  /** Ordem em que a leitura terminou. */
  pronta: number;
  erro?: string;
  resumo?: string;
};

/**
 * Envio de várias notas de uma vez (H17). As notas ficam só nesta tela até a
 * pessoa conferir e salvar cada uma; nada é gravado sem conferência.
 */
export function VariasNotas({
  projetoId,
  categorias,
  categoriasDoOrcamento,
  adiantamentos,
}: {
  projetoId: string;
  categorias: Categoria[];
  categoriasDoOrcamento: string[];
  adiantamentos: Adiantamento[];
}) {
  const [notas, setNotas] = useState<Nota[]>([]);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const fila = useRef<Nota[]>([]);
  const lendo = useRef(0);
  const prontas = useRef(0);

  const pendentes = notas.filter((n) => n.situacao !== "salva");
  const temPendentes = pendentes.length > 0;
  // Sem escolha da pessoa, abre a que ficou pronta há mais tempo. Assim o
  // formulário aberto não muda quando outra nota termina de ser lida.
  const aberta =
    pendentes.find((n) => n.id === abertaId) ??
    pendentes
      .filter((n) => n.situacao === "conferir")
      .sort((a, b) => a.pronta - b.pronta)[0];

  useEffect(() => {
    if (!temPendentes) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [temPendentes]);

  function mudar(id: string, novo: Partial<Nota>) {
    setNotas((atual) => atual.map((n) => (n.id === id ? { ...n, ...novo } : n)));
  }

  function lerProximas() {
    while (lendo.current < EM_PARALELO && fila.current.length) {
      const nota = fila.current.shift()!;
      lendo.current++;
      mudar(nota.id, { situacao: "lendo" });
      lerNotaComIa(projetoId, nota.arquivo)
        .then((leitura) => mudar(nota.id, { situacao: "conferir", pronta: ++prontas.current, leitura }))
        .catch((e: Error) => mudar(nota.id, { situacao: "conferir", pronta: ++prontas.current, erro: e.message }))
        .finally(() => {
          lendo.current--;
          lerProximas();
        });
    }
  }

  function adicionar(arquivos: File[]) {
    const vagas = Math.max(0, MAX_NOTAS - pendentes.length);
    setAviso(
      arquivos.length > vagas
        ? `São até ${MAX_NOTAS} notas por vez. ${arquivos.length - vagas} ficaram de fora: envie depois de salvar estas.`
        : null,
    );
    const novas = arquivos.slice(0, vagas).map(
      (arquivo): Nota => ({ id: crypto.randomUUID(), arquivo, situacao: "fila", leitura: null, pronta: 0 }),
    );
    setNotas((atual) => [...atual, ...novas]);
    fila.current.push(...novas);
    lerProximas();
  }

  const salvas = notas.length - pendentes.length;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-600 focus-within:border-marca-600 hover:border-marca-600 hover:text-marca-800">
          <Files size={18} aria-hidden />
          Escolher fotos ou PDFs das notas
          <input
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const arquivos = [...(e.target.files ?? [])];
              e.target.value = "";
              adicionar(arquivos);
            }}
          />
        </label>
        <p className="mt-2 text-xs text-slate-500">
          Uma nota por arquivo, até {MAX_NOTAS} por vez. A IA lê cada uma ao escolher; você confere e
          salva uma a uma.
        </p>
        {aviso && <p className="mt-2 text-sm text-amber-700">{aviso}</p>}
      </Card>

      {notas.length > 0 && (
        <Card>
          <p role="status" className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">
            {salvas} de {notas.length} salvas
          </p>
          <ul className="divide-y divide-slate-100">
            {notas.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  disabled={n.situacao !== "conferir"}
                  aria-current={n.id === aberta?.id || undefined}
                  onClick={() => setAbertaId(n.id)}
                  className={cx(
                    "flex w-full items-center gap-3 px-4 py-2 text-left text-sm",
                    n.situacao === "conferir" && "hover:bg-slate-50",
                    n.id === aberta?.id && "bg-marca-100",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {n.resumo ?? (n.leitura?.valores.fornecedor || n.arquivo.name)}
                  </span>
                  <SituacaoNota nota={n} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Todas ficam montadas para não perder o que foi corrigido ao trocar de nota. */}
      {pendentes
        .filter((n) => n.situacao === "conferir")
        .map((n) => (
          <div key={n.id} hidden={n.id !== aberta?.id}>
            <FormularioDespesa
              projetoId={projetoId}
              categorias={categorias}
              categoriasDoOrcamento={categoriasDoOrcamento}
              adiantamentos={adiantamentos}
              iaAtiva
              lote={{
                arquivo: n.arquivo,
                leitura: n.leitura,
                erro: n.erro,
                aoSalvar: (resumo) => mudar(n.id, { situacao: "salva", resumo }),
                aoDescartar: () => setNotas((atual) => atual.filter((x) => x.id !== n.id)),
              }}
            />
          </div>
        ))}

      {salvas > 0 && !temPendentes && (
        <Link
          href={`/projetos/${projetoId}#despesas`}
          className="inline-flex rounded-lg bg-marca-800 px-3 py-2 text-sm font-medium text-white hover:bg-marca-900"
        >
          Ver despesas do projeto
        </Link>
      )}
    </div>
  );
}

function SituacaoNota({ nota }: { nota: Nota }) {
  if (nota.situacao === "salva")
    return (
      <span className="inline-flex items-center gap-1 text-xs text-marca-800">
        <Check size={14} aria-hidden /> Salva
      </span>
    );
  if (nota.situacao === "conferir")
    return nota.erro ? (
      <span className="text-xs text-red-700">Preencher à mão</span>
    ) : (
      <span className="text-xs text-amber-700">Conferir</span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      <LoaderCircle size={14} className="animate-spin" aria-hidden />
      {nota.situacao === "lendo" ? "Lendo…" : "Na fila"}
    </span>
  );
}
