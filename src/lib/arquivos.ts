// Utilidades para arquivos enviados ao Storage (anexos e notas).

export const LIMITE_MB = 20;

export function tamanhoArquivo(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Nome seguro para o Storage: sem acentos, espaços ou símbolos. */
export function nomeSeguro(nome: string) {
  return (
    nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .slice(-80) || "arquivo"
  );
}

/** Limite do que vai para a IA (a Vercel aceita até 4,5 MB por requisição). */
export const LIMITE_LEITURA_MB = 4;
