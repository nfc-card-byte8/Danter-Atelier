import { asc, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { setRole } from "@/app/actions/admin";
import { createResetLink } from "@/app/actions/support";
import type { User } from "@/lib/auth";
import { formatDate, roleLabel } from "@/lib/format";
import { ActionForm } from "./action-form";
import { Empty } from "./ui";

export async function AccountList({ q, viewer }: { q: string; viewer: User }) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const list = await getDb()
    .select()
    .from(users)
    .where(q ? or(ilike(users.name, like), ilike(users.email, like)) : undefined)
    .orderBy(asc(users.name))
    .limit(200);
  const admin = viewer.role === "admin";
  return (
    <>
      <form role="search" className="flex max-w-lg gap-2">
        <input type="search" name="q" defaultValue={q} aria-label="Buscar cuentas" placeholder="Nombre o correo" className="entrada" />
        <button className="boton">Buscar</button>
      </form>
      {list.length === 0 && <Empty><p>Ninguna cuenta coincide con «{q}».</p></Empty>}
      <ul>
        {list.map((u) => (
          <li key={u.id} className="grid gap-4 border-b py-5 lg:grid-cols-[1.2fr_1fr_1fr] lg:items-center">
            <div>
              <p className="font-titulo text-xl">{u.name}</p>
              <p className="text-niebla"><a href={`mailto:${u.email}`} className="enlace">{u.email}</a>{u.phone && `, ${u.phone}`}</p>
              <p className="text-sm text-niebla">{roleLabel[u.role]} desde el {formatDate(u.createdAt)}</p>
            </div>
            {admin && u.id !== viewer.id ? (
              <ActionForm action={setRole} submit="Cambiar" buttonClass="boton boton-corto" className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={u.id} />
                <select name="role" defaultValue={u.role} aria-label={`Acceso de ${u.name}`} className="entrada w-auto!">
                  <option value="customer">Cliente</option>
                  <option value="support">Soporte</option>
                  <option value="admin">Administrador</option>
                </select>
              </ActionForm>
            ) : <span />}
            {(admin || u.role === "customer") && (
              <ActionForm action={createResetLink} submit="Enlace para cambiar contraseña" pendingLabel="Creando…" buttonClass="boton boton-corto">
                <input type="hidden" name="id" value={u.id} />
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
      <p className="ayuda">El enlace para cambiar la contraseña sirve una vez y caduca en 2 horas. Envíaselo solo a la persona titular de la cuenta.</p>
    </>
  );
}
