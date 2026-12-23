import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

/**
 * Di Safari iPhone, halaman bisa berubah sebelum React siap (misalnya nomor dan tanggal dijadikan tautan).
 * React lalu menyusun ulang <html> dan kelas "js" dari skrip awal ikut hilang. Kalau panggung adegan
 * bergantung pada kelas itu, layarnya kosong saat di-scroll. Tes ini menjaga ketiga pengamannya.
 */
const read = (path: string) => readFileSync(join(import.meta.dirname, "..", path), "utf8");

test("kelas js dipasang ulang sebelum layar digambar", () => {
  const hook = read("src/film/useFilm.ts");
  assert.match(hook, /useLayoutEffect\(\(\) => \{\s*document\.documentElement\.classList\.add\("js"\)/);
});

test("Safari tidak boleh mengubah nomor, tanggal, alamat, atau email menjadi tautan", () => {
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /formatDetection:\s*\{\s*telephone: false,\s*date: false,\s*address: false,\s*email: false\s*\}/);
});

test("panggung adegan tidak bergantung pada kelas js", () => {
  const css = read("src/app/film.css");
  for (const rule of css.matchAll(/([^{}]+)\{/g)) {
    const selector = rule[1]!.trim();
    if (selector.startsWith("@")) continue;
    if (/\.film-stage|\.film\b(?!-)/.test(selector)) assert.doesNotMatch(selector, /\.js\b/, selector);
  }
  assert.match(css, /\.film-stage\s*\{[^}]*position:\s*sticky/);
});

test("tanpa JavaScript, adegan diganti daftar foto biasa", () => {
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /<noscript>\s*<style>\{"[^"]*\.film-stage\{display:none!important\}[^"]*\.film-flat\{display:block!important\}/);
});

test("tinggi panggung memakai satuan layar HP yang stabil", () => {
  const css = read("src/app/film.css");
  assert.match(css, /@supports \(height: 100lvh\)\s*\{\s*\.film-stage\s*\{\s*height: 100lvh/);
  assert.match(css, /calc\(100lvh - 100svh/);
});

test("kolom isian minimal 16px di HP supaya Safari tidak memperbesar halaman", () => {
  const css = read("src/app/globals.css") + read("src/app/sections.css");
  assert.match(css, /font-size:\s*16px/);
});
