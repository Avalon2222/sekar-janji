import assert from "node:assert/strict";
import { test } from "node:test";
import { packageById } from "../src/data/packages.ts";
import { BOOKING_WINDOW, addDays, checkDate, daysBetween, isIso, leadOf, nearbyOpen, seasonOf, slotOf, suggestedDate, todayIso, weekdayOf } from "../src/lib/dates.ts";
import { dateText } from "../src/lib/format.ts";

const today = "2026-12-24";

test("hitungan hari dan nama hari", () => {
  assert.equal(addDays("2027-02-27", 2), "2027-03-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(daysBetween("2026-12-24", "2027-07-17"), 205);
  assert.equal(weekdayOf("2027-07-17"), 6);
  assert.equal(weekdayOf("2027-01-04"), 1);
  assert.equal(dateText("2027-07-17", "id", true), "Sabtu, 17 Juli 2027");
  assert.equal(dateText("2027-07-17", "en", true), "Saturday, July 17, 2027");
  assert.equal(dateText("2027-07-17", "id"), "17 Juli 2027");
});

test("tanggal yang tidak ada ditolak", () => {
  assert.equal(isIso("2027-02-29"), false);
  assert.equal(isIso("2028-02-29"), true);
  assert.equal(isIso("17-07-2027"), false);
  assert.equal(isIso("2027-13-01"), false);
});

test("hari ini mengikuti jam Bali, bukan jam pengunjung", () => {
  assert.equal(todayIso(new Date("2026-12-23T15:59:00Z")), "2026-12-23");
  assert.equal(todayIso(new Date("2026-12-23T16:01:00Z")), "2026-12-24");
});

test("ketersediaan satu tanggal selalu sama dan akhir pekan lebih cepat penuh", () => {
  assert.equal(slotOf("2027-07-17"), slotOf("2027-07-17"));
  const count = (weekday: number) => {
    let busy = 0;
    let all = 0;
    for (let day = 1; day <= 730; day += 1) {
      const date = addDays(today, day);
      if (weekdayOf(date) !== weekday) continue;
      all += 1;
      if (slotOf(date) !== "kosong") busy += 1;
    }
    return busy / all;
  };
  assert.ok(count(6) > count(0));
  assert.ok(count(0) > count(3));
  assert.ok(count(6) > 0.4 && count(6) < 0.95);
  assert.ok(count(3) < 0.3);
});

test("musim: hujan, peralihan, dan kering", () => {
  assert.equal(seasonOf("uluwatu", 1), "hujan");
  assert.equal(seasonOf("uluwatu", 4), "peralihan");
  assert.equal(seasonOf("uluwatu", 10), "peralihan");
  assert.equal(seasonOf("uluwatu", 7), "kering");
});

test("jarak waktu menurut paket", () => {
  const klasik = packageById("klasik");
  assert.equal(leadOf(klasik.lead, "klasik"), "ideal");
  assert.equal(leadOf(klasik.lead - 1, "klasik"), "cepat");
  assert.equal(leadOf(klasik.fastLead - 1, "klasik"), "mepet");
  assert.equal(leadOf(packageById("harih").fastLead, "harih"), "cepat");
});

test("cek tanggal: lewat, terlalu jauh, dan tanggal biasa", () => {
  assert.equal(checkDate("2026-12-24", "uluwatu", "klasik", today).status, "lewat");
  assert.equal(checkDate("2026-12-01", "uluwatu", "klasik", today).status, "lewat");
  assert.equal(checkDate(addDays(today, BOOKING_WINDOW + 1), "uluwatu", "klasik", today).status, "jauh");
  const check = checkDate("2027-07-17", "uluwatu", "klasik", today);
  assert.equal(check.days, 205);
  assert.equal(check.weekend, true);
  assert.equal(check.season, "kering");
  assert.equal(check.peak, true);
  assert.equal(check.status, slotOf("2027-07-17"));
  assert.ok(check.open.includes("harih"));
});

test("paket yang masih mungkin makin sedikit saat tanggal makin dekat", () => {
  const near = checkDate(addDays(today, 20), "sanur", "klasik", today);
  assert.equal(near.lead, "mepet");
  assert.ok(!near.open.includes("klasik"));
  const far = checkDate(addDays(today, 400), "sanur", "klasik", today);
  assert.deepEqual(far.open, ["harih", "intim", "klasik", "destinasi"]);
});

test("tanggal pengganti selalu kosong, di hari yang sama, dan belum lewat", () => {
  let checked = 0;
  for (let day = 30; day < 500 && checked < 12; day += 1) {
    const date = addDays(today, day);
    if (slotOf(date) !== "penuh") continue;
    checked += 1;
    const list = nearbyOpen(date, today, 3);
    assert.ok(list.length > 0 && list.length <= 3);
    assert.deepEqual([...list].sort(), list);
    for (const item of list) {
      assert.equal(slotOf(item), "kosong");
      assert.equal(weekdayOf(item), weekdayOf(date));
      assert.ok(daysBetween(today, item) > 0);
    }
    assert.deepEqual(checkDate(date, "uluwatu", "klasik", today).nearby, list);
  }
  assert.ok(checked > 0);
});

test("contoh tanggal awal adalah Sabtu kosong dengan jarak ideal untuk Klasik", () => {
  for (const start of [today, "2027-03-02", "2027-08-19"]) {
    const date = suggestedDate(start);
    assert.equal(weekdayOf(date), 6);
    assert.equal(slotOf(date), "kosong");
    assert.equal(leadOf(daysBetween(start, date), "klasik"), "ideal");
  }
});
