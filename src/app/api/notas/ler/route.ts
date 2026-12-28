import { ErroLeitura, TIPOS_IMAGEM, iaAtiva, lerNota, type TipoNota } from "@/lib/ia";
import { LIMITE_LEITURA_MB } from "@/lib/arquivos";
import { buscarOrcamentoCategorias, listarCategorias } from "@/lib/dados";
import { conferirLeitura } from "@/lib/leitura-nota";
import { getUser } from "@/lib/supabase/server";

// Lê uma nota com IA e devolve os campos conferidos. Não grava nada.
// É uma rota, e não uma Server Action, porque o navegador executa as actions
// uma de cada vez, e aqui várias notas são lidas em paralelo.

export const maxDuration = 60;

function falha(erro: string, status: number) {
  return Response.json({ erro }, { status });
}

function hojeEmBrasilia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export async function POST(request: Request) {
  if (!(await getUser())) return falha("Entre de novo para continuar.", 401);
  if (!iaAtiva()) return falha("A leitura por IA não está configurada.", 503);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return falha("Envio inválido.", 400);
  }
  const arquivo = form.get("arquivo");
  const projetoId = String(form.get("projeto_id") ?? "");
  if (!(arquivo instanceof File) || !arquivo.size || !projetoId) return falha("Envio inválido.", 400);
  if (arquivo.size > LIMITE_LEITURA_MB * 1024 * 1024) {
    return falha(`Para a leitura por IA, o arquivo pode ter até ${LIMITE_LEITURA_MB} MB.`, 413);
  }
  const tipo = arquivo.type;
  if (tipo !== "application/pdf" && !(TIPOS_IMAGEM as readonly string[]).includes(tipo)) {
    return falha("A IA lê fotos (JPG, PNG, WebP) e PDF.", 415);
  }

  const [categorias, doOrcamento] = await Promise.all([
    listarCategorias(),
    buscarOrcamentoCategorias(projetoId),
  ]);
  const nomePai = new Map(categorias.map((c) => [c.id, c.nome]));
  const opcoes = categorias
    .filter((c) => c.ativo)
    .map((c, i) => ({
      codigo: `c${i + 1}`,
      id: c.id,
      nome: c.parent_id ? `${nomePai.get(c.parent_id)} > ${c.nome}` : c.nome,
      prevista: doOrcamento.includes(c.id),
    }));

  try {
    const base64 = Buffer.from(await arquivo.arrayBuffer()).toString("base64");
    const bruta = await lerNota({ base64, tipo: tipo as TipoNota }, opcoes);
    return Response.json(conferirLeitura(bruta, opcoes, hojeEmBrasilia()));
  } catch (e) {
    if (e instanceof ErroLeitura) return falha(e.message, 502);
    throw e;
  }
}
