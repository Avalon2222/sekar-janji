import type { Lang } from "./types.ts";

function grouped(value: number, separator: string): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Rp 68.000.000 dalam bahasa Indonesia, Rp 68,000,000 dalam bahasa Inggris. */
export function rupiah(value: number, lang: Lang = "id"): string {
  return `Rp ${grouped(value, lang === "id" ? "." : ",")}`;
}

/** Bentuk pendek untuk label: Rp 68 jt, Rp 1,2 M. Dalam bahasa Inggris: Rp 68M, Rp 1.2B. */
export function rupiahShort(value: number, lang: Lang = "id"): string {
  if (value < 1_000_000) return rupiah(value, lang);
  const billions = value >= 1_000_000_000;
  const scaled = Math.round(value / (billions ? 10_000_000 : 100_000)) / (billions ? 100 : 10);
  const text = String(scaled);
  if (lang === "id") return `Rp ${text.replace(".", ",")} ${billions ? "M" : "jt"}`;
  return `Rp ${text}${billions ? "B" : "M"}`;
}

/** Jam dari menit sejak tengah malam: 18.12 atau 6:12 PM. */
export function clockText(minutes: number, lang: Lang = "id"): string {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  const mm = String(minute).padStart(2, "0");
  if (lang === "id") return `${String(hour).padStart(2, "0")}.${mm}`;
  return `${hour % 12 === 0 ? 12 : hour % 12}:${mm} ${hour < 12 ? "AM" : "PM"}`;
}

export const monthNames = {
  id: ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
} as const;

export const dayNames = {
  id: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
} as const;

/** Tanggal dari teks YYYY-MM-DD, tanpa terpengaruh zona waktu perangkat. */
export function dateText(iso: string, lang: Lang = "id", withDay = false): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const name = monthNames[lang][month - 1] ?? "";
  const body = lang === "id" ? `${day} ${name} ${year}` : `${name} ${day}, ${year}`;
  if (!withDay) return body;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${dayNames[lang][weekday]}, ${body}`;
}
