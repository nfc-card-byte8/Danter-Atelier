import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { AuthCard } from "@/components/auth-card";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignIn({ searchParams }: PageProps<"/entrar">) {
  const { volver } = await searchParams;
  const back = typeof volver === "string" ? volver : "";
  return (
    <AuthCard title="Entra en tu cuenta">
      <ActionForm action={signIn} submit="Entrar" pendingLabel="Entrando…">
        <input type="hidden" name="volver" value={back} />
        <Field label="Correo"><input name="email" type="email" required autoComplete="email" className="entrada" /></Field>
        <Field label="Contraseña"><input name="password" type="password" required autoComplete="current-password" className="entrada" /></Field>
      </ActionForm>
      <div className="grid gap-2 border-t pt-5">
        <p>¿Es tu primera vez? <Link href={back ? `/registro?volver=${encodeURIComponent(back)}` : "/registro"} className="enlace">Crea tu cuenta</Link></p>
        <p><Link href="/recuperar" className="enlace">He olvidado mi contraseña</Link></p>
      </div>
    </AuthCard>
  );
}
