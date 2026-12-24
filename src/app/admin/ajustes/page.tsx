import type { Metadata } from "next";
import { updateSettings } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { priceInput } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { socialNetworks } from "@/lib/settings-defaults";

export const metadata: Metadata = { title: "Ajustes" };

export default async function Settings() {
  await requireAdmin();
  const s = await getSettings();
  const group = "panel grid gap-5 sm:grid-cols-2 [&>h2]:sm:col-span-2 [&>h2]:text-2xl";
  return (
    <>
      <PageTitle>Ajustes</PageTitle>
      <ActionForm action={updateSettings} submit="Guardar ajustes" pendingLabel="Guardando…" className="grid gap-6">
        <section className={group}>
          <h2>Contacto y redes</h2>
          <Field label="WhatsApp" hint="Con prefijo. Vacío: se oculta el botón de chat."><input name="whatsapp" type="tel" defaultValue={s.whatsapp} className="entrada" /></Field>
          <Field label="Correo de contacto" hint="Se muestra en la web y recibe los avisos."><input name="contactEmail" type="email" defaultValue={s.contactEmail} className="entrada" /></Field>
          {socialNetworks.map(([key, label]) => (
            <Field key={key} label={label}><input name={key} type="url" defaultValue={s[key]} placeholder="https://" className="entrada" /></Field>
          ))}
        </section>
        <section className={group}>
          <h2>Envíos</h2>
          <Field label="Gastos de envío (€)" hint="Vacío o 0: envío gratuito."><input name="shippingCents" inputMode="decimal" defaultValue={priceInput(Number(s.shippingCents))} className="entrada" /></Field>
          <Field label="Envío gratis desde (€)" hint="Vacío: sin mínimo para envío gratis."><input name="freeShippingFromCents" inputMode="decimal" defaultValue={priceInput(s.freeShippingFromCents ? Number(s.freeShippingFromCents) : null)} className="entrada" /></Field>
          <Field label="Países a los que envías" hint="Códigos separados por comas: ES, PT, FR."><input name="shippingCountries" defaultValue={s.shippingCountries.replaceAll(",", ", ")} className="entrada" /></Field>
        </section>
        <section className={group}>
          <h2>Citas</h2>
          <Field label="Duración de la cita (minutos)"><input name="slotMinutes" type="number" min={10} max={480} defaultValue={s.slotMinutes} className="entrada" /></Field>
          <Field label="Antelación mínima (horas)"><input name="bookingNoticeHours" type="number" min={0} max={720} defaultValue={s.bookingNoticeHours} className="entrada" /></Field>
          <Field label="Días de agenda abiertos"><input name="bookingDaysAhead" type="number" min={1} max={365} defaultValue={s.bookingDaysAhead} className="entrada" /></Field>
        </section>
        <section className={group}>
          <h2>Datos legales</h2>
          <Field label="Nombre o razón social"><input name="legalName" maxLength={200} defaultValue={s.legalName} className="entrada" /></Field>
          <Field label="NIF o CIF"><input name="taxId" maxLength={30} defaultValue={s.taxId} className="entrada" /></Field>
          <Field label="Dirección" className="sm:col-span-2"><textarea name="address" maxLength={300} defaultValue={s.address} className="entrada" /></Field>
        </section>
      </ActionForm>
    </>
  );
}
