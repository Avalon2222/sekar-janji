import { toDays, weekdayOf } from "./dates.ts";
import { clockText } from "./format.ts";
import type { Lang } from "./types.ts";

/** Jam mulai konsultasi, WITA. Tiap pertemuan 90 menit, studio buka 10.00 sampai 18.00. */
export const consultHours = ["10.00", "11.30", "13.00", "14.30", "16.00"] as const;
export const CONSULT_MINUTES = 90;

/** Studio tutup hari Senin. */
export const isOpenDay = (iso: string): boolean => weekdayOf(iso) !== 1;

/** Kode konsultasi dibentuk dari tanggal dan isi formulir, jadi isian yang sama selalu menghasilkan kode yang sama. */
export function consultCode(date: string, seed: string): string {
  let hash = toDays(date);
  for (const char of seed.toLowerCase().replace(/\s+/g, "")) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return `KS-${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}-${String(hash % 1000).padStart(3, "0")}`;
}

/** Waktu mulai konsultasi dalam UTC (milidetik). Jam ditulis dalam WITA, UTC+8. */
export function consultStartUtc(date: string, hour: string): number {
  const [h, m] = hour.split(".").map(Number) as [number, number];
  return Date.parse(`${date}T00:00:00Z`) + (h * 60 + m - 8 * 60) * 60_000;
}

/** Jam konsultasi untuk ditampilkan: "13.00" dalam bahasa Indonesia, "1:00 PM" dalam bahasa Inggris. */
export function hourLabel(hour: string, lang: Lang): string {
  const [h, m] = hour.split(".").map(Number) as [number, number];
  return clockText(h * 60 + m, lang);
}

/** Nomor WhatsApp yang masuk akal: 9 sampai 15 angka. */
export const isPhone = (value: string): boolean => {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15;
};
