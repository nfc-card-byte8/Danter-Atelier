import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { deleteCollection, saveCollection } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import { Field, PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { collections } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Colecciones" };

export default async function Collections() {
  await requireAdmin();
  const list = await getDb().select().from(collections).orderBy(asc(collections.position));
  return (
    <>
      <PageTitle>Colecciones</PageTitle>
      {list.map((c) => (
        <section key={c.slug} className="panel grid gap-5" aria-label={c.name}>
          <CollectionForm collection={c} />
          <ConfirmButton action={deleteCollection} fields={{ id: c.slug }} label="Eliminar" question="Sus piezas se quedan sin colección." confirm="Sí, eliminar" />
        </section>
      ))}
      <section className="panel">
        <h2 className="mb-5 text-2xl">Nueva colección</h2>
        <CollectionForm />
      </section>
    </>
  );
}

function CollectionForm({ collection: c }: { collection?: typeof collections.$inferSelect }) {
  return (
    <ActionForm action={saveCollection} submit={c ? "Guardar" : "Crear colección"} buttonClass={c ? "boton boton-corto" : "boton boton-oro"} resetOnOk={!c}>
      <input type="hidden" name="slug" value={c?.slug ?? ""} />
      <div className="grid gap-5 sm:grid-cols-[2fr_1.4fr_6rem]">
        <Field label="Nombre"><input name="name" required maxLength={100} defaultValue={c?.name} className="entrada" /></Field>
        <Field label="Nombre en el menú" hint="Vacío: no sale en el menú."><input name="menuLabel" maxLength={30} defaultValue={c?.menuLabel ?? ""} className="entrada" /></Field>
        <Field label="Orden"><input name="position" type="number" defaultValue={c?.position ?? 10} className="entrada" /></Field>
      </div>
    </ActionForm>
  );
}
