// Formatação no padrão brasileiro: R$, vírgula decimal e DD/MM/AAAA.

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(valor: number | string | null | undefined): string {
  const n = typeof valor === "string" ? Number(valor) : (valor ?? 0);
  return brl.format(Number.isFinite(n) ? n : 0).replace(/\u00a0/g, " ");
}

export function formatPercent(fracao: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(fracao);
}

/** Converte "2026-01-04" ou um Date em "04/01/2026", sem depender do fuso. */
export function formatDate(data: string | Date | null | undefined): string {
  if (!data) return "";
  if (typeof data === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    data = new Date(data);
  }
  if (Number.isNaN(data.getTime())) return "";
  const d = String(data.getDate()).padStart(2, "0");
  const mo = String(data.getMonth() + 1).padStart(2, "0");
  return `${d}/${mo}/${data.getFullYear()}`;
}

/** Dia de um horário gravado pelo banco (em UTC), no fuso de Curitiba. */
export function formatDiaLocal(horario: string | null | undefined): string {
  if (!horario) return "";
  return new Date(horario).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/**
 * Lê um valor digitado em reais: aceita "1.234,56", "1234,56", "R$ 1.234",
 * "1234.56" e "1234". Retorna null se não for um número válido.
 */
export function parseBRL(texto: string | null | undefined): number | null {
  if (texto == null) return null;
  let s = String(texto).replace(/R\$|\s/g, "");
  if (!s) return null;
  const temVirgula = s.includes(",");
  if (temVirgula) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.234" ou "1.234.567" sem vírgula: pontos são separador de milhar
    s = s.replace(/\./g, "");
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Math.round(Number(s) * 100) / 100;
  return Number.isFinite(n) ? n : null;
}
