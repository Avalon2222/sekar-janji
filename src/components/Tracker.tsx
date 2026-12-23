"use client";

import { useEffect, useState } from "react";
import { feeSchedule, packageById } from "@/data/packages";
import { venueById } from "@/data/venues";
import { listen } from "@/lib/bus";
import { addDays, daysBetween } from "@/lib/dates";
import { dateText, rupiah } from "@/lib/format";
import { findWedding, isCode, progressOf, tidyCode, weddings } from "@/lib/tracker";
import type { TaskState, Wedding } from "@/lib/tracker";
import type { Text } from "@/lib/types";
import { useToday } from "@/lib/useToday";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

const stateText: Record<TaskState, Text> = {
  selesai: { id: "Selesai", en: "Done" },
  berjalan: { id: "Berjalan", en: "In progress" },
  menunggu: { id: "Menunggu", en: "Waiting" },
};

/** Pelacak persiapan: pasangan memasukkan kode untuk melihat pekerjaan, termin, dan agenda berikutnya. */
export function Tracker() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const today = useToday();
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Wedding | null>(null);
  const [error, setError] = useState("");

  const look = (raw: string, quiet = false) => {
    const tidy = tidyCode(raw);
    setCode(tidy);
    const wedding = isCode(tidy) ? findWedding(tidy) : null;
    setFound(wedding);
    if (wedding) {
      setError("");
      const params = new URLSearchParams(window.location.search);
      params.set("kode", wedding.code);
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}${window.location.hash}`);
    } else if (!quiet) {
      setError(!tidy ? "kosong" : isCode(tidy) ? "tidak-ada" : "format");
    }
  };

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("kode");
    if (fromUrl) look(fromUrl, true);
    return listen("code", (value) => look(value));
    // Hanya saat pertama tampil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const messages: Record<string, Text> = {
    kosong: { id: "Tulis kode pelacak dulu.", en: "Enter a tracking code first." },
    format: { id: "Bentuk kodenya SJ-0000-000, misalnya SJ-2707-014.", en: "Codes look like SJ-0000-000, for example SJ-2707-014." },
    "tidak-ada": { id: "Kode itu tidak ditemukan. Coba salah satu kode contoh di bawah.", en: "That code was not found. Try one of the sample codes below." },
  };

  const venue = found ? venueById(found.venue) : null;
  const paket = found ? packageById(found.paket) : null;
  const days = found && today ? daysBetween(today, found.date) : null;
  const progress = found ? progressOf(found) : 0;
  const due = found ? [null, addDays(found.date, -90), addDays(found.date, -14)] : [];

  return (
    <section className="section tracker" id="lacak">
      <div className="wrap tracker-grid">
        <div className="tracker-side">
          <p className="label" data-reveal>
            {id ? "Lacak persiapan" : "Track preparation"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Tidak perlu bertanya " : "No need to ask "}
            <em>{id ? "sudah sampai mana." : "where things stand."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Setiap pasangan mendapat kode pelacak. Masukkan kodenya untuk melihat pekerjaan yang selesai, yang sedang berjalan, dan agenda berikutnya."
              : "Every couple gets a tracking code. Enter it to see what is done, what is in progress, and what comes next."}
          </p>
          <form
            className="tracker-form"
            data-reveal
            onSubmit={(event) => {
              event.preventDefault();
              look(code);
            }}
          >
            <div className="field">
              <label htmlFor="l-kode">{id ? "Kode pelacak" : "Tracking code"}</label>
              <div className="tracker-input">
                <input id="l-kode" value={code} placeholder="SJ-2707-014" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} aria-invalid={error ? true : undefined} aria-describedby={error ? "l-galat" : undefined} onChange={(event) => setCode(event.target.value.toUpperCase())} />
                <button type="submit" className="btn">
                  <Icon name="search" size={16} />
                  {id ? "Lacak" : "Track"}
                </button>
              </div>
              {error ? (
                <p className="field-error" id="l-galat" role="alert">
                  {t(messages[error]!)}
                </p>
              ) : null}
            </div>
            <div className="tracker-samples">
              <span>{id ? "Kode contoh:" : "Sample codes:"}</span>
              {weddings.map((item) => (
                <button key={item.code} type="button" className="chip num" onClick={() => look(item.code)}>
                  {item.code}
                </button>
              ))}
            </div>
          </form>
        </div>

        <div className="tracker-result" aria-live="polite" data-reveal>
          {found && venue && paket ? (
            <>
              <header className="track-head">
                <div>
                  <p className="track-code num">{found.code}</p>
                  <h3>{found.couple}</h3>
                  <p className="track-meta">
                    {dateText(found.date, lang, true)} · {t(venue.name)}
                  </p>
                  <p className="track-meta">
                    {t(paket.name)} · {id ? `${found.guests} tamu` : `${found.guests} guests`} · {id ? "Perencana" : "Planner"} {found.planner}
                  </p>
                </div>
                <div className="track-ring" style={{ ["--v" as string]: String(progress) }} role="img" aria-label={id ? `${progress} persen siap` : `${progress} percent ready`}>
                  <b className="num">{progress}%</b>
                  <span>{days !== null && days > 0 ? (id ? `H-${days}` : `${days} days`) : id ? "siap" : "ready"}</span>
                </div>
              </header>

              <ul className="track-tasks">
                {found.tasks.map((task) => (
                  <li key={task.name.id} data-state={task.state}>
                    <i aria-hidden="true">{task.state === "selesai" ? <Icon name="check" size={14} /> : null}</i>
                    <div>
                      <b>{t(task.name)}</b>
                      <p>{t(task.note)}</p>
                    </div>
                    <span>{t(stateText[task.state])}</span>
                  </li>
                ))}
              </ul>

              <div className="track-cols">
                <div>
                  <h4>{id ? "Agenda berikutnya" : "Coming up"}</h4>
                  <ol className="track-next">
                    {found.next.map((item) => (
                      <li key={item.date}>
                        <b className="num">{dateText(item.date, lang)}</b>
                        <span>{t(item.what)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h4>{id ? "Termin biaya jasa" : "Service fee payments"}</h4>
                  <ol className="track-pay">
                    {feeSchedule.map((part, index) => (
                      <li key={part.share} data-paid={index < found.paid ? "" : undefined}>
                        <b className="num">{rupiah((paket.fee * part.share) / 100, lang)}</b>
                        <span>
                          {index < found.paid ? (id ? "Lunas" : "Settled") : due[index] ? (id ? `Jatuh tempo ${dateText(due[index]!, lang)}` : `Due ${dateText(due[index]!, lang)}`) : t(part.when)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
              <p className="track-note">{id ? "Data contoh untuk memperlihatkan cara kerja pelacak." : "Sample data to show how the tracker works."}</p>
            </>
          ) : (
            <div className="track-empty">
              <Icon name="search" size={28} />
              <p>{id ? "Masukkan kode, atau ketuk salah satu kode contoh untuk melihat tampilannya." : "Enter a code, or tap a sample code to see what it looks like."}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
