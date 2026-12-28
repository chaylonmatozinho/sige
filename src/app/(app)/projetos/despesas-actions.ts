"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";
import { lerDocumento } from "@/lib/despesas";
import { parseBRL } from "@/lib/format";
import { erro, erroDoBanco, ok, texto } from "@/lib/validar";

function data(form: FormData, campo: string): string | null {
  const t = texto(form, campo);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

function atualizar(projetoId: string) {
  revalidatePath(`/projetos/${projetoId}`);
  revalidatePath("/projetos");
}

// ---------- Despesas (H11, H12) ----------
// A nota é enviada pelo navegador direto ao Storage (sem o limite de tamanho
// das Server Actions); aqui chegam só o caminho e os dados do arquivo.

export async function salvarDespesa(_p: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const id = texto(form, "id");
  const projeto_id = texto(form, "projeto_id");
  const novaNota = texto(form, "nota_caminho");

  // Se algo der errado, apaga a nota que acabou de subir para não sobrar lixo.
  async function falha(msg: FormState): Promise<FormState> {
    if (novaNota) await supabase.storage.from("projetos").remove([novaNota]);
    return msg;
  }

  if (!projeto_id) return falha(erro("Projeto não encontrado."));
  if (novaNota && !novaNota.startsWith(`${projeto_id}/despesas/`)) {
    return erro("Caminho da nota inválido.");
  }
  const dataDespesa = data(form, "data");
  if (!dataDespesa) return falha(erro("Informe a data da nota."));
  const fornecedor = texto(form, "fornecedor");
  if (!fornecedor) return falha(erro("Informe o fornecedor (nome na nota)."));
  const cnpj = lerDocumento(texto(form, "cnpj"));
  if (cnpj === null) return falha(erro("CNPJ ou CPF inválido. Confira os números."));
  const valor = parseBRL(texto(form, "valor"));
  if (!valor || valor <= 0) return falha(erro("Valor inválido. Use, por exemplo, 150,90."));
  const categoria_id = texto(form, "categoria_id");
  if (!categoria_id) return falha(erro("Escolha a categoria."));

  const registro: Record<string, unknown> = {
    projeto_id,
    categoria_id,
    adiantamento_id: texto(form, "adiantamento_id") || null,
    data: dataDespesa,
    fornecedor,
    cnpj: cnpj || null,
    numero_nota: texto(form, "numero_nota") || null,
    descricao: texto(form, "descricao") || null,
    valor,
  };
  if (novaNota) {
    Object.assign(registro, {
      nota_caminho: novaNota,
      nota_nome: texto(form, "nota_nome") || null,
      nota_mime: texto(form, "nota_mime") || null,
      nota_tamanho: Number(texto(form, "nota_tamanho")) || null,
    });
  }
  const removerNota = texto(form, "remover_nota") === "1";
  if (removerNota && !novaNota) {
    Object.assign(registro, { nota_caminho: null, nota_nome: null, nota_mime: null, nota_tamanho: null });
  }

  if (id) {
    const { data: antiga } = await supabase
      .from("projeto_despesas")
      .select("nota_caminho")
      .eq("id", id)
      .single();
    const { error } = await supabase
      .from("projeto_despesas")
      .update({ ...registro, atualizado_em: new Date().toISOString() })
      .eq("id", id);
    if (error) return falha(erroDoBanco(error, "a despesa")!);
    if (antiga?.nota_caminho && (novaNota || removerNota)) {
      await supabase.storage.from("projetos").remove([antiga.nota_caminho]);
    }
  } else {
    const { error } = await supabase.from("projeto_despesas").insert(registro);
    if (error) return falha(erroDoBanco(error, "a despesa")!);
  }

  atualizar(projeto_id);
  if (texto(form, "depois") === "outra") redirect(`/projetos/${projeto_id}/despesas/nova?ok=1&data=${dataDespesa}`);
  redirect(`/projetos/${projeto_id}#despesas`);
}

export async function excluirDespesa(id: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projeto_despesas")
    .select("projeto_id, nota_caminho")
    .eq("id", id)
    .single();
  if (error || !data) return { erro: "Despesa não encontrada." };
  const del = await supabase.from("projeto_despesas").delete().eq("id", id);
  if (del.error) return { erro: `Não foi possível apagar: ${del.error.message}` };
  if (data.nota_caminho) await supabase.storage.from("projetos").remove([data.nota_caminho]);
  atualizar(data.projeto_id);
  redirect(`/projetos/${data.projeto_id}#despesas`);
}

// ---------- Adiantamentos (H13) ----------

export async function criarAdiantamento(_p: FormState, form: FormData): Promise<FormState> {
  const projeto_id = texto(form, "projeto_id");
  const responsavel = texto(form, "responsavel");
  if (!responsavel) return erro("Informe quem recebeu o dinheiro.");
  const valor = parseBRL(texto(form, "valor"));
  if (!valor || valor <= 0) return erro("Valor inválido. Use, por exemplo, 1.600,00.");
  const supabase = await createClient();
  const { error } = await supabase.from("projeto_adiantamentos").insert({
    projeto_id,
    responsavel,
    valor,
    data: data(form, "data"),
    observacoes: texto(form, "observacoes") || null,
  });
  if (error) return erroDoBanco(error, "o adiantamento")!;
  atualizar(projeto_id);
  return ok();
}

/** Registra (ou desfaz, com valor vazio) a devolução da sobra ao clube. */
export async function registrarDevolucao(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  const projeto_id = texto(form, "projeto_id");
  const t = texto(form, "valor_devolvido");
  const valor = t ? parseBRL(t) : null;
  if (t && (valor === null || valor < 0)) return erro("Valor devolvido inválido.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("projeto_adiantamentos")
    .update({
      valor_devolvido: valor,
      data_devolucao: valor === null ? null : data(form, "data_devolucao"),
    })
    .eq("id", id);
  if (error) return erroDoBanco(error, "a devolução")!;
  atualizar(projeto_id);
  return ok();
}

export async function excluirAdiantamento(id: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projeto_adiantamentos")
    .delete()
    .eq("id", id)
    .select("projeto_id")
    .single();
  if (error || !data) return { erro: "Não foi possível apagar o adiantamento." };
  atualizar(data.projeto_id);
  return {};
}
