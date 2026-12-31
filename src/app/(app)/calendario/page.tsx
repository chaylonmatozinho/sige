import type { Metadata } from "next";
import Link from "next/link";
import { SeletorAno } from "@/components/seletor-ano";
import { PageHeader } from "@/components/ui";
import {
  diaDe,
  hojeIso,
  inicioDoMes,
  lerVista,
  linkCalendario,
  noIntervalo,
  paraEvento,
} from "@/lib/calendario";
import { anosComProjetos, contarProjetosSemData, listarProjetosPorData } from "@/lib/dados";
import { Calendario } from "./calendario";

export const metadata: Metadata = { title: "Calendário" };

export default async function CalendarioPage({ searchParams }: PageProps<"/calendario">) {
  const hoje = hojeIso();
  const vista = lerVista(await searchParams, hoje);
  const { ano } = vista;
  const [anos, projetos, semData] = await Promise.all([
    anosComProjetos(),
    // Começa um ano antes para pegar o que atravessa a virada do ano.
    listarProjetosPorData(`${ano - 1}-01-01`, `${ano + 1}-01-07`),
    contarProjetosSemData(ano),
  ]);
  // Uma semana de folga: a grade mostra dias dos meses vizinhos.
  const eventos = noIntervalo(
    projetos.flatMap((p) => paraEvento(p) ?? []),
    inicioDoMes(ano, 0) - 7,
    inicioDoMes(ano, 12) + 7,
  );
  const anoHoje = Number(hoje.slice(0, 4));
  const opcoesAno = [...new Set([...anos, ano, anoHoje, anoHoje + 1])].sort((a, b) => b - a);

  return (
    <div data-tela-larga>
      <PageHeader
        titulo="Calendário"
        descricao="As competições do ano, por data, com a situação de cada projeto."
      >
        <SeletorAno
          anos={opcoesAno}
          atual={ano}
          href={(a) => linkCalendario({ ...vista, ano: a })}
        />
      </PageHeader>
      <Calendario key={ano} inicial={vista} eventos={eventos} hoje={diaDe(hoje)} />
      {semData > 0 && (
        <p className="mt-6 text-sm text-slate-600">
          {semData === 1
            ? `1 projeto de ${ano} ainda não tem data e não aparece aqui. `
            : `${semData} projetos de ${ano} ainda não têm data e não aparecem aqui. `}
          <Link href={`/projetos?ano=${ano}`} className="font-medium text-marca-800 underline">
            Ver projetos
          </Link>
        </p>
      )}
    </div>
  );
}
