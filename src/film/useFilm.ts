"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { Reel } from "./reel";
import { clamp01, fade, stopAt } from "./timeline";

export type FilmMode = "wait" | "live" | "flat";

/** Layar tegak memakai foto potret, selebihnya foto lanskap. */
const isTall = () => window.innerWidth / window.innerHeight < 0.8;

/**
 * Menghubungkan posisi scroll dengan adegan foto. Posisi dihaluskan berdasarkan waktu,
 * jadi geraknya terasa sama di layar 60 Hz maupun 120 Hz.
 */
export function useFilm(root: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>) {
  const [mode, setMode] = useState<FilmMode>("wait");
  const [stop, setStop] = useState(0);
  const progress = useRef(0);

  // Kelas ini dipasang skrip di <head>. Kalau React sempat merender ulang <html>, kelasnya dipasang lagi di sini.
  useLayoutEffect(() => {
    document.documentElement.classList.add("js");
  }, []);

  useEffect(() => {
    const host = root.current;
    const view = canvas.current;
    if (!host || !view) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMode("flat");
      return;
    }

    let alive = true;
    let reel: Reel | null = null;
    let frame = 0;
    let visible = true;
    let live = false;
    let pinned = false;
    let target = 0;
    let current = -1;
    let shownStop = -1;
    let last = performance.now();
    let clock = 0;
    let slow = 0;
    let samples = 0;
    const small = window.matchMedia("(max-width: 820px)").matches;
    let ratio = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, drift: 0 };
    const bands = Array.from(host.querySelectorAll<HTMLElement>("[data-band]")).map((node) => ({ node, band: node.dataset.band!.split(",").map(Number), shown: -1 }));
    // Untuk tangkapan layar dan pemeriksaan: ?adegan=0.42 menahan adegan di satu posisi.
    const held = Number(new URLSearchParams(window.location.search).get("adegan"));
    const hold = Number.isFinite(held) && held > 0 && held <= 1 ? held : null;

    const measure = () => {
      const box = host.getBoundingClientRect();
      const room = box.height - window.innerHeight;
      target = hold ?? (room > 0 ? clamp01(-box.top / room) : 0);
      const now = visible && box.top <= 1 && box.bottom >= window.innerHeight - 1;
      pinned = now;
      // Dipakai gaya halaman: selama adegan memenuhi layar, kepala halaman menipis dan tombol obrolan mengecil.
      // Dicek ke elemennya langsung, supaya tetap benar kalau React sempat merender ulang <html>.
      if (document.documentElement.hasAttribute("data-film") !== pinned) document.documentElement.toggleAttribute("data-film", pinned);
    };

    const render = () => (reel ? reel.draw(current, clock, { x: pointer.x, y: pointer.y + pointer.drift * 0.9 }) : false);

    const fit = () => {
      if (!reel) return;
      reel.setTall(isTall());
      // Mengubah ukuran mengosongkan kanvas, jadi adegan langsung digambar lagi supaya tidak berkedip.
      if (reel.size(view.clientWidth, view.clientHeight, ratio) && current >= 0) render();
    };

    const paint = (p: number) => {
      host.style.setProperty("--p", p.toFixed(4));
      for (const item of bands) {
        const value = fade(p, item.band);
        const rounded = Math.round(value * 100) / 100;
        if (rounded === item.shown) continue;
        item.shown = rounded;
        item.node.style.opacity = String(rounded);
        item.node.style.visibility = rounded > 0 ? "visible" : "hidden";
        item.node.style.setProperty("--in", String(rounded));
        if (rounded > 0.6) item.node.removeAttribute("inert");
        else item.node.setAttribute("inert", "");
      }
      const index = stopAt(p);
      if (index !== shownStop) {
        shownStop = index;
        setStop(index);
      }
      progress.current = p;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible || !reel) return;
      clock += delta;
      measure();
      const before = current;
      if (current < 0 || Math.abs(target - current) > 0.4) current = target;
      else {
        current += (target - current) * (1 - Math.exp(-delta * 7));
        if (Math.abs(target - current) < 0.00004) current = target;
      }
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-delta * 4));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-delta * 4));
      // Selagi halaman digulung, adegan ikut terdorong sedikit lalu kembali tenang.
      const pull = Math.max(-1, Math.min(1, (target - current) * 90));
      pointer.drift += (pull - pointer.drift) * (1 - Math.exp(-delta * 5));
      if (current !== before) paint(current);
      const wasBusy = reel.busy;
      const drawn = render();
      if (drawn && !live) {
        live = true;
        setMode("live");
      }

      // Kalau perangkat terus-menerus kewalahan, ketajaman diturunkan sedikit demi sedikit.
      // Frame saat foto baru diunggah tidak dihitung karena lambatnya hanya sesaat.
      if (wasBusy || reel.busy) return;
      samples += 1;
      if (delta > 0.036) slow += 1;
      if (samples >= 60) {
        if (slow > 36 && ratio > 1) {
          ratio = Math.max(1, ratio - 0.25);
          fit();
        }
        samples = 0;
        slow = 0;
      }
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const watcher = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (!visible && pinned) {
        pinned = false;
        document.documentElement.removeAttribute("data-film");
      }
      last = performance.now();
    });
    watcher.observe(host);
    const sizer = new ResizeObserver(fit);
    sizer.observe(view);
    window.addEventListener("pointermove", onPointer, { passive: true });

    (async () => {
      try {
        const module = await import("./reel");
        if (!alive) return;
        reel = new module.Reel(view, isTall());
        fit();
        measure();
        reel.warm(target);
        paint(target);
        current = target;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } catch {
        // Tanpa WebGL, cerita tetap bisa dibaca lewat foto diam.
        if (alive) setMode("flat");
      }
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      document.documentElement.removeAttribute("data-film");
      sizer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      reel?.dispose();
    };
  }, [root, canvas]);

  /** Menggulung halaman ke posisi p di dalam adegan. */
  const seek = (p: number) => {
    const host = root.current;
    if (!host) return;
    const top = host.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (host.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return { mode, stop, seek };
}
