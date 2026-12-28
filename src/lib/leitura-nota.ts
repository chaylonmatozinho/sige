// Regras da leitura de notas por IA que não dependem de rede nem do banco
// (testadas em leitura-nota.test.ts). A IA só sugere: tudo passa por aqui
// antes de chegar ao formulário, e a pessoa confere antes de salvar.

import { formatarDocumento, lerDocumento } from "./despesas";

export const CAMPOS_LIDOS = [
  "data",
  "valor",
  "categoria_id",
  "fornecedor",
  "cnpj",
  "numero_nota",
  "descricao",
] as const;
export type CampoLido = (typeof CAMPOS_LIDOS)[number];

/** O que a IA devolve, antes de conferirmos. */
export type LeituraBruta = {
  eh_comprovante: boolean;
  fornecedor: string | null;
  documento_fornecedor: string | null;
  data: string | null;
  numero_nota: string | null;
  valor_total: number | null;
  categoria: string | null;
  descricao: string | null;
  campos_duvidosos: string[];
};

/** Pronto para o formulário: textos no formato dos campos ("" = não lido). */
export type Leitura = {
  valores: Record<CampoLido, string>;
  /** Campos que a IA não leu, leu com dúvida ou que não passaram na conferência. */
  conferir: CampoLido[];
};

const DE_BRUTO: Record<string, CampoLido> = {
  fornecedor: "fornecedor",
  documento_fornecedor: "cnpj",
  data: "data",
  numero_nota: "numero_nota",
  valor_total: "valor",
  categoria: "categoria_id",
};

function dataValida(t: string | null, hoje: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t?.trim() ?? "");
  if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.toISOString().slice(0, 10) !== m[0]) return "";
  return m[0] > hoje ? "" : m[0]; // nota com data futura = leitura errada
}

/**
 * Confere a resposta da IA: data que existe e não é futura, CNPJ/CPF com
 * dígito verificador certo, valor positivo e categoria que existe na lista.
 * O que não passa fica em branco e marcado para conferir.
 */
export function conferirLeitura(
  bruta: LeituraBruta,
  categorias: { codigo: string; id: string }[],
  hoje: string,
): Leitura {
  const valor = bruta.valor_total;
  const valores: Record<CampoLido, string> = {
    data: dataValida(bruta.data, hoje),
    valor:
      valor != null && Number.isFinite(valor) && valor >= 0.01
        ? valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : "",
    categoria_id: categorias.find((c) => c.codigo === bruta.categoria?.trim())?.id ?? "",
    fornecedor: bruta.fornecedor?.trim() ?? "",
    cnpj: formatarDocumento(lerDocumento(bruta.documento_fornecedor ?? "")),
    numero_nota: bruta.numero_nota?.trim() ?? "",
    descricao: bruta.descricao?.trim() ?? "",
  };
  const duvidas = new Set(bruta.campos_duvidosos.map((c) => DE_BRUTO[c]));
  const conferir = CAMPOS_LIDOS.filter(
    (c) => c !== "descricao" && (!valores[c] || duvidas.has(c)),
  );
  return { valores, conferir };
}

// ---------- Nota possivelmente duplicada (H18) ----------

export type NotaComparavel = {
  data: string;
  valor: number;
  fornecedor: string;
  cnpj: string | null;
  numero_nota: string | null;
};

/** "000.123-4" e "1234" são o mesmo número de nota. */
function numeroLimpo(n: string | null) {
  return (n ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^0+/, "");
}

function nomeLimpo(n: string) {
  return n
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
}

/**
 * Duas despesas parecem a mesma nota quando:
 * - têm o mesmo CNPJ e o mesmo número; ou
 * - têm o mesmo valor, a mesma data e o mesmo fornecedor (CNPJ, ou nome quando
 *   falta o CNPJ em uma delas), a não ser que os números sejam diferentes.
 */
export function pareceDuplicada(a: NotaComparavel, b: NotaComparavel): boolean {
  const na = numeroLimpo(a.numero_nota);
  const nb = numeroLimpo(b.numero_nota);
  const mesmoCnpj = !!a.cnpj && a.cnpj === b.cnpj;
  if (mesmoCnpj && na && na === nb) return true;
  if (na && nb && na !== nb) return false;
  if (a.data !== b.data || Math.round(a.valor * 100) !== Math.round(b.valor * 100)) return false;
  if (a.cnpj && b.cnpj) return mesmoCnpj;
  return nomeLimpo(a.fornecedor) === nomeLimpo(b.fornecedor);
}
