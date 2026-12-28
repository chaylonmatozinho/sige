"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Camera, FileText, Sparkles, TriangleAlert, X } from "lucide-react";
import type { FormState } from "@/components/form";
import { Card, Input, Select, cx } from "@/components/ui";
import type { Adiantamento, Categoria, Despesa } from "@/lib/dados";
import { LIMITE_MB, nomeSeguro, tamanhoArquivo } from "@/lib/arquivos";
import { formatarDocumento } from "@/lib/despesas";
import { formatBRL, formatDate } from "@/lib/format";
import { CAMPOS_LIDOS, type CampoLido, type Leitura } from "@/lib/leitura-nota";
import { lerNotaComIa } from "@/lib/ler-nota-cliente";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import {
  salvarDespesa,
  verificarDuplicada,
  type DespesaParecida,
} from "@/app/(app)/projetos/despesas-actions";

function Campo({
  rotulo,
  className,
  conferir = false,
  children,
}: {
  rotulo: string;
  className?: string;
  /** Destaca o campo que a IA não leu ou leu com dúvida. */
  conferir?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cx(
        "block",
        conferir && "[&_input]:border-amber-500 [&_input]:bg-amber-50 [&_select]:border-amber-500 [&_select]:bg-amber-50",
        className,
      )}
    >
      <span className="mb-1 flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
        {rotulo}
        {conferir && <span className="text-amber-700">Confira</span>}
      </span>
      {children}
    </label>
  );
}

/** Mostra a foto (ou um link para o PDF) para conferir ao lado dos campos. */
function PreviaNota({ arquivo }: { arquivo: File }) {
  const link = useRef<HTMLAnchorElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const foto = arquivo.type.startsWith("image/");
  useEffect(() => {
    const url = URL.createObjectURL(arquivo);
    if (link.current) link.current.href = url;
    if (img.current) {
      img.current.hidden = false;
      img.current.src = url;
    }
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);
  return (
    <a
      ref={link}
      target="_blank"
      rel="noreferrer"
      className="mt-3 block text-xs text-marca-800 hover:underline"
    >
      {foto && (
        // eslint-disable-next-line @next/next/no-img-element -- arquivo local, ainda não enviado
        <img
          ref={img}
          alt="Nota escolhida"
          onError={(e) => (e.currentTarget.hidden = true)}
          className="mb-1 max-h-80 rounded-lg border border-slate-200"
        />
      )}
      Abrir em tamanho real
    </a>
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
  iaAtiva = false,
  lote,
}: {
  projetoId: string;
  categorias: Categoria[];
  categoriasDoOrcamento: string[];
  adiantamentos: Adiantamento[];
  despesa?: Despesa;
  aviso?: string;
  /** Data da despesa anterior, ao lançar várias seguidas. */
  dataPadrao?: string;
  /** Mostra o botão de leitura da nota por IA. */
  iaAtiva?: boolean;
  /** Uma nota da tela "várias notas": já vem lida e, ao salvar, fica na tela. */
  lote?: {
    arquivo: File;
    leitura: Leitura | null;
    erro?: string;
    aoSalvar: (resumo: string) => void;
    aoDescartar: () => void;
  };
}) {
  const [state, formAction, pending] = useActionState(
    lote
      ? async (anterior: FormState, dados: FormData) => {
          const r = await salvarDespesa(anterior, dados);
          if (r?.ok) lote.aoSalvar(`${dados.get("fornecedor")} · R$ ${dados.get("valor")}`);
          return r;
        }
      : salvarDespesa,
    {} as FormState,
  );
  const [arquivo, setArquivo] = useState<File | null>(lote?.arquivo ?? null);
  const [lendo, setLendo] = useState(false);
  const [erroLeitura, setErroLeitura] = useState<string | null>(lote?.erro ?? null);
  const [lida, setLida] = useState(Boolean(lote?.leitura));
  const [conferir, setConferir] = useState<CampoLido[]>(lote?.leitura?.conferir ?? []);
  const [parecidas, setParecidas] = useState<DespesaParecida[]>([]);
  const depoisEscolhido = useRef("");
  const formulario = useRef<HTMLFormElement>(null);
  /** Campos que a pessoa digitou: a leitura por IA não mexe neles. */
  const digitados = useRef(new Set<string>());
  /** Muda quando o arquivo é trocado, para descartar uma leitura atrasada. */
  const leituraAtual = useRef(0);
  const [removerNota, setRemoverNota] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const idArquivo = useId();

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
  const ocupado = pending || enviando || lendo;
  const inicial = (campo: CampoLido, padrao: string) => lote?.leitura?.valores[campo] ?? padrao;

  function escolherArquivo(novo: File | null) {
    leituraAtual.current++;
    setArquivo(novo);
    setLendo(false);
    setErroLeitura(null);
    setLida(false);
    if (!novo && input.current) input.current.value = "";
  }

  async function lerComIa() {
    if (!arquivo) return;
    const vez = ++leituraAtual.current;
    setLendo(true);
    setErroLeitura(null);
    try {
      const leitura = await lerNotaComIa(projetoId, arquivo);
      if (vez !== leituraAtual.current) return;
      const livres = CAMPOS_LIDOS.filter((c) => !digitados.current.has(c));
      for (const c of livres) {
        const el = formulario.current?.elements.namedItem(c);
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
          el.value = leitura.valores[c];
        }
      }
      setConferir(leitura.conferir.filter((c) => livres.includes(c)));
      setParecidas([]);
      setLida(true);
    } catch (e) {
      if (vez !== leituraAtual.current) return;
      setErroLeitura(e instanceof Error ? e.message : "Não foi possível ler a nota.");
    }
    setLendo(false);
  }

  function aoMudar(e: React.ChangeEvent<HTMLFormElement>) {
    const nome = (e.target as unknown as HTMLInputElement).name;
    digitados.current.add(nome);
    setConferir((atual) => atual.filter((c) => c !== nome));
    setParecidas([]);
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroEnvio(null);
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const dados = new FormData(e.currentTarget);
    const confirmada = submitter?.name === "salvar_parecida";
    if (!confirmada) depoisEscolhido.current = submitter?.name === "depois" ? submitter.value : "";
    dados.set("depois", lote ? "lote" : depoisEscolhido.current);
    dados.delete("arquivo");
    if (arquivo) {
      if (arquivo.size > LIMITE_MB * 1024 * 1024) {
        setErroEnvio(`A nota passa de ${LIMITE_MB} MB.`);
        return;
      }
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
    <form ref={formulario} onSubmit={enviar} onChange={aoMudar} className="space-y-4">
      {despesa && <input type="hidden" name="id" value={despesa.id} />}
      <input type="hidden" name="projeto_id" value={projetoId} />

      {aviso && (
        <p className="rounded-lg bg-marca-100 px-3 py-2 text-sm text-marca-800">{aviso}</p>
      )}

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold">Nota fiscal ou recibo</h2>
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
              hidden={Boolean(lote)}
              onClick={() => escolherArquivo(null)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <label
            htmlFor={idArquivo}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-6 text-sm text-slate-600 hover:border-marca-600 hover:text-marca-800">
            <Camera size={18} aria-hidden />
            Fotografar a nota ou escolher arquivo
          </label>
        )}
        <input
          ref={input}
          id={idArquivo}
          type="file"
          name="arquivo"
          accept="image/*,application/pdf"
          className="sr-only"
          onChange={(e) => escolherArquivo(e.target.files?.[0] ?? null)}
        />
        {!lote && (
          <p className="mt-2 text-xs text-slate-400">Foto ou PDF, até {LIMITE_MB} MB. Opcional.</p>
        )}
        {arquivo && <PreviaNota arquivo={arquivo} />}
        {iaAtiva && arquivo && !lida && (
          <button
            type="button"
            onClick={lerComIa}
            disabled={ocupado}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-marca-800 px-3 py-2 text-sm font-medium text-white hover:bg-marca-900 disabled:opacity-60"
          >
            <Sparkles size={16} aria-hidden />
            {lendo ? "Lendo a nota…" : erroLeitura ? "Tentar ler de novo" : "Preencher com IA"}
          </button>
        )}
        <div role="status">
          {lida && (
            <p className="mt-3 rounded-lg bg-marca-100 px-3 py-2 text-sm text-marca-800">
              {conferir.length
                ? "Lida pela IA. Confira tudo com a nota, principalmente os campos em amarelo."
                : "Lida pela IA. Confira os campos com a nota antes de salvar."}
            </p>
          )}
        </div>
        {erroLeitura && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {erroLeitura}
          </p>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold">Dados da despesa</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <Campo rotulo="Data" className="sm:col-span-1" conferir={conferir.includes("data")}>
            <Input type="date" name="data" required defaultValue={inicial("data", despesa?.data ?? (dataPadrao && /^\d{4}-\d{2}-\d{2}$/.test(dataPadrao) ? dataPadrao : hoje()))} />
          </Campo>
          <Campo rotulo="Valor (R$)" className="sm:col-span-1" conferir={conferir.includes("valor")}>
            <Input
              name="valor"
              required
              inputMode="decimal"
              placeholder="150,90"
              defaultValue={inicial("valor", despesa ? paraCampo(despesa.valor) : "")}
            />
          </Campo>
          <Campo rotulo="Categoria" className="sm:col-span-2" conferir={conferir.includes("categoria_id")}>
            <Select name="categoria_id" required defaultValue={inicial("categoria_id", despesa?.categoria_id ?? "")}>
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
          <Campo rotulo="Fornecedor (nome na nota)" className="sm:col-span-2" conferir={conferir.includes("fornecedor")}>
            <Input
              name="fornecedor"
              required
              placeholder="Churrascaria Exemplo Ltda"
              defaultValue={inicial("fornecedor", despesa?.fornecedor ?? "")}
            />
          </Campo>
          <Campo rotulo="CNPJ ou CPF" conferir={conferir.includes("cnpj")}>
            <Input
              name="cnpj"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              defaultValue={inicial("cnpj", formatarDocumento(despesa?.cnpj))}
            />
          </Campo>
          <Campo rotulo="Nº da nota" conferir={conferir.includes("numero_nota")}>
            <Input name="numero_nota" defaultValue={inicial("numero_nota", despesa?.numero_nota ?? "")} />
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
              defaultValue={inicial("descricao", despesa?.descricao ?? "")}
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
          className="inline-flex items-center justify-center rounded-lg bg-marca-800 px-3 py-2 text-sm font-medium text-white hover:bg-marca-900 disabled:opacity-60"
        >
          {enviando ? "Salvando…" : pending ? "Aguarde…" : "Salvar despesa"}
        </button>
        {!despesa && !lote && (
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
        {lote ? (
          <button
            type="button"
            onClick={lote.aoDescartar}
            disabled={ocupado}
            className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-60"
          >
            Não lançar esta nota
          </button>
        ) : (
          <Link
            href={`/projetos/${projetoId}#despesas`}
            className="inline-flex items-center rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            Cancelar
          </Link>
        )}
      </div>
    </form>
  );
}
