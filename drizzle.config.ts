import { existsSync, mkdirSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit tidak membaca .env.local otomatis.
for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    try {
      process.loadEnvFile(f);
    } catch {
      /* abaikan */
    }
  }
}

const url = process.env.DATABASE_URL ?? "file:./data/local.db";
if (url.startsWith("file:")) mkdirSync("data", { recursive: true });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: { url, authToken: process.env.DATABASE_AUTH_TOKEN },
});
