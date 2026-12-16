"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Kernel } from "@/components/kernel/Kernel";
import { PasswordField } from "./PasswordField";
import { GuidedTour } from "./GuidedTour";

const loginTour = [
  { selector: ".auth-head", title: "Masuk dan simpan progres", text: "Akun membantu menyimpan XP, streak, dan progres belajar Anda." },
  { selector: ".auth-card input[type=email]", title: "Isi email", text: "Masukkan email yang terdaftar, lalu isi kata sandi. Data tidak dibagikan ke halaman lain." },
  { selector: ".auth-card form .btn", title: "Lanjutkan", text: "Tekan tombol Masuk untuk membuka jalur belajar yang sudah tersimpan." },
  { selector: ".auth-guest-link", title: "Mau coba dulu?", text: "Pilih Coba tanpa akun untuk langsung membuka pelajaran pertama. Progres tamu tidak disimpan." },
];

export function AuthForm({ mode, google }: { mode: "masuk" | "daftar"; google: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "daftar";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (signup && name.trim().length < 2) return setErr("Nama minimal 2 huruf.");
    if (password.length < 8) return setErr("Kata sandi minimal 8 karakter.");
    setBusy(true);
    try {
      const res = signup
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (res.error) {
        const m = res.error.message ?? "";
        setErr(
          /exist|already/i.test(m) ? "Email ini sudah terdaftar. Coba masuk."
            : /invalid|incorrect|password|credentials/i.test(m) ? "Email atau kata sandi salah."
            : m || "Gagal. Coba lagi.",
        );
        setBusy(false);
        return;
      }
      router.push("/belajar");
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <main className="wrap auth">
      {!signup && <GuidedTour id="login" steps={loginTour} />}
      <div className="card auth-card">
        <div className="auth-head">
          <Kernel expr={signup ? "senang" : "netral"} size={84} />
          <h1>{signup ? "Buat akun" : "Masuk"}</h1>
          <p className="muted">{signup ? "Simpan XP, streak, dan lencana Anda." : "Lanjutkan belajar dari progres terakhir."}</p>
        </div>
        <form onSubmit={submit} noValidate>
          {signup && (
            <label className="fld">Nama
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
          )}
          <label className="fld">Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          <PasswordField label="Kata sandi" value={password} onChange={setPassword} autoComplete={signup ? "new-password" : "current-password"} />
          {!signup && <p className="sm" style={{ margin: "-4px 0 10px", textAlign: "right" }}><Link href="/lupa-sandi">Lupa kata sandi?</Link></p>}
          {err && <p className="form-err" role="alert">{err}</p>}
          <button className="btn big full" type="submit" disabled={busy}>{busy ? "Tunggu…" : signup ? "Daftar" : "Masuk"}</button>
        </form>
        {google && (
          <>
            <div className="or"><span>atau</span></div>
            <button className="btn ghost big full" type="button" onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/belajar" })}>
              Lanjut dengan Google
            </button>
          </>
        )}
        <p className="sm muted auth-guest-link" style={{ marginTop: 14, textAlign: "center" }}>
          {signup ? <>Sudah punya akun? <Link href="/masuk"><b>Masuk</b></Link></> : <>Belum punya akun? <Link href="/daftar"><b>Daftar</b></Link></>}
          {" · "}<Link href="/belajar/proses-1">Coba tanpa akun</Link>
        </p>
      </div>
    </main>
  );
}
