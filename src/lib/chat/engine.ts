import { faqs, promises } from "../../data/content.ts";
import { compareRows, feeSchedule, packageById, packageForGuests, packages } from "../../data/packages.ts";
import type { PackageId } from "../../data/packages.ts";
import { fullAddress, site } from "../../data/site.ts";
import { kindNames, regionNames, venueById, venues } from "../../data/venues.ts";
import type { VenueId } from "../../data/venues.ts";
import { MAX_GUESTS, MIN_GUESTS, defaultBudget, estimate, lineNames, styleNames, styleWithin, styles, venuesFor } from "../budget.ts";
import type { BudgetInput, Style } from "../budget.ts";
import { checkDate, daysBetween, leadOf, todayIso } from "../dates.ts";
import type { DateCheck } from "../dates.ts";
import { clockText, dateText, monthNames, rupiah } from "../format.ts";
import { steps } from "../plan.ts";
import { afternoonPlan, sunTimes } from "../sun.ts";
import { findWedding, progressOf, weddings } from "../tracker.ts";
import type { Lang, Text } from "../types.ts";
import { readBudget, readCode, readDate, readExtras, readGuests, readKind, readLeadDays, readMonth, readPackage, readPackages, readStyle, readVenue, readWeekend } from "./read.ts";

export type Turn = { role: "user" | "assistant"; text: string };
export type Section = "paket" | "venue" | "budget" | "tanggal" | "rencana" | "cerita" | "proses" | "lacak" | "tanya" | "konsultasi";
export const sections: Section[] = ["paket", "venue", "budget", "tanggal", "rencana", "cerita", "proses", "lacak", "tanya", "konsultasi"];

export type Card =
  | { kind: "budget"; title: string; headline: string; lines: string[]; input: BudgetInput }
  | { kind: "date"; title: string; headline: string; lines: string[]; date: string; venue: VenueId; paket: PackageId }
  | { kind: "venues"; title: string; headline: string; lines: string[]; venue?: VenueId }
  | { kind: "track"; title: string; headline: string; lines: string[]; code: string };

export type Answer = {
  text: string;
  section?: Section;
  card?: Card;
  /** Jawaban yang tidak boleh ditulis ulang model bahasa. */
  fixed?: boolean;
};

const asksCost = /harga|biaya|berapa|tarif|bayar|total|hitung|rincian|ongkos|estimasi|perkiraan|habis berapa|price|cost|how much|\bfee\b|quote|calculate|breakdown|estimate/i;
/** "Berapa" dan "how" yang bukan soal harga: jam buka, lama persiapan, jumlah kru. */
const notPrice = /jam berapa|berapa (lama|orang|kru|tamu|hari|kali|jauh|jam|bulan|minggu|pertemuan|tim|venue|paket|banyak (orang|tamu|kru|venue|paket))|how (long|many|far|early|soon|late)|what time/g;
const asksPrice = (s: string): boolean => asksCost.test(s.replace(notPrice, " "));
const asksConcept = /\b(asli|nyata|beneran|sungguhan|fiktif|rekaan|palsu|penipuan|real|fake|scam|legit)\b|siapa (yang )?(buat|bikin|membuat)|who (made|built|created)|proyek konsep|concept project|\bdemo\b/i;
const asksPayNow = /\bdp\b|uang muka|tanda jadi|down ?payment|booking fee|deposit|(bayar|transfer|pay) (dulu |langsung )?(sekarang|di ?sini|now|here|online)|cara (bayar|pembayaran)|termin|cicil|installment|payment (terms|schedule|method)/i;
const asksCompare = /\bbeda(nya)?\b|perbedaan|banding|compare|comparison|difference|\bvs\b|versus|pilih (yang )?mana|which (one|package)|paket (apa|mana)|cocok|suit/i;
const asksVenue = /venue|tempat|lokasi (nikah|acara|pernikahan)|di ?mana (bisa|enak|bagus)|where (can|should|to)|rekomendasi|recommend|saran|suggest/i;
const asksSun = /sunset|matahari (terbenam|tenggelam|turun)|golden hour|senja|jam (akad|janji|pemberkatan)|what time|jam berapa/i;
const asksTrack = /lacak|pelacak|track|kode (saya|persiapan|pelacak)|progress|progres|sejauh (apa|mana)/i;
/** Minta disarankan venue, walaupun sambil menyebut nama tempat: "300 tamu di Jogja, venue apa yang cocok?" */
const asksWhichVenue = /(venue|tempat) (apa|mana)|(apa|mana) (venue|tempat)|rekomendasi|recommend|saran|suggest|(which|what) venues?|venue.*cocok|cocok.*venue|pilihan venue|venue options/i;
/** Menunjuk tanggal yang sudah disebut di pesan sebelumnya. */
const asksSameDate = /tanggal (itu|tersebut|tadi|segitu)|tanggalnya|hari itu|that (date|day)|the date/i;
/** Jarak waktu yang disebut memang soal hari pernikahan, bukan soal janji temu. */
const aboutTheDay = /nikah|resepsi|akad|pemberkatan|acara|hari[- ]?h|wedding|married|ceremony|keburu|sempat|cukup|mepet|terlalu (cepat|dekat)|enough time|too (late|soon|close)|masih bisa|still possible|persiapan|prepar/i;
const aboutMeeting = /ketemu|bertemu|konsultasi|janji temu|meet|consult|appointment|survei|survey/i;
/** Menanyakan apa saja yang sudah masuk ke perkiraan total. */
const asksCovered = /termasuk|include|sudah sama|udah sama|all[- ]in|\bcover/i;

const statusText: Record<DateCheck["status"], Text> = {
  kosong: { id: "Masih kosong", en: "Still open" },
  terbatas: { id: "Tinggal satu tim", en: "One team left" },
  penuh: { id: "Sudah penuh", en: "Fully booked" },
  lewat: { id: "Tanggal sudah lewat", en: "That date has passed" },
  jauh: { id: "Kalender belum dibuka", en: "Calendar not open yet" },
};
const seasonText = {
  kering: { id: "musim kering", en: "dry season" },
  peralihan: { id: "musim peralihan", en: "shoulder season" },
  hujan: { id: "musim hujan", en: "rainy season" },
} as const;

/** Pilihan dari seluruh obrolan: pesan terbaru menimpa yang lama. */
export function planFromTurns(turns: Turn[], today: string): Partial<BudgetInput> & { date?: string } {
  const plan: Partial<BudgetInput> & { date?: string } = {};
  for (const turn of turns) {
    if (turn.role !== "user") continue;
    const guests = readGuests(turn.text);
    if (guests) plan.guests = guests;
    const paket = readPackage(turn.text);
    if (paket) plan.paket = paket;
    const venue = readVenue(turn.text);
    if (venue) plan.venue = venue;
    const gaya = readStyle(turn.text);
    if (gaya) plan.gaya = gaya;
    const extras = readExtras(turn.text);
    if (extras) plan.extras = extras;
    const weekend = readWeekend(turn.text);
    if (weekend !== undefined) plan.weekend = weekend;
    const date = readDate(turn.text, today);
    if (date) plan.date = date;
  }
  return plan;
}

const guestWord = (count: number, lang: Lang) => (lang === "id" ? `${count} tamu` : `${count} ${count === 1 ? "guest" : "guests"}`);

export function budgetCard(input: BudgetInput, lang: Lang): Card {
  const id = lang === "id";
  const result = estimate(input);
  const venue = venueById(result.input.venue);
  const main = result.lines.filter((line) => ["jasa", "venue", "katering", "dekor"].includes(line.id));
  const rest = result.total - main.reduce((sum, line) => sum + line.amount, 0);
  return {
    kind: "budget",
    title: `${venue.name[lang]} · ${guestWord(result.input.guests, lang)} · ${styleNames[result.input.gaya].name[lang]}`,
    headline: rupiah(result.total, lang),
    lines: [
      ...main.map((line) => `${lineNames[line.id][lang]}: ${rupiah(line.amount, lang)}`),
      `${id ? "Vendor lain dan dana cadangan" : "Other vendors and contingency"}: ${rupiah(rest, lang)}`,
      `${id ? "Per tamu" : "Per guest"}: ${rupiah(result.perGuest, lang)}`,
    ],
    input: result.input,
  };
}

export function dateCard(date: string, venueId: VenueId, paketId: PackageId, lang: Lang, today: string): Card {
  const id = lang === "id";
  const check = checkDate(date, venueId, paketId, today);
  const venue = venueById(venueId);
  const paket = packageById(paketId);
  const lines: string[] = [];
  if (check.status !== "lewat") {
    lines.push(`${venue.name[lang]}: ${seasonText[check.season][lang]}${check.peak ? (id ? ", bulan ramai" : ", peak month") : ""}`);
    const lead = { ideal: id ? "waktunya ideal" : "ideal lead time", cepat: id ? "bisa lewat jalur cepat" : "possible on the fast track", mepet: id ? "terlalu mepet" : "too close" }[check.lead];
    lines.push(`${id ? `H-${check.days}` : `${check.days} days out`} · ${paket.name[lang]}: ${lead}`);
    const sun = sunTimes(date, venue.lat, venue.lon, venue.utc);
    const plan = afternoonPlan(sun);
    lines.push(`${id ? "Matahari terbenam" : "Sunset"} ${clockText(sun.sunset, lang)} ${venue.zone} · ${id ? "janji" : "vows"} ${clockText(plan.vows, lang)}`);
    if (check.nearby.length) lines.push(`${id ? "Kosong terdekat" : "Nearest open"}: ${check.nearby.map((item) => dateText(item, lang)).join("; ")}`);
  }
  return { kind: "date", title: dateText(date, lang, true), headline: statusText[check.status][lang], lines, date, venue: venueId, paket: paketId };
}

function venueLine(id: VenueId, lang: Lang): string {
  const venue = venueById(id);
  return `${venue.name[lang]} · ${venue.place[lang]} · ${lang === "id" ? `sampai ${venue.capacity} tamu` : `up to ${venue.capacity} guests`}`;
}

/** Jumlah tamu paling banyak yang masih masuk anggaran, untuk satu gaya di satu venue. Nol kalau tidak ada yang masuk. */
export function guestsWithin(amount: number, venue: VenueId, gaya: Style, base: Pick<BudgetInput, "extras" | "weekend">, paket?: PackageId): number {
  const top = Math.min(venueById(venue).capacity, MAX_GUESTS);
  for (let guests = top - (top % 10); guests >= MIN_GUESTS; guests -= 10) {
    const chosen = paket ?? packageForGuests(guests);
    if (guests > packageById(chosen).maxGuests) continue;
    if (estimate({ ...base, guests, venue, gaya, paket: chosen }).total <= amount) return guests;
  }
  return 0;
}

/** Menyusun isi kalkulator dari obrolan, dengan catatan untuk setiap hal yang diasumsikan. */
function budgetFromPlan(plan: Partial<BudgetInput>, lang: Lang): { input: BudgetInput; notes: string[] } {
  const id = lang === "id";
  const notes: string[] = [];
  let venue = plan.venue;
  let guests = plan.guests;
  if (guests !== undefined) guests = Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, guests));
  if (!venue) {
    venue = guests !== undefined && guests > venueById(defaultBudget.venue).capacity ? (venuesFor(guests, defaultBudget.venue)[0] ?? "jakarta") : defaultBudget.venue;
    notes.push(id ? `Venue belum disebut, jadi saya pakai ${venueById(venue).name.id}.` : `No venue was named, so this uses ${venueById(venue).name.en}.`);
  }
  if (guests === undefined) {
    guests = Math.min(defaultBudget.guests, venueById(venue).capacity);
    notes.push(id ? `Jumlah tamu belum disebut, jadi saya hitung untuk ${guests} tamu.` : `No guest count was given, so this is worked out for ${guests} guests.`);
  } else if (guests > venueById(venue).capacity) {
    const fits = venuesFor(guests, venue)[0];
    notes.push(
      id
        ? `${venueById(venue).name.id} muat sampai ${venueById(venue).capacity} tamu.${fits ? ` Untuk ${guests} tamu, ${venueById(fits).name.id} lebih pas.` : ""}`
        : `${venueById(venue).name.en} holds up to ${venueById(venue).capacity} guests.${fits ? ` For ${guests} guests, ${venueById(fits).name.en} is a better fit.` : ""}`,
    );
  }
  let paket = plan.paket ?? packageForGuests(guests);
  if (guests > packageById(paket).maxGuests) {
    notes.push(id ? `Paket ${packageById(paket).name.id} sampai ${packageById(paket).maxGuests} tamu, jadi saya pakai Klasik.` : `The ${packageById(paket).name.en} package covers up to ${packageById(paket).maxGuests} guests, so this uses Classic.`);
    paket = "klasik";
  }
  return { input: { guests, venue, paket, gaya: plan.gaya ?? defaultBudget.gaya, extras: plan.extras ?? [], weekend: plan.weekend ?? true }, notes };
}

function packageList(lang: Lang): string {
  return packages.map((item) => `• ${item.name[lang]}: ${rupiah(item.fee, lang)} (${lang === "id" ? `sampai ${item.maxGuests} tamu` : `up to ${item.maxGuests} guests`})`).join("\n");
}

const asksContents = /termasuk|include|cover|isi(nya)?\b|apa saja|dapat apa|what do (we|i|you) get/i;

function packageSummary(id: PackageId, lang: Lang, full = false): string {
  const item = packageById(id);
  const summary = packageLine(item, lang);
  if (!full) return summary;
  return `${summary}\n${lang === "id" ? "Isinya:" : "It covers:"}\n${item.includes.map((line) => `• ${line[lang]}`).join("\n")}`;
}

function packageLine(item: ReturnType<typeof packageById>, lang: Lang): string {
  return `${item.name[lang]}: ${item.tagline[lang]} ${item.forWhom[lang]} ${lang === "id" ? `Biaya jasa ${rupiah(item.fee, lang)}, ${item.meetings} kali pertemuan, ${item.crew} kru di hari-H. Biaya ini di luar venue dan vendor.` : `The service fee is ${rupiah(item.fee, lang)}, with ${item.meetings} meetings and a crew of ${item.crew} on the day. Venue and vendors are separate.`}`;
}

/** Dua paket berdampingan, dengan baris tabel perbandingan yang hanya dimiliki salah satunya. */
function comparePackages(a: PackageId, b: PackageId, lang: Lang): string {
  const id = lang === "id";
  const starts = compareRows[0]!.values;
  const line = (key: PackageId) => {
    const item = packageById(key);
    const start = (starts[key] as Text)[lang];
    return `• ${item.name[lang]}: ${rupiah(item.fee, lang)}, ${id ? `sampai ${item.maxGuests} tamu, ${item.meetings} pertemuan, ${item.crew} kru, mulai ${start}` : `up to ${item.maxGuests} guests, ${item.meetings} meetings, a crew of ${item.crew}, starting ${start}`}. ${item.forWhom[lang]}`;
  };
  const only = (key: PackageId, other: PackageId) => compareRows.filter((row) => row.values[key] === true && row.values[other] === false).map((row) => row.label[lang]);
  const extra = [a, b]
    .map((key) => ({ key, rows: only(key, key === a ? b : a) }))
    .filter((item) => item.rows.length)
    .map((item) => `${id ? "Hanya di" : "Only in"} ${packageById(item.key).name[lang]}: ${item.rows.join("; ")}.`);
  return [line(a), line(b), ...extra, id ? "Tabel di bagian Paket membandingkannya baris demi baris." : "The table in the packages section compares them row by row."].join("\n");
}

function venueSummary(id: VenueId, lang: Lang): string {
  const venue = venueById(id);
  return `${venue.name[lang]} (${venue.place[lang]}): ${venue.note[lang]} ${lang === "id" ? `Muat sampai ${venue.capacity} tamu, sewa tempat sekitar ${rupiah(venue.fee, lang)} per hari${venue.indoor ? ", dan punya ruang beratap untuk rencana hujan" : ", dan rencana hujannya memakai tenda"}.` : `It holds up to ${venue.capacity} guests, hire is around ${rupiah(venue.fee, lang)} a day${venue.indoor ? ", and it has a covered space for the rain plan" : ", and its rain plan uses a tent"}.`}`;
}

/**
 * Jawaban yang seluruh angkanya dihitung mesin: perkiraan biaya, cek tanggal, jam matahari terbenam,
 * venue menurut jumlah tamu, pelacak persiapan, dan keterangan bahwa situs ini proyek konsep.
 * Null berarti pesan terakhir bukan soal itu.
 */
export function engineAnswer(turns: Turn[], lang: Lang, today: string = todayIso()): Answer | null {
  const id = lang === "id";
  const text = turns.at(-1)?.text ?? "";
  const s = text.toLowerCase();

  if (asksConcept.test(s)) {
    return {
      fixed: true,
      text: id
        ? `${site.name} adalah proyek konsep buatan ${site.studio.name}, jadi studio, harga, venue, dan ketersediaan tanggalnya data contoh. Semua fiturnya tetap bisa dicoba: adegan scroll, kalkulator budget, cek tanggal, rencana persiapan, dan pelacak.`
        : `${site.name} is a concept project by ${site.studio.name}, so the studio, prices, venues and date availability are sample data. Every feature still works: the scroll film, the budget calculator, the date checker, the planning timeline and the tracker.`,
    };
  }

  const code = readCode(text);
  if (code) {
    const wedding = findWedding(code);
    if (!wedding) {
      return {
        fixed: true,
        section: "lacak",
        text: id ? `Kode ${code} tidak ditemukan. Untuk mencoba, pakai kode contoh ${weddings.map((item) => item.code).join(", ")}.` : `Code ${code} was not found. To try it out, use a sample code: ${weddings.map((item) => item.code).join(", ")}.`,
      };
    }
    const venue = venueById(wedding.venue);
    const days = daysBetween(today, wedding.date);
    const next = wedding.next.filter((item) => daysBetween(today, item.date) >= 0).slice(0, 2);
    return {
      fixed: true,
      section: "lacak",
      card: {
        kind: "track",
        title: `${wedding.couple} · ${wedding.code}`,
        headline: `${progressOf(wedding)}% ${id ? "siap" : "ready"}${days > 0 ? ` · ${id ? `H-${days}` : `${days} days out`}` : ""}`,
        lines: [
          `${dateText(wedding.date, lang)} · ${venue.name[lang]}`,
          `${packageById(wedding.paket).name[lang]} · ${guestWord(wedding.guests, lang)}`,
          ...next.map((item) => `${dateText(item.date, lang)}: ${item.what[lang]}`),
          id ? `${wedding.paid} dari ${feeSchedule.length} termin lunas` : `${wedding.paid} of ${feeSchedule.length} payments settled`,
        ],
        code: wedding.code,
      },
      text: id ? `Ini ringkasan persiapan ${wedding.couple}. Rincian tiap pekerjaan ada di pelacak.` : `Here is where ${wedding.couple} stand. The tracker shows each task in detail.`,
    };
  }

  if (asksPayNow.test(s)) {
    return {
      fixed: true,
      section: "tanya",
      text: faqs[6]!.a[lang],
    };
  }

  const plan = planFromTurns(turns, today);
  const dateNow = readDate(text, today);
  const venueNow = readVenue(text);
  const guestsNow = readGuests(text);
  const budget = readBudget(text);

  const sameDate = !dateNow && plan.date && asksSameDate.test(s) && !asksPrice(s) ? plan.date : undefined;
  const dateAsked = dateNow ?? sameDate;
  if (dateAsked && !budget) {
    const dateNow = dateAsked;
    const venue = plan.venue ?? defaultBudget.venue;
    const paket = plan.paket ?? (plan.guests ? packageForGuests(plan.guests) : "klasik");
    const check = checkDate(dateNow, venue, paket, today);
    const card = dateCard(dateNow, venue, paket, lang, today);
    const place = venueById(venue).name[lang];
    const parts: string[] = [];
    const sunAsked = check.status !== "lewat" && asksSun.test(s) && /sunset|matahari|golden|senja/.test(s);
    if (sunAsked) {
      const spot = venueById(venue);
      const sun = sunTimes(dateNow, spot.lat, spot.lon, spot.utc);
      const vows = afternoonPlan(sun).vows;
      parts.push(
        id
          ? `Di ${place} pada ${dateText(dateNow, lang, true)} matahari terbenam pukul ${clockText(sun.sunset, lang)} ${spot.zone}, jadi janji paling pas diucapkan ${clockText(vows, lang)}.`
          : `At ${place} on ${dateText(dateNow, lang, true)} the sun sets at ${clockText(sun.sunset, lang)} ${spot.zone}, so vows work best at ${clockText(vows, lang)}.`,
      );
    }
    if (check.status === "lewat") parts.push(id ? "Tanggal itu sudah lewat. Sebutkan tanggal lain, atau pilih langsung di bagian Cek tanggal." : "That date has passed. Name another one, or pick it in the date checker.");
    else if (check.status === "jauh") parts.push(id ? "Kalender kami baru dibuka sampai dua tahun ke depan. Tanggal itu bisa dititipkan lewat formulir konsultasi." : "Our calendar is open two years ahead. You can leave that date with us through the consultation form.");
    else {
      // Kalau tanggalnya baru saja disebut di kalimat matahari terbenam, cukup "hari itu".
      const day = dateText(dateNow, lang, true);
      const on = sunAsked ? (id ? "Hari itu" : "That day") : id ? `Pada ${day}` : `On ${day}`;
      parts.push(
        {
          kosong: id ? `${sunAsked ? "Hari itu" : day} masih kosong untuk kedua tim kami.` : `${sunAsked ? "That day" : day} is still open for both of our teams.`,
          terbatas: id ? `${on} satu dari dua tim kami sudah terisi, jadi tinggal satu.` : `${on} one of our two teams is taken, so one is left.`,
          penuh: id ? `${on} kedua tim kami sudah terisi. Tanggal kosong terdekat ada di kartu.` : `${on} both of our teams are taken. The nearest open dates are on the card.`,
        }[check.status],
      );
      if (check.lead === "mepet") {
        const open = check.open.map((item) => packageById(item).name[lang]);
        parts.push(
          id
            ? `Jaraknya H-${check.days}, terlalu mepet untuk paket ${packageById(paket).name.id}.${open.length ? ` Yang masih bisa: ${open.join(", ")}.` : " Untuk jarak sesingkat itu, hubungi kami lewat formulir konsultasi."}`
            : `At ${check.days} days out it is too close for the ${packageById(paket).name.en} package.${open.length ? ` Still possible: ${open.join(", ")}.` : " For a lead that short, reach us through the consultation form."}`,
        );
      }
      if (check.season === "hujan") parts.push(id ? `Bulan itu musim hujan di ${place}, jadi rencana hujan disiapkan sejak awal.` : `That month is rainy season at ${place}, so the rain plan is prepared from the start.`);
    }
    if (!plan.venue && check.status !== "lewat") parts.push(id ? `Musim dan jam matahari dihitung untuk ${place}.` : `Season and sun times are worked out for ${place}.`);
    if (sameDate && (check.status === "kosong" || check.status === "terbatas")) {
      parts.push(id ? "Kalender masih bisa berubah sampai tanggalnya dikunci, jadi langkah berikutnya isi formulir konsultasi." : "The calendar can still change until the date is locked, so the next step is the consultation form.");
    }
    return { fixed: true, section: "tanggal", card, text: parts.join(" ") };
  }

  const leadDays = readLeadDays(text);
  if (leadDays !== undefined && aboutTheDay.test(s) && !aboutMeeting.test(s) && !budget && !asksPrice(s) && !asksVenue.test(s)) {
    const leadText = { ideal: id ? "waktunya ideal" : "ideal lead time", cepat: id ? "masih bisa lewat jalur cepat" : "still possible on the fast track", mepet: id ? "terlalu mepet" : "too close" };
    const lines = packages.map((item) => {
      const lead = leadOf(leadDays, item.id);
      return `• ${item.name[lang]}: ${leadText[lead]}${lead === "mepet" ? (id ? `, paling cepat H-${item.fastLead}` : `, ${item.fastLead} days out at the earliest`) : ""}`;
    });
    const open = packages.some((item) => leadOf(leadDays, item.id) !== "mepet");
    return {
      fixed: true,
      section: "tanggal",
      text: `${id ? `Dengan jarak sekitar ${leadDays} hari ke hari-H:` : `With about ${leadDays} days to go:`}\n${lines.join("\n")}\n${
        open
          ? id
            ? "Sebutkan tanggalnya supaya saya cek kalender dan jam matahari terbenamnya."
            : "Give me the date and I will check the calendar and the sunset time."
          : id
            ? "Untuk jarak sesingkat itu, ceritakan keadaannya lewat formulir konsultasi supaya perencana kami menjawab langsung."
            : "For a lead that short, tell us the situation through the consultation form and a planner will reply."
      }`,
    };
  }

  if (asksSun.test(s) && /sunset|matahari|golden|senja/.test(s)) {
    const month = readMonth(text);
    const venue = venueById(venueNow ?? plan.venue ?? defaultBudget.venue);
    if (month) {
      const year = Number(today.slice(0, 4)) + (month < Number(today.slice(5, 7)) ? 1 : 0);
      const date = `${year}-${String(month).padStart(2, "0")}-15`;
      const sun = sunTimes(date, venue.lat, venue.lon, venue.utc);
      const vows = afternoonPlan(sun).vows;
      return {
        fixed: true,
        section: "tanggal",
        text: id
          ? `Di ${venue.name.id}, pertengahan ${monthNames.id[month - 1]} matahari terbenam sekitar ${clockText(sun.sunset, lang)} ${venue.zone}. Kami menyarankan janji diucapkan sekitar ${clockText(vows, lang)}, 35 menit sebelumnya. Jam tepatnya untuk tanggal kalian ada di bagian Cek tanggal.`
          : `At ${venue.name.en}, the sun sets around ${clockText(sun.sunset, lang)} ${venue.zone} in mid-${monthNames.en[month - 1]}. We suggest vows at about ${clockText(vows, lang)}, 35 minutes earlier. The exact time for your date is in the date checker.`,
      };
    }
    return {
      fixed: true,
      section: "tanggal",
      text: id
        ? "Jam matahari terbenam berubah menurut tanggal dan letak venue. Sebutkan tanggalnya, misalnya 17 Juli 2027, atau buka bagian Cek tanggal. Janji kami sarankan 35 menit sebelum matahari terbenam."
        : "Sunset shifts with the date and where the venue sits. Give me a date, say July 17, 2027, or open the date checker. We suggest vows 35 minutes before sunset.",
    };
  }

  if (budget) {
    const extras = plan.extras ?? [];
    const weekend = plan.weekend ?? true;
    if (plan.guests) {
      const guests = Math.min(MAX_GUESTS, Math.max(MIN_GUESTS, plan.guests));
      const fits = venuesFor(guests, plan.venue ?? defaultBudget.venue);
      const venue = plan.venue && venueById(plan.venue).capacity >= guests ? plan.venue : (fits.find((item) => item === defaultBudget.venue) ?? fits[0] ?? "jakarta");
      const paket = plan.paket && guests <= packageById(plan.paket).maxGuests ? plan.paket : packageForGuests(guests);
      const base = { guests, venue, paket, extras, weekend };
      const gaya = styleWithin(budget, base);
      if (gaya) {
        return {
          fixed: true,
          section: "budget",
          card: budgetCard({ ...base, gaya }, lang),
          text: id
            ? `Dengan ${rupiah(budget, lang)} untuk ${guests} tamu di ${venueById(venue).name.id}, gaya ${styleNames[gaya].name.id} masih masuk. Buka di kalkulator untuk mengubah venue atau tambahannya.`
            : `With ${rupiah(budget, lang)} for ${guests} guests at ${venueById(venue).name.en}, the ${styleNames[gaya].name.en} style fits. Open it in the calculator to change the venue or the extras.`,
        };
      }
      // Belum masuk: cari venue termurah yang muat untuk jumlah tamu itu.
      const cheapest = fits
        .map((item) => ({ venue: item, total: estimate({ ...base, venue: item, gaya: "hangat" }).total }))
        .sort((a, b) => a.total - b.total)[0];
      const lowest = estimate({ ...base, gaya: "hangat" }).total;
      return {
        fixed: true,
        section: "budget",
        card: budgetCard({ ...base, venue: cheapest && cheapest.total < lowest ? cheapest.venue : venue, gaya: "hangat" }, lang),
        text: id
          ? `${rupiah(budget, lang)} belum cukup untuk ${guests} tamu di ${venueById(venue).name.id}. Perkiraan paling hemat di sana ${rupiah(lowest, lang)}.${cheapest && cheapest.total < lowest ? ` Pilihan paling ringan untuk ${guests} tamu adalah ${venueById(cheapest.venue).name.id}, sekitar ${rupiah(cheapest.total, lang)}.` : ""} Mengurangi jumlah tamu adalah cara tercepat menurunkan angkanya.`
          : `${rupiah(budget, lang)} does not cover ${guests} guests at ${venueById(venue).name.en} yet. The leanest estimate there is ${rupiah(lowest, lang)}.${cheapest && cheapest.total < lowest ? ` The lightest option for ${guests} guests is ${venueById(cheapest.venue).name.en}, at about ${rupiah(cheapest.total, lang)}.` : ""} Trimming the guest list is the quickest way to bring it down.`,
      };
    }
    const venue = plan.venue ?? defaultBudget.venue;
    const reach = styles.map((gaya) => ({ gaya, guests: guestsWithin(budget, venue, gaya, { extras, weekend }, plan.paket) }));
    const best = [...reach].reverse().find((item) => item.guests >= 30) ?? reach.find((item) => item.guests > 0);
    if (!best) {
      return {
        fixed: true,
        section: "budget",
        text: id
          ? `${rupiah(budget, lang)} belum cukup untuk pernikahan di ${venueById(venue).name.id}, bahkan untuk ${MIN_GUESTS} tamu. Coba venue lain di kalkulator budget, atau paket Pendamping Hari-H kalau vendornya kalian urus sendiri.`
          : `${rupiah(budget, lang)} does not cover a wedding at ${venueById(venue).name.en} yet, even for ${MIN_GUESTS} guests. Try another venue in the budget calculator, or Day-of Coordination if you handle the vendors yourselves.`,
      };
    }
    const lines = reach.map((item) => `• ${styleNames[item.gaya].name[lang]}: ${item.guests ? (id ? `sampai sekitar ${item.guests} tamu` : `up to about ${item.guests} guests`) : id ? "belum masuk" : "out of reach"}`);
    return {
      fixed: true,
      section: "budget",
      card: budgetCard({ guests: best.guests, venue, paket: plan.paket ?? packageForGuests(best.guests), gaya: best.gaya, extras, weekend }, lang),
      text: `${id ? `Dengan ${rupiah(budget, lang)} di ${venueById(venue).name.id}:` : `With ${rupiah(budget, lang)} at ${venueById(venue).name.en}:`}\n${lines.join("\n")}\n${id ? `Kartu di bawah memakai gaya ${styleNames[best.gaya].name.id} untuk ${best.guests} tamu.` : `The card below uses the ${styleNames[best.gaya].name.en} style for ${best.guests} guests.`}`,
    };
  }

  const kind = readKind(text);
  if (venueNow && asksWhichVenue.test(s) && !asksPrice(s) && !/paket|package/.test(s)) {
    const guests = guestsNow ?? plan.guests;
    const named = venueById(venueNow);
    const region = regionNames[named.region][lang];
    const fits = venues.filter((venue) => !guests || venue.capacity >= guests).sort((a, b) => a.capacity - b.capacity);
    const nearby = fits.filter((venue) => venue.region === named.region && venue.id !== named.id);
    const namedFits = fits.some((venue) => venue.id === named.id);
    const list = namedFits ? [named, ...nearby] : nearby.length ? nearby : fits;
    const names = (items: typeof list) => items.map((venue) => venue.name[lang]).join(", ");
    if (!list.length) {
      return { fixed: true, section: "venue", text: id ? `Belum ada venue kurasi kami yang muat ${guests} tamu. Yang terbesar adalah Rumah Kaca Jakarta, sampai ${venueById("jakarta").capacity} tamu.` : `None of our curated venues holds ${guests} guests. The largest is Jakarta Glasshouse, up to ${venueById("jakarta").capacity} guests.` };
    }
    const opening = namedFits
      ? guests
        ? id
          ? `Untuk ${guests} tamu, ${named.name.id} di ${named.place.id} muat sampai ${named.capacity} tamu.`
          : `For ${guests} guests, ${named.name.en} in ${named.place.en} holds up to ${named.capacity}.`
        : id
          ? `Di sana kami punya ${named.name.id} (${named.place.id}), muat sampai ${named.capacity} tamu.`
          : `There we have ${named.name.en} (${named.place.en}), which holds up to ${named.capacity} guests.`
      : id
        ? `${named.name.id} muat sampai ${named.capacity} tamu, jadi belum cukup untuk ${guests} tamu.`
        : `${named.name.en} holds up to ${named.capacity} guests, so it is too small for ${guests}.`;
    const more = namedFits
      ? nearby.length
        ? id
          ? ` Di ${region} ada juga ${names(nearby)}.`
          : ` Also in ${region}: ${names(nearby)}.`
        : ""
      : nearby.length
        ? id
          ? ` Di ${region}, yang muat: ${names(nearby)}.`
          : ` In ${region}, these fit: ${names(nearby)}.`
        : id
          ? ` Di ${region} belum ada venue kurasi kami yang muat. Di luar itu: ${names(fits)}.`
          : ` None of our curated venues in ${region} fits. Elsewhere: ${names(fits)}.`;
    return {
      fixed: true,
      section: "venue",
      card: { kind: "venues", title: [list.every((venue) => venue.region === named.region) ? region : "", guests ? (id ? `muat ${guests} tamu` : `fits ${guests} guests`) : ""].filter(Boolean).join(" · "), headline: id ? `${list.length} venue` : `${list.length} ${list.length === 1 ? "venue" : "venues"}`, lines: list.map((venue) => venueLine(venue.id, lang)), venue: list[0]!.id },
      text: `${opening}${more}${guests ? "" : id ? " Sebutkan jumlah tamu supaya saya saring yang muat." : " Tell me the guest count and I will narrow them down."}`,
    };
  }
  if (asksVenue.test(s) && !venueNow && !asksPrice(s) && !/paket|package/.test(s)) {
    const guests = guestsNow ?? plan.guests;
    let list = venues.filter((venue) => !guests || venue.capacity >= guests);
    if (kind && list.some((venue) => venue.kind === kind)) list = list.filter((venue) => venue.kind === kind);
    if (/\bbali\b/.test(s)) list = list.filter((venue) => venue.region === "bali");
    else if (/jawa|java/.test(s)) list = list.filter((venue) => venue.region === "jawa");
    list = [...list].sort((a, b) => a.capacity - b.capacity);
    if (!list.length) {
      return { fixed: true, section: "venue", text: id ? `Belum ada venue kurasi kami yang muat ${guests} tamu. Yang terbesar adalah Rumah Kaca Jakarta, sampai ${venueById("jakarta").capacity} tamu.` : `None of our curated venues holds ${guests} guests. The largest is Jakarta Glasshouse, up to ${venueById("jakarta").capacity} guests.` };
    }
    const scope = [kind && list.every((venue) => venue.kind === kind) ? kindNames[kind][lang] : "", guests ? (id ? `muat ${guests} tamu` : `fits ${guests} guests`) : ""].filter(Boolean).join(" · ");
    return {
      fixed: true,
      section: "venue",
      card: { kind: "venues", title: scope || (id ? "Venue kurasi" : "Curated venues"), headline: id ? `${list.length} venue` : `${list.length} ${list.length === 1 ? "venue" : "venues"}`, lines: list.slice(0, 9).map((venue) => venueLine(venue.id, lang)), venue: list[0]!.id },
      text: guests
        ? id
          ? `Untuk ${guests} tamu ada ${list.length} venue yang muat. Yang paling pas kapasitasnya ${list[0]!.name.id}.`
          : `For ${guests} guests, ${list.length} ${list.length === 1 ? "venue fits" : "venues fit"}. The closest match in size is ${list[0]!.name.en}.`
        : id
          ? `Ini ${list.length} venue kurasi kami. Sebutkan jumlah tamu supaya saya saring yang muat.`
          : `Here are our ${list.length} curated venues. Tell me the guest count and I will narrow them down.`,
    };
  }

  const packageNow = readPackage(text);
  const sizing = guestsNow !== undefined || readStyle(text) !== undefined || readExtras(text) !== undefined;
  const earlier = turns.slice(0, -1).filter((turn) => turn.role === "user");
  const costThread = earlier.some((turn) => asksPrice(turn.text.toLowerCase()) || readBudget(turn.text) !== undefined);
  const followUp = costThread && (sizing || Boolean(venueNow) || Boolean(packageNow)) && text.length < 60 && !asksCompare.test(s);
  const wantsTotal = (asksPrice(s) && (sizing || Boolean(venueNow) || plan.guests !== undefined)) || followUp;
  if (costThread && asksCovered.test(s) && !packageNow) {
    const { input } = budgetFromPlan(plan, lang);
    const covered = estimate(input)
      .lines.filter((line) => line.id !== "tambahan")
      .map((line) => lineNames[line.id][lang]);
    return {
      fixed: true,
      section: "budget",
      card: budgetCard(input, lang),
      text: id
        ? `Perkiraan total tadi sudah memuat: ${covered.join("; ")}. Biaya jasa paket sendiri belum termasuk venue dan vendor. Angka tiap barisnya ada di kalkulator budget.`
        : `The estimate already covers: ${covered.join("; ")}. The package fee on its own does not include venue or vendors. Each line is in the budget calculator.`,
    };
  }
  if (wantsTotal && !asksCompare.test(s) && !asksTrack.test(s) && !/termasuk|include/.test(s)) {
    const { input, notes } = budgetFromPlan(plan, lang);
    const venue = venueById(input.venue);
    return {
      section: "budget",
      card: budgetCard(input, lang),
      text: [
        id
          ? `Ini perkiraan untuk ${input.guests} tamu di ${venue.name.id} dengan gaya ${styleNames[input.gaya].name.id}. Buka di kalkulator untuk mengubah pilihannya.`
          : `Here is an estimate for ${input.guests} guests at ${venue.name.en} in the ${styleNames[input.gaya].name.en} style. Open it in the calculator to change the choices.`,
        ...notes,
      ].join("\n"),
    };
  }

  if (asksPrice(s) && !packageNow && !/vendor|katering|catering|dekor|foto|venue|sewa/.test(s)) {
    return {
      fixed: true,
      section: "paket",
      text: `${id ? "Biaya jasa kami per paket:" : "Our service fee per package:"}\n${packageList(lang)}\n${id ? "Itu di luar venue dan vendor. Sebutkan jumlah tamu dan venuenya, nanti saya hitung perkiraan totalnya." : "Venue and vendors are separate. Tell me the guest count and the venue and I will estimate the total."}`,
    };
  }

  const pair = readPackages(text);
  if (pair.length === 2 && asksCompare.test(s) && !asksPrice(s)) return { fixed: true, section: "paket", text: comparePackages(pair[0]!, pair[1]!, lang) };

  // Sapaan dan ucapan terima kasih yang berdiri sendiri tidak perlu ditulis ulang.
  if (s.trim().length <= 28 && (greets.test(s.trim()) || thanks.test(s))) return { fixed: true, ...topicAnswer(text, lang) };

  return null;
}

const greets = /^(hai|halo|hello|hi|hey|pagi|siang|sore|malam|selamat|permisi|assalam)/i;
const thanks = /terima kasih|makasih|thanks|thank you|thx/i;

type Topic = { test: RegExp; section?: Section; reply: (lang: Lang) => string };

const faq = (index: number) => (lang: Lang) => faqs[index]!.a[lang];
const promise = (index: number) => (lang: Lang) => `${promises[index]!.title[lang]}. ${promises[index]!.body[lang]}`;

/** "Apa bedanya kalian dengan yang lain?" bukan soal membandingkan paket. */
const asksWhyUs = /berbeda|keunggulan|kelebihan|istimewa|unggul|kenapa (harus |mesti )?(pilih|memilih|pakai)|(beda|bedanya|perbedaan)[^.?!]{0,30}(wo|organizer|planner|vendor|yang) lain|why (choose|pick|you\b|should we)|different from|stand out|sets? (you|us) apart|other (planners|organi[sz]ers)/i;

const topics: Topic[] = [
  { test: /hujan|rain|cuaca|weather|badai|storm|angin|wind/i, section: "tanya", reply: faq(3) },
  { test: /adat|jawa|sunda|bali(nese)?\b.*(prosesi|upacara)|minang|batak|siraman|midodareni|tradition|rites|pemangku/i, section: "tanya", reply: faq(4) },
  { test: /vendor sendiri|bawa (vendor|fotografer|perias|mua)|own (vendor|photographer|makeup)|langganan/i, section: "tanya", reply: faq(5) },
  { test: /komisi|commission|transparan|transparent|markup|mark-up/i, section: "tanya", reply: promise(1) },
  { test: /planner.*organizer|organizer.*planner|bedanya wo|apa itu (wo|wedding organizer|wedding planner)/i, section: "tanya", reply: faq(0) },
  { test: /termasuk|include|sudah sama|all[- ]in/i, section: "tanya", reply: faq(1) },
  { test: /kapan (harus |sebaiknya )?(mulai|pesan|booking)|berapa lama (persiapan|sebelum)|how (far|long) (ahead|before|in advance)|when should|lead time|mepet|mendadak|last minute/i, section: "tanggal", reply: faq(2) },
  { test: /luar (bali|kota|negeri)|jarak jauh|remote|online|video call|zoom|\bldr\b|from abroad|overseas|tinggal di/i, section: "tanya", reply: faq(7) },
  {
    test: /proses|tahap|langkah|alur|urutan|timeline|jadwal persiapan|step|how does it work|cara kerja/i,
    section: "rencana",
    reply: (lang) =>
      `${lang === "id" ? "Urutannya untuk paket Klasik:" : "The order for the Classic package:"} ${steps
        .filter((step) => ["konsep", "venue", "vendor", "undangan", "meeting", "harih"].includes(step.id))
        .map((step) => `${step.before === 0 ? (lang === "id" ? "hari-H" : "the day") : lang === "id" ? `H-${step.before}` : `${step.before} days out`} ${step.title[lang].toLowerCase()}`)
        .join(", ")}. ${lang === "id" ? "Masukkan tanggal kalian di bagian Rencana untuk melihat tanggal tiap langkah." : "Enter your date in the planning section to see the date of each step."}`,
  },
  {
    test: /lacak|pelacak|track|kode|progress|progres/i,
    section: "lacak",
    reply: (lang) => (lang === "id" ? `Pasangan yang sudah bekerja dengan kami mendapat kode pelacak. Untuk mencoba, masukkan kode contoh ${weddings[0]!.code} di bagian Lacak persiapan, atau tulis kodenya di sini.` : `Couples working with us get a tracking code. To try it, enter the sample code ${weddings[0]!.code} in the tracker, or type the code here.`),
  },
  {
    test: /undangan|invitation|rsvp|monogram/i,
    section: "paket",
    reply: (lang) => (lang === "id" ? "Undangan digital dan pencatatan RSVP termasuk di paket Klasik dan Destinasi, dikirim 120 hari sebelum hari-H. Di paket lain bisa ditambahkan lewat vendor undangan kurasi kami." : "Digital invitations and RSVP tracking come with Classic and Destination, sent 120 days before the day. Other packages can add them through our curated stationers."),
  },
  {
    test: /kru|crew|tim (lapangan|kalian)|berapa orang yang|how many (people|staff)/i,
    section: "paket",
    reply: (lang) => `${lang === "id" ? "Kru kami di hari-H:" : "Our crew on the day:"} ${packages.map((item) => `${item.name[lang]} ${item.crew} ${lang === "id" ? "orang" : "people"}`).join(", ")}. ${promise(0)(lang)}`,
  },
  {
    test: /alamat|di ?mana (kantor|studio|lokasi)|where (are you|is the studio)|address|rumah sekar|jam (buka|kerja|operasional)|opening hours|buka jam|kontak|contact|telepon|phone|whats?app|\bwa\b|email/i,
    section: "konsultasi",
    reply: (lang) =>
      lang === "id"
        ? `${site.house} ada di ${fullAddress}. ${site.hours.id}. Telepon ${site.phoneLabel}, atau isi formulir konsultasi supaya kami siapkan waktunya.`
        : `${site.house} is at ${fullAddress}. ${site.hours.en}. Call ${site.phoneLabel}, or send the consultation form and we will set the time aside.`,
  },
  {
    test: /konsultasi|consult|ketemu|bertemu|meet|janji temu|appointment|booking|pesan|book\b|reserve|mulai dari mana|get started/i,
    section: "konsultasi",
    reply: (lang) =>
      lang === "id"
        ? "Pertemuan pertama 90 menit dan tanpa biaya, di Rumah Sekar atau lewat panggilan video. Isi formulir konsultasi di bagian bawah halaman: pilih tanggal dan jamnya, lalu pesannya terkirim lewat WhatsApp."
        : "The first meeting is 90 minutes and free, at Rumah Sekar or over a video call. Fill in the consultation form at the bottom of the page: pick a date and time, and the message goes out over WhatsApp.",
  },
  {
    test: /galeri|gallery|portofolio|portfolio|foto|photo|contoh (acara|pernikahan)|hasil/i,
    section: "cerita",
    reply: (lang) => (lang === "id" ? "Bagian Cerita memuat suasana pernikahan yang biasa kami tangani: adat, tepi laut, dan detailnya. Karena ini proyek konsep, fotonya foto ilustrasi." : "The Stories section shows the kind of weddings we handle: traditional, seaside, and the details. As this is a concept project, the photos are illustrations."),
  },
];

/** Jawaban kata kunci dari berkas data yang sama dengan halaman. */
export function topicAnswer(text: string, lang: Lang): Answer {
  const id = lang === "id";
  const s = text.toLowerCase();

  const paket = readPackage(text);
  if (asksWhyUs.test(s) && !paket) {
    return { section: "proses", text: `${id ? "Yang kami pegang di setiap pernikahan:" : "What we hold to at every wedding:"}\n${promises.map((item) => `• ${item.title[lang]}. ${item.body[lang]}`).join("\n")}` };
  }
  if (asksCompare.test(s) && !readVenue(text)) {
    return {
      section: "paket",
      text: `${packages.map((item) => `• ${item.name[lang]} (${rupiah(item.fee, lang)}): ${item.forWhom[lang]}`).join("\n")}\n${id ? "Kalau vendor sudah lengkap, cukup Pendamping Hari-H. Sampai 60 tamu, Intim. Di atas itu Klasik, dan Destinasi kalau tamunya ikut menginap." : "If your vendors are booked, Day-of Coordination is enough. Up to 60 guests, Intimate. Above that Classic, and Destination when guests stay over."}`,
    };
  }
  if (paket) return { section: "paket", text: packageSummary(paket, lang, asksContents.test(s)) };
  const venue = readVenue(text);
  if (venue) return { section: "venue", text: venueSummary(venue, lang) };

  const topic = topics.find((item) => item.test.test(s));
  if (topic) return { section: topic.section, text: topic.reply(lang) };

  if (greets.test(s.trim())) {
    return { text: id ? `Halo! Saya ${site.assistant}. Saya bisa memperkirakan biaya pernikahan, mengecek tanggal, menyarankan venue, atau menjelaskan paket. Mau mulai dari mana?` : `Hello! I am ${site.assistant}. I can estimate a wedding budget, check a date, suggest venues, or explain the packages. Where shall we start?` };
  }
  if (thanks.test(s)) return { text: id ? "Sama-sama. Kalau sudah siap bercerita, formulir konsultasi ada di bagian bawah halaman." : "You are welcome. When you are ready to tell us the story, the consultation form is at the bottom of the page." };

  return { section: "konsultasi", text: fallbackText(lang) };
}

const fallbackText = (lang: Lang): string =>
  lang === "id"
    ? "Saya belum punya jawabannya. Coba tanyakan perkiraan biaya untuk jumlah tamu tertentu, cek sebuah tanggal, venue yang muat, atau beda tiap paket. Untuk hal lain, tulis di catatan formulir konsultasi supaya dijawab perencana kami."
    : "I do not have an answer for that yet. Try asking for an estimate for a guest count, checking a date, venues that fit, or how the packages differ. For anything else, add it to the notes of the consultation form and a planner will reply.";

/** Benar kalau mesin tidak mengenali pesannya sama sekali. */
export function isUnknown(turns: Turn[], lang: Lang, today: string = todayIso()): boolean {
  return localAnswer(turns, lang, today).text === fallbackText(lang);
}

/** Untuk permintaan di luar urusan pernikahan: puisi, kode program, tugas sekolah. */
export function outsideAnswer(lang: Lang): Answer {
  return {
    text:
      lang === "id"
        ? `Itu di luar yang bisa saya bantu di sini. Saya ${site.assistant}, dan saya bisa memperkirakan biaya pernikahan, mengecek tanggal, menyarankan venue, atau menjelaskan paket.`
        : `That is outside what I can help with here. I am ${site.assistant}, and I can estimate a wedding budget, check a date, suggest venues, or explain the packages.`,
  };
}

/** Jawaban tanpa model bahasa. */
export function localAnswer(turns: Turn[], lang: Lang, today: string = todayIso()): Answer {
  return engineAnswer(turns, lang, today) ?? topicAnswer(turns.at(-1)?.text ?? "", lang);
}

/** Isi kartu sebagai teks, untuk memeriksa angka yang ditulis model. */
export function cardText(card: Card): string {
  return [card.title, card.headline, ...card.lines].join("\n");
}
