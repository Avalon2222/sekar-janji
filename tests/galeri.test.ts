import assert from "node:assert/strict";
import { test } from "node:test";
import { gallery } from "../src/data/content.ts";
import { gallerySpans } from "../src/lib/gallery.ts";

const rows = (spans: number[], columns: number): number[] => {
  const filled: number[] = [];
  let used = 0;
  for (const span of spans) {
    if (used + span > columns) {
      filled.push(used);
      used = 0;
    }
    used += span;
  }
  if (used) filled.push(used);
  return filled;
};

test("galeri selalu penuh sampai baris terakhir, di layar lebar dan HP", () => {
  for (let count = 1; count <= 24; count += 1) {
    const { wide, narrow } = gallerySpans(count);
    assert.equal(wide.length, count);
    assert.equal(narrow.length, count);
    for (const span of wide) assert.ok(span === 1 || span === 2 || span === 4);
    for (const span of narrow) assert.ok(span === 1 || span === 2);
    assert.ok(rows(wide, 4).every((used) => used === 4), `lebar, ${count} foto: ${wide.join(" ")}`);
    assert.ok(rows(narrow, 2).every((used) => used === 2), `HP, ${count} foto: ${narrow.join(" ")}`);
  }
});

test("galeri halaman ini, dan tiap saringannya, tersusun penuh", () => {
  assert.ok(gallery.length >= 8);
  for (const kind of new Set(gallery.map((item) => item.kind))) {
    const count = gallery.filter((item) => item.kind === kind).length;
    assert.ok(count >= 2, kind);
    assert.ok(rows(gallerySpans(count).wide, 4).every((used) => used === 4));
  }
});
