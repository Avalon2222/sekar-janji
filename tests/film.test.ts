import assert from "node:assert/strict";
import { test } from "node:test";
import { captions, chapters } from "../src/data/story.ts";
import { cameraAt, doorAt, frameAt, shots } from "../src/film/shots.ts";
import { bandOf, fade, restOf, stopAt, stops } from "../src/film/timeline.ts";

test("perhentian menutup seluruh adegan tanpa celah", () => {
  assert.equal(stops[0]!.from, 0);
  assert.equal(stops.at(-1)!.to, 1);
  for (let index = 1; index < stops.length; index += 1) assert.equal(stops[index]!.from, stops[index - 1]!.to);
  assert.equal(new Set(stops.map((stop) => stop.id)).size, stops.length);
});

test("urutan cerita: gedung, masuk ke dalam, memilih paket, lalu pernikahan", () => {
  assert.deepEqual(
    stops.map((stop) => stop.id),
    ["studio", "ruang", "temu", "pilih", "tebing", "altar", "janji", "jamuan", "pesta"],
  );
  assert.equal(shots[1]!.enter, "pintu");
  assert.ok(shots[0]!.door, "foto gedung punya pintu yang bisa dibuka");
});

test("tiap perhentian punya foto, teks, dan babak", () => {
  assert.deepEqual(shots.map((shot) => shot.id), stops.map((stop) => stop.id));
  assert.deepEqual(captions.map((caption) => caption.id), stops.map((stop) => stop.id));
  assert.deepEqual(chapters.flatMap((chapter) => chapter.stops), stops.map((stop) => stop.id));
  for (const caption of captions) {
    for (const lang of ["id", "en"] as const) {
      assert.ok(caption.title[lang] && caption.body[lang] && caption.kicker[lang] && caption.count[lang], caption.id);
      for (const fact of caption.facts) assert.ok(fact.value[lang] && fact.label[lang], caption.id);
    }
  }
});

test("posisi mana pun menunjuk ke foto yang benar", () => {
  assert.equal(stopAt(0), 0);
  assert.equal(stopAt(1), stops.length - 1);
  assert.equal(stopAt(-1), 0);
  for (const [index, stop] of stops.entries()) {
    assert.equal(stopAt(restOf(stop.id)), index);
    const frame = frameAt(restOf(stop.id));
    assert.deepEqual([frame.a, frame.b, frame.mix], [index, index, 0], stop.id);
  }
});

test("perpindahan berjalan mulus dari 0 ke 1 dan tidak pernah mundur", () => {
  let before = frameAt(0);
  let position = 0;
  for (let step = 1; step <= 5000; step += 1) {
    const p = step / 5000;
    const frame = frameAt(p);
    assert.ok(frame.mix >= 0 && frame.mix <= 1);
    assert.ok(frame.b === frame.a || frame.b === frame.a + 1);
    const now = frame.a + (frame.b > frame.a ? frame.mix : 0);
    assert.ok(now >= position - 1e-9, `mundur di p=${p}`);
    // Satu langkah kecil scroll tidak boleh melompati lebih dari sebagian kecil perpindahan.
    assert.ok(now - position < 0.03, `lompat di p=${p}`);
    position = now;
    before = frame;
  }
  assert.equal(before.a, shots.length - 1);
  assert.deepEqual(frameAt(2), frameAt(1));
  assert.deepEqual(frameAt(-1), frameAt(0));
});

test("di tengah perpindahan, kedua foto bertemu di perbatasan perhentian", () => {
  for (let index = 1; index < shots.length; index += 1) {
    const shot = shots[index]!;
    const frame = frameAt(shot.from);
    assert.deepEqual([frame.a, frame.b], [index - 1, index]);
    assert.ok(Math.abs(frame.mix - 0.5) < 1e-6);
    assert.equal(frame.cut, shot.enter);
    // Perpindahan selesai sebelum teks perhentian muncul penuh.
    assert.ok(shot.from + shot.blend <= bandOf(shot.id)[1], shot.id);
  }
});

test("kamera selalu sedikit lebih dekat dari bingkai, di layar lebar maupun HP", () => {
  for (const format of ["wide", "tall"] as const) {
    for (const [index, shot] of shots.entries()) {
      for (let step = 0; step <= 40; step += 1) {
        const p = shot.from - 0.05 + ((shot.to - shot.from + 0.1) * step) / 40;
        const camera = cameraAt(index, p, format);
        assert.ok(camera.t >= 0 && camera.t <= 1);
        // Zoom di atas 1 memberi ruang untuk geser dan kesan kedalaman tanpa memperlihatkan tepi foto.
        assert.ok(camera.zoom >= 1.02 && camera.zoom <= 1.7, `${shot.id} ${format}`);
        assert.ok(Math.abs(camera.x) <= 0.25 && Math.abs(camera.y) <= 0.08, `${shot.id} ${format}`);
      }
      assert.equal(cameraAt(index, shot.from - 1, format).zoom, shot[format].zoom[0]);
      assert.equal(cameraAt(index, shot.to + 1, format).zoom, shot[format].zoom[1]);
    }
  }
});

test("pintu: terbuka dulu, baru kamera masuk", () => {
  assert.deepEqual(doorAt(0), { open: 0, push: 0, grow: 1, light: 0 });
  const end = doorAt(1);
  assert.equal(end.open, 1);
  assert.equal(end.push, 1);
  assert.equal(end.grow, 12);
  let before = doorAt(0);
  for (let step = 1; step <= 100; step += 1) {
    const now = doorAt(step / 100);
    for (const key of ["open", "push", "grow", "light"] as const) assert.ok(now[key] >= before[key] - 1e-9, `${key} mundur`);
    before = now;
  }
  // Saat daun pintu baru terbuka setengah, bukaan belum membesar.
  assert.equal(doorAt(0.3).grow, 1);
  assert.ok(doorAt(0.5).open > 0.95);
  for (const format of ["wide", "tall"] as const) {
    const [left, top, right, bottom] = shots[0]!.door![format];
    assert.ok(left > 0 && top > 0 && right < 1 && bottom < 1 && left < right && top < bottom);
    // Pintu ada di tengah gambar supaya kamera masuk lurus.
    assert.ok(Math.abs((left + right) / 2 - 0.5) < 0.02, format);
  }
});

test("teks dua perhentian tidak pernah tampil bersamaan", () => {
  const bands = stops.map((stop) => bandOf(stop.id));
  for (const band of bands) assert.ok(band[0] < band[1] && band[1] < band[2] && band[2] < band[3]);
  for (let index = 1; index < bands.length; index += 1) assert.ok(bands[index - 1]![3] <= bands[index]![0], stops[index]!.id);
  for (let step = 0; step <= 2000; step += 1) {
    const p = step / 2000;
    const visible = bands.filter((band) => fade(p, band) > 0).length;
    assert.ok(visible <= 1, `p=${p}`);
  }
  for (const stop of stops) assert.equal(fade(restOf(stop.id), bandOf(stop.id)), 1, stop.id);
});

test("teks pembuka sudah terlihat sebelum scroll dimulai", () => {
  assert.equal(fade(0, [-1, 0, 0.05, 0.08]), 1);
  assert.equal(fade(0.09, [-1, 0, 0.05, 0.08]), 0);
  assert.ok(Math.abs(fade(0.065, [-1, 0, 0.05, 0.08]) - 0.5) < 1e-9);
});
