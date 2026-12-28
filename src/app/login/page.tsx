import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/form";
import { Quadra } from "@/components/quadra";
import { Input, Label } from "@/components/ui";
import { entrar } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col bg-white lg:flex-row">
      <section className="relative isolate flex min-h-[38dvh] flex-col justify-end overflow-hidden bg-marca-800 p-6 text-white lg:min-h-dvh lg:flex-[1.6] lg:p-12">
        <Quadra className="absolute inset-0 -z-10 h-full w-full" />
        {/* Escurece a base para o texto não disputar com as linhas da quadra. */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 -z-10 h-3/4 bg-linear-to-t from-marca-800 via-marca-800/85 to-transparent"
        />
        <p className="letreiro text-7xl sm:text-8xl lg:text-[11rem]">SIGE</p>
        <p className="mt-3 max-w-md text-base text-marca-50 lg:text-xl">
          Gestão esportiva do Círculo Militar do Paraná: viagens, competições e gastos.
        </p>
      </section>
      <section className="flex flex-1 items-start justify-center p-6 pt-8 lg:items-center lg:p-12">
        <div className="w-full max-w-sm">
          <h1 className="letreiro mb-6 text-3xl">Entrar</h1>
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
          <p className="mt-6 text-sm text-slate-500">
            Acesso só para usuários autorizados. Peça o seu ao administrador.
          </p>
        </div>
      </section>
    </main>
  );
}
