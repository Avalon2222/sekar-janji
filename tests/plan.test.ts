import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, daysBetween } from "../src/lib/dates.ts";
import { buildCalendar } from "../src/lib/ics.ts";
import { countdownLabel, planFor, steps } from "../src/lib/plan.ts";

const today = "2026-12-24";

test("tiga belas langkah, berurutan dari yang paling awal", () => {
  assert.equal(steps.length, 13);
  assert.equal(new Set(steps.map((step) => step.id)).size, steps.length);
  for (let index = 1; index < steps.length; index += 1) assert.ok(steps[index - 1]!.before > steps[index]!.before);
  for (const step of steps) for (const lang of ["id", "en"] as const) assert.ok(step.title[lang] && step.detail[lang], step.id);
});

test("pernikahan yang masih jauh memakai jadwal ideal", () => {
  const wedding = addDays(today, 300);
  const plan = planFor(wedding, today);
  assert.equal(plan.days, 300);
  assert.equal(plan.compressed, false);
  for (const item of plan.items) {
    assert.equal(item.date, addDays(wedding, -item.before));
    assert.notEqual(item.state, "segera");
  }
  assert.equal(plan.items.find((item) => item.before === 0)!.date, wedding);
  assert.equal(plan.items.at(-1)!.date, addDays(wedding, 7));
});

test("pernikahan yang dekat: langkah yang terlewat ditarik ke hari ini", () => {
  const wedding = addDays(today, 100);
  const plan = planFor(wedding, today);
  assert.equal(plan.compressed, true);
  for (const item of plan.items) {
    assert.ok(daysBetween(today, item.date) >= 0, item.id);
    if (item.before > 100) {
      assert.equal(item.state, "segera");
      assert.equal(item.date, today);
    } else {
      assert.equal(item.date, addDays(wedding, -item.before));
    }
  }
});

test("langkah dalam 30 hari ke depan ditandai dekat", () => {
  const wedding = addDays(today, 250);
  const plan = planFor(wedding, today);
  assert.equal(plan.items[0]!.state, "dekat");
  assert.equal(plan.items[1]!.state, "nanti");
});

test("label hitung mundur", () => {
  assert.equal(countdownLabel(240), "H-240");
  assert.equal(countdownLabel(1), "H-1");
  assert.equal(countdownLabel(0), "Hari-H");
  assert.equal(countdownLabel(-7), "H+7");
});

test("berkas kalender: acara sehari penuh, acara berjam, dan baris panjang yang dilipat", () => {
  const text = buildCalendar(
    [
      { uid: "a@sekarjanji.example", title: "Cicip menu, gladi rias; final", day: "2027-05-18", description: "Baris pertama\nBaris kedua" },
      { uid: "b@sekarjanji.example", title: "Konsultasi", startUtc: Date.UTC(2027, 0, 5, 5, 0), minutes: 90, location: "Rumah Sekar, Jl. Bukit Sekar No. 8, Jimbaran, Kuta Selatan, Badung, Bali 80361" },
    ],
    Date.UTC(2026, 11, 24, 1, 2, 3),
  );
  assert.ok(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(text.endsWith("END:VCALENDAR\r\n"));
  assert.equal(text.split("BEGIN:VEVENT").length - 1, 2);
  assert.ok(text.includes("DTSTAMP:20261224T010203Z"));
  assert.ok(text.includes("DTSTART;VALUE=DATE:20270518\r\nDTEND;VALUE=DATE:20270519"));
  assert.ok(text.includes("DTSTART:20270105T050000Z\r\nDTEND:20270105T063000Z"));
  assert.ok(text.includes("SUMMARY:Cicip menu\\, gladi rias\\; final"));
  assert.ok(text.includes("DESCRIPTION:Baris pertama\\nBaris kedua"));
  for (const line of text.split("\r\n")) assert.ok(line.length <= 75, line);
  assert.ok(text.includes("\r\n "));
});
