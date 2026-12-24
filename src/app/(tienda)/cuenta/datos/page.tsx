import { changePassword, updateProfile } from "@/app/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export default async function Profile() {
  const user = await requireUser("/cuenta/datos");
  return (
    <>
      <PageTitle>Mis datos</PageTitle>
      <section className="panel max-w-xl">
        <ActionForm action={updateProfile} submit="Guardar datos" pendingLabel="Guardando…">
          <p className="text-niebla">Correo: <span className="text-marfil">{user.email}</span></p>
          <Field label="Nombre"><input name="name" required maxLength={120} defaultValue={user.name} autoComplete="name" className="entrada" /></Field>
          <Field label="Teléfono"><input name="phone" type="tel" defaultValue={user.phone ?? ""} autoComplete="tel" className="entrada" /></Field>
        </ActionForm>
      </section>
      <section className="panel max-w-xl">
        <h2 className="mb-5 text-2xl">Cambiar contraseña</h2>
        <ActionForm action={changePassword} submit="Cambiar contraseña" pendingLabel="Cambiando…" resetOnOk>
          <Field label="Contraseña actual"><input name="current" type="password" required autoComplete="current-password" className="entrada" /></Field>
          <Field label="Contraseña nueva" hint="8 caracteres como mínimo. Cerraremos tu sesión en otros dispositivos."><input name="password" type="password" required minLength={8} autoComplete="new-password" className="entrada" /></Field>
        </ActionForm>
      </section>
    </>
  );
}
