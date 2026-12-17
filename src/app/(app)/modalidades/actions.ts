"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";
import { erro, erroDoBanco, ok, texto } from "@/lib/validar";

function campos(form: FormData) {
  const nome = texto(form, "nome");
  const centro = texto(form, "centro_custo_id");
  const numeroTxt = texto(form, "numero");
  const numero = numeroTxt ? Number(numeroTxt) : null;
  return { nome, centro_custo_id: centro || null, numero };
}

export async function criarModalidade(_p: FormState, form: FormData): Promise<FormState> {
  const { nome, centro_custo_id, numero } = campos(form);
  if (!nome) return erro("Informe o nome da modalidade.");
  if (numero !== null && !Number.isInteger(numero)) return erro("Número inválido.");

  const supabase = await createClient();
  let proximo = numero;
  if (proximo === null) {
    const { data } = await supabase
      .from("modalidades")
      .select("numero")
      .order("numero", { ascending: false, nullsFirst: false })
      .limit(1);
    proximo = ((data?.[0]?.numero as number | null) ?? 0) + 1;
  }
  const { error } = await supabase
    .from("modalidades")
    .insert({ nome, centro_custo_id, numero: proximo });
  const falha = erroDoBanco(error, "uma modalidade");
  if (falha) return falha;
  revalidatePath("/", "layout");
  return ok();
}

export async function editarModalidade(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  const { nome, centro_custo_id, numero } = campos(form);
  if (!id) return erro("Modalidade não encontrada.");
  if (!nome) return erro("Informe o nome da modalidade.");
  if (numero !== null && !Number.isInteger(numero)) return erro("Número inválido.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("modalidades")
    .update({ nome, centro_custo_id, numero, ativo: form.get("ativo") === "on" })
    .eq("id", id);
  const falha = erroDoBanco(error, "uma modalidade");
  if (falha) return falha;
  revalidatePath("/", "layout");
  return ok();
}
