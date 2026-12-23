"use client";

import { useEffect, useState } from "react";
import { venueById, venues } from "@/data/venues";
import type { VenueId } from "@/data/venues";
import { goTo, send } from "@/lib/bus";
import { isIso, suggestedDate } from "@/lib/dates";
import { clockText, dateText } from "@/lib/format";
import { afternoonPlan, sunTimes } from "@/lib/sun";
import type { Text } from "@/lib/types";
import { useToday } from "@/lib/useToday";
import { useLang } from "./LangProvider";

type Tone = "gading" | "malam" | "senja";
const tones: Record<Tone, Text> = {
  gading: { id: "Gading", en: "Ivory" },
  malam: { id: "Malam", en: "Night" },
  senja: { id: "Senja", en: "Dusk" },
};

const clean = (value: string) => value.replace(/[<>]/g, "").slice(0, 18);

/** Pratinjau undangan: nama, tanggal, dan venue langsung tampil di kartu, dengan jam janji dari hitungan matahari. */
export function Invite() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const today = useToday();
  const [first, setFirst] = useState("Anjani");
  const [second, setSecond] = useState("Raka");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState<VenueId>("uluwatu");
  const [tone, setTone] = useState<Tone>("gading");

  useEffect(() => {
    if (today && !date) setDate(suggestedDate(today));
  }, [today, date]);

  const place = venueById(venue);
  const vows = date ? afternoonPlan(sunTimes(date, place.lat, place.lon, place.utc)).vows : null;
  const a = first.trim() || (id ? "Nama" : "Name");
  const b = second.trim() || (id ? "Nama" : "Name");

  return (
    <section className="section section--tint invite" id="undangan">
      <div className="wrap invite-grid">
        <div className="invite-form">
          <p className="label" data-reveal>
            {id ? "Coba dulu" : "Try it"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Lihat nama kalian " : "See your names "}
            <em>{id ? "di undangannya." : "on the invitation."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Undangan digital termasuk di paket Klasik dan Destinasi. Tulis nama kalian dan pilih tanggalnya, jam janjinya kami hitung dari matahari terbenam di venue."
              : "Digital invitations come with Classic and Destination. Type your names and pick the date, and we work out the vow time from sunset at the venue."}
          </p>
          <div className="invite-fields" data-reveal>
            <div className="field">
              <label htmlFor="u-a">{id ? "Nama pertama" : "First name"}</label>
              <input id="u-a" value={first} maxLength={18} autoComplete="off" onChange={(event) => setFirst(clean(event.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="u-b">{id ? "Nama kedua" : "Second name"}</label>
              <input id="u-b" value={second} maxLength={18} autoComplete="off" onChange={(event) => setSecond(clean(event.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="u-tanggal">{id ? "Tanggal" : "Date"}</label>
              <input id="u-tanggal" type="date" value={date} onChange={(event) => isIso(event.target.value) && setDate(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="u-venue">Venue</label>
              <select id="u-venue" value={venue} onChange={(event) => setVenue(event.target.value as VenueId)}>
                {venues.map((item) => (
                  <option key={item.id} value={item.id}>
                    {t(item.name)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="chips" role="group" aria-label={id ? "Warna undangan" : "Invitation colour"} data-reveal>
            {(Object.keys(tones) as Tone[]).map((item) => (
              <button key={item} type="button" className="chip" aria-pressed={tone === item} onClick={() => setTone(item)}>
                {t(tones[item])}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn"
            data-reveal
            onClick={() => {
              send("consult", { names: `${a} & ${b}`, date, venue });
              goTo("#konsultasi");
            }}
          >
            {id ? "Pakai untuk konsultasi" : "Use this to consult"}
          </button>
        </div>

        <div className={`card-stage card-stage--${tone}`} data-reveal>
          <img src={`/foto/${place.photo}.webp`} alt="" loading="lazy" decoding="async" width={1600} height={1067} />
          <article className="card" aria-live="polite" aria-label={id ? "Pratinjau undangan" : "Invitation preview"}>
            <p className="card-top">{id ? "Dengan penuh syukur, kami mengundang" : "With grateful hearts, we invite you"}</p>
            <p className="card-names script">
              <span>{a}</span>
              <i>&amp;</i>
              <span>{b}</span>
            </p>
            <p className="card-date">{date ? dateText(date, lang, true) : "…"}</p>
            <p className="card-place">
              {t(place.name)}
              <span>{t(place.place)}</span>
            </p>
            {vows !== null ? (
              <p className="card-time num">
                {id ? "Janji pukul" : "Vows at"} {clockText(vows, lang)} {place.zone}
              </p>
            ) : null}
            <p className="card-foot">{id ? "Simpan tanggalnya" : "Save the date"}</p>
          </article>
        </div>
      </div>
    </section>
  );
}
