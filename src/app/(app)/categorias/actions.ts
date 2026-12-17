"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";
import { erro, erroDoBanco, ok, texto } from "@/lib/validar";

export async function criarCategoria(_p: FormState, form: FormData): Promise<FormState> {
  const nome = texto(form, "nome");
  const parent_id = texto(form, "parent_id") || null;
  if (!nome) return erro("Informe o nome da categoria.");

  const supabase = await createClient();
  let query = supabase
    .from("categorias_despesa")
    .select("ordem")
    .order("ordem", { ascending: false })
    .limit(1);
  query = parent_id ? query.eq("parent_id", parent_id) : query.is("parent_id", null);
  const { data } = await query;
  const ordem = ((data?.[0]?.ordem as number | undefined) ?? 0) + 1;

  const { error } = await supabase
    .from("categorias_despesa")
    .insert({ nome, parent_id, ordem });
  const falha = erroDoBanco(error, parent_id ? "uma subcategoria" : "uma categoria");
  if (falha) return falha;
  revalidatePath("/", "layout");
  return ok();
}

export async function editarCategoria(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  const nome = texto(form, "nome");
  if (!id) return erro("Categoria não encontrada.");
  if (!nome) return erro("Informe o nome da categoria.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("categorias_despesa")
    .update({ nome, ativo: form.get("ativo") === "on" })
    .eq("id", id);
  const falha = erroDoBanco(error, "uma categoria");
  if (falha) return falha;
  revalidatePath("/", "layout");
  return ok();
}
