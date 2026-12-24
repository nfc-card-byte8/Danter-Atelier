import { asc, desc, isNotNull } from "drizzle-orm";
import type { Metadata } from "next";
import { deletePost, publishPost } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import { ImagePicker } from "@/components/image-picker";
import { Field, PageTitle } from "@/components/ui";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";
import { isMember, requireAdmin } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";
import { formatDate, postKindLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Club" };

export default async function ClubAdmin() {
  await requireAdmin();
  const db = getDb();
  const [list, known] = await Promise.all([
    db.select().from(posts).orderBy(desc(posts.createdAt)),
    db.select().from(users).where(isNotNull(users.subscriptionStatus)).orderBy(asc(users.name)),
  ]);
  const members = known.filter(isMember);
  return (
    <>
      <PageTitle>Club</PageTitle>
      <section className="panel">
        <h2 className="text-2xl">Publicar</h2>
        <p className="mt-1 mb-5 text-niebla">
          {emailEnabled() ? "Se publica en el Club y se envía por correo a los suscriptores." : "Se publica en el Club. El envío por correo está desactivado."}
        </p>
        <ActionForm action={publishPost} submit="Publicar" pendingLabel="Publicando…" resetOnOk>
          <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
            <Field label="Tipo"><select name="kind" className="entrada"><option value="noticia">Noticia</option><option value="catalogo">Catálogo</option><option value="evento">Evento</option></select></Field>
            <Field label="Título"><input name="title" required maxLength={150} className="entrada" /></Field>
          </div>
          <Field label="Texto"><textarea name="body" required maxLength={20000} className="entrada min-h-40" /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Enlace (opcional)" hint="Por ejemplo, al PDF del catálogo."><input name="link" type="url" className="entrada" /></Field>
            <Field label="Fecha del evento (opcional)"><input name="eventDay" type="date" className="entrada" /></Field>
          </div>
          <ImagePicker key={list[0]?.id ?? "nuevo"} initial={[]} max={1} />
        </ActionForm>
      </section>
      <section>
        <h2 className="titulo-seccion">Publicaciones</h2>
        {list.length === 0 && <p className="mt-4 text-niebla">Aún no has publicado nada.</p>}
        <ul>
          {list.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4">
              <div><p>{p.title}</p><p className="text-sm text-niebla">{postKindLabel[p.kind]}, {formatDate(p.createdAt)}</p></div>
              <ConfirmButton action={deletePost} fields={{ id: p.id }} label="Eliminar" question="¿Eliminar esta publicación?" confirm="Sí, eliminar" />
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="titulo-seccion">Suscriptores ({members.length})</h2>
        {members.length === 0 && <p className="mt-4 text-niebla">Aún no hay suscriptores.</p>}
        <ul>
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap justify-between gap-2 border-b py-3">
              <span>{m.name}, <a href={`mailto:${m.email}`} className="enlace">{m.email}</a></span>
              {m.subscriptionEndsAt && <span className="text-niebla">{m.subscriptionCancels ? "Termina" : "Renueva"} el {formatDate(m.subscriptionEndsAt)}</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
