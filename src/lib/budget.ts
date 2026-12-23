import { feeSchedule, packageById } from "../data/packages.ts";
import type { PackageId } from "../data/packages.ts";
import { venueById, venues } from "../data/venues.ts";
import type { VenueId } from "../data/venues.ts";
import type { Text } from "./types.ts";

/** Hitungan perkiraan biaya pernikahan. Semua tarif adalah data contoh untuk proyek konsep. */

export type Style = "hangat" | "anggun" | "megah";
export type ExtraId = "adat" | "band" | "film" | "kembangapi" | "antar" | "afterparty";
export type BudgetInput = { guests: number; paket: PackageId; venue: VenueId; gaya: Style; extras: ExtraId[]; weekend: boolean };
export type LineId = "jasa" | "venue" | "katering" | "dekor" | "dokumentasi" | "busana" | "hiburan" | "teknis" | "undangan" | "tambahan" | "cadangan";
export type Line = { id: LineId; amount: number };

export const styles: Style[] = ["hangat", "anggun", "megah"];
export const extraIds: ExtraId[] = ["adat", "band", "film", "kembangapi", "antar", "afterparty"];
export const MIN_GUESTS = 10;
export const MAX_GUESTS = 800;

export const styleNames: Record<Style, { name: Text; note: Text }> = {
  hangat: { name: { id: "Hangat", en: "Warm" }, note: { id: "Rapi dan secukupnya, bunga lokal, menu keluarga.", en: "Neat and unfussy, local flowers, family-style menu." } },
  anggun: { name: { id: "Anggun", en: "Elegant" }, note: { id: "Dekor penuh, menu pilihan, dokumentasi dua kamera.", en: "Full decor, a curated menu, two-camera coverage." } },
  megah: { name: { id: "Megah", en: "Grand" }, note: { id: "Instalasi bunga besar, menu chef, tata cahaya panggung.", en: "Large floral installations, a chef's menu, stage lighting." } },
};

export const extraNames: Record<ExtraId, Text> = {
  adat: { id: "Prosesi adat lengkap", en: "Full traditional rites" },
  band: { id: "Band akustik dan penyanyi", en: "Acoustic band and singers" },
  film: { id: "Film hari yang sama", en: "Same-day edit film" },
  kembangapi: { id: "Kembang api tangan dan pancuran", en: "Sparklers and fountains" },
  antar: { id: "Antar jemput tamu", en: "Guest shuttles" },
  afterparty: { id: "After-party", en: "After-party" },
};

export const lineNames: Record<LineId, Text> = {
  jasa: { id: "Jasa Sekar Janji", en: "Sekar Janji service fee" },
  venue: { id: "Sewa venue", en: "Venue hire" },
  katering: { id: "Katering", en: "Catering" },
  dekor: { id: "Dekorasi dan bunga", en: "Decor and flowers" },
  dokumentasi: { id: "Foto dan video", en: "Photo and video" },
  busana: { id: "Busana dan rias", en: "Attire and makeup" },
  hiburan: { id: "Hiburan dan pembawa acara", en: "Entertainment and MC" },
  teknis: { id: "Tenda, suara, dan cahaya", en: "Tents, sound, and lighting" },
  undangan: { id: "Undangan dan suvenir", en: "Invitations and favours" },
  tambahan: { id: "Tambahan pilihan", en: "Chosen extras" },
  cadangan: { id: "Dana cadangan 5%", en: "5% contingency" },
};

const rates: Record<Style, { plate: number; decorBase: number; decorGuest: number; docs: number; attire: number; show: number; techBase: number; techGuest: number; paper: number }> = {
  hangat: { plate: 185_000, decorBase: 35_000_000, decorGuest: 60_000, docs: 22_000_000, attire: 18_000_000, show: 12_000_000, techBase: 15_000_000, techGuest: 25_000, paper: 28_000 },
  anggun: { plate: 285_000, decorBase: 70_000_000, decorGuest: 110_000, docs: 38_000_000, attire: 32_000_000, show: 22_000_000, techBase: 26_000_000, techGuest: 40_000, paper: 48_000 },
  megah: { plate: 425_000, decorBase: 140_000_000, decorGuest: 190_000, docs: 65_000_000, attire: 58_000_000, show: 40_000_000, techBase: 48_000_000, techGuest: 60_000, paper: 85_000 },
};

const extraCost: Record<ExtraId, (guests: number) => number> = {
  adat: () => 14_000_000,
  band: () => 28_000_000,
  film: () => 16_000_000,
  kembangapi: () => 9_000_000,
  antar: (guests) => 6_000_000 + guests * 45_000,
  afterparty: () => 18_000_000,
};

/** Tambahan sewa venue di akhir pekan. */
export const WEEKEND_RATE = 0.15;

const round = (value: number) => Math.round(value / 100_000) * 100_000;

export const defaultBudget: BudgetInput = { guests: 150, paket: "klasik", venue: "uluwatu", gaya: "anggun", extras: ["adat"], weekend: true };

export function clampGuests(value: number): number {
  if (!Number.isFinite(value)) return defaultBudget.guests;
  return Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, Math.round(value)));
}

export type Budget = {
  input: BudgetInput;
  lines: Line[];
  total: number;
  perGuest: number;
  /** Rentang wajar di sekitar perkiraan. */
  low: number;
  high: number;
  /** Jadwal pembayaran biaya jasa. */
  schedule: { share: number; amount: number; when: Text }[];
  /** Tamu melebihi kapasitas venue, atau melebihi batas paket. */
  overVenue: boolean;
  overPackage: boolean;
};

export function estimate(raw: BudgetInput): Budget {
  const input: BudgetInput = { ...raw, guests: clampGuests(raw.guests), extras: extraIds.filter((id) => raw.extras.includes(id)) };
  const { guests } = input;
  const paket = packageById(input.paket);
  const venue = venueById(input.venue);
  const rate = rates[input.gaya];
  const index = venue.costIndex;
  const extras = input.extras.reduce((sum, id) => sum + extraCost[id](guests), 0);
  const lines: Line[] = [
    { id: "jasa", amount: paket.fee },
    { id: "venue", amount: round(venue.fee * (input.weekend ? 1 + WEEKEND_RATE : 1)) },
    { id: "katering", amount: round(guests * rate.plate * index) },
    { id: "dekor", amount: round((rate.decorBase + guests * rate.decorGuest) * index) },
    { id: "dokumentasi", amount: round(rate.docs * index) },
    { id: "busana", amount: round(rate.attire) },
    { id: "hiburan", amount: round(rate.show * index) },
    { id: "teknis", amount: round((rate.techBase + guests * rate.techGuest) * index) },
    { id: "undangan", amount: round(guests * rate.paper) },
  ];
  if (extras > 0) lines.push({ id: "tambahan", amount: round(extras * index) });
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  lines.push({ id: "cadangan", amount: round(subtotal * 0.05) });
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const half = (value: number) => Math.round(value / 500_000) * 500_000;
  return {
    input,
    lines,
    total,
    perGuest: Math.round(total / guests / 1000) * 1000,
    low: half(total * 0.92),
    high: half(total * 1.1),
    schedule: feeSchedule.map((part) => ({ share: part.share, amount: Math.round((paket.fee * part.share) / 100), when: part.when })),
    overVenue: guests > venue.capacity,
    overPackage: guests > paket.maxGuests,
  };
}

/**
 * Venue yang muat untuk jumlah tamu tertentu, dari yang paling pas kapasitasnya.
 * Kalau `near` diisi, venue di daerah yang sama dengan venue itu didahulukan.
 */
export function venuesFor(guests: number, near?: VenueId): VenueId[] {
  const region = near ? venueById(near).region : undefined;
  return venues
    .filter((venue) => venue.capacity >= guests)
    .sort((a, b) => Number(b.region === region) - Number(a.region === region) || a.capacity - b.capacity)
    .map((venue) => venue.id);
}

/** Gaya paling tinggi yang masih masuk anggaran, atau null kalau gaya paling sederhana pun melebihi. */
export function styleWithin(amount: number, base: Omit<BudgetInput, "gaya">): Style | null {
  for (const gaya of [...styles].reverse()) if (estimate({ ...base, gaya }).total <= amount) return gaya;
  return null;
}

const isPackage = (value: string | null): value is PackageId => value === "harih" || value === "intim" || value === "klasik" || value === "destinasi";
const isStyle = (value: string | null): value is Style => styles.includes(value as Style);

/** Membaca isi kalkulator dari alamat halaman: ?tamu=150&paket=klasik&venue=uluwatu&gaya=anggun&plus=adat,band&hari=akhir */
export function readBudgetQuery(search: string): BudgetInput | null {
  const params = new URLSearchParams(search);
  if (!params.has("tamu")) return null;
  const venue = params.get("venue");
  const paket = params.get("paket");
  const gaya = params.get("gaya");
  return {
    guests: clampGuests(Number(params.get("tamu"))),
    paket: isPackage(paket) ? paket : defaultBudget.paket,
    venue: venues.some((item) => item.id === venue) ? (venue as VenueId) : defaultBudget.venue,
    gaya: isStyle(gaya) ? gaya : defaultBudget.gaya,
    extras: extraIds.filter((id) => (params.get("plus") ?? "").split(",").includes(id)),
    weekend: params.get("hari") !== "kerja",
  };
}

export function budgetQuery(input: BudgetInput): string {
  const params = new URLSearchParams({ tamu: String(input.guests), paket: input.paket, venue: input.venue, gaya: input.gaya });
  if (input.extras.length) params.set("plus", input.extras.join(","));
  if (!input.weekend) params.set("hari", "kerja");
  return params.toString();
}
