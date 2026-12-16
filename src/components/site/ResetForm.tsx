"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Kernel } from "@/components/kernel/Kernel";
import { PasswordField } from "./PasswordField";

export function ResetForm({ token, invalid }: { token: string | null; invalid: boolean }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (pw.length < 8) return setErr("Kata sandi minimal 8 karakter.");
    if (!token) return;
    setBusy(true);
    try {
      const res = await authClient.resetPassword({ newPassword: pw, token });
      if (res.error) setErr("Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru.");
      else {
        setDone(true);
        setTimeout(() => router.push("/masuk"), 1500);
      }
    } catch {
      setErr("Koneksi bermasalah. Coba lagi.");
    }
    setBusy(false);
  }
  return (
    <main className="wrap auth">
      <div className="card auth-card">
        <div className="auth-head">
          <Kernel expr={done ? "senang" : "netral"} size={84} />
          <h1>Kata sandi baru</h1>
        </div>
        {!token || invalid ? (
          <>
            <p className="form-err">Tautan tidak valid atau sudah kedaluwarsa.</p>
            <Link className="btn full" href="/lupa-sandi">Minta tautan baru</Link>
          </>
        ) : done ? (
          <div className="note" role="status">Kata sandi diganti. Mengarahkan ke halaman masuk…</div>
        ) : (
          <form onSubmit={submit}>
            <PasswordField label="Kata sandi baru" value={pw} onChange={setPw} autoComplete="new-password" />
            {err && <p className="form-err" role="alert">{err}</p>}
            <button className="btn big full" type="submit" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
