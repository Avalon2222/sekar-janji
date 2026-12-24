import { packages } from "../../data/packages.ts";
import type { PackageId } from "../../data/packages.ts";
import type { VenueId, VenueKind } from "../../data/venues.ts";
import { extraIds } from "../budget.ts";
import type { ExtraId, Style } from "../budget.ts";
import { addDays, daysBetween, isIso } from "../dates.ts";
import { tidyCode } from "../tracker.ts";

/** Membaca maksud pengunjung dari teks bebas, dalam bahasa Indonesia maupun Inggris. */

export function readGuests(text: string): number | undefined {
  const s = text.toLowerCase();
  const match =
    s.match(/(\d{2,4})\s*(?:-?an\s*)?(?:tamu|orang|undangan|pax|guests?|people|persons?|kepala|invitees?)\b/) ?? s.match(/(?:tamu|undangan|guests?|pax)\s*(?:sekitar|kira-kira|around|about|of|:)?\s*(\d{2,4})\b(?!\s*(?:juta|jt|ribu|rb|m\b|million|k\b))/);
  if (!match) return undefined;
  const value = Number(match[1]);
  return value >= 10 && value <= 5000 ? value : undefined;
}

/** Urutannya menentukan paket mana yang dipilih kalau lebih dari satu disebut. */
const packageWords: [PackageId, RegExp][] = [
  ["destinasi", /destinasi|destination/],
  ["intim", /\bintim\b|intimate|kecil-?kecilan|small wedding/],
  ["harih", /pendamping hari|paket hari[- ]?h|koordinasi hari[- ]?h|hari[- ]?h (saja|aja|doang)|day[- ]of|on-the-day|coordinat(or|ion) only/],
  ["klasik", /klasik|classic|full planning|perencanaan penuh|paket lengkap/],
];

export function readPackage(text: string): PackageId | undefined {
  const s = text.toLowerCase();
  return packageWords.find(([, pattern]) => pattern.test(s))?.[0] ?? readPackageByPlace(s);
}

/** Semua paket yang disebut namanya, dalam urutan halaman: untuk "bedanya Klasik dan Destinasi". */
export function readPackages(text: string): PackageId[] {
  const s = text.toLowerCase();
  return packageOrder.filter((id) => packageWords.some(([key, pattern]) => key === id && pattern.test(s)));
}

const packageOrder = packages.map((item) => item.id);
const packageByFee = [...packages].sort((a, b) => a.fee - b.fee).map((item) => item.id);
const placeWords = ["pertama|kesatu|first", "kedua|second", "ketiga|third", "keempat|fourth"].map((words) => new RegExp(`^(?:${words})$`));
const notAPlace = "(?!\\s*(?:hari|malam|orang|tamu|jam|juta|jt|bulan|minggu|tahun|kru|pax|days?|nights?|guests?|people|hours?|months?|weeks?))";
const packageNumber = new RegExp(`paket\\s+(?:yang\\s+)?(?:nomor\\s*|no\\.?\\s*|ke-?\\s*)?([1-4])\\b${notAPlace}|package\\s+(?:number\\s+|no\\.?\\s*|#)?([1-4])\\b${notAPlace}`);
const packageWord = /paket\s+(?:yang\s+)?(pertama|kesatu|kedua|ketiga|keempat|terakhir)\b|\b(first|second|third|fourth|last)\s+package\b/;
const cheapest = "paling murah|termurah|paling hemat|paling terjangkau";
const priciest = "paling mahal|termahal|paling lengkap|terlengkap";
const cheapestPackage = new RegExp(`paket\\s+(?:apa\\s+)?(?:yang\\s+)?(?:${cheapest})|(?:${cheapest})\\s+(?:itu\\s+)?paket|(?:cheapest|most affordable|lowest[- ]priced)\\s+package`);
const priciestPackage = new RegExp(`paket\\s+(?:apa\\s+)?(?:yang\\s+)?(?:${priciest})|(?:${priciest})\\s+(?:itu\\s+)?paket|(?:most expensive|priciest|most complete)\\s+package`);

/**
 * Pengunjung sering menunjuk daftar alih-alih menyebut nama: "paket kedua", "paket nomor 3",
 * "the cheapest package". Urutan dan harganya diambil dari data yang sama dengan halaman.
 */
function readPackageByPlace(s: string): PackageId | undefined {
  const number = s.match(packageNumber);
  if (number) return packageOrder[Number(number[1] ?? number[2]) - 1];
  const word = s.match(packageWord);
  if (word) {
    const place = word[1] ?? word[2]!;
    if (place === "terakhir" || place === "last") return packageOrder.at(-1);
    return packageOrder[placeWords.findIndex((pattern) => pattern.test(place))];
  }
  if (cheapestPackage.test(s)) return packageByFee[0];
  if (priciestPackage.test(s)) return packageByFee.at(-1);
  return undefined;
}

const venueWords: [VenueId, RegExp][] = [
  ["uluwatu", /uluwatu|pecatu/],
  ["jimbaran", /jimbaran/],
  ["ubud", /ubud/],
  ["sanur", /sanur/],
  ["bedugul", /bedugul|beratan|bratan/],
  ["borobudur", /borobudur|magelang|menoreh/],
  ["prambanan", /prambanan|jogja|yogya|sleman/],
  ["labuan-bajo", /labuan ?bajo|flores|komodo/],
  ["jakarta", /jakarta|rumah kaca|glass ?house|ballroom/],
];

export function readVenue(text: string): VenueId | undefined {
  const s = text.toLowerCase();
  return venueWords.find(([, pattern]) => pattern.test(s))?.[0];
}

/** Jenis tempat yang disebut tanpa nama venue: "di pantai", "yang ada candinya". */
export function readKind(text: string): VenueKind | undefined {
  const s = text.toLowerCase();
  if (/tebing|cliff/.test(s)) return "tebing";
  if (/pantai|beach|pasir|tepi laut|seaside/.test(s)) return "pantai";
  if (/danau|lake/.test(s)) return "danau";
  if (/candi|temple/.test(s)) return "candi";
  if (/taman|garden|sawah|rice/.test(s)) return "taman";
  if (/gedung|indoor|dalam ruang|aula|\bhall\b/.test(s)) return "gedung";
  if (/pulau|island|sabana|savanna/.test(s)) return "pulau";
  return undefined;
}

export function readStyle(text: string): Style | undefined {
  const s = text.toLowerCase();
  if (/megah|mewah|glamor|grand|luxur|lavish/.test(s)) return "megah";
  if (/anggun|elegan|elegant/.test(s)) return "anggun";
  if (/hangat|sederhana|simpel|simple|hemat|warm|modest/.test(s)) return "hangat";
  return undefined;
}

export function readExtras(text: string): ExtraId[] | undefined {
  const s = text.toLowerCase();
  const found = extraIds.filter((id) => {
    if (id === "adat") return /prosesi adat|adat (lengkap|jawa|sunda|bali|minang|batak)|traditional (rites|ceremony)|siraman|midodareni/.test(s);
    if (id === "band") return /\bband\b|akustik|acoustic|penyanyi|singer|live music/.test(s);
    if (id === "film") return /same[- ]day|film hari yang sama|\bsde\b/.test(s);
    if (id === "kembangapi") return /kembang api|sparkler|firework/.test(s);
    if (id === "antar") return /antar[- ]jemput|shuttle|bus tamu|guest transport/.test(s);
    return /after[- ]?party/.test(s);
  });
  if (found.length) return found;
  if (/tanpa (tambahan|ekstra)|no extras|without extras/.test(s)) return [];
  return undefined;
}

export function readWeekend(text: string): boolean | undefined {
  const s = text.toLowerCase();
  if (/hari kerja|weekday|senin|selasa|rabu|kamis|monday|tuesday|wednesday|thursday/.test(s)) return false;
  if (/akhir pekan|weekend|sabtu|minggu(?! (depan|ini|lalu))|saturday|sunday/.test(s)) return true;
  return undefined;
}

const MONTHS: [RegExp, number][] = [
  [/jan(uari|uary)?/, 1],
  [/feb(ruari|ruary)?|peb(ruari)?/, 2],
  [/mar(et|ch)?/, 3],
  [/apr(il)?/, 4],
  [/mei|may/, 5],
  [/jun(i|e)?/, 6],
  [/jul(i|y)?/, 7],
  [/agu(stus)?|agt|aug(ust)?/, 8],
  [/sep(tember)?|sept/, 9],
  [/okt(ober)?|oct(ober)?/, 10],
  [/nov(ember)?|nop(ember)?/, 11],
  [/des(ember)?|dec(ember)?/, 12],
];
const monthWord = "(jan(?:uari|uary)?|feb(?:ruari|ruary)?|peb(?:ruari)?|mar(?:et|ch)?|apr(?:il)?|mei|may|jun[ie]?|jul[iy]?|agu(?:stus)?|agt|aug(?:ust)?|sep(?:tember|t)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|nop(?:ember)?|des(?:ember)?|dec(?:ember)?)";
const monthOf = (word: string): number => MONTHS.find(([pattern]) => new RegExp(`^(?:${pattern.source})$`).test(word))?.[1] ?? 0;
const pad = (value: number) => String(value).padStart(2, "0");

/** Bulan yang disebut tanpa tanggal: "bulan Juli", "in August". */
export function readMonth(text: string): number | undefined {
  const match = text.toLowerCase().match(new RegExp(`\\b${monthWord}\\b`));
  if (!match) return undefined;
  // "may" dan "mar" juga kata biasa dalam bahasa Inggris, jadi hanya dihitung kalau jelas soal waktu.
  if (/^(may|mar)$/.test(match[1]!) && !/\b(in|bulan|month|next|this)\s+(may|mar)\b/.test(text.toLowerCase())) return undefined;
  return monthOf(match[1]!) || undefined;
}

/**
 * Tanggal pernikahan yang disebut: "17 Juli 2027", "July 17, 2027", "17/7/2027", "2027-07-17".
 * Tanpa tahun, dipilih kejadian berikutnya setelah hari ini.
 */
export function readDate(text: string, today: string): string | undefined {
  const s = text.toLowerCase();
  const build = (year: number | undefined, month: number, day: number): string | undefined => {
    if (!month || day < 1 || day > 31) return undefined;
    if (year !== undefined) {
      const iso = `${year < 100 ? 2000 + year : year}-${pad(month)}-${pad(day)}`;
      return isIso(iso) ? iso : undefined;
    }
    const thisYear = Number(today.slice(0, 4));
    for (const candidate of [thisYear, thisYear + 1]) {
      const iso = `${candidate}-${pad(month)}-${pad(day)}`;
      if (isIso(iso) && daysBetween(today, iso) > 0) return iso;
    }
    return undefined;
  };
  const iso = s.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) return build(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const numeric = s.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d{2}|\d{2})\b/);
  if (numeric) return build(Number(numeric[3]), Number(numeric[2]), Number(numeric[1]));
  const dayFirst = s.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${monthWord}\\b(?:[\\s,]+(20\\d{2}))?`));
  if (dayFirst) return build(dayFirst[3] ? Number(dayFirst[3]) : undefined, monthOf(dayFirst[2]!), Number(dayFirst[1]));
  const monthFirst = s.match(new RegExp(`\\b${monthWord}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?:tamu|orang|guests?|people|pax))(?:[\\s,]+(20\\d{2}))?`));
  if (monthFirst) return build(monthFirst[3] ? Number(monthFirst[3]) : undefined, monthOf(monthFirst[1]!), Number(monthFirst[2]));
  if (/\bbesok\b|\btomorrow\b/.test(s)) return addDays(today, 1);
  return undefined;
}

const countWords: Record<string, number> = { se: 1, satu: 1, a: 1, an: 1, one: 1, dua: 2, two: 2, tiga: 3, three: 3, empat: 4, four: 4, lima: 5, five: 5, enam: 6, six: 6, tujuh: 7, seven: 7, delapan: 8, eight: 8, sembilan: 9, nine: 9, sepuluh: 10, ten: 10, sebelas: 11, eleven: 11, "dua belas": 12, twelve: 12 };
const countWord = `(\\d{1,3}|${Object.keys(countWords)
  .filter((word) => word !== "se")
  .sort((a, b) => b.length - a.length)
  .join("|")})`;
const unitDays: [RegExp, number][] = [
  [/^(hari|days?)$/, 1],
  [/^(minggu|pekan|weeks?)$/, 7],
  [/^(bulan|months?)$/, 30],
  [/^(tahun|years?)$/, 365],
];
const unitWord = "(hari|minggu|pekan|bulan|tahun|days?|weeks?|months?|years?)";
const leadPatterns = [
  new RegExp(`\\b${countWord}\\s*${unitWord}\\s+(?:lagi|ke depan|dari sekarang|mendatang|from now|away|left|to go)\\b`),
  new RegExp(`\\b(se)${unitWord}\\s+(?:lagi|ke depan|dari sekarang|mendatang)\\b`),
  new RegExp(`\\bin\\s+(?:about\\s+|around\\s+)?${countWord}\\s+${unitWord}\\b`),
];

/**
 * Jarak ke hari pernikahan yang disebut tanpa tanggal: "2 bulan lagi", "sebulan lagi",
 * "tahun depan", "in six weeks". Hasilnya dalam hari, dengan sebulan dihitung 30 hari.
 */
export function readLeadDays(text: string): number | undefined {
  const s = text.toLowerCase();
  for (const pattern of leadPatterns) {
    const match = s.match(pattern);
    if (!match) continue;
    const count = /^\d+$/.test(match[1]!) ? Number(match[1]) : countWords[match[1]!]!;
    const days = count * unitDays.find(([unit]) => unit.test(match[2]!))![1];
    return days >= 1 && days <= 1500 ? days : undefined;
  }
  const next = s.match(/\b(minggu|pekan|bulan|tahun) depan\b|\bnext (week|month|year)\b/);
  if (next) return unitDays.find(([unit]) => unit.test(next[1] ?? next[2]!))![1];
  return undefined;
}

/** Kode pelacak yang disebut: SJ-2707-014, sj2707014, "SJ 2707 014". */
export function readCode(text: string): string | undefined {
  const match = text.match(/\bsj[\s-]?\d{4}[\s-]?\d{3}\b/i);
  return match ? tidyCode(match[0]) : undefined;
}

/** Semua nominal rupiah di sebuah teks: "Rp 450 juta", "1,2 miliar", "Rp 68.000.000", "300 million", "750 ribu". */
export function amountsIn(text: string): number[] {
  const found: number[] = [];
  const pattern = /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(miliar|milyar|billion|bn|juta|jt|million|mio|m\b|ribu|rb|k\b|thousand)(?![a-z])|rp\.?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)/gi;
  for (const match of text.matchAll(pattern)) {
    if (match[3]) {
      found.push(Number(match[3].replace(/[.,]/g, "")));
      continue;
    }
    const raw = match[1]!;
    const value = /^\d{1,3}([.,]\d{3})+$/.test(raw) ? Number(raw.replace(/[.,]/g, "")) : Number(raw.replace(",", "."));
    const unit = match[2]!.toLowerCase();
    // "M" berarti miliar di Indonesia dan million dalam bahasa Inggris. Anggaran pernikahan di bawah 20 pasti miliar.
    const scale = /^(miliar|milyar|billion|bn)$/.test(unit) ? 1e9 : unit === "m" ? (value < 20 ? 1e9 : 1e6) : /^(juta|jt|million|mio)$/.test(unit) ? 1e6 : 1e3;
    found.push(Math.round(value * scale));
  }
  return found;
}

/** Anggaran keseluruhan yang disebut pengunjung. */
export function readBudget(text: string): number | undefined {
  const s = text.toLowerCase();
  if (!/budget|bujet|anggaran|dana|maks|max|di ?bawah|kurang dari|under|below|up to|sampai|cuma punya|only have|afford|punya uang|modal/.test(s)) return undefined;
  return amountsIn(text).find((value) => value >= 20_000_000 && value <= 20_000_000_000);
}
