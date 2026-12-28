// Gera o .xlsx no navegador e abre o download.

import writeExcelFile from "write-excel-file/browser";
import type { Aba } from "./planilhas";
import { salvarBlob } from "./prestacao-cliente";

export async function baixarPlanilha(abas: Aba[], nome: string) {
  const opcoes = { worker: false, fontFamily: "Calibri", fontSize: 11 };
  salvarBlob(await writeExcelFile(abas, opcoes).toBlob(), nome);
}
