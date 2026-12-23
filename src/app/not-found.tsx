import type { Metadata } from "next";
import { Mark } from "@/components/Chrome";
import { site } from "@/data/site";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

/** Halaman untuk alamat yang tidak ada. Sengaja ringkas dan dua bahasa sekaligus. */
export default function NotFound() {
  return (
    <main className="lost" id="tentang">
      <a className="lost-brand" href="/" aria-label={site.name}>
        <Mark />
        <span>
          Sekar <i>Janji</i>
        </span>
      </a>
      <p className="label">404</p>
      <h1 className="display">
        Halaman ini tidak ada <em>di susunan acara.</em>
      </h1>
      <p className="lede">Alamatnya mungkin salah ketik atau sudah dipindahkan. Ceritanya tetap dimulai dari pintu yang sama.</p>
      <p className="lost-en" lang="en">
        This page is not on the run of show. The story still starts at the same door.
      </p>
      <a className="btn" href="/">
        Kembali ke beranda
      </a>
    </main>
  );
}
