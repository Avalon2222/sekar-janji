import assert from "node:assert/strict";
import { test } from "node:test";
import { packageById, packages } from "../src/data/packages.ts";
import { venueById, venues } from "../src/data/venues.ts";
import { MAX_GUESTS, MIN_GUESTS, WEEKEND_RATE, budgetQuery, clampGuests, defaultBudget, estimate, extraIds, readBudgetQuery, styleWithin, styles, venuesFor } from "../src/lib/budget.ts";

test("total sama dengan jumlah semua baris", () => {
  for (const venue of venues) {
    for (const gaya of styles) {
      const result = estimate({ ...defaultBudget, venue: venue.id, gaya, guests: Math.min(venue.capacity, 200) });
      assert.equal(result.total, result.lines.reduce((sum, line) => sum + line.amount, 0));
      assert.ok(result.low < result.total && result.total < result.high);
    }
  }
});

test("biaya jasa mengikuti paket dan tidak berubah karena jumlah tamu", () => {
  for (const paket of packages) {
    const result = estimate({ ...defaultBudget, paket: paket.id, guests: 40 });
    assert.equal(result.lines.find((line) => line.id === "jasa")!.amount, paket.fee);
  }
});

test("termin biaya jasa berjumlah tepat sebesar biaya jasa", () => {
  for (const paket of packages) {
    const result = estimate({ ...defaultBudget, paket: paket.id });
    assert.equal(result.schedule.reduce((sum, part) => sum + part.share, 0), 100);
    assert.equal(result.schedule.reduce((sum, part) => sum + part.amount, 0), paket.fee);
  }
});

test("tamu lebih banyak, gaya lebih tinggi, dan tambahan selalu menaikkan total", () => {
  const base = estimate({ ...defaultBudget, extras: [] }).total;
  assert.ok(estimate({ ...defaultBudget, extras: [], guests: defaultBudget.guests + 50 }).total > base);
  assert.ok(estimate({ ...defaultBudget, extras: [], gaya: "megah" }).total > base);
  assert.ok(estimate({ ...defaultBudget, extras: [], gaya: "hangat" }).total < base);
  for (const id of extraIds) assert.ok(estimate({ ...defaultBudget, extras: [id] }).total > base, id);
});

test("sewa venue akhir pekan lebih tinggi sebesar tarif akhir pekan", () => {
  const venue = venueById("sanur");
  const weekday = estimate({ ...defaultBudget, venue: "sanur", weekend: false }).lines.find((line) => line.id === "venue")!.amount;
  const weekend = estimate({ ...defaultBudget, venue: "sanur", weekend: true }).lines.find((line) => line.id === "venue")!.amount;
  assert.equal(weekday, venue.fee);
  assert.equal(weekend, Math.round((venue.fee * (1 + WEEKEND_RATE)) / 100_000) * 100_000);
});

test("jumlah tamu dijepit ke rentang yang berlaku", () => {
  assert.equal(clampGuests(3), MIN_GUESTS);
  assert.equal(clampGuests(99_999), MAX_GUESTS);
  assert.equal(clampGuests(Number.NaN), defaultBudget.guests);
  assert.equal(estimate({ ...defaultBudget, guests: 5 }).input.guests, MIN_GUESTS);
});

test("peringatan muncul saat tamu melebihi venue atau paket", () => {
  const over = estimate({ ...defaultBudget, venue: "uluwatu", guests: venueById("uluwatu").capacity + 1 });
  assert.equal(over.overVenue, true);
  const small = estimate({ ...defaultBudget, paket: "intim", guests: packageById("intim").maxGuests + 1 });
  assert.equal(small.overPackage, true);
  assert.equal(estimate(defaultBudget).overVenue, false);
  assert.equal(estimate(defaultBudget).overPackage, false);
});

test("venue yang disarankan selalu muat, dan daerah yang sama didahulukan", () => {
  for (const guests of [30, 120, 200, 300, 500, 800]) {
    for (const id of venuesFor(guests)) assert.ok(venueById(id).capacity >= guests);
  }
  assert.equal(venueById(venuesFor(200, "uluwatu")[0]!).region, "bali");
  assert.equal(venueById(venuesFor(300, "uluwatu")[0]!).region, "bali");
  assert.equal(venueById(venuesFor(200, "prambanan")[0]!).region, "jawa");
  assert.deepEqual(venuesFor(MAX_GUESTS + 1), []);
});

test("gaya yang masuk anggaran tidak pernah melebihi anggaran", () => {
  const base = { guests: 150, paket: "klasik" as const, venue: "sanur" as const, extras: [], weekend: true };
  for (const amount of [200_000_000, 350_000_000, 500_000_000, 900_000_000]) {
    const gaya = styleWithin(amount, base);
    if (gaya) assert.ok(estimate({ ...base, gaya }).total <= amount);
    else assert.ok(estimate({ ...base, gaya: "hangat" }).total > amount);
  }
  assert.equal(styleWithin(10_000_000, base), null);
});

test("isi kalkulator bisa dibawa lewat alamat halaman dan dibaca kembali", () => {
  const input = { guests: 220, paket: "destinasi" as const, venue: "labuan-bajo" as const, gaya: "megah" as const, extras: ["band" as const, "film" as const], weekend: false };
  assert.deepEqual(readBudgetQuery(`?${budgetQuery(input)}`), input);
  assert.deepEqual(readBudgetQuery(`?lang=en&${budgetQuery(defaultBudget)}`), defaultBudget);
  assert.equal(readBudgetQuery("?lang=en"), null);
  const odd = readBudgetQuery("?tamu=abc&paket=emas&venue=bulan&gaya=wah&plus=x,band");
  assert.deepEqual(odd, { ...defaultBudget, extras: ["band"] });
});
