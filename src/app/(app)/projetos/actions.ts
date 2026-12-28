"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";
import { parseBRL } from "@/lib/format";
import { ehSituacao, lerNumeroProjeto, numeroProjeto } from "@/lib/projetos";
import { erro, erroDoBanco, texto } from "@/lib/validar";

function inteiro(form: FormData, campo: string): number | null | "invalido" {
  const t = texto(form, campo);
  if (!t) return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 0 ? n : "invalido";
}

function data(form: FormData, campo: string): string | null {
  const t = texto(form, campo);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

type Lido =
  | { erro: FormState }
  | {
      projeto: Record<string, unknown>;
      orcamento: { categoria_id: string; despesa_prevista: number; receita_prevista: number }[];
    };

/** Lê e valida os campos do formulário do projeto (novo e edição). */
function lerFormulario(form: FormData): Lido {
  const num = lerNumeroProjeto(texto(form, "numero"));
  if (!num) return { erro: erro("Número do projeto inválido. Use o padrão 171-26.") };
  const modalidade_id = texto(form, "modalidade_id");
  if (!modalidade_id) return { erro: erro("Escolha a modalidade.") };
  const competicao = texto(form, "competicao");
  if (!competicao) return { erro: erro("Informe a competição ou evento.") };

  const data_inicio = data(form, "data_inicio");
  const data_fim = data(form, "data_fim");
  if (data_inicio && data_fim && data_fim < data_inicio) {
    return { erro: erro("A data de término é antes da data de início.") };
  }

  const uf = texto(form, "uf").toUpperCase() || null;
  if (uf && !/^[A-Z]{2}$/.test(uf)) return { erro: erro("UF deve ter 2 letras, ex.: PR.") };

  const qtd_atletas = inteiro(form, "qtd_atletas");
  const qtd_comissao = inteiro(form, "qtd_comissao");
  const diarias_tecnicos = inteiro(form, "diarias_tecnicos");
  const diarias_dias = inteiro(form, "diarias_dias");
  if ([qtd_atletas, qtd_comissao, diarias_tecnicos, diarias_dias].includes("invalido")) {
    return { erro: erro("Quantidades devem ser números inteiros.") };
  }
  const diariasTxt = texto(form, "diarias_valor");
  const diarias_valor = diariasTxt ? parseBRL(diariasTxt) : 0;
  if (diarias_valor === null || diarias_valor < 0) {
    return { erro: erro("Valor das diárias inválido. Use, por exemplo, 1.400,00.") };
  }

  // Linhas do orçamento previsto (H08): categoria + despesa + receita.
  const categorias = form.getAll("orc_categoria").map(String);
  const despesas = form.getAll("orc_despesa").map(String);
  const receitas = form.getAll("orc_receita").map(String);
  const orcamento: Extract<Lido, { orcamento: unknown }>["orcamento"] = [];
  const vistas = new Set<string>();
  for (let i = 0; i < categorias.length; i++) {
    const categoria_id = categorias[i];
    const d = despesas[i]?.trim() ? parseBRL(despesas[i]) : 0;
    const r = receitas[i]?.trim() ? parseBRL(receitas[i]) : 0;
    if (!categoria_id) {
      if (d || r) return { erro: erro(`Escolha a categoria do item ${i + 1} do orçamento.`) };
      continue;
    }
    if (d === null || r === null || d < 0 || r < 0) {
      return { erro: erro(`Valor inválido no item ${i + 1} do orçamento.`) };
    }
    if (vistas.has(categoria_id)) {
      return { erro: erro("Há uma categoria repetida no orçamento. Junte os valores numa linha só.") };
    }
    vistas.add(categoria_id);
    if (d || r) orcamento.push({ categoria_id, despesa_prevista: d, receita_prevista: r });
  }

  return {
    projeto: {
      numero: num.numero,
      ano: num.ano,
      modalidade_id,
      competicao,
      etapa: texto(form, "etapa") || null,
      cidade: texto(form, "cidade") || null,
      uf,
      data_projeto: data(form, "data_projeto"),
      data_inicio,
      data_fim,
      responsavel: texto(form, "responsavel") || null,
      qtd_atletas,
      qtd_comissao,
      atletas: texto(form, "atletas") || null,
      justificativa: texto(form, "justificativa") || null,
      objetivos: texto(form, "objetivos") || null,
      observacoes: texto(form, "observacoes") || null,
      diarias_tecnicos: diarias_tecnicos ?? 0,
      diarias_dias: diarias_dias ?? 0,
      diarias_valor,
    },
    orcamento,
  };
}

function erroNumero(e: { code?: string; message: string } | null, numero: string) {
  if (e?.code === "23505") return erro(`Já existe o projeto ${numero}.`);
  return erroDoBanco(e, "um projeto");
}

export async function criarProjeto(_p: FormState, form: FormData): Promise<FormState> {
  const lido = lerFormulario(form);
  if ("erro" in lido) return lido.erro;
  const situacao = texto(form, "situacao");

  const supabase = await createClient();
  const { data: novo, error } = await supabase
    .from("projetos")
    .insert({ ...lido.projeto, situacao: ehSituacao(situacao) ? situacao : "elaboracao" })
    .select("id")
    .single();
  const n = numeroProjeto(lido.projeto.numero as number, lido.projeto.ano as number);
  const falha = erroNumero(error, n);
  if (falha) return falha;

  if (lido.orcamento.length) {
    const res = await supabase
      .from("projeto_orcamento")
      .insert(lido.orcamento.map((o) => ({ ...o, projeto_id: novo!.id })));
    if (res.error) return erroDoBanco(res.error, "o orçamento")!;
  }

  revalidatePath("/", "layout");
  redirect(`/projetos/${novo!.id}`);
}

export async function editarProjeto(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  if (!id) return erro("Projeto não encontrado.");
  const lido = lerFormulario(form);
  if ("erro" in lido) return lido.erro;

  const supabase = await createClient();
  const { error } = await supabase
    .from("projetos")
    .update({ ...lido.projeto, atualizado_em: new Date().toISOString() })
    .eq("id", id);
  const n = numeroProjeto(lido.projeto.numero as number, lido.projeto.ano as number);
  const falha = erroNumero(error, n);
  if (falha) return falha;

  // Orçamento: substitui as linhas pelas do formulário.
  const del = await supabase.from("projeto_orcamento").delete().eq("projeto_id", id);
  if (del.error) return erroDoBanco(del.error, "o orçamento")!;
  if (lido.orcamento.length) {
    const res = await supabase
      .from("projeto_orcamento")
      .insert(lido.orcamento.map((o) => ({ ...o, projeto_id: id })));
    if (res.error) return erroDoBanco(res.error, "o orçamento")!;
  }

  revalidatePath("/", "layout");
  redirect(`/projetos/${id}`);
}

/** Move o projeto de coluna no Kanban (H09). */
export async function moverProjeto(id: string, situacao: string): Promise<{ erro?: string }> {
  if (!ehSituacao(situacao)) return { erro: "Situação inválida." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("projetos")
    .update({ situacao, atualizado_em: new Date().toISOString() })
    .eq("id", id);
  if (error) return { erro: `Não foi possível mover: ${error.message}` };
  revalidatePath("/", "layout");
  return {};
}

export async function excluirProjeto(_p: FormState, form: FormData): Promise<FormState> {
  const id = texto(form, "id");
  if (texto(form, "confirmar").toUpperCase() !== "EXCLUIR") {
    return erro('Para confirmar, digite EXCLUIR no campo.');
  }
  const supabase = await createClient();
  const { data: anexos } = await supabase
    .from("projeto_anexos")
    .select("caminho")
    .eq("projeto_id", id);
  const { data: notas } = await supabase
    .from("projeto_despesas")
    .select("nota_caminho")
    .eq("projeto_id", id)
    .not("nota_caminho", "is", null);
  const arquivos = [
    ...(anexos ?? []).map((a) => a.caminho as string),
    ...(notas ?? []).map((n) => n.nota_caminho as string),
  ];
  if (arquivos.length) await supabase.storage.from("projetos").remove(arquivos);
  const { error } = await supabase.from("projetos").delete().eq("id", id);
  if (error) return erroDoBanco(error, "o projeto")!;
  revalidatePath("/", "layout");
  redirect("/projetos");
}

// ---------- Anexos (H10) ----------
// O navegador envia o arquivo direto ao Storage (sem passar pelo limite de
// tamanho das Server Actions) e depois registra aqui.

const TIPOS_ANEXO = ["formulario", "orcamento", "comprovante", "federacao", "outro"];

export async function registrarAnexo(dados: {
  projeto_id: string;
  nome: string;
  caminho: string;
  tipo: string;
  mime: string | null;
  tamanho: number | null;
}): Promise<{ erro?: string }> {
  if (!dados.caminho.startsWith(`${dados.projeto_id}/`)) return { erro: "Caminho inválido." };
  const supabase = await createClient();
  const { error } = await supabase.from("projeto_anexos").insert({
    ...dados,
    tipo: TIPOS_ANEXO.includes(dados.tipo) ? dados.tipo : "outro",
  });
  if (error) {
    await supabase.storage.from("projetos").remove([dados.caminho]);
    return { erro: `Não foi possível registrar o arquivo: ${error.message}` };
  }
  revalidatePath(`/projetos/${dados.projeto_id}`);
  revalidatePath("/projetos");
  return {};
}

export async function excluirAnexo(id: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projeto_anexos")
    .select("caminho, projeto_id")
    .eq("id", id)
    .single();
  if (error || !data) return { erro: "Arquivo não encontrado." };
  const rm = await supabase.storage.from("projetos").remove([data.caminho]);
  if (rm.error) return { erro: `Não foi possível apagar: ${rm.error.message}` };
  await supabase.from("projeto_anexos").delete().eq("id", id);
  revalidatePath(`/projetos/${data.projeto_id}`);
  revalidatePath("/projetos");
  return {};
}
