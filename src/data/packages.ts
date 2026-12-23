import type { Text } from "../lib/types.ts";

export type PackageId = "harih" | "intim" | "klasik" | "destinasi";

export type Package = {
  id: PackageId;
  name: Text;
  /** Nama pendek untuk tombol kecil. */
  short: Text;
  tagline: Text;
  /** Biaya jasa perencanaan dan koordinasi, di luar biaya vendor. */
  fee: number;
  /** Jumlah tamu paling banyak yang ditangani paket ini. */
  maxGuests: number;
  /** Jarak ideal dari mulai bekerja sampai hari pernikahan, dalam hari. */
  lead: number;
  /** Jarak tersingkat yang masih bisa diterima lewat jalur cepat. */
  fastLead: number;
  /** Jumlah kru Sekar Janji di lapangan pada hari-H. */
  crew: number;
  /** Jumlah pertemuan perencanaan. */
  meetings: number;
  photo: string;
  forWhom: Text;
  includes: Text[];
};

export const packages: Package[] = [
  {
    id: "harih",
    name: { id: "Pendamping Hari-H", en: "Day-of Coordination" },
    short: { id: "Hari-H", en: "Day-of" },
    tagline: { id: "Kalian yang merancang, kami yang menjaga harinya.", en: "You plan it, we run the day." },
    fee: 18_000_000,
    maxGuests: 500,
    lead: 60,
    fastLead: 21,
    crew: 8,
    meetings: 3,
    photo: "paket-harih",
    forWhom: { id: "Pasangan yang vendornya sudah lengkap dan butuh tim lapangan.", en: "Couples whose vendors are booked and who need a field team." },
    includes: [
      { id: "Mulai bekerja 45 hari sebelum hari-H", en: "Work starts 45 days before the day" },
      { id: "Susunan acara menit per menit", en: "A minute-by-minute run of show" },
      { id: "Technical meeting dengan semua vendor", en: "A technical meeting with every vendor" },
      { id: "Gladi bersih dan 8 kru di hari-H", en: "Rehearsal and a crew of 8 on the day" },
    ],
  },
  {
    id: "intim",
    name: { id: "Intim", en: "Intimate" },
    short: { id: "Intim", en: "Intimate" },
    tagline: { id: "Pernikahan kecil yang terasa penuh.", en: "A small wedding that feels full." },
    fee: 38_000_000,
    maxGuests: 60,
    lead: 120,
    fastLead: 45,
    crew: 6,
    meetings: 6,
    photo: "paket-intim",
    forWhom: { id: "Sampai 60 tamu: keluarga inti dan sahabat terdekat.", en: "Up to 60 guests: close family and best friends." },
    includes: [
      { id: "Konsep, moodboard, dan kurasi vendor", en: "Concept, moodboard, and vendor curation" },
      { id: "Kelola anggaran dan jadwal pembayaran", en: "Budget and payment schedule management" },
      { id: "Survei venue bersama perencana", en: "Venue visits with your planner" },
      { id: "Gladi bersih dan 6 kru di hari-H", en: "Rehearsal and a crew of 6 on the day" },
    ],
  },
  {
    id: "klasik",
    name: { id: "Klasik", en: "Classic" },
    short: { id: "Klasik", en: "Classic" },
    tagline: { id: "Dari tanggal kosong sampai tamu terakhir pulang.", en: "From an empty date to the last guest leaving." },
    fee: 68_000_000,
    maxGuests: 500,
    lead: 240,
    fastLead: 90,
    crew: 12,
    meetings: 10,
    photo: "paket-klasik",
    forWhom: { id: "Perencanaan penuh untuk akad atau pemberkatan dan resepsi.", en: "Full planning for the ceremony and the reception." },
    includes: [
      { id: "Semua isi paket Intim", en: "Everything in Intimate" },
      { id: "Undangan digital, RSVP, dan denah meja", en: "Digital invitations, RSVP, and seating plan" },
      { id: "Pendampingan prosesi adat dan keluarga", en: "Guidance for traditional rites and family protocol" },
      { id: "Cicip menu, gladi rias, dan 12 kru di hari-H", en: "Menu tasting, makeup trial, and a crew of 12 on the day" },
    ],
  },
  {
    id: "destinasi",
    name: { id: "Destinasi", en: "Destination" },
    short: { id: "Destinasi", en: "Destination" },
    tagline: { id: "Tiga hari di tempat yang kalian impikan, tamu ikut terurus.", en: "Three days at your dream place, guests taken care of." },
    fee: 128_000_000,
    maxGuests: 200,
    lead: 300,
    fastLead: 120,
    crew: 14,
    meetings: 14,
    photo: "paket-destinasi",
    forWhom: { id: "Pernikahan di luar kota: Uluwatu, Ubud, Borobudur, sampai Labuan Bajo.", en: "Weddings away from home: Uluwatu, Ubud, Borobudur, all the way to Labuan Bajo." },
    includes: [
      { id: "Semua isi paket Klasik", en: "Everything in Classic" },
      { id: "Meja bantuan tamu: tiket, hotel, antar jemput", en: "A guest desk: flights, hotels, transfers" },
      { id: "Makan malam penyambutan dan acara hari ketiga", en: "Welcome dinner and a day-three farewell" },
      { id: "Izin lokasi, rencana hujan, dan 14 kru selama 3 hari", en: "Location permits, a rain plan, and a crew of 14 for 3 days" },
    ],
  },
];

export const packageById = (id: PackageId): Package => packages.find((item) => item.id === id)!;

/** Baris tabel perbandingan: true berarti termasuk, teks berarti termasuk dengan catatan. */
export const compareRows: { label: Text; values: Record<PackageId, boolean | Text> }[] = [
  {
    label: { id: "Mulai bekerja", en: "Work starts" },
    values: {
      harih: { id: "H-45", en: "45 days out" },
      intim: { id: "H-120", en: "120 days out" },
      klasik: { id: "H-240", en: "240 days out" },
      destinasi: { id: "H-300", en: "300 days out" },
    },
  },
  { label: { id: "Konsep dan moodboard", en: "Concept and moodboard" }, values: { harih: false, intim: true, klasik: true, destinasi: true } },
  { label: { id: "Kurasi dan negosiasi vendor", en: "Vendor curation and negotiation" }, values: { harih: false, intim: true, klasik: true, destinasi: true } },
  { label: { id: "Kelola anggaran", en: "Budget management" }, values: { harih: false, intim: true, klasik: true, destinasi: true } },
  { label: { id: "Undangan digital dan RSVP", en: "Digital invitations and RSVP" }, values: { harih: false, intim: false, klasik: true, destinasi: true } },
  { label: { id: "Pendampingan prosesi adat", en: "Traditional rites guidance" }, values: { harih: { id: "Hari-H saja", en: "On the day only" }, intim: true, klasik: true, destinasi: true } },
  { label: { id: "Technical meeting dan gladi bersih", en: "Technical meeting and rehearsal" }, values: { harih: true, intim: true, klasik: true, destinasi: true } },
  { label: { id: "Meja bantuan tamu luar kota", en: "Out-of-town guest desk" }, values: { harih: false, intim: false, klasik: false, destinasi: true } },
  {
    label: { id: "Kru di hari-H", en: "Crew on the day" },
    values: {
      harih: { id: "8 orang", en: "8 people" },
      intim: { id: "6 orang", en: "6 people" },
      klasik: { id: "12 orang", en: "12 people" },
      destinasi: { id: "14 orang, 3 hari", en: "14 people, 3 days" },
    },
  },
];

/** Jadwal pembayaran biaya jasa, dalam persen. */
export const feeSchedule: { share: number; when: Text }[] = [
  { share: 30, when: { id: "Tanda jadi, saat tanggal dikunci", en: "Booking fee, when the date is locked" } },
  { share: 40, when: { id: "90 hari sebelum hari-H", en: "90 days before the day" } },
  { share: 30, when: { id: "14 hari sebelum hari-H", en: "14 days before the day" } },
];

/** Paket yang paling cocok untuk jumlah tamu tertentu. */
export function packageForGuests(guests: number): PackageId {
  return guests <= 60 ? "intim" : "klasik";
}
