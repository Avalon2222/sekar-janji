import { todayIso } from "../dates.ts";
import type { Lang } from "../types.ts";
import { cardText, engineAnswer, isUnknown, localAnswer, outsideAnswer, sections, topicAnswer } from "./engine.ts";
import type { Answer, Turn } from "./engine.ts";
import { facts, systemPrompt } from "./knowledge.ts";
import { amountsIn } from "./read.ts";

const API_URL = process.env.CHAT_API_URL || "https://api.groq.com/openai/v1/chat/completions";

/** Dicoba berurutan. Kuota dihitung per model, jadi tiap model menambah kapasitas. */
const MODELS: { id: string; extra: Record<string, unknown> }[] = [
  { id: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { id: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" } },
  { id: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" } },
];

const DEADLINE_MS = 20_000;
const PER_CALL_MS = 11_000;

const replySchema = {
  type: "object",
  additionalProperties: false,
  required: ["on_topic", "reply", "section"],
  properties: {
    on_topic: { type: "boolean" },
    reply: { type: "string" },
    section: { type: "string", enum: ["", ...sections] },
  },
} as const;

const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * 0.011;

/** Rapikan gaya tulis model: tanpa markdown, ribuan dengan titik atau koma, tanda hubung biasa. */
function tidy(raw: string, lang: Lang): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\\n/g, "\n")
    .replace(/\*\*|^#+\s*/gm, "")
    .replace(/[\u2010\u2011]/g, "-")
    .replace(/(\d)\s*[\u2013\u2014]\s*(\d)/g, "$1-$2")
    .replace(/\s*[\u2013\u2014]\s*/g, ", ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, lang === "id" ? "$1." : "$1,")
    .replace(/(\d)[ \u00a0\u202f]+%/g, "$1%")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, 900);
}

const AMOUNT = /(?:rp\.?\s*)?(?:\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:miliar|milyar|billion|bn|juta|jt|million|mio|m\b|ribu|rb|k\b|thousand)(?![a-z])|rp\.?\s*(?:\d{1,3}(?:[.,]\d{3})+|\d+)/gi;

/** Angka selain nominal rupiah (jumlah tamu, hari, persen, jam), tanpa pemisah. Angka di bawah 10 diabaikan. */
export function figuresIn(text: string): string[] {
  return [...text.replace(AMOUNT, " ").matchAll(/\d+(?:[.,:]\d+)*/g)].map((match) => match[0].replace(/[.,:]/g, "")).filter((digits) => Number(digits) >= 10);
}

const promisesCard = /kartu|rincian (di bawah|berikut)|card|breakdown below/i;
/** Apa saja yang masuk ke perkiraan dijelaskan kartu dan kalkulator; versi model bisa keliru. */
const explainsTotal = /termasuk|include|all[- ]in|sudah semua/i;
const guarantees = /pasti (tersedia|kosong|cerah|bisa|dapat|aman)|dijamin|guarantee|definitely (available|free|sunny)|(tidak|tak|nggak) akan hujan|won't rain|100%/i;
/** Ketersediaan tanggal hanya diketahui mesin. */
const monthName = "(jan|feb|peb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|nop|des|dec)[a-z]*";
const claimsDate = new RegExp(
  [
    "tanggal (itu|tersebut|kalian|anda) (masih |sudah )?(kosong|tersedia|penuh|bisa)",
    `(tanggal|\\d{1,2} ${monthName})[^.!?\\n]{0,40}\\b(masih|sudah|udah|belum|tidak|nggak)\\s+(kosong|tersedia|penuh|terisi)`,
    `(\\bdate\\b|that day|${monthName} \\d{1,2}|\\d{1,2} ${monthName})[^.!?\\n]{0,40}\\b(is|are|remains|still|already)\\s+(still |already |currently |fully )?(available|open|free|taken|booked)`,
  ].join("|"),
  "i",
);

/**
 * Memeriksa keluaran model. Null berarti jawabannya tidak layak tampil.
 * Kartu dan semua hitungan selalu berasal dari mesin; model hanya menulis kalimatnya.
 */
export function readModelReply(content: string, turns: Turn[], lang: Lang, today: string = todayIso()): Answer | null {
  let parsed: { on_topic?: unknown; reply?: unknown; section?: unknown };
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed.reply !== "string") return null;
  const text = tidy(parsed.reply, lang);
  if (!text) return null;

  const engine = engineAnswer(turns, lang, today);
  if (engine?.fixed) return engine;
  // Dua kunci: model menilai pesannya di luar topik, dan mesin sendiri tidak mengenalinya.
  if (parsed.on_topic === false && isUnknown(turns, lang, today)) return outsideAnswer(lang);
  const card = engine?.card;
  if (!card && promisesCard.test(text)) return null;
  if (guarantees.test(text) || claimsDate.test(text)) return null;

  const userText = turns.filter((turn) => turn.role === "user").map((turn) => turn.text).join("\n");
  const source = [facts(), userText, card ? cardText(card) : ""].join("\n");
  const known = amountsIn(source);
  if (amountsIn(text).some((amount) => !known.some((item) => near(item, amount)))) return null;
  const figures = new Set(figuresIn(source));
  if (figuresIn(text).some((digits) => !figures.has(digits))) return null;

  if (card) {
    // Kartu sudah memuat rinciannya, jadi pengantar yang panjang hanya mengulang isinya.
    if (text.length > Math.max(200, engine.text.length * 1.6)) return null;
    if (explainsTotal.test(text)) return null;
    return { text: engine.text.includes("\n") ? `${text}\n${engine.text.split("\n").slice(1).join("\n")}` : text, card, section: engine.section };
  }
  const section = sections.find((item) => item === parsed.section) ?? topicAnswer(turns.at(-1)?.text ?? "", lang).section;
  return { text, ...(section ? { section } : {}) };
}

/** Model yang kena batas kuota diistirahatkan sampai batasnya pulih. */
const restingUntil = new Map<string, number>();

/** Satu permintaan per pesan. Kalau semua model gagal, jawaban lokal yang dipakai. */
export async function answer(turns: Turn[], lang: Lang, key: string | undefined): Promise<Answer & { mode: "ai" | "quick" }> {
  const log: string[] = [];
  const today = todayIso();
  const engine = engineAnswer(turns, lang, today);
  if (engine?.fixed) {
    console.log("[chat] quick engine");
    return { mode: "quick", ...engine };
  }
  const deadline = Date.now() + DEADLINE_MS;
  const messages = [{ role: "system", content: systemPrompt(lang) }, ...turns.map((turn) => ({ role: turn.role, content: turn.text }))];
  const draft = engine ? undefined : topicAnswer(turns.at(-1)?.text ?? "", lang);
  if (draft && !isUnknown(turns, lang, today)) {
    messages.push({ role: "system", content: `RUJUKAN dari data situs untuk pesan terakhir:\n${draft.text}\nJawab dengan isi rujukan ini. Boleh diringkas dan disesuaikan dengan pertanyaannya, tetapi jangan menambah layanan, angka, atau janji yang tidak tertulis di rujukan atau FAKTA.` });
  }
  if (engine?.card) messages.push({ role: "system", content: `KARTU sudah disiapkan server dan tampil di bawah jawabanmu:\n${cardText(engine.card)}\nTulis satu atau dua kalimat pengantar saja, tanpa menjelaskan apa yang termasuk di dalam perkiraannya.` });

  for (const model of key ? MODELS : []) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;
    if ((restingUntil.get(model.id) ?? 0) > Date.now()) {
      log.push(`${model.id}=resting`);
      continue;
    }
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: model.id,
          temperature: 0.3,
          max_completion_tokens: 600,
          messages,
          response_format: { type: "json_schema", json_schema: { name: "sekar_reply", strict: true, schema: replySchema } },
          ...model.extra,
        }),
        signal: AbortSignal.timeout(Math.min(PER_CALL_MS, remaining)),
      });
      if (!response.ok) {
        log.push(`${model.id}=${response.status}`);
        if (response.status === 429) restingUntil.set(model.id, Date.now() + Math.min(60, Math.max(5, Number(response.headers.get("retry-after")) || 20)) * 1000);
        if (response.status === 401 || response.status === 403) break;
        continue;
      }
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const result = readModelReply(data.choices?.[0]?.message?.content ?? "", turns, lang, today);
      log.push(`${model.id}=${result ? "ok" : "rejected"}`);
      if (result) {
        console.log(`[chat] ai ${log.join(" ")}`);
        return { mode: "ai", ...result };
      }
    } catch (error) {
      log.push(`${model.id}=${error instanceof Error ? error.name : "error"}`);
    }
  }
  console.log(`[chat] quick ${log.join(" ")}`);
  return { mode: "quick", ...localAnswer(turns, lang, today) };
}
