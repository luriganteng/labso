import { calc, fk, lesson, mcq, match, order, pr, short, tf } from "../build";
import type { Unit } from "../types";

export const proses: Unit = {
  id: "proses",
  title: "Proses",
  blurb: "Dari program di disk sampai fork(): bagaimana OS menjalankan banyak pekerjaan.",
  cpmk: "CPMK-4",
  minggu: "Minggu 5-6",
  accent: 1,
  lessons: [
    lesson({
      id: "proses-1",
      title: "Program dan proses",
      blurb: "Apa bedanya, dan apa saja yang disimpan OS untuk tiap proses.",
      kind: "materi",
      cards: [
        {
          title: "Program dan proses itu beda",
          body: [
            "**Program** adalah berkas pasif di disk: kumpulan instruksi yang belum dijalankan.",
            "**Proses** adalah program yang sedang dieksekusi. Ia punya program counter, nilai register, memori, dan sumber daya seperti berkas yang terbuka.",
            "Satu program bisa menjadi beberapa proses sekaligus, misalnya tiga jendela terminal yang berjalan bersamaan.",
          ],
          analogy: "Program itu resep di buku. Proses itu aktivitas memasaknya: ada kompor yang menyala, bahan yang setengah dipotong, dan langkah yang sedang dikerjakan.",
          terms: ["program", "proses", "program counter"],
          kernel: { text: "Resep bisa dipakai banyak koki sekaligus. Begitu juga satu program bisa jadi banyak proses.", expr: "menunjuk" },
        },
        {
          title: "Isi memori sebuah proses",
          body: [
            "Ruang memori sebuah proses dibagi menjadi empat bagian. Letaknya dari alamat rendah ke tinggi: text, data, heap, lalu stack.",
            "Heap tumbuh ke arah alamat yang lebih tinggi saat program meminta memori dinamis. Stack tumbuh ke arah alamat yang lebih rendah setiap ada pemanggilan fungsi.",
          ],
          table: {
            headers: ["Bagian", "Isi", "Ukurannya"],
            rows: [
              ["Text", "Kode program (instruksi mesin)", "Tetap"],
              ["Data", "Variabel global dan statis", "Tetap"],
              ["Heap", "Memori hasil malloc() atau new", "Berubah saat berjalan"],
              ["Stack", "Variabel lokal, parameter, alamat kembali", "Naik turun tiap pemanggilan fungsi"],
            ],
          },
          terms: ["text", "data", "heap", "stack"],
        },
        {
          title: "PCB: kartu identitas proses",
          body: [
            "OS mencatat semua tentang sebuah proses dalam struktur data bernama **Process Control Block (PCB)**. Setiap proses punya satu PCB.",
            "Isinya antara lain: PID, state proses, program counter, nilai register CPU, informasi penjadwalan (misalnya prioritas), informasi memori (tabel halaman), dan daftar berkas yang terbuka.",
          ],
          analogy: "PCB itu seperti kartu pasien di rumah sakit: siapa pasiennya, kondisinya sekarang, dan catatan apa yang harus dilanjutkan.",
          terms: ["PCB", "PID"],
        },
        {
          title: "Context switch",
          body: [
            "Saat CPU pindah dari proses A ke proses B, kernel **menyimpan** keadaan A ke PCB A, lalu **memuat** keadaan B dari PCB B. Peristiwa ini disebut context switch.",
            "Selama context switch tidak ada pekerjaan berguna untuk proses pengguna. Itu murni biaya (overhead), jadi OS berusaha tidak melakukannya terlalu sering.",
          ],
          kernel: { text: "Ingat ini. Nanti di Round Robin, quantum yang terlalu kecil membuat context switch kebanyakan.", expr: "berpikir" },
        },
        {
          title: "Banyak proses, satu CPU",
          body: [
            "Pada satu inti CPU, hanya satu proses yang benar-benar berjalan pada satu saat. Yang lain menunggu.",
            "Dengan berpindah sangat cepat (puluhan sampai ratusan kali per detik), OS menciptakan ilusi bahwa semua proses berjalan bersamaan. Teknik ini disebut **time sharing**.",
          ],
          terms: ["multiprogramming", "time sharing"],
        },
      ],
      questions: [
        mcq("proses-1-q1", "Apa beda utama program dan proses?", ["Program lebih cepat dari proses", "Proses adalah program yang sedang dieksekusi", "Program selalu berada di RAM", "Proses hanya ada di Linux"], 1,
          "Program adalah berkas pasif di disk. Proses lahir ketika program itu dijalankan dan punya state, memori, dan sumber daya sendiri.",
          "Pikirkan resep dan aktivitas memasak.", "Satu di antaranya pasif, satunya sedang berjalan."),
        tf("proses-1-q2", "Variabel lokal sebuah fungsi disimpan di heap.", false,
          "Variabel lokal disimpan di stack. Heap dipakai untuk memori yang diminta saat program berjalan, misalnya lewat malloc().",
          "Ingat bagian mana yang naik turun setiap fungsi dipanggil.", "Stack menyimpan variabel lokal, parameter, dan alamat kembali."),
        match("proses-1-q3", "Cocokkan bagian memori dengan isinya.",
          [["Text", "Kode program"], ["Data", "Variabel global"], ["Heap", "Memori hasil malloc()"], ["Stack", "Variabel lokal dan alamat kembali"]],
          "Text berisi instruksi, data berisi variabel global, heap untuk alokasi dinamis, dan stack untuk pemanggilan fungsi.",
          "Dua bagian ukurannya tetap, dua lagi berubah saat berjalan.", "Heap berkaitan dengan malloc(), stack dengan pemanggilan fungsi."),
        mcq("proses-1-q4", "Struktur data apa yang dipakai kernel untuk menyimpan informasi sebuah proses, dan dimuat ulang saat context switch?", ["Page table", "Process Control Block", "File descriptor", "Interrupt vector"], 1,
          "PCB menyimpan PID, state, program counter, register, dan informasi lain yang dibutuhkan untuk melanjutkan proses.",
          "Namanya mengandung kata Control.", "Singkatannya PCB."),
        short("proses-1-q5", "Singkatan PCB berasal dari ... (tiga kata dalam bahasa Inggris).", ["process control block"],
          "PCB adalah Process Control Block.", "Huruf P-nya dari kata process.", "Process Control ...", { placeholder: "ketik jawabanmu" }),
        mcq("proses-1-q6", "Mengapa context switch disebut overhead?", ["Karena memakai banyak memori", "Karena selama itu tidak ada pekerjaan berguna untuk proses pengguna", "Karena membuat proses baru", "Karena hanya terjadi saat komputer mati"], 1,
          "Waktu yang dipakai menyimpan dan memuat state tidak menghasilkan kemajuan bagi proses mana pun.",
          "Apa yang dikerjakan CPU saat context switch?", "Hanya menyimpan dan memuat state, bukan menjalankan program."),
      ],
    }),

    lesson({
      id: "proses-2",
      title: "State proses",
      blurb: "Lima state dan peristiwa yang memindahkan proses di antaranya.",
      kind: "materi",
      cards: [
        {
          title: "Lima state proses",
          body: ["Selama hidupnya, sebuah proses berada di salah satu dari lima state."],
          table: {
            headers: ["State", "Artinya"],
            rows: [
              ["New", "Proses sedang dibuat"],
              ["Ready", "Siap berjalan, menunggu jatah CPU"],
              ["Running", "Instruksinya sedang dieksekusi CPU"],
              ["Waiting", "Menunggu suatu peristiwa, misalnya I/O selesai"],
              ["Terminated", "Sudah selesai"],
            ],
          },
          terms: ["New", "Ready", "Running", "Waiting", "Terminated"],
        },
        {
          title: "Peristiwa yang memindahkan state",
          body: [
            "**Admitted**: New menjadi Ready. **Dispatch**: scheduler memilih proses, Ready menjadi Running.",
            "**Interrupt**: jatah waktu habis atau ada proses lain yang menyela, Running kembali ke Ready. **I/O atau event wait**: Running menjadi Waiting.",
            "**I/O atau event completion**: Waiting menjadi Ready. **Exit**: Running menjadi Terminated.",
          ],
          kernel: { text: "Perhatikan: dari Waiting hanya ada satu jalan keluar, yaitu ke Ready.", expr: "menunjuk" },
        },
        {
          title: "Coba sendiri",
          body: ["Jalankan satu proses dari New sampai Terminated. Pilih sendiri event-nya di setiap langkah."],
          sim: { id: "fork", tab: "state" },
          kernel: { text: "Coba bawa proses ke Waiting, lalu lihat ke mana ia bisa pergi.", expr: "menunjuk" },
        },
        {
          title: "Ready dan Waiting itu beda",
          body: [
            "Proses **Ready** sebenarnya siap, tapi CPU sedang dipakai proses lain. Ia menunggu giliran.",
            "Proses **Waiting** tidak siap: ia butuh sesuatu dulu, seperti data dari disk. Memberinya CPU percuma karena ia tidak bisa maju.",
          ],
          analogy: "Ready itu pembeli yang sudah di depan kasir dan tinggal menunggu antrean. Waiting itu pembeli yang menunggu barangnya diambil dari gudang.",
        },
        {
          title: "Siapa yang memilih proses Running?",
          body: [
            "Yang memilih adalah **scheduler** (penjadwal CPU). Yang benar-benar memasang proses ke CPU adalah **dispatcher**.",
            "Pada satu inti CPU, maksimal ada satu proses Running. Jumlah proses Ready dan Waiting boleh banyak.",
          ],
        },
      ],
      questions: [
        mcq("proses-2-q1", "Sebuah proses meminta data dari disk. State-nya berubah menjadi apa?", ["Ready", "Terminated", "Waiting", "New"], 2,
          "Proses harus menunggu I/O selesai, jadi ia pindah ke Waiting dan CPU bisa dipakai proses lain.",
          "Apakah proses bisa maju tanpa data itu?", "Ia menunggu peristiwa I/O."),
        mcq("proses-2-q2", "Setelah I/O selesai, proses yang tadinya Waiting berpindah ke state apa?", ["Running", "Ready", "New", "Terminated"], 1,
          "Proses masuk lagi ke antrean Ready. Scheduler yang menentukan kapan ia menjadi Running.",
          "CPU mungkin sedang dipakai proses lain.", "Ia harus antre dulu."),
        tf("proses-2-q3", "Proses Waiting bisa langsung menjadi Running begitu peristiwa yang ditunggunya selesai.", false,
          "Ia harus melewati Ready dulu. Hanya scheduler yang bisa memindahkan proses dari Ready ke Running.",
          "Lihat diagram: ada panah dari Waiting ke Running?", "Jalurnya Waiting, Ready, lalu Running."),
        match("proses-2-q4", "Cocokkan state dengan keadaannya.",
          [["New", "Sedang dibuat"], ["Ready", "Menunggu jatah CPU"], ["Running", "Instruksi sedang dieksekusi"], ["Waiting", "Menunggu I/O atau event"]],
          "Ready menunggu CPU, Waiting menunggu peristiwa. Keduanya tidak sedang berjalan, tapi penyebabnya berbeda.",
          "Bedakan menunggu CPU dan menunggu peristiwa.", "Running adalah satu-satunya yang sedang memakai CPU."),
        order("proses-2-q5", "Urutkan state untuk proses yang menjalankan satu operasi I/O lalu selesai.",
          ["New", "Ready", "Running", "Waiting", "Ready (setelah I/O)", "Running (lanjut)", "Terminated"],
          "Setelah I/O selesai, proses kembali ke Ready dulu, baru Running lagi sampai selesai.",
          "Ready muncul dua kali: sebelum dan sesudah I/O.", "Setelah Waiting, proses kembali ke Ready."),
        mcq("proses-2-q6", "Pada CPU dengan satu inti, berapa proses yang bisa berstatus Running pada satu saat?", ["Satu", "Dua", "Sebanyak proses Ready", "Tidak terbatas"], 0,
          "Satu inti hanya mengeksekusi satu aliran instruksi pada satu saat.",
          "Hitung jumlah inti.", "Satu inti, satu proses."),
      ],
    }),

    lesson({
      id: "proses-3",
      title: "fork() dan membuat proses",
      blurb: "Bagaimana sebuah proses melahirkan proses lain.",
      kind: "materi",
      cards: [
        {
          title: "Proses membuat proses",
          body: [
            "Proses yang membuat proses lain disebut **induk (parent)**, yang dibuat disebut **anak (child)**. Anak bisa membuat anak lagi, sehingga terbentuk **pohon proses**.",
            "Setiap proses punya **PID** (nomor identitas) dan **PPID** (PID induknya). Di Linux modern, proses pertama adalah PID 1 (misalnya systemd), leluhur dari semua proses lain.",
          ],
          terms: ["parent", "child", "PID", "PPID"],
        },
        {
          title: "fork(): menggandakan proses",
          body: [
            "Panggilan sistem `fork()` membuat anak yang merupakan **salinan** induknya: kode, data, dan posisi eksekusi yang sama. Setelah fork(), kedua proses melanjutkan dari baris yang sama.",
            "Yang membedakan hanya nilai kembaliannya: **0 di anak**, **PID anak di induk**, dan **-1** jika gagal.",
          ],
          code: "pid_t pid = fork();\nif (pid == 0) {\n    /* hanya dijalankan anak */\n} else if (pid > 0) {\n    /* hanya dijalankan induk */\n}",
          kernel: { text: "Setelah fork(), ada dua proses yang menjalankan baris berikutnya. Itu kunci menghitung soal fork().", expr: "menunjuk" },
        },
        {
          title: "exec, wait, dan exit",
          body: [
            "`exec()` **mengganti** program yang sedang berjalan dengan program lain. Ia tidak membuat proses baru. Biasanya dipanggil anak setelah fork().",
            "`wait()` membuat induk menunggu anaknya selesai. `exit()` mengakhiri proses dan mengembalikan kode status ke induk.",
            "Jika anak selesai tapi induk belum memanggil wait(), anak menjadi **zombie**: sudah mati tapi catatannya masih tersimpan.",
          ],
          terms: ["exec", "wait", "exit", "zombie"],
        },
        {
          title: "Bangun pohonnya sendiri",
          body: ["Klik sebuah proses lalu tekan fork(). Coba fork() dari anak, dan lihat pohonnya tumbuh."],
          sim: { id: "fork", tab: "tree" },
          kernel: { text: "Coba fork() dua kali dari proses yang sama, lalu dari anaknya. Hitung berapa totalnya.", expr: "menunjuk" },
        },
        {
          title: "Menghitung jumlah proses",
          body: [
            "Jika fork() dipanggil berurutan sebanyak n kali tanpa kondisi, jumlah proses menjadi **2 pangkat n**, karena setiap fork() melipatgandakan semua proses yang ada.",
            "Jika fork() berada di dalam `if` yang hanya dijalankan anak, hanya anak yang melipatgandakan diri. Gambar pohonnya, jangan hanya mengira-ngira.",
          ],
        },
      ],
      questions: [
        mcq("proses-3-q1", "Di proses mana fork() mengembalikan nilai 0?", ["Di proses induk", "Di proses anak", "Di kedua proses", "Di proses init"], 1,
          "Anak menerima 0, induk menerima PID anak. Itu cara program membedakan peran keduanya.",
          "Nilai 0 bukan PID yang valid untuk anak.", "Anak menerima 0."),
        calc("proses-3-q2", "Berapa jumlah proses (termasuk proses awal) setelah kode ini selesai?", { kind: "forkcount", prog: [fk(1), fk(2)] },
          "Dua fork() berurutan melipatgandakan jumlah proses dua kali: 2 x 2 = {ans}.",
          "Setiap fork() menggandakan semua proses yang ada.", "Satu proses menjadi 2, lalu menjadi 4.", { code: "fork();\nfork();", unit: "proses" }),
        tf("proses-3-q3", "exec() membuat proses baru dengan PID baru.", false,
          "exec() mengganti isi proses yang sedang berjalan dengan program lain. PID-nya tetap sama.",
          "Kata kuncinya mengganti, bukan membuat.", "Yang membuat proses baru adalah fork()."),
        order("proses-3-q4", "Urutkan siklus umum sebuah shell menjalankan perintah.",
          ["Induk memanggil fork()", "Anak memanggil exec() untuk memuat program baru", "Anak menjalankan program lalu exit()", "Induk yang menunggu lewat wait() dilanjutkan"],
          "Pola fork, exec, wait inilah yang dipakai shell setiap kali kamu menjalankan perintah.",
          "Proses harus ada dulu sebelum programnya diganti.", "Induk menunggu di wait() selama anak berjalan."),
        calc("proses-3-q5", "Berapa jumlah proses (termasuk proses awal) setelah kode ini selesai?", { kind: "forkcount", prog: [fk(1), fk(2, { fork: 1, as: "child" })] },
          "Induk hanya fork() sekali. Anaknya fork() sekali lagi, sehingga total {ans} proses.",
          "Siapa yang menjalankan baris di dalam if?", "Hanya anak dari fork() pertama.", { code: "if (fork() == 0) {\n    fork();\n}", unit: "proses" }),
        short("proses-3-q6", "Anak yang sudah selesai tetapi catatannya belum diambil induk lewat wait() disebut proses ...", ["zombie"],
          "Zombie sudah mati tapi masih memakai satu entri di tabel proses sampai induknya memanggil wait().",
          "Sudah mati tapi belum benar-benar hilang.", "Nama makhluk yang bangkit dari kubur.", { placeholder: "ketik jawabanmu" }),
      ],
    }),

    lesson({
      id: "proses-4",
      title: "Latihan fork()",
      blurb: "Hitung proses dan cetakan dari potongan kode, lalu cek lewat simulasi.",
      kind: "simulasi",
      cards: [
        {
          title: "Cara menghitung yang aman",
          body: [
            "Untuk setiap fork(), tanyakan dua hal: **proses mana saja yang menjalankannya**, dan **apa yang dijalankan anak setelahnya**.",
            "Gambar pohonnya mulai dari satu proses. Tambahkan anak setiap kali ada fork() yang dijalankan.",
          ],
          kernel: { text: "Jangan menghitung di kepala dulu. Gambar pohonnya, baris demi baris.", expr: "menunjuk" },
        },
        {
          title: "Tantangan di simulasi",
          body: ["Buka mode Tantangan, pilih program, tebak jumlah proses, lalu tekan Langkah untuk melihat pohonnya tumbuh."],
          sim: { id: "fork", tab: "tree" },
          kernel: { text: "Pilih mode Tantangan di sebelah kiri. Tebak dulu sebelum menekan Langkah.", expr: "berpikir" },
        },
        {
          title: "Cetakan dan jumlah proses itu beda",
          body: [
            "Jumlah `printf` yang dijalankan sama dengan jumlah proses yang **melewati baris printf itu**, bukan jumlah proses seluruhnya.",
            "Jika printf berada di dalam if yang hanya untuk anak, hitung hanya anak-anak yang melewatinya.",
          ],
        },
      ],
      questions: [
        calc("proses-4-q1", "Berapa kali \"Hi\" tercetak?", { kind: "forkprints", prog: [fk(1), fk(2), pr()] },
          "Ada 4 proses setelah dua fork(), dan semuanya menjalankan printf. Hasilnya {ans}.",
          "Berapa proses yang sampai ke baris printf?", "Dua fork() menghasilkan 4 proses.", { code: "fork();\nfork();\nprintf(\"Hi\");", unit: "kali" }),
        calc("proses-4-q2", "Berapa kali \"Anak\" tercetak?", { kind: "forkprints", prog: [fk(1), fk(2), pr({ fork: 2, as: "child" })] },
          "Setelah fork() pertama ada 2 proses. Masing-masing menjalankan fork() kedua, dan masing-masing melahirkan satu anak yang mencetak. Total {ans}.",
          "Berapa proses yang menjalankan fork() kedua?", "Dua proses, jadi ada dua anak dari fork() kedua.", { code: "fork();\nif (fork() == 0) {\n    printf(\"Anak\");\n}", unit: "kali" }),
        calc("proses-4-q3", "Berapa jumlah proses (termasuk proses awal)?", { kind: "forkcount", prog: [fk(1), fk(2, { fork: 1, as: "child" }), fk(3, { fork: 1, as: "child" })] },
          "Anak pertama memanggil fork() dua kali, dan anak barunya juga menjalankan baris kedua. Total {ans} proses.",
          "Anak dari fork() pertama menjalankan dua baris. Anak barunya juga menjalankan sisa baris.", "Gambar pohonnya: induk awal, lalu anak yang bercabang.", { code: "if (fork() == 0) {\n    fork();\n    fork();\n}", unit: "proses" }),
        calc("proses-4-q4", "Berapa jumlah proses (termasuk proses awal)?", { kind: "forkcount", prog: [fk(1), fk(2), fk(3), fk(4)] },
          "Empat fork() berurutan: 2^4 = {ans} proses.",
          "Pakai rumus pangkat dua.", "Setiap fork() menggandakan jumlah proses.", { code: "fork();\nfork();\nfork();\nfork();", unit: "proses" }),
        mcq("proses-4-q5", "Untuk n buah fork() berurutan tanpa kondisi, berapa total proses?", ["n", "2n", "2 pangkat n", "n kuadrat"], 2,
          "Setiap fork() menggandakan seluruh proses yang ada, jadi pertumbuhannya eksponensial: 2^n.",
          "Satu menjadi 2, 2 menjadi 4, 4 menjadi 8.", "Pertumbuhan yang menggandakan."),
        tf("proses-4-q6", "Jika fork() berada di dalam if (anak), proses induk tetap ikut menjalankan fork() itu.", false,
          "Kondisi if hanya benar untuk anak. Induk melewati blok itu.",
          "Ingat nilai kembalian fork() pada induk.", "Induk menerima PID anak, bukan 0."),
      ],
    }),
  ],
};
