/** Prepara la base de datos: crea las tablas, carga el catálogo la primera vez y crea el administrador. */
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { catalogClosedDays, catalogCollections, catalogHours, catalogProducts, catalogSettings } from "./catalog";

config({ path: [".env.local", ".env"], quiet: true });

if (!process.env.DATABASE_URL) {
  console.warn("Sin DATABASE_URL: conecta Neon al proyecto y vuelve a desplegar para crear las tablas.");
  process.exit(0);
}

const pool = new Pool({
  // El bloqueo de más abajo necesita una conexión directa, no la agrupada de Neon.
  connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  max: 1,
});
const db = drizzle(pool, { schema });

// Dos despliegues a la vez esperan su turno.
await pool.query("select pg_advisory_lock(20261224)");
await migrate(db, { migrationsFolder: "drizzle" });

await db.transaction(async (tx) => {
  const first = await tx
    .insert(schema.settings)
    .values({ key: "catalogLoaded", value: "1" })
    .onConflictDoNothing()
    .returning();
  if (!first.length) return;
  await tx.insert(schema.collections).values(catalogCollections).onConflictDoNothing();
  await tx.insert(schema.products).values(catalogProducts).onConflictDoNothing();
  await tx.insert(schema.settings).values(catalogSettings).onConflictDoNothing();
  await tx.insert(schema.availability).values(catalogHours);
  await tx.insert(schema.blockedDays).values(catalogClosedDays).onConflictDoNothing();
  console.log(`Catálogo cargado: ${catalogProducts.length} piezas.`);
});

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const [admin] = await db.select().from(schema.users).where(eq(schema.users.role, "admin")).limit(1);
if (admin) {
  console.log("Ya existe un administrador.");
} else if (email && password && password.length >= 8) {
  const passwordHash = await hashPassword(password);
  const [created] = await db
    .insert(schema.users)
    .values({ email, name: "Danter Atelier", passwordHash, role: "admin" })
    .onConflictDoUpdate({ target: schema.users.email, set: { role: "admin", passwordHash } })
    .returning();
  // Si alguien ya había creado una cuenta con ese correo, sus sesiones abiertas no heredan el acceso.
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, created.id));
  console.log("Administrador creado.");
} else {
  console.warn("Sin administrador: define ADMIN_EMAIL y ADMIN_PASSWORD (8 caracteres o más) y vuelve a desplegar.");
}

await pool.end();
