import { addDays, daysBetween } from "./dates.ts";
import type { Text } from "./types.ts";

/** Langkah persiapan dihitung mundur dari hari pernikahan. */
export type Step = {
  id: string;
  /** Hari sebelum hari-H. Angka negatif berarti sesudahnya. */
  before: number;
  title: Text;
  detail: Text;
};

export const steps: Step[] = [
  { id: "konsep", before: 240, title: { id: "Konsultasi dan konsep", en: "Consultation and concept" }, detail: { id: "Cerita kalian, jumlah tamu, anggaran, dan moodboard pertama.", en: "Your story, guest count, budget, and a first moodboard." } },
  { id: "venue", before: 210, title: { id: "Kunci tanggal dan venue", en: "Lock the date and venue" }, detail: { id: "Survei dua sampai tiga tempat, lalu tanda jadi.", en: "Visit two or three places, then pay the booking fee." } },
  { id: "vendor", before: 180, title: { id: "Vendor utama", en: "Core vendors" }, detail: { id: "Katering, dekorasi, foto dan video dipilih dari kurasi kami.", en: "Catering, decor, photo and video picked from our shortlist." } },
  { id: "busana", before: 150, title: { id: "Busana dan rias", en: "Attire and makeup" }, detail: { id: "Fitting pertama, pilih perias, dan busana keluarga.", en: "First fitting, choose the makeup artist, and family attire." } },
  { id: "undangan", before: 120, title: { id: "Undangan dan daftar tamu", en: "Invitations and guest list" }, detail: { id: "Undangan digital dikirim, RSVP mulai dicatat.", en: "Digital invitations go out and RSVPs start coming in." } },
  { id: "teknis", before: 90, title: { id: "Survei teknis dan denah", en: "Technical visit and layout" }, detail: { id: "Ukur lokasi, listrik, akses tamu, dan rencana hujan.", en: "Measure the site, power, guest access, and the rain plan." } },
  { id: "cicip", before: 60, title: { id: "Cicip menu dan gladi rias", en: "Tasting and makeup trial" }, detail: { id: "Menu dikunci, tata rias dicoba dengan busana.", en: "The menu is locked and makeup is tried with the outfit." } },
  { id: "acara", before: 30, title: { id: "Susunan acara final", en: "Final run of show" }, detail: { id: "Jumlah tamu dikonfirmasi, denah meja selesai.", en: "Guest count confirmed and the seating plan done." } },
  { id: "meeting", before: 14, title: { id: "Technical meeting", en: "Technical meeting" }, detail: { id: "Semua vendor duduk satu meja, menit per menit.", en: "Every vendor at one table, minute by minute." } },
  { id: "gladi", before: 7, title: { id: "Gladi bersih", en: "Rehearsal" }, detail: { id: "Keluarga dan pengiring berlatih di lokasi.", en: "Family and the wedding party rehearse on site." } },
  { id: "dekor", before: 1, title: { id: "Dekorasi berdiri", en: "Decor goes up" }, detail: { id: "Pemasangan, cek suara dan cahaya, serah terima kamar.", en: "Build, sound and light checks, room handover." } },
  { id: "harih", before: 0, title: { id: "Hari-H", en: "The day" }, detail: { id: "Kalian cukup hadir. Sisanya urusan kami.", en: "You just show up. The rest is ours." } },
  { id: "kenang", before: -7, title: { id: "Foto pratinjau dan evaluasi", en: "Preview photos and wrap-up" }, detail: { id: "Foto pilihan dikirim, vendor dilunasi, laporan ditutup.", en: "Selected photos sent, vendors settled, the report closed." } },
];

export type PlannedStep = Step & {
  date: string;
  /** "segera" berarti tanggal idealnya sudah lewat, jadi langkah ini dikerjakan sekarang. */
  state: "segera" | "dekat" | "nanti";
};

/** Jadwal persiapan untuk satu tanggal pernikahan. Langkah yang tanggal idealnya sudah lewat ditarik ke hari ini. */
export function planFor(wedding: string, today: string): { items: PlannedStep[]; days: number; compressed: boolean } {
  const days = daysBetween(today, wedding);
  let compressed = false;
  const items = steps.map((step) => {
    const ideal = addDays(wedding, -step.before);
    const late = step.before > 0 && daysBetween(today, ideal) < 0;
    if (late) compressed = true;
    const until = daysBetween(today, late ? today : ideal);
    return { ...step, date: late ? today : ideal, state: late ? ("segera" as const) : until <= 30 ? ("dekat" as const) : ("nanti" as const) };
  });
  return { items, days, compressed };
}

/** Label hitung mundur: H-240, H-1, Hari-H, H+7. */
export function countdownLabel(before: number): string {
  return before === 0 ? "Hari-H" : before > 0 ? `H-${before}` : `H+${-before}`;
}
