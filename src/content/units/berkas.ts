import { lesson, mcq, match, short, tf } from "../build";
import type { Unit } from "../types";

export const berkas: Unit = {
  id: "berkas",
  title: "Manajemen Berkas",
  blurb: "Berkas, direktori, dan izin akses di Linux dan Windows.",
  cpmk: "CPMK-9",
  minggu: "Minggu 11",
  accent: 5,
  lessons: [
    lesson({
      id: "berkas-1",
      title: "Konsep dan jenis berkas",
      blurb: "Apa yang dicatat OS tentang sebuah berkas dan apa yang bisa dilakukan padanya.",
      kind: "materi",
      cards: [
        {
          title: "Berkas: satuan penyimpanan logis",
          body: [
            "**Berkas (file)** adalah kumpulan data bernama yang disimpan di memori sekunder. Bagi pengguna, berkas adalah satuan terkecil penyimpanan.",
            "OS menyembunyikan detail fisik (sektor, blok, perangkat) dan memperlihatkan berkas sebagai aliran byte yang punya nama.",
          ],
          terms: ["berkas", "file system"],
        },
        {
          title: "Atribut berkas",
          body: ["OS menyimpan informasi tentang tiap berkas, terpisah dari isinya."],
          table: {
            headers: ["Atribut", "Isi"],
            rows: [
              ["Nama", "Nama yang bisa dibaca manusia"],
              ["Tipe", "Jenis berkas, misalnya teks atau executable"],
              ["Lokasi", "Penunjuk ke tempat data di perangkat"],
              ["Ukuran", "Jumlah byte"],
              ["Proteksi", "Siapa boleh membaca, menulis, menjalankan"],
              ["Pemilik", "Pengguna dan grup pemilik"],
              ["Waktu", "Dibuat, diubah, dan terakhir diakses"],
            ],
          },
        },
        {
          title: "Operasi dasar pada berkas",
          body: [
            "**create**, **open**, **read**, **write**, **seek** (memindahkan posisi baca atau tulis tanpa membaca), **truncate** (mengosongkan isi), **close**, dan **delete**.",
            "Operasi open penting: OS mencari berkas sekali, lalu program memakai pegangan (file descriptor) untuk operasi berikutnya, tanpa mencari ulang setiap kali.",
          ],
          terms: ["open", "seek", "truncate", "file descriptor"],
        },
        {
          title: "Jenis berkas",
          body: [
            "**Berkas reguler**: berisi data pengguna, baik teks maupun biner (termasuk program yang bisa dijalankan). **Direktori**: berkas khusus yang berisi daftar berkas lain.",
            "Unix dan Linux punya **berkas khusus**: berkas perangkat di /dev, symbolic link, pipe, dan socket. Prinsipnya \"semuanya adalah berkas\".",
            "Ekstensi seperti .txt atau .exe membantu pengguna dan aplikasi mengenali jenis berkas. Di Windows, ekstensi menentukan program pembukanya, sedangkan Linux lebih bergantung pada isi dan izin eksekusi.",
          ],
          kernel: { text: "Berkas bernama foto.jpg yang diganti jadi foto.txt tetap berisi data gambar. Ekstensi hanya label.", expr: "menunjuk" },
        },
        {
          title: "Cara mengakses isi berkas",
          body: [
            "**Akses sekuensial**: dibaca berurutan dari awal, seperti pita kaset. Paling umum.",
            "**Akses langsung (random)**: lompat ke posisi mana pun lewat seek, seperti memilih lagu di playlist. Cocok untuk basis data.",
          ],
        },
      ],
      questions: [
        mcq("berkas-1-q1", "Informasi seperti nama, ukuran, pemilik, dan waktu modifikasi sebuah berkas disebut ...", ["Isi berkas", "Atribut berkas", "Direktori", "Blok data"], 1,
          "Atribut adalah metadata tentang berkas, disimpan terpisah dari isinya.",
          "Ini data tentang data.", "Metadata."),
        match("berkas-1-q2", "Cocokkan operasi dengan fungsinya.",
          [["open", "Menyiapkan berkas untuk dipakai"], ["seek", "Memindahkan posisi baca atau tulis"], ["truncate", "Mengosongkan isi berkas"], ["delete", "Menghapus berkas dari direktori"]],
          "Seek hanya memindahkan posisi, tidak membaca atau menulis.",
          "Salah satunya tidak mengubah isi sama sekali.", "Seek berarti mencari posisi."),
        tf("berkas-1-q3", "Mengganti ekstensi foto.jpg menjadi foto.txt mengubah isi berkas menjadi teks.", false,
          "Ekstensi hanya nama. Isi data tetap sama.",
          "Apakah mengubah nama mengubah isi?", "Hanya label yang berubah."),
        mcq("berkas-1-q4", "Berkas yang isinya adalah daftar berkas lain disebut ...", ["Symbolic link", "Direktori", "Pipe", "Socket"], 1,
          "Direktori adalah berkas khusus yang memetakan nama ke berkas.",
          "Dikenal juga sebagai folder.", "Di Windows namanya folder."),
        short("berkas-1-q5", "Operasi untuk memindahkan posisi baca atau tulis di dalam berkas tanpa membaca datanya disebut ...", ["seek", "reposition"],
          "Seek (reposition) dipakai pada akses langsung agar bisa melompat ke posisi tertentu.",
          "Bahasa Inggrisnya berarti mencari.", "s-e-e-k.", { placeholder: "ketik jawabanmu" }),
        mcq("berkas-1-q6", "Akses berkas yang dibaca dari awal secara berurutan disebut akses ...", ["Langsung", "Sekuensial", "Acak", "Paralel"], 1,
          "Sekuensial berarti berurutan. Akses langsung memakai seek untuk melompat.",
          "Seperti pita kaset.", "Lawan dari akses langsung."),
      ],
    }),

    lesson({
      id: "berkas-2",
      title: "Struktur direktori",
      blurb: "Cara berkas diorganisir, dan perbedaan Linux dengan Windows.",
      kind: "materi",
      cards: [
        {
          title: "Tugas direktori",
          body: [
            "Direktori memetakan **nama** ke berkas. OS perlu mendukung operasi mencari, membuat, menghapus, mengganti nama, dan menampilkan isi direktori.",
            "Yang membedakan sistem satu dengan lainnya adalah **bentuk strukturnya**.",
          ],
        },
        {
          title: "Bentuk-bentuk struktur",
          body: [
            "**Single-level**: semua berkas dalam satu direktori. Sederhana, tapi nama tidak boleh kembar dan sulit diorganisir.",
            "**Two-level**: satu direktori per pengguna, jadi nama kembar antar pengguna aman. **Tree**: direktori bisa berisi direktori lain tanpa batas, dipakai hampir semua OS modern. **Acyclic graph**: tree yang boleh berbagi berkas atau direktori lewat link.",
          ],
          terms: ["single-level", "two-level", "tree", "acyclic graph"],
        },
        {
          title: "Path absolut dan relatif",
          body: [
            "**Path absolut** dimulai dari akar, misalnya `/home/mahasiswa/tugas.txt`. **Path relatif** dimulai dari direktori kerja saat ini.",
            "Simbol `.` berarti direktori saat ini dan `..` berarti direktori induknya. Dari `/home/mahasiswa`, path relatif `../dosen` menunjuk ke `/home/dosen`.",
          ],
        },
        {
          title: "Linux dan Windows",
          body: ["Dua sistem yang paling sering kamu temui punya aturan penamaan yang berbeda."],
          table: {
            headers: ["", "Linux", "Windows"],
            rows: [
              ["Akar", "Satu akar: /", "Satu akar per drive: C:\\, D:\\"],
              ["Pemisah path", "/ (garis miring)", "\\ (garis miring terbalik)"],
              ["Huruf besar dan kecil", "Dibedakan (Tugas.txt dan tugas.txt berbeda)", "Umumnya tidak dibedakan"],
              ["Folder pengguna", "/home/nama", "C:\\Users\\nama"],
              ["Berkas konfigurasi sistem", "/etc", "Registry dan C:\\Windows"],
            ],
          },
          kernel: { text: "Di Linux, perangkat penyimpanan lain dipasang (mount) ke dalam satu pohon, bukan diberi huruf drive.", expr: "menunjuk" },
        },
        {
          title: "Jelajahi pohonnya",
          body: ["Pilih berkas di simulasi dan lihat path Linux dan padanan Windows-nya."],
          sim: { id: "berkas" },
          kernel: { text: "Klik tiap berkas dan bandingkan path Linux dengan padanan Windows di kartu kiri bawah.", expr: "menunjuk" },
        },
      ],
      questions: [
        mcq("berkas-2-q1", "Struktur direktori yang dipakai hampir semua OS modern adalah ...", ["Single-level", "Two-level", "Tree (hierarki)", "Array"], 2,
          "Tree memungkinkan direktori bersarang tanpa batas, sehingga mudah diorganisir.",
          "Seperti pohon dengan cabang.", "Direktori di dalam direktori."),
        tf("berkas-2-q2", "Di Linux, Tugas.txt dan tugas.txt adalah dua berkas yang berbeda.", true,
          "Linux membedakan huruf besar dan kecil pada nama berkas.",
          "Apakah Linux peduli huruf besar?", "Ya, ia membedakannya."),
        match("berkas-2-q3", "Cocokkan simbol path dengan artinya.",
          [["/", "Akar sistem berkas di Linux"], [".", "Direktori saat ini"], ["..", "Direktori induk"], ["C:\\", "Akar sebuah drive di Windows"]],
          "Titik tunggal dan titik ganda adalah jalan pintas untuk path relatif.",
          "Dua titik berarti naik satu tingkat.", "Satu titik berarti di sini."),
        short("berkas-2-q4", "Simbol untuk direktori induk pada path relatif adalah ... (dua karakter).", ["..", ".."],
          "Dua titik berturut-turut menunjuk ke direktori induk.",
          "Terdiri dari dua karakter yang sama.", "Dua titik.", { placeholder: "ketik simbolnya" }),
        mcq("berkas-2-q5", "Apa kelemahan utama struktur single-level?", ["Terlalu banyak tingkat", "Nama berkas tidak boleh kembar dan sulit diorganisir", "Tidak bisa menyimpan berkas", "Hanya cocok untuk disk besar"], 1,
          "Semua berkas berbagi satu ruang nama, jadi dua pengguna tidak boleh memakai nama yang sama.",
          "Hanya ada satu direktori.", "Semua berkas bersaing memakai nama."),
        mcq("berkas-2-q6", "Pemisah komponen path pada Windows adalah ...", ["/", "\\", ":", "|"], 1,
          "Windows memakai garis miring terbalik, sedangkan Linux memakai garis miring biasa.",
          "Kebalikan dari Linux.", "Garis miring ke kiri."),
      ],
    }),

    lesson({
      id: "berkas-3",
      title: "Proteksi dan berbagi berkas",
      blurb: "Izin rwx, chmod, dan penguncian berkas.",
      kind: "materi",
      cards: [
        {
          title: "Tiga kelompok, tiga izin",
          body: [
            "Di Unix dan Linux, akses dikontrol untuk tiga kelompok: **u** (user, pemilik), **g** (group), dan **o** (others, lainnya). Tiap kelompok punya tiga izin: **r** (read), **w** (write), **x** (execute).",
            "`ls -l` menampilkannya sebagai sembilan karakter, misalnya `-rwxr-xr--`: pemilik rwx, grup r-x, lainnya r--. Karakter pertama menandakan jenis (- berkas, d direktori).",
          ],
          terms: ["rwx", "chmod"],
        },
        {
          title: "Mode oktal",
          body: [
            "Setiap izin punya nilai: **r = 4, w = 2, x = 1**. Jumlahkan per kelompok untuk mendapat satu angka.",
            "rwx = 7, r-x = 5, r-- = 4, jadi `rwxr-xr--` adalah **754**. Perintah `chmod 754 berkas` mengaturnya.",
          ],
          table: {
            headers: ["Mode", "Pemilik", "Grup", "Lainnya"],
            rows: [["644", "rw-", "r--", "r--"], ["755", "rwx", "r-x", "r-x"], ["750", "rwx", "r-x", "---"], ["600", "rw-", "---", "---"]],
          },
        },
        {
          title: "Izin pada direktori",
          body: [
            "Untuk direktori, artinya berbeda. **r**: boleh melihat daftar isi (ls). **w**: boleh membuat atau menghapus berkas di dalamnya. **x**: boleh masuk dan melewati direktori itu (cd).",
            "Untuk membuka berkas, kamu butuh izin **x pada setiap direktori di atasnya**, ditambah izin r pada berkasnya. Tanpa x di salah satu direktori induk, berkas tidak terjangkau meski izin berkasnya terbuka lebar.",
          ],
          kernel: { text: "Coba di simulasi: cabut x dari /home/mahasiswa untuk dosen, lalu lihat tugas.txt tidak bisa dibuka.", expr: "menunjuk" },
        },
        {
          title: "ACL di Windows",
          body: [
            "Windows memakai **ACL (Access Control List)**: daftar aturan yang menyebut pengguna atau grup tertentu beserta hak aksesnya. Lebih detail daripada tiga kelompok rwx, tapi lebih rumit.",
            "Linux juga punya ACL tambahan (setfacl) untuk kebutuhan yang tidak cukup dengan u, g, dan o.",
          ],
          terms: ["ACL"],
        },
        {
          title: "Berbagi dan penguncian berkas",
          body: [
            "Jika beberapa proses memakai berkas yang sama, perlu kunci. **Shared lock** boleh dipegang banyak pembaca sekaligus. **Exclusive lock** hanya untuk satu penulis dan menahan semua yang lain.",
            "**Mandatory lock** dipaksakan OS. **Advisory lock** hanya berlaku jika semua program mau memeriksanya. Linux umumnya memakai advisory lock.",
          ],
          terms: ["shared lock", "exclusive lock"],
        },
        {
          title: "Atur izinnya sendiri",
          body: ["Ubah kotak centang izin atau ketik mode oktal, lalu pilih pengguna lain dan lihat siapa yang boleh apa."],
          sim: { id: "berkas" },
          kernel: { text: "Pilih tugas.txt, ganti pengguna jadi tamu, lalu beri izin baca untuk lainnya.", expr: "menunjuk" },
        },
      ],
      questions: [
        short("berkas-3-q1", "Berapa mode oktal untuk izin rwxr-x---?", ["750"],
          "rwx = 7, r-x = 5, --- = 0, sehingga 750.",
          "Hitung per kelompok: r=4, w=2, x=1.", "Pemilik 7, grup 5, lainnya 0.", { placeholder: "tiga angka" }),
        short("berkas-3-q2", "Berapa mode oktal untuk izin rw-r--r--?", ["644"],
          "rw- = 6, r-- = 4, r-- = 4, sehingga 644.",
          "rw- adalah 4 + 2.", "Pemilik 6, grup 4, lainnya 4.", { placeholder: "tiga angka" }),
        mcq("berkas-3-q3", "Apa arti perintah chmod 600 rahasia.txt?", ["Semua pengguna boleh membaca", "Hanya pemilik yang boleh membaca dan menulis", "Hanya pemilik yang boleh menjalankan", "Berkas dihapus"], 1,
          "6 = rw- untuk pemilik, dan 0 berarti grup dan lainnya tidak punya izin apa pun.",
          "Uraikan 6, 0, 0.", "Angka 6 adalah r + w."),
        tf("berkas-3-q4", "Untuk membuka sebuah berkas, kamu juga butuh izin x pada semua direktori di atasnya.", true,
          "Tanpa izin x pada direktori induk, jalur menuju berkas tidak bisa dilewati.",
          "Bayangkan berkas di dalam ruangan terkunci.", "Direktori harus bisa dilewati (x)."),
        match("berkas-3-q5", "Cocokkan izin pada direktori dengan artinya.",
          [["r", "Boleh melihat daftar isi"], ["w", "Boleh membuat atau menghapus berkas di dalamnya"], ["x", "Boleh masuk dan melewati direktori"]],
          "Izin pada direktori maknanya berbeda dari izin pada berkas biasa.",
          "x berkaitan dengan cd.", "w mengubah isi daftar direktori."),
        mcq("berkas-3-q6", "Jenis kunci yang boleh dipegang banyak pembaca sekaligus adalah ...", ["Exclusive lock", "Shared lock", "Mandatory lock", "Write lock"], 1,
          "Shared lock mengizinkan banyak pembaca. Exclusive lock hanya satu penulis.",
          "Kata kuncinya berbagi.", "Shared berarti dibagi bersama."),
      ],
    }),
  ],
};
