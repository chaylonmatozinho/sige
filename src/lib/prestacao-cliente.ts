// Parte da prestação de contas que só roda no navegador: baixa as notas do
// Storage e reduz as fotos. Assim o PDF não passa pelo servidor, que tem limite
// de tamanho de resposta.

import type { Despesa } from "./dados";
import type { NotaBaixada } from "./prestacao-pdf";

/** Lado maior da foto no PDF: nítida numa folha A4 sem deixar o arquivo enorme. */
const LADO_MAXIMO = 1800;

export async function baixarNota(d: Despesa): Promise<NotaBaixada> {
  if (!d.nota_url) return null;
  const resposta = await fetch(d.nota_url);
  if (!resposta.ok) return null;
  const arquivo = await resposta.blob();
  const inicio = new TextDecoder("latin1").decode(await arquivo.slice(0, 1024).arrayBuffer());
  if (inicio.includes("%PDF-")) {
    return { tipo: "pdf", bytes: new Uint8Array(await arquivo.arrayBuffer()) };
  }
  // Já aplica a rotação gravada pela câmera.
  const foto = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(foto.width, foto.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(foto.width * escala));
  tela.height = Math.max(1, Math.round(foto.height * escala));
  const ctx = tela.getContext("2d")!;
  ctx.fillStyle = "#fff"; // PNG transparente viraria preto em JPEG
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(foto, 0, 0, tela.width, tela.height);
  foto.close();
  const jpg = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.8));
  return jpg && { tipo: "jpg", bytes: new Uint8Array(await jpg.arrayBuffer()) };
}

export function salvarArquivo(bytes: Uint8Array, nome: string) {
  salvarBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), nome);
}

export function salvarBlob(arquivo: Blob, nome: string) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  // Dá tempo de o navegador do celular começar o download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
