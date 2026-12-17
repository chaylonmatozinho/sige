import "server-only";
import { createClient } from "./supabase/server";

export type CentroCusto = {
  id: string;
  codigo: string | null;
  nome: string;
  ativo: boolean;
};

export type Modalidade = {
  id: string;
  numero: number | null;
  nome: string;
  centro_custo_id: string | null;
  ativo: boolean;
};

export type Categoria = {
  id: string;
  nome: string;
  parent_id: string | null;
  ordem: number;
  ativo: boolean;
};

export type CentroComPeo = CentroCusto & {
  valor_peo: number;
  modalidades: { id: string; nome: string }[];
};

function falhou(contexto: string, error: { message: string } | null): never | void {
  if (error) throw new Error(`Erro ao carregar ${contexto}: ${error.message}`);
}

export async function listarCentros(): Promise<CentroCusto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("centros_custo")
    .select("id, codigo, nome, ativo")
    .order("nome");
  falhou("centros de custo", error);
  return data ?? [];
}

export async function listarModalidades(): Promise<Modalidade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("modalidades")
    .select("id, numero, nome, centro_custo_id, ativo")
    .order("numero", { nullsFirst: false })
    .order("nome");
  falhou("modalidades", error);
  return data ?? [];
}

export async function listarCategorias(): Promise<Categoria[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categorias_despesa")
    .select("id, nome, parent_id, ordem, ativo")
    .order("ordem")
    .order("nome");
  falhou("categorias", error);
  return data ?? [];
}

/** Anos com PEO cadastrado, do mais recente ao mais antigo. */
export async function anosComPeo(): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("orcamentos_peo").select("ano");
  falhou("exercícios", error);
  return [...new Set((data ?? []).map((r) => r.ano as number))].sort((a, b) => b - a);
}

export async function centrosComPeo(ano: number): Promise<CentroComPeo[]> {
  const supabase = await createClient();
  const [centros, peos, modalidades] = await Promise.all([
    listarCentros(),
    supabase.from("orcamentos_peo").select("centro_custo_id, valor_peo").eq("ano", ano),
    listarModalidades(),
  ]);
  falhou("PEO", peos.error);
  const porCentro = new Map(
    (peos.data ?? []).map((p) => [p.centro_custo_id as string, Number(p.valor_peo)]),
  );
  return centros.map((c) => ({
    ...c,
    valor_peo: porCentro.get(c.id) ?? 0,
    modalidades: modalidades
      .filter((m) => m.centro_custo_id === c.id)
      .map((m) => ({ id: m.id, nome: m.nome })),
  }));
}
