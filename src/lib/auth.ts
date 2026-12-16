import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";

const googleReady = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export const googleEnabled = googleReady;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      const key = process.env.RESEND_API_KEY;
      if (!key) {
        // Tanpa penyedia email (mode lokal): tampilkan tautan di terminal server.
        console.log(`\n[Lab SO] Tautan atur ulang kata sandi untuk ${user.email}:\n${url}\n`);
        return;
      }
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? "Lab SO <onboarding@resend.dev>",
          to: user.email,
          subject: "Atur ulang kata sandi Lab SO",
      html: `<p>Halo ${user.name},</p><p>Klik tautan ini untuk membuat kata sandi baru (berlaku 1 jam):</p><p><a href="${url}">${url}</a></p><p>Abaikan email ini jika bukan Anda yang meminta.</p>`,
        }),
      });
    },
  },
  socialProviders: googleReady
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : {},
  // nextCookies harus paling akhir agar cookie sesi ikut tersimpan dari server action.
  plugins: [nextCookies()],
});
