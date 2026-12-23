"use client";

import { promises } from "@/data/content";
import { site } from "@/data/site";
import { useLang } from "./LangProvider";
import { Tidy } from "./Tidy";

/** Perkenalan singkat: siapa Sekar Janji, angka ringkas, dan empat cara kerja yang dipegang. */
export function Intro() {
  const { t, lang } = useLang();
  const id = lang === "id";
  const stats = [
    { value: String(site.stats.weddings), label: id ? `pernikahan sejak ${site.since}` : `weddings since ${site.since}` },
    { value: String(site.stats.provinces), label: id ? "provinsi, dari Bali sampai NTT" : "provinces, from Bali to East Nusa Tenggara" },
    { value: String(site.stats.vendors), label: id ? "vendor kurasi" : "curated vendors" },
    { value: lang === "id" ? String(site.stats.rating).replace(".", ",") : String(site.stats.rating), label: id ? "nilai rata-rata dari pasangan" : "average rating from couples" },
  ];
  return (
    <section className="section intro" id="tentang">
      <div className="wrap intro-grid">
        <div className="intro-text">
          <p className="label" data-reveal>
            {site.house} · Jimbaran, Bali
          </p>
          <h2 className="display" data-reveal>
            {id ? "Hari besar kalian, " : "Your big day, "}
            <em className="own-line">
              <Tidy text={id ? "tanpa hari-hari yang berat." : "without the heavy days before it."} />
            </em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Kami tim kecil yang sudah dua belas tahun mengurus pernikahan di Bali dan sekitarnya. Satu perencana memegang cerita kalian dari pertemuan pertama, lalu dua tim lapangan memastikan hari-H berjalan menit demi menit."
              : "We are a small team that has spent twelve years running weddings in Bali and beyond. One planner holds your story from the first meeting, and two field teams keep the day running minute by minute."}
          </p>
          <dl className="intro-stats" data-reveal>
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="num">{stat.value}</dt>
                <dd>{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="intro-photos" data-reveal>
          <img className="intro-photo-a" src="/foto/studio-lounge.webp" alt={id ? "Ruang tunggu Rumah Sekar dengan sofa dan lampu rotan" : "The Rumah Sekar lounge with sofas and rattan lamps"} loading="lazy" decoding="async" width={1600} height={1067} />
          <img className="intro-photo-b" src="/foto/cerita-cincin.webp" alt={id ? "Sepasang cincin di atas undangan" : "A pair of rings on an invitation"} loading="lazy" decoding="async" width={1600} height={1067} />
          <p className="intro-sign script" aria-hidden="true">
            Sekar Janji
          </p>
        </div>
      </div>
      <ol className="wrap intro-promises">
        {promises.map((item, index) => (
          <li key={item.title.id} data-reveal style={{ ["--d" as string]: `${index * 0.08}s` }}>
            <span className="num">0{index + 1}</span>
            <h3>{t(item.title)}</h3>
            <p>{t(item.body)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
