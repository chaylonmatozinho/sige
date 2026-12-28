"use client";

import { LIMITE_LEITURA_MB } from "./arquivos";
import type { Leitura } from "./leitura-nota";

// Tamanho máximo que a IA aproveita: 2576 px no maior lado e cerca de
// 3,7 megapixels no total. Acima disso só aumenta o envio.
const MAIOR_LADO = 2576;
const MAX_PIXELS = 3_700_000;

/** Reduz a foto para a leitura. O original é o que fica guardado na despesa. */
async function reduzirFoto(arquivo: File): Promise<File> {
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo); // já aplica a rotação da câmera
  } catch {
    throw new Error("Este formato de foto não abre neste navegador. Use JPG, PNG ou PDF.");
  }
  const { width: l, height: a } = imagem;
  const escala = Math.min(1, MAIOR_LADO / Math.max(l, a), Math.sqrt(MAX_PIXELS / (l * a)));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(l * escala));
  tela.height = Math.max(1, Math.round(a * escala));
  const ctx = tela.getContext("2d")!;
  ctx.fillStyle = "#fff"; // PNG transparente viraria preto em JPEG
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("Não foi possível preparar a foto para a leitura.");
  return new File([blob], "nota.jpg", { type: "image/jpeg" });
}

/** Envia a nota para a leitura por IA. Lança Error com mensagem para a pessoa. */
export async function lerNotaComIa(projetoId: string, arquivo: File): Promise<Leitura> {
  const pdf = arquivo.type === "application/pdf";
  const envio = pdf ? arquivo : await reduzirFoto(arquivo);
  if (envio.size > LIMITE_LEITURA_MB * 1024 * 1024) {
    throw new Error(
      `A IA lê PDF de até ${LIMITE_LEITURA_MB} MB. Preencha à mão ou use uma foto da nota.`,
    );
  }
  const dados = new FormData();
  dados.set("projeto_id", projetoId);
  dados.set("arquivo", envio);
  let r: Response;
  try {
    r = await fetch("/api/notas/ler", { method: "POST", body: dados });
  } catch {
    throw new Error("Sem conexão. Tente de novo ou preencha à mão.");
  }
  if (r.redirected) throw new Error("Sua sessão terminou. Entre de novo para continuar.");
  const corpo = (await r.json().catch(() => null)) as (Leitura & { erro?: string }) | null;
  if (!r.ok || !corpo || corpo.erro) {
    throw new Error(corpo?.erro ?? "Não foi possível ler a nota. Preencha à mão.");
  }
  return corpo;
}
