import type { SimId } from "@/content/types";

export const SIM_META: { id: SimId; title: string; blurb: string }[] = [
  { id: "cpu", title: "Penjadwalan CPU", blurb: "FCFS, SJF, SRTF, Priority, Round Robin dengan Gantt chart." },
  { id: "fork", title: "Proses dan fork()", blurb: "Pohon proses dan diagram state proses." },
  { id: "memori", title: "Manajemen memori", blurb: "Partisi, paging, dan page replacement." },
  { id: "disk", title: "Disk dan RAID", blurb: "Disk scheduling dan ketahanan RAID 0, 1, 5." },
  { id: "thread", title: "Thread dan race condition", blurb: "Bagi tugas ke banyak core, lalu lihat kenapa counter++ bisa salah." },
  { id: "io", title: "Polling, interrupt, DMA", blurb: "Bandingkan beban CPU tiga cara memindahkan data I/O." },
  { id: "berkas", title: "Berkas dan izin", blurb: "Izin rwx, chmod, dan akses per pengguna." },
];
