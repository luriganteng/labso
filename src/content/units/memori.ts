import { calc, lesson, mcq, match, order, short, tf } from "../build";
import type { Unit } from "../types";

const BLOCKS = [100, 500, 200, 300, 600];
const REQS = [212, 417, 112, 426];
const TABLE_A = [5, 2, 7, null, 0, 3];
const REFS = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

export const memori: Unit = {
  id: "memori",
  title: "Manajemen Memori",
  blurb: "Bagaimana OS membagi RAM, dari partisi sampai memori virtual.",
  cpmk: "CPMK-6",
  minggu: "Minggu 9",
  accent: 4,
  lessons: [
    lesson({
      id: "memori-1",
      title: "Fungsi dan hierarki memori",
      blurb: "Jenis memori dan tugas OS dalam mengaturnya.",
      kind: "materi",
      cards: [
        {
          title: "Hierarki memori",
          body: ["Makin dekat ke CPU, memori makin cepat, makin kecil, dan makin mahal. Angka di tabel hanya perkiraan kasar untuk memberi gambaran."],
          table: {
            headers: ["Tingkat", "Kecepatan akses (kira-kira)", "Kapasitas (kira-kira)", "Sifat"],
            rows: [
              ["Register", "kurang dari 1 ns", "ratusan byte", "Volatil"],
              ["Cache", "1 sampai 10 ns", "KB sampai puluhan MB", "Volatil"],
              ["RAM", "puluhan ns", "GB", "Volatil"],
              ["SSD", "puluhan sampai ratusan mikrodetik", "ratusan GB sampai TB", "Non-volatil"],
              ["Hard disk", "beberapa milidetik", "TB", "Non-volatil"],
            ],
          },
          terms: ["register", "cache", "RAM", "volatil"],
        },
        {
          title: "Memori primer dan sekunder",
          body: [
            "**Memori primer** (register, cache, RAM) bisa diakses langsung oleh CPU, tapi isinya hilang saat listrik padam (volatil).",
            "**Memori sekunder** (SSD, hard disk) menyimpan data secara permanen dalam kapasitas besar, tapi lebih lambat dan tidak bisa dieksekusi CPU secara langsung. Program harus dimuat ke RAM dulu.",
          ],
        },
        {
          title: "Apa saja tugas manajemen memori?",
          body: [
            "Melacak bagian memori mana yang dipakai dan oleh siapa. Memutuskan proses mana yang dimuat saat ada ruang. Mengalokasikan dan membebaskan memori.",
            "Juga **relokasi** (proses bisa dimuat di alamat berbeda), **proteksi** (proses tidak boleh mengakses memori proses lain), dan **berbagi** (beberapa proses memakai kode yang sama, misalnya library).",
          ],
          terms: ["relokasi", "proteksi"],
        },
        {
          title: "Alamat logis dan alamat fisik",
          body: [
            "Program memakai **alamat logis** (virtual), yaitu alamat yang dihasilkan CPU. RAM memakai **alamat fisik**.",
            "Perangkat keras **MMU (Memory Management Unit)** menerjemahkan alamat logis ke alamat fisik setiap kali program mengakses memori. Dengan begitu, tiap proses merasa punya ruang alamat sendiri yang dimulai dari nol.",
          ],
          kernel: { text: "Pelajaran paging nanti memakai ide ini: alamat logis diterjemahkan jadi alamat fisik lewat tabel.", expr: "menunjuk" },
        },
        {
          title: "Swapping",
          body: [
            "Jika RAM penuh, OS bisa memindahkan proses yang sedang tidak aktif ke disk (**swap out**) dan membawanya kembali saat dibutuhkan (**swap in**).",
            "Swapping memungkinkan total memori proses melebihi RAM fisik, tapi mengakses disk jauh lebih lambat daripada RAM.",
          ],
        },
      ],
      questions: [
        mcq("memori-1-q1", "Urutan dari yang paling cepat ke paling lambat adalah ...", ["Hard disk, RAM, cache, register", "Register, cache, RAM, hard disk", "Cache, register, hard disk, RAM", "RAM, register, cache, SSD"], 1,
          "Makin dekat ke CPU makin cepat: register, cache, RAM, SSD, lalu hard disk.",
          "Yang paling dekat dengan CPU adalah yang tercepat.", "Register ada di dalam CPU."),
        tf("memori-1-q2", "Isi RAM tetap tersimpan saat komputer dimatikan.", false,
          "RAM bersifat volatil. Data permanen disimpan di memori sekunder seperti SSD atau hard disk.",
          "Apakah RAM termasuk memori sekunder?", "Volatil berarti hilang saat daya mati."),
        short("memori-1-q3", "Perangkat keras yang menerjemahkan alamat logis menjadi alamat fisik disingkat ... (tiga huruf).", ["mmu"],
          "MMU adalah Memory Management Unit.", "Memory Management ...", "Singkatan tiga huruf dari Memory Management Unit.", { placeholder: "ketik singkatannya" }),
        match("memori-1-q4", "Cocokkan fungsi manajemen memori dengan artinya.",
          [["Relokasi", "Proses boleh dimuat di alamat mana pun"], ["Proteksi", "Proses tidak boleh mengakses memori proses lain"], ["Berbagi", "Beberapa proses memakai kode yang sama"], ["Swapping", "Memindahkan proses antara RAM dan disk"]],
          "Keempatnya adalah bagian dari tugas OS dalam mengelola memori.",
          "Proteksi berkaitan dengan keamanan antar proses.", "Swapping melibatkan disk."),
        mcq("memori-1-q5", "Mengapa program tidak bisa langsung dieksekusi dari hard disk?", ["Hard disk terlalu kecil", "CPU hanya bisa mengakses memori primer secara langsung", "Hard disk tidak menyimpan program", "OS melarangnya"], 1,
          "CPU mengambil instruksi dari memori primer, jadi program harus dimuat ke RAM dulu.",
          "Dari mana CPU mengambil instruksi?", "Memori primer."),
        mcq("memori-1-q6", "Alamat yang dihasilkan CPU saat program berjalan disebut alamat ...", ["Fisik", "Logis (virtual)", "Absolut di disk", "Cache"], 1,
          "Program hanya mengenal alamat logis. MMU yang mengubahnya menjadi alamat fisik.",
          "Program tidak tahu letak sebenarnya di RAM.", "Lawan dari alamat fisik."),
      ],
    }),

    lesson({
      id: "memori-2",
      title: "Partisi statis dan dinamis",
      blurb: "Membagi memori menjadi bagian, dan masalah fragmentasi.",
      kind: "materi",
      cards: [
        {
          title: "Partisi statis",
          body: [
            "Memori dibagi menjadi blok berukuran **tetap** sebelum sistem berjalan. Setiap proses menempati satu blok, sebesar apa pun kebutuhannya.",
            "Jika proses 212 KB masuk ke blok 300 KB, sisa 88 KB tidak bisa dipakai proses lain. Ruang terbuang di dalam blok ini disebut **fragmentasi internal**.",
          ],
          terms: ["partisi statis", "fragmentasi internal"],
        },
        {
          title: "Partisi dinamis",
          body: [
            "Partisi dibuat **sesuai ukuran proses** saat proses masuk. Tidak ada ruang terbuang di dalam partisi.",
            "Namun setelah banyak proses masuk dan keluar, ruang kosong terpecah menjadi lubang-lubang kecil yang terpisah. Total kosong mungkin cukup, tapi tidak ada satu lubang pun yang muat. Ini **fragmentasi eksternal**.",
            "Obatnya **compaction**: menggeser proses agar semua lubang menyatu. Biayanya mahal karena banyak data harus disalin.",
          ],
          terms: ["partisi dinamis", "fragmentasi eksternal", "compaction"],
        },
        {
          title: "Strategi memilih lubang",
          body: [
            "**First-fit**: ambil lubang pertama yang cukup. Cepat. **Best-fit**: ambil lubang terkecil yang cukup, sisanya sedikit tapi sering berupa serpihan kecil. **Worst-fit**: ambil lubang terbesar, dengan harapan sisanya masih berguna.",
            "Tidak ada yang selalu terbaik. Hasilnya bergantung pada urutan permintaan.",
          ],
        },
        {
          title: "Coba ketiga strategi",
          body: ["Soal klasik: blok kosong 100, 500, 200, 300, 600 KB, dan permintaan 212, 417, 112, 426 KB."],
          sim: { id: "memori", tab: "part" },
          kernel: { text: "Jalankan first-fit, best-fit, dan worst-fit. Satu strategi berhasil menempatkan semua, yang lain gagal di proses terakhir.", expr: "menunjuk" },
        },
        {
          title: "Menghitung fragmentasi",
          body: [
            "Fragmentasi internal pada partisi statis = ukuran blok dikurangi ukuran proses di dalamnya, dijumlahkan untuk semua blok yang terpakai.",
            "Fragmentasi eksternal pada partisi dinamis = jumlah semua lubang kosong, yang bermasalah jika tidak ada satu lubang pun cukup besar untuk permintaan berikutnya.",
          ],
        },
      ],
      questions: [
        mcq("memori-2-q1", "Ruang yang terbuang di dalam sebuah blok karena proses lebih kecil dari blok itu disebut ...", ["Fragmentasi eksternal", "Fragmentasi internal", "Swapping", "Thrashing"], 1,
          "Internal berarti terbuang di dalam blok yang sudah dialokasikan.",
          "Terbuangnya di dalam atau di luar blok?", "Terjadi pada partisi statis."),
        calc("memori-2-q2", "Blok kosong 100, 500, 200, 300, 600 KB. Permintaan 212, 417, 112, 426 KB berurutan. Dengan partisi statis dan first-fit, berapa proses yang berhasil ditempatkan?", { kind: "alloc", blocks: BLOCKS, reqs: REQS, algo: "first", mode: "static", metric: "placed" },
          "First-fit menaruh 212 di 500, 417 di 600, 112 di 200, dan 426 tidak muat di blok yang tersisa. Berhasil {ans} proses.",
          "Untuk tiap permintaan, ambil blok pertama yang cukup dan masih kosong.", "Blok 500 dan 600 sudah terpakai saat 426 datang.", { unit: "proses" }),
        calc("memori-2-q3", "Soal yang sama dengan best-fit. Berapa proses yang berhasil ditempatkan?", { kind: "alloc", blocks: BLOCKS, reqs: REQS, algo: "best", mode: "static", metric: "placed" },
          "Best-fit memilih 300 untuk 212, 500 untuk 417, 200 untuk 112, dan 600 untuk 426. Semua {ans} proses tertampung.",
          "Pilih blok terkecil yang masih muat.", "Untuk 426, blok yang cukup besar hanya 600.", { unit: "proses" }),
        calc("memori-2-q4", "Soal yang sama, partisi statis dan best-fit. Berapa total fragmentasi internal (KB)?", { kind: "alloc", blocks: BLOCKS, reqs: REQS, algo: "best", mode: "static", metric: "internal" },
          "Sisa tiap blok: 300-212=88, 500-417=83, 200-112=88, 600-426=174. Totalnya {ans} KB.",
          "Jumlahkan ukuran blok dikurangi ukuran proses untuk semua proses.", "Ada empat proses yang tertampung.", { unit: "KB" }),
        tf("memori-2-q5", "Compaction adalah cara mengatasi fragmentasi eksternal.", true,
          "Compaction menggeser proses sehingga lubang-lubang kecil menyatu menjadi satu lubang besar.",
          "Fragmentasi eksternal berupa lubang-lubang terpisah.", "Menyatukan lubang-lubang itu."),
        match("memori-2-q6", "Cocokkan strategi dengan cara kerjanya.",
          [["First-fit", "Lubang pertama yang cukup"], ["Best-fit", "Lubang terkecil yang cukup"], ["Worst-fit", "Lubang terbesar"], ["Compaction", "Menyatukan lubang dengan menggeser proses"]],
          "Ketiga strategi hanya berbeda dalam cara memilih lubang. Compaction menyelesaikan serpihan yang sudah terjadi.",
          "Best dan worst berkebalikan.", "First tidak membandingkan ukuran."),
      ],
    }),

    lesson({
      id: "memori-3",
      title: "Paging",
      blurb: "Memecah memori menjadi halaman dan frame berukuran sama.",
      kind: "materi",
      cards: [
        {
          title: "Ide paging",
          body: [
            "Paging menghilangkan fragmentasi eksternal dengan memecah **memori fisik** menjadi **frame** dan **ruang alamat logis** menjadi **halaman (page)**, semuanya berukuran sama, misalnya 4 KB.",
            "Sebuah proses tidak perlu menempati memori yang berurutan. Setiap halaman bisa ditaruh di frame mana pun yang kosong.",
          ],
          terms: ["page", "frame", "page table"],
        },
        {
          title: "Alamat dibagi dua",
          body: [
            "Setiap alamat logis dipecah menjadi **nomor halaman (p)** dan **offset (d)**. Offset adalah posisi byte di dalam halaman.",
            "Jika ukuran halaman 2^n byte, maka n bit terendah adalah offset, dan bit sisanya adalah nomor halaman. Ruang alamat 16 bit dengan halaman 1 KB (10 bit offset) punya 6 bit nomor halaman, yaitu 64 halaman.",
          ],
        },
        {
          title: "Tabel halaman",
          body: [
            "**Tabel halaman** mencatat, untuk tiap nomor halaman, frame fisik tempat halaman itu berada. MMU memakainya untuk menerjemahkan alamat.",
            "alamat fisik = nomor frame x ukuran halaman + offset.",
          ],
          table: {
            headers: ["Halaman", "Frame"],
            rows: [[0, 5], [1, 2], [2, 7], [3, "tidak ada"], [4, 0], [5, 3]],
          },
        },
        {
          title: "Contoh hitung",
          body: [
            "Ukuran halaman 1024 byte, alamat logis 2500.",
            "Halaman = 2500 / 1024 = 2 (dibulatkan ke bawah). Offset = 2500 mod 1024 = 452. Dari tabel, halaman 2 ada di frame 7. Alamat fisik = 7 x 1024 + 452 = **7620**.",
          ],
          kernel: { text: "Pola ini selalu sama: bagi untuk halaman, sisa untuk offset, lalu cari frame di tabel.", expr: "menunjuk" },
        },
        {
          title: "Terjemahkan sendiri",
          body: ["Pakai tombol Soal acak di simulasi, tebak alamat fisiknya, lalu cek jawabanmu."],
          sim: { id: "memori", tab: "paging" },
          kernel: { text: "Tekan Soal acak, hitung dulu di kertas, baru cek.", expr: "menunjuk" },
        },
        {
          title: "Kekurangan paging",
          body: [
            "Halaman terakhir proses sering tidak penuh, sehingga masih ada **fragmentasi internal** (rata-rata setengah halaman per proses).",
            "Tabel halaman juga memakan memori, dan setiap akses memori jadi butuh dua kali baca (tabel, lalu data). Karena itu CPU memakai **TLB**, cache kecil khusus untuk entri tabel halaman yang baru dipakai.",
          ],
          terms: ["TLB"],
        },
      ],
      questions: [
        calc("memori-3-q1", "Ukuran halaman 1024 byte. Alamat logis 2500 berada di halaman nomor berapa?", { kind: "paging", size: 1024, table: TABLE_A, addr: 2500, field: "page" },
          "2500 / 1024 = 2,44 dibulatkan ke bawah menjadi {ans}.",
          "Bagi alamat dengan ukuran halaman.", "Ambil bagian bulatnya saja.", { unit: "halaman" }),
        calc("memori-3-q2", "Alamat logis 2500, ukuran halaman 1024. Berapa offset-nya?", { kind: "paging", size: 1024, table: TABLE_A, addr: 2500, field: "offset" },
          "Offset = 2500 mod 1024 = {ans}.",
          "Offset adalah sisa pembagian.", "2500 dikurangi 2 x 1024."),
        calc("memori-3-q3", "Tabel halaman: 0 ke frame 5, 1 ke 2, 2 ke 7, 3 tidak ada, 4 ke 0, 5 ke 3. Ukuran halaman 1024. Berapa alamat fisik untuk alamat logis 4200?", { kind: "paging", size: 1024, table: TABLE_A, addr: 4200, field: "phys" },
          "4200 berada di halaman 4 dengan offset 104. Halaman 4 ada di frame 0, jadi alamat fisik = 0 x 1024 + 104 = {ans}.",
          "Cari halaman dan offset dulu.", "Halaman 4 dipetakan ke frame 0.", { unit: "byte" }),
        calc("memori-3-q4", "Ukuran halaman 512 byte, tabel halaman: 0 ke frame 3, 1 ke 1, 2 ke 4, 3 ke 0. Berapa alamat fisik untuk alamat logis 1300?", { kind: "paging", size: 512, table: [3, 1, 4, 0], addr: 1300, field: "phys" },
          "1300 berada di halaman 2 dengan offset 276. Halaman 2 ada di frame 4, jadi 4 x 512 + 276 = {ans}.",
          "1300 / 512 menghasilkan halaman 2.", "Frame untuk halaman 2 adalah 4.", { unit: "byte" }),
        mcq("memori-3-q5", "Ruang alamat logis 16 bit dan ukuran halaman 1 KB (1024 byte). Ada berapa halaman?", ["16", "32", "64", "1024"], 2,
          "1 KB = 2^10, jadi 10 bit untuk offset. Sisanya 16 - 10 = 6 bit untuk nomor halaman, yaitu 2^6 = 64 halaman.",
          "Hitung dulu berapa bit untuk offset.", "Sisa bit dipakai untuk nomor halaman."),
        short("memori-3-q6", "Cache kecil di CPU yang menyimpan entri tabel halaman yang baru dipakai disingkat ... (tiga huruf).", ["tlb"],
          "TLB adalah Translation Lookaside Buffer. Ia mempercepat terjemahan alamat.",
          "Huruf pertamanya T.", "Translation Lookaside Buffer.", { placeholder: "ketik singkatannya" }),
      ],
    }),

    lesson({
      id: "memori-4",
      title: "Memori virtual dan page replacement",
      blurb: "Saat frame penuh, halaman mana yang harus diganti?",
      kind: "materi",
      cards: [
        {
          title: "Memori virtual",
          body: [
            "Dengan **memori virtual**, hanya bagian proses yang sedang dipakai yang berada di RAM. Sisanya tetap di disk. Program boleh lebih besar dari RAM fisik.",
            "Halaman dimuat ke RAM hanya saat dibutuhkan. Teknik ini disebut **demand paging**.",
          ],
          terms: ["memori virtual", "demand paging"],
        },
        {
          title: "Apa itu page fault?",
          body: [
            "**Page fault** terjadi saat proses mengakses halaman yang belum ada di RAM. Prosesnya:",
            "1) CPU mengakses alamat, tabel halaman menandainya tidak valid, terjadi trap ke OS. 2) OS memeriksa akses itu sah. 3) OS mencari frame bebas. 4) OS membaca halaman dari disk. 5) Tabel halaman diperbarui. 6) Instruksi diulang.",
            "Karena membaca disk lambat, page fault yang terlalu sering membuat sistem melambat drastis.",
          ],
        },
        {
          title: "Jika tidak ada frame bebas",
          body: ["OS harus memilih **halaman korban (victim)** untuk dikeluarkan. Pilihannya ditentukan algoritma page replacement. Tujuannya: jumlah page fault sesedikit mungkin."],
        },
        {
          title: "FIFO dan LRU",
          body: [
            "**FIFO**: ganti halaman yang paling lama berada di memori. Sederhana, tapi halaman lama belum tentu tidak berguna.",
            "**LRU (Least Recently Used)**: ganti halaman yang paling lama tidak dipakai, dengan asumsi halaman yang lama tidak dipakai kemungkinan tidak akan dipakai lagi dalam waktu dekat.",
          ],
          terms: ["FIFO", "LRU"],
        },
        {
          title: "Optimal dan anomali Belady",
          body: [
            "**Optimal**: ganti halaman yang baru dipakai lagi paling lama di masa depan. Hasilnya paling sedikit page fault, tapi tidak bisa dibuat sungguhan karena butuh pengetahuan masa depan. Ia dipakai sebagai patokan.",
            "Pada FIFO bisa terjadi **anomali Belady**: menambah jumlah frame justru menambah page fault. LRU dan Optimal tidak mengalaminya.",
          ],
          kernel: { text: "Anomali Belady itu aneh tapi nyata. Coba contohnya di simulasi.", expr: "berpikir" },
        },
        {
          title: "Bandingkan algoritmanya",
          body: ["Jalankan reference string buku dengan FIFO, LRU, dan Optimal, lalu coba contoh anomali Belady."],
          sim: { id: "memori", tab: "repl" },
          kernel: { text: "Pilih contoh Anomali Belady, lalu ubah jumlah frame dari 3 ke 4 pada FIFO.", expr: "menunjuk" },
        },
      ],
      questions: [
        calc("memori-4-q1", "Reference string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 dengan 3 frame. Berapa page fault pada FIFO?", { kind: "pagefault", algo: "FIFO", frames: 3, refs: REFS },
          "FIFO menghasilkan {ans} page fault untuk data ini.",
          "Mulai dengan frame kosong: tiga referensi pertama pasti fault.", "Jalankan di simulasi kalau mau mencocokkan.", { unit: "page fault" }),
        calc("memori-4-q2", "Reference string yang sama dengan 3 frame. Berapa page fault pada LRU?", { kind: "pagefault", algo: "LRU", frames: 3, refs: REFS },
          "LRU menghasilkan {ans} page fault, lebih sedikit dari FIFO.",
          "Ganti yang paling lama tidak dipakai.", "Jalankan di simulasi untuk memeriksa.", { unit: "page fault" }),
        calc("memori-4-q3", "Reference string yang sama dengan 3 frame. Berapa page fault pada algoritma Optimal?", { kind: "pagefault", algo: "OPT", frames: 3, refs: REFS },
          "Optimal menghasilkan {ans} page fault, yang terkecil mungkin.",
          "Ganti halaman yang paling lama baru dipakai lagi.", "Pasti lebih sedikit dari LRU.", { unit: "page fault" }),
        calc("memori-4-q4", "Reference string 1 2 3 4 1 2 5 1 2 3 4 5 dengan FIFO. Berapa page fault jika memakai 4 frame?", { kind: "pagefault", algo: "FIFO", frames: 4, refs: BELADY },
          "Dengan 3 frame hasilnya 9, tapi dengan 4 frame justru {ans}. Itulah anomali Belady.",
          "Hasilnya tidak lebih kecil dari 3 frame.", "Lebih banyak dari 9.", { unit: "page fault" }),
        order("memori-4-q5", "Urutkan langkah penanganan page fault.",
          ["Trap ke OS karena halaman tidak valid", "OS memeriksa akses itu sah", "OS mencari frame bebas", "OS membaca halaman dari disk ke frame", "Tabel halaman diperbarui lalu instruksi diulang"],
          "Setelah halaman dimuat dan tabel diperbarui, instruksi yang tadi gagal diulang dan kali ini berhasil.",
          "Trap terjadi paling awal.", "Instruksi diulang paling akhir."),
        tf("memori-4-q6", "Algoritma Optimal dipakai di OS nyata karena memberi page fault paling sedikit.", false,
          "Optimal butuh mengetahui referensi masa depan, yang tidak mungkin. Ia hanya dipakai sebagai pembanding.",
          "Bisakah OS tahu halaman apa yang akan dipakai nanti?", "Tidak bisa, jadi tidak dapat diterapkan."),
      ],
    }),
  ],
};
