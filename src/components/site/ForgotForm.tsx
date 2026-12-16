"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Kernel } from "@/components/kernel/Kernel";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/atur-ulang-sandi" });
      if (res.error) setErr(res.error.message ?? "Gagal. Coba lagi.");
      else setSent(true);
    } catch {
      setErr("Koneksi bermasalah. Coba lagi.");
    }
    setBusy(false);
  }
  return (
    <main className="wrap auth">
      <div className="card auth-card">
        <div className="auth-head">
          <Kernel expr="berpikir" size={84} />
          <h1>Lupa kata sandi</h1>
        <p className="muted">Masukkan email akun Anda. Kami akan mengirimkan tautan untuk membuat kata sandi baru.</p>
        </div>
        {sent ? (
          <div className="note" role="status">Kalau email itu terdaftar, tautan atur ulang sudah dikirim. Cek kotak masuk dan spam. Tautan berlaku 1 jam.</div>
        ) : (
          <form onSubmit={submit}>
            <label className="fld">Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            {err && <p className="form-err" role="alert">{err}</p>}
            <button className="btn big full" type="submit" disabled={busy}>{busy ? "Mengirim…" : "Kirim tautan"}</button>
          </form>
        )}
        <p className="sm muted" style={{ marginTop: 14, textAlign: "center" }}><Link href="/masuk"><b>Kembali ke masuk</b></Link></p>
      </div>
    </main>
  );
}
