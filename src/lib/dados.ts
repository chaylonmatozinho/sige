import "server-only";
import type { Gasto } from "./gastos";
import { gastoPorCentro } from "./orcamento";
import { numeroProjeto } from "./projetos";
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
  /** Despesas lançadas com data no exercício. */
  realizado: number;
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

/** Centros com PEO e realizado no ano, e o gasto de modalidades sem centro. */
export async function centrosComPeo(
  ano: number,
): Promise<{ centros: CentroComPeo[]; semCentro: number }> {
  const supabase = await createClient();
  const [centros, peos, modalidades, gastos] = await Promise.all([
    listarCentros(),
    supabase.from("orcamentos_peo").select("centro_custo_id, valor_peo").eq("ano", ano),
    listarModalidades(),
    supabase.from("gastos_por_modalidade").select("modalidade_id, total").eq("ano", ano),
  ]);
  falhou("PEO", peos.error);
  falhou("gastos do ano", gastos.error);
  const porCentro = new Map(
    (peos.data ?? []).map((p) => [p.centro_custo_id as string, Number(p.valor_peo)]),
  );
  const gasto = gastoPorCentro(
    (gastos.data ?? []).map((g) => ({ modalidade_id: g.modalidade_id, total: Number(g.total) })),
    modalidades,
  );
  const lista = centros.map((c) => ({
    ...c,
    valor_peo: porCentro.get(c.id) ?? 0,
    realizado: gasto.porCentro.get(c.id) ?? 0,
    modalidades: modalidades
      .filter((m) => m.centro_custo_id === c.id)
      .map((m) => ({ id: m.id, nome: m.nome })),
  }));
  return { centros: lista, semCentro: gasto.semCentro };
}

// ---------- Gastos (Sprint 6) ----------

/** Anos com PEO ou com despesa lançada, do mais recente ao mais antigo. */
export async function anosComGastos(): Promise<number[]> {
  const supabase = await createClient();
  const [peo, gastos] = await Promise.all([
    anosComPeo(),
    supabase.from("gastos_por_modalidade").select("ano"),
  ]);
  falhou("anos dos gastos", gastos.error);
  return [...new Set([...peo, ...(gastos.data ?? []).map((r) => r.ano as number)])].sort(
    (a, b) => b - a,
  );
}

/** O Supabase devolve no máximo 1000 linhas por consulta. */
const PAGINA = 1000;

/** Despesas com nota entre as duas datas (inclusive), da mais recente à mais antiga. */
export async function listarGastos(de: string, ate: string): Promise<Gasto[]> {
  const supabase = await createClient();
  const gastos: Gasto[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("projeto_despesas")
      .select(
        `id, projeto_id, categoria_id, data, fornecedor, cnpj, numero_nota, descricao, valor,
         projeto:projetos!inner(numero, ano, competicao, modalidade_id)`,
      )
      .gte("data", de)
      .lte("data", ate)
      .order("data", { ascending: false })
      .order("id")
      .range(gastos.length, gastos.length + PAGINA - 1);
    falhou("gastos", error);
    for (const { projeto, ...d } of data ?? []) {
      const p = umOuNada(projeto)!;
      gastos.push({
        ...d,
        valor: Number(d.valor),
        projeto: numeroProjeto(p.numero, p.ano),
        competicao: p.competicao,
        modalidade_id: p.modalidade_id,
      });
    }
    if ((data?.length ?? 0) < PAGINA) return gastos;
  }
}

// ---------- Projetos (Sprint 2) ----------

export type ProjetoResumo = {
  id: string;
  numero: number;
  ano: number;
  competicao: string;
  etapa: string | null;
  cidade: string | null;
  uf: string | null;
  data_inicio: string | null;
  data_fim: string | null;
  responsavel: string | null;
  situacao: string;
  diarias_valor: number;
  qtd_atletas: number | null;
  modalidade: { id: string; nome: string } | null;
  custo_clube: number;
  anexos: number;
};

export type Projeto = Omit<ProjetoResumo, "custo_clube" | "anexos" | "modalidade"> & {
  modalidade: { id: string; nome: string; centro: { nome: string } | null } | null;
  modalidade_id: string;
  data_projeto: string | null;
  qtd_comissao: number | null;
  atletas: string | null;
  justificativa: string | null;
  objetivos: string | null;
  observacoes: string | null;
  diarias_tecnicos: number;
  diarias_dias: number;
  prestacao_conferida_em: string | null;
  atualizado_em: string;
  orcamento: {
    id: string;
    categoria_id: string;
    despesa_prevista: number;
    receita_prevista: number;
  }[];
  anexos: Anexo[];
  despesas: Despesa[];
  adiantamentos: Adiantamento[];
};

export type Despesa = {
  id: string;
  categoria_id: string;
  adiantamento_id: string | null;
  data: string;
  fornecedor: string;
  cnpj: string | null;
  numero_nota: string | null;
  descricao: string | null;
  valor: number;
  nota_caminho: string | null;
  nota_nome: string | null;
  nota_mime: string | null;
  nota_tamanho: number | null;
  /** Link temporário (1 hora) para abrir a nota. */
  nota_url: string | null;
};

export type Adiantamento = {
  id: string;
  responsavel: string;
  data: string | null;
  valor: number;
  valor_devolvido: number | null;
  data_devolucao: string | null;
  observacoes: string | null;
};

export type Anexo = {
  id: string;
  nome: string;
  caminho: string;
  tipo: string;
  mime: string | null;
  tamanho: number | null;
  criado_em: string;
  /** Link temporário (1 hora) para abrir o arquivo. */
  url: string | null;
};

/** Anos que têm projetos, do mais recente ao mais antigo. */
export async function anosComProjetos(): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("projetos").select("ano");
  falhou("anos dos projetos", error);
  return [...new Set((data ?? []).map((r) => r.ano as number))].sort((a, b) => b - a);
}

const COLUNAS_RESUMO = `id, numero, ano, competicao, etapa, cidade, uf, data_inicio, data_fim,
  responsavel, situacao, diarias_valor, qtd_atletas,
  modalidade:modalidades(id, nome),
  orcamento:projeto_orcamento(despesa_prevista, receita_prevista),
  anexos:projeto_anexos(count)` as const;

export async function listarProjetos(ano: number): Promise<ProjetoResumo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projetos")
    .select(COLUNAS_RESUMO)
    .eq("ano", ano)
    .order("numero", { ascending: false });
  falhou("projetos", error);
  return (data ?? []).map(paraResumo);
}

/**
 * Projetos que começam entre duas datas, seja qual for o ano do número: o
 * 181-26 pode acontecer em janeiro de 2027.
 */
export async function listarProjetosPorData(de: string, ate: string): Promise<ProjetoResumo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projetos")
    .select(COLUNAS_RESUMO)
    .gte("data_inicio", de)
    .lte("data_inicio", ate)
    .order("data_inicio")
    .order("numero");
  falhou("projetos do calendário", error);
  return (data ?? []).map(paraResumo);
}

/** Quantos projetos do ano ainda não têm data (e por isso não vão ao calendário). */
export async function contarProjetosSemData(ano: number): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("projetos")
    .select("id", { count: "exact", head: true })
    .eq("ano", ano)
    .neq("situacao", "cancelado")
    .is("data_inicio", null);
  falhou("projetos sem data", error);
  return count ?? 0;
}

type LinhaResumo = Omit<ProjetoResumo, "modalidade" | "custo_clube" | "anexos"> & {
  modalidade: { id: string; nome: string } | { id: string; nome: string }[] | null;
  orcamento: { despesa_prevista: number; receita_prevista: number }[];
  anexos: unknown;
};

function paraResumo(p: LinhaResumo): ProjetoResumo {
  const despesas = p.orcamento.reduce((s, o) => s + Number(o.despesa_prevista), 0);
  const receitas = p.orcamento.reduce((s, o) => s + Number(o.receita_prevista), 0);
  const diarias = Number(p.diarias_valor);
  return {
    id: p.id,
    numero: p.numero,
    ano: p.ano,
    competicao: p.competicao,
    etapa: p.etapa,
    cidade: p.cidade,
    uf: p.uf,
    data_inicio: p.data_inicio,
    data_fim: p.data_fim,
    responsavel: p.responsavel,
    situacao: p.situacao,
    diarias_valor: diarias,
    qtd_atletas: p.qtd_atletas,
    modalidade: umOuNada(p.modalidade),
    custo_clube: Math.round((despesas - receitas + diarias) * 100) / 100,
    anexos: (p.anexos as { count: number }[])[0]?.count ?? 0,
  };
}

export async function buscarProjeto(id: string): Promise<Projeto | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projetos")
    .select(
      `*, modalidade:modalidades(id, nome, centro:centros_custo(nome)),
       orcamento:projeto_orcamento(id, categoria_id, despesa_prevista, receita_prevista),
       anexos:projeto_anexos(id, nome, caminho, tipo, mime, tamanho, criado_em),
       despesas:projeto_despesas(id, categoria_id, adiantamento_id, data, fornecedor, cnpj,
         numero_nota, descricao, valor, nota_caminho, nota_nome, nota_mime, nota_tamanho),
       adiantamentos:projeto_adiantamentos(id, responsavel, data, valor, valor_devolvido,
         data_devolucao, observacoes)`,
    )
    .eq("id", id)
    .order("criado_em", { referencedTable: "projeto_anexos", ascending: false })
    .order("data", { referencedTable: "projeto_despesas" })
    .order("criado_em", { referencedTable: "projeto_despesas" })
    .order("criado_em", { referencedTable: "projeto_adiantamentos" })
    .maybeSingle();
  if (error?.code === "22P02") return null; // id que não é uuid
  falhou("projeto", error);
  if (!data) return null;
  const anexos = (data.anexos ?? []) as Omit<Anexo, "url">[];
  const despesas = (data.despesas ?? []) as Omit<Despesa, "nota_url">[];
  const caminhos = [
    ...anexos.map((a) => a.caminho),
    ...despesas.flatMap((d) => (d.nota_caminho ? [d.nota_caminho] : [])),
  ];
  const links = caminhos.length
    ? await supabase.storage.from("projetos").createSignedUrls(caminhos, 3600)
    : { data: [] };
  const urlPor = new Map((links.data ?? []).map((l) => [l.path, l.signedUrl]));
  return {
    ...data,
    anexos: anexos.map((a) => ({ ...a, url: urlPor.get(a.caminho) ?? null })),
    despesas: despesas.map((d) => ({
      ...d,
      valor: Number(d.valor),
      nota_url: d.nota_caminho ? (urlPor.get(d.nota_caminho) ?? null) : null,
    })),
    adiantamentos: ((data.adiantamentos ?? []) as Adiantamento[]).map((a) => ({
      ...a,
      valor: Number(a.valor),
      valor_devolvido: a.valor_devolvido == null ? null : Number(a.valor_devolvido),
    })),
    diarias_valor: Number(data.diarias_valor),
    modalidade: umOuNada(data.modalidade),
    orcamento: (data.orcamento ?? []).map(
      (o: { despesa_prevista: number; receita_prevista: number }) => ({
        ...o,
        despesa_prevista: Number(o.despesa_prevista),
        receita_prevista: Number(o.receita_prevista),
      }),
    ),
  } as Projeto;
}

/** Próximo número livre no ano (maior número + 1). */
export async function proximoNumero(ano: number): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projetos")
    .select("numero")
    .eq("ano", ano)
    .order("numero", { ascending: false })
    .limit(1);
  falhou("numeração", error);
  return ((data?.[0]?.numero as number | undefined) ?? 0) + 1;
}

function umOuNada<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : v;
}
