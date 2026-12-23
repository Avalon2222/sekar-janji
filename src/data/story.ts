import type { StopId } from "../film/timeline.ts";
import { afternoonPlan, sunTimes } from "../lib/sun.ts";
import { clockText } from "../lib/format.ts";
import type { Text } from "../lib/types.ts";
import { venueById } from "./venues.ts";

/**
 * Teks adegan scroll. Ceritanya mengikuti satu pernikahan contoh di Tebing Karang Uluwatu,
 * 17 Juli 2027, dari kunjungan pertama ke studio sampai pesta malam.
 */
export const storyDate = "2027-07-17";
const cliff = venueById("uluwatu");
const sun = sunTimes(storyDate, cliff.lat, cliff.lon, cliff.utc);
export const storyPlan = afternoonPlan(sun);
export const storySunset = sun.sunset;

const at = (minutes: number): Text => ({ id: `${clockText(minutes, "id")} WITA`, en: `${clockText(minutes, "en")} WITA` });
const vows = at(storyPlan.vows);
const dinner = at(storyPlan.dinner);

export type Caption = {
  id: StopId;
  /** Hitung mundur yang tampil di penunjuk waktu. */
  count: Text;
  kicker: Text;
  title: Text;
  /** Bagian judul yang ditulis miring. */
  accent?: Text;
  body: Text;
  facts: { value: Text; label: Text }[];
};

export const captions: Caption[] = [
  {
    id: "studio",
    count: { id: "H-240", en: "240 days out" },
    kicker: { id: "Rumah Sekar, Jimbaran", en: "Rumah Sekar, Jimbaran" },
    title: { id: "Semua dimulai dari satu pintu.", en: "It all starts at one door." },
    body: { id: "Rumah studio kami di Jimbaran. Datang berdua, bawa ceritanya, teh serai sudah kami seduh.", en: "Our studio house in Jimbaran. Come as two, bring the story, the lemongrass tea is ready." },
    facts: [],
  },
  {
    id: "ruang",
    count: { id: "H-240", en: "240 days out" },
    kicker: { id: "Pertemuan pertama · 10.00 WITA", en: "First meeting · 10:00 AM WITA" },
    title: { id: "Masuk, duduk, cerita dulu.", en: "Come in, sit down, tell us first." },
    body: {
      id: "Tidak ada brosur di pertemuan pertama. Kami mendengarkan: bagaimana kalian bertemu, siapa yang wajib hadir, dan suasana apa yang kalian bayangkan.",
      en: "No brochures at the first meeting. We listen: how you met, who has to be there, and the mood you picture.",
    },
    facts: [
      { value: { id: "90 menit", en: "90 minutes" }, label: { id: "pertemuan pertama, tanpa biaya", en: "first meeting, free of charge" } },
      { value: { id: "1 perencana", en: "1 planner" }, label: { id: "mendampingi sampai hari-H", en: "with you until the day" } },
    ],
  },
  {
    id: "temu",
    count: { id: "H-238", en: "238 days out" },
    kicker: { id: "Ruang konsultasi", en: "Consultation room" },
    title: { id: "Lalu semua angka dibuka.", en: "Then the numbers come out." },
    body: {
      id: "Jumlah tamu, anggaran, tanggal. Perencana kalian menaruh tiga skenario di atas meja, lengkap dengan apa yang didapat di tiap skenario.",
      en: "Guest count, budget, date. Your planner lays three scenarios on the table, each with what it gets you.",
    },
    facts: [
      { value: { id: "3 skenario", en: "3 scenarios" }, label: { id: "anggaran, tertulis dan terbuka", en: "budgets, written and open" } },
    ],
  },
  {
    id: "pilih",
    count: { id: "H-236", en: "236 days out" },
    kicker: { id: "Pilih paket", en: "Choose a package" },
    title: { id: "Kalian memilih, kami yang mengurus.", en: "You choose, we take it from there." },
    body: {
      id: "Empat paket, dari pendamping hari-H sampai pernikahan destinasi tiga hari. Ketuk salah satu untuk melihat hitungannya.",
      en: "Four packages, from day-of coordination to a three-day destination wedding. Tap one to see the numbers.",
    },
    facts: [],
  },
  {
    id: "tebing",
    count: { id: "H-210", en: "210 days out" },
    kicker: { id: "Survei venue · Uluwatu", en: "Venue visit · Uluwatu" },
    title: { id: "Tempatnya: 70 meter di atas Samudra Hindia.", en: "The place: 70 metres above the Indian Ocean." },
    body: {
      id: "Kami survei bersama: arah matahari, akses tamu, angin, sampai rencana kalau hujan. Tanggal dikunci hari itu juga.",
      en: "We visit together: the sun's path, guest access, the wind, and the plan if it rains. The date is locked that same day.",
    },
    facts: [
      { value: { id: "9 venue", en: "9 venues" }, label: { id: "pilihan dari Bali sampai Labuan Bajo", en: "curated from Bali to Labuan Bajo" } },
    ],
  },
  {
    id: "altar",
    count: { id: "H-1", en: "1 day out" },
    kicker: { id: "Sehari sebelumnya · 16.00 WITA", en: "The day before · 4:00 PM WITA" },
    title: { id: "Semuanya sudah berdiri.", en: "Everything already stands." },
    body: {
      id: "150 kursi, satu gapura bunga, 12 kru. Suara dan cahaya dicek dua kali, dan susunan acara sudah di tangan setiap vendor.",
      en: "150 chairs, one flower arch, a crew of 12. Sound and light are checked twice, and every vendor holds the run of show.",
    },
    facts: [
      { value: { id: "12 kru", en: "12 crew" }, label: { id: "di lapangan sejak pagi", en: "on site since morning" } },
      { value: { id: "2 kali", en: "Twice" }, label: { id: "cek suara dan cahaya", en: "sound and light checks" } },
    ],
  },
  {
    id: "janji",
    count: { id: "Hari-H", en: "The day" },
    kicker: { id: `Janji · ${vows.id}`, en: `Vows · ${vows.en}` },
    title: { id: "Dan kalian", en: "And you" },
    accent: { id: "bilang ya.", en: "say yes." },
    body: {
      id: "Janji diucapkan 35 menit sebelum matahari terbenam. Jamnya kami hitung dari tanggal dan letak venue, supaya cahayanya jatuh tepat di wajah kalian.",
      en: "Vows are spoken 35 minutes before sunset. We work the hour out from the date and the venue's position, so the light lands on your faces.",
    },
    facts: [
      { value: at(storySunset), label: { id: "matahari terbenam hari itu", en: "sunset that day" } },
    ],
  },
  {
    id: "jamuan",
    count: { id: "Hari-H", en: "The day" },
    kicker: { id: `Jamuan · ${dinner.id}`, en: `Dinner · ${dinner.en}` },
    title: { id: "Makan malam panjang di bawah lampu.", en: "A long dinner under the lights." },
    body: {
      id: "Meja disusun dari denah yang kalian setujui. Tamu langsung duduk, hidangan keluar bergiliran, dan tidak ada yang mencari-cari kursi.",
      en: "Tables follow the plan you approved. Guests sit straight down, courses arrive in turn, and nobody hunts for a seat.",
    },
    facts: [],
  },
  {
    id: "pesta",
    count: { id: "Hari-H", en: "The day" },
    kicker: { id: "Pesta · 21.30 WITA", en: "Party · 9:30 PM WITA" },
    title: { id: "Tarian pertama, kembang api terakhir.", en: "First dance, last sparkler." },
    body: { id: "Tugas kalian malam ini cuma satu: menikmatinya.", en: "You have one job tonight: enjoy it." },
    facts: [],
  },
];

/** Babak untuk rel di tepi adegan: beberapa perhentian digabung menjadi satu babak. */
export const chapters: { id: string; name: Text; stops: StopId[] }[] = [
  { id: "studio", name: { id: "Studio", en: "Studio" }, stops: ["studio", "ruang"] },
  { id: "konsultasi", name: { id: "Konsultasi", en: "Consultation" }, stops: ["temu", "pilih"] },
  { id: "venue", name: { id: "Venue", en: "Venue" }, stops: ["tebing", "altar"] },
  { id: "janji", name: { id: "Janji", en: "Vows" }, stops: ["janji"] },
  { id: "pesta", name: { id: "Pesta", en: "Party" }, stops: ["jamuan", "pesta"] },
];
