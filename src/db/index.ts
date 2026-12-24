import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

function create() {
  if (!process.env.DATABASE_URL) throw new Error("Falta la variable DATABASE_URL");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
  attachDatabasePool(pool);
  return drizzle(pool, { schema });
}

export type Db = ReturnType<typeof create>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const store = globalThis as unknown as { danterDb?: Db };

/** Se crea en el primer uso para que `next build` funcione sin base de datos. */
export function getDb(): Db {
  return (store.danterDb ??= create());
}
