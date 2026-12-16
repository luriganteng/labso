import { calc, lesson, mcq, match, tf } from "../build";
import type { Unit } from "../types";

const SET_A: [number, number, number][] = [[0, 7, 2], [2, 4, 1], [4, 1, 3], [5, 4, 2]];

export const penjadwalan: Unit = {
  id: "penjadwalan",
  title: "Penjadwalan CPU",
  blurb: "Siapa yang dapat CPU berikutnya? FCFS, SJF, Round Robin, dan Priority.",
  cpmk: "CPMK-7",
  minggu: "Minggu 6-7",
  accent: 3,
  lessons: [
    lesson({
      id: "penjadwalan-1",
      title: "Mengapa perlu penjadwalan?",
      blurb: "Tujuan penjadwalan dan cara mengukur kualitasnya.",
      kind: "materi",
      cards: [
        {
          title: "Satu CPU, banyak antrean",
          body: [
            "Di ready queue biasanya ada banyak proses yang siap berjalan, tapi CPU hanya satu per inti. **Scheduler** memilih proses mana yang mendapat CPU berikutnya.",
            "Pilihan itu memengaruhi seberapa cepat program terasa, seberapa adil pembagian CPU, dan seberapa sibuk CPU dimanfaatkan.",
          ],
          terms: ["scheduler", "ready queue"],
        },
        {
          title: "CPU burst dan I/O burst",
          body: [
            "Proses bergantian antara menghitung (**CPU burst**) dan menunggu I/O (**I/O burst**). Proses yang banyak I/O punya CPU burst pendek, proses yang banyak menghitung punya CPU burst panjang.",
            "Penjadwalan CPU bekerja pada CPU burst inilah, sehingga \"burst time\" dalam soal berarti lama proses butuh CPU.",
          ],
        },
        {
          title: "Preemptive dan non-preemptive",
          body: [
            "**Non-preemptive**: setelah mendapat CPU, proses memegangnya sampai selesai atau pindah ke Waiting. CPU tidak diambil paksa.",
            "**Preemptive**: OS boleh mengambil CPU di tengah jalan, misalnya karena jatah waktu habis atau ada proses yang lebih penting datang.",
          ],
          kernel: { text: "Sebagian besar OS modern memakai penjadwalan preemptive supaya satu proses tidak memonopoli CPU.", expr: "menunjuk" },
        },
        {
          title: "Ukuran kinerja",
          body: ["Lima ukuran yang sering dipakai. Dalam soal hitung, tiga yang terakhir paling sering muncul."],
          table: {
            headers: ["Ukuran", "Arti", "Rumus"],
            rows: [
              ["CPU utilization", "Persentase waktu CPU sibuk", "waktu sibuk / total waktu"],
              ["Throughput", "Jumlah proses selesai per satuan waktu", "proses selesai / waktu"],
              ["Turnaround time", "Dari datang sampai selesai", "selesai - datang"],
              ["Waiting time", "Total waktu menunggu di ready queue", "turnaround - burst"],
              ["Response time", "Dari datang sampai pertama kali dapat CPU", "mulai pertama - datang"],
            ],
          },
          terms: ["turnaround time", "waiting time", "response time"],
        },
        {
          title: "Contoh hitung",
          body: [
            "Sebuah proses datang pada t=2, butuh CPU 6 satuan, dan selesai pada t=14.",
            "Turnaround = 14 - 2 = 12. Waiting = 12 - 6 = 6. Selama 6 satuan itu proses tidak mengerjakan apa pun karena menunggu giliran.",
          ],
          kernel: { text: "Rumus waiting time akan kamu pakai terus di semua algoritma berikutnya.", expr: "senang" },
        },
      ],
      questions: [
        mcq("penjadwalan-1-q1", "Total waktu yang dihabiskan proses menunggu di ready queue disebut ...", ["Turnaround time", "Waiting time", "Response time", "Throughput"], 1,
          "Waiting time adalah waktu menunggu di ready queue, tidak termasuk waktu saat proses sedang berjalan.",
          "Bukan total sejak datang sampai selesai.", "Hanya waktu menunggu giliran CPU."),
        calc("penjadwalan-1-q2", "Proses datang pada t=2, burst 6, dan selesai pada t=14. Berapa turnaround time-nya?", { kind: "const", value: 12 },
          "Turnaround = selesai - datang = 14 - 2 = {ans}.",
          "Hitung dari saat datang.", "14 dikurangi 2.", { unit: "satuan waktu" }),
        calc("penjadwalan-1-q3", "Proses yang sama (datang t=2, burst 6, selesai t=14). Berapa waiting time-nya?", { kind: "const", value: 6 },
          "Waiting = turnaround - burst = 12 - 6 = {ans}.",
          "Turnaround dikurangi burst.", "Turnaround-nya 12.", { unit: "satuan waktu" }),
        tf("penjadwalan-1-q4", "Pada penjadwalan non-preemptive, CPU tidak diambil paksa dari proses yang sedang berjalan.", true,
          "Proses melepas CPU hanya saat selesai atau pindah ke Waiting karena I/O.",
          "Awalan non berarti tidak.", "Tidak ada pengambilan paksa."),
        match("penjadwalan-1-q5", "Cocokkan ukuran kinerja dengan artinya.",
          [["Turnaround time", "Dari datang sampai selesai"], ["Waiting time", "Waktu menunggu di ready queue"], ["Response time", "Dari datang sampai pertama dapat CPU"], ["Throughput", "Jumlah proses selesai per waktu"]],
          "Turnaround mencakup semuanya, waiting hanya menunggu, response hanya sampai pertama dilayani.",
          "Turnaround adalah yang paling panjang rentangnya.", "Response berhenti di CPU pertama."),
        mcq("penjadwalan-1-q6", "Pada sistem non-preemptive, kapan scheduler memilih proses baru?", ["Setiap 1 milidetik", "Saat proses yang berjalan selesai atau pindah ke Waiting", "Saat ada proses baru dengan burst lebih pendek", "Saat memori penuh"], 1,
          "Tanpa pengambilan paksa, scheduler baru beraksi ketika CPU dilepas oleh prosesnya sendiri.",
          "CPU tidak diambil paksa.", "Menunggu proses melepas CPU."),
      ],
    }),

    lesson({
      id: "penjadwalan-2",
      title: "FCFS dan SJF",
      blurb: "Yang datang dulu dilayani dulu, atau yang paling pendek dulu.",
      kind: "materi",
      cards: [
        {
          title: "FCFS: First Come, First Served",
          body: [
            "Proses dilayani sesuai urutan datang, seperti antrean kasir. Algoritmanya non-preemptive dan sangat sederhana.",
            "Kelemahannya: proses pendek bisa terjebak di belakang proses panjang. Ini disebut **convoy effect**.",
          ],
          table: {
            headers: ["Proses", "Burst", "Waiting"],
            rows: [["P1", 24, 0], ["P2", 3, 24], ["P3", 3, 27]],
          },
          terms: ["FCFS", "convoy effect"],
        },
        {
          title: "Urutan menentukan hasil",
          body: [
            "Dengan urutan P1, P2, P3, rata-rata waiting time = (0 + 24 + 27) / 3 = **17**.",
            "Jika urutannya P2, P3, P1, waiting menjadi 0, 3, dan 6 dengan rata-rata **3**. Burst-nya sama, hanya urutannya yang berubah.",
          ],
          kernel: { text: "Selisih 17 melawan 3 itu hanya karena urutan. Itu alasan SJF ada.", expr: "menunjuk" },
        },
        {
          title: "SJF: Shortest Job First",
          body: [
            "Saat CPU bebas, pilih proses dengan burst **paling pendek**. Secara matematis, SJF menghasilkan rata-rata waiting time paling kecil.",
            "Masalahnya dua: panjang burst berikutnya **tidak diketahui** sebelumnya (hanya bisa diperkirakan dari riwayat), dan proses panjang bisa **starvation** jika proses pendek terus berdatangan.",
          ],
          terms: ["SJF", "starvation"],
        },
        {
          title: "SRTF: SJF yang preemptive",
          body: [
            "Pada **SRTF (Shortest Remaining Time First)**, saat proses baru datang dan sisa burst-nya lebih kecil dari sisa proses yang sedang berjalan, CPU langsung diambil.",
            "Untuk P1 (0, 8), P2 (1, 4), P3 (2, 9), P4 (3, 5): SJF non-preemptive menghasilkan rata-rata waiting 7,75, sedangkan SRTF 6,5.",
          ],
        },
        {
          title: "Bandingkan di simulasi",
          body: ["Jalankan data bawaan dengan SJF, lalu ganti ke FCFS dan lihat perbedaan Gantt chart-nya."],
          sim: { id: "cpu", preset: "sjf" },
          kernel: { text: "Ganti algoritma di dropdown tanpa mengubah data. Lihat siapa yang paling lama menunggu.", expr: "menunjuk" },
        },
      ],
      questions: [
        mcq("penjadwalan-2-q1", "Proses pendek terjebak menunggu di belakang proses panjang pada FCFS. Fenomena ini disebut ...", ["Starvation", "Thrashing", "Convoy effect", "Deadlock"], 2,
          "Convoy effect membuat banyak proses pendek menunggu satu proses panjang selesai.",
          "Seperti iring-iringan kendaraan di belakang truk lambat.", "Namanya mengandung kata convoy."),
        calc("penjadwalan-2-q2", "Tiga proses datang pada t=0 dengan burst 5, 3, dan 2 (urutan P1, P2, P3). Berapa rata-rata waiting time dengan FCFS?", { kind: "sched", algo: "FCFS", procs: [[0, 5, 1], [0, 3, 1], [0, 2, 1]], metric: "wt" },
          "Waiting P1 = 0, P2 = 5, P3 = 8. Rata-ratanya (0 + 5 + 8) / 3 = {ans}.",
          "Waiting tiap proses sama dengan total burst proses sebelumnya.", "P2 menunggu 5, P3 menunggu 5 + 3.", { unit: "satuan waktu", decimals: 2 }),
        calc("penjadwalan-2-q3", "Data yang sama (burst 5, 3, 2, semua datang t=0). Berapa rata-rata waiting time dengan SJF?", { kind: "sched", algo: "SJF", procs: [[0, 5, 1], [0, 3, 1], [0, 2, 1]], metric: "wt" },
          "SJF mengerjakan P3 (2), P2 (3), lalu P1 (5). Waiting P3 = 0, P2 = 2, P1 = 5. Rata-ratanya 7 / 3 = {ans}.",
          "Urutkan dari burst terkecil.", "Urutannya P3, P2, P1.", { unit: "satuan waktu", decimals: 2 }),
        tf("penjadwalan-2-q4", "SJF bisa menyebabkan starvation pada proses dengan burst panjang.", true,
          "Jika proses pendek terus datang, proses panjang tidak pernah terpilih.",
          "Apa yang terjadi pada proses panjang jika yang pendek terus berdatangan?", "Ia terus dilewati."),
        mcq("penjadwalan-2-q5", "Apa kesulitan praktis utama menerapkan SJF?", ["Terlalu lambat dihitung", "Panjang CPU burst berikutnya tidak diketahui sebelumnya", "Hanya bisa dipakai di satu inti", "Membutuhkan memori sangat besar"], 1,
          "OS hanya bisa memperkirakan burst berikutnya dari riwayat burst sebelumnya.",
          "Apa yang harus diketahui SJF untuk memilih?", "Lama proses akan memakai CPU."),
        calc("penjadwalan-2-q6", "P1 (datang 0, burst 8), P2 (1, 4), P3 (2, 9), P4 (3, 5). Berapa rata-rata waiting time dengan SRTF?", { kind: "sched", algo: "SRTF", procs: [[0, 8, 1], [1, 4, 2], [2, 9, 3], [3, 5, 4]], metric: "wt" },
          "P1 menunggu 9, P2 0, P3 15, P4 2. Total 26, dibagi 4 = {ans}.",
          "P1 disela P2 yang lebih pendek.", "Pakai simulasi SRTF kalau mau mencocokkan.", { unit: "satuan waktu", decimals: 2 }),
      ],
    }),

    lesson({
      id: "penjadwalan-3",
      title: "Round Robin dan Priority",
      blurb: "Giliran bergantian dengan jatah waktu, dan penjadwalan berdasarkan prioritas.",
      kind: "materi",
      cards: [
        {
          title: "Round Robin",
          body: [
            "Setiap proses mendapat jatah CPU sebesar **time quantum**. Jika belum selesai saat jatah habis, proses dipindah ke ujung belakang ready queue dan proses berikutnya dilayani.",
            "Round Robin bersifat preemptive, adil, dan memberi response time yang baik. Cocok untuk sistem interaktif.",
          ],
          terms: ["time quantum", "Round Robin"],
        },
        {
          title: "Contoh quantum 4",
          body: [
            "P1 (24), P2 (3), P3 (3), semua datang t=0. Urutan: P1 berjalan 0-4, P2 4-7 (selesai), P3 7-10 (selesai), lalu P1 10-30.",
            "Waiting P1 = 6, P2 = 4, P3 = 7, rata-rata **5,67**. Jauh lebih baik dari FCFS (17) untuk data yang sama.",
          ],
        },
        {
          title: "Memilih quantum",
          body: [
            "Quantum **terlalu besar**: setiap proses selesai sebelum jatahnya habis, perilakunya mirip FCFS.",
            "Quantum **terlalu kecil**: terlalu banyak context switch, dan sebagian besar waktu terbuang untuk berpindah. Aturan praktis: sekitar 80% CPU burst sebaiknya lebih pendek dari quantum.",
          ],
          kernel: { text: "Ingat context switch dari unit Proses. Di sinilah biayanya terasa.", expr: "berpikir" },
        },
        {
          title: "Priority scheduling",
          body: [
            "Setiap proses punya prioritas, dan CPU diberikan ke yang prioritasnya tertinggi. Pada soal di sini, **angka kecil berarti prioritas tinggi**.",
            "Bisa non-preemptive (menunggu proses berjalan selesai) atau preemptive (proses prioritas lebih tinggi yang baru datang langsung menyela).",
          ],
        },
        {
          title: "Starvation dan aging",
          body: [
            "Proses berprioritas rendah bisa **starvation** jika proses berprioritas tinggi terus datang.",
            "Solusinya **aging**: prioritas proses dinaikkan sedikit demi sedikit selama ia menunggu, sehingga pada akhirnya ia pasti terlayani.",
          ],
          terms: ["aging", "starvation"],
        },
        {
          title: "Coba Round Robin",
          body: ["Jalankan contoh quantum 4, lalu ubah quantum menjadi 1 dan 30."],
          sim: { id: "cpu", preset: "rr" },
          kernel: { text: "Ubah quantum jadi 1, lalu 30. Perhatikan jumlah context switch di hasilnya.", expr: "menunjuk" },
        },
      ],
      questions: [
        mcq("penjadwalan-3-q1", "Jika time quantum Round Robin dibuat sangat besar, perilakunya mendekati ...", ["SJF", "FCFS", "Priority", "SRTF"], 1,
          "Setiap proses selesai sebelum jatahnya habis, sehingga urutannya sama dengan urutan datang.",
          "Tidak ada yang sempat dipotong jatahnya.", "Yang dilayani sesuai urutan datang."),
        calc("penjadwalan-3-q2", "P1 (burst 24), P2 (3), P3 (3), semua datang t=0. Berapa rata-rata waiting time dengan Round Robin quantum 4?", { kind: "sched", algo: "RR", q: 4, procs: [[0, 24, 1], [0, 3, 2], [0, 3, 3]], metric: "wt" },
          "Waiting P1 = 6, P2 = 4, P3 = 7. Rata-ratanya 17 / 3 = {ans}.",
          "P1 berjalan 4 satuan lalu giliran P2 dan P3.", "P1 menunggu saat P2 dan P3 dilayani, yaitu 3 + 3 = 6.", { unit: "satuan waktu", decimals: 2 }),
        calc("penjadwalan-3-q3", "Semua datang t=0: P1 (burst 10, prioritas 3), P2 (1, prioritas 1), P3 (2, prioritas 4), P4 (1, prioritas 5), P5 (5, prioritas 2). Berapa rata-rata waiting time dengan Priority non-preemptive (angka kecil = prioritas tinggi)?", { kind: "sched", algo: "PRIO", procs: [[0, 10, 3], [0, 1, 1], [0, 2, 4], [0, 1, 5], [0, 5, 2]], metric: "wt" },
          "Urutan berjalan P2, P5, P1, P3, P4. Waiting P1 sampai P5 berturut-turut 6, 0, 16, 18, 1, total 41, rata-ratanya {ans}.",
          "Urutkan dari prioritas terkecil.", "Urutan: P2, P5, P1, P3, P4.", { unit: "satuan waktu", decimals: 2 }),
        tf("penjadwalan-3-q4", "Round Robin termasuk penjadwalan non-preemptive.", false,
          "Round Robin mengambil CPU dari proses saat time quantum habis, jadi ia preemptive.",
          "Apa yang terjadi saat quantum habis?", "CPU diambil paksa."),
        mcq("penjadwalan-3-q5", "Teknik menaikkan prioritas proses yang lama menunggu untuk mencegah starvation disebut ...", ["Aging", "Paging", "Swapping", "Spooling"], 0,
          "Aging membuat proses yang menunggu lama pelan-pelan mendapat prioritas lebih tinggi.",
          "Artinya menua: makin lama menunggu, makin penting.", "Dalam bahasa Inggris aging."),
        mcq("penjadwalan-3-q6", "Apa akibat time quantum yang terlalu kecil pada Round Robin?", ["Proses tidak pernah selesai", "Terlalu banyak context switch sehingga overhead besar", "Response time memburuk drastis tanpa alasan", "Prioritas ikut berubah"], 1,
          "Setiap pergantian proses butuh waktu untuk menyimpan dan memuat state. Jika quantum sangat kecil, waktu itu mendominasi.",
          "Ingat biaya context switch.", "Kebanyakan berpindah, sedikit bekerja."),
      ],
    }),

    lesson({
      id: "penjadwalan-4",
      title: "Simulasi: bandingkan algoritma",
      blurb: "Jalankan data yang sama dengan algoritma berbeda dan bandingkan hasilnya.",
      kind: "simulasi",
      cards: [
        {
          title: "Cara membandingkan dengan adil",
          body: [
            "Pakai **data yang sama** untuk semua algoritma, lalu bandingkan rata-rata waiting time, turnaround time, dan jumlah context switch.",
            "Data pada pelajaran ini: P1 (datang 0, burst 7), P2 (2, 4), P3 (4, 1), P4 (5, 4). Masukkan di simulasi untuk mencocokkan jawabanmu.",
          ],
          table: {
            headers: ["Proses", "Datang", "Burst", "Prioritas"],
            rows: [["P1", 0, 7, 2], ["P2", 2, 4, 1], ["P3", 4, 1, 3], ["P4", 5, 4, 2]],
          },
        },
        {
          title: "Ubah data dan algoritma",
          body: ["Isi tabel proses di simulasi dengan data di atas, lalu coba FCFS, SJF, SRTF, dan Round Robin."],
          sim: { id: "cpu", preset: "fcfs" },
          kernel: { text: "Pilih Atur sendiri di Contoh soal, lalu isi tabelnya. Bandingkan rata-rata waiting tiap algoritma.", expr: "menunjuk" },
        },
        {
          title: "Tidak ada algoritma yang selalu menang",
          body: ["Pilih algoritma berdasarkan tujuan sistemnya."],
          table: {
            headers: ["Algoritma", "Kuat di", "Lemah di"],
            rows: [
              ["FCFS", "Sederhana, adil menurut urutan datang", "Convoy effect"],
              ["SJF / SRTF", "Rata-rata waiting paling kecil", "Starvation, burst perlu diperkirakan"],
              ["Round Robin", "Response time baik, adil", "Context switch jika quantum kecil"],
              ["Priority", "Mengutamakan yang penting", "Starvation tanpa aging"],
            ],
          },
        },
        {
          title: "Memilih untuk situasi nyata",
          body: [
            "**Sistem interaktif** (laptop, ponsel) memakai varian Round Robin dan prioritas supaya respons cepat. **Sistem batch** menekankan throughput dan sering memakai varian SJF atau FCFS.",
            "OS nyata biasanya menggabungkan beberapa pendekatan, misalnya antrean berprioritas yang di dalamnya memakai Round Robin.",
          ],
        },
      ],
      questions: [
        calc("penjadwalan-4-q1", "P1 (0, 7), P2 (2, 4), P3 (4, 1), P4 (5, 4). Berapa rata-rata waiting time dengan FCFS?", { kind: "sched", algo: "FCFS", procs: SET_A, metric: "wt" },
          "Urutan P1, P2, P3, P4 dengan waiting 0, 5, 7, 7. Rata-ratanya {ans}.",
          "Urutkan sesuai waktu datang.", "Waiting = waktu mulai - waktu datang.", { unit: "satuan waktu", decimals: 2 }),
        calc("penjadwalan-4-q2", "Data yang sama. Berapa rata-rata waiting time dengan SJF non-preemptive?", { kind: "sched", algo: "SJF", procs: SET_A, metric: "wt" },
          "Setelah P1 selesai di t=7, SJF memilih P3 (1), lalu P2, lalu P4. Rata-rata waiting {ans}.",
          "Setelah P1 selesai, pilih yang burst-nya terpendek di antara yang sudah datang.", "Urutan: P1, P3, P2, P4.", { unit: "satuan waktu", decimals: 2 }),
        calc("penjadwalan-4-q3", "Data yang sama. Berapa rata-rata waiting time dengan SRTF?", { kind: "sched", algo: "SRTF", procs: SET_A, metric: "wt" },
          "SRTF memberi rata-rata waiting {ans}, paling kecil dari ketiganya karena proses pendek boleh menyela.",
          "P1 akan disela proses yang sisa burst-nya lebih kecil.", "Coba jalankan di simulasi dan baca hasilnya.", { unit: "satuan waktu", decimals: 2 }),
        calc("penjadwalan-4-q4", "Data yang sama dengan Round Robin quantum 3. Berapa rata-rata turnaround time?", { kind: "sched", algo: "RR", q: 3, procs: SET_A, metric: "tat" },
          "Hasilnya {ans}. Turnaround dihitung dari waktu datang sampai selesai tiap proses.",
          "Turnaround = selesai - datang.", "Jalankan di simulasi untuk melihat waktu selesai tiap proses.", { unit: "satuan waktu", decimals: 2 }),
        mcq("penjadwalan-4-q5", "Untuk sistem interaktif yang mengutamakan respons cepat, algoritma dasar yang paling cocok adalah ...", ["FCFS", "SJF non-preemptive", "Round Robin", "Priority tanpa aging"], 2,
          "Round Robin memberi setiap proses giliran dalam waktu singkat, sehingga tidak ada yang menunggu lama sebelum dilayani pertama kali.",
          "Pilih yang membagi CPU bergantian.", "Time quantum membuat semua dapat giliran."),
        match("penjadwalan-4-q6", "Cocokkan algoritma dengan cirinya.",
          [["FCFS", "Convoy effect"], ["SJF", "Rata-rata waiting paling kecil"], ["Round Robin", "Memakai time quantum"], ["Priority", "Butuh aging"]],
          "Setiap algoritma punya ciri khas dan kelemahan utamanya sendiri.",
          "Satu algoritma identik dengan kata quantum.", "Aging menyelesaikan starvation pada prioritas."),
      ],
    }),
  ],
};
