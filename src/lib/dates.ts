import { packageById } from "../data/packages.ts";
import type { PackageId } from "../data/packages.ts";
import { venueById } from "../data/venues.ts";
import type { VenueId } from "../data/venues.ts";

/** Hitungan tanggal memakai teks YYYY-MM-DD, tanpa terpengaruh zona waktu perangkat. */

export const toDays = (iso: string): number => {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  return Math.round(Date.UTC(year, month - 1, day) / 86_400_000);
};

export const fromDays = (days: number): string => new Date(days * 86_400_000).toISOString().slice(0, 10);

export const addDays = (iso: string, days: number): string => fromDays(toDays(iso) + days);

export const daysBetween = (from: string, to: string): number => toDays(to) - toDays(from);

/** 0 = Minggu sampai 6 = Sabtu. */
export const weekdayOf = (iso: string): number => (((toDays(iso) + 4) % 7) + 7) % 7;

export function isIso(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  if (month < 1 || month > 12 || day < 1) return false;
  return fromDays(toDays(value)) === value && year >= 2000;
}

/** Tanggal hari ini menurut jam di Bali (WITA), supaya sama untuk semua pengunjung. */
export function todayIso(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);
}

export type Slot = "kosong" | "terbatas" | "penuh";

/** Kalender dibuka sampai dua tahun ke depan. */
export const BOOKING_WINDOW = 730;

/**
 * Ketersediaan tim pada satu tanggal. Sekar Janji punya dua tim lapangan:
 * "terbatas" berarti satu tim sudah terisi, "penuh" berarti dua-duanya.
 * Untuk proyek konsep, isinya dibangkitkan dari tanggal supaya selalu sama.
 */
export function slotOf(iso: string): Slot {
  const days = toDays(iso);
  const roll = (Math.imul(days, 2654435761) >>> 0) % 100;
  const weekday = weekdayOf(iso);
  const [full, half] = weekday === 6 ? [38, 68] : weekday === 0 ? [22, 50] : weekday === 5 ? [10, 30] : [3, 12];
  return roll < full ? "penuh" : roll < half ? "terbatas" : "kosong";
}

export type Season = "kering" | "peralihan" | "hujan";

/** Musim di venue pada bulan tertentu. Bulan tepat sebelum dan sesudah musim hujan disebut peralihan. */
export function seasonOf(venue: VenueId, month: number): Season {
  const wet = venueById(venue).wet;
  if (wet.includes(month)) return "hujan";
  const before = month === 12 ? 1 : month + 1;
  const after = month === 1 ? 12 : month - 1;
  return wet.includes(before) || wet.includes(after) ? "peralihan" : "kering";
}

/** Juni sampai September adalah musim ramai: venue dan vendor lebih cepat penuh. */
export const isPeak = (month: number): boolean => month >= 6 && month <= 9;

export type Lead = "ideal" | "cepat" | "mepet";

/** Cukupkah jarak waktunya untuk paket ini. "cepat" berarti masih bisa dengan jadwal yang dipadatkan. */
export function leadOf(days: number, paket: PackageId): Lead {
  const item = packageById(paket);
  return days >= item.lead ? "ideal" : days >= item.fastLead ? "cepat" : "mepet";
}

export type DateCheck = {
  date: string;
  status: "lewat" | "jauh" | Slot;
  days: number;
  weekday: number;
  weekend: boolean;
  season: Season;
  peak: boolean;
  lead: Lead;
  /** Paket yang jarak waktunya masih cukup. */
  open: PackageId[];
  /** Tanggal lain yang masih kosong di sekitar tanggal itu. */
  nearby: string[];
};

const ALL: PackageId[] = ["harih", "intim", "klasik", "destinasi"];

export function checkDate(date: string, venue: VenueId, paket: PackageId, today: string): DateCheck {
  const days = daysBetween(today, date);
  const weekday = weekdayOf(date);
  const month = Number(date.slice(5, 7));
  const status = days <= 0 ? "lewat" : days > BOOKING_WINDOW ? "jauh" : slotOf(date);
  return {
    date,
    status,
    days,
    weekday,
    weekend: weekday === 6 || weekday === 0,
    season: seasonOf(venue, month),
    peak: isPeak(month),
    lead: leadOf(days, paket),
    open: ALL.filter((id) => leadOf(days, id) !== "mepet"),
    nearby: status === "penuh" || status === "terbatas" ? nearbyOpen(date, today, 3) : [],
  };
}

/** Tanggal kosong terdekat pada hari yang sama dalam pekan, maju dan mundur bergantian. */
export function nearbyOpen(date: string, today: string, count: number): string[] {
  const found: string[] = [];
  for (let step = 1; step <= 12 && found.length < count; step += 1) {
    for (const sign of [1, -1]) {
      const candidate = addDays(date, sign * step * 7);
      const ahead = daysBetween(today, candidate);
      if (ahead > 0 && ahead <= BOOKING_WINDOW && slotOf(candidate) === "kosong" && found.length < count) found.push(candidate);
    }
  }
  return found.sort();
}

/** Sabtu kosong pertama yang jaraknya ideal untuk paket Klasik: dipakai sebagai contoh awal. */
export function suggestedDate(today: string): string {
  let date = addDays(today, 245);
  for (let guard = 0; guard < 60; guard += 1) {
    if (weekdayOf(date) === 6 && slotOf(date) === "kosong") return date;
    date = addDays(date, 1);
  }
  return date;
}
