"use client";

import { useEffect, useMemo, useState } from "react";
import { site } from "@/data/site";
import { goTo, listen, send } from "@/lib/bus";
import { BOOKING_WINDOW, addDays, isIso, suggestedDate } from "@/lib/dates";
import { dateText } from "@/lib/format";
import { downloadCalendar } from "@/lib/ics";
import { countdownLabel, planFor } from "@/lib/plan";
import { useToday } from "@/lib/useToday";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

const STORE = "sekar:rencana";

/** Rencana persiapan: tiga belas langkah dihitung mundur dari tanggal pernikahan, dengan daftar centang yang tersimpan di perangkat. */
export function Planner() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const today = useToday();
  const [date, setDate] = useState("");
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORE) ?? "null") as { date?: unknown; done?: unknown } | null;
      if (saved && typeof saved.date === "string" && isIso(saved.date)) setDate(saved.date);
      if (saved && Array.isArray(saved.done)) setDone(saved.done.filter((item): item is string => typeof item === "string"));
    } catch {
      // Penyimpanan lokal tidak tersedia: rencana tetap berfungsi tanpa disimpan.
    }
    return listen("plan", (detail) => {
      if (isIso(detail.date)) setDate(detail.date);
    });
  }, []);

  useEffect(() => {
    if (today && !date) setDate(suggestedDate(today));
  }, [today, date]);

  const save = (nextDate: string, nextDone: string[]) => {
    try {
      window.localStorage.setItem(STORE, JSON.stringify({ date: nextDate, done: nextDone }));
    } catch {
      // Abaikan: simpanan hanya kenyamanan tambahan.
    }
  };

  const plan = useMemo(() => (today && date ? planFor(date, today) : null), [today, date]);
  const count = plan ? plan.items.filter((item) => done.includes(item.id)).length : 0;

  const toggle = (step: string) => {
    const next = done.includes(step) ? done.filter((item) => item !== step) : [...done, step];
    setDone(next);
    save(date, next);
  };

  const exportCalendar = () => {
    if (!plan) return;
    downloadCalendar(
      "rencana-pernikahan.ics",
      plan.items.map((item) => ({
        uid: `${item.id}-${date}@sekarjanji.example`,
        day: item.date,
        title: `${countdownLabel(item.before)} · ${t(item.title)}`,
        description: `${t(item.detail)}\n${site.name}`,
      })),
    );
  };

  return (
    <section className="section section--tint planner" id="rencana">
      <div className="wrap planner-grid">
        <div className="planner-side">
          <p className="label" data-reveal>
            {id ? "Rencana persiapan" : "Planning timeline"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Tiga belas langkah, " : "Thirteen steps, "}
            <em>{id ? "satu per satu." : "one at a time."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Masukkan tanggal pernikahan, lalu lihat kapan tiap langkah sebaiknya selesai. Centang yang sudah beres. Daftarnya tersimpan di perangkat ini."
              : "Enter the wedding date and see when each step should be done. Tick off what is finished. The list is saved on this device."}
          </p>
          <div className="field planner-date" data-reveal>
            <label htmlFor="r-tanggal">{id ? "Tanggal pernikahan" : "Wedding date"}</label>
            <input
              id="r-tanggal"
              type="date"
              value={date}
              min={today ? addDays(today, 1) : undefined}
              max={today ? addDays(today, BOOKING_WINDOW) : undefined}
              onChange={(event) => {
                if (!isIso(event.target.value)) return;
                setDate(event.target.value);
                save(event.target.value, done);
              }}
            />
          </div>
          {plan ? (
            <div className="planner-sum" data-reveal>
              <p className="planner-count num">
                {plan.days > 0 ? (id ? `H-${plan.days}` : `${plan.days} days`) : id ? "Hari-H" : "The day"}
                <span>{dateText(date, lang, true)}</span>
              </p>
              <div className="planner-bar" role="img" aria-label={id ? `${count} dari ${plan.items.length} langkah selesai` : `${count} of ${plan.items.length} steps done`}>
                <i style={{ ["--w" as string]: `${(count / plan.items.length) * 100}%` }} />
              </div>
              <p className="planner-done">{id ? `${count} dari ${plan.items.length} langkah selesai` : `${count} of ${plan.items.length} steps done`}</p>
              {plan.compressed ? (
                <p className="planner-fast">
                  <Icon name="clock" size={18} />
                  {id ? "Jalur cepat: beberapa langkah sudah melewati tanggal idealnya, jadi dikerjakan mulai sekarang." : "Fast track: some steps are past their ideal date, so they start now."}
                </p>
              ) : null}
              <div className="planner-actions">
                <button type="button" className="btn btn-small" onClick={exportCalendar}>
                  <Icon name="calendar" size={16} />
                  {id ? "Simpan ke kalender" : "Save to calendar"}
                </button>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    send("date", { date });
                    goTo("#tanggal");
                  }}
                >
                  {id ? "Cek tanggal ini" : "Check this date"}
                  <Icon name="arrow" size={14} />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <ol className="steps">
          {(plan?.items ?? []).map((item) => {
            const checked = done.includes(item.id);
            return (
              <li key={item.id} className={`step step--${item.state}${checked ? " is-done" : ""}`}>
                <label>
                  <input type="checkbox" checked={checked} onChange={() => toggle(item.id)} />
                  <span className="step-box" aria-hidden="true">
                    <Icon name="check" size={15} />
                  </span>
                  <span className="step-when num">{countdownLabel(item.before)}</span>
                  <span className="step-text">
                    <b>{t(item.title)}</b>
                    <small>{t(item.detail)}</small>
                  </span>
                  <span className="step-date">
                    {item.state === "segera" ? <em>{id ? "Mulai sekarang" : "Start now"}</em> : dateText(item.date, lang)}
                    {item.state === "dekat" ? <em>{id ? "Dalam 30 hari" : "Within 30 days"}</em> : null}
                  </span>
                </label>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
