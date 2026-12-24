import assert from "node:assert/strict";
import { test } from "node:test";
import { faqs } from "../src/data/content.ts";
import { packageById, packages } from "../src/data/packages.ts";
import { venueById } from "../src/data/venues.ts";
import { defaultBudget, estimate, venuesFor } from "../src/lib/budget.ts";
import { slotOf } from "../src/lib/dates.ts";
import { rupiah } from "../src/lib/format.ts";
import { cardText, engineAnswer, guestsWithin, isUnknown, localAnswer, outsideAnswer, planFromTurns, topicAnswer } from "../src/lib/chat/engine.ts";
import type { Turn } from "../src/lib/chat/engine.ts";
import { facts, systemPrompt } from "../src/lib/chat/knowledge.ts";
import { figuresIn, readModelReply } from "../src/lib/chat/model.ts";
import { amountsIn, readBudget, readCode, readDate, readExtras, readGuests, readKind, readLeadDays, readMonth, readPackage, readPackages, readStyle, readVenue, readWeekend } from "../src/lib/chat/read.ts";

const today = "2026-12-24";
const ask = (...texts: string[]): Turn[] => texts.map((text) => ({ role: "user" as const, text }));

test("membaca jumlah tamu", () => {
  assert.equal(readGuests("untuk 150 tamu"), 150);
  assert.equal(readGuests("sekitar 80 orang saja"), 80);
  assert.equal(readGuests("200an undangan"), 200);
  assert.equal(readGuests("a wedding for 120 guests"), 120);
  assert.equal(readGuests("tamu sekitar 300"), 300);
  assert.equal(readGuests("budget 300 juta"), undefined);
  assert.equal(readGuests("tamu 300 juta"), undefined);
  assert.equal(readGuests("17 Juli 2027"), undefined);
});

test("membaca paket, venue, jenis tempat, dan gaya", () => {
  assert.equal(readPackage("paket intim itu apa"), "intim");
  assert.equal(readPackage("destination wedding"), "destinasi");
  assert.equal(readPackage("hari-H saja"), "harih");
  assert.equal(readPackage("day-of coordination"), "harih");
  assert.equal(readPackage("full planning"), "klasik");
  assert.equal(readPackage("berapa biayanya"), undefined);
  assert.equal(readPackage("paket kedua itu isinya apa"), "intim");
  assert.equal(readPackage("paket nomor 3 berapa"), "klasik");
  assert.equal(readPackage("paket ke-4"), "destinasi");
  assert.equal(readPackage("paket 2 berapa?"), "intim");
  assert.equal(readPackage("paket terakhir"), "destinasi");
  assert.equal(readPackage("paket yang paling murah yang mana"), "harih");
  assert.equal(readPackage("yang termurah itu paket apa"), "harih");
  assert.equal(readPackage("paket terlengkap"), "destinasi");
  assert.equal(readPackage("the second package"), "intim");
  assert.equal(readPackage("package 3"), "klasik");
  assert.equal(readPackage("what is the cheapest package"), "harih");
  assert.equal(readPackage("the most expensive package"), "destinasi");
  assert.equal(readPackage("paket 3 hari 2 malam ada?"), undefined);
  assert.equal(readPackage("pertemuan pertama itu gratis?"), undefined);
  assert.equal(readPackage("paket untuk 150 tamu"), undefined);
  assert.equal(readVenue("di Uluwatu"), "uluwatu");
  assert.equal(readVenue("dekat candi Prambanan, Jogja"), "prambanan");
  assert.equal(readVenue("Labuan Bajo"), "labuan-bajo");
  assert.equal(readVenue("di mana saja"), undefined);
  assert.equal(readKind("yang di tepi pantai"), "pantai");
  assert.equal(readKind("on a cliff"), "tebing");
  assert.equal(readStyle("yang sederhana saja"), "hangat");
  assert.equal(readStyle("grand and lavish"), "megah");
  assert.equal(readStyle("elegan"), "anggun");
});

test("membaca tambahan dan hari", () => {
  assert.deepEqual(readExtras("pakai band dan kembang api"), ["band", "kembangapi"]);
  assert.deepEqual(readExtras("tanpa tambahan"), []);
  assert.equal(readExtras("150 tamu"), undefined);
  assert.equal(readWeekend("hari Sabtu"), true);
  assert.equal(readWeekend("on a weekday"), false);
  assert.equal(readWeekend("minggu depan saya kabari"), undefined);
});

test("membaca tanggal dalam berbagai bentuk", () => {
  assert.equal(readDate("17 Juli 2027", today), "2027-07-17");
  assert.equal(readDate("July 17, 2027", today), "2027-07-17");
  assert.equal(readDate("17/7/2027", today), "2027-07-17");
  assert.equal(readDate("tanggal 2027-07-17 bisa?", today), "2027-07-17");
  assert.equal(readDate("17th of July", today), "2027-07-17");
  assert.equal(readDate("5 Januari", today), "2027-01-05");
  assert.equal(readDate("24 Desember", today), "2027-12-24");
  assert.equal(readDate("30 Februari 2027", today), undefined);
  assert.equal(readDate("untuk 150 tamu", today), undefined);
  assert.equal(readMonth("bulan Agustus"), 8);
  assert.equal(readMonth("in May"), 5);
  assert.equal(readMonth("may I ask"), undefined);
});

test("membaca nominal rupiah", () => {
  assert.deepEqual(amountsIn("Rp 450 juta"), [450_000_000]);
  assert.deepEqual(amountsIn("1,2 miliar"), [1_200_000_000]);
  assert.deepEqual(amountsIn("Rp 68.000.000"), [68_000_000]);
  assert.deepEqual(amountsIn("300 million"), [300_000_000]);
  assert.deepEqual(amountsIn("1.5 M atau 500 jt"), [1_500_000_000, 500_000_000]);
  assert.deepEqual(amountsIn("150 tamu"), []);
  assert.equal(readBudget("budget kami 450 juta"), 450_000_000);
  assert.equal(readBudget("paket klasik 68 juta ya?"), undefined);
  assert.equal(readCode("kode saya sj 2707 014"), "SJ-2707-014");
  assert.equal(readCode("halo"), undefined);
});

test("pilihan dikumpulkan dari seluruh obrolan, pesan terbaru menimpa yang lama", () => {
  const plan = planFromTurns(ask("150 tamu di Uluwatu", "gaya megah", "jadinya 120 tamu"), today);
  assert.equal(plan.guests, 120);
  assert.equal(plan.venue, "uluwatu");
  assert.equal(plan.gaya, "megah");
});

test("perkiraan biaya di obrolan sama dengan kalkulator", () => {
  const reply = engineAnswer(ask("Berapa biaya untuk 150 tamu di Uluwatu?"), "id", today)!;
  assert.equal(reply.section, "budget");
  assert.equal(reply.card?.kind, "budget");
  if (reply.card?.kind !== "budget") return;
  assert.equal(reply.card.input.guests, 150);
  assert.equal(reply.card.input.venue, "uluwatu");
  const total = estimate(reply.card.input).total;
  assert.ok(cardText(reply.card).includes(rupiah(total, "id")));
  const en = engineAnswer(ask("How much for 150 guests in Uluwatu?"), "en", today)!;
  assert.equal(en.card?.kind, "budget");
  assert.ok(cardText(en.card!).includes(rupiah(total, "en")));
});

test("tamu melebihi venue: venue yang disebut tetap dipakai, dengan saran dari daerah yang sama", () => {
  const reply = engineAnswer(ask("Berapa biaya untuk 200 tamu di Uluwatu?"), "id", today)!;
  assert.equal(reply.card?.kind, "budget");
  if (reply.card?.kind !== "budget") return;
  assert.equal(reply.card.input.venue, "uluwatu");
  assert.ok(reply.text.includes(`muat sampai ${venueById("uluwatu").capacity} tamu`));
  const suggested = venuesFor(200, "uluwatu")[0]!;
  assert.equal(venueById(suggested).region, "bali");
  assert.ok(venueById(suggested).capacity >= 200);
  assert.ok(reply.text.includes(venueById(suggested).name.id));
  // Tanpa venue yang disebut, mesin memilih sendiri venue yang muat.
  const open = engineAnswer(ask("Berapa biaya untuk 200 tamu?"), "id", today)!;
  assert.equal(open.card?.kind, "budget");
  if (open.card?.kind !== "budget") return;
  assert.ok(venueById(open.card.input.venue).capacity >= 200);
  assert.equal(venueById(open.card.input.venue).region, "bali");
});

test("pertanyaan lanjutan pendek memakai konteks sebelumnya", () => {
  const reply = engineAnswer(ask("Berapa biaya untuk 150 tamu di Uluwatu?", "kalau 100 tamu?"), "id", today)!;
  assert.equal(reply.card?.kind, "budget");
  if (reply.card?.kind !== "budget") return;
  assert.equal(reply.card.input.guests, 100);
  assert.equal(reply.card.input.venue, "uluwatu");
});

test("anggaran: gaya yang masuk tidak melebihi anggaran", () => {
  const reply = engineAnswer(ask("Budget kami 600 juta untuk 150 tamu di Uluwatu"), "id", today)!;
  assert.equal(reply.fixed, true);
  assert.equal(reply.card?.kind, "budget");
  if (reply.card?.kind !== "budget") return;
  assert.ok(estimate(reply.card.input).total <= 600_000_000);
  const low = engineAnswer(ask("Budget kami 100 juta untuk 150 tamu di Uluwatu"), "id", today)!;
  assert.match(low.text, /belum cukup/);
});

test("anggaran tanpa jumlah tamu: jumlah tamu yang masuk dihitung mesin", () => {
  const guests = guestsWithin(400_000_000, "uluwatu", "hangat", { extras: [], weekend: true });
  assert.ok(guests > 0);
  assert.ok(estimate({ guests, venue: "uluwatu", gaya: "hangat", extras: [], weekend: true, paket: "klasik" }).total <= 400_000_000 || guests <= packageById("intim").maxGuests);
  const reply = engineAnswer(ask("budget 400 juta cukup untuk berapa tamu?"), "id", today)!;
  assert.equal(reply.section, "budget");
  assert.equal(reply.fixed, true);
});

test("cek tanggal lewat obrolan mengikuti kalender yang sama", () => {
  const reply = engineAnswer(ask("Tanggal 17 Juli 2027 masih kosong?"), "id", today)!;
  assert.equal(reply.fixed, true);
  assert.equal(reply.section, "tanggal");
  assert.equal(reply.card?.kind, "date");
  if (reply.card?.kind !== "date") return;
  assert.equal(reply.card.date, "2027-07-17");
  const slot = slotOf("2027-07-17");
  assert.match(reply.text, { kosong: /masih kosong/, terbatas: /tinggal satu/, penuh: /sudah terisi/ }[slot]);
  assert.match(engineAnswer(ask("1 Desember 2026 bisa?"), "id", today)!.text, /sudah lewat/);
});

test("jam matahari terbenam dijawab mesin", () => {
  const reply = engineAnswer(ask("Sunset di Uluwatu bulan Juli jam berapa?"), "id", today)!;
  assert.equal(reply.fixed, true);
  assert.match(reply.text, /18\.1\d WITA/);
  assert.match(reply.text, /17\.[34]\d/);
  assert.match(engineAnswer(ask("What time is sunset in Uluwatu in July?"), "en", today)!.text, /6:1\d PM WITA/);
});

test("venue menurut jumlah tamu", () => {
  const reply = engineAnswer(ask("Rekomendasi venue untuk 250 tamu?"), "id", today)!;
  assert.equal(reply.card?.kind, "venues");
  if (reply.card?.kind !== "venues") return;
  assert.ok(venueById(reply.card.venue!).capacity >= 250);
  const none = engineAnswer(ask("Rekomendasi venue untuk 2000 tamu?"), "id", today)!;
  assert.equal(none.card, undefined);
  assert.match(none.text, /Belum ada venue/);
});

test("saran venue di sekitar tempat yang disebut tidak keluar dari wilayahnya", () => {
  const jogja = engineAnswer(ask("Kami mau nikah 300 tamu di Jogja, venue apa yang cocok?"), "id", today)!;
  assert.equal(jogja.fixed, true);
  assert.match(jogja.text, /Pelataran Prambanan/);
  assert.doesNotMatch(jogja.text, /Sanur|Jimbaran|Uluwatu/);
  assert.equal(jogja.card?.kind, "venues");
  if (jogja.card?.kind !== "venues") return;
  assert.equal(jogja.card.venue, "prambanan");
  for (const line of jogja.card.lines) assert.doesNotMatch(line, /Bali/);

  const small = engineAnswer(ask("200 tamu di Uluwatu, ada saran venue?"), "id", today)!;
  assert.match(small.text, /muat sampai 150 tamu/);
  assert.match(small.text, /Pantai Jimbaran/);
  assert.doesNotMatch(small.text, /Prambanan|Jakarta/);

  const none = engineAnswer(ask("Which venue would you suggest in Ubud for 400 guests?"), "en", today)!;
  assert.match(none.text, /None of our curated venues in Bali fits/);
  assert.match(none.text, /Prambanan Grounds/);

  // Bertanya tentang satu venue, bukan minta saran: tetap dijawab dari keterangan venuenya.
  assert.equal(engineAnswer(ask("Venue di Uluwatu itu seperti apa?"), "id", today), null);
  assert.match(localAnswer(ask("Venue di Uluwatu itu seperti apa?"), "id", today).text, /Tebing Karang Uluwatu/);
});

test("jarak waktu tanpa tanggal: paket yang masih mungkin dihitung dari data paket", () => {
  assert.equal(readLeadDays("nikahnya 2 bulan lagi, masih keburu?"), 60);
  assert.equal(readLeadDays("sebulan lagi"), 30);
  assert.equal(readLeadDays("tiga minggu lagi"), 21);
  assert.equal(readLeadDays("tahun depan"), 365);
  assert.equal(readLeadDays("our wedding is in six weeks"), 42);
  assert.equal(readLeadDays("8 months from now"), 240);
  assert.equal(readLeadDays("paket 3 hari 2 malam"), undefined);
  assert.equal(readLeadDays("150 tamu di Uluwatu"), undefined);

  const reply = engineAnswer(ask("Nikahnya 2 bulan lagi, masih keburu?"), "id", today)!;
  assert.equal(reply.fixed, true);
  assert.equal(reply.section, "tanggal");
  for (const paket of packages) {
    const line = reply.text.split("\n").find((item) => item.includes(`${paket.name.id}:`))!;
    assert.match(line, 60 >= paket.lead ? /ideal/ : 60 >= paket.fastLead ? /jalur cepat/ : new RegExp(`terlalu mepet, paling cepat H-${paket.fastLead}`), paket.id);
  }
  assert.match(engineAnswer(ask("Our wedding is in three weeks, is it too late?"), "en", today)!.text, /Day-of Coordination: still possible/);
  // Janji temu bukan hari pernikahan.
  assert.equal(engineAnswer(ask("Minggu depan bisa ketemu?"), "id", today), null);
});

test("pertanyaan lanjutan soal isi perkiraan dan soal tanggal yang sama dijawab mesin", () => {
  const covered = engineAnswer(ask("Berapa biaya 100 tamu di Jimbaran paket klasik", "itu udah termasuk makeup sama foto?"), "id", today)!;
  assert.equal(covered.fixed, true);
  assert.equal(covered.card?.kind, "budget");
  assert.match(covered.text, /Foto dan video/);
  assert.match(covered.text, /Busana dan rias/);
  assert.match(covered.text, /belum termasuk venue dan vendor/);
  assert.match(engineAnswer(ask("How much for 100 guests in Jimbaran", "does that include photo and makeup?"), "en", today)!.text, /Photo and video; Attire and makeup/);
  // Tanpa obrolan soal biaya, pertanyaan yang sama tetap memakai tanya jawab.
  assert.equal(engineAnswer(ask("Harga paket sudah termasuk venue?"), "id", today)?.card, undefined);

  const open = ["2027-06-26", "2027-07-10", "2027-07-24", "2027-08-07"].find((date) => slotOf(date) === "kosong")!;
  const again = engineAnswer(ask(`${open} kosong?`, "berarti pasti bisa ya tanggal itu?"), "id", today)!;
  assert.equal(again.fixed, true);
  assert.equal(again.card?.kind, "date");
  if (again.card?.kind !== "date") return;
  assert.equal(again.card.date, open);
  assert.match(again.text, /masih kosong/);
  assert.match(again.text, /sampai tanggalnya dikunci/);
});

test("jam matahari terbenam untuk tanggal tertentu disebut di kalimatnya", () => {
  const reply = engineAnswer(ask("Jam berapa sunset di Uluwatu tanggal 17 Juli 2027?"), "id", today)!;
  assert.equal(reply.fixed, true);
  assert.match(reply.text, /^Di Tebing Karang Uluwatu pada Sabtu, 17 Juli 2027 matahari terbenam pukul 18\.15 WITA, jadi janji paling pas diucapkan 17\.40\./);
  assert.match(reply.text, /Hari itu/);
  assert.match(engineAnswer(ask("What time is sunset in Uluwatu on July 17, 2027?"), "en", today)!.text, /the sun sets at 6:15 PM WITA, so vows work best at 5:40 PM/);
});

test("pelacak, uang muka, dan pertanyaan soal keaslian punya jawaban tetap", () => {
  const track = engineAnswer(ask("kode saya SJ-2707-014"), "id", today)!;
  assert.equal(track.card?.kind, "track");
  assert.match(track.card!.headline, /50% siap/);
  assert.match(engineAnswer(ask("SJ-0000-000"), "id", today)!.text, /tidak ditemukan/);
  const pay = engineAnswer(ask("Bisa bayar DP sekarang?"), "id", today)!;
  assert.equal(pay.fixed, true);
  assert.equal(pay.text, faqs[6]!.a.id);
  assert.doesNotMatch(pay.text, /\b\d{10,}\b/);
  const real = engineAnswer(ask("Ini wedding organizer asli?"), "id", today)!;
  assert.equal(real.fixed, true);
  assert.match(real.text, /proyek konsep/);
  assert.match(engineAnswer(ask("Is this a real company?"), "en", today)!.text, /concept project/);
});

test("isi paket dan perbandingan paket dari data yang sama dengan halaman", () => {
  const contents = localAnswer(ask("Paket intim termasuk apa saja?"), "id", today);
  assert.equal(contents.section, "paket");
  for (const line of packageById("intim").includes) assert.ok(contents.text.includes(line.id), line.id);
  assert.ok(contents.text.includes(rupiah(packageById("intim").fee, "id")));
  const compare = topicAnswer("Apa bedanya tiap paket?", "id");
  for (const paket of packages) assert.ok(compare.text.includes(paket.name.id));
  const fees = localAnswer(ask("Berapa harganya?"), "id", today);
  for (const paket of packages) assert.ok(fees.text.includes(rupiah(paket.fee, "id")));
});

test("pertanyaan di luar topik tetap mendapat jawaban yang mengarahkan", () => {
  const reply = localAnswer(ask("resep rendang dong"), "id", today);
  assert.equal(reply.section, "konsultasi");
  assert.equal(reply.card, undefined);
  assert.match(localAnswer(ask("halo"), "id", today).text, /Sekar/);
  assert.match(localAnswer(ask("hello"), "en", today).text, /Sekar/);
});

test("angka selain rupiah dibaca tanpa pemisah", () => {
  assert.deepEqual(figuresIn("150 tamu, H-240, pukul 17.40, Rp 68 juta, 5%"), ["150", "240", "1740"]);
});

const reply = (text: string, section = "", onTopic = true) => JSON.stringify({ on_topic: onTopic, reply: text, section });

test("jawaban model: ditolak kalau memuat nominal atau angka yang tidak dikenal", () => {
  const turns = ask("Apa yang membuat kalian berbeda?");
  assert.ok(readModelReply(reply("Kami tidak mengambil komisi dari vendor, dan satu perencana mendampingi sampai hari-H."), turns, "id", today));
  assert.equal(readModelReply(reply("Paket Klasik hanya Rp 25 juta."), turns, "id", today), null);
  assert.equal(readModelReply(reply("Kami sudah menangani 900 pernikahan."), turns, "id", today), null);
  assert.ok(readModelReply(reply(`Biaya jasa paket Klasik ${rupiah(packageById("klasik").fee, "id")}.`), turns, "id", today));
});

test("jawaban model: ditolak kalau menjamin, mengaku tahu ketersediaan, atau menjanjikan kartu", () => {
  const turns = ask("Bagaimana kalau hujan?");
  assert.equal(readModelReply(reply("Tenang, dijamin cerah."), turns, "id", today), null);
  assert.equal(readModelReply(reply("Tanggal itu masih kosong."), turns, "id", today), null);
  assert.equal(readModelReply(reply("Rinciannya ada di kartu di bawah."), turns, "id", today), null);
  assert.equal(readModelReply("bukan json", turns, "id", today), null);
  assert.equal(readModelReply(JSON.stringify({ section: "paket" }), turns, "id", today), null);
});

test("jawaban model: klaim ketersediaan tanggal ditolak, kalimat dari data tetap lolos", () => {
  const turns = ask("Ceritakan paket Klasik");
  assert.equal(readModelReply(reply("Tanggal 26 Juni 2027 masih tersedia untuk kalian."), turns, "id", today), null);
  assert.equal(readModelReply(reply("26 Juni 2027 sudah penuh."), turns, "id", today), null);
  assert.equal(readModelReply(reply("That date is still available."), turns, "en", today), null);
  assert.equal(readModelReply(reply("June 26, 2027 is already booked."), turns, "en", today), null);
  assert.ok(readModelReply(reply(`Paket Klasik: ${packageById("klasik").tagline.id}`), turns, "id", today));
  assert.ok(readModelReply(reply("Jalur cepat masih bisa selama tanggal dan venuenya kosong."), turns, "id", today));
});

test("jawaban model: permintaan di luar topik diarahkan kembali, sapaan tidak", () => {
  const poem = ask("Buatkan puisi tentang kucing dong");
  assert.equal(isUnknown(poem, "id", today), true);
  assert.deepEqual(readModelReply(reply("Kucing kecil melangkah lembut.", "", false), poem, "id", today), outsideAnswer("id"));
  assert.match(outsideAnswer("en").text, /outside what I can help with/);
  // Model menilai di luar topik, tetapi mesin mengenali pesannya: jawaban model tetap dipakai.
  const rain = ask("Bagaimana kalau hujan?");
  assert.equal(isUnknown(rain, "id", today), false);
  assert.equal(readModelReply(reply("Setiap acara luar ruang punya denah kedua.", "", false), rain, "id", today)!.text, "Setiap acara luar ruang punya denah kedua.");
  // Baris baru yang ditulis model sebagai dua karakter dirapikan, begitu juga tanda pisah panjang.
  assert.equal(readModelReply(reply("Baris satu.\\nBaris dua."), rain, "id", today)!.text, "Baris satu.\nBaris dua.");
  assert.equal(readModelReply(reply("Bisa \u2013 lewat panggilan video."), rain, "id", today)!.text, "Bisa, lewat panggilan video.");
  assert.equal(readModelReply(reply("Bisa\u2014lewat panggilan video."), rain, "id", today)!.text, "Bisa, lewat panggilan video.");
});

test("\"berapa\" yang bukan soal harga tidak dijawab dengan daftar biaya", () => {
  for (const text of ["Alamat studionya di mana, buka jam berapa?", "Berapa lama persiapannya?", "Berapa orang kru kalian di hari-H?", "How many people are on your crew?"]) {
    assert.equal(engineAnswer(ask(text), /how/i.test(text) ? "en" : "id", today), null, text);
  }
  assert.match(localAnswer(ask("Alamat studionya di mana, buka jam berapa?"), "id", today).text, /Jimbaran/);
  assert.match(localAnswer(ask("Berapa orang kru kalian di hari-H?"), "id", today).text, /Kru kami di hari-H/);
  // Yang memang soal harga tetap dijawab mesin.
  assert.match(engineAnswer(ask("Berapa biayanya?"), "id", today)!.text, /Biaya jasa kami per paket/);
  assert.equal(engineAnswer(ask("150 tamu di Uluwatu, berapa?"), "id", today)!.card?.kind, "budget");
});

test("pertanyaan soal apa yang membedakan kami dijawab dari cara kerja, bukan daftar paket", () => {
  for (const [text, lang] of [["Apa bedanya kalian dengan WO lain?", "id"], ["Kenapa harus pilih Sekar Janji?", "id"], ["What makes you different from other planners?", "en"]] as const) {
    const reply = topicAnswer(text, lang);
    assert.equal(reply.section, "proses", text);
    assert.match(reply.text, lang === "id" ? /komisi/ : /commission/, text);
  }
  assert.equal(topicAnswer("Apa bedanya paket Intim dan Klasik?", "id").section, "paket");
  assert.match(topicAnswer("Kelebihan paket Klasik apa?", "id").text, /^Klasik:/);
});

test("membandingkan dua paket yang disebut memakai angka dan tabel dari data", () => {
  assert.deepEqual(readPackages("bedanya paket klasik sama destinasi apa"), ["klasik", "destinasi"]);
  assert.deepEqual(readPackages("Intimate vs day-of coordination"), ["harih", "intim"]);
  assert.deepEqual(readPackages("paket apa saja"), []);
  const reply = engineAnswer(ask("Bedanya paket Klasik sama Destinasi apa?"), "id", today)!;
  assert.equal(reply.fixed, true);
  assert.equal(reply.section, "paket");
  for (const key of ["klasik", "destinasi"] as const) {
    const paket = packageById(key);
    const line = reply.text.split("\n").find((item) => item.startsWith(`• ${paket.name.id}:`))!;
    assert.ok(line.includes(rupiah(paket.fee, "id")), key);
    assert.ok(line.includes(`sampai ${paket.maxGuests} tamu`), key);
    assert.ok(line.includes(paket.forWhom.id), key);
  }
  assert.match(reply.text, /Hanya di Destinasi: Meja bantuan tamu luar kota\./);
  assert.doesNotMatch(reply.text, /Hanya di Klasik/);
  assert.match(engineAnswer(ask("What is the difference between Intimate and Classic?"), "en", today)!.text, /Only in Classic: Digital invitations and RSVP\./);
  // Tanpa dua nama paket, perbandingan umum tetap dari jawaban topik.
  assert.equal(engineAnswer(ask("Paket mana yang cocok untuk kami?"), "id", today), null);
});

test("sapaan dan ucapan terima kasih yang berdiri sendiri dijawab mesin", () => {
  const hello = engineAnswer(ask("halo kak"), "id", today)!;
  assert.equal(hello.fixed, true);
  assert.match(hello.text, /Saya Sekar/);
  assert.equal(engineAnswer(ask("makasih ya"), "id", today)!.fixed, true);
  assert.match(engineAnswer(ask("thanks!"), "en", today)!.text, /You are welcome/);
  // Sapaan yang diikuti pertanyaan tetap diteruskan.
  assert.equal(engineAnswer(ask("Halo, apa yang membuat kalian berbeda dari yang lain?"), "id", today), null);
});

test("jawaban model: jawaban tetap dari mesin tidak pernah ditimpa", () => {
  const turns = ask("Tanggal 17 Juli 2027 masih kosong?");
  const fixed = engineAnswer(turns, "id", today)!;
  assert.deepEqual(readModelReply(reply("Tanggal itu pasti tersedia!"), turns, "id", today), fixed);
});

test("jawaban model dengan kartu: kartu tetap dari mesin, pengantar panjang atau yang menjelaskan isi total ditolak", () => {
  const turns = ask("Berapa biaya untuk 150 tamu di Uluwatu?");
  const engine = engineAnswer(turns, "id", today)!;
  const good = readModelReply(reply("Ini perkiraan untuk 150 tamu di Uluwatu. Angkanya bisa diubah di kalkulator."), turns, "id", today)!;
  assert.deepEqual(good.card, engine.card);
  assert.equal(good.section, "budget");
  assert.equal(readModelReply(reply("Perkiraan ini sudah termasuk semua vendor."), turns, "id", today), null);
  assert.equal(readModelReply(reply("Ini perkiraannya. ".repeat(30)), turns, "id", today), null);
});

test("jawaban model dirapikan: tanpa markdown, bagian tak dikenal diganti", () => {
  const turns = ask("Bisa bawa vendor sendiri?");
  const tidy = readModelReply(reply("**Bisa.** Vendor pilihan kalian kami koordinasikan.", "tidak-ada"), turns, "id", today)!;
  assert.equal(tidy.text, "Bisa. Vendor pilihan kalian kami koordinasikan.");
  assert.equal(tidy.section, "tanya");
});

test("bahan untuk model: memuat angka dari data dan tetap ringkas", () => {
  const text = facts();
  for (const paket of packages) assert.ok(amountsIn(text).includes(paket.fee), paket.id);
  for (const lang of ["id", "en"] as const) {
    const prompt = systemPrompt(lang);
    assert.ok(prompt.length < 12_000, `${lang}: ${prompt.length}`);
    assert.match(prompt, /konsep|concept/i);
  }
  assert.equal(defaultBudget.venue, "uluwatu");
});
