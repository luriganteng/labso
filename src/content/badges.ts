export type BadgeDef = { id: string; title: string; desc: string; emoji: string };

export const BADGES: BadgeDef[] = [
  { id: "langkah-pertama", title: "Langkah Pertama", desc: "Selesaikan pelajaran pertama.", emoji: "👣" },
  { id: "rajin-3", title: "Rajin 3 Hari", desc: "Belajar 3 hari berturut-turut.", emoji: "🔥" },
  { id: "rajin-7", title: "Rajin 7 Hari", desc: "Belajar 7 hari berturut-turut.", emoji: "🌋" },
  { id: "sempurna", title: "Sempurna", desc: "Selesaikan pelajaran tanpa satu pun salah.", emoji: "💯" },
  { id: "ahli-fork", title: "Ahli Fork", desc: "Tamatkan unit Proses.", emoji: "🍴" },
  { id: "penjahit-thread", title: "Penjahit Thread", desc: "Tamatkan unit Thread.", emoji: "🧵" },
  { id: "penjadwal-handal", title: "Penjadwal Handal", desc: "Tamatkan unit Penjadwalan CPU.", emoji: "⏱️" },
  { id: "pemburu-page-fault", title: "Pemburu Page Fault", desc: "Tamatkan unit Memori.", emoji: "🧠" },
  { id: "penjaga-berkas", title: "Penjaga Berkas", desc: "Tamatkan unit Berkas.", emoji: "🗂️" },
  { id: "penjaga-data", title: "Penjaga Data", desc: "Tamatkan unit Media Penyimpanan.", emoji: "💽" },
  { id: "master-io", title: "Master I/O", desc: "Tamatkan unit Manajemen I/O.", emoji: "🔌" },
  { id: "lulusan-so", title: "Lulusan SO", desc: "Tamatkan semua unit.", emoji: "🎓" },
];

export const BADGE_MAP = Object.fromEntries(BADGES.map((b) => [b.id, b]));
