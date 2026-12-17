/**
 * Escolhe o exercício a mostrar: o pedido na URL; senão o ano corrente, se já
 * tiver PEO; senão o mais recente com PEO; senão o ano corrente.
 */
export function escolherAno(
  pedido: string | string[] | undefined,
  anos: number[],
  hoje: number = new Date().getFullYear(),
): number {
  const n = Number(Array.isArray(pedido) ? pedido[0] : pedido);
  if (pedido !== undefined && Number.isInteger(n) && n >= 2000 && n <= 2100) return n;
  if (anos.includes(hoje)) return hoje;
  return anos[0] ?? hoje;
}

/** Anos oferecidos no seletor: os que têm PEO e o seguinte ao mais recente. */
export function opcoesDeAno(anos: number[], atual: number): number[] {
  const base = anos.length ? anos : [new Date().getFullYear()];
  const todos = new Set([...base, Math.max(...base) + 1, atual]);
  return [...todos].sort((a, b) => b - a);
}
