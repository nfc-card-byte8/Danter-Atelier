import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function SignUp({ searchParams }: PageProps<"/registro">) {
  const { volver } = await searchParams;
  const back = typeof volver === "string" ? volver : "";
  return (
    <AuthCard title="Crea tu cuenta">
      <ActionForm action={signUp} submit="Crear cuenta" pendingLabel="Creando…">
        <input type="hidden" name="volver" value={back} />
        <Field label="Nombre"><input name="name" required maxLength={120} autoComplete="name" className="entrada" /></Field>
        <Field label="Correo"><input name="email" type="email" required autoComplete="email" className="entrada" /></Field>
        <Field label="Contraseña" hint="8 caracteres como mínimo."><input name="password" type="password" required minLength={8} autoComplete="new-password" className="entrada" /></Field>
        <p className="ayuda">Al crear la cuenta aceptas las <Link href="/legal/condiciones" className="enlace">condiciones</Link> y la <Link href="/legal/privacidad" className="enlace">política de privacidad</Link>.</p>
      </ActionForm>
      <p className="border-t pt-5">¿Ya tienes cuenta? <Link href={back ? `/entrar?volver=${encodeURIComponent(back)}` : "/entrar"} className="enlace">Entra</Link></p>
    </AuthCard>
  );
}
