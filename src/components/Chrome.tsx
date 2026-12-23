"use client";

import { useEffect, useState } from "react";
import { packages } from "@/data/packages";
import { fullAddress, site } from "@/data/site";
import type { Text } from "@/lib/types";
import { useLang } from "./LangProvider";

const nav: { href: string; label: Text }[] = [
  { href: "#paket", label: { id: "Paket", en: "Packages" } },
  { href: "#venue", label: { id: "Venue", en: "Venues" } },
  { href: "#budget", label: { id: "Budget", en: "Budget" } },
  { href: "#tanggal", label: { id: "Cek tanggal", en: "Date check" } },
  { href: "#rencana", label: { id: "Rencana", en: "Timeline" } },
  { href: "#cerita", label: { id: "Cerita", en: "Stories" } },
  { href: "#tanya", label: { id: "Tanya jawab", en: "FAQ" } },
];

/** Dua cincin yang bertaut dengan satu kuntum di atasnya. */
export function Mark() {
  return (
    <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="10.2" cy="17" r="6.7" />
      <circle cx="17.8" cy="17" r="6.7" />
      <path d="M14 2.2l1.1 2.5 2.5 1.1-2.5 1.1L14 9.4l-1.1-2.5-2.5-1.1 2.5-1.1z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang" role="group" aria-label={lang === "id" ? "Bahasa" : "Language"}>
      <button type="button" aria-pressed={lang === "id"} onClick={() => setLang("id")}>
        <span>ID</span>
      </button>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        <span>EN</span>
      </button>
    </div>
  );
}

export function Header() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  const [over, setOver] = useState(true);
  const [active, setActive] = useState("");

  useEffect(() => {
    let last = window.scrollY;
    const film = document.getElementById("film");
    const onScroll = () => {
      const now = window.scrollY;
      // Kepala halaman menyingkir saat scroll turun supaya tidak menutupi adegan, lalu kembali saat scroll naik.
      if (Math.abs(now - last) > 6) setAway(now > last && now > 200);
      last = now;
      // Selama adegan masih di balik kepala halaman, kepala halaman dibuat tembus pandang.
      setOver(film ? film.getBoundingClientRect().bottom > 72 : false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const targets = nav.map((item) => document.querySelector(item.href)).filter((node): node is Element => Boolean(node));
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(`#${entry.target.id}`);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    targets.forEach((target) => watcher.observe(target));
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className={`top${away && !open ? " is-away" : ""}${over && !open ? " is-over" : ""}`}>
        {site.official ? null : (
          <p className="top-note">
            {id ? "Proyek konsep oleh" : "A concept project by"}{" "}
            <a href={site.studio.url} target="_blank" rel="noopener">
              {site.studio.name}
            </a>
            <span>{id ? " · studio, harga, venue, dan ketersediaan di sini adalah data contoh" : " · the studio, prices, venues and availability here are sample data"}</span>
          </p>
        )}
        <div className="top-bar">
          <a className="brand" href="#film" onClick={() => setOpen(false)}>
            <Mark />
            <span>
              Sekar <i>Janji</i>
            </span>
          </a>
          <nav className="top-nav" aria-label={id ? "Navigasi utama" : "Main navigation"}>
            {nav.map((item) => (
              <a key={item.href} href={item.href} aria-current={active === item.href ? "true" : undefined}>
                {t(item.label)}
              </a>
            ))}
          </nav>
          <LangSwitch />
          <a className="btn btn-small top-cta" href="#konsultasi">
            {id ? "Konsultasi" : "Consult"}
          </a>
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="menu-sheet" aria-label="Menu" onClick={() => setOpen((value) => !value)}>
            <span />
          </button>
        </div>
      </header>
      <div className={`sheet${open ? " is-open" : ""}`} id="menu-sheet" aria-hidden={!open}>
        {nav.map((item, index) => (
          <a key={item.href} href={item.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
            <span>0{index + 1}</span>
            {t(item.label)}
          </a>
        ))}
        <a className="btn" href="#konsultasi" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
          {id ? "Mulai konsultasi" : "Start a consultation"}
        </a>
      </div>
    </>
  );
}

export function Footer() {
  const { t, lang } = useLang();
  const id = lang === "id";
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div className="foot-brand">
          <a className="brand" href="#film">
            <Mark />
            <span>
              Sekar <i>Janji</i>
            </span>
          </a>
          <p>
            {id
              ? `Wedding planner dan organizer di Jimbaran, Bali, sejak ${site.since}. Dari pernikahan intim 30 tamu sampai resepsi adat 500 tamu.`
              : `Wedding planner and organizer in Jimbaran, Bali, since ${site.since}. From intimate 30-guest weddings to 500-guest traditional receptions.`}
          </p>
        </div>
        <div>
          <h3 className="label">{id ? "Paket" : "Packages"}</h3>
          <ul>
            {packages.map((item) => (
              <li key={item.id}>
                <a href={`#paket-${item.id}`}>{t(item.name)}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="label">{id ? "Jelajahi" : "Explore"}</h3>
          <ul>
            <li>
              <a href="#film">{id ? "Cerita satu pernikahan" : "The story of one wedding"}</a>
            </li>
            {nav.slice(1).map((item) => (
              <li key={item.href}>
                <a href={item.href}>{t(item.label)}</a>
              </li>
            ))}
            <li>
              <a href="#lacak">{id ? "Lacak persiapan" : "Track preparation"}</a>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="label">{site.house}</h3>
          <ul>
            <li>{fullAddress}</li>
            <li>{t(site.hours)}</li>
            <li>
              {site.phoneLabel} · {site.email}
            </li>
          </ul>
        </div>
      </div>
      <div className="wrap foot-base">
        <p>
          © 2026 {site.name}. {id ? "Proyek konsep oleh" : "A concept project by"}{" "}
          <a href={site.studio.url} target="_blank" rel="noopener">
            {site.studio.name}
          </a>
          . {id ? "Nama studio, alamat, harga, venue, ulasan, dan ketersediaan tanggal adalah data contoh." : "The studio name, address, prices, venues, reviews and date availability are sample data."}
        </p>
        <p>
          {id ? "Foto ilustrasi dari " : "Illustrative photos from "}
          <a href="https://unsplash.com/license" target="_blank" rel="noopener">
            Unsplash
          </a>
          {id ? ". Foto gedung studio adalah gambar ilustrasi." : ". The studio building photo is an illustrative image."}
        </p>
      </div>
    </footer>
  );
}
