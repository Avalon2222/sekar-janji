"use client";

import { faqs } from "@/data/content";
import { site } from "@/data/site";
import { send } from "@/lib/bus";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";

export function Faq() {
  const { t, lang } = useLang();
  const id = lang === "id";
  return (
    <section className="section section--tint faq" id="tanya">
      <div className="wrap faq-grid">
        <div className="faq-side">
          <p className="label" data-reveal>
            {id ? "Tanya jawab" : "FAQ"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Yang paling sering " : "What couples "}
            <em>{id ? "ditanyakan." : "ask most."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id ? `Belum ketemu jawabannya? ${site.assistant}, asisten kami, bisa menghitung perkiraan biaya dan mengecek tanggal langsung di obrolan.` : `Not finding your answer? ${site.assistant}, our assistant, can estimate costs and check dates right in the chat.`}
          </p>
          <button type="button" className="btn btn-line" data-reveal onClick={() => send("ask", "")}>
            <Icon name="chat" size={16} />
            {id ? `Tanya ${site.assistant}` : `Ask ${site.assistant}`}
          </button>
        </div>
        <div className="faq-list">
          {faqs.map((item) => (
            <details key={item.q.id} data-reveal>
              <summary>
                <span>{t(item.q)}</span>
                <Icon name="plus" size={18} />
              </summary>
              <p>{t(item.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
