import type { Text } from "../lib/types.ts";

export type VenueId = "uluwatu" | "jimbaran" | "ubud" | "sanur" | "bedugul" | "borobudur" | "prambanan" | "labuan-bajo" | "jakarta";
export type VenueKind = "tebing" | "pantai" | "taman" | "danau" | "candi" | "pulau" | "gedung";
export type Region = "bali" | "jawa" | "ntt";

export type Venue = {
  id: VenueId;
  name: Text;
  place: Text;
  region: Region;
  kind: VenueKind;
  /** Jumlah tamu paling banyak. */
  capacity: number;
  /** Perkiraan sewa tempat untuk satu hari (data contoh). */
  fee: number;
  /** Pengali biaya vendor di daerah itu dibanding Bali selatan. */
  costIndex: number;
  lat: number;
  lon: number;
  /** Selisih jam dari UTC, dan singkatan zona waktunya. */
  utc: number;
  zone: "WIB" | "WITA";
  /** Bulan musim hujan, 1 sampai 12. */
  wet: number[];
  /** Apakah punya ruang beratap sebagai rencana hujan. */
  indoor: boolean;
  photo: string;
  note: Text;
};

const WET = [11, 12, 1, 2, 3];

export const venues: Venue[] = [
  {
    id: "uluwatu",
    name: { id: "Tebing Karang Uluwatu", en: "Uluwatu Clifftop" },
    place: { id: "Pecatu, Bali", en: "Pecatu, Bali" },
    region: "bali",
    kind: "tebing",
    capacity: 150,
    fee: 85_000_000,
    costIndex: 1.1,
    lat: -8.829,
    lon: 115.085,
    utc: 8,
    zone: "WITA",
    wet: WET,
    indoor: true,
    photo: "venue-uluwatu",
    note: { id: "Altar menghadap barat, 70 meter di atas Samudra Hindia. Matahari turun tepat di belakang pelaminan.", en: "A west-facing altar 70 metres above the Indian Ocean. The sun sets right behind you." },
  },
  {
    id: "jimbaran",
    name: { id: "Pantai Jimbaran", en: "Jimbaran Beach" },
    place: { id: "Jimbaran, Bali", en: "Jimbaran, Bali" },
    region: "bali",
    kind: "pantai",
    capacity: 250,
    fee: 45_000_000,
    costIndex: 1,
    lat: -8.791,
    lon: 115.16,
    utc: 8,
    zone: "WITA",
    wet: WET,
    indoor: false,
    photo: "venue-jimbaran",
    note: { id: "Pasir landai dan barisan kelapa, lima menit dari Rumah Sekar. Cocok untuk makan malam panjang di tepi laut.", en: "Gentle sand and a row of palms, five minutes from Rumah Sekar. Made for a long dinner by the sea." },
  },
  {
    id: "ubud",
    name: { id: "Lembah Ubud", en: "Ubud Valley" },
    place: { id: "Ubud, Bali", en: "Ubud, Bali" },
    region: "bali",
    kind: "taman",
    capacity: 120,
    fee: 55_000_000,
    costIndex: 1,
    lat: -8.507,
    lon: 115.263,
    utc: 8,
    zone: "WITA",
    wet: [10, 11, 12, 1, 2, 3],
    indoor: true,
    photo: "venue-ubud",
    note: { id: "Teras kayu di atas sawah berundak, dikelilingi hutan kelapa. Paling indah untuk akad pagi.", en: "A wooden terrace above rice terraces, ringed by palm forest. At its best for a morning ceremony." },
  },
  {
    id: "sanur",
    name: { id: "Taman Tropis Sanur", en: "Sanur Tropical Garden" },
    place: { id: "Sanur, Bali", en: "Sanur, Bali" },
    region: "bali",
    kind: "taman",
    capacity: 300,
    fee: 40_000_000,
    costIndex: 0.95,
    lat: -8.69,
    lon: 115.262,
    utc: 8,
    zone: "WITA",
    wet: WET,
    indoor: true,
    photo: "venue-sanur",
    note: { id: "Halaman rumput di antara kolam teratai dan payung Bali. Leluasa untuk prosesi adat dan tamu banyak.", en: "A lawn between lotus ponds and Balinese parasols. Room for traditional rites and a big guest list." },
  },
  {
    id: "bedugul",
    name: { id: "Tepi Danau Beratan", en: "Lake Beratan Shore" },
    place: { id: "Bedugul, Bali", en: "Bedugul, Bali" },
    region: "bali",
    kind: "danau",
    capacity: 80,
    fee: 35_000_000,
    costIndex: 0.95,
    lat: -8.275,
    lon: 115.166,
    utc: 8,
    zone: "WITA",
    wet: [10, 11, 12, 1, 2, 3, 4],
    indoor: true,
    photo: "venue-bedugul",
    note: { id: "Kabut pagi di atas danau, 1.200 meter di atas laut. Sejuk, tenang, dan sangat intim.", en: "Morning mist over the lake, 1,200 metres above the sea. Cool, quiet, and very intimate." },
  },
  {
    id: "borobudur",
    name: { id: "Bukit Borobudur", en: "Borobudur Hills" },
    place: { id: "Magelang, Jawa Tengah", en: "Magelang, Central Java" },
    region: "jawa",
    kind: "candi",
    capacity: 200,
    fee: 60_000_000,
    costIndex: 0.85,
    lat: -7.608,
    lon: 110.204,
    utc: 7,
    zone: "WIB",
    wet: WET,
    indoor: true,
    photo: "venue-borobudur",
    note: { id: "Pelataran di perbukitan Menoreh dengan siluet candi di kejauhan. Juara untuk akad saat matahari terbit.", en: "A terrace in the Menoreh hills with the temple on the horizon. Unbeatable for a sunrise ceremony." },
  },
  {
    id: "prambanan",
    name: { id: "Pelataran Prambanan", en: "Prambanan Grounds" },
    place: { id: "Sleman, Yogyakarta", en: "Sleman, Yogyakarta" },
    region: "jawa",
    kind: "candi",
    capacity: 500,
    fee: 75_000_000,
    costIndex: 0.85,
    lat: -7.752,
    lon: 110.491,
    utc: 7,
    zone: "WIB",
    wet: WET,
    indoor: false,
    photo: "venue-prambanan",
    note: { id: "Halaman luas dengan latar candi yang disorot lampu saat malam. Megah untuk resepsi adat Jawa.", en: "A wide lawn with the floodlit temple as a backdrop. Grand for a Javanese reception." },
  },
  {
    id: "labuan-bajo",
    name: { id: "Bukit Labuan Bajo", en: "Labuan Bajo Hilltop" },
    place: { id: "Manggarai Barat, NTT", en: "West Manggarai, East Nusa Tenggara" },
    region: "ntt",
    kind: "pulau",
    capacity: 80,
    fee: 95_000_000,
    costIndex: 1.3,
    lat: -8.497,
    lon: 119.888,
    utc: 8,
    zone: "WITA",
    wet: [12, 1, 2, 3],
    indoor: false,
    photo: "venue-labuan-bajo",
    note: { id: "Bukit sabana di atas teluk dan pulau-pulau Komodo. Tamu sedikit, pemandangan tak habis-habis.", en: "A savanna hill above the bay and the Komodo islands. Few guests, endless view." },
  },
  {
    id: "jakarta",
    name: { id: "Rumah Kaca Jakarta", en: "Jakarta Glasshouse" },
    place: { id: "Jakarta Selatan", en: "South Jakarta" },
    region: "jawa",
    kind: "gedung",
    capacity: 800,
    fee: 120_000_000,
    costIndex: 1.15,
    lat: -6.26,
    lon: 106.81,
    utc: 7,
    zone: "WIB",
    wet: WET,
    indoor: true,
    photo: "venue-jakarta",
    note: { id: "Aula kaca berpendingin dengan langit-langit 12 meter. Aman dari hujan dan dekat untuk tamu ibu kota.", en: "An air-conditioned glass hall with a 12-metre ceiling. Rain-proof and close for guests from the capital." },
  },
];

export const venueById = (id: VenueId): Venue => venues.find((item) => item.id === id)!;

export const kindNames: Record<VenueKind, Text> = {
  tebing: { id: "Tebing", en: "Clifftop" },
  pantai: { id: "Pantai", en: "Beach" },
  taman: { id: "Taman", en: "Garden" },
  danau: { id: "Danau", en: "Lake" },
  candi: { id: "Candi", en: "Temple" },
  pulau: { id: "Pulau", en: "Island" },
  gedung: { id: "Gedung", en: "Hall" },
};

export const regionNames: Record<Region, Text> = {
  bali: { id: "Bali", en: "Bali" },
  jawa: { id: "Jawa", en: "Java" },
  ntt: { id: "Nusa Tenggara", en: "Nusa Tenggara" },
};
