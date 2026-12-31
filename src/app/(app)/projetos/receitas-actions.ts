"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form";
import { parseBRL } from "@/lib/format";
import { ehOrigem } from "@/lib/receitas";
import { createClient } from "@/lib/supabase/server";
import { erro, erroDoBanco, ok, texto } from "@/lib/validar";

/** Cria ou altera uma receita recebida do projeto. */
export async function salvarReceita(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  const projeto_id = texto(form, "projeto_id");
  const origem = texto(form, "origem");
  if (!ehOrigem(origem)) return erro("Escolha de onde veio a receita.");
  const valor = parseBRL(texto(form, "valor"));
  if (!valor || valor <= 0) return erro("Valor inválido. Use, por exemplo, 2.250,00.");
  const data = texto(form, "data");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return erro("Informe a data do recebimento.");
  const registro = {
    origem,
    valor,
    data,
    categoria_id: texto(form, "categoria_id") || null,
    descricao: texto(form, "descricao") || null,
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("projeto_receitas").update(registro).eq("id", id)
    : await supabase.from("projeto_receitas").insert({ ...registro, projeto_id });
  if (error) return erroDoBanco(error, "a receita")!;
  revalidatePath(`/projetos/${projeto_id}`);
  return ok();
}

export async function excluirReceita(id: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projeto_receitas")
    .delete()
    .eq("id", id)
    .select("projeto_id")
    .single();
  if (error || !data) return { erro: "Não foi possível apagar a receita." };
  revalidatePath(`/projetos/${data.projeto_id}`);
  return {};
}
