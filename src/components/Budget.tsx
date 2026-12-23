"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { packageById, packages } from "@/data/packages";
import { venueById, venues } from "@/data/venues";
import { MAX_GUESTS, MIN_GUESTS, budgetQuery, clampGuests, defaultBudget, estimate, extraIds, extraNames, lineNames, readBudgetQuery, styleNames, styles, venuesFor } from "@/lib/budget";
import type { BudgetInput, ExtraId } from "@/lib/budget";
import { goTo, listen, send } from "@/lib/bus";
import { copyText } from "@/lib/copy";
import { rupiah, rupiahShort } from "@/lib/format";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

/** Kalkulator budget: perkiraan seluruh biaya pernikahan dari jumlah tamu, paket, venue, dan gaya acara. */
export function Budget() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const [input, setInput] = useState<BudgetInput>(defaultBudget);
  const [typed, setTyped] = useState(String(defaultBudget.guests));
  const [copied, setCopied] = useState<"" | "ok" | "gagal">("");
  const touched = useRef(false);

  useEffect(() => {
    const fromUrl = readBudgetQuery(window.location.search);
    if (fromUrl) setInput(fromUrl);
    return listen("budget", (detail) => {
      touched.current = true;
      setInput((current) => {
        const next = { ...current, ...detail };
        // Paket dari tombol lain bisa punya batas tamu lebih kecil, jadi jumlah tamu ikut disesuaikan.
        if (detail.paket && detail.guests === undefined) next.guests = Math.min(next.guests, packageById(detail.paket).maxGuests);
        next.guests = clampGuests(next.guests);
        return next;
      });
    });
  }, []);

  // Kolom angka mengikuti jumlah tamu yang berlaku, dari mana pun perubahannya datang.
  useEffect(() => {
    setTyped(String(input.guests));
  }, [input.guests]);

  // Pilihan disimpan di alamat halaman supaya hitungannya bisa dibagikan.
  useEffect(() => {
    if (!touched.current) return;
    const params = new URLSearchParams(window.location.search);
    for (const key of ["tamu", "paket", "venue", "gaya", "plus", "hari"]) params.delete(key);
    for (const [key, value] of new URLSearchParams(budgetQuery(input))) params.set(key, value);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}${window.location.hash}`);
  }, [input]);

  const change = (patch: Partial<BudgetInput>) => {
    touched.current = true;
    setInput((current) => ({ ...current, ...patch }));
  };
  const setGuests = (value: number) => {
    const guests = clampGuests(value);
    // Angka di luar batas dikembalikan ke nilai yang berlaku.
    setTyped(String(guests));
    change({ guests });
  };
  const toggle = (extra: ExtraId) => change({ extras: input.extras.includes(extra) ? input.extras.filter((item) => item !== extra) : [...input.extras, extra] });

  const result = useMemo(() => estimate(input), [input]);
  const venue = venueById(input.venue);
  const paket = packageById(input.paket);
  const fits = venuesFor(input.guests, input.venue)[0];
  const biggest = Math.max(...result.lines.map((line) => line.amount));

  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}?${lang === "en" ? "lang=en&" : ""}${budgetQuery(input)}#budget`;
    setCopied((await copyText(url)) ? "ok" : "gagal");
    window.setTimeout(() => setCopied(""), 2600);
  };

  return (
    <section className="section section--night budget" id="budget">
      <div className="wrap">
        <header className="section-head section-head--split">
          <p className="label" data-reveal>
            {id ? "Kalkulator budget" : "Budget calculator"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Angka dulu, " : "Numbers first, "}
            <em>{id ? "baru mimpi." : "then the dream."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Geser jumlah tamu, pilih venue dan gaya acaranya. Perkiraan di kanan langsung berubah, lengkap dengan ke mana saja uangnya pergi."
              : "Slide the guest count, pick the venue and the style. The estimate on the right updates at once, with where the money goes."}
          </p>
        </header>

        <div className="budget-grid">
          <form className="budget-form" onSubmit={(event) => event.preventDefault()} data-reveal>
            <div className="budget-field">
              <div className="budget-row">
                <label htmlFor="b-tamu">{id ? "Jumlah tamu" : "Guests"}</label>
                <input
                  className="budget-number num"
                  type="number"
                  inputMode="numeric"
                  min={MIN_GUESTS}
                  max={MAX_GUESTS}
                  step={10}
                  value={typed}
                  aria-label={id ? "Jumlah tamu, angka" : "Guests, number"}
                  onChange={(event) => {
                    setTyped(event.target.value);
                    const value = Number(event.target.value);
                    if (event.target.value && value >= MIN_GUESTS && value <= MAX_GUESTS) change({ guests: Math.round(value) });
                  }}
                  onBlur={() => setGuests(Number(typed))}
                />
              </div>
              <input id="b-tamu" className="budget-range" type="range" min={MIN_GUESTS} max={MAX_GUESTS} step={10} value={input.guests} style={{ ["--fill" as string]: `${((input.guests - MIN_GUESTS) / (MAX_GUESTS - MIN_GUESTS)) * 100}%` }} onChange={(event) => setGuests(Number(event.target.value))} />
              <div className="budget-scale num" aria-hidden="true">
                <span>{MIN_GUESTS}</span>
                <span>200</span>
                <span>400</span>
                <span>600</span>
                <span>{MAX_GUESTS}</span>
              </div>
            </div>

            <fieldset className="budget-field">
              <legend>{id ? "Paket" : "Package"}</legend>
              <div className="budget-options budget-options--4">
                {packages.map((item) => (
                  <button key={item.id} type="button" aria-pressed={input.paket === item.id} onClick={() => change({ paket: item.id })}>
                    <b>{t(item.short)}</b>
                    <small className="num">{rupiahShort(item.fee, lang)}</small>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="budget-field">
              <label htmlFor="b-venue">Venue</label>
              <select id="b-venue" value={input.venue} onChange={(event) => change({ venue: event.target.value as BudgetInput["venue"] })}>
                {venues.map((item) => (
                  <option key={item.id} value={item.id}>
                    {t(item.name)} · {id ? `sampai ${item.capacity} tamu` : `up to ${item.capacity}`}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="budget-field">
              <legend>{id ? "Gaya acara" : "Style"}</legend>
              <div className="budget-options budget-options--3">
                {styles.map((style) => (
                  <button key={style} type="button" aria-pressed={input.gaya === style} onClick={() => change({ gaya: style })}>
                    <b>{t(styleNames[style].name)}</b>
                    <small>{t(styleNames[style].note)}</small>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="budget-field">
              <legend>{id ? "Tambahan" : "Extras"}</legend>
              <div className="chips">
                {extraIds.map((extra) => (
                  <button key={extra} type="button" className="chip" aria-pressed={input.extras.includes(extra)} onClick={() => toggle(extra)}>
                    {t(extraNames[extra])}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="budget-field">
              <legend>{id ? "Hari acara" : "Day"}</legend>
              <div className="chips">
                <button type="button" className="chip" aria-pressed={input.weekend} onClick={() => change({ weekend: true })}>
                  {id ? "Sabtu atau Minggu" : "Saturday or Sunday"}
                </button>
                <button type="button" className="chip" aria-pressed={!input.weekend} onClick={() => change({ weekend: false })}>
                  {id ? "Hari kerja" : "Weekday"}
                </button>
              </div>
            </fieldset>

            <button
              type="button"
              className="budget-live"
              aria-label={id ? `Perkiraan total ${rupiah(result.total, lang)}, lihat rinciannya` : `Estimated total ${rupiah(result.total, lang)}, see the breakdown`}
              onClick={() => goTo("#budget-hasil")}
            >
              <span>{id ? "Perkiraan total" : "Estimated total"}</span>
              <b className="num">{rupiah(result.total, lang)}</b>
              <Icon name="down" size={15} />
            </button>
          </form>

          <div className="budget-result" id="budget-hasil" aria-live="polite" data-reveal>
            <p className="budget-kicker">
              {t(venue.name)} · {id ? `${result.input.guests} tamu` : `${result.input.guests} guests`} · {t(styleNames[input.gaya].name)}
            </p>
            <p className="budget-total num">{rupiah(result.total, lang)}</p>
            <p className="budget-range-text">
              {id ? "Rentang wajar" : "Likely range"} <b className="num">{rupiahShort(result.low, lang)}</b> {id ? "sampai" : "to"} <b className="num">{rupiahShort(result.high, lang)}</b> · <span className="num">{rupiah(result.perGuest, lang)}</span> {id ? "per tamu" : "per guest"}
            </p>

            {result.overVenue ? (
              <p className="budget-warn">
                <Icon name="people" size={18} />
                <span>
                  {id ? `${t(venue.name)} muat sampai ${venue.capacity} tamu.` : `${t(venue.name)} holds up to ${venue.capacity} guests.`}{" "}
                  {fits ? (
                    <button type="button" onClick={() => change({ venue: fits })}>
                      {id ? `Pindah ke ${venueById(fits).name.id}` : `Switch to ${venueById(fits).name.en}`}
                    </button>
                  ) : null}
                </span>
              </p>
            ) : null}
            {result.overPackage ? (
              <p className="budget-warn">
                <Icon name="ring" size={18} />
                <span>
                  {id ? `Paket ${t(paket.name)} sampai ${paket.maxGuests} tamu.` : `The ${t(paket.name)} package covers up to ${paket.maxGuests} guests.`}{" "}
                  <button type="button" onClick={() => change({ paket: "klasik" })}>
                    {id ? "Pakai paket Klasik" : "Use the Classic package"}
                  </button>
                </span>
              </p>
            ) : null}

            <ul className="budget-lines">
              {result.lines.map((line) => (
                <li key={line.id}>
                  <span>{t(lineNames[line.id])}</span>
                  <b className="num">{rupiah(line.amount, lang)}</b>
                  <i style={{ ["--w" as string]: `${(line.amount / biggest) * 100}%` }} aria-hidden="true" />
                </li>
              ))}
            </ul>

            <div className="budget-pay">
              <h3>{id ? `Termin biaya jasa ${t(paket.name)}` : `${t(paket.name)} service fee schedule`}</h3>
              <ol>
                {result.schedule.map((part) => (
                  <li key={part.share}>
                    <b className="num">{part.share}%</b>
                    <span>{t(part.when)}</span>
                    <em className="num">{rupiah(part.amount, lang)}</em>
                  </li>
                ))}
              </ol>
            </div>

            <div className="budget-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => {
                  send("consult", { paket: input.paket, venue: input.venue, guests: result.input.guests, note: id ? `Perkiraan budget dari kalkulator: ${rupiah(result.total, lang)} (${t(styleNames[input.gaya].name)}).` : `Budget estimate from the calculator: ${rupiah(result.total, lang)} (${t(styleNames[input.gaya].name)}).` });
                  goTo("#konsultasi");
                }}
              >
                {id ? "Bahas angka ini" : "Discuss this number"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={copy}>
                <Icon name="link" size={16} />
                {copied === "ok" ? (id ? "Tautan tersalin" : "Link copied") : copied === "gagal" ? (id ? "Salin dari kolom alamat" : "Copy it from the address bar") : id ? "Salin tautan" : "Copy link"}
              </button>
            </div>
            <p className="budget-note">{id ? "Perkiraan dari data contoh, bukan penawaran. Angka akhirnya mengikuti penawaran vendor yang kalian pilih." : "An estimate from sample data, not a quote. The final figure follows the vendor quotes you choose."}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
