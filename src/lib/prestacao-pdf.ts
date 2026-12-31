// Monta o PDF da prestação de contas (H19). Roda no navegador (e nos testes):
// recebe os dados prontos e as notas já baixadas, sem acessar rede nem banco.

import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
  type PDFEmbeddedPage,
  type PDFFont,
  type PDFPage,
} from "@cantoo/pdf-lib";
import type { Despesa, Projeto } from "./dados";
import { formatarDocumento, resumoAdiantamento } from "./despesas";
import { formatBRL, formatDate, formatDiaLocal } from "./format";
import { acerto, textoPdf } from "./prestacao";
import { numeroProjeto } from "./projetos";
import { ROTULO_SEM_ITEM, SEM_ITEM, quadroDoProjeto, rotuloOrigem } from "./receitas";

export type DadosPrestacao = {
  projeto: Projeto;
  /** Nome para mostrar de cada categoria, já com a principal quando for subcategoria. */
  categorias: Record<string, string>;
};

/** Arquivo da nota pronto para entrar no PDF, ou null se não deu para abrir. */
export type NotaBaixada = { tipo: "jpg" | "pdf"; bytes: Uint8Array } | null;

const LARGURA = 595.28;
const ALTURA = 841.89;
const MARGEM = 40;
const UTIL = LARGURA - 2 * MARGEM;
const RODAPE = 40;
/** Espaço livre embaixo de cada nota para o carimbo e a assinatura. */
const CARIMBO = 100;

const PRETO = rgb(0.06, 0.09, 0.16);
const CINZA = rgb(0.39, 0.45, 0.55);
const LINHA = rgb(0.8, 0.84, 0.88);
const FUNDO = rgb(0.95, 0.96, 0.98);
const VERDE = rgb(0.09, 0.4, 0.2);
const VERMELHO = rgb(0.73, 0.11, 0.11);

type Celula = { texto: string; detalhe?: string; cor?: typeof PRETO };
type Coluna = { titulo: string; largura: number; direita?: boolean };

/** Quebra o texto na largura; palavras maiores que a linha são cortadas. */
function quebrar(texto: string, fonte: PDFFont, tamanho: number, largura: number): string[] {
  const linhas: string[] = [];
  let atual = "";
  for (let palavra of textoPdf(texto).split(" ")) {
    const junto = atual ? `${atual} ${palavra}` : palavra;
    if (fonte.widthOfTextAtSize(junto, tamanho) <= largura) {
      atual = junto;
      continue;
    }
    if (atual) linhas.push(atual);
    while (fonte.widthOfTextAtSize(palavra, tamanho) > largura && palavra.length > 1) {
      let n = palavra.length - 1;
      while (n > 1 && fonte.widthOfTextAtSize(palavra.slice(0, n), tamanho) > largura) n--;
      linhas.push(palavra.slice(0, n));
      palavra = palavra.slice(n);
    }
    atual = palavra;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

class Escritor {
  pagina!: PDFPage;
  y = 0;
  constructor(
    readonly doc: PDFDocument,
    readonly normal: PDFFont,
    readonly negrito: PDFFont,
  ) {
    this.novaPagina();
  }

  novaPagina() {
    this.pagina = this.doc.addPage([LARGURA, ALTURA]);
    this.y = ALTURA - MARGEM;
  }

  /** Abre outra página se não couber. Retorna true quando abriu. */
  reservar(altura: number) {
    if (this.y - altura >= MARGEM + RODAPE / 2) return false;
    this.novaPagina();
    return true;
  }

  escrever(
    texto: string,
    x: number,
    y: number,
    { tamanho = 9, fonte = this.normal, cor = PRETO, direita = false } = {},
  ) {
    const t = textoPdf(texto);
    this.pagina.drawText(t, {
      x: direita ? x - fonte.widthOfTextAtSize(t, tamanho) : x,
      y,
      size: tamanho,
      font: fonte,
      color: cor,
    });
  }

  paragrafo(texto: string, { tamanho = 9, fonte = this.normal, cor = PRETO } = {}) {
    for (const l of quebrar(texto, fonte, tamanho, UTIL)) {
      this.reservar(tamanho + 4);
      this.y -= tamanho + 3;
      this.escrever(l, MARGEM, this.y, { tamanho, fonte, cor });
    }
  }

  secao(titulo: string) {
    // Reserva também o começo do conteúdo, para o título não ficar sozinho.
    this.reservar(70);
    this.y -= 26;
    this.escrever(titulo, MARGEM, this.y, { tamanho: 11, fonte: this.negrito, cor: VERDE });
    this.y -= 6;
  }

  tabela(colunas: Coluna[], linhas: Celula[][], total?: Celula[]) {
    const T = 8;
    const D = 7;
    const cabecalho = () => {
      this.y -= 16;
      this.pagina.drawRectangle({ x: MARGEM, y: this.y, width: UTIL, height: 16, color: FUNDO });
      let x = MARGEM;
      for (const c of colunas) {
        this.escrever(c.titulo, c.direita ? x + c.largura - 4 : x + 4, this.y + 5, {
          tamanho: 7.5,
          fonte: this.negrito,
          cor: CINZA,
          direita: c.direita,
        });
        x += c.largura;
      }
    };
    const linha = (celulas: Celula[], fonte: PDFFont) => {
      const partes = celulas.map((c, i) => ({
        principal: quebrar(c.texto, fonte, T, colunas[i].largura - 8),
        detalhe: c.detalhe ? quebrar(c.detalhe, this.normal, D, colunas[i].largura - 8) : [],
      }));
      const altura =
        Math.max(...partes.map((p) => p.principal.length * 10 + p.detalhe.length * 9)) + 7;
      if (this.reservar(altura)) cabecalho();
      let x = MARGEM;
      partes.forEach((p, i) => {
        const c = colunas[i];
        const px = c.direita ? x + c.largura - 4 : x + 4;
        let y = this.y - 1;
        for (const l of p.principal) {
          y -= 10;
          this.escrever(l, px, y, { tamanho: T, fonte, cor: celulas[i].cor, direita: c.direita });
        }
        for (const l of p.detalhe) {
          y -= 9;
          this.escrever(l, px, y, { tamanho: D, cor: CINZA, direita: c.direita });
        }
        x += c.largura;
      });
      this.y -= altura;
      this.pagina.drawLine({
        start: { x: MARGEM, y: this.y },
        end: { x: MARGEM + UTIL, y: this.y },
        thickness: 0.5,
        color: LINHA,
      });
    };
    this.reservar(40);
    cabecalho();
    for (const l of linhas) linha(l, this.normal);
    if (total) linha(total, this.negrito);
  }
}

export async function gerarPrestacaoPdf(
  { projeto: p, categorias }: DadosPrestacao,
  /** Busca a nota de uma despesa. Uma por vez, para não encher a memória do celular. */
  baixarNota: (d: Despesa) => Promise<NotaBaixada>,
  hoje: string,
): Promise<{ pdf: Uint8Array; falhas: string[] }> {
  const doc = await PDFDocument.create();
  const numero = numeroProjeto(p.numero, p.ano);
  doc.setTitle(textoPdf(`Prestação de contas ${numero}`));
  doc.setLanguage("pt-BR");
  const e = new Escritor(
    doc,
    await doc.embedFont(StandardFonts.Helvetica),
    await doc.embedFont(StandardFonts.HelveticaBold),
  );

  cabecalho(e, p, numero, hoje);
  previsto(e, p, categorias);
  receitas(e, p, categorias);
  adiantamentos(e, p);
  despesas(e, p, categorias);
  assinaturas(e);

  const falhas: string[] = [];
  for (const [i, d] of p.despesas.entries()) {
    if (!d.nota_caminho) continue;
    const titulo = `Nota ${i + 1}`;
    const resumo = [
      d.fornecedor,
      formatDate(d.data),
      d.numero_nota && `nº ${d.numero_nota}`,
      formatBRL(d.valor),
    ]
      .filter(Boolean)
      .join(" · ");
    try {
      const nota = await baixarNota(d);
      if (!nota) throw new Error("nota não pôde ser aberta");
      await paginasDaNota(e, nota, titulo, resumo);
    } catch {
      falhas.push(`${titulo} (${d.fornecedor})`);
      paginaNota(e, titulo, resumo);
      e.escrever("Não foi possível incluir este arquivo. Imprima a nota separadamente.", MARGEM, e.y - 30, {
        tamanho: 10,
        cor: VERMELHO,
      });
    }
  }

  const paginas = doc.getPages();
  paginas.forEach((pagina, i) => {
    e.pagina = pagina;
    e.escrever(`Prestação de contas ${numero}`, MARGEM, 24, { tamanho: 7.5, cor: CINZA });
    e.escrever(`Página ${i + 1} de ${paginas.length}`, LARGURA - MARGEM, 24, {
      tamanho: 7.5,
      cor: CINZA,
      direita: true,
    });
  });
  return { pdf: await doc.save(), falhas };
}

function cabecalho(e: Escritor, p: Projeto, numero: string, hoje: string) {
  e.paragrafo("Círculo Militar do Paraná · Coordenação de Esportes", { cor: CINZA });
  e.y -= 6;
  e.paragrafo(`Prestação de contas · Projeto ${numero}`, { tamanho: 17, fonte: e.negrito });
  e.y -= 2;
  e.paragrafo([p.competicao, p.etapa].filter(Boolean).join(" · "), { tamanho: 11 });
  e.y -= 8;

  const publico = [
    p.qtd_atletas != null && `${p.qtd_atletas} atletas`,
    p.qtd_comissao != null && `${p.qtd_comissao} da comissão técnica`,
  ]
    .filter(Boolean)
    .join(" e ");
  const dados = [
    ["Modalidade", p.modalidade?.nome],
    ["Centro de custo", p.modalidade?.centro?.nome ?? "Não definido"],
    ["Período", [formatDate(p.data_inicio), formatDate(p.data_fim)].filter(Boolean).join(" a ")],
    ["Local", [p.cidade, p.uf].filter(Boolean).join(" - ")],
    ["Responsável", p.responsavel],
    ["Público envolvido", publico],
    ["Conferida em", formatDiaLocal(p.prestacao_conferida_em)],
    ["Emitida em", formatDate(hoje)],
  ].filter((d): d is [string, string] => Boolean(d[1]));
  const metade = UTIL / 2;
  for (let i = 0; i < dados.length; i += 2) {
    const par = dados.slice(i, i + 2).map(([r, v]) => ({
      r,
      linhas: quebrar(v, e.normal, 9.5, metade - 12),
    }));
    const altura = Math.max(...par.map((c) => c.linhas.length)) * 12 + 14;
    e.reservar(altura);
    par.forEach((c, j) => {
      const x = MARGEM + j * metade;
      e.escrever(c.r, x, e.y - 9, { tamanho: 7.5, cor: CINZA });
      c.linhas.forEach((l, k) => e.escrever(l, x, e.y - 21 - k * 12, { tamanho: 9.5 }));
    });
    e.y -= altura;
  }
}

function previsto(e: Escritor, p: Projeto, categorias: Record<string, string>) {
  const comp = quadroDoProjeto(p.orcamento, p.despesas, p.receitas);
  const valor = (n: number): Celula => ({ texto: n ? formatBRL(n) : "-" });
  const valores = (l: Omit<(typeof comp.linhas)[number], "categoria_id">): Celula[] => [
    valor(l.previsto),
    valor(l.receitaPrevista),
    valor(l.realizado),
    valor(l.receitaRecebida),
    { texto: formatBRL(l.diferenca), cor: l.diferenca < 0 ? VERMELHO : PRETO },
  ];
  e.secao("Previsto x realizado");
  e.tabela(
    [
      { titulo: "Item", largura: UTIL - 380 },
      { titulo: "Despesa prevista", largura: 76, direita: true },
      { titulo: "Receita prevista", largura: 76, direita: true },
      { titulo: "Despesa realizada", largura: 76, direita: true },
      { titulo: "Receita realizada", largura: 76, direita: true },
      { titulo: "Diferença", largura: 76, direita: true },
    ],
    comp.linhas.map((l) => [
      { texto: l.categoria_id === SEM_ITEM ? ROTULO_SEM_ITEM : (categorias[l.categoria_id] ?? "-") },
      ...valores(l),
    ]),
    [{ texto: "Total" }, ...valores(comp)],
  );
  e.y -= 3;
  e.paragrafo(
    [
      "Diferença = despesa prevista - realizada",
      p.diarias_valor > 0 && `Diárias dos técnicos (fora das despesas acima): ${formatBRL(p.diarias_valor)}`,
    ]
      .filter(Boolean)
      .join(" · "),
    { tamanho: 8, cor: CINZA },
  );

  e.secao("Custo para o clube");
  e.tabela(
    [
      { titulo: "", largura: UTIL - 270 },
      { titulo: "Previsto", largura: 90, direita: true },
      { titulo: "Realizado", largura: 90, direita: true },
      { titulo: "Saldo", largura: 90, direita: true },
    ],
    [
      [{ texto: "Despesas" }, valor(comp.previsto), valor(comp.realizado), { texto: "" }],
      [
        { texto: "Receitas (pais, projetos de receita e outras)" },
        valor(comp.receitaPrevista),
        valor(comp.receitaRecebida),
        { texto: "" },
      ],
    ],
    [
      { texto: "Custo CMP (despesas - receitas)" },
      { texto: formatBRL(comp.cmpPrevisto) },
      { texto: formatBRL(comp.cmpReal) },
      { texto: formatBRL(comp.saldo), cor: comp.saldo < 0 ? VERMELHO : PRETO },
    ],
  );
}

function receitas(e: Escritor, p: Projeto, categorias: Record<string, string>) {
  if (!p.receitas.length) return;
  e.secao(`Receitas recebidas (${p.receitas.length})`);
  e.tabela(
    [
      { titulo: "Data", largura: 56 },
      { titulo: "Origem", largura: UTIL - 286 },
      { titulo: "Ajuda a pagar", largura: 155 },
      { titulo: "Valor", largura: 75, direita: true },
    ],
    p.receitas.map((r) => [
      { texto: formatDate(r.data) },
      { texto: rotuloOrigem(r.origem), detalhe: r.descricao ?? undefined },
      { texto: r.categoria_id ? (categorias[r.categoria_id] ?? "-") : ROTULO_SEM_ITEM },
      { texto: formatBRL(r.valor) },
    ]),
    [
      { texto: "" },
      { texto: "Total" },
      { texto: "" },
      { texto: formatBRL(p.receitas.reduce((s, r) => s + r.valor, 0)) },
    ],
  );
}

function adiantamentos(e: Escritor, p: Projeto) {
  if (!p.adiantamentos.length) return;
  const resumos = p.adiantamentos.map((a) => ({ a, r: resumoAdiantamento(a, p.despesas) }));
  e.secao("Adiantamentos e saldo a devolver");
  e.tabela(
    [
      { titulo: "Responsável", largura: UTIL - 340 },
      { titulo: "Recebido", largura: 85, direita: true },
      { titulo: "Gasto com notas", largura: 85, direita: true },
      { titulo: "Sobra", largura: 85, direita: true },
      { titulo: "Devolvido", largura: 85, direita: true },
    ],
    resumos.map(({ a, r }) => [
      { texto: a.responsavel, detalhe: a.observacoes ?? undefined },
      { texto: formatBRL(r.recebido), detalhe: formatDate(a.data) },
      { texto: formatBRL(r.gasto) },
      { texto: formatBRL(r.saldo), cor: r.saldo < 0 ? VERMELHO : PRETO },
      {
        texto: r.devolvido == null ? "-" : formatBRL(r.devolvido),
        detalhe: formatDate(a.data_devolucao),
      },
    ]),
  );
  e.y -= 4;
  for (const { a, r } of resumos) {
    e.paragrafo(r.pendente ? acerto(r.pendente, a.responsavel) : `${a.responsavel}: acertado`, {
      tamanho: 10,
      fonte: e.negrito,
    });
  }
}

function despesas(e: Escritor, p: Projeto, categorias: Record<string, string>) {
  const quem = new Map(p.adiantamentos.map((a) => [a.id, a.responsavel]));
  const total = p.despesas.reduce((s, d) => s + d.valor, 0);
  e.secao(`Despesas (${p.despesas.length})`);
  if (!p.despesas.length) return e.paragrafo("Nenhuma despesa lançada.", { cor: CINZA });
  e.tabela(
    [
      { titulo: "Nota", largura: 32 },
      { titulo: "Data", largura: 56 },
      { titulo: "Fornecedor", largura: UTIL - 343 },
      { titulo: "Nº da nota", largura: 65 },
      { titulo: "Categoria", largura: 115 },
      { titulo: "Valor", largura: 75, direita: true },
    ],
    p.despesas.map((d, i) => [
      { texto: String(i + 1) },
      { texto: formatDate(d.data) },
      {
        texto: d.fornecedor,
        detalhe: [
          formatarDocumento(d.cnpj),
          d.descricao,
          d.adiantamento_id
            ? `adiantamento de ${quem.get(d.adiantamento_id) ?? "-"}`
            : "pago pelo clube",
        ]
          .filter(Boolean)
          .join(" · "),
      },
      {
        texto: d.numero_nota ?? "-",
        detalhe: d.nota_caminho ? undefined : "sem arquivo da nota",
      },
      { texto: categorias[d.categoria_id] ?? "-" },
      { texto: formatBRL(d.valor) },
    ]),
    [
      { texto: "" },
      { texto: "" },
      { texto: "Total" },
      { texto: "" },
      { texto: "" },
      { texto: formatBRL(total) },
    ],
  );
}

/** Mesmas assinaturas do Formulário Projeto Esportes do clube. */
function assinaturas(e: Escritor) {
  const blocos = [
    ["Encaminhado por", "Coordenador de Esportes", "Diretor de Esportes"],
    ["Fechamento aprovado por", "Diretor Financeiro", "Presidente do CMP"],
  ];
  e.reservar(165);
  e.y -= 30;
  const largura = UTIL / 2 - 15;
  blocos.forEach(([titulo, ...cargos], i) => {
    const x = MARGEM + i * (largura + 30);
    e.escrever(titulo, x, e.y, { tamanho: 9, fonte: e.negrito });
    cargos.forEach((cargo, j) => {
      const y = e.y - 50 - j * 58;
      e.pagina.drawLine({
        start: { x, y },
        end: { x: x + largura, y },
        thickness: 0.7,
        color: CINZA,
      });
      e.escrever(cargo, x, y - 11, { tamanho: 8, cor: CINZA });
    });
  });
  e.y -= 125;
}

function paginaNota(e: Escritor, titulo: string, resumo: string) {
  e.novaPagina();
  e.paragrafo(titulo, { tamanho: 12, fonte: e.negrito, cor: VERDE });
  e.paragrafo(resumo, { tamanho: 9 });
  e.y -= 10;
  e.escrever("Carimbo e assinatura", MARGEM, MARGEM + CARIMBO - 12, { tamanho: 7.5, cor: CINZA });
}

/** Encaixa largura x altura na área da nota, centralizado na horizontal. */
function encaixar(e: Escritor, largura: number, altura: number, ampliar: number) {
  const base = MARGEM + CARIMBO;
  const escala = Math.min(UTIL / largura, (e.y - base) / altura, ampliar);
  const l = largura * escala;
  const a = altura * escala;
  return { escala, x: MARGEM + (UTIL - l) / 2, y: e.y - a, l, a };
}

async function paginasDaNota(e: Escritor, nota: NonNullable<NotaBaixada>, titulo: string, resumo: string) {
  if (nota.tipo === "jpg") {
    const img = await e.doc.embedJpg(nota.bytes);
    paginaNota(e, titulo, resumo);
    const c = encaixar(e, img.width, img.height, 1);
    e.pagina.drawImage(img, { x: c.x, y: c.y, width: c.l, height: c.a });
    return;
  }

  // Alguns PDFs de nota vêm protegidos contra edição, com senha vazia para abrir.
  const origem = await PDFDocument.load(nota.bytes, { password: "", updateMetadata: false });
  const form = origem.getForm();
  // Recibo em formulário: grava os campos na página, senão sairiam em branco.
  if (form.getFields().length) form.flatten();
  const paginas = origem.getPages();
  if (!paginas.length) throw new Error("PDF sem páginas");
  // Prepara todas antes de desenhar, para uma falha não deixar a nota pela metade.
  const prontas: { emb: PDFEmbeddedPage; giro: number }[] = [];
  for (const pg of paginas) {
    const c = pg.getCropBox();
    const emb = await e.doc.embedPage(pg, {
      left: c.x,
      bottom: c.y,
      right: c.x + c.width,
      top: c.y + c.height,
    });
    prontas.push({ emb, giro: ((pg.getRotation().angle % 360) + 360) % 360 });
  }
  prontas.forEach(({ emb, giro }, i) => {
    paginaNota(e, prontas.length > 1 ? `${titulo} (${i + 1} de ${prontas.length})` : titulo, resumo);
    const deitada = giro === 90 || giro === 270;
    const c = encaixar(e, deitada ? emb.height : emb.width, deitada ? emb.width : emb.height, 1.5);
    // drawPage gira em torno do canto inferior esquerdo; compensa o deslocamento.
    e.pagina.drawPage(emb, {
      x: giro === 180 || giro === 270 ? c.x + c.l : c.x,
      y: giro === 90 || giro === 180 ? c.y + c.a : c.y,
      xScale: c.escala,
      yScale: c.escala,
      rotate: degrees(-giro),
    });
  });
}
