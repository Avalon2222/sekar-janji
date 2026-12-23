"use client";

import { useEffect, useMemo, useState } from "react";
import { packageById, packages } from "@/data/packages";
import type { PackageId } from "@/data/packages";
import { venueById, venues } from "@/data/venues";
import type { VenueId } from "@/data/venues";
import { goTo, listen, send } from "@/lib/bus";
import { BOOKING_WINDOW, addDays, checkDate, daysBetween, isIso, slotOf, suggestedDate, weekdayOf } from "@/lib/dates";
import { clockText, dateText, dayNames, monthNames } from "@/lib/format";
import { afternoonPlan, sunTimes } from "@/lib/sun";
import type { Text } from "@/lib/types";
import { useToday } from "@/lib/useToday";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

const statusText: Record<string, { name: Text; body: Text }> = {
  kosong: { name: { id: "Masih kosong", en: "Still open" }, body: { id: "Kedua tim lapangan kami belum terisi di tanggal ini.", en: "Both of our field teams are free on this date." } },
  terbatas: { name: { id: "Tinggal satu tim", en: "One team left" }, body: { id: "Satu dari dua tim lapangan kami sudah terisi. Sebaiknya dikunci lebih cepat.", en: "One of our two field teams is taken. Best to lock it in soon." } },
  penuh: { name: { id: "Sudah penuh", en: "Fully booked" }, body: { id: "Kedua tim lapangan kami sudah terisi. Lihat tanggal kosong terdekat di bawah.", en: "Both of our field teams are taken. See the nearest open dates below." } },
  lewat: { name: { id: "Sudah lewat", en: "Already passed" }, body: { id: "Pilih tanggal setelah hari ini.", en: "Pick a date after today." } },
  jauh: { name: { id: "Kalender belum dibuka", en: "Calendar not open yet" }, body: { id: "Kalender dibuka sampai dua tahun ke depan. Tanggal ini bisa dititipkan lewat formulir konsultasi.", en: "The calendar opens two years ahead. You can leave this date with us through the consultation form." } },
};

const seasonText = {
  kering: { name: { id: "Musim kering", en: "Dry season" }, body: { id: "Langit paling bisa diandalkan. Acara luar ruang berjalan dengan rencana hujan sebagai cadangan.", en: "The most dependable skies. Outdoor events run with the rain plan as a backup." } },
  peralihan: { name: { id: "Musim peralihan", en: "Shoulder season" }, body: { id: "Hujan sore sesekali datang. Kami siapkan tenda transparan sejak awal.", en: "The odd afternoon shower. We plan a clear tent from the start." } },
  hujan: { name: { id: "Musim hujan", en: "Rainy season" }, body: { id: "Hujan sering turun siang sampai sore. Akad pagi atau venue beratap jauh lebih aman.", en: "Rain is common from midday to evening. A morning ceremony or a covered venue is much safer." } },
} as const;

const leadText = {
  ideal: { id: "Waktunya ideal", en: "Ideal lead time" },
  cepat: { id: "Bisa lewat jalur cepat", en: "Possible on the fast track" },
  mepet: { id: "Terlalu mepet", en: "Too close" },
} as const;

/** Cek tanggal: ketersediaan tim, musim di venue, jarak persiapan, dan jam matahari terbenam beserta susunan sorenya. */
export function DateCheck() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const today = useToday();
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState<VenueId>("uluwatu");
  const [paket, setPaket] = useState<PackageId>("klasik");
  const [month, setMonth] = useState("");

  useEffect(() => {
    if (!today || date) return;
    const start = suggestedDate(today);
    setDate(start);
    setMonth(start.slice(0, 7));
  }, [today, date]);

  useEffect(
    () =>
      listen("date", (detail) => {
        if (detail.venue) setVenue(detail.venue);
        if (detail.paket) setPaket(detail.paket);
        if (detail.date && isIso(detail.date)) {
          setDate(detail.date);
          setMonth(detail.date.slice(0, 7));
        }
      }),
    [],
  );

  const place = venueById(venue);
  const check = useMemo(() => (today && date ? checkDate(date, venue, paket, today) : null), [today, date, venue, paket]);
  const sun = useMemo(() => (date ? sunTimes(date, place.lat, place.lon, place.utc) : null), [date, place]);
  const plan = sun ? afternoonPlan(sun) : null;

  const pick = (value: string) => {
    if (!isIso(value)) return;
    setDate(value);
    setMonth(value.slice(0, 7));
  };

  // Kalender satu bulan, dimulai hari Senin.
  const cells = useMemo(() => {
    if (!month || !today) return [];
    const first = `${month}-01`;
    const offset = (weekdayOf(first) + 6) % 7;
    const [year, monthNumber] = month.split("-").map(Number) as [number, number];
    const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    return [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length }, (_, index) => {
        const iso = addDays(first, index);
        const ahead = daysBetween(today, iso);
        return { iso, day: index + 1, state: ahead <= 0 || ahead > BOOKING_WINDOW ? "tutup" : slotOf(iso) };
      }),
    ];
  }, [month, today]);

  const shiftMonth = (step: number) => {
    const [year, monthNumber] = month.split("-").map(Number) as [number, number];
    const next = new Date(Date.UTC(year, monthNumber - 1 + step, 1));
    setMonth(next.toISOString().slice(0, 7));
  };
  const monthLabel = month ? `${monthNames[lang][Number(month.slice(5)) - 1]} ${month.slice(0, 4)}` : "";
  const minMonth = today.slice(0, 7);
  const maxMonth = today ? addDays(today, BOOKING_WINDOW).slice(0, 7) : "";

  // Pita sore: dari dua setengah jam sebelum matahari terbenam sampai satu setengah jam sesudahnya.
  const from = sun ? sun.sunset - 150 : 0;
  const span = 240;
  const at = (minutes: number) => `${Math.min(100, Math.max(0, ((minutes - from) / span) * 100))}%`;
  const marks = plan
    ? [
        { time: plan.guests, name: { id: "Tamu datang", en: "Guests arrive" } },
        { time: plan.ceremony, name: { id: "Prosesi mulai", en: "Ceremony starts" } },
        { time: plan.vows, name: { id: "Janji", en: "Vows" }, main: true },
        { time: plan.portraits, name: { id: "Foto berdua", en: "Couple portraits" } },
        { time: plan.dinner, name: { id: "Jamuan", en: "Dinner" } },
      ]
    : [];

  return (
    <section className="section datecheck" id="tanggal">
      <div className="wrap">
        <header className="section-head section-head--split">
          <p className="label" data-reveal>
            {id ? "Cek tanggal" : "Date check"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Tanggal cantik itu " : "A pretty date is "}
            <em>{id ? "soal cahaya." : "about the light."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Pilih tanggal dan venuenya. Kami tunjukkan apakah tim kami kosong, musimnya, cukup tidaknya waktu persiapan, dan pukul berapa matahari terbenam di sana."
              : "Pick a date and a venue. We show whether our team is free, the season, whether there is enough time to plan, and when the sun sets there."}
          </p>
        </header>

        <div className="date-grid">
          <div className="date-pick" data-reveal>
            <div className="date-inputs">
              <div className="field">
                <label htmlFor="d-tanggal">{id ? "Tanggal pernikahan" : "Wedding date"}</label>
                <input id="d-tanggal" type="date" value={date} min={today ? addDays(today, 1) : undefined} max={today ? addDays(today, BOOKING_WINDOW) : undefined} onChange={(event) => pick(event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="d-venue">Venue</label>
                <select id="d-venue" value={venue} onChange={(event) => setVenue(event.target.value as VenueId)}>
                  {venues.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t(item.name)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="d-paket">{id ? "Paket" : "Package"}</label>
                <select id="d-paket" value={paket} onChange={(event) => setPaket(event.target.value as PackageId)}>
                  {packages.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t(item.name)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="cal">
              <div className="cal-head">
                <button type="button" aria-label={id ? "Bulan sebelumnya" : "Previous month"} disabled={!month || month <= minMonth} onClick={() => shiftMonth(-1)}>
                  ‹
                </button>
                <b>{monthLabel}</b>
                <button type="button" aria-label={id ? "Bulan berikutnya" : "Next month"} disabled={!month || month >= maxMonth} onClick={() => shiftMonth(1)}>
                  ›
                </button>
              </div>
              <div className="cal-days" aria-hidden="true">
                {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                  <span key={day}>{dayNames[lang][day]!.slice(0, 3)}</span>
                ))}
              </div>
              <div className="cal-grid">
                {cells.map((cell, index) =>
                  cell ? (
                    <button key={cell.iso} type="button" data-state={cell.state} aria-pressed={cell.iso === date} disabled={cell.state === "tutup"} aria-label={`${dateText(cell.iso, lang)}${cell.state === "tutup" ? "" : `, ${t(statusText[cell.state]!.name)}`}`} onClick={() => pick(cell.iso)}>
                      {cell.day}
                    </button>
                  ) : (
                    <span key={`kosong-${index}`} />
                  ),
                )}
              </div>
              <p className="cal-legend">
                <i data-state="kosong" /> {id ? "kosong" : "open"} <i data-state="terbatas" /> {id ? "tinggal satu tim" : "one team left"} <i data-state="penuh" /> {id ? "penuh" : "full"}
              </p>
            </div>
          </div>

          <div className="date-result" aria-live="polite" data-reveal>
            {check ? (
              <>
                <div className="date-top" data-status={check.status}>
                  <p className="date-day">{dateText(date, lang, true)}</p>
                  <p className="date-status">
                    <i aria-hidden="true" />
                    {t(statusText[check.status]!.name)}
                    {check.days > 0 ? <span className="num">{id ? `H-${check.days}` : `${check.days} days out`}</span> : null}
                  </p>
                  <p className="date-body">{t(statusText[check.status]!.body)}</p>
                  {check.nearby.length ? (
                    <div className="chips date-near">
                      {check.nearby.map((item) => (
                        <button key={item} type="button" className="chip" onClick={() => pick(item)}>
                          {dateText(item, lang)}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {check.status !== "lewat" ? (
                  <>
                    <ul className="date-facts">
                      <li>
                        <Icon name={check.season === "hujan" ? "rain" : "sun"} />
                        <div>
                          <b>
                            {t(seasonText[check.season].name)}
                            {check.peak ? (id ? " · bulan ramai" : " · peak month") : ""}
                          </b>
                          <p>
                            {t(seasonText[check.season].body)}
                            {place.indoor ? (id ? " Venue ini punya ruang beratap." : " This venue has a covered space.") : id ? " Di venue ini rencana hujannya memakai tenda." : " At this venue the rain plan uses a tent."}
                          </p>
                        </div>
                      </li>
                      <li>
                        <Icon name="clock" />
                        <div>
                          <b>
                            {t(leadText[check.lead])} · {t(packageById(paket).name)}
                          </b>
                          <p>
                            {check.lead === "ideal"
                              ? id
                                ? `Paket ini idealnya mulai H-${packageById(paket).lead}, jadi waktunya cukup lega.`
                                : `This package ideally starts ${packageById(paket).lead} days out, so there is room to breathe.`
                              : check.lead === "cepat"
                                ? id
                                  ? `Lebih singkat dari H-${packageById(paket).lead}, tetapi masih bisa dengan jadwal yang dipadatkan.`
                                  : `Shorter than ${packageById(paket).lead} days, but still workable on a compressed schedule.`
                                : check.open.length
                                  ? id
                                    ? `Untuk jarak ini yang masih bisa: ${check.open.map((item) => packageById(item).name.id).join(", ")}.`
                                    : `At this distance these still work: ${check.open.map((item) => packageById(item).name.en).join(", ")}.`
                                  : id
                                    ? "Jaraknya sangat singkat. Hubungi kami lewat formulir konsultasi."
                                    : "That is a very short lead. Reach us through the consultation form."}
                          </p>
                        </div>
                      </li>
                      {check.weekend ? (
                        <li>
                          <Icon name="wallet" />
                          <div>
                            <b>{id ? "Akhir pekan" : "Weekend"}</b>
                            <p>{id ? "Sewa venue di hari Sabtu dan Minggu lebih tinggi 15% dibanding hari kerja." : "Venue hire on Saturdays and Sundays runs 15% above weekdays."}</p>
                          </div>
                        </li>
                      ) : null}
                    </ul>

                    {sun && plan ? (
                      <div className="sunband">
                        <div className="sunband-head">
                          <p>
                            <Icon name="sunset" />
                            {id ? "Matahari terbenam di" : "Sunset at"} {t(place.name)}
                          </p>
                          <b className="num">
                            {clockText(sun.sunset, lang)} {place.zone}
                          </b>
                        </div>
                        <div className="sunband-sky" style={{ ["--gold" as string]: at(sun.golden), ["--set" as string]: at(sun.sunset), ["--dusk" as string]: at(sun.dusk) }} aria-hidden="true">
                          <i className="sunband-sun" />
                          {marks.map((mark) => (
                            <span key={mark.name.id} className={mark.main ? "is-main" : undefined} style={{ left: at(mark.time) }} />
                          ))}
                        </div>
                        <ol className="sunband-list">
                          {marks.map((mark) => (
                            <li key={mark.name.id} className={mark.main ? "is-main" : undefined}>
                              <b className="num">{clockText(mark.time, lang)}</b>
                              <span>{t(mark.name)}</span>
                            </li>
                          ))}
                        </ol>
                        <p className="sunband-note">
                          {id
                            ? `Cahaya keemasan mulai ${clockText(sun.golden, lang)}, dan langit gelap sekitar ${clockText(sun.dusk, lang)}. Janji kami sarankan 35 menit sebelum matahari terbenam.`
                            : `Golden light starts at ${clockText(sun.golden, lang)}, and the sky goes dark around ${clockText(sun.dusk, lang)}. We suggest vows 35 minutes before sunset.`}
                        </p>
                      </div>
                    ) : null}

                    <div className="date-actions">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          send("plan", { date });
                          goTo("#rencana");
                        }}
                      >
                        {id ? "Susun rencana dari tanggal ini" : "Build a timeline from this date"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-line"
                        onClick={() => {
                          send("consult", { date, venue, paket });
                          goTo("#konsultasi");
                        }}
                      >
                        {id ? "Titip tanggal ini" : "Hold this date"}
                      </button>
                    </div>
                  </>
                ) : null}
              </>
            ) : (
              <p className="date-wait">{id ? "Menyiapkan kalender…" : "Preparing the calendar…"}</p>
            )}
          </div>
        </div>
        <p className="date-foot">{id ? "Ketersediaan di kalender ini data contoh. Jam matahari dihitung dari tanggal dan koordinat venue." : "Availability on this calendar is sample data. Sun times are worked out from the date and the venue's coordinates."}</p>
      </div>
    </section>
  );
}
