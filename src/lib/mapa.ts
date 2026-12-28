// Mapa de blocos (treemap): área de cada bloco proporcional ao valor.
// Não depende do banco (testado em mapa.test.ts).

export type Bloco<T> = { item: T; x: number; y: number; w: number; h: number };

/**
 * Divide largura × altura entre os itens, mantendo os blocos o mais próximos
 * possível de quadrados (algoritmo "squarified"). Posições em % do total.
 */
export function mapaDeBlocos<T>(
  itens: T[],
  valor: (item: T) => number,
  largura: number,
  altura: number,
): Bloco<T>[] {
  const positivos = itens.filter((i) => valor(i) > 0).sort((a, b) => valor(b) - valor(a));
  const total = positivos.reduce((s, i) => s + valor(i), 0);
  if (!total) return [];
  const fila = positivos.map((item) => ({ item, area: (valor(item) / total) * largura * altura }));
  const blocos: Bloco<T>[] = [];
  let [x, y, w, h] = [0, 0, largura, altura];

  while (fila.length) {
    const lado = Math.min(w, h);
    let soma = fila[0].area;
    let n = 1;
    // Junta itens na mesma tira enquanto o pior formato não piora.
    while (n < fila.length) {
      const nova = soma + fila[n].area;
      const pior = (s: number, ate: number) =>
        Math.max((lado * lado * fila[0].area) / (s * s), (s * s) / (lado * lado * fila[ate].area));
      if (pior(nova, n) > pior(soma, n - 1)) break;
      soma = nova;
      n++;
    }
    const espessura = soma / lado;
    let desloc = 0;
    for (const { item, area } of fila.splice(0, n)) {
      const comprimento = area / espessura;
      blocos.push(
        w >= h
          ? { item, x, y: y + desloc, w: espessura, h: comprimento }
          : { item, x: x + desloc, y, w: comprimento, h: espessura },
      );
      desloc += comprimento;
    }
    if (w >= h) {
      x += espessura;
      w -= espessura;
    } else {
      y += espessura;
      h -= espessura;
    }
  }
  return blocos.map((b) => ({
    item: b.item,
    x: (b.x / largura) * 100,
    y: (b.y / altura) * 100,
    w: (b.w / largura) * 100,
    h: (b.h / altura) * 100,
  }));
}
