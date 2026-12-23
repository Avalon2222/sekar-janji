/** Membuat berkas kalender (.ics) sederhana dan mengunduhnya. */

export type CalendarEvent = {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  /** Acara sehari penuh: YYYY-MM-DD. */
  day?: string;
  /** Acara berjam: waktu UTC dalam milidetik, dan lamanya dalam menit. */
  startUtc?: number;
  minutes?: number;
};

const escapeText = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
const compact = (iso: string) => iso.replace(/-/g, "");
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Baris panjang dilipat di 74 karakter sesuai aturan iCalendar. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  parts.push(rest);
  return parts.join("\r\n");
}

export function buildCalendar(events: CalendarEvent[], now: number): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sekar Janji//Rencana//ID", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const event of events) {
    lines.push("BEGIN:VEVENT", `UID:${event.uid}`, `DTSTAMP:${stamp(now)}`);
    if (event.day) {
      const next = new Date(Date.parse(`${event.day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
      lines.push(`DTSTART;VALUE=DATE:${compact(event.day)}`, `DTEND;VALUE=DATE:${compact(next)}`);
    } else if (event.startUtc !== undefined) {
      lines.push(`DTSTART:${stamp(event.startUtc)}`, `DTEND:${stamp(event.startUtc + (event.minutes ?? 60) * 60_000)}`);
    }
    lines.push(`SUMMARY:${escapeText(event.title)}`);
    if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

export function downloadCalendar(name: string, events: CalendarEvent[]): void {
  const blob = new Blob([buildCalendar(events, Date.now())], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
