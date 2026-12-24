import type { Metadata } from "next";
import { sendProposal } from "@/app/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Colabora con el atelier" };

export default async function Collaborate({ searchParams }: PageProps<"/colabora">) {
  const { tipo } = await searchParams;
  return (
    <div className="contenedor grid gap-10 pt-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
      <div>
        <h1 className="text-5xl text-oro">Crea con nosotros</h1>
        <p className="mt-4 max-w-md text-lg text-niebla">
          Cuéntanos cómo te gustaría colaborar, patrocinar un proyecto o hacer una donación al atelier. Leemos todas las propuestas.
        </p>
      </div>
      <div className="panel">
        <ActionForm action={sendProposal} submit="Enviar propuesta" pendingLabel="Enviando…" resetOnOk>
          <Field label="Qué quieres proponer">
            <select name="kind" defaultValue={typeof tipo === "string" ? tipo : "colaboracion"} className="entrada">
              <option value="colaboracion">Colaboración</option>
              <option value="patrocinio">Patrocinio</option>
              <option value="donacion">Donación</option>
            </select>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nombre"><input name="name" required maxLength={120} autoComplete="name" className="entrada" /></Field>
            <Field label="Empresa o proyecto (opcional)"><input name="organization" maxLength={150} autoComplete="organization" className="entrada" /></Field>
            <Field label="Correo"><input name="email" type="email" required autoComplete="email" className="entrada" /></Field>
            <Field label="Teléfono (opcional)"><input name="phone" type="tel" autoComplete="tel" className="entrada" /></Field>
          </div>
          <Field label="Tu propuesta"><textarea name="message" required maxLength={4000} className="entrada min-h-40" /></Field>
          <div className="hidden" aria-hidden><input name="web" tabIndex={-1} autoComplete="off" /></div>
        </ActionForm>
      </div>
    </div>
  );
}
