"use client";

import { useState, useTransition } from "react";
import { CircleCheck, ClipboardCheck, FileDown, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui";
import { formatDiaLocal } from "@/lib/format";
import { baixarNota, salvarArquivo } from "@/lib/prestacao-cliente";
import { moverProjeto } from "../actions";
import { conferirPrestacao, dadosPrestacao } from "../prestacao-actions";

const botao =
  "inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-60";
const principal = `${botao} bg-marca-800 text-white hover:bg-marca-900`;
const secundario = `${botao} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;

export function Prestacao({
  projetoId,
  numero,
  situacao,
  conferidaEm,
  pendencias,
}: {
  projetoId: string;
  numero: string;
  situacao: string;
  conferidaEm: string | null;
  pendencias: string[];
}) {
  const [gerando, setGerando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [pendente, startTransition] = useTransition();

  async function gerar() {
    setErro(null);
    setFalhas([]);
    setGerando("Preparando…");
    try {
      const [dados, { gerarPrestacaoPdf }] = await Promise.all([
        dadosPrestacao(projetoId),
        import("@/lib/prestacao-pdf"),
      ]);
      if (!dados) throw new Error("projeto não encontrado");
      const total = dados.projeto.despesas.filter((d) => d.nota_caminho).length;
      let n = 0;
      const r = await gerarPrestacaoPdf(
        dados,
        (d) => {
          setGerando(`Juntando a nota ${++n} de ${total}…`);
          return baixarNota(d);
        },
        new Date().toLocaleDateString("en-CA"),
      );
      salvarArquivo(r.pdf, `prestacao-de-contas-${numero}.pdf`);
      setFalhas(r.falhas);
    } catch (e) {
      console.error(e);
      setErro("Não foi possível gerar o PDF. Confira a internet e tente de novo.");
    }
    setGerando(null);
  }

  function executar(acao: () => Promise<{ erro?: string }>) {
    setErro(null);
    startTransition(async () => {
      const r = await acao();
      if (r.erro) setErro(r.erro);
    });
  }

  return (
    <Card>
      <h2 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-lg font-bold tracking-tight">
        <ClipboardCheck size={16} aria-hidden /> Prestação de contas
      </h2>
      <div className="space-y-3 p-4">
        {pendencias.length > 0 && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <p className="flex items-center gap-2 font-medium">
              <TriangleAlert size={15} aria-hidden /> Ainda falta
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {pendencias.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        <button type="button" onClick={gerar} disabled={gerando !== null} className={secundario}>
          <FileDown size={16} aria-hidden /> {gerando ?? "Baixar PDF com as notas"}
        </button>
        {falhas.length > 0 && (
          <p role="alert" className="text-sm text-amber-800">
            O PDF foi gerado, mas estes arquivos não abriram e precisam ser impressos à parte:{" "}
            {falhas.join(", ")}.
          </p>
        )}

        {conferidaEm ? (
          <>
            <p className="flex items-center gap-2 text-sm text-marca-800">
              <CircleCheck size={16} aria-hidden /> Conferida em {formatDiaLocal(conferidaEm)}
              <button
                type="button"
                disabled={pendente}
                onClick={() => executar(() => conferirPrestacao(projetoId, false))}
                className="ml-auto text-xs text-slate-500 hover:underline"
              >
                Desfazer
              </button>
            </p>
            {situacao !== "finalizado" && situacao !== "cancelado" && (
              <button
                type="button"
                disabled={pendente}
                onClick={() => executar(() => moverProjeto(projetoId, "finalizado"))}
                className={principal}
              >
                Finalizar projeto
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={pendente}
              onClick={() => executar(() => conferirPrestacao(projetoId, true))}
              className={principal}
            >
              Marcar como conferida
            </button>
            <p className="text-xs text-slate-400">
              Se uma despesa ou receita mudar depois, será preciso conferir de novo.
            </p>
          </>
        )}
        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}
      </div>
    </Card>
  );
}
