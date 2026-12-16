import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/** Sesi pengguna saat ini, atau null untuk tamu. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}
