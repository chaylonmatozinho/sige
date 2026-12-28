"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Paperclip } from "lucide-react";
import { cx } from "@/components/ui";
import type { ProjetoResumo } from "@/lib/dados";
import { formatBRL, formatDate } from "@/lib/format";
import { numeroProjeto, SITUACOES } from "@/lib/projetos";
import { moverProjeto } from "./actions";

function periodo(p: ProjetoResumo) {
  if (!p.data_inicio) return null;
  if (!p.data_fim || p.data_fim === p.data_inicio) return formatDate(p.data_inicio);
  return `${formatDate(p.data_inicio).slice(0, 5)} a ${formatDate(p.data_fim)}`;
}

function Cartao({
  p,
  mover,
  arrastando,
}: {
  p: ProjetoResumo;
  mover: (id: string, s: string) => void;
  arrastando: (id: string | null) => void;
}) {
  const quando = periodo(p);
  const local = [p.cidade, p.uf].filter(Boolean).join(" - ");
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", p.id);
        e.dataTransfer.effectAllowed = "move";
        arrastando(p.id);
      }}
      onDragEnd={() => arrastando(null)}
      className="cursor-grab rounded-lg bg-white p-3.5 transition-shadow hover:shadow-md hover:shadow-marca-950/10 active:cursor-grabbing"
    >
      <Link href={`/projetos/${p.id}`} className="block">
        <p className="letreiro text-3xl text-marca-800">
          {String(p.numero).padStart(3, "0")}
          <span className="align-top text-[0.45em] text-slate-400">
            -{String(p.ano % 100).padStart(2, "0")}
          </span>
        </p>
        {p.modalidade && <p className="mt-2 text-xs text-slate-500">{p.modalidade.nome}</p>}
        <p className="mt-0.5 text-sm leading-snug font-semibold">
          {p.competicao}
          {p.etapa && <span className="text-slate-500"> – {p.etapa}</span>}
        </p>
        <div className="mt-2 space-y-0.5 text-xs text-slate-500">
          {quando && (
            <p className="flex items-center gap-1">
              <CalendarDays size={12} aria-hidden /> {quando}
            </p>
          )}
          {local && (
            <p className="flex items-center gap-1">
              <MapPin size={12} aria-hidden /> {local}
            </p>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm">
          <span className="font-semibold tabular-nums" title="Custo previsto do clube">
            {formatBRL(p.custo_clube)}
          </span>
          {p.anexos > 0 && (
            <span className="flex items-center gap-0.5 text-slate-500" title="Anexos">
              <Paperclip size={12} aria-hidden /> {p.anexos}
            </span>
          )}
        </div>
      </Link>
      {/* No celular não dá para arrastar: muda a coluna por aqui. */}
      <select
        aria-label={`Mover ${numeroProjeto(p.numero, p.ano)}`}
        value={p.situacao}
        onChange={(e) => mover(p.id, e.target.value)}
        className="mt-3 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-700 lg:hidden"
      >
        {SITUACOES.map((s) => (
          <option key={s.id} value={s.id}>
            Mover para: {s.rotulo}
          </option>
        ))}
      </select>
    </li>
  );
}

export function Kanban({ projetos }: { projetos: ProjetoResumo[] }) {
  const [lista, moverOtimista] = useOptimistic(
    projetos,
    (atual, { id, situacao }: { id: string; situacao: string }) =>
      atual.map((p) => (p.id === id ? { ...p, situacao } : p)),
  );
  const [, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [arrastado, setArrastado] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<string | null>(null);

  function mover(id: string, situacao: string) {
    const p = lista.find((x) => x.id === id);
    if (!p || p.situacao === situacao) return;
    setErro(null);
    startTransition(async () => {
      moverOtimista({ id, situacao });
      const r = await moverProjeto(id, situacao);
      if (r.erro) setErro(r.erro);
    });
  }

  if (!projetos.length) {
    return (
      <p className="rounded-xl bg-white p-10 text-center text-sm text-slate-500">
        Nenhum projeto neste ano.{" "}
        <Link href="/projetos/novo" className="font-medium text-marca-800 underline">
          Cadastrar o primeiro
        </Link>
      </p>
    );
  }

  return (
    <>
      {erro && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {erro}
        </p>
      )}
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto lg:gap-2 xl:gap-3 px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        {SITUACOES.map((s) => {
          const daColuna = lista.filter((p) => p.situacao === s.id);
          return (
            <section
              key={s.id}
              aria-label={s.rotulo}
              onDragOver={(e) => {
                if (!arrastado) return;
                e.preventDefault();
                setAlvo(s.id);
              }}
              onDragLeave={() => setAlvo((a) => (a === s.id ? null : a))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                setAlvo(null);
                if (id) mover(id, s.id);
              }}
              className={cx(
                "flex min-h-40 w-[82vw] max-w-80 shrink-0 snap-start scroll-ml-4 flex-col rounded-xl bg-slate-200 p-2 transition lg:min-h-[60vh] lg:w-auto lg:min-w-36 lg:flex-1 lg:shrink",
                alvo === s.id && "bg-marca-100 ring-2 ring-marca-600",
              )}
            >
              <h2 className="flex items-center gap-2 px-1.5 pt-1.5 pb-3 text-sm font-bold">
                <span className={cx("h-2.5 w-2.5 rounded-full", s.cor)} aria-hidden />
                {s.rotulo}
                <span className="ml-auto rounded-full bg-white px-2 text-xs font-medium text-slate-500">
                  {daColuna.length}
                </span>
              </h2>
              <ul className="flex min-h-16 flex-col gap-2">
                {daColuna.map((p) => (
                  <Cartao key={p.id} p={p} mover={mover} arrastando={setArrastado} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
