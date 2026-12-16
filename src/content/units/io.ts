import { calc, lesson, match, mcq, order, short, tf } from "../build";
import type { Unit } from "../types";

export const io: Unit = {
  id: "io",
  title: "Manajemen I/O",
  blurb: "Perangkat, driver, polling, interrupt, DMA, buffering, dan spooling.",
  cpmk: "CPMK-8",
  minggu: "Minggu 13",
  accent: 7,
  lessons: [
    lesson({
      id: "io-1",
      title: "Perangkat I/O dan driver",
      blurb: "Bagaimana OS berbicara dengan keyboard, disk, dan layar.",
      kind: "materi",
      cards: [
        {
          title: "Dunia perangkat yang beragam",
          body: [
            "Komputer terhubung ke banyak perangkat: keyboard, mouse, layar, disk, printer, kartu jaringan. Kecepatan dan cara kerjanya sangat berbeda, dari beberapa byte per detik sampai gigabyte per detik.",
            "Tugas OS adalah membuat semua perangkat itu bisa dipakai program dengan cara yang seragam, tanpa program perlu tahu detail perangkat kerasnya.",
          ],
          analogy: "Seperti sopir yang bisa mengemudi mobil apa saja karena setir, gas, dan rem letaknya relatif sama, walau mesinnya berbeda.",
        },
        {
          title: "Pengendali dan driver",
          body: [
            "Setiap perangkat punya **device controller**, yaitu perangkat keras kecil dengan register untuk menerima perintah dan melaporkan status.",
            "**Device driver** adalah perangkat lunak di kernel yang tahu cara berbicara dengan satu jenis controller. Bagian atas OS memanggil driver lewat antarmuka standar, jadi menambah perangkat baru cukup dengan memasang drivernya.",
          ],
          terms: ["device controller", "device driver"],
          kernel: { text: "Driver yang rusak bisa menjatuhkan seluruh sistem karena berjalan di mode kernel.", expr: "berpikir" },
        },
        {
          title: "Dua jenis perangkat",
          body: [
            "**Perangkat blok** (misalnya disk) menyimpan data dalam blok berukuran tetap dan bisa diakses acak. **Perangkat karakter** (misalnya keyboard, port serial) mengirim aliran byte berurutan.",
            "Kartu jaringan sering dianggap golongan tersendiri karena sifatnya berbeda dari keduanya.",
          ],
          table: {
            headers: ["", "Perangkat blok", "Perangkat karakter"],
            rows: [
              ["Unit data", "Blok tetap", "Aliran byte"],
              ["Akses", "Acak (bisa lompat)", "Berurutan"],
              ["Contoh", "Hard disk, SSD", "Keyboard, mouse"],
            ],
          },
        },
        {
          title: "Memetakan I/O ke CPU",
          body: [
            "CPU berkomunikasi dengan register controller lewat dua cara: **port-mapped I/O** (instruksi khusus dan ruang alamat terpisah) atau **memory-mapped I/O** (register perangkat dianggap alamat memori biasa).",
            "Pada memory-mapped I/O, instruksi biasa seperti MOV sudah cukup untuk mengendalikan perangkat.",
          ],
          terms: ["port-mapped I/O", "memory-mapped I/O"],
        },
      ],
      questions: [
        mcq("io-1-q1", "Apa fungsi utama device driver?", ["Menyimpan data pengguna", "Menjadi penerjemah antara OS dan satu jenis controller perangkat", "Mempercepat CPU", "Mengatur jadwal proses"], 1,
          "Driver membungkus detail perangkat keras sehingga OS dapat memakai antarmuka yang seragam.",
          "Namanya sendiri sudah memberi petunjuk: ia mengemudikan perangkat.", "Ia menghubungkan kernel dengan controller."),
        match("io-1-q2", "Pasangkan perangkat dengan ciri akses datanya.", [["Hard disk", "Blok tetap, bisa diakses acak"], ["Keyboard", "Aliran byte berurutan"], ["Kartu jaringan", "Sering dianggap golongan tersendiri"]],
          "Disk adalah perangkat blok, keyboard perangkat karakter, dan kartu jaringan sifatnya berbeda dari keduanya.",
          "Penyimpanan itu blok.", "Perangkat input mengirim aliran karakter."),
        tf("io-1-q3", "Pada memory-mapped I/O, register perangkat diakses dengan instruksi memori biasa.", true,
          "Register controller diberi alamat di ruang alamat memori, jadi MOV biasa cukup.",
          "Namanya: dipetakan ke memori.", "Tidak butuh instruksi IN/OUT khusus."),
        short("io-1-q4", "Perangkat keras kecil pada perangkat yang memiliki register perintah dan status disebut device ... (dua kata, bahasa Inggris).", ["controller", "device controller"],
          "Device controller menerima perintah dari CPU dan melaporkan status perangkat.",
          "Ia mengontrol perangkat.", "Jawabannya: controller."),
        order("io-1-q5", "Urutkan jalur permintaan baca dari program sampai perangkat.", ["Program memanggil system call", "Kernel meneruskan ke device driver", "Driver menulis perintah ke register controller", "Controller menggerakkan perangkat"],
          "Permintaan turun lapis demi lapis: aplikasi, kernel, driver, controller, perangkat.",
          "Mulai dari yang paling atas, yaitu program.", "Terakhir adalah perangkat kerasnya."),
        mcq("io-1-q6", "Mengapa driver yang buggy berbahaya?", ["Karena membuat layar buram", "Karena berjalan di mode kernel sehingga bisa merusak seluruh sistem", "Karena memakan banyak disk", "Karena tidak bisa dihapus"], 1,
          "Kode kernel punya akses penuh ke memori dan perangkat. Kesalahannya dapat menjatuhkan seluruh OS.",
          "Ingat mode kernel.", "Hak akses penuh berarti kerusakan penuh."),
      ],
    }),

    lesson({
      id: "io-2",
      title: "Polling, interrupt, dan DMA",
      blurb: "Tiga cara memindahkan data, dan siapa yang paling hemat CPU.",
      kind: "simulasi",
      cards: [
        {
          title: "Polling",
          body: [
            "Pada **polling** (programmed I/O), CPU berulang kali membaca register status perangkat sampai perangkat siap. Selama itu CPU tidak mengerjakan hal lain.",
            "Cocok hanya jika perangkat sangat cepat atau menunggunya singkat.",
          ],
          analogy: "Seperti membuka pintu tiap lima detik untuk melihat apakah paket sudah datang.",
        },
        {
          title: "Interrupt",
          body: [
            "Pada **interrupt-driven I/O**, CPU memberi perintah lalu mengerjakan proses lain. Ketika perangkat siap, ia mengirim sinyal interrupt. CPU berhenti sejenak, menjalankan interrupt handler, lalu kembali.",
            "CPU tidak terbuang menunggu, tetapi tiap interrupt punya ongkos (menyimpan konteks, menjalankan handler).",
          ],
          analogy: "Seperti menunggu paket sambil mengerjakan hal lain, lalu bel pintu berbunyi saat paket tiba.",
        },
        {
          title: "DMA",
          body: [
            "**Direct Memory Access** memakai pengendali DMA yang memindahkan seluruh blok data antara perangkat dan memori tanpa melibatkan CPU per kata. CPU hanya menyiapkan transfer (alamat memori, jumlah, arah), lalu menerima satu interrupt saat selesai.",
            "Inilah cara disk dan kartu jaringan memindahkan data besar.",
          ],
          terms: ["DMA", "interrupt handler"],
          kernel: { text: "Bandingkan di simulasi: interrupt per kata murah untuk data kecil, tapi mahal untuk data besar. DMA kebalikannya.", expr: "menunjuk" },
        },
        {
          title: "Bandingkan sendiri",
          body: ["Ubah jumlah kata dan biaya interrupt. Lihat kapan tiap cara paling hemat CPU."],
          sim: { id: "io" },
        },
      ],
      questions: [
        mcq("io-2-q1", "Cara mana yang membuat CPU sibuk menunggu sepanjang transfer?", ["Polling", "Interrupt", "DMA", "Spooling"], 0,
          "Pada polling CPU terus memeriksa status perangkat, sehingga waktunya habis untuk menunggu.",
          "Cari yang CPU-nya terus bertanya.", "Ciri polling: busy waiting."),
        tf("io-2-q2", "DMA mengirim satu interrupt per kata yang dipindahkan.", false,
          "DMA hanya mengirim satu interrupt di akhir transfer blok.",
          "Keunggulan DMA ada di jumlah interrupt.", "Satu interrupt untuk seluruh blok."),
        calc("io-2-q3", "Memindahkan 1000 kata, perangkat 0,01 ms per kata. Dengan polling, berapa ms CPU sibuk?",
          { kind: "io", method: "polling", words: 1000, devTime: 0.01, intCost: 0.005, dmaSetup: 0.1, metric: "busy" },
          "CPU sibuk sepanjang transfer: 1000 × 0,01 = {ans} ms.",
          "Pada polling, waktu sibuk sama dengan waktu transfer.", "Kalikan jumlah kata dengan waktu per kata.", { unit: "ms" }),
        calc("io-2-q4", "Data yang sama (1000 kata, 0,01 ms per kata), tapi interrupt per kata dengan biaya 0,005 ms per interrupt. Berapa ms CPU sibuk?",
          { kind: "io", method: "interrupt", words: 1000, devTime: 0.01, intCost: 0.005, dmaSetup: 0.1, metric: "busy" },
          "Hanya biaya interrupt yang memakai CPU: 1000 × 0,005 = {ans} ms. Waktu menunggu perangkat bisa dipakai proses lain.",
          "Waktu perangkat tidak dihitung sebagai CPU sibuk.", "Jumlah interrupt dikali biaya satu interrupt.", { unit: "ms" }),
        calc("io-2-q5", "Dengan DMA: persiapan 0,1 ms dan satu interrupt akhir 0,005 ms. Berapa ms CPU sibuk untuk 1000 kata?",
          { kind: "io", method: "dma", words: 1000, devTime: 0.01, intCost: 0.005, dmaSetup: 0.1, metric: "busy" },
          "CPU hanya mengurus persiapan dan satu interrupt: 0,1 + 0,005 = {ans} ms.",
          "Jumlahkan hanya dua hal.", "Persiapan ditambah satu interrupt.", { unit: "ms", decimals: 3 }),
        match("io-2-q6", "Pasangkan cara I/O dengan cirinya.", [["Polling", "CPU terus memeriksa status"], ["Interrupt", "Perangkat memanggil CPU saat siap"], ["DMA", "Blok dipindahkan tanpa CPU per kata"]],
          "Masing-masing punya ciri khas yang menentukan beban CPU.",
          "Pikirkan siapa yang berinisiatif.", "DMA melibatkan pengendali tersendiri."),
      ],
    }),

    lesson({
      id: "io-3",
      title: "Buffering, caching, dan spooling",
      blurb: "Cara OS menghaluskan perbedaan kecepatan dan berbagi perangkat.",
      kind: "materi",
      cards: [
        {
          title: "Buffering",
          body: [
            "**Buffer** adalah area memori sementara yang menampung data selama dipindahkan antara dua pihak. Gunanya menutup perbedaan kecepatan, menyesuaikan ukuran transfer, dan menjaga \"semantik salinan\" (data yang ditulis tidak berubah walau program mengubah variabelnya).",
            "**Double buffering** memakai dua buffer: satu diisi perangkat sementara yang lain dipakai program, lalu bertukar.",
          ],
          analogy: "Seperti ember di antara keran dan kebun: air keran tetap mengalir walau tukang kebun sedang menyiram dari ember lain.",
        },
        {
          title: "Caching",
          body: [
            "**Cache** menyimpan **salinan** data di tempat yang lebih cepat. Berbeda dengan buffer yang menjadi satu-satunya tempat data sementara, cache hanya mempercepat akses ke data yang aslinya ada di tempat lain.",
            "Buffer cache disk menyimpan blok yang baru dipakai di RAM, karena kemungkinan besar akan dipakai lagi.",
          ],
          terms: ["buffer", "cache"],
        },
        {
          title: "Spooling",
          body: [
            "**Spooling** (simultaneous peripheral operations on-line) menampung keluaran untuk perangkat yang tidak bisa dipakai bergantian, seperti printer. Pekerjaan dari banyak proses disimpan dulu di disk, lalu dicetak satu per satu.",
            "Tanpa spooling, hasil cetak dua proses bisa tercampur dalam satu kertas.",
          ],
          table: {
            headers: ["", "Buffer", "Cache", "Spool"],
            rows: [
              ["Isi", "Data dalam perjalanan", "Salinan data cepat", "Antrian pekerjaan"],
              ["Tujuan", "Selaraskan kecepatan", "Percepat akses ulang", "Berbagi perangkat eksklusif"],
              ["Lokasi umum", "RAM", "RAM / CPU", "Disk"],
            ],
          },
        },
        {
          title: "Penanganan error dan perlindungan",
          body: [
            "OS juga menangani kegagalan I/O sementara (misalnya mencoba ulang pembacaan disk) dan melindungi perangkat: instruksi I/O adalah instruksi istimewa, sehingga program pengguna harus lewat system call.",
          ],
          kernel: { text: "Itu sebabnya program biasa tidak bisa menulis langsung ke disk. Ia wajib minta tolong kernel.", expr: "menunjuk" },
        },
      ],
      questions: [
        mcq("io-3-q1", "Apa tujuan utama buffering?", ["Mengenkripsi data", "Menutup perbedaan kecepatan antara dua pihak", "Menambah kapasitas disk", "Mengganti driver"], 1,
          "Buffer menampung data sementara sehingga pengirim dan penerima yang kecepatannya berbeda tidak saling menunggu.",
          "Pikirkan ember di antara keran dan kebun.", "Soal selisih kecepatan."),
        tf("io-3-q2", "Cache menyimpan satu-satunya salinan data.", false,
          "Cache hanya salinan yang lebih cepat diakses. Data aslinya tetap ada di tempat lain.",
          "Bedanya dengan buffer ada di sini.", "Aslinya ada di tempat lain."),
        mcq("io-3-q3", "Masalah apa yang diselesaikan spooling pada printer?", ["Printer terlalu mahal", "Keluaran banyak proses tercampur karena printer tidak bisa dipakai bergantian", "Kertas habis", "Driver tidak ada"], 1,
          "Pekerjaan dititipkan di disk lalu dicetak satu per satu, sehingga tidak tercampur.",
          "Printer adalah perangkat eksklusif.", "Antrian pekerjaan di disk."),
        order("io-3-q4", "Urutkan proses spooling dua dokumen.", ["Proses A dan B mengirim dokumen", "Dokumen disimpan di antrian spool di disk", "Daemon spooler mengambil dokumen pertama", "Printer mencetak satu dokumen sampai selesai"],
          "Dokumen diantrikan dulu, baru dicetak berurutan oleh spooler.",
          "Penyimpanan sementara terjadi sebelum pencetakan.", "Pencetakan paling akhir."),
        match("io-3-q5", "Pasangkan istilah dengan tujuannya.", [["Buffering", "Menyelaraskan kecepatan transfer"], ["Caching", "Mempercepat akses ulang"], ["Spooling", "Berbagi perangkat eksklusif"]],
          "Ketiganya sama-sama memakai penyimpanan sementara, tapi untuk tujuan berbeda.",
          "Cache itu soal akses ulang.", "Spool itu soal antrian."),
        short("io-3-q6", "Teknik memakai dua buffer yang bertukar peran disebut ... buffering (satu kata).", ["double", "dobel"],
          "Satu buffer diisi perangkat sementara satunya dipakai program, lalu bertukar.",
          "Dua dalam bahasa Inggris.", "Jawabannya: double."),
      ],
    }),
  ],
};
