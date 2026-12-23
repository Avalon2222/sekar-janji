"use client";

import { useEffect, useRef, useState } from "react";
import { packages } from "@/data/packages";
import { fullAddress, site } from "@/data/site";
import { venues } from "@/data/venues";
import { listen } from "@/lib/bus";
import { CONSULT_MINUTES, consultCode, consultHours, consultStartUtc, hourLabel, isOpenDay, isPhone } from "@/lib/consult";
import { copyText } from "@/lib/copy";
import { addDays } from "@/lib/dates";
import { dateText } from "@/lib/format";
import { downloadCalendar } from "@/lib/ics";
import { useToday } from "@/lib/useToday";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

type Form = { names: string; phone: string; wedding: string; guests: string; venue: string; paket: string; meet: string; date: string; hour: string; note: string };
const EMPTY: Form = { names: "", phone: "", wedding: "", guests: "", venue: "", paket: "", meet: "studio", date: "", hour: "", note: "" };
const STORE = "sekar:konsultasi";

/** Formulir konsultasi. Tidak ada data yang dikirim ke server: pesan disusun lalu dibuka di WhatsApp pengunjung. */
export function Contact() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const today = useToday();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [sent, setSent] = useState<{ message: string; code: string } | null>(null);
  const [copied, setCopied] = useState<"" | "ok" | "gagal">("");
  const done = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLPreElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORE) ?? "null") as Partial<Form> | null;
      if (saved && typeof saved === "object") setForm((current) => ({ ...current, ...Object.fromEntries(Object.entries(saved).filter(([key, value]) => key in EMPTY && typeof value === "string")) }));
    } catch {
      // Penyimpanan lokal tidak tersedia: formulir tetap berfungsi tanpa draf.
    }
    return listen("consult", (detail) => {
      setSent(null);
      setForm((current) => ({
        ...current,
        names: detail.names ?? current.names,
        paket: detail.paket ?? current.paket,
        venue: detail.venue ?? current.venue,
        wedding: detail.date ?? current.wedding,
        guests: detail.guests ? String(detail.guests) : current.guests,
        note: detail.note ?? current.note,
      }));
    });
  }, []);

  const set = (key: keyof Form, value: string) => {
    setForm((current) => {
      const next = { ...current, [key]: value };
      try {
        window.localStorage.setItem(STORE, JSON.stringify(next));
      } catch {
        // Abaikan: draf hanya kenyamanan tambahan.
      }
      return next;
    });
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = () => {
    const found: Partial<Record<keyof Form, string>> = {};
    if (form.names.trim().length < 2) found.names = id ? "Isi nama kalian." : "Please enter your names.";
    if (!isPhone(form.phone)) found.phone = id ? "Isi nomor WhatsApp yang aktif, misalnya 0812 3456 7890." : "Enter an active WhatsApp number, e.g. 0812 3456 7890.";
    if (form.guests && (!/^\d+$/.test(form.guests) || Number(form.guests) < 2 || Number(form.guests) > 5000)) found.guests = id ? "Isi perkiraan jumlah tamu dengan angka." : "Enter the guest estimate as a number.";
    if (form.wedding && today && form.wedding <= today) found.wedding = id ? "Tanggal pernikahan sudah lewat." : "That wedding date has passed.";
    if (!form.date) found.date = id ? "Pilih tanggal konsultasi." : "Pick a consultation date.";
    else if (today && form.date <= today) found.date = id ? "Pilih tanggal mulai besok." : "Pick a date from tomorrow on.";
    else if (!isOpenDay(form.date)) found.date = id ? "Studio tutup hari Senin. Pilih Selasa sampai Minggu." : "The studio is closed on Mondays. Pick Tuesday to Sunday.";
    if (!form.hour) found.hour = id ? "Pilih jam konsultasi." : "Pick a consultation time.";
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`k-${Object.keys(found)[0]!}`)?.focus();
      return;
    }
    const venue = venues.find((item) => item.id === form.venue);
    const paket = packages.find((item) => item.id === form.paket);
    const code = consultCode(form.date, `${form.names}${form.phone}${form.hour}`);
    const lines = [
      id ? `Halo ${site.name}, kami ingin konsultasi.` : `Hello ${site.name}, we would like a consultation.`,
      "",
      `${id ? "Kode" : "Code"}: ${code}`,
      `${id ? "Nama" : "Names"}: ${form.names.trim()}`,
      `WhatsApp: ${form.phone.trim()}`,
      `${id ? "Konsultasi" : "Consultation"}: ${dateText(form.date, lang, true)}, ${hourLabel(form.hour, lang)} WITA, ${form.meet === "video" ? (id ? "panggilan video" : "video call") : id ? `di ${site.house}` : `at ${site.house}`}`,
      form.wedding ? `${id ? "Rencana tanggal pernikahan" : "Planned wedding date"}: ${dateText(form.wedding, lang)}` : "",
      form.guests ? `${id ? "Perkiraan tamu" : "Estimated guests"}: ${form.guests}` : "",
      venue ? `Venue: ${t(venue.name)}` : "",
      paket ? `${id ? "Paket" : "Package"}: ${t(paket.name)}` : "",
      form.note.trim() ? `${id ? "Catatan" : "Notes"}: ${form.note.trim()}` : "",
    ].filter((line, index) => line || index === 1);
    setSent({ message: lines.join("\n"), code });
    requestAnimationFrame(() => done.current?.focus());
  };

  const copy = async () => {
    if (!sent) return;
    if (await copyText(sent.message)) {
      setCopied("ok");
    } else {
      // Papan klip ditolak: pesan diblok supaya tinggal disalin dengan tangan.
      const node = message.current;
      if (node) window.getSelection()?.selectAllChildren(node);
      setCopied("gagal");
    }
    window.setTimeout(() => setCopied(""), 2600);
  };

  const calendar = () => {
    if (!sent) return;
    downloadCalendar("konsultasi-sekar-janji.ics", [
      {
        uid: `${sent.code}@sekarjanji.example`,
        startUtc: consultStartUtc(form.date, form.hour),
        minutes: CONSULT_MINUTES,
        title: id ? `Konsultasi ${site.name}` : `${site.name} consultation`,
        description: `${id ? "Kode" : "Code"} ${sent.code}`,
        location: form.meet === "video" ? (id ? "Panggilan video" : "Video call") : `${site.house}, ${fullAddress}`,
      },
    ]);
  };

  const field = (key: keyof Form) => ({
    id: `k-${key}`,
    value: form[key],
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `g-${key}` : undefined,
  });
  const error = (key: keyof Form) =>
    errors[key] ? (
      <p className="field-error" id={`g-${key}`}>
        {errors[key]}
      </p>
    ) : null;

  return (
    <section className="section contact" id="konsultasi">
      <div className="wrap contact-grid">
        <div className="contact-side">
          <p className="label" data-reveal>
            {id ? "Konsultasi" : "Consultation"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Ceritakan dulu. " : "Tell us first. "}
            <em>{id ? "Tehnya kami yang seduh." : "We will make the tea."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Pertemuan pertama 90 menit, tanpa biaya dan tanpa keharusan lanjut. Datang ke Rumah Sekar atau lewat panggilan video."
              : "The first meeting is 90 minutes, free, with no obligation to continue. Come to Rumah Sekar or join by video call."}
          </p>
          <img className="contact-photo" src="/foto/studio-temu.webp" alt={id ? "Perencana dan calon pengantin membaca catatan di meja konsultasi" : "A planner and a bride-to-be going through notes at the consultation table"} loading="lazy" decoding="async" width={1600} height={1067} data-reveal />
          <ul className="contact-info" data-reveal>
            <li>
              <Icon name="pin" />
              <span>
                <b>{site.house}</b>
                {fullAddress}
              </span>
            </li>
            <li>
              <Icon name="clock" />
              <span>{t(site.hours)}</span>
            </li>
            <li>
              <Icon name="chat" />
              <span>
                {site.phoneLabel} · {site.email}
              </span>
            </li>
          </ul>
        </div>

        <div className="contact-box" data-reveal>
          {sent ? (
            <div className="contact-done" ref={done} tabIndex={-1}>
              <p className="label">{id ? "Pesan siap dikirim" : "Message ready to send"}</p>
              <h3>
                {id ? "Kode konsultasi " : "Consultation code "}
                <span className="num">{sent.code}</span>
              </h3>
              <p>{id ? "Belum ada yang terkirim. Tekan tombol di bawah untuk mengirim pesan ini lewat WhatsApp kalian sendiri." : "Nothing has been sent yet. Use the button below to send this message from your own WhatsApp."}</p>
              <pre ref={message}>{sent.message}</pre>
              <div className="contact-actions">
                <a className="btn" href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(sent.message)}`} target="_blank" rel="noopener">
                  {id ? "Kirim lewat WhatsApp" : "Send over WhatsApp"}
                </a>
                <button type="button" className="btn btn-line" onClick={copy}>
                  <Icon name="copy" size={16} />
                  {copied === "ok" ? (id ? "Tersalin" : "Copied") : copied === "gagal" ? (id ? "Pesan sudah diblok, salin manual" : "Message selected, copy it by hand") : id ? "Salin pesan" : "Copy message"}
                </button>
                <button type="button" className="btn btn-line" onClick={calendar}>
                  <Icon name="calendar" size={16} />
                  {id ? "Simpan ke kalender" : "Save to calendar"}
                </button>
              </div>
              {site.official ? null : <p className="field-hint">{id ? "Karena ini proyek konsep, WhatsApp akan terbuka tanpa nomor tujuan." : "As this is a concept project, WhatsApp opens without a recipient number."}</p>}
              <button type="button" className="text-link" onClick={() => setSent(null)}>
                {id ? "Ubah isian" : "Edit the form"}
              </button>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <div className="form-grid">
                <div className="field field--wide">
                  <label htmlFor="k-names">{id ? "Nama kalian berdua" : "Both your names"}</label>
                  <input {...field("names")} autoComplete="name" maxLength={80} placeholder={id ? "Anjani & Raka" : "Anjani & Raka"} onChange={(event) => set("names", event.target.value)} />
                  {error("names")}
                </div>
                <div className="field">
                  <label htmlFor="k-phone">WhatsApp</label>
                  <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0812 3456 7890" onChange={(event) => set("phone", event.target.value)} />
                  {error("phone")}
                </div>
                <div className="field">
                  <label htmlFor="k-guests">{id ? "Perkiraan tamu" : "Estimated guests"}</label>
                  <input {...field("guests")} inputMode="numeric" maxLength={4} placeholder="150" onChange={(event) => set("guests", event.target.value.replace(/[^\d]/g, ""))} />
                  {error("guests")}
                </div>
                <div className="field">
                  <label htmlFor="k-wedding">{id ? "Rencana tanggal pernikahan" : "Planned wedding date"}</label>
                  <input {...field("wedding")} type="date" min={today ? addDays(today, 1) : undefined} onChange={(event) => set("wedding", event.target.value)} />
                  {error("wedding")}
                </div>
                <div className="field">
                  <label htmlFor="k-venue">Venue</label>
                  <select {...field("venue")} onChange={(event) => set("venue", event.target.value)}>
                    <option value="">{id ? "Belum tahu" : "Not sure yet"}</option>
                    {venues.map((item) => (
                      <option key={item.id} value={item.id}>
                        {t(item.name)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="k-paket">{id ? "Paket" : "Package"}</label>
                  <select {...field("paket")} onChange={(event) => set("paket", event.target.value)}>
                    <option value="">{id ? "Belum tahu" : "Not sure yet"}</option>
                    {packages.map((item) => (
                      <option key={item.id} value={item.id}>
                        {t(item.name)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <span className="field-label" id="k-meet-label">
                    {id ? "Cara bertemu" : "How to meet"}
                  </span>
                  <div className="chips" role="group" aria-labelledby="k-meet-label">
                    <button type="button" className="chip" aria-pressed={form.meet === "studio"} onClick={() => set("meet", "studio")}>
                      {id ? "Di Rumah Sekar" : "At Rumah Sekar"}
                    </button>
                    <button type="button" className="chip" aria-pressed={form.meet === "video"} onClick={() => set("meet", "video")}>
                      {id ? "Panggilan video" : "Video call"}
                    </button>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="k-date">{id ? "Tanggal konsultasi" : "Consultation date"}</label>
                  <input {...field("date")} type="date" min={today ? addDays(today, 1) : undefined} max={today ? addDays(today, 120) : undefined} onChange={(event) => set("date", event.target.value)} />
                  {error("date")}
                </div>
                <div className="field field--wide">
                  <span className="field-label" id="k-hour-label">
                    {id ? "Jam (WITA)" : "Time (WITA)"}
                  </span>
                  <div className="chips" role="group" aria-labelledby="k-hour-label" id="k-hour" tabIndex={-1}>
                    {consultHours.map((hour) => (
                      <button key={hour} type="button" className="chip num" aria-pressed={form.hour === hour} onClick={() => set("hour", hour)}>
                        {hourLabel(hour, lang)}
                      </button>
                    ))}
                  </div>
                  {error("hour")}
                </div>
                <div className="field field--wide">
                  <label htmlFor="k-note">{id ? "Cerita singkat atau pertanyaan" : "A short story or a question"}</label>
                  <textarea {...field("note")} maxLength={600} placeholder={id ? "Misalnya: akad pagi adat Sunda, resepsi sore di tepi laut." : "For example: a morning Sundanese ceremony, an evening reception by the sea."} onChange={(event) => set("note", event.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn contact-submit">
                {id ? "Siapkan pesan konsultasi" : "Prepare the consultation message"}
              </button>
              <p className="field-hint">{id ? "Isian tidak dikirim ke server mana pun. Pesannya kalian kirim sendiri lewat WhatsApp." : "Nothing is sent to any server. You send the message yourself over WhatsApp."}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
