/**
 * Daftar foto adegan dan cara berpindah di antaranya. Murni data dan hitungan,
 * tanpa WebGL, supaya urutannya bisa diuji.
 */
import type { StopId } from "./timeline.ts";
import { clamp01, stops } from "./timeline.ts";

/** Cara sebuah foto masuk menggantikan foto sebelumnya. */
export type Cut = "larut" | "sapu" | "dalam" | "iris" | "pintu";
export type Effect = "air" | "kilau";
export type Format = "wide" | "tall";
/** Kotak di dalam foto, dalam pecahan lebar dan tinggi: [kiri, atas, kanan, bawah]. */
export type Rect = [number, number, number, number];

/** Gerak kamera selama foto terlihat: zoom awal dan akhir, lalu geser awal dan akhir [x0, y0, x1, y1]. */
export type Move = { zoom: [number, number]; pan: [number, number, number, number] };

export type Shot = {
  id: StopId;
  from: number;
  to: number;
  enter: Cut;
  /** Setengah lebar perpindahan masuk, dalam satuan p. */
  blend: number;
  wide: Move;
  tall: Move;
  /** Kekuatan kesan kedalaman saat kursor bergerak. */
  depth: number;
  /** Benda dekat membesar lebih cepat daripada latar selama foto terlihat. */
  dolly: number;
  /** Arah sapuan dalam derajat (untuk "sapu") atau titik pusat (untuk "iris"). */
  angle?: number;
  centre?: [number, number];
  effect?: Effect;
  /** Daun pintu pada foto ini, yang terbuka saat foto berikutnya masuk dengan cara "pintu". */
  door?: Record<Format, Rect>;
};

const BLEND = 0.012;

type Draft = Omit<Shot, "from" | "to" | "blend" | "depth" | "dolly"> & Partial<Pick<Shot, "blend" | "depth" | "dolly">>;

const drafts: Draft[] = [
  {
    id: "studio",
    enter: "larut",
    wide: { zoom: [1.02, 1.5], pan: [0, -0.02, 0, 0.06] },
    tall: { zoom: [1.02, 1.6], pan: [0, -0.05, 0, 0.05] },
    depth: 0.7,
    dolly: 0.03,
    door: { wide: [0.448, 0.453, 0.552, 0.746], tall: [0.417, 0.475, 0.584, 0.655] },
  },
  {
    id: "ruang",
    enter: "pintu",
    blend: 0.04,
    wide: { zoom: [1.04, 1.22], pan: [0.012, 0.004, -0.016, 0.012] },
    tall: { zoom: [1.04, 1.2], pan: [0.03, 0, -0.03, 0.01] },
    depth: 1.2,
    dolly: 0.07,
  },
  {
    id: "temu",
    enter: "dalam",
    wide: { zoom: [1.05, 1.17], pan: [-0.02, 0.008, 0.016, 0.016] },
    tall: { zoom: [1.04, 1.1], pan: [-0.17, 0.004, 0.2, 0.008] },
    depth: 1.1,
  },
  {
    id: "pilih",
    enter: "larut",
    wide: { zoom: [1.05, 1.2], pan: [0.02, 0, 0.05, 0.04] },
    tall: { zoom: [1.04, 1.16], pan: [0, -0.01, 0, 0.03] },
    depth: 1.1,
  },
  {
    id: "tebing",
    enter: "iris",
    centre: [0.5, 0.56],
    blend: 0.016,
    wide: { zoom: [1.2, 1.05], pan: [0.04, 0.02, -0.02, -0.012] },
    tall: { zoom: [1.18, 1.05], pan: [0.02, 0.02, -0.02, -0.01] },
    depth: 1.25,
    effect: "air",
  },
  {
    id: "altar",
    enter: "sapu",
    angle: 0,
    wide: { zoom: [1.05, 1.2], pan: [-0.02, -0.01, 0.03, 0.012] },
    tall: { zoom: [1.05, 1.2], pan: [-0.01, -0.012, 0.012, 0.012] },
    depth: 1.25,
    dolly: 0.07,
  },
  {
    id: "janji",
    enter: "dalam",
    blend: 0.015,
    wide: { zoom: [1.2, 1.06], pan: [-0.03, 0.06, 0, 0.06] },
    tall: { zoom: [1.18, 1.05], pan: [0.01, 0.012, 0, 0] },
    depth: 1,
    effect: "air",
  },
  {
    id: "jamuan",
    enter: "larut",
    blend: 0.016,
    wide: { zoom: [1.06, 1.2], pan: [-0.02, 0, 0.02, 0.008] },
    tall: { zoom: [1.05, 1.18], pan: [-0.01, 0, 0.01, 0.008] },
    depth: 1.1,
    effect: "kilau",
  },
  {
    id: "pesta",
    enter: "iris",
    centre: [0.5, 0.52],
    wide: { zoom: [1.18, 1.05], pan: [0, 0.012, 0, -0.004] },
    tall: { zoom: [1.16, 1.05], pan: [0, 0.012, 0, -0.004] },
    depth: 0.9,
    effect: "kilau",
  },
];

export const shots: Shot[] = drafts.map((draft, index) => ({ blend: BLEND, depth: 1, dolly: 0.05, ...draft, from: stops[index]!.from, to: stops[index]!.to }));

export type Frame = {
  /** Foto yang sedang terlihat, dan foto yang sedang masuk (sama dengan a saat tidak berpindah). */
  a: number;
  b: number;
  /** 0 saat hanya a, 1 saat b sudah menggantikan sepenuhnya. */
  mix: number;
  cut: Cut;
};

/** Foto mana yang terlihat di posisi p, dan seberapa jauh perpindahannya. */
export function frameAt(p: number): Frame {
  const x = clamp01(p);
  let index = shots.length - 1;
  for (let i = 0; i < shots.length; i += 1) {
    if (x < shots[i]!.to) {
      index = i;
      break;
    }
  }
  const shot = shots[index]!;
  if (index > 0 && x < shot.from + shot.blend) {
    return { a: index - 1, b: index, mix: clamp01((x - (shot.from - shot.blend)) / (2 * shot.blend)), cut: shot.enter };
  }
  const next = shots[index + 1];
  if (next && x > shot.to - next.blend) {
    return { a: index, b: index + 1, mix: clamp01((x - (shot.to - next.blend)) / (2 * next.blend)), cut: next.enter };
  }
  return { a: index, b: index, mix: 0, cut: shot.enter };
}

/** Posisi kamera sebuah foto di p: zoom dan geser, sudah termasuk masa perpindahan masuk dan keluar. */
export function cameraAt(index: number, p: number, format: Format): { zoom: number; x: number; y: number; t: number } {
  const shot = shots[index]!;
  const move = shot[format];
  const next = shots[index + 1];
  const start = shot.from - (index > 0 ? shot.blend : 0);
  const end = shot.to + (next ? next.blend : 0);
  const t = clamp01((p - start) / (end - start));
  return {
    t,
    zoom: move.zoom[0] + (move.zoom[1] - move.zoom[0]) * t,
    x: move.pan[0] + (move.pan[2] - move.pan[0]) * t,
    y: move.pan[1] + (move.pan[3] - move.pan[1]) * t,
  };
}

const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** Gerak pintu selama perpindahan "pintu": sudut daun, seberapa jauh kamera mendekat, dan lebar bukaan. */
export function doorAt(mix: number): { open: number; push: number; grow: number; light: number } {
  const through = smooth((mix - 0.5) / 0.5);
  return {
    open: smooth((mix - 0.03) / 0.5),
    push: smooth(mix / 0.9),
    grow: 1 + 11 * through * through,
    light: smooth((mix - 0.15) / 0.7),
  };
}
