"use client";

import { useMemo, useState } from "react";
import { kindNames, regionNames, venues } from "@/data/venues";
import type { Region } from "@/data/venues";
import { goTo, send } from "@/lib/bus";
import { monthNames, rupiahShort } from "@/lib/format";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

const regions: Region[] = ["bali", "jawa", "ntt"];
const sizes = [0, 60, 120, 200, 300, 500];

/** Sembilan venue kurasi, bisa disaring menurut daerah dan jumlah tamu. */
export function Venues() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const [region, setRegion] = useState<Region | "semua">("semua");
  const [guests, setGuests] = useState(0);
  // Di HP hanya empat venue pertama yang tampil dulu supaya halaman tidak terlalu panjang.
  const [all, setAll] = useState(false);
  const list = useMemo(() => venues.filter((venue) => (region === "semua" || venue.region === region) && venue.capacity >= guests), [region, guests]);

  return (
    <section className="section venues" id="venue">
      <div className="wrap">
        <header className="section-head section-head--split">
          <p className="label" data-reveal>
            Venue
          </p>
          <h2 className="display" data-reveal>
            {id ? "Tempat yang membuat tamu " : "Places that make guests "}
            <em>{id ? "berhenti bicara." : "go quiet."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Sembilan tempat yang kami kenal sampai ke arah mataharinya. Semuanya sudah pernah kami tangani, jadi kami tahu di mana tenda berdiri kalau hujan turun."
              : "Nine places we know down to the path of the sun. We have worked at every one of them, so we know where the tent goes if it rains."}
          </p>
        </header>

        <div className="venue-filters" data-reveal>
          <div className="chips" role="group" aria-label={id ? "Daerah" : "Region"}>
            <button type="button" className="chip" aria-pressed={region === "semua"} onClick={() => setRegion("semua")}>
              {id ? "Semua daerah" : "All regions"}
            </button>
            {regions.map((item) => (
              <button key={item} type="button" className="chip" aria-pressed={region === item} onClick={() => setRegion(item)}>
                {t(regionNames[item])}
              </button>
            ))}
          </div>
          <label className="venue-size">
            <span>{id ? "Jumlah tamu" : "Guests"}</span>
            <select value={guests} onChange={(event) => setGuests(Number(event.target.value))}>
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size === 0 ? (id ? "Berapa pun" : "Any") : id ? `${size} tamu atau lebih` : `${size} or more`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="venue-count" aria-live="polite">
          {id ? `${list.length} venue` : `${list.length} ${list.length === 1 ? "venue" : "venues"}`}
        </p>

        {list.length ? (
          <ul className={`venue-grid${all ? " is-all" : ""}`}>
            {list.map((venue) => (
              <li key={venue.id} className="venue">
                <div className="venue-photo">
                  <img src={`/foto/${venue.photo}.webp`} alt={`${t(venue.name)}, ${t(venue.place)}`} loading="lazy" decoding="async" width={1600} height={1067} />
                  <span className="venue-kind">{t(kindNames[venue.kind])}</span>
                </div>
                <div className="venue-body">
                  <p className="venue-place">
                    <Icon name="pin" size={15} />
                    {t(venue.place)}
                  </p>
                  <h3>{t(venue.name)}</h3>
                  <p className="venue-note">{t(venue.note)}</p>
                  <dl className="venue-facts">
                    <div>
                      <dt>{id ? "Kapasitas" : "Capacity"}</dt>
                      <dd className="num">{id ? `${venue.capacity} tamu` : `${venue.capacity} guests`}</dd>
                    </div>
                    <div>
                      <dt>{id ? "Sewa per hari" : "Hire per day"}</dt>
                      <dd className="num">{rupiahShort(venue.fee, lang)}</dd>
                    </div>
                    <div>
                      <dt>{id ? "Jika hujan" : "If it rains"}</dt>
                      <dd>{venue.indoor ? (id ? "Ruang beratap" : "Covered space") : id ? "Tenda" : "Tent"}</dd>
                    </div>
                  </dl>
                  <div className="venue-months" role="img" aria-label={id ? `Musim hujan: ${venue.wet.map((month) => monthNames.id[month - 1]).join(", ")}` : `Rainy season: ${venue.wet.map((month) => monthNames.en[month - 1]).join(", ")}`}>
                    {monthNames[lang].map((name, index) => (
                      <i key={name} data-wet={venue.wet.includes(index + 1) ? "" : undefined}>
                        {name[0]}
                      </i>
                    ))}
                  </div>
                  <div className="venue-actions">
                    <button
                      type="button"
                      className="btn btn-small btn-line"
                      onClick={() => {
                        send("date", { venue: venue.id });
                        goTo("#tanggal");
                      }}
                    >
                      {id ? "Cek tanggal" : "Check a date"}
                    </button>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        send("budget", { venue: venue.id });
                        goTo("#budget");
                      }}
                    >
                      {id ? "Hitung budget" : "Estimate"}
                      <Icon name="arrow" size={14} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {list.length > 4 && !all ? (
          <button type="button" className="btn btn-line venue-more" onClick={() => setAll(true)}>
            {id ? `Lihat ${list.length - 4} venue lainnya` : `Show ${list.length - 4} more venues`}
          </button>
        ) : null}
        {list.length ? null : (
          <p className="venue-empty">
            {id ? "Belum ada venue kurasi yang cocok dengan saringan itu. Coba daerah lain atau jumlah tamu yang lebih kecil." : "No curated venue matches that filter. Try another region or a smaller guest count."}
          </p>
        )}
        <p className="venue-legend">
          <span>
            <i data-wet="" />
            {id ? "bulan musim hujan" : "rainy-season month"}
          </span>
          <span>
            <i />
            {id ? "bulan kering" : "dry month"}
          </span>
          <span>{id ? "Sewa dan kapasitas adalah data contoh." : "Hire fees and capacities are sample data."}</span>
        </p>
      </div>
    </section>
  );
}
