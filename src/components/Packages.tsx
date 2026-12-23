"use client";

import { compareRows, feeSchedule, packages } from "@/data/packages";
import { goTo, send } from "@/lib/bus";
import { rupiah } from "@/lib/format";
import { Icon } from "./Icon";
import { useLang } from "./LangProvider";
import { Tidy } from "./Tidy";

/** Empat paket jasa dan tabel perbandingannya. */
export function Packages() {
  const { t, lang } = useLang();
  const id = lang === "id";
  return (
    <section className="section section--tint packages" id="paket">
      <div className="wrap">
        <header className="section-head section-head--split">
          <p className="label" data-reveal>
            {id ? "Paket" : "Packages"}
          </p>
          <h2 className="display" data-reveal>
            {id ? "Empat cara kami " : "Four ways we can "}
            <em>{id ? "menemani." : "walk with you."}</em>
          </h2>
          <p className="lede" data-reveal>
            {id
              ? "Harga di bawah adalah biaya jasa perencanaan dan koordinasi. Venue dan vendor dibayar langsung ke mereka, dan setiap penawarannya kalian lihat sendiri."
              : "The prices below are our planning and coordination fee. Venue and vendors are paid to them directly, and you see every quote yourself."}
          </p>
        </header>

        <ul className="pack-grid">
          {packages.map((item, index) => (
            <li key={item.id} id={`paket-${item.id}`} className={`pack${item.id === "klasik" ? " pack--main" : ""}`} data-reveal style={{ ["--d" as string]: `${index * 0.07}s` }}>
              <div className="pack-photo">
                <img src={`/foto/${item.photo}.webp`} alt="" loading="lazy" decoding="async" width={1600} height={1067} />
                {item.id === "klasik" ? <span className="pack-flag">{id ? "Paling sering dipilih" : "Most chosen"}</span> : null}
              </div>
              <div className="pack-body">
                <h3>
                  <Tidy text={t(item.name)} />
                </h3>
                <p className="pack-tag">{t(item.tagline)}</p>
                <p className="pack-fee">
                  <small>{id ? "Biaya jasa" : "Service fee"}</small>
                  <b className="num">{rupiah(item.fee, lang)}</b>
                </p>
                <ul className="pack-meta">
                  <li>
                    <Icon name="people" size={17} />
                    {id ? `Sampai ${item.maxGuests} tamu` : `Up to ${item.maxGuests} guests`}
                  </li>
                  <li>
                    <Icon name="calendar" size={17} />
                    {id ? `${item.meetings} pertemuan` : `${item.meetings} meetings`}
                  </li>
                  <li>
                    <Icon name="ring" size={17} />
                    {id ? `${item.crew} kru di hari-H` : `Crew of ${item.crew} on the day`}
                  </li>
                </ul>
                <p className="pack-for">{t(item.forWhom)}</p>
                <ul className="pack-list">
                  {item.includes.map((line) => (
                    <li key={line.id}>
                      <Icon name="check" size={16} />
                      <span>
                        <Tidy text={t(line)} />
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pack-actions">
                  <button
                    type="button"
                    className={`btn btn-small${item.id === "klasik" ? "" : " btn-line"}`}
                    onClick={() => {
                      send("budget", { paket: item.id });
                      goTo("#budget");
                    }}
                  >
                    {id ? "Hitung dengan paket ini" : "Estimate with this"}
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      send("consult", { paket: item.id });
                      goTo("#konsultasi");
                    }}
                  >
                    {id ? "Konsultasi" : "Consult"}
                    <Icon name="arrow" size={14} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <details className="pack-compare" data-reveal>
          <summary>
            <span>{id ? "Bandingkan isi tiap paket" : "Compare what each package covers"}</span>
            <Icon name="plus" size={18} />
          </summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">{id ? "Yang kami kerjakan" : "What we do"}</th>
                  {packages.map((item) => (
                    <th key={item.id} scope="col">
                      {t(item.short)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compareRows.map((row) => (
                  <tr key={row.label.id}>
                    <th scope="row">{t(row.label)}</th>
                    {packages.map((item) => {
                      const value = row.values[item.id];
                      return (
                        <td key={item.id}>
                          {typeof value === "boolean" ? (
                            value ? (
                              <span className="yes" role="img" aria-label={id ? "Termasuk" : "Included"}>
                                <Icon name="check" size={18} />
                              </span>
                            ) : (
                              <span className="no" role="img" aria-label={id ? "Tidak termasuk" : "Not included"}>
                                <Icon name="minus" size={18} />
                              </span>
                            )
                          ) : (
                            t(value)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        <p className="pack-note" data-reveal>
          {id ? "Pembayaran biaya jasa: " : "Service fee payments: "}
          {feeSchedule.map((part, index) => (
            <span key={part.share}>
              <b className="num">{part.share}%</b> {t(part.when).toLowerCase()}
              {index < feeSchedule.length - 1 ? " · " : "."}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
