"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Image as ImageIcon, Paperclip, Trash2, Upload } from "lucide-react";
import { Card, Select } from "@/components/ui";
import type { Anexo } from "@/lib/dados";
import { formatDate } from "@/lib/format";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { excluirAnexo, registrarAnexo } from "../actions";

const TIPOS = [
  { id: "formulario", rotulo: "Formulário assinado" },
  { id: "orcamento", rotulo: "Orçamento" },
  { id: "federacao", rotulo: "Documento da federação" },
  { id: "comprovante", rotulo: "Comprovante" },
  { id: "outro", rotulo: "Outro" },
];
const LIMITE_MB = 20;

function tamanho(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Nome seguro para o Storage: sem acentos, espaços ou símbolos. */
function nomeSeguro(nome: string) {
  return (
    nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .slice(-80) || "arquivo"
  );
}

export function Anexos({ projetoId, anexos }: { projetoId: string; anexos: Anexo[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [tipo, setTipo] = useState(anexos.length ? "outro" : "formulario");
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [apagando, setApagando] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function enviar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro(null);
    const supabase = createBrowserSupabase();
    for (const arq of Array.from(arquivos)) {
      if (arq.size > LIMITE_MB * 1024 * 1024) {
        setErro(`${arq.name} passa de ${LIMITE_MB} MB.`);
        continue;
      }
      setEnviando(arq.name);
      const caminho = `${projetoId}/${crypto.randomUUID()}-${nomeSeguro(arq.name)}`;
      const up = await supabase.storage
        .from("projetos")
        .upload(caminho, arq, { contentType: arq.type || undefined });
      if (up.error) {
        setErro(`Não foi possível enviar ${arq.name}: ${up.error.message}`);
        continue;
      }
      const r = await registrarAnexo({
        projeto_id: projetoId,
        nome: arq.name,
        caminho,
        tipo,
        mime: arq.type || null,
        tamanho: arq.size,
      });
      if (r.erro) setErro(r.erro);
    }
    setEnviando(null);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  function apagar(id: string) {
    startTransition(async () => {
      const r = await excluirAnexo(id);
      setApagando(null);
      if (r.erro) setErro(r.erro);
    });
  }

  return (
    <Card>
      <h2 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-sm font-semibold">
        <Paperclip size={16} aria-hidden /> Anexos
      </h2>
      <div className="space-y-2 p-4">
        <Select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo do arquivo">
          {TIPOS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.rotulo}
            </option>
          ))}
        </Select>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-600 hover:border-marca-600 hover:text-marca-800">
          <Upload size={16} aria-hidden />
          {enviando ? `Enviando ${enviando}…` : "Escolher arquivos ou fotografar"}
          <input
            ref={input}
            type="file"
            multiple
            disabled={!!enviando}
            className="sr-only"
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.odt,.ods"
            onChange={(e) => enviar(e.target.files)}
          />
        </label>
        <p className="text-xs text-slate-400">PDF, fotos, Word ou Excel, até {LIMITE_MB} MB cada.</p>
        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}
      </div>
      {anexos.length > 0 && (
        <ul className="divide-y divide-slate-100 border-t border-slate-200">
          {anexos.map((a) => {
            const Icone = a.mime?.startsWith("image/") ? ImageIcon : FileText;
            return (
              <li key={a.id} className="flex items-center gap-3 px-4 py-2">
                <Icone size={18} className="shrink-0 text-slate-400" aria-hidden />
                <a
                  href={a.url ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 text-left"
                  title="Abrir"
                >
                  <p className="truncate text-sm font-medium text-marca-800 hover:underline">
                    {a.nome}
                  </p>
                  <p className="text-xs text-slate-500">
                    {TIPOS.find((t) => t.id === a.tipo)?.rotulo ?? "Outro"} ·{" "}
                    {formatDate(a.criado_em)}
                    {a.tamanho ? ` · ${tamanho(a.tamanho)}` : ""}
                  </p>
                </a>
                {apagando === a.id ? (
                  <span className="flex gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => apagar(a.id)}
                      className="rounded px-2 py-1 font-medium text-red-700 hover:bg-red-50"
                    >
                      Apagar
                    </button>
                    <button
                      type="button"
                      onClick={() => setApagando(null)}
                      className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
                    >
                      Não
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`Apagar ${a.nome}`}
                    onClick={() => setApagando(a.id)}
                    className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
