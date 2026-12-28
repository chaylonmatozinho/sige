"use server";

import {
  centrosComPeo,
  listarCategorias,
  listarCentros,
  listarGastos,
  listarModalidades,
} from "@/lib/dados";
import { getUser } from "@/lib/supabase/server";

async function exigirLogin() {
  // Sem login o banco devolve tudo vazio, e a planilha sairia zerada.
  if (!(await getUser())) throw new Error("Entre de novo no sistema.");
}

export async function dadosPlanilhaGastos(de: string, ate: string) {
  await exigirLogin();
  const [gastos, modalidades, categorias, centros] = await Promise.all([
    listarGastos(de, ate),
    listarModalidades(),
    listarCategorias(),
    listarCentros(),
  ]);
  return { gastos, modalidades, categorias, centros };
}

export async function dadosPlanilhaCentros(ano: number) {
  await exigirLogin();
  const [gastos, modalidades, categorias, { centros }] = await Promise.all([
    listarGastos(`${ano}-01-01`, `${ano}-12-31`),
    listarModalidades(),
    listarCategorias(),
    centrosComPeo(ano),
  ]);
  return { gastos, modalidades, categorias, centros };
}
