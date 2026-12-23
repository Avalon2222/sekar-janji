import assert from "node:assert/strict";
import { test } from "node:test";
import { feeSchedule, packageById } from "../src/data/packages.ts";
import { venueById } from "../src/data/venues.ts";
import { CONSULT_MINUTES, consultCode, consultHours, consultStartUtc, hourLabel, isOpenDay, isPhone } from "../src/lib/consult.ts";
import { isIso, weekdayOf } from "../src/lib/dates.ts";
import { findWedding, isCode, progressOf, tidyCode, weddings } from "../src/lib/tracker.ts";

test("kode pelacak dirapikan dari berbagai cara mengetik", () => {
  assert.equal(tidyCode("sj 2707 014"), "SJ-2707-014");
  assert.equal(tidyCode(" SJ-2707-014 "), "SJ-2707-014");
  assert.equal(tidyCode("sj2707014"), "SJ-2707-014");
  assert.equal(isCode(tidyCode("sj.2707.014")), true);
  assert.equal(isCode(tidyCode("halo")), false);
});

test("kode contoh ditemukan, kode lain tidak", () => {
  for (const wedding of weddings) {
    assert.ok(isCode(wedding.code));
    assert.equal(findWedding(wedding.code.toLowerCase().replace(/-/g, " "))?.couple, wedding.couple);
  }
  assert.equal(findWedding("SJ-9999-000"), null);
  assert.equal(findWedding(""), null);
});

test("data tiap pernikahan contoh masuk akal", () => {
  assert.equal(new Set(weddings.map((item) => item.code)).size, weddings.length);
  for (const wedding of weddings) {
    assert.ok(isIso(wedding.date));
    // Kode memuat tahun dan bulan pernikahan.
    assert.equal(wedding.code.slice(3, 7), `${wedding.date.slice(2, 4)}${wedding.date.slice(5, 7)}`);
    assert.ok(wedding.guests <= venueById(wedding.venue).capacity, wedding.code);
    assert.ok(wedding.guests <= packageById(wedding.paket).maxGuests, wedding.code);
    assert.ok(wedding.paid >= 0 && wedding.paid <= feeSchedule.length);
    assert.ok(wedding.tasks.length >= 5);
    const progress = progressOf(wedding);
    assert.ok(progress > 0 && progress < 100, wedding.code);
  }
});

test("kemajuan: selesai dihitung penuh, berjalan setengah", () => {
  const sample = { ...weddings[0]!, tasks: [{ ...weddings[0]!.tasks[0]!, state: "selesai" as const }, { ...weddings[0]!.tasks[0]!, state: "berjalan" as const }, { ...weddings[0]!.tasks[0]!, state: "menunggu" as const }, { ...weddings[0]!.tasks[0]!, state: "menunggu" as const }] };
  assert.equal(progressOf(sample), 38);
});

test("konsultasi: studio tutup hari Senin", () => {
  assert.equal(weekdayOf("2027-01-04"), 1);
  assert.equal(isOpenDay("2027-01-04"), false);
  assert.equal(isOpenDay("2027-01-05"), true);
  assert.equal(isOpenDay("2027-01-10"), true);
});

test("konsultasi: jam terakhir selesai sebelum studio tutup pukul 18.00", () => {
  const last = consultHours.at(-1)!;
  const [hour, minute] = last.split(".").map(Number) as [number, number];
  assert.ok(hour * 60 + minute + CONSULT_MINUTES <= 18 * 60);
  for (let index = 1; index < consultHours.length; index += 1) {
    const gap = (consultStartUtc("2027-01-05", consultHours[index]!) - consultStartUtc("2027-01-05", consultHours[index - 1]!)) / 60_000;
    assert.ok(gap >= CONSULT_MINUTES);
  }
});

test("konsultasi: jam WITA diubah ke UTC dengan benar", () => {
  assert.equal(new Date(consultStartUtc("2027-01-05", "13.00")).toISOString(), "2027-01-05T05:00:00.000Z");
  assert.equal(new Date(consultStartUtc("2027-01-05", "10.00")).toISOString(), "2027-01-05T02:00:00.000Z");
  assert.equal(hourLabel("13.00", "id"), "13.00");
  assert.equal(hourLabel("13.00", "en"), "1:00 PM");
  assert.equal(hourLabel("11.30", "en"), "11:30 AM");
});

test("konsultasi: kode sama untuk isian yang sama, beda untuk isian yang beda", () => {
  const code = consultCode("2027-01-05", "Sekar & Bima0812 3456 789013.00");
  assert.match(code, /^KS-270105-\d{3}$/);
  assert.equal(code, consultCode("2027-01-05", "sekar & bima 0812 3456 7890 13.00"));
  assert.notEqual(code, consultCode("2027-01-05", "Laras & Dimas0812 3456 789013.00"));
});

test("konsultasi: nomor WhatsApp yang masuk akal", () => {
  assert.equal(isPhone("0812 3456 7890"), true);
  assert.equal(isPhone("+62 812-3456-7890"), true);
  assert.equal(isPhone("12345"), false);
  assert.equal(isPhone("nomor saya"), false);
  assert.equal(isPhone("0812345678901234567"), false);
});
