"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";
import { parseBRL } from "@/lib/format";
import { erro, erroDoBanco, ok, texto } from "@/lib/validar";

function lerAno(form: FormData) {
  const ano = Number(texto(form, "ano"));
  return Number.isInteger(ano) && ano >= 2000 && ano <= 2100 ? ano : null;
}

export async function criarCentro(_p: FormState, form: FormData): Promise<FormState> {
  const nome = texto(form, "nome");
  const codigo = texto(form, "codigo") || null;
  const ano = lerAno(form);
  const peoTxt = texto(form, "valor_peo");
  const peo = peoTxt ? parseBRL(peoTxt) : 0;
  if (!nome) return erro("Informe o nome do centro de custo.");
  if (ano === null) return erro("Exercício inválido.");
  if (peo === null || peo < 0) return erro("Valor do PEO inválido. Use, por exemplo, 15.800,00.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("centros_custo")
    .insert({ nome, codigo })
    .select("id")
    .single();
  const falha = erroDoBanco(error, "um centro de custo");
  if (falha) return falha;

  const peoRes = await supabase
    .from("orcamentos_peo")
    .insert({ centro_custo_id: data!.id, ano, valor_peo: peo });
  const falhaPeo = erroDoBanco(peoRes.error, "um PEO");
  if (falhaPeo) return falhaPeo;

  revalidatePath("/", "layout");
  return ok();
}

export async function editarCentro(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  const nome = texto(form, "nome");
  const codigo = texto(form, "codigo") || null;
  const ano = lerAno(form);
  const peo = parseBRL(texto(form, "valor_peo") || "0");
  if (!id) return erro("Centro de custo não encontrado.");
  if (!nome) return erro("Informe o nome do centro de custo.");
  if (ano === null) return erro("Exercício inválido.");
  if (peo === null || peo < 0) return erro("Valor do PEO inválido. Use, por exemplo, 15.800,00.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("centros_custo")
    .update({ nome, codigo, ativo: form.get("ativo") === "on" })
    .eq("id", id);
  const falha = erroDoBanco(error, "um centro de custo");
  if (falha) return falha;

  const peoRes = await supabase
    .from("orcamentos_peo")
    .upsert(
      { centro_custo_id: id, ano, valor_peo: peo, atualizado_em: new Date().toISOString() },
      { onConflict: "centro_custo_id,ano" },
    );
  const falhaPeo = erroDoBanco(peoRes.error, "um PEO");
  if (falhaPeo) return falhaPeo;

  revalidatePath("/", "layout");
  return ok();
}

/** Abre um novo exercício copiando o PEO de um ano anterior (só onde ainda não há valor). */
export async function copiarExercicio(_p: FormState, form: FormData): Promise<FormState> {
  const de = Number(texto(form, "de"));
  const para = Number(texto(form, "para"));
  if (!Number.isInteger(de) || !Number.isInteger(para) || de === para) {
    return erro("Escolha exercícios diferentes.");
  }
  const supabase = await createClient();
  const [origem, destino] = await Promise.all([
    supabase.from("orcamentos_peo").select("centro_custo_id, valor_peo").eq("ano", de),
    supabase.from("orcamentos_peo").select("centro_custo_id").eq("ano", para),
  ]);
  if (origem.error || destino.error) return erro("Não foi possível ler os exercícios.");
  const jaTem = new Set((destino.data ?? []).map((r) => r.centro_custo_id));
  const novos = (origem.data ?? [])
    .filter((r) => !jaTem.has(r.centro_custo_id))
    .map((r) => ({ centro_custo_id: r.centro_custo_id, ano: para, valor_peo: r.valor_peo }));
  if (!novos.length) return erro(`O exercício ${para} já tem PEO para todos os centros.`);
  const { error } = await supabase.from("orcamentos_peo").insert(novos);
  const falha = erroDoBanco(error, "um PEO");
  if (falha) return falha;
  revalidatePath("/", "layout");
  return ok();
}
