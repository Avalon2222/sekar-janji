import assert from "node:assert/strict";
import { test } from "node:test";
import { storyDate, storyPlan, storySunset } from "../src/data/story.ts";
import { venues } from "../src/data/venues.ts";
import { clockText } from "../src/lib/format.ts";
import { afternoonPlan, dayOfYear, sunTimes } from "../src/lib/sun.ts";

// Uluwatu, Bali: 8,83 LS, 115,09 BT, WITA (UTC+8).
const bali = (iso: string) => sunTimes(iso, -8.83, 115.09, 8);
const between = (value: number, from: string, to: string) => {
  const minutes = (text: string) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
  assert.ok(value >= minutes(from) && value <= minutes(to), `${clockText(value)} di luar ${from} sampai ${to}`);
};

test("hari ke berapa dalam setahun", () => {
  assert.equal(dayOfYear(2027, 1, 1), 1);
  assert.equal(dayOfYear(2027, 12, 31), 365);
  assert.equal(dayOfYear(2028, 12, 31), 366);
});

test("matahari terbenam di Bali cocok dengan tabel almanak", () => {
  // Pertengahan tahun matahari terbenam paling awal, akhir tahun paling lambat.
  between(bali("2027-06-21").sunset, "18.05", "18.20");
  between(bali("2027-07-17").sunset, "18.08", "18.22");
  between(bali("2027-09-23").sunset, "18.12", "18.26");
  between(bali("2027-12-25").sunset, "18.32", "18.48");
  between(bali("2027-06-21").sunrise, "06.20", "06.40");
  between(bali("2027-12-25").sunrise, "05.50", "06.10");
});

test("urutan cahaya sore: keemasan, terbenam, lalu gelap", () => {
  for (const venue of venues) {
    for (const month of [1, 4, 7, 10]) {
      const times = sunTimes(`2027-${String(month).padStart(2, "0")}-15`, venue.lat, venue.lon, venue.utc);
      assert.ok(times.sunrise < times.golden && times.golden < times.sunset && times.sunset < times.dusk, `${venue.id} bulan ${month}`);
      assert.ok(times.sunset - times.golden > 15 && times.sunset - times.golden < 45);
      // Di Indonesia matahari selalu terbenam antara pukul 17.15 dan 19.00 waktu setempat.
      between(times.sunset, "17.15", "19.00");
    }
  }
});

test("venue di barat pada zona waktu yang sama melihat matahari terbenam lebih lambat", () => {
  const uluwatu = venues.find((venue) => venue.id === "uluwatu")!;
  const komodo = venues.find((venue) => venue.id === "labuan-bajo")!;
  const a = sunTimes("2027-07-17", uluwatu.lat, uluwatu.lon, uluwatu.utc).sunset;
  const b = sunTimes("2027-07-17", komodo.lat, komodo.lon, komodo.utc).sunset;
  assert.ok(a > b);
});

test("janji disarankan 35 menit sebelum matahari terbenam, dibulatkan ke lima menit", () => {
  const times = bali("2027-07-17");
  const plan = afternoonPlan(times);
  assert.equal(plan.vows % 5, 0);
  assert.ok(Math.abs(times.sunset - 35 - plan.vows) <= 2.5);
  assert.ok(plan.guests < plan.ceremony && plan.ceremony < plan.vows && plan.vows < plan.portraits && plan.portraits < plan.dinner);
  assert.ok(plan.portraits <= times.sunset);
  assert.ok(plan.dinner > times.dusk);
});

test("jam di cerita adegan dihitung dari matahari terbenam pada tanggal cerita", () => {
  const times = bali(storyDate);
  assert.ok(Math.abs(times.sunset - storySunset) < 2);
  assert.deepEqual(storyPlan, afternoonPlan(sunTimes(storyDate, venues[0]!.lat, venues[0]!.lon, venues[0]!.utc)));
  assert.equal(clockText(storyPlan.vows), "17.40");
});

test("jam ditulis menurut bahasa", () => {
  assert.equal(clockText(17 * 60 + 40, "id"), "17.40");
  assert.equal(clockText(17 * 60 + 40, "en"), "5:40 PM");
  assert.equal(clockText(5, "en"), "12:05 AM");
  assert.equal(clockText(12 * 60, "en"), "12:00 PM");
  assert.equal(clockText(24 * 60 + 30, "id"), "00.30");
});
