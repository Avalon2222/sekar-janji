import type { PackageId } from "../data/packages.ts";
import type { VenueId } from "../data/venues.ts";
import type { Text } from "./types.ts";

/** Pelacak persiapan: pasangan memasukkan kode untuk melihat sejauh mana persiapannya. Semua isinya data contoh. */

export type TaskState = "selesai" | "berjalan" | "menunggu";
export type Wedding = {
  code: string;
  couple: string;
  date: string;
  venue: VenueId;
  paket: PackageId;
  guests: number;
  planner: string;
  tasks: { name: Text; state: TaskState; note: Text }[];
  /** Termin biaya jasa yang sudah lunas, dari tiga. */
  paid: number;
  next: { date: string; what: Text }[];
};

const done = (id: string, en: string, noteId: string, noteEn: string) => ({ name: { id, en }, state: "selesai" as const, note: { id: noteId, en: noteEn } });
const going = (id: string, en: string, noteId: string, noteEn: string) => ({ name: { id, en }, state: "berjalan" as const, note: { id: noteId, en: noteEn } });
const waiting = (id: string, en: string, noteId: string, noteEn: string) => ({ name: { id, en }, state: "menunggu" as const, note: { id: noteId, en: noteEn } });

export const weddings: Wedding[] = [
  {
    code: "SJ-2707-014",
    couple: "Anjani & Raka",
    date: "2027-07-17",
    venue: "uluwatu",
    paket: "klasik",
    guests: 150,
    planner: "Ayu Pradnyani",
    paid: 1,
    tasks: [
      done("Tanggal dan venue", "Date and venue", "Tebing Karang Uluwatu terkunci, tanda jadi lunas.", "Uluwatu Clifftop is locked, booking fee paid."),
      done("Konsep dan moodboard", "Concept and moodboard", "Putih gading, kuningan, dan bugenvil.", "Ivory, brass, and bougainvillea."),
      going("Katering", "Catering", "Dua kandidat, cicip menu 16 Mei.", "Two candidates, tasting on May 16."),
      going("Dekorasi dan bunga", "Decor and flowers", "Sketsa altar versi kedua sedang digambar.", "The second altar sketch is being drawn."),
      done("Foto dan video", "Photo and video", "Tim dua kamera dan drone sudah dikontrak.", "A two-camera team with a drone is contracted."),
      waiting("Busana dan rias", "Attire and makeup", "Fitting pertama dijadwalkan Februari.", "First fitting is scheduled for February."),
      waiting("Undangan dan RSVP", "Invitations and RSVP", "Dikirim 120 hari sebelum hari-H.", "Goes out 120 days before the day."),
      waiting("Susunan acara", "Run of show", "Disusun setelah survei teknis.", "Drafted after the technical visit."),
    ],
    next: [
      { date: "2027-01-18", what: { id: "Pilih vendor katering", en: "Choose the caterer" } },
      { date: "2027-02-17", what: { id: "Fitting busana pertama", en: "First attire fitting" } },
      { date: "2027-04-18", what: { id: "Survei teknis di Uluwatu", en: "Technical visit at Uluwatu" } },
    ],
  },
  {
    code: "SJ-2704-009",
    couple: "Laras & Dimas",
    date: "2027-04-10",
    venue: "prambanan",
    paket: "klasik",
    guests: 350,
    planner: "Kadek Wirasena",
    paid: 2,
    tasks: [
      done("Tanggal dan venue", "Date and venue", "Pelataran Prambanan terkunci untuk akad dan resepsi.", "Prambanan Grounds is locked for ceremony and reception."),
      done("Konsep dan moodboard", "Concept and moodboard", "Adat Jawa Yogyakarta, paes ageng.", "Yogyakarta Javanese rites, paes ageng."),
      done("Katering", "Catering", "Menu 350 porsi terkunci setelah cicip.", "The 350-cover menu is locked after tasting."),
      done("Dekorasi dan bunga", "Decor and flowers", "Gebyok jati dan melati, gambar kerja selesai.", "Teak gebyok and jasmine, working drawings done."),
      done("Foto dan video", "Photo and video", "Kontrak dan daftar pose keluarga selesai.", "Contract and the family shot list are done."),
      going("Busana dan rias", "Attire and makeup", "Gladi rias 13 Februari.", "Makeup trial on February 13."),
      going("Undangan dan RSVP", "Invitations and RSVP", "212 dari 350 tamu sudah menjawab.", "212 of 350 guests have replied."),
      waiting("Susunan acara", "Run of show", "Technical meeting 27 Maret.", "Technical meeting on March 27."),
    ],
    next: [
      { date: "2027-02-13", what: { id: "Gladi rias dan busana", en: "Makeup and attire trial" } },
      { date: "2027-03-11", what: { id: "Konfirmasi jumlah tamu", en: "Confirm the guest count" } },
      { date: "2027-03-27", what: { id: "Technical meeting semua vendor", en: "Technical meeting with all vendors" } },
    ],
  },
  {
    code: "SJ-2702-031",
    couple: "Maya & Kenzo",
    date: "2027-02-13",
    venue: "ubud",
    paket: "intim",
    guests: 40,
    planner: "Ayu Pradnyani",
    paid: 2,
    tasks: [
      done("Tanggal dan venue", "Date and venue", "Lembah Ubud, akad pukul 08.00.", "Ubud Valley, ceremony at 8 AM."),
      done("Konsep dan moodboard", "Concept and moodboard", "Sarapan panjang di teras sawah.", "A long breakfast on the rice terrace."),
      done("Katering", "Catering", "Menu sarapan Bali untuk 40 tamu.", "A Balinese breakfast menu for 40 guests."),
      done("Dekorasi dan bunga", "Decor and flowers", "Bunga lokal dipetik H-1.", "Local flowers picked the day before."),
      done("Foto dan video", "Photo and video", "Satu fotografer dan satu videografer.", "One photographer and one videographer."),
      done("Busana dan rias", "Attire and makeup", "Fitting terakhir selesai.", "The final fitting is done."),
      going("Susunan acara", "Run of show", "Rencana hujan: pendopo kayu di sisi timur.", "Rain plan: the wooden pavilion on the east side."),
    ],
    next: [
      { date: "2027-01-30", what: { id: "Technical meeting", en: "Technical meeting" } },
      { date: "2027-02-06", what: { id: "Gladi bersih di lokasi", en: "Rehearsal on site" } },
      { date: "2027-02-12", what: { id: "Dekorasi berdiri", en: "Decor goes up" } },
    ],
  },
];

/** Merapikan kode yang diketik: huruf besar, tanpa spasi, tanda hubung di tempatnya. */
export function tidyCode(raw: string): string {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = compact.match(/^SJ(\d{4})(\d{3})$/);
  return match ? `SJ-${match[1]}-${match[2]}` : raw.trim().toUpperCase();
}

export const isCode = (value: string): boolean => /^SJ-\d{4}-\d{3}$/.test(value);

export function findWedding(raw: string): Wedding | null {
  const code = tidyCode(raw);
  return weddings.find((item) => item.code === code) ?? null;
}

/** Persen kemajuan: pekerjaan selesai dihitung penuh, yang berjalan dihitung setengah. */
export function progressOf(wedding: Wedding): number {
  const score = wedding.tasks.reduce((sum, task) => sum + (task.state === "selesai" ? 1 : task.state === "berjalan" ? 0.5 : 0), 0);
  return Math.round((score / wedding.tasks.length) * 100);
}
