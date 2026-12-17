import type { FormState } from "@/components/form";

export function texto(form: FormData, campo: string): string {
  return String(form.get(campo) ?? "").trim();
}

export function erro(mensagem: string): FormState {
  return { erro: mensagem, t: Date.now() };
}

export function ok(): FormState {
  return { ok: true, t: Date.now() };
}

/** Traduz erros do banco para mensagens que o usuário entende. */
export function erroDoBanco(
  e: { code?: string; message: string } | null,
  oQue: string,
): FormState | null {
  if (!e) return null;
  if (e.code === "23505") return erro(`Já existe ${oQue} com esse nome.`);
  if (e.code === "23503") return erro(`Não é possível: ${oQue} está em uso.`);
  return erro(`Não foi possível salvar: ${e.message}`);
}
