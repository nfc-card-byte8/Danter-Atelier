import type { Metadata } from "next";
import { requestReset } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function Recover() {
  return (
    <AuthCard title="Recupera tu contraseña">
      <p className="text-niebla">Te enviaremos un enlace para elegir una nueva.</p>
      <ActionForm action={requestReset} submit="Enviar enlace" pendingLabel="Enviando…">
        <Field label="Correo"><input name="email" type="email" required autoComplete="email" className="entrada" /></Field>
      </ActionForm>
    </AuthCard>
  );
}
