// Regras das despesas que não dependem do banco (testadas em despesas.test.ts).

function digitos(s: string) {
  return s.replace(/\D/g, "");
}

function dvCnpj(base: string) {
  let soma = 0;
  let peso = base.length - 7;
  for (const c of base) {
    soma += Number(c) * peso--;
    if (peso < 2) peso = 9;
  }
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

function dvCpf(base: string) {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
  const r = (soma * 10) % 11;
  return r === 10 ? 0 : r;
}

/**
 * Lê um CNPJ ou CPF digitado com ou sem pontuação.
 * Retorna só os dígitos, "" se vazio, ou null se for inválido.
 */
export function lerDocumento(texto: string): string | null {
  const d = digitos(texto);
  if (!d) return texto.trim() ? null : "";
  if (/^(\d)\1+$/.test(d)) return null;
  if (d.length === 14) {
    const ok =
      dvCnpj(d.slice(0, 12)) === Number(d[12]) && dvCnpj(d.slice(0, 13)) === Number(d[13]);
    return ok ? d : null;
  }
  if (d.length === 11) {
    const ok = dvCpf(d.slice(0, 9)) === Number(d[9]) && dvCpf(d.slice(0, 10)) === Number(d[10]);
    return ok ? d : null;
  }
  return null;
}

/** "11222333000181" → "11.222.333/0001-81"; CPF → "123.456.789-09". */
export function formatarDocumento(d: string | null | undefined): string {
  if (!d) return "";
  if (d.length === 14) return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (d.length === 11) return d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  return d;
}

function arred(n: number) {
  return Math.round(n * 100) / 100;
}

export type AdiantamentoBase = {
  id: string;
  valor: number;
  valor_devolvido: number | null;
};
export type DespesaBase = {
  categoria_id: string;
  adiantamento_id: string | null;
  valor: number;
};

/**
 * Situação de um adiantamento (H13): quanto foi gasto com notas,
 * quanto sobra para devolver e o que ainda falta acertar depois da devolução.
 * Saldo negativo = o professor gastou mais do que recebeu (o clube deve a ele).
 */
export function resumoAdiantamento(a: AdiantamentoBase, despesas: DespesaBase[]) {
  const gasto = arred(
    despesas.filter((d) => d.adiantamento_id === a.id).reduce((s, d) => s + Number(d.valor), 0),
  );
  const saldo = arred(Number(a.valor) - gasto);
  const devolvido = a.valor_devolvido == null ? null : Number(a.valor_devolvido);
  const pendente = devolvido == null ? saldo : arred(saldo - devolvido);
  return { recebido: Number(a.valor), gasto, saldo, devolvido, pendente };
}

export type LinhaComparativo = {
  categoria_id: string;
  previsto: number;
  realizado: number;
  diferenca: number;
};

/**
 * Previsto x realizado por categoria (H14). Junta as categorias do orçamento e
 * as das despesas, mantendo a ordem do orçamento e acrescentando no fim as
 * categorias que só aparecem nas despesas.
 */
export function previstoRealizado(
  orcamento: { categoria_id: string; despesa_prevista: number }[],
  despesas: DespesaBase[],
) {
  const linhas = new Map<string, LinhaComparativo>();
  const linha = (id: string) => {
    let l = linhas.get(id);
    if (!l) {
      l = { categoria_id: id, previsto: 0, realizado: 0, diferenca: 0 };
      linhas.set(id, l);
    }
    return l;
  };
  for (const o of orcamento) linha(o.categoria_id).previsto += Number(o.despesa_prevista);
  for (const d of despesas) linha(d.categoria_id).realizado += Number(d.valor);
  const lista = [...linhas.values()].map((l) => ({
    ...l,
    previsto: arred(l.previsto),
    realizado: arred(l.realizado),
    diferenca: arred(l.previsto - l.realizado),
  }));
  const previsto = arred(lista.reduce((s, l) => s + l.previsto, 0));
  const realizado = arred(lista.reduce((s, l) => s + l.realizado, 0));
  return { linhas: lista, previsto, realizado, diferenca: arred(previsto - realizado) };
}

/** Nome de cada categoria; a subcategoria mostra a principal entre parênteses. */
export function nomesDeCategorias(categorias: { id: string; nome: string; parent_id: string | null }[]) {
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]));
  return new Map(
    categorias.map((c) => [c.id, c.parent_id ? `${c.nome} (${nomes.get(c.parent_id)})` : c.nome]),
  );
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
