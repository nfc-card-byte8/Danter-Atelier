import type { Metadata } from "next";
import { resetPassword } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Nueva contraseña", referrer: "no-referrer", robots: "noindex" };

export default async function Reset({ params }: PageProps<"/restablecer/[token]">) {
  const { token } = await params;
  return (
    <AuthCard title="Elige una contraseña nueva">
      <ActionForm action={resetPassword} submit="Guardar contraseña" pendingLabel="Guardando…">
        <input type="hidden" name="token" value={token} />
        <Field label="Contraseña nueva" hint="8 caracteres como mínimo."><input name="password" type="password" required minLength={8} autoComplete="new-password" className="entrada" /></Field>
      </ActionForm>
    </AuthCard>
  );
}
