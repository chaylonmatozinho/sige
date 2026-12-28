"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Camera, FileText, TriangleAlert, X } from "lucide-react";
import type { FormState } from "@/components/form";
import { Card, Input, Select, cx } from "@/components/ui";
import type { Adiantamento, Categoria, Despesa } from "@/lib/dados";
import { LIMITE_MB, nomeSeguro, tamanhoArquivo } from "@/lib/arquivos";
import { formatarDocumento } from "@/lib/despesas";
import { formatBRL, formatDate } from "@/lib/format";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import {
  salvarDespesa,
  verificarDuplicada,
  type DespesaParecida,
} from "@/app/(app)/projetos/despesas-actions";

function Campo({
  rotulo,
  className,
  children,
}: {
  rotulo: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1 block text-[13px] font-medium text-slate-600">{rotulo}</span>
      {children}
    </label>
  );
}

function paraCampo(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function FormularioDespesa({
  projetoId,
  categorias,
  categoriasDoOrcamento,
  adiantamentos,
  despesa,
  aviso,
  dataPadrao,
}: {
  projetoId: string;
  categorias: Categoria[];
  categoriasDoOrcamento: string[];
  adiantamentos: Adiantamento[];
  despesa?: Despesa;
  aviso?: string;
  /** Data da despesa anterior, ao lançar várias seguidas. */
  dataPadrao?: string;
}) {
  const [state, formAction, pending] = useActionState(salvarDespesa, {} as FormState);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [parecidas, setParecidas] = useState<DespesaParecida[]>([]);
  /** "Salvar e lançar outra" continua valendo depois do aviso de nota repetida. */
  const depoisEscolhido = useRef("");
  const [removerNota, setRemoverNota] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Categorias ativas (e a já usada nesta despesa), com as do orçamento do projeto primeiro.
  const nomePai = new Map(categorias.map((c) => [c.id, c.nome]));
  const opcoes = categorias
    .filter((c) => c.ativo || c.id === despesa?.categoria_id)
    .map((c) => ({
      id: c.id,
      nome: c.parent_id ? `${c.nome} (${nomePai.get(c.parent_id)})` : c.nome,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const doOrcamento = new Set(categoriasDoOrcamento);
  const opcoesOrc = opcoes.filter((o) => doOrcamento.has(o.id));
  const opcoesOutras = opcoes.filter((o) => !doOrcamento.has(o.id));

  // Sugere o adiantamento quando só há um.
  const adiantamentoPadrao =
    despesa?.adiantamento_id ?? (despesa ? "" : adiantamentos.length === 1 ? adiantamentos[0].id : "");

  const notaAtual = despesa?.nota_caminho && !removerNota ? despesa : null;
  const ocupado = pending || enviando;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroEnvio(null);
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const dados = new FormData(e.currentTarget);
    const confirmada = submitter?.name === "salvar_parecida";
    if (!confirmada) depoisEscolhido.current = submitter?.name === "depois" ? submitter.value : "";
    dados.set("depois", depoisEscolhido.current);
    dados.delete("arquivo");
    if (arquivo && arquivo.size > LIMITE_MB * 1024 * 1024) {
      setErroEnvio(`A nota passa de ${LIMITE_MB} MB.`);
      return;
    }
    setEnviando(true);
    if (!confirmada) {
      // Se a verificação falhar, não impede de salvar: é só um aviso.
      const achadas = await verificarDuplicada(dados).catch(() => []);
      if (achadas.length) {
        setParecidas(achadas);
        setEnviando(false);
        return;
      }
    }
    if (arquivo) {
      const caminho = `${projetoId}/despesas/${crypto.randomUUID()}-${nomeSeguro(arquivo.name)}`;
      const up = await createBrowserSupabase()
        .storage.from("projetos")
        .upload(caminho, arquivo, { contentType: arquivo.type || undefined });
      if (up.error) {
        setEnviando(false);
        setErroEnvio(`Não foi possível enviar a nota: ${up.error.message}`);
        return;
      }
      dados.set("nota_caminho", caminho);
      dados.set("nota_nome", arquivo.name);
      dados.set("nota_mime", arquivo.type);
      dados.set("nota_tamanho", String(arquivo.size));
    }
    setEnviando(false);
    if (removerNota) dados.set("remover_nota", "1");
    startTransition(() => formAction(dados));
  }

  const erroMsg = erroEnvio ?? state.erro;

  return (
    <form onSubmit={enviar} onChange={() => setParecidas([])} className="space-y-4">
      {despesa && <input type="hidden" name="id" value={despesa.id} />}
      <input type="hidden" name="projeto_id" value={projetoId} />

      {aviso && (
        <p className="rounded-lg bg-marca-100 px-3 py-2 text-sm text-marca-800">{aviso}</p>
      )}

      <Card className="p-4">
        <h2 className="mb-3 text-lg font-bold tracking-tight">Nota fiscal ou recibo</h2>
        {notaAtual && !arquivo ? (
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
            <FileText size={18} className="shrink-0 text-slate-400" aria-hidden />
            <a
              href={notaAtual.nota_url ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 truncate text-sm font-medium text-marca-800 hover:underline"
            >
              {notaAtual.nota_nome ?? "Nota"}
            </a>
            <span className="text-xs text-slate-500">{tamanhoArquivo(notaAtual.nota_tamanho)}</span>
            <button
              type="button"
              onClick={() => setRemoverNota(true)}
              className="rounded px-2 py-1 text-xs text-red-700 hover:bg-red-50"
            >
              Tirar
            </button>
          </div>
        ) : arquivo ? (
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
            <FileText size={18} className="shrink-0 text-slate-400" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-sm">{arquivo.name}</span>
            <span className="text-xs text-slate-500">{tamanhoArquivo(arquivo.size)}</span>
            <button
              type="button"
              aria-label="Trocar arquivo"
              onClick={() => {
                setArquivo(null);
                if (input.current) input.current.value = "";
              }}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <label
            htmlFor="arquivo-nota"
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-6 text-sm text-slate-600 hover:border-marca-600 hover:text-marca-800">
            <Camera size={18} aria-hidden />
            Fotografar a nota ou escolher arquivo
          </label>
        )}
        <input
          ref={input}
          id="arquivo-nota"
          type="file"
          name="arquivo"
          accept="image/*,application/pdf"
          className="sr-only"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
        />
        <p className="mt-2 text-xs text-slate-400">Foto ou PDF, até {LIMITE_MB} MB. Opcional.</p>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-lg font-bold tracking-tight">Dados da despesa</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <Campo rotulo="Data" className="sm:col-span-1">
            <Input type="date" name="data" required defaultValue={despesa?.data ?? (dataPadrao && /^\d{4}-\d{2}-\d{2}$/.test(dataPadrao) ? dataPadrao : hoje())} />
          </Campo>
          <Campo rotulo="Valor (R$)" className="sm:col-span-1">
            <Input
              name="valor"
              required
              inputMode="decimal"
              placeholder="150,90"
              defaultValue={despesa ? paraCampo(despesa.valor) : ""}
            />
          </Campo>
          <Campo rotulo="Categoria" className="sm:col-span-2">
            <Select name="categoria_id" required defaultValue={despesa?.categoria_id ?? ""}>
              <option value="" disabled>
                Escolha…
              </option>
              {opcoesOrc.length > 0 && (
                <optgroup label="Do orçamento do projeto">
                  {opcoesOrc.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nome}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label={opcoesOrc.length ? "Outras categorias" : "Categorias"}>
                {opcoesOutras.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nome}
                  </option>
                ))}
              </optgroup>
            </Select>
          </Campo>
          <Campo rotulo="Fornecedor (nome na nota)" className="sm:col-span-2">
            <Input
              name="fornecedor"
              required
              placeholder="Churrascaria Exemplo Ltda"
              defaultValue={despesa?.fornecedor}
            />
          </Campo>
          <Campo rotulo="CNPJ ou CPF">
            <Input
              name="cnpj"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              defaultValue={formatarDocumento(despesa?.cnpj)}
            />
          </Campo>
          <Campo rotulo="Nº da nota">
            <Input name="numero_nota" defaultValue={despesa?.numero_nota ?? ""} />
          </Campo>
          <Campo rotulo="Pago com" className="sm:col-span-2">
            <Select name="adiantamento_id" defaultValue={adiantamentoPadrao}>
              <option value="">Pago direto pelo clube</option>
              {adiantamentos.map((a) => (
                <option key={a.id} value={a.id}>
                  Adiantamento de {a.responsavel} ({formatBRL(a.valor)})
                </option>
              ))}
            </Select>
          </Campo>
          <Campo rotulo="Descrição (opcional)" className="sm:col-span-2">
            <Input
              name="descricao"
              placeholder="Almoço da equipe, combustível da ida…"
              defaultValue={despesa?.descricao ?? ""}
            />
          </Campo>
        </div>
      </Card>

      {parecidas.length > 0 && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlert size={16} aria-hidden /> Esta nota parece já ter sido lançada
          </p>
          <ul className="mt-2 space-y-1">
            {parecidas.map((d) => (
              <li key={d.id}>
                <a
                  href={`/projetos/${d.projeto_id}/despesas/${d.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {d.fornecedor}
                </a>{" "}
                · {formatDate(d.data)} · {formatBRL(d.valor)}
                {d.numero_nota ? ` · nº ${d.numero_nota}` : ""} · projeto {d.projeto}
              </li>
            ))}
          </ul>
          <button
            type="submit"
            name="salvar_parecida"
            disabled={ocupado}
            className="mt-3 rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-medium hover:bg-amber-100 disabled:opacity-60"
          >
            Salvar mesmo assim
          </button>
        </div>
      )}

      {erroMsg && (
        <p role="alert" className="text-sm text-red-700">
          {erroMsg}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={ocupado}
          className="inline-flex items-center justify-center min-h-11 rounded-lg bg-marca-800 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-900 disabled:opacity-60"
        >
          {enviando ? "Salvando…" : pending ? "Aguarde…" : "Salvar despesa"}
        </button>
        {!despesa && (
          <button
            type="submit"
            name="depois"
            value="outra"
            disabled={ocupado}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Salvar e lançar outra
          </button>
        )}
        <Link
          href={`/projetos/${projetoId}#despesas`}
          className="inline-flex items-center rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
