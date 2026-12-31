// Contas do calendário das competições (testadas em calendario.test.ts).
// Datas viram "dia corrido" (dias desde 1970 em UTC) para não depender do fuso.

import type { ProjetoResumo } from "./dados";
import { formatDate } from "./format";
import { SITUACOES } from "./projetos";

/**
 * Colônia de férias, festas e afins não são competições: só aparecem quando a
 * modalidade é escolhida no filtro.
 */
const FORA_DO_CALENDARIO = ["recreacao e lazer"];

const DIA_MS = 86_400_000;

/** "2027-05-12" → número do dia. */
export function diaDe(iso: string): number {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(a, m - 1, d) / DIA_MS;
}

/** Primeiro dia do mês (0 a 11; 12 é janeiro do ano seguinte). */
export function inicioDoMes(ano: number, mes: number): number {
  return Date.UTC(ano, mes, 1) / DIA_MS;
}

export function isoDe(dia: number): string {
  return new Date(dia * DIA_MS).toISOString().slice(0, 10);
}

/** Dia corrente em Curitiba, "AAAA-MM-DD". */
export function hojeIso(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

export type Evento = {
  id: string;
  numero: number;
  ano: number;
  titulo: string;
  modalidade: { id: string; nome: string } | null;
  /** Fora do calendário enquanto a modalidade não for escolhida. */
  oculto: boolean;
  cidade: string | null;
  local: string;
  responsavel: string | null;
  atletas: number | null;
  custo: number;
  cancelado: boolean;
  situacao: { rotulo: string; cor: string; fundo: string };
  ini: number;
  fim: number;
  /** "09/05 a 17/05/2027" */
  datas: string;
  /** "09/05 a 17/05" */
  datasCurtas: string;
};

export function paraEvento(p: ProjetoResumo): Evento | null {
  if (!p.data_inicio) return null;
  const ini = diaDe(p.data_inicio);
  const fim = p.data_fim ? Math.max(ini, diaDe(p.data_fim)) : ini;
  const de = formatDate(isoDe(ini));
  const ate = formatDate(isoDe(fim));
  const curta = (d: string) => d.slice(0, 5);
  return {
    id: p.id,
    numero: p.numero,
    ano: p.ano,
    titulo: p.etapa ? `${p.competicao} – ${p.etapa}` : p.competicao,
    modalidade: p.modalidade,
    oculto: FORA_DO_CALENDARIO.includes(semAcento(p.modalidade?.nome)),
    cidade: p.cidade,
    local: [p.cidade, p.uf].filter(Boolean).join(" - "),
    responsavel: p.responsavel,
    atletas: p.qtd_atletas,
    custo: p.custo_clube,
    cancelado: p.situacao === "cancelado",
    situacao: SITUACOES.find((s) => s.id === p.situacao) ?? SITUACOES[0],
    ini,
    fim,
    datas: ini === fim ? de : `${curta(de)} a ${ate}`,
    datasCurtas: ini === fim ? curta(de) : `${curta(de)} a ${curta(ate)}`,
  };
}

/** Eventos com algum dia dentro do intervalo, inclusive nas pontas. */
export function noIntervalo(eventos: Evento[], de: number, ate: number): Evento[] {
  return eventos.filter((e) => e.ini <= ate && e.fim >= de);
}

export function filtrar(eventos: Evento[], modalidade: string): Evento[] {
  return eventos.filter((e) => (modalidade ? e.modalidade?.id === modalidade : !e.oculto));
}

/** Totais sem os cancelados. */
export function resumir(eventos: Evento[]) {
  const validos = eventos.filter((e) => !e.cancelado);
  return {
    qtd: validos.length,
    fora: validos.filter((e) => e.cidade?.trim() && semAcento(e.cidade) !== "curitiba").length,
    custo: Math.round(validos.reduce((s, e) => s + e.custo, 0) * 100) / 100,
  };
}

export type Barra = {
  evento: Evento;
  /** Coluna inicial (1 = domingo) e quantos dias ocupa nesta semana. */
  coluna: number;
  dias: number;
  linha: number;
  comeca: boolean;
  acaba: boolean;
};

export type Semana = { dias: { dia: number; numero: number; noMes: boolean }[]; barras: Barra[] };

/** Semanas do mês, de domingo a sábado, com as faixas empilhadas sem se cobrir. */
export function semanasDoMes(eventos: Evento[], ano: number, mes: number): Semana[] {
  const primeiro = inicioDoMes(ano, mes);
  const ultimo = inicioDoMes(ano, mes + 1) - 1;
  const semanas: Semana[] = [];
  for (let dom = primeiro - diaDaSemana(primeiro); dom <= ultimo; dom += 7) {
    const sab = dom + 6;
    const ocupadaAte: number[] = [];
    const barras = noIntervalo(eventos, dom, sab)
      .sort((a, b) => a.ini - b.ini || b.fim - a.fim)
      .map((evento) => {
        const de = Math.max(evento.ini, dom);
        const ate = Math.min(evento.fim, sab);
        let linha = 0;
        while (ocupadaAte[linha] >= de) linha++;
        ocupadaAte[linha] = ate;
        return {
          evento,
          coluna: de - dom + 1,
          dias: ate - de + 1,
          linha: linha + 1,
          comeca: evento.ini >= dom,
          acaba: evento.fim <= sab,
        };
      });
    const dias = Array.from({ length: 7 }, (_, i) => {
      const dia = dom + i;
      return {
        dia,
        numero: new Date(dia * DIA_MS).getUTCDate(),
        noMes: dia >= primeiro && dia <= ultimo,
      };
    });
    semanas.push({ dias, barras });
  }
  return semanas;
}

/** Competição que abre o painel: a que está acontecendo, a próxima ou a primeira. */
export function destaque(eventos: Evento[], hoje: number): Evento | undefined {
  const validos = eventos.filter((e) => !e.cancelado);
  return validos.find((e) => e.fim >= hoje) ?? validos[0] ?? eventos[0];
}

export type Visao = "mes" | "ano";
export type Vista = { ano: number; mes: number; visao: Visao; modalidade: string };

type Params = Record<string, string | string[] | undefined>;

/** Lê o endereço da tela; sem ano, abre no mês de hoje. `mes` na URL vai de 1 a 12. */
export function lerVista(params: Params, hoje: string): Vista {
  const [anoHoje, mesHoje] = hoje.split("-").map(Number);
  const ano = inteiro(params.ano, 2000, 2100) ?? anoHoje;
  const mes = inteiro(params.mes, 1, 12) ?? (ano === anoHoje ? mesHoje : 1);
  return {
    ano,
    mes: mes - 1,
    visao: params.visao === "ano" ? "ano" : "mes",
    modalidade: typeof params.modalidade === "string" ? params.modalidade : "",
  };
}

export function linkCalendario({ ano, mes, visao, modalidade }: Vista): string {
  const q = new URLSearchParams({ ano: String(ano), mes: String(mes + 1) });
  if (visao === "ano") q.set("visao", "ano");
  if (modalidade) q.set("modalidade", modalidade);
  return `/calendario?${q}`;
}

function inteiro(v: string | string[] | undefined, min: number, max: number): number | null {
  if (typeof v !== "string" || !/^\d+$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

function diaDaSemana(dia: number): number {
  return new Date(dia * DIA_MS).getUTCDay();
}

function semAcento(s: string | null | undefined): string {
  return (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}
