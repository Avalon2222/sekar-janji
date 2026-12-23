"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gallery, galleryKinds, voices } from "@/data/content";
import type { StoryKind } from "@/data/content";
import { gallerySpans } from "@/lib/gallery";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

const kinds: StoryKind[] = ["adat", "tepi-laut", "detail"];

/** Galeri suasana dan contoh ulasan. Foto bisa dibuka satu per satu dan digeser dengan tombol panah. */
export function Stories() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const [kind, setKind] = useState<StoryKind | "semua">("semua");
  const [open, setOpen] = useState<number | null>(null);
  const list = useMemo(() => gallery.filter((item) => kind === "semua" || item.kind === kind), [kind]);
  const spans = useMemo(() => gallerySpans(list.length), [list.length]);
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open === null) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
      if (event.key === "ArrowRight") setOpen((value) => (value === null ? value : (value + 1) % list.length));
      if (event.key === "ArrowLeft") setOpen((value) => (value === null ? value : (value - 1 + list.length) % list.length));
    };
    window.addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      window.removeEventListener("keydown", key);
      document.documentElement.style.overflow = "";
    };
  }, [open, list.length]);

  useEffect(() => {
    if (open === null) opener.current?.focus({ preventScroll: true });
  }, [open]);

  const current = open === null ? null : list[open];

  return (
    <section className="section stories" id="cerita">
      <div className="wrap">
        <header className="section-head section-head--split">
          <p className="label" data-reveal>
            {id ? "Cerita" : "Stories"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Setiap pasangan pulang dengan " : "Every couple leaves with "}
            <em>{id ? "cerita yang berbeda." : "a different story."}</em>
          </h2>
          <div className="chips" role="group" aria-label={id ? "Jenis foto" : "Photo type"} data-reveal>
            <button type="button" className="chip" aria-pressed={kind === "semua"} onClick={() => setKind("semua")}>
              {id ? "Semua" : "All"}
            </button>
            {kinds.map((item) => (
              <button key={item} type="button" className="chip" aria-pressed={kind === item} onClick={() => setKind(item)}>
                {t(galleryKinds[item])}
              </button>
            ))}
          </div>
        </header>

        <ul className="gallery">
          {list.map((item, index) => (
            <li key={item.photo} style={{ ["--w" as string]: spans.wide[index], ["--n" as string]: spans.narrow[index] }}>
              <button
                type="button"
                onClick={(event) => {
                  opener.current = event.currentTarget;
                  setOpen(index);
                }}
                aria-label={`${t(item.title)}, ${t(item.place)}`}
              >
                <img src={`/foto/${item.photo}.webp`} alt="" loading="lazy" decoding="async" width={1600} height={1067} />
                <span>
                  <b>{t(item.title)}</b>
                  <small>{t(item.place)}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="gallery-note">{id ? "Foto ilustrasi, bukan dokumentasi klien." : "Illustrative photos, not client documentation."}</p>

        <ul className="voices">
          {voices.map((voice, index) => (
            <li key={voice.who.id} data-reveal style={{ ["--d" as string]: `${index * 0.08}s` }}>
              <blockquote>
                <p>{t(voice.quote)}</p>
              </blockquote>
              <p className="voice-who">{t(voice.who)}</p>
            </li>
          ))}
        </ul>
      </div>

      {current ? (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={t(current.title)} ref={dialog} tabIndex={-1} onClick={(event) => event.target === event.currentTarget && setOpen(null)}>
          <figure>
            <img src={`/foto/${current.photo}.webp`} alt={t(current.title)} />
            <figcaption>
              <b>{t(current.title)}</b>
              <span>
                {t(current.place)} · {open! + 1}/{list.length}
              </span>
            </figcaption>
          </figure>
          <button type="button" className="lightbox-close" aria-label={id ? "Tutup" : "Close"} onClick={() => setOpen(null)}>
            <Icon name="close" />
          </button>
          <button type="button" className="lightbox-prev" aria-label={id ? "Foto sebelumnya" : "Previous photo"} onClick={() => setOpen((open! - 1 + list.length) % list.length)}>
            ‹
          </button>
          <button type="button" className="lightbox-next" aria-label={id ? "Foto berikutnya" : "Next photo"} onClick={() => setOpen((open! + 1) % list.length)}>
            ›
          </button>
        </div>
      ) : null}
    </section>
  );
}
