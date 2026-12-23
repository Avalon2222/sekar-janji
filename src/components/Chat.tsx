"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { goTo, listen, send } from "@/lib/bus";
import { localAnswer } from "@/lib/chat/engine";
import type { Answer, Card, Section } from "@/lib/chat/engine";
import type { Text } from "@/lib/types";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

type Message = Answer & { role: "user" | "assistant" };

const sectionNames: Record<Section, Text> = {
  paket: { id: "Lihat paket", en: "See the packages" },
  venue: { id: "Lihat venue", en: "See the venues" },
  budget: { id: "Buka kalkulator", en: "Open the calculator" },
  tanggal: { id: "Buka cek tanggal", en: "Open the date checker" },
  rencana: { id: "Lihat rencana persiapan", en: "See the planning timeline" },
  cerita: { id: "Lihat galeri", en: "See the gallery" },
  proses: { id: "Lihat rencana persiapan", en: "See the planning timeline" },
  lacak: { id: "Buka pelacak", en: "Open the tracker" },
  tanya: { id: "Lihat tanya jawab", en: "See the FAQ" },
  konsultasi: { id: "Buka formulir konsultasi", en: "Open the consultation form" },
};
const sectionHash: Record<Section, string> = { paket: "#paket", venue: "#venue", budget: "#budget", tanggal: "#tanggal", rencana: "#rencana", cerita: "#cerita", proses: "#rencana", lacak: "#lacak", tanya: "#tanya", konsultasi: "#konsultasi" };

const cardAction: Record<Card["kind"], { hash: string; label: Text }> = {
  budget: { hash: "#budget", label: { id: "Buka di kalkulator", en: "Open in the calculator" } },
  date: { hash: "#tanggal", label: { id: "Buka di cek tanggal", en: "Open in the date checker" } },
  venues: { hash: "#venue", label: { id: "Lihat venue", en: "See the venues" } },
  track: { hash: "#lacak", label: { id: "Buka pelacak", en: "Open the tracker" } },
};

const starters: Text[] = [
  { id: "Budget 500 juta untuk 150 tamu, dapat apa?", en: "What does 500 million get for 150 guests?" },
  { id: "Cek 17 Juli 2027 di Uluwatu", en: "Check July 17, 2027 at Uluwatu" },
  { id: "Venue untuk 300 tamu", en: "Venues for 300 guests" },
  { id: "Bedanya tiap paket apa?", en: "How do the packages differ?" },
];

/** Tombol obrolan di pojok kanan bawah. */
export function Chat() {
  const { lang } = useLang();
  const id = lang === "id";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const state = useRef({ messages, busy, lang });
  useEffect(() => {
    state.current = { messages, busy, lang };
  });

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const ask = async (raw: string) => {
    const text = raw.trim().slice(0, 600);
    const now = state.current;
    if (!text || now.busy) return;
    const turns = [...now.messages, { role: "user" as const, text }];
    setMessages(turns);
    setDraft("");
    setBusy(true);
    let answer: Message;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang: now.lang, turns: turns.map((turn) => ({ role: turn.role, text: turn.text })) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as Answer;
      answer = { role: "assistant", text: data.text, section: data.section, card: data.card };
    } catch {
      // Server tidak terjangkau: jawabannya dihitung langsung di browser.
      answer = { role: "assistant", ...localAnswer(turns, now.lang) };
    }
    setMessages([...turns, answer]);
    setBusy(false);
  };

  useEffect(
    () =>
      listen("ask", (question) => {
        setOpen(true);
        if (question) void ask(question);
      }),
    // Fungsi ask membaca keadaan terbaru lewat ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const follow = (card: Card) => {
    if (card.kind === "budget") send("budget", card.input);
    else if (card.kind === "date") send("date", { date: card.date, venue: card.venue, paket: card.paket });
    else if (card.kind === "track") send("code", card.code);
    setOpen(false);
    goTo(cardAction[card.kind].hash);
  };

  return (
    <div className={`chat${open ? " chat-open" : ""}`}>
      {open ? (
        <div className="chat-panel" role="dialog" aria-label={id ? `Tanya ${site.assistant}` : `Ask ${site.assistant}`}>
          <header>
            <span className="chat-avatar" aria-hidden="true">
              {site.assistant[0]}
            </span>
            <div>
              <b>{site.assistant}</b>
              <small>{id ? `Asisten ${site.name} · menjawab dari data di halaman ini` : `${site.name} assistant · answers from the data on this page`}</small>
            </div>
            <button type="button" aria-label={id ? "Tutup obrolan" : "Close chat"} onClick={() => setOpen(false)}>
              <Icon name="close" size={18} />
            </button>
          </header>
          <div className="chat-log" ref={logRef} aria-live="polite">
            <div className="bubble bubble-bot">
              <p>
                {id
                  ? `Halo, saya ${site.assistant}. Sebutkan jumlah tamu dan venuenya untuk perkiraan biaya, tulis sebuah tanggal untuk dicek, atau tanyakan apa saja soal paket dan persiapan.`
                  : `Hello, I am ${site.assistant}. Give me a guest count and a venue for an estimate, type a date to check it, or ask anything about packages and planning.`}
              </p>
            </div>
            {messages.length === 0 ? (
              <div className="chat-starters">
                {starters.map((starter) => (
                  <button key={starter.id} type="button" onClick={() => ask(starter[lang])}>
                    {starter[lang]}
                  </button>
                ))}
              </div>
            ) : null}
            {messages.map((message, index) => (
              <div key={index} className={`bubble bubble-${message.role === "user" ? "user" : "bot"}`}>
                {message.text.split("\n").map((line, lineIndex) => (
                  <p key={lineIndex}>{line}</p>
                ))}
                {message.card ? (
                  <div className="chat-card">
                    <small>{message.card.title}</small>
                    <strong>{message.card.headline}</strong>
                    <ul>
                      {message.card.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    <button type="button" className="btn btn-small" onClick={() => follow(message.card!)}>
                      {cardAction[message.card.kind].label[lang]}
                    </button>
                  </div>
                ) : message.section && message.role === "assistant" ? (
                  <button
                    type="button"
                    className="chat-link"
                    onClick={() => {
                      setOpen(false);
                      goTo(sectionHash[message.section!]);
                    }}
                  >
                    {sectionNames[message.section][lang]} →
                  </button>
                ) : null}
              </div>
            ))}
            {busy ? (
              <div className="bubble bubble-bot bubble-wait" aria-label={id ? "Sedang mengetik" : "Typing"}>
                <i />
                <i />
                <i />
              </div>
            ) : null}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void ask(draft);
            }}
          >
            <input ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={600} placeholder={id ? "Tulis pertanyaan" : "Type a question"} aria-label={id ? "Pertanyaan" : "Question"} enterKeyHint="send" />
            <button type="submit" disabled={busy || !draft.trim()} aria-label={id ? "Kirim" : "Send"}>
              <Icon name="arrow" size={18} />
            </button>
          </form>
        </div>
      ) : null}
      <button
        type="button"
        className="chat-toggle"
        aria-expanded={open}
        aria-label={open ? (id ? "Tutup obrolan" : "Close chat") : id ? `Tanya ${site.assistant}` : `Ask ${site.assistant}`}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="chat" size={20} />
        <span>{open ? (id ? "Tutup" : "Close") : id ? `Tanya ${site.assistant}` : `Ask ${site.assistant}`}</span>
      </button>
    </div>
  );
}
