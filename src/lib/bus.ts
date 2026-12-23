import type { PackageId } from "../data/packages.ts";
import type { VenueId } from "../data/venues.ts";
import type { BudgetInput } from "./budget.ts";

/** Pesan antarbagian halaman: obrolan mengisi kalkulator, kartu venue mengisi cek tanggal, dan seterusnya. */
type Events = {
  budget: Partial<BudgetInput>;
  date: { date?: string; venue?: VenueId; paket?: PackageId };
  plan: { date: string };
  code: string;
  consult: { paket?: PackageId; venue?: VenueId; date?: string; guests?: number; names?: string; note?: string };
  /** Membuka obrolan, dengan atau tanpa pertanyaan yang langsung dikirim. */
  ask: string;
};

export function send<K extends keyof Events>(name: K, detail: Events[K]): void {
  window.dispatchEvent(new CustomEvent(`sekar:${name}`, { detail }));
}

export function listen<K extends keyof Events>(name: K, handler: (detail: Events[K]) => void): () => void {
  const wrapped = (event: Event) => handler((event as CustomEvent<Events[K]>).detail);
  window.addEventListener(`sekar:${name}`, wrapped);
  return () => window.removeEventListener(`sekar:${name}`, wrapped);
}

/** Menggulung ke sebuah bagian halaman. Kepala halaman menempel di atas, jadi diberi jarak. */
export function goTo(hash: string): void {
  const node = document.querySelector<HTMLElement>(hash);
  if (!node) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 64, behavior: reduce ? "auto" : "smooth" });
  window.history.replaceState(null, "", hash);
}
