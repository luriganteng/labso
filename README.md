# Lab SO: belajar Sistem Operasi

Web belajar interaktif bergaya Duolingo untuk mata kuliah Sistem Operasi: jalur belajar 7 unit (24 pelajaran, 144 soal), kuis dengan nyawa/XP/streak/lencana, 7 simulasi interaktif, dan maskot **Kernel** sebagai pemandu.

Stack: Next.js 16 (App Router), Tailwind v4, Better Auth, Drizzle ORM, SQLite (lokal) / Turso (produksi).

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local     # isi BETTER_AUTH_SECRET (openssl rand -hex 32)
npm run db:push                # membuat tabel di data/local.db
npm run dev                    # http://localhost:3000
```

Variabel penting di `.env.local`:

| Variabel | Fungsi |
|---|---|
| `BETTER_AUTH_SECRET` | rahasia sesi, wajib |
| `BETTER_AUTH_URL` | URL situs, mis. `http://localhost:3000` |
| `DATABASE_URL` | `file:./data/local.db` (lokal) atau `libsql://...` (Turso) |
| `DATABASE_AUTH_TOKEN` | token Turso, hanya untuk produksi |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | opsional, mengaktifkan tombol Google |
| `RESEND_API_KEY` / `EMAIL_FROM` | opsional, kirim email lupa kata sandi lewat Resend. Tanpa ini, tautan reset dicetak di terminal server (cukup untuk lokal) |
| `ADMIN_EMAILS` | email admin (pisahkan koma) untuk halaman `/admin` |

## Fitur

- **Tamu**: hanya pelajaran pertama, tanpa penyimpanan. **Akun**: semua pelajaran terbuka berurutan, XP, level, streak (zona Asia/Jakarta), nyawa (pulih 1 per 30 menit; kalau habis tetap bisa belajar, hanya XP separuh), lencana.
- **Kuis**: pilihan ganda, benar/salah, isian singkat, pasangkan, urutkan, soal hitung. Soal hitung dihitung langsung dari algoritma simulasi, jadi jawabannya selalu konsisten. Soal yang salah diulang di akhir. Latihan ulang pelajaran selesai tidak memakai nyawa dan menambah satu.
- **Simulasi** (`/simulasi`): penjadwalan CPU (dengan mode bandingkan semua algoritma), fork() dan state proses, thread dan race condition, polling/interrupt/DMA, memori (partisi, paging, page replacement), disk scheduling dan RAID, izin berkas. Juga tertanam di kartu pelajaran.
- **Kernel**: tur pengenalan di beranda, halaman masuk, jalur belajar, pelajaran tamu/akun, profil, dan simulasi; plus petunjuk dua tingkat per soal. Frekuensi petunjuk diatur di Profil (sering / secukupnya / hanya kalau diminta); tiap tur disimpan di browser.
- **Admin** (`/admin`): statistik soal yang paling sering salah.

## Struktur

```
src/content/        materi dan soal (data TypeScript), units/*.ts per unit
src/lib/sim/algo.ts algoritma simulasi (murni, teruji)
src/lib/game.ts     aturan nyawa, XP, streak, lencana
src/lib/stats.ts    akses database untuk statistik pengguna
src/components/     sim/, learn/ (pemutar pelajaran), kernel/, site/
src/app/            halaman dan API (/api/answer, /api/complete, /api/settings)
scripts/check-content.ts  validator materi
```

Menambah materi: edit file di `src/content/units/`, lalu jalankan `npm run check:content`.

## Perintah

```bash
npm test               # uji algoritma dan aturan game
npm run check:content  # validasi semua soal dan jawaban hitung
npm run typecheck
npm run lint
npm run build && npm start
```

## Deploy

- Database file SQLite **tidak bisa ditulis di Vercel**. Gunakan Turso: `turso db create lab-so`, ambil URL dan token, isi `DATABASE_URL` dan `DATABASE_AUTH_TOKEN`, jalankan `npm run db:push` sekali dari komputer Anda.
- Set `BETTER_AUTH_URL` ke domain produksi. Untuk Google login, tambahkan `https://domain/api/auth/callback/google` sebagai redirect URI.
- Mau VPS biasa: `npm run build && npm start` dengan `DATABASE_URL=file:./data/local.db` sudah cukup.
