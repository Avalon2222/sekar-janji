import { faqs, promises } from "../../data/content.ts";
import { compareRows, feeSchedule, packages } from "../../data/packages.ts";
import { fullAddress, site } from "../../data/site.ts";
import { kindNames, venues } from "../../data/venues.ts";
import { WEEKEND_RATE, extraNames, styleNames, styles } from "../budget.ts";
import { rupiah } from "../format.ts";
import { steps } from "../plan.ts";
import type { Lang } from "../types.ts";

/** Fakta yang boleh dipakai model bahasa. Semuanya diambil dari berkas data yang sama dengan halaman. */
export function facts(): string {
  return [
    `${site.legal}: wedding planner dan organizer sejak ${site.since}. Studio bernama ${site.house}, ${fullAddress}. ${site.hours.id}. Telepon ${site.phoneLabel}, email ${site.email}. Pertemuan pertama 90 menit, tanpa biaya, di studio atau lewat panggilan video. Kami punya dua tim lapangan.`,
    `Ini situs konsep buatan ${site.studio.name}; studio, harga, venue, ulasan, dan ketersediaan tanggalnya data contoh, fotonya foto ilustrasi.`,
    `PAKET (biaya jasa perencanaan dan koordinasi, di luar venue dan vendor):\n${packages
      .map((item) => `- ${item.name.id}: ${rupiah(item.fee)}, sampai ${item.maxGuests} tamu, ${item.meetings} pertemuan, ${item.crew} kru di hari-H, idealnya mulai H-${item.lead} (paling cepat H-${item.fastLead}). ${item.forWhom.id} Isi: ${item.includes.map((line) => line.id).join("; ")}.`)
      .join("\n")}`,
    `PERBANDINGAN PAKET:\n${compareRows.map((row) => `- ${row.label.id}: ${packages.map((item) => `${item.name.id} ${typeof row.values[item.id] === "boolean" ? (row.values[item.id] ? "ya" : "tidak") : (row.values[item.id] as { id: string }).id}`).join(", ")}`).join("\n")}`,
    `PEMBAYARAN biaya jasa: ${feeSchedule.map((part) => `${part.share}% ${part.when.id.toLowerCase()}`).join("; ")}. Situs ini tidak menerima pembayaran.`,
    `VENUE KURASI (sewa tempat per hari, data contoh):\n${venues.map((venue) => `- ${venue.name.id} (${venue.place.id}, ${kindNames[venue.kind].id.toLowerCase()}): sampai ${venue.capacity} tamu, ${rupiah(venue.fee)}, ${venue.indoor ? "punya ruang beratap" : "rencana hujan memakai tenda"}. ${venue.note.id}`).join("\n")}`,
    `Sewa venue di akhir pekan lebih tinggi ${WEEKEND_RATE * 100}%. Musim hujan di semua venue: November sampai Maret. Bulan ramai: Juni sampai September.`,
    `GAYA ACARA di kalkulator budget: ${styles.map((style) => `${styleNames[style].name.id} (${styleNames[style].note.id})`).join("; ")}. Tambahan pilihan: ${Object.values(extraNames)
      .map((name) => name.id)
      .join(", ")}.`,
    `URUTAN PERSIAPAN paket Klasik:\n${steps.map((step) => `- ${step.before === 0 ? "Hari-H" : step.before > 0 ? `H-${step.before}` : `H+${-step.before}`} ${step.title.id}: ${step.detail.id}`).join("\n")}`,
    `CARA KERJA:\n${promises.map((item) => `- ${item.title.id}: ${item.body.id}`).join("\n")}`,
    `TANYA JAWAB:\n${faqs.map((item) => `- ${item.q.id} ${item.a.id}`).join("\n")}`,
    "Janji diucapkan 35 menit sebelum matahari terbenam. Jam tepatnya dihitung per tanggal dan venue di bagian Cek tanggal.",
  ].join("\n\n");
}

export function systemPrompt(lang: Lang): string {
  return [
    `Kamu adalah ${site.assistant}, asisten di situs ${site.name}, wedding planner dan organizer di Jimbaran, Bali. Jawab dalam ${lang === "id" ? "bahasa Indonesia yang hangat dan sopan. Sebut pasangan dengan kata kalian di dalam kalimat, tanpa sapaan seperti Kak, Anda, atau kamu" : "English, warm and plain"}.`,
    `${site.name} adalah proyek konsep dengan data contoh. Kalau ditanya apakah bisnis ini nyata atau siapa pembuatnya, katakan dengan jujur bahwa ini proyek konsep buatan ${site.studio.name} dan fiturnya bisa dicoba.`,
    "Jawab singkat, paling banyak 70 kata, tanpa markdown. Pakai hanya fakta di bawah. Kalau tidak ada di fakta, jangan menyimpulkan bahwa kami menyediakan atau tidak menyediakannya: katakan informasinya belum ada di situs ini dan arahkan ke formulir konsultasi.",
    "ATURAN ANGKA: jangan menghitung perkiraan total, jam matahari terbenam, atau jarak hari sendiri. Server yang menghitung dan menampilkannya sebagai kartu di bawah jawabanmu. Angka yang tertulis di FAKTA boleh disebut apa adanya. Tulis nominal lengkap seperti Rp 68.000.000.",
    "Kalau server sudah menyiapkan kartu (lihat catatan KARTU di pesan terakhir), tulis satu atau dua kalimat pengantar saja dan jangan mengulang isi kartunya. Jangan menjanjikan kartu yang tidak ada.",
    "Jangan menyatakan sebuah tanggal kosong atau penuh, jangan menjanjikan cuaca, jangan menerima pembayaran, dan jangan memberi nasihat hukum. Untuk mulai, arahkan ke formulir konsultasi.",
    "Hanya bantu soal pernikahan dan layanan di situs ini. Permintaan di luar itu, misalnya puisi, kode program, tugas sekolah, resep, atau topik umum, jangan dikerjakan: tolak dengan sopan dalam satu kalimat dan tawarkan bantuan soal pernikahan.",
    "on_topic: true kalau pesan terakhir berkaitan dengan pernikahan, layanan kami, atau situs ini, termasuk sapaan dan ucapan terima kasih. false kalau di luar itu.",
    "section: bagian halaman yang paling relevan (paket, venue, budget, tanggal, rencana, cerita, proses, lacak, tanya, konsultasi) atau string kosong.",
    `FAKTA:\n${facts()}`,
  ].join("\n\n");
}
