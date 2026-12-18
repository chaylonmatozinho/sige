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
  const mudanca: { nome: string; ativo: boolean; parent_id?: string | null } = {
    nome,
    ativo: form.get("ativo") === "on",
  };
  // "Dentro de" só vem no formulário de categorias sem subcategorias.
  if (form.has("parent_id")) {
    const parent_id = texto(form, "parent_id") || null;
    if (parent_id === id) return erro("Uma categoria não pode ficar dentro dela mesma.");
    if (parent_id) {
      const { data: pai } = await supabase
        .from("categorias_despesa")
        .select("parent_id")
        .eq("id", parent_id)
        .single();
      if (!pai || pai.parent_id) return erro("Escolha uma categoria principal.");
    } else {
      const { count } = await supabase
        .from("categorias_despesa")
        .select("id", { count: "exact", head: true })
        .eq("parent_id", id);
      if (count) return erro("Esta categoria tem subcategorias.");
    }
    mudanca.parent_id = parent_id;
  }
  const { error } = await supabase.from("categorias_despesa").update(mudanca).eq("id", id);
  const falha = erroDoBanco(error, "uma categoria");
  if (falha) return falha;
  revalidatePath("/", "layout");
  return ok();
}
