"use client";

import { useRef } from "react";
import { packages } from "@/data/packages";
import { captions, chapters } from "@/data/story";
import { bandOf, restOf, stops } from "@/film/timeline";
import type { StopId } from "@/film/timeline";
import { useFilm } from "@/film/useFilm";
import { goTo, send } from "@/lib/bus";
import { rupiahShort } from "@/lib/format";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

/** Judul pembuka tampil sampai pintu mulai mendekat. Sesudahnya giliran teks tiap perhentian. */
const HERO = [-1, -1, 0.03, 0.052];
const bandFor = (id: StopId): number[] => {
  if (id === "studio") return [0.058, 0.07, 0.096, 0.108];
  const band = bandOf(id);
  // Teks perhentian terakhir tinggal sampai adegan selesai, karena memuat ajakan berikutnya.
  return id === "pesta" ? [band[0], band[1], 2, 2] : band;
};

/**
 * Adegan pembuka: sembilan foto yang berganti mengikuti scroll, dari pintu studio di Jimbaran
 * sampai pesta malam di Uluwatu. Tanpa WebGL, atau saat gerak dikurangi, ceritanya tampil sebagai daftar foto.
 */
export function Film() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { mode, stop, seek } = useFilm(root, canvas);
  const current = stops[stop]!.id;

  return (
    <section className={`film film--${mode}`} id="film" ref={root} aria-label={id ? "Cerita satu pernikahan, dari studio sampai pesta" : "The story of one wedding, from studio to party"}>
      <div className="film-stage">
        <picture className="film-poster">
          <source media="(max-aspect-ratio: 4/5)" srcSet="/film/studio-tegak.webp" />
          <img src="/film/studio-lebar.webp" alt="" fetchPriority="high" decoding="async" />
        </picture>
        <canvas ref={canvas} className="film-canvas" aria-hidden="true" />
        <div className="film-veil" aria-hidden="true" />

        <div className="film-hero" data-band={HERO.join(",")}>
          <p className="film-kicker">
            Wedding planner & organizer<span> · Jimbaran, Bali</span>
          </p>
          <h1>
            {id ? "Kalian cukup bilang " : "All you have to say is "}
            <em>{id ? "ya." : "yes."}</em>
          </h1>
          <p className="film-lede">{id ? "Sisanya urusan kami: dari pintu ini sampai tarian terakhir di tebing Uluwatu." : "The rest is ours: from this door to the last dance on the Uluwatu cliffs."}</p>
          <div className="film-actions">
            <a
              className="btn btn-light"
              href="#konsultasi"
              onClick={(event) => {
                event.preventDefault();
                goTo("#konsultasi");
              }}
            >
              {id ? "Mulai konsultasi" : "Start a consultation"}
            </a>
            <a
              className="btn btn-ghost film-second"
              href="#budget"
              onClick={(event) => {
                event.preventDefault();
                goTo("#budget");
              }}
            >
              {id ? "Hitung budget" : "Estimate a budget"}
            </a>
          </div>
          <p className="film-hint" aria-hidden="true">
            <span />
            {id ? "Gulir untuk membuka pintunya" : "Scroll to open the door"}
          </p>
        </div>

        {captions.map((caption, index) => (
          <article key={caption.id} className={`film-cap film-cap--${caption.id}`} data-band={bandFor(caption.id).join(",")}>
            <p className="film-count">
              <b>{t(caption.count)}</b>
              <span>{t(caption.kicker)}</span>
            </p>
            <h2>
              {t(caption.title)}
              {caption.accent ? (
                <>
                  {" "}
                  <em>{t(caption.accent)}</em>
                </>
              ) : null}
            </h2>
            <p className="film-body">{t(caption.body)}</p>
            {caption.facts.length ? (
              <ul className="film-facts">
                {caption.facts.map((fact) => (
                  <li key={fact.label.id}>
                    <b>{t(fact.value)}</b>
                    <span>{t(fact.label)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {caption.id === "pilih" ? (
              <div className="film-picks">
                {packages.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      send("budget", { paket: item.id });
                      goTo("#budget");
                    }}
                  >
                    <b>{t(item.short)}</b>
                    <span>{rupiahShort(item.fee, lang)}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {index === captions.length - 1 ? (
              <div className="film-actions">
                <a
                  className="btn btn-light"
                  href="#tanggal"
                  onClick={(event) => {
                    event.preventDefault();
                    goTo("#tanggal");
                  }}
                >
                  {id ? "Cek tanggal kalian" : "Check your date"}
                </a>
                <a
                  className="btn btn-ghost"
                  href="#paket"
                  onClick={(event) => {
                    event.preventDefault();
                    goTo("#paket");
                  }}
                >
                  {id ? "Lihat paket" : "See the packages"}
                </a>
              </div>
            ) : null}
          </article>
        ))}

        <nav className="film-rail" aria-label={id ? "Babak cerita" : "Story chapters"}>
          {chapters.map((chapter) => {
            const active = chapter.stops.includes(current);
            return (
              <button key={chapter.id} type="button" aria-current={active ? "step" : undefined} onClick={() => seek(restOf(chapter.stops[0]!))}>
                <i aria-hidden="true" />
                <span>{t(chapter.name)}</span>
              </button>
            );
          })}
        </nav>
        <div className="film-progress" aria-hidden="true">
          <i />
        </div>
        <a
          className="film-skip"
          href="#tentang"
          onClick={(event) => {
            event.preventDefault();
            goTo("#tentang");
          }}
        >
          {id ? "Lewati cerita" : "Skip the story"}
          <Icon name="down" size={14} />
        </a>
      </div>

      <div className="film-flat">
        <header>
          <p className="film-kicker">Wedding planner & organizer · Jimbaran, Bali</p>
          <h2 className="film-flat-title">
            {id ? "Kalian cukup bilang " : "All you have to say is "}
            <em>{id ? "ya." : "yes."}</em>
          </h2>
          <p>{id ? "Sisanya urusan kami: dari pintu ini sampai tarian terakhir di tebing Uluwatu." : "The rest is ours: from this door to the last dance on the Uluwatu cliffs."}</p>
        </header>
        <ol>
          {captions.map((caption) => (
            <li key={caption.id}>
              <img src={`/film/${caption.id}-kecil.webp`} alt="" loading="lazy" decoding="async" width={1200} height={800} />
              <div>
                <p className="film-count">
                  <b>{t(caption.count)}</b>
                  <span>{t(caption.kicker)}</span>
                </p>
                <h3>
                  {t(caption.title)}
                  {caption.accent ? ` ${t(caption.accent)}` : ""}
                </h3>
                <p>{t(caption.body)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
