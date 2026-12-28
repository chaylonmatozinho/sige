"use server";

import { revalidatePath } from "next/cache";
import { buscarProjeto, listarCategorias } from "@/lib/dados";
import { nomesDeCategorias } from "@/lib/despesas";
import type { DadosPrestacao } from "@/lib/prestacao-pdf";
import { createClient } from "@/lib/supabase/server";

/** Dados do PDF, buscados na hora: a tela pode estar aberta há mais de uma hora
 * e os links das notas já terem vencido. */
export async function dadosPrestacao(id: string): Promise<DadosPrestacao | null> {
  const [projeto, categorias] = await Promise.all([buscarProjeto(id), listarCategorias()]);
  if (!projeto) return null;
  // Mesma ordem de categorias da tela do projeto.
  const ordem = new Map(categorias.map((c) => [c.id, c.ordem]));
  projeto.orcamento.sort(
    (a, b) => (ordem.get(a.categoria_id) ?? 0) - (ordem.get(b.categoria_id) ?? 0),
  );
  return { projeto, categorias: Object.fromEntries(nomesDeCategorias(categorias)) };
}

/** Marca (ou desmarca) a prestação de contas como conferida (H20). */
export async function conferirPrestacao(id: string, conferida: boolean): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { erro: "Entre de novo no sistema." };
  const { error } = await supabase
    .from("projetos")
    .update({
      prestacao_conferida_em: conferida ? new Date().toISOString() : null,
      prestacao_conferida_por: conferida ? data.user.id : null,
    })
    .eq("id", id);
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  revalidatePath(`/projetos/${id}`);
  return {};
}
