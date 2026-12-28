"use client";

import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import {
  filtrarGastos,
  rotuloPeriodo,
  rotulosFiltro,
  type Filtro,
  type Periodo,
} from "@/lib/gastos";
import { dadosPlanilhaCentros, dadosPlanilhaGastos } from "./actions";

function Botao({ gerar }: { gerar: () => Promise<void> }) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState(false);
  return (
    <div>
      <button
        type="button"
        disabled={gerando}
        onClick={async () => {
          setErro(false);
          setGerando(true);
          try {
            await gerar();
          } catch (e) {
            console.error(e);
            setErro(true);
          }
          setGerando(false);
        }}
        className="inline-flex items-center min-h-12 gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-marca-50 disabled:opacity-60"
      >
        <FileSpreadsheet size={16} aria-hidden /> {gerando ? "Gerando…" : "Exportar Excel"}
      </button>
      {erro && (
        <p role="alert" className="mt-2 rounded bg-white px-2 py-1 text-sm text-red-700">
          Não foi possível gerar a planilha. Confira a internet e tente de novo.
        </p>
      )}
    </div>
  );
}

const carregar = () =>
  Promise.all([import("@/lib/planilhas"), import("@/lib/planilha-cliente")]);

/** Exporta o mesmo período e os mesmos filtros que estão na tela. */
export function ExportarGastos({ periodo, filtro }: { periodo: Periodo; filtro: Filtro }) {
  return (
    <Botao
      gerar={async () => {
        const [dados, [{ planilhaGastos }, { baixarPlanilha }]] = await Promise.all([
          dadosPlanilhaGastos(periodo.de, periodo.ate),
          carregar(),
        ]);
        const gastos = filtrarGastos(dados.gastos, filtro, dados.modalidades, dados.categorias);
        const descricao = [
          rotuloPeriodo(periodo),
          ...rotulosFiltro(filtro, dados).map((r) => r.rotulo),
        ].join(" · ");
        await baixarPlanilha(
          planilhaGastos(descricao, gastos, dados),
          `gastos-${periodo.de}-a-${periodo.ate}.xlsx`,
        );
      }}
    />
  );
}

/** Exporta o resumo por centro de custo do exercício (H24). */
export function ExportarCentros({ ano }: { ano: number }) {
  return (
    <Botao
      gerar={async () => {
        const [dados, [{ planilhaCentros }, { baixarPlanilha }]] = await Promise.all([
          dadosPlanilhaCentros(ano),
          carregar(),
        ]);
        await baixarPlanilha(
          planilhaCentros(ano, dados.centros, dados.gastos, dados),
          `centros-de-custo-${ano}.xlsx`,
        );
      }}
    />
  );
}
