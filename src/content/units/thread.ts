import { lesson, mcq, match, order, short, tf } from "../build";
import type { Unit } from "../types";

export const thread: Unit = {
  id: "thread",
  title: "Thread",
  blurb: "Unit eksekusi yang lebih ringan dari proses, dan masalah yang muncul saat berbagi data.",
  cpmk: "CPMK-5",
  minggu: "Minggu 7",
  accent: 2,
  lessons: [
    lesson({
      id: "thread-1",
      title: "Thread dan proses",
      blurb: "Apa yang dibagi dan apa yang dimiliki sendiri oleh tiap thread.",
      kind: "materi",
      cards: [
        {
          title: "Thread: unit eksekusi yang ringan",
          body: [
            "Satu proses bisa punya beberapa **thread**. Setiap thread punya ID, program counter, register, dan **stack** sendiri.",
            "Semua thread dalam satu proses **berbagi** kode, data global, heap, dan berkas yang terbuka.",
          ],
          analogy: "Proses itu satu dapur. Thread itu para koki di dapur yang sama: berbagi kompor dan bahan, tapi masing-masing punya talenan dan resep yang sedang dikerjakan.",
          terms: ["thread", "multithreading"],
        },
        {
          title: "Proses dibanding thread",
          body: ["Karena berbagi ruang alamat, thread lebih murah dibuat dan dipindah, tapi tidak terisolasi satu sama lain."],
          table: {
            headers: ["", "Proses", "Thread"],
            rows: [
              ["Memori", "Ruang alamat sendiri", "Berbagi ruang alamat proses"],
              ["Biaya membuat", "Lebih mahal", "Lebih murah"],
              ["Context switch", "Lebih mahal", "Lebih murah"],
              ["Komunikasi", "Perlu IPC (pipe, socket, shared memory)", "Langsung lewat variabel bersama"],
              ["Isolasi", "Satu proses crash, yang lain aman", "Thread crash bisa menjatuhkan seluruh proses"],
            ],
          },
        },
        {
          title: "Kenapa pakai thread?",
          body: [
            "**Responsif**: aplikasi tetap bisa menerima klik saat satu thread mengerjakan tugas berat.",
            "**Berbagi sumber daya**: tidak perlu menyalin data antar proses. **Ekonomis**: membuat thread lebih murah. **Skalabel**: thread bisa berjalan paralel di banyak inti CPU.",
          ],
          kernel: { text: "Contoh nyata: browser memuat gambar di satu thread sementara kamu tetap bisa scroll di thread lain.", expr: "menunjuk" },
        },
        {
          title: "Contoh: web server",
          body: [
            "Web server yang melayani satu permintaan per proses harus membuat proses baru untuk tiap pengunjung. Itu mahal.",
            "Dengan thread, satu proses server cukup membuat thread baru (atau memakai thread pool) untuk tiap permintaan, dan semuanya berbagi cache dan koneksi database.",
          ],
        },
        {
          title: "Konkurensi dan paralelisme",
          body: [
            "**Konkurensi**: beberapa tugas sama-sama maju secara bergantian. Bisa terjadi di satu inti.",
            "**Paralelisme**: beberapa tugas benar-benar berjalan pada saat yang sama, butuh lebih dari satu inti. Paralelisme selalu konkuren, tapi konkurensi belum tentu paralel.",
          ],
          terms: ["konkurensi", "paralelisme"],
        },
        {
          title: "Coba bagi tugas ke beberapa core",
          body: ["Ubah jumlah core dan durasi tugas. Perhatikan bahwa speedup tidak selalu sebesar jumlah core."],
          sim: { id: "thread", tab: "par" },
        },
      ],
      questions: [
        mcq("thread-1-q1", "Apa yang dibagi oleh semua thread dalam satu proses?", ["Stack", "Program counter", "Kode, data global, dan heap", "Nilai register"], 2,
          "Stack, program counter, dan register dimiliki tiap thread. Kode, data global, heap, dan berkas terbuka dibagi.",
          "Yang dimiliki sendiri adalah yang berkaitan dengan alur eksekusi.", "Stack dan register itu milik pribadi."),
        tf("thread-1-q2", "Setiap thread punya stack sendiri.", true,
          "Stack menyimpan variabel lokal dan alamat kembali, yang berbeda untuk tiap alur eksekusi.",
          "Pikirkan variabel lokal dua thread yang memanggil fungsi sama.", "Keduanya perlu tempat sendiri untuk variabel lokal."),
        mcq("thread-1-q3", "Kenapa context switch antar thread dalam satu proses lebih murah daripada antar proses?", ["Thread tidak punya register", "Tidak perlu mengganti ruang alamat memori", "Thread tidak memakai CPU", "Thread selalu berjalan paralel"], 1,
          "Thread satu proses memakai ruang alamat yang sama, jadi tidak perlu mengganti tabel halaman dan memuat ulang cache memori.",
          "Apa yang sama bagi thread satu proses tapi berbeda bagi dua proses?", "Ruang alamat memori."),
        match("thread-1-q4", "Cocokkan istilah dengan artinya.",
          [["Konkurensi", "Beberapa tugas maju bergantian"], ["Paralelisme", "Beberapa tugas berjalan bersamaan di banyak inti"], ["Thread", "Alur eksekusi dalam sebuah proses"], ["Proses", "Program yang sedang berjalan dengan ruang alamat sendiri"]],
          "Konkurensi bisa terjadi di satu inti, paralelisme butuh banyak inti.",
          "Salah satunya butuh lebih dari satu inti CPU.", "Paralelisme berarti benar-benar bersamaan."),
        mcq("thread-1-q5", "Apa manfaat multithreading pada aplikasi dengan antarmuka grafis?", ["Memori yang dipakai selalu lebih kecil", "Antarmuka tetap responsif saat ada tugas berat di thread lain", "Tidak perlu sistem operasi", "Program otomatis menjadi lebih aman"], 1,
          "Tugas berat dikerjakan di thread terpisah supaya thread antarmuka tetap bisa merespons klik dan ketikan.",
          "Bayangkan tombol yang tidak merespons saat memproses sesuatu.", "Satu thread untuk tampilan, satu untuk pekerjaan berat."),
        tf("thread-1-q6", "Jika satu thread mengalami kesalahan fatal seperti segmentation fault, seluruh proses bisa ikut berhenti.", true,
          "Thread berbagi ruang alamat, jadi kerusakan memori oleh satu thread bisa memengaruhi semuanya.",
          "Apakah thread terisolasi satu sama lain?", "Mereka berbagi memori yang sama."),
      ],
    }),

    lesson({
      id: "thread-2",
      title: "User thread dan kernel thread",
      blurb: "Siapa yang mengelola thread, dan bagaimana ia dipetakan ke CPU.",
      kind: "materi",
      cards: [
        {
          title: "Dua tempat thread dikelola",
          body: [
            "**User-level thread** dikelola oleh library di user space. Kernel tidak tahu thread itu ada, ia hanya melihat satu proses.",
            "**Kernel-level thread** dikelola langsung oleh sistem operasi. Kernel menjadwalkan tiap thread seperti menjadwalkan proses.",
          ],
          terms: ["user space", "kernel space", "user thread", "kernel thread"],
        },
        {
          title: "Kelebihan dan kekurangan",
          body: ["Masing-masing punya sisi kuat dan lemah."],
          table: {
            headers: ["", "User thread", "Kernel thread"],
            rows: [
              ["Biaya buat dan pindah", "Murah, tanpa system call", "Lebih mahal, lewat kernel"],
              ["Memakai banyak inti", "Tidak, kernel hanya melihat satu proses", "Ya, kernel bisa menjadwalkan ke inti berbeda"],
              ["Satu thread blocking", "Seluruh proses ikut terblokir", "Thread lain tetap bisa berjalan"],
              ["Portabilitas", "Tinggi, cukup library", "Bergantung pada dukungan OS"],
            ],
          },
          kernel: { text: "Blocking system call pada user thread itu berbahaya: kernel mengira seluruh proses sedang menunggu.", expr: "berpikir" },
        },
        {
          title: "Model pemetaan",
          body: [
            "**Many-to-one**: banyak user thread dipetakan ke satu kernel thread. Murah, tapi tidak bisa paralel.",
            "**One-to-one**: tiap user thread punya satu kernel thread. Paralel dan tidak saling memblokir, tapi lebih mahal. Dipakai Linux dan Windows.",
            "**Many-to-many**: banyak user thread dibagi ke beberapa kernel thread. Fleksibel, tapi lebih rumit dibuat.",
          ],
        },
        {
          title: "Contoh di dunia nyata",
          body: [
            "Pthreads (POSIX) di Linux memakai model one-to-one. Thread platform di Java umumnya juga one-to-one.",
            "Goroutine di bahasa Go dibagi ke sejumlah thread OS, jadi mirip model many-to-many.",
          ],
        },
        {
          title: "Thread pool",
          body: [
            "Membuat thread baru untuk setiap tugas kecil tetap ada biayanya, dan jumlah thread yang tidak dibatasi bisa menghabiskan memori.",
            "**Thread pool** membuat sejumlah thread di awal dan memakainya berulang untuk tugas yang masuk. Tugas yang berlebih mengantre.",
          ],
        },
      ],
      questions: [
        mcq("thread-2-q1", "Thread yang dikelola oleh library di user space dan tidak diketahui kernel disebut ...", ["Kernel-level thread", "User-level thread", "Zombie thread", "Hardware thread"], 1,
          "Pada user-level thread, kernel hanya melihat satu proses.",
          "Lokasi pengelolanya ada di namanya.", "User space."),
        mcq("thread-2-q2", "Model pemetaan mana yang tidak dapat memanfaatkan banyak inti CPU?", ["One-to-one", "Many-to-many", "Many-to-one", "Semua model bisa"], 2,
          "Semua user thread berbagi satu kernel thread, jadi kernel hanya bisa menjadwalkannya ke satu inti.",
          "Berapa kernel thread yang tersedia?", "Hanya satu kernel thread."),
        tf("thread-2-q3", "Pada model one-to-one, satu thread yang terblokir tidak menghentikan thread lain dalam proses yang sama.", true,
          "Tiap thread punya kernel thread sendiri, jadi kernel masih bisa menjadwalkan thread lainnya.",
          "Kernel mengenal setiap thread secara terpisah.", "Yang terblokir hanya kernel thread miliknya."),
        match("thread-2-q4", "Cocokkan model dengan deskripsinya.",
          [["Many-to-one", "Banyak user thread, satu kernel thread"], ["One-to-one", "Setiap user thread punya kernel thread"], ["Many-to-many", "Banyak user thread dibagi ke beberapa kernel thread"]],
          "Namanya sudah menjelaskan perbandingan jumlah user thread dan kernel thread.",
          "Baca nama modelnya dari kiri ke kanan.", "Bagian kiri nama adalah jumlah user thread."),
        mcq("thread-2-q5", "Model apa yang dipakai Linux dan Windows?", ["Many-to-one", "One-to-one", "Tidak memakai thread", "Hanya user thread"], 1,
          "Kedua OS memakai kernel thread untuk tiap thread pengguna, yaitu one-to-one.",
          "Kedua OS mendukung paralelisme penuh.", "Satu user thread, satu kernel thread."),
        short("thread-2-q6", "Kumpulan thread yang dibuat di awal dan dipakai ulang untuk menangani banyak tugas disebut thread ...", ["pool"],
          "Thread pool menghemat biaya pembuatan thread dan membatasi jumlah thread yang berjalan.",
          "Seperti kolam renang berisi banyak thread yang siap dipakai.", "Thread ____.", { placeholder: "ketik jawabanmu" }),
      ],
    }),

    lesson({
      id: "thread-3",
      title: "Race condition dan critical section",
      blurb: "Kenapa berbagi data antar thread perlu aturan.",
      kind: "materi",
      cards: [
        {
          title: "Berbagi data itu berisiko",
          body: [
            "Thread berbagi variabel, tapi OS bebas menukar thread kapan saja. Urutan eksekusi antar thread **tidak bisa diprediksi**.",
            "Jika dua thread mengubah data yang sama tanpa aturan, hasilnya bisa salah dan berbeda setiap dijalankan.",
          ],
        },
        {
          title: "Race condition",
          body: [
            "`counter++` tampak satu langkah, padahal di CPU ada tiga: baca nilai, tambah satu, tulis kembali.",
            "Jika dua thread menyisipkan langkahnya, salah satu pembaruan hilang. Hasil bergantung pada siapa yang \"menang balapan\". Itulah **race condition**.",
          ],
          table: {
            headers: ["Langkah", "Thread A", "Thread B", "counter"],
            rows: [
              [1, "baca 5", "", 5],
              [2, "", "baca 5", 5],
              [3, "tambah, jadi 6", "", 5],
              [4, "", "tambah, jadi 6", 5],
              [5, "tulis 6", "", 6],
              [6, "", "tulis 6", 6],
            ],
          },
          kernel: { text: "Dua kali counter++ seharusnya menghasilkan 7, tapi tabel ini berakhir di 6. Satu pembaruan hilang.", expr: "berpikir" },
        },
        {
          title: "Lihat race condition terjadi",
          body: ["Jalankan tanpa mutex, lalu acak jadwal beberapa kali. Setelah itu nyalakan mutex dan bandingkan."],
          sim: { id: "thread", tab: "race" },
        },
        {
          title: "Critical section",
          body: [
            "Bagian kode yang mengakses data bersama disebut **critical section**. Solusi yang benar harus memenuhi tiga syarat:",
            "**Mutual exclusion**: hanya satu thread di critical section pada satu waktu. **Progress**: keputusan siapa yang masuk tidak boleh ditunda tanpa batas. **Bounded waiting**: tidak ada thread yang menunggu selamanya.",
          ],
          terms: ["critical section", "mutual exclusion"],
        },
        {
          title: "Mutex dan semaphore",
          body: [
            "**Mutex** adalah kunci: thread memanggil lock() sebelum masuk critical section dan unlock() setelah keluar. Thread lain yang mencoba lock() akan menunggu.",
            "**Semaphore** adalah penghitung yang boleh dikurangi (wait) dan ditambah (signal). Ia bisa membatasi berapa thread yang boleh memakai sumber daya bersamaan.",
          ],
          code: "lock(&m);\ncounter++;      /* critical section */\nunlock(&m);",
        },
        {
          title: "Deadlock sekilas",
          body: [
            "Kunci menyelesaikan satu masalah tapi bisa membuat masalah lain. Jika thread A memegang kunci 1 dan menunggu kunci 2, sementara B memegang kunci 2 dan menunggu kunci 1, keduanya menunggu selamanya. Itu **deadlock**.",
            "Deadlock butuh empat syarat sekaligus: mutual exclusion, hold and wait, no preemption, dan circular wait. Memutus salah satunya mencegah deadlock.",
          ],
        },
      ],
      questions: [
        mcq("thread-3-q1", "Kapan sebuah race condition terjadi?", ["Saat program kehabisan memori", "Saat hasil bergantung pada urutan eksekusi thread yang mengakses data bersama", "Saat thread berjalan di inti yang berbeda", "Saat thread dibuat terlalu banyak"], 1,
          "Karena urutan eksekusi tidak terjamin, hasil operasi pada data bersama bisa berubah-ubah.",
          "Kata race berarti balapan: siapa yang lebih dulu.", "Urutan eksekusi memengaruhi hasil."),
        mcq("thread-3-q2", "counter bernilai 5. Dua thread masing-masing menjalankan counter++ satu kali tanpa kunci. Nilai akhir yang mungkin?", ["Selalu 7", "Bisa 6 atau 7", "Selalu 6", "Selalu 5"], 1,
          "Jika langkah baca, tambah, dan tulis tidak saling menyisip hasilnya 7. Jika menyisip, satu pembaruan hilang dan hasilnya 6.",
          "Lihat tabel di kartu race condition.", "Tergantung apakah langkah-langkahnya bertumpuk."),
        tf("thread-3-q3", "Mutex menjamin hanya satu thread yang berada di critical section pada satu waktu.", true,
          "Itulah mutual exclusion: thread lain yang memanggil lock() harus menunggu sampai kunci dilepas.",
          "Nama mutex berasal dari mutual exclusion.", "Hanya pemegang kunci yang boleh masuk."),
        short("thread-3-q4", "Bagian kode yang mengakses data bersama dan perlu dilindungi disebut critical ...", ["section", "critical section"],
          "Critical section adalah bagian kode yang tidak boleh dijalankan lebih dari satu thread sekaligus.",
          "Kata bahasa Inggris untuk bagian atau seksi.", "Critical ____.", { placeholder: "ketik jawabanmu" }),
        order("thread-3-q5", "Urutkan langkah yang benar saat memakai mutex.",
          ["lock(&m)", "Akses data bersama (critical section)", "unlock(&m)"],
          "Kunci harus diambil sebelum menyentuh data bersama dan dilepas sesudahnya, supaya thread lain bisa masuk.",
          "Kunci dipegang selama critical section.", "Ambil kunci, kerjakan, lepaskan."),
        mcq("thread-3-q6", "A memegang kunci 1 dan menunggu kunci 2, B memegang kunci 2 dan menunggu kunci 1. Kondisi ini disebut ...", ["Race condition", "Starvation", "Deadlock", "Context switch"], 2,
          "Keduanya saling menunggu selamanya. Ini circular wait yang menjadi salah satu syarat deadlock.",
          "Keduanya menunggu satu sama lain tanpa akhir.", "Namanya diambil dari kata mati dan kunci."),
      ],
    }),
  ],
};
