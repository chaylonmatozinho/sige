import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Input, Label } from "@/components/ui";
import { entrar } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-marca-900 text-sm font-bold text-white">
            SIGE
          </div>
          <h1 className="text-lg font-semibold">Gestão Esportiva</h1>
          <p className="text-sm text-slate-500">Círculo Militar do Paraná</p>
        </div>
        <ActionForm action={entrar} className="space-y-4">
          <div>
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <Label htmlFor="senha">Senha</Label>
            <Input
              id="senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <SubmitButton className="w-full">Entrar</SubmitButton>
        </ActionForm>
        <p className="mt-6 text-center text-xs text-slate-500">
          Acesso só para usuários autorizados. Peça o seu ao administrador.
        </p>
      </Card>
    </main>
  );
}
