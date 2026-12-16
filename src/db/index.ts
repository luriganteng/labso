import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "file:./data/local.db";

// Saat dev, modul bisa dimuat ulang. Simpan klien di globalThis agar tidak dobel.
const g = globalThis as unknown as { __libsql?: Client };

function makeClient(): Client {
  if (url.startsWith("file:")) {
    try {
      mkdirSync(dirname(url.slice("file:".length)), { recursive: true });
    } catch {
      /* folder sudah ada */
    }
  }
  return createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
}

const client = g.__libsql ?? makeClient();
if (process.env.NODE_ENV !== "production") g.__libsql = client;

export const db = drizzle(client, { schema });
export { schema };
