/**
 * Alur waktu adegan scroll. Semua angka p adalah posisi scroll di dalam adegan, 0 sampai 1.
 * Berkas ini murni hitungan supaya bisa dipakai antarmuka dan diuji.
 */

export type StopId = "studio" | "ruang" | "temu" | "pilih" | "tebing" | "altar" | "janji" | "jamuan" | "pesta";

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Perhentian adegan, berurutan dari gedung studio sampai pesta malam. */
export const stops: { id: StopId; from: number; to: number }[] = [
  { id: "studio", from: 0, to: 0.15 },
  { id: "ruang", from: 0.15, to: 0.265 },
  { id: "temu", from: 0.265, to: 0.375 },
  { id: "pilih", from: 0.375, to: 0.5 },
  { id: "tebing", from: 0.5, to: 0.61 },
  { id: "altar", from: 0.61, to: 0.715 },
  { id: "janji", from: 0.715, to: 0.83 },
  { id: "jamuan", from: 0.83, to: 0.92 },
  { id: "pesta", from: 0.92, to: 1 },
];

export function stopAt(p: number): number {
  for (let index = stops.length - 1; index >= 0; index -= 1) if (p >= stops[index]!.from) return index;
  return 0;
}

/** Posisi yang enak dilihat untuk tiap perhentian: sedikit setelah fotonya masuk penuh. */
export function restOf(id: StopId): number {
  const stop = stops.find((item) => item.id === id)!;
  if (id === "studio") return 0.062;
  return stop.from + (stop.to - stop.from) * 0.5;
}

/** Rentang tampil sebuah lapisan teks: [mulai muncul, penuh, mulai hilang, hilang]. */
export type Band = [number, number, number, number];

export function fade(p: number, band: Band | number[]): number {
  const [a, b, c, d] = band as Band;
  if (p <= a || p >= d) return a < 0 && p <= c ? 1 : 0;
  if (p < b) return (p - a) / (b - a);
  if (p > c) return 1 - (p - c) / (d - c);
  return 1;
}

/** Rentang teks sebuah perhentian, dengan jeda supaya dua teks tidak tampil bersamaan. */
export function bandOf(id: StopId): Band {
  const stop = stops.find((item) => item.id === id)!;
  const lead = id === "ruang" ? 0.026 : 0.014;
  const tail = id === "studio" ? 0.05 : 0.016;
  return [stop.from + lead, stop.from + lead + 0.014, stop.to - tail - 0.012, stop.to - tail];
}
