import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { faqs, gallery, galleryKinds, promises, voices } from "../src/data/content.ts";
import { compareRows, feeSchedule, packageById, packageForGuests, packages } from "../src/data/packages.ts";
import { fullAddress, site } from "../src/data/site.ts";
import { captions, chapters } from "../src/data/story.ts";
import { venueById, venues } from "../src/data/venues.ts";
import { stops } from "../src/film/timeline.ts";
import { extraNames, styleNames } from "../src/lib/budget.ts";
import { steps } from "../src/lib/plan.ts";
import { weddings } from "../src/lib/tracker.ts";

const root = join(import.meta.dirname, "..");

/** Semua pasangan teks { id, en } di dalam sebuah nilai, berapa pun dalamnya. */
function texts(value: unknown, path = ""): { path: string; id: unknown; en: unknown }[] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap((item, index) => texts(item, `${path}[${index}]`));
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length === 2 && "id" in record && "en" in record && typeof record.en === "string") return [{ path, id: record.id, en: record.en }];
  return keys.flatMap((key) => texts(record[key], `${path}.${key}`));
}

const everything = { site, packages, compareRows, feeSchedule, venues, promises, gallery, galleryKinds, voices, faqs, captions, chapters, steps, weddings, extraNames, styleNames };

test("semua teks tersedia dalam bahasa Indonesia dan Inggris", () => {
  const found = texts(everything);
  assert.ok(found.length > 250, `hanya ${found.length} teks`);
  for (const text of found) {
    assert.equal(typeof text.id, "string", text.path);
    assert.ok((text.id as string).trim().length > 0, `${text.path} kosong (id)`);
    assert.ok((text.en as string).trim().length > 0, `${text.path} kosong (en)`);
    assert.equal((text.id as string).trim(), text.id, text.path);
    assert.equal((text.en as string).trim(), text.en, text.path);
  }
});

test("teks halaman memakai bahasa yang rapi", () => {
  const casual = /\b(gw|gue|gua|lu|lo|elu|nggak|gak|banget|dong|deh|sih|kok|bro)\b/i;
  for (const text of texts(everything)) {
    assert.doesNotMatch(text.id as string, casual, text.path);
    for (const value of [text.id, text.en] as string[]) {
      assert.doesNotMatch(value, / {2,}|\t/, text.path);
      assert.doesNotMatch(value, /[\u2014\u2013]/, `${text.path}: tanda pisah panjang`);
      assert.doesNotMatch(value, /lorem|todo|tbd|xxx/i, text.path);
    }
  }
});

test("tiap foto yang dirujuk data ada di folder public", () => {
  const photos = [...packages.map((item) => item.photo), ...venues.map((item) => item.photo), ...gallery.map((item) => item.photo), "studio-lounge", "studio-temu", "cerita-cincin"];
  for (const photo of photos) assert.ok(existsSync(join(root, "public/foto", `${photo}.webp`)), photo);
  assert.equal(new Set(gallery.map((item) => item.photo)).size, gallery.length);
  for (const stop of stops) {
    for (const kind of ["lebar", "lebar-d", "tegak", "tegak-d", "kecil"]) assert.ok(existsSync(join(root, "public/film", `${stop.id}-${kind}.webp`)), `${stop.id}-${kind}`);
  }
});

test("tidak ada foto yang tersisa tanpa dipakai, dan ukurannya wajar", () => {
  const used = new Set([...packages.map((item) => item.photo), ...venues.map((item) => item.photo), ...gallery.map((item) => item.photo)]);
  const source = ["src/components", "src/app"].flatMap((folder) => readdirSync(join(root, folder)).filter((name) => /\.tsx?$/.test(name)).map((name) => readFileSync(join(root, folder, name), "utf8"))).join("\n");
  for (const file of readdirSync(join(root, "public/foto"))) {
    const name = file.replace(/\.webp$/, "");
    assert.ok(used.has(name) || source.includes(`/foto/${file}`), `${file} tidak dipakai`);
    assert.ok(statSync(join(root, "public/foto", file)).size < 450_000, `${file} terlalu besar`);
  }
  for (const file of readdirSync(join(root, "public/film"))) assert.ok(statSync(join(root, "public/film", file)).size < 900_000, `${file} terlalu besar`);
});

test("paket: urut dari yang paling ringan, dan tabel perbandingan lengkap", () => {
  assert.deepEqual(packages.map((item) => item.id), ["harih", "intim", "klasik", "destinasi"]);
  for (let index = 1; index < packages.length; index += 1) {
    assert.ok(packages[index]!.fee > packages[index - 1]!.fee);
    assert.ok(packages[index]!.meetings > packages[index - 1]!.meetings);
  }
  for (const item of packages) {
    assert.ok(item.fastLead < item.lead, item.id);
    assert.ok(item.includes.length >= 4, item.id);
    assert.equal(item.fee % 1_000_000, 0);
  }
  for (const row of compareRows) assert.deepEqual(Object.keys(row.values).sort(), packages.map((item) => item.id).sort());
  assert.equal(feeSchedule.reduce((sum, part) => sum + part.share, 0), 100);
});

test("paket yang disarankan selalu muat jumlah tamunya", () => {
  for (const guests of [10, 40, 60, 61, 150, 500]) assert.ok(packageById(packageForGuests(guests)).maxGuests >= guests, String(guests));
  assert.equal(packageForGuests(40), "intim");
  assert.equal(packageForGuests(150), "klasik");
});

test("venue: koordinat di Indonesia dan zona waktu sesuai bujurnya", () => {
  assert.equal(venues.length, 9);
  assert.equal(new Set(venues.map((venue) => venue.id)).size, venues.length);
  for (const venue of venues) {
    assert.ok(venue.lat > -11 && venue.lat < 6, venue.id);
    assert.ok(venue.lon > 95 && venue.lon < 141, venue.id);
    assert.equal(venue.zone, { 7: "WIB", 8: "WITA", 9: "WIT" }[venue.utc], venue.id);
    // Jawa memakai WIB; Bali dan Flores memakai WITA.
    assert.equal(venue.utc, venue.lon < 114.5 ? 7 : 8, venue.id);
    assert.ok(venue.capacity >= 50 && venue.fee >= 10_000_000, venue.id);
    assert.ok(venue.wet.length > 0 && venue.wet.every((month) => month >= 1 && month <= 12), venue.id);
    assert.equal(venueById(venue.id), venue);
  }
});

test("studio ditandai sebagai proyek konsep dan tidak memuat kontak sungguhan", () => {
  assert.equal(site.official, false);
  assert.equal(site.whatsapp, "");
  assert.match(site.email, /\.example$/);
  assert.match(site.phoneLabel, /555/);
  assert.ok(fullAddress.includes("Jimbaran"));
  assert.match(faqs.at(-1)!.a.id, /proyek konsep/);
  for (const voice of voices) assert.match(voice.who.id, /^Contoh ulasan/);
});

test("pertanyaan soal pembayaran menyebut termin yang sama dengan data, dan menolak pembayaran di situs", () => {
  const payment = faqs[6]!;
  assert.match(payment.q.id, /pembayaran/i);
  for (const part of feeSchedule) assert.ok(payment.a.id.includes(`${part.share}%`) && payment.a.en.includes(`${part.share}%`));
  assert.match(payment.a.id, /tidak menerima pembayaran/);
});

test("tidak ada kunci API yang ikut tersimpan di berkas proyek", () => {
  const walk = (folder: string): string[] =>
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) return ["node_modules", ".next", ".git", "public"].includes(entry.name) ? [] : walk(path);
      return /\.(ts|tsx|css|md|json|yml|py|mjs|example)$/.test(entry.name) && entry.name !== "package-lock.json" ? [path] : [];
    });
  const files = walk(".");
  assert.ok(files.length > 40);
  for (const file of files) assert.doesNotMatch(readFileSync(join(root, file), "utf8"), /gsk_[A-Za-z0-9]{20,}/, file);
});
