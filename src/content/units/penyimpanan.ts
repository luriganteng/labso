import { calc, lesson, mcq, match, short, tf } from "../build";
import type { Unit } from "../types";

const REQS = [98, 183, 37, 122, 14, 124, 65, 67];

export const penyimpanan: Unit = {
  id: "penyimpanan",
  title: "Media Penyimpanan",
  blurb: "Struktur disk, penjadwalan head, dan RAID.",
  cpmk: "CPMK-8",
  minggu: "Minggu 12",
  accent: 6,
  lessons: [
    lesson({
      id: "penyimpanan-1",
      title: "Struktur disk dan jenis penyimpanan",
      blurb: "Bagian hard disk, perbedaan SSD, dan DAS, NAS, SAN.",
      kind: "materi",
      cards: [
        {
          title: "Isi sebuah hard disk",
          body: [
            "Hard disk punya satu atau lebih **platter** (piringan) yang berputar. Tiap permukaan punya **head** pembaca, dan semua head dipasang di satu **arm** yang bergerak bersama.",
            "Permukaan dibagi menjadi lingkaran konsentris bernama **track**, dan tiap track dibagi menjadi **sektor**. Kumpulan track yang sama di semua platter, yang dijangkau arm pada satu posisi, disebut **silinder**.",
          ],
          terms: ["platter", "track", "sektor", "silinder"],
        },
        {
          title: "Waktu akses disk",
          body: [
            "Waktu akses terdiri dari tiga bagian: **seek time** (menggeser arm ke silinder yang benar), **rotational latency** (menunggu sektor berputar ke bawah head), dan **transfer time** (membaca data).",
            "Seek time biasanya yang terbesar, karena itu penjadwalan permintaan disk (pelajaran berikutnya) berusaha mengurangi gerakan arm.",
          ],
          kernel: { text: "Rata-rata rotational latency adalah setengah putaran. Pada 7200 RPM satu putaran = 60 / 7200 detik.", expr: "berpikir" },
        },
        {
          title: "SSD tidak punya bagian bergerak",
          body: [
            "**SSD** menyimpan data di chip memori flash. Tidak ada platter atau arm, jadi tidak ada seek time, dan aksesnya jauh lebih cepat serta senyap.",
            "Kekurangannya: harga per GB lebih mahal, dan tiap sel flash punya batas jumlah penulisan. Kontroler SSD membagi penulisan secara merata (wear leveling) untuk memperpanjang umurnya.",
          ],
        },
        {
          title: "DAS, NAS, dan SAN",
          body: [
            "**DAS (Direct Attached Storage)**: penyimpanan yang terpasang langsung ke satu komputer, misalnya hard disk internal atau eksternal USB.",
            "**NAS (Network Attached Storage)**: perangkat penyimpanan di jaringan yang berbagi **berkas** lewat protokol seperti SMB atau NFS. **SAN (Storage Area Network)**: jaringan khusus yang menyajikan penyimpanan sebagai **blok** mentah ke server.",
          ],
          table: {
            headers: ["", "DAS", "NAS", "SAN"],
            rows: [
              ["Terhubung lewat", "Kabel langsung", "Jaringan biasa (LAN)", "Jaringan khusus"],
              ["Dilihat sebagai", "Disk lokal", "Folder bersama", "Disk (blok) mentah"],
              ["Dipakai oleh", "Satu komputer", "Banyak pengguna", "Banyak server"],
            ],
          },
        },
        {
          title: "Perkembangan teknologi",
          body: [
            "Dari hard disk (HDD) ke SSD berantarmuka SATA, lalu **NVMe** lewat jalur PCIe yang lebih lebar dan cepat. Dalam skala besar, penyimpanan juga bergeser ke penyimpanan awan (cloud) yang diakses lewat jaringan.",
          ],
        },
      ],
      questions: [
        mcq("penyimpanan-1-q1", "Waktu yang dibutuhkan arm untuk berpindah ke silinder yang benar disebut ...", ["Rotational latency", "Transfer time", "Seek time", "Boot time"], 2,
          "Seek time adalah waktu menggerakkan arm. Biasanya bagian terbesar dari waktu akses.",
          "Seek berarti mencari.", "Terkait gerakan arm, bukan putaran piringan."),
        calc("penyimpanan-1-q2", "Berapa rata-rata rotational latency hard disk 7200 RPM, dalam milidetik? (setengah putaran)", { kind: "const", value: 4.17 },
          "Satu putaran = 60 / 7200 detik = 8,33 ms. Rata-rata setengah putaran = {ans} ms.",
          "Hitung lama satu putaran, lalu bagi dua.", "60 detik dibagi 7200 putaran, dikali 1000 untuk milidetik.", { unit: "ms", decimals: 2 }),
        tf("penyimpanan-1-q3", "SSD tidak memiliki seek time karena tidak ada arm yang bergerak.", true,
          "SSD memakai memori flash, sehingga data bisa dibaca dari lokasi mana pun tanpa menggeser bagian mekanik.",
          "Apa yang digeser pada hard disk saat seek?", "SSD tidak punya bagian bergerak."),
        match("penyimpanan-1-q4", "Cocokkan jenis penyimpanan dengan ciri utamanya.",
          [["DAS", "Terpasang langsung ke satu komputer"], ["NAS", "Berbagi berkas lewat jaringan"], ["SAN", "Menyajikan blok mentah lewat jaringan khusus"]],
          "NAS bekerja di level berkas, SAN di level blok.",
          "Satu tidak memakai jaringan sama sekali.", "NAS adalah folder bersama di jaringan."),
        mcq("penyimpanan-1-q5", "Apa yang dimaksud silinder pada hard disk?", ["Satu lingkaran di satu permukaan", "Kumpulan track yang sama di semua platter pada satu posisi arm", "Satu sektor", "Seluruh disk"], 1,
          "Karena semua head bergerak bersama, track di posisi yang sama pada semua permukaan membentuk silinder.",
          "Bayangkan tumpukan track yang sejajar.", "Track yang sejajar vertikal pada semua platter."),
        mcq("penyimpanan-1-q6", "Perangkat penyimpanan di jaringan yang membagikan folder ke banyak pengguna biasanya disebut ...", ["DAS", "NAS", "RAM", "Cache"], 1,
          "NAS cocok untuk berbagi berkas di jaringan kantor atau rumah.",
          "Network Attached ...", "Tiga huruf, diawali N."),
      ],
    }),

    lesson({
      id: "penyimpanan-2",
      title: "Disk scheduling",
      blurb: "Mengurutkan permintaan agar arm tidak bolak-balik.",
      kind: "materi",
      cards: [
        {
          title: "Mengapa permintaan perlu diurutkan",
          body: [
            "Banyak proses mengirim permintaan baca atau tulis ke silinder berbeda. Jika dilayani sesuai urutan datang, arm bisa bolak-balik jauh.",
            "Tujuan **disk scheduling** adalah mengurangi total jarak tempuh arm (total seek), sehingga throughput naik.",
          ],
        },
        {
          title: "FCFS dan SSTF",
          body: [
            "**FCFS**: layani sesuai urutan datang. Adil, tapi total seek besar.",
            "**SSTF (Shortest Seek Time First)**: selalu pilih permintaan terdekat dari posisi head sekarang. Total seek jauh lebih kecil, tapi permintaan yang jauh bisa kelaparan.",
          ],
          terms: ["FCFS", "SSTF"],
        },
        {
          title: "SCAN dan C-SCAN",
          body: [
            "**SCAN** (algoritma lift): head bergerak ke satu arah sambil melayani permintaan, sampai ujung disk, lalu berbalik arah.",
            "**C-SCAN**: head melayani ke satu arah saja. Setelah sampai ujung, ia langsung melompat balik ke ujung lain tanpa melayani apa pun, lalu mulai menyapu lagi. Waktu tunggu jadi lebih merata.",
          ],
          kernel: { text: "Pada C-SCAN, lompatan balik bisa dihitung atau tidak dalam total seek. Soal biasanya menyebutnya.", expr: "berpikir" },
        },
        {
          title: "Soal klasik",
          body: [
            "Antrian permintaan: 98, 183, 37, 122, 14, 124, 65, 67. Head awal di silinder 53, dengan silinder 0 sampai 199.",
            "Di simulasi, jalankan keempat algoritma pada data ini dan lihat total seek masing-masing.",
          ],
          sim: { id: "disk", tab: "sched" },
          kernel: { text: "Jalankan satu per satu. Lihat grafik gerak head dan total seeknya.", expr: "menunjuk" },
        },
        {
          title: "Memilih algoritma",
          body: [
            "Pada beban berat, SCAN dan C-SCAN dipilih karena tidak ada permintaan yang menunggu tanpa batas. Pada beban ringan, FCFS sudah cukup.",
            "Perlu dicatat: pada SSD, penjadwalan seperti ini tidak lagi penting karena tidak ada seek.",
          ],
        },
      ],
      questions: [
        calc("penyimpanan-2-q1", "Antrian 98, 183, 37, 122, 14, 124, 65, 67 dan head awal di silinder 53. Berapa total seek dengan FCFS?", { kind: "disk", algo: "FCFS", head: 53, reqs: REQS, maxC: 199 },
          "Jaraknya berturut-turut 45, 85, 146, 85, 108, 110, 59, 2, total {ans}.",
          "Jumlahkan selisih absolut antar permintaan berurutan, mulai dari 53.", "53 ke 98 = 45, 98 ke 183 = 85, dan seterusnya.", { unit: "silinder" }),
        calc("penyimpanan-2-q2", "Data yang sama. Berapa total seek dengan SSTF?", { kind: "disk", algo: "SSTF", head: 53, reqs: REQS, maxC: 199 },
          "Urutan 65, 67, 37, 14, 98, 122, 124, 183 menghasilkan total {ans}.",
          "Dari 53, pilih yang terdekat: 65 (jarak 12).", "Lanjut ke 67, lalu 37, lalu 14.", { unit: "silinder" }),
        calc("penyimpanan-2-q3", "Data yang sama. Head awal bergerak ke arah silinder 0 (SCAN). Berapa total seek? (Head menyentuh silinder 0 sebelum berbalik.)", { kind: "disk", algo: "SCAN", head: 53, reqs: REQS, maxC: 199, dir: "down" },
          "Dari 53 ke 0 = 53, lalu dari 0 ke 183 = 183. Totalnya {ans}.",
          "Head harus sampai silinder 0 dulu.", "53 + 183.", { unit: "silinder" }),
        calc("penyimpanan-2-q4", "Data yang sama. C-SCAN bergerak ke arah silinder 199, lompatan balik dari 199 ke 0 ikut dihitung. Berapa total seek?", { kind: "disk", algo: "CSCAN", head: 53, reqs: REQS, maxC: 199, dir: "up", countJump: true },
          "53 ke 199 = 146, lompat 199 ke 0 = 199, lalu 0 ke 37 = 37. Total {ans}.",
          "Head melayani ke atas sampai ujung dulu.", "Setelah lompat, layani 14 dan 37 dari bawah.", { unit: "silinder" }),
        mcq("penyimpanan-2-q5", "Kelemahan SSTF dibanding SCAN adalah ...", ["Total seek lebih besar", "Permintaan yang jauh bisa kelaparan", "Tidak bisa dipakai di hard disk", "Butuh dua head"], 1,
          "SSTF terus memilih yang terdekat, sehingga permintaan di silinder yang jauh bisa tertunda lama jika permintaan dekat terus berdatangan.",
          "Mirip masalah SJF pada penjadwalan CPU.", "Starvation."),
        match("penyimpanan-2-q6", "Cocokkan algoritma disk dengan caranya.",
          [["FCFS", "Sesuai urutan datang"], ["SSTF", "Selalu ke permintaan terdekat"], ["SCAN", "Menyapu bolak-balik seperti lift"], ["C-SCAN", "Menyapu satu arah lalu melompat balik"]],
          "Keempat algoritma menukar kesederhanaan, total seek, dan keadilan dengan cara berbeda.",
          "SCAN dan C-SCAN sama-sama menyapu.", "C-SCAN hanya melayani saat satu arah."),
      ],
    }),

    lesson({
      id: "penyimpanan-3",
      title: "RAID",
      blurb: "Menggabungkan banyak disk untuk kecepatan dan ketahanan.",
      kind: "materi",
      cards: [
        {
          title: "Apa itu RAID?",
          body: [
            "**RAID (Redundant Array of Independent Disks)** menggabungkan beberapa disk menjadi satu unit logis. Tujuannya meningkatkan **kecepatan**, **keandalan**, atau keduanya.",
            "Dua teknik dasarnya: **striping** (membagi data ke banyak disk supaya dibaca paralel) dan **redundansi** (menyimpan salinan atau parity supaya data bertahan saat disk rusak).",
          ],
          terms: ["RAID", "striping", "parity"],
        },
        {
          title: "RAID 0 dan RAID 1",
          body: [
            "**RAID 0** hanya striping. Cepat dan seluruh kapasitas terpakai, tapi **tanpa redundansi**: satu disk mati berarti semua data rusak.",
            "**RAID 1** adalah mirroring: setiap blok ditulis ke dua disk. Aman selama satu disk masih hidup, tapi hanya **50% kapasitas** yang berguna.",
          ],
        },
        {
          title: "RAID 5: striping dengan parity",
          body: [
            "RAID 5 membagi data dan menyimpan **parity** yang letaknya berputar di semua disk. Parity adalah **XOR** dari blok data dalam satu baris.",
            "Jika satu disk mati, blok yang hilang dihitung dengan XOR dari blok lain di baris yang sama. Kapasitas berguna n - 1 dari n disk, dan array bertahan dari **satu** disk rusak.",
          ],
          code: "D1 = 0101\nD2 = 0011\nD3 = 1001\nP  = D1 xor D2 xor D3 = 1111\n\nD2 rusak: D2 = D1 xor D3 xor P = 0011",
          kernel: { text: "XOR punya sifat bagus: jika kamu tahu semua nilai kecuali satu, nilai yang hilang bisa dihitung dari hasil XOR-nya.", expr: "menunjuk" },
        },
        {
          title: "Matikan disknya",
          body: ["Pilih level RAID, lalu matikan satu disk, dan setelah itu dua disk. Lihat apa yang terjadi pada tiap level."],
          sim: { id: "disk", tab: "raid" },
          kernel: { text: "Coba matikan dua disk sekaligus di RAID 5. Satu parity hanya cukup untuk satu kegagalan.", expr: "menunjuk" },
        },
        {
          title: "Ringkasan dan satu catatan penting",
          body: [
            "Ada juga **RAID 10** (mirror yang di-stripe), yang menggabungkan kecepatan RAID 0 dengan keamanan RAID 1.",
            "RAID bukan pengganti **backup**. Ia melindungi dari kerusakan disk, tapi tidak dari berkas yang terhapus tak sengaja, virus, atau kebakaran.",
          ],
          table: {
            headers: ["Level", "Teknik", "Kapasitas berguna", "Toleransi disk rusak"],
            rows: [["RAID 0", "Striping", "100%", "0 disk"], ["RAID 1", "Mirroring", "50%", "1 disk"], ["RAID 5", "Striping + parity", "(n-1) / n", "1 disk"]],
          },
        },
      ],
      questions: [
        mcq("penyimpanan-3-q1", "Pada RAID 0, apa yang terjadi jika satu disk rusak?", ["Data tetap aman", "Seluruh data dalam array rusak", "Data pulih otomatis dari parity", "Hanya setengah data hilang"], 1,
          "RAID 0 tidak punya redundansi, dan data tersebar di semua disk, sehingga satu disk mati merusak semuanya.",
          "Apakah ada salinan atau parity?", "RAID 0 hanya striping."),
        calc("penyimpanan-3-q2", "Empat disk masing-masing 1 TB dalam RAID 5. Berapa TB kapasitas yang bisa dipakai untuk data?", { kind: "const", value: 3 },
          "RAID 5 memakai kapasitas satu disk untuk parity, jadi (4 - 1) x 1 = {ans} TB.",
          "Satu disk setara dipakai untuk parity.", "(n - 1) x ukuran disk.", { unit: "TB" }),
        calc("penyimpanan-3-q3", "Dua disk masing-masing 2 TB dalam RAID 1. Berapa TB kapasitas yang bisa dipakai?", { kind: "const", value: 2 },
          "Mirroring menyimpan salinan penuh, jadi kapasitas efektif sama dengan satu disk: {ans} TB.",
          "Disk kedua hanya salinan.", "Hanya satu disk yang menyimpan data unik.", { unit: "TB" }),
        short("penyimpanan-3-q4", "RAID 5 dengan D1 = 0101, D2 = 0011, D3 = 1001, dan P = 1111. Jika D2 rusak, berapa isi D2? (empat digit biner)", ["0011"],
          "D2 = D1 xor D3 xor P = 0101 xor 1001 xor 1111 = 0011.",
          "XOR-kan semua yang masih hidup, termasuk parity.", "0101 xor 1001 = 1100, lalu xor 1111.", { placeholder: "empat digit biner" }),
        match("penyimpanan-3-q5", "Cocokkan level RAID dengan cirinya.",
          [["RAID 0", "Striping tanpa redundansi"], ["RAID 1", "Mirroring"], ["RAID 5", "Striping dengan parity terdistribusi"]],
          "Tiga level dasar ini menukar kecepatan, kapasitas, dan keamanan dengan cara berbeda.",
          "Satu level tidak melindungi dari kerusakan disk.", "Parity hanya ada di satu level ini."),
        tf("penyimpanan-3-q6", "RAID menggantikan kebutuhan backup.", false,
          "RAID melindungi dari kerusakan disk, tapi berkas yang terhapus, terinfeksi virus, atau hilang karena bencana tetap hilang di semua disk.",
          "Apakah RAID melindungi dari menghapus berkas secara tidak sengaja?", "Penghapusan terjadi di semua salinan sekaligus."),
      ],
    }),
  ],
};
