import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const connectionString = resolveConnectionString();

// Supabase transaction pooler does not support prepared statements.
export const client = postgres(connectionString, {
  prepare: false,
  max: Number.parseInt(process.env.DB_POOL_MAX ?? "1", 10),
  idle_timeout: 20,
});

export const db = drizzle(client, { schema });

function resolveConnectionString() {
  const rawConnectionString =
    process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL;

  if (!rawConnectionString) {
    throw new Error(
      "DATABASE_URL (or SUPABASE_DB_URL) is required to connect Drizzle.",
    );
  }

  const url = new URL(rawConnectionString);

  // Local Supabase sometimes provides hostnames in the form supabase_db_<ref>.
  if (url.hostname.startsWith("supabase_db_")) {
    const adaptedHostname = url.hostname.replace(/^supabase_db_/, "");

    if (adaptedHostname) {
      url.hostname = adaptedHostname;
    }
  }

  return url.toString();
}
