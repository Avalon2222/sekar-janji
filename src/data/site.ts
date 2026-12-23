import type { Text } from "../lib/types.ts";

/**
 * Identitas studio. Sekar Janji adalah nama rekaan untuk proyek konsep ini,
 * jadi alamat, nomor, harga, dan angka di bawah hanyalah data contoh.
 */
export const site = {
  name: "Sekar Janji",
  legal: "Sekar Janji Wedding Planner & Organizer",
  tagline: { id: "Wedding planner & organizer di Jimbaran, Bali", en: "Wedding planner & organizer in Jimbaran, Bali" } satisfies Text,
  since: 2014,
  /** false = situs masih berupa demo: muncul keterangan proyek konsep dan mesin pencari tidak mengindeks. */
  official: false,
  studio: { name: "ADFA STONES", url: "https://adfa-stones.vercel.app/?ref=sekar-janji" },
  /** Nama rumah studio tempat konsultasi berlangsung. */
  house: "Rumah Sekar",
  address: {
    street: "Jl. Bukit Sekar No. 8",
    area: "Jimbaran, Kuta Selatan",
    city: "Badung, Bali",
    postal: "80361",
  },
  hours: { id: "Selasa sampai Minggu, 10.00 sampai 18.00 WITA, dengan janji temu", en: "Tuesday to Sunday, 10:00 AM to 6:00 PM WITA, by appointment" } satisfies Text,
  /** Sengaja kosong. Tanpa nomor, tautan WhatsApp membuka pilihan kontak milik pengunjung. */
  whatsapp: "",
  phoneLabel: "0361-555-0142",
  email: "halo@sekarjanji.example",
  assistant: "Sekar",
  /** Angka ringkas untuk halaman depan (data contoh). */
  stats: { weddings: 412, provinces: 11, vendors: 180, rating: 4.9 },
} as const;

export const fullAddress = `${site.address.street}, ${site.address.area}, ${site.address.city} ${site.address.postal}`;
