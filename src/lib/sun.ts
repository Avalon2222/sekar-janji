/**
 * Waktu matahari terbit dan terbenam dari lintang, bujur, dan tanggal (rumus NOAA).
 * Dipakai untuk menyarankan jam akad supaya janji diucapkan saat cahaya paling bagus.
 */

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (value: number) => (value * 180) / Math.PI;

export type SunTimes = {
  /** Semua dalam menit sejak tengah malam, waktu setempat. */
  sunrise: number;
  sunset: number;
  /** Awal cahaya keemasan sore: matahari 6 derajat di atas cakrawala. */
  golden: number;
  /** Akhir cahaya senja: matahari 6 derajat di bawah cakrawala. */
  dusk: number;
};

export function dayOfYear(year: number, month: number, day: number): number {
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 86_400_000);
}

export function sunTimes(iso: string, lat: number, lon: number, utc: number): SunTimes {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const gamma = ((2 * Math.PI) / (leap ? 366 : 365)) * (dayOfYear(year, month, day) - 1);
  const eqTime =
    229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);
  /** Sudut jam saat matahari berada di zenit tertentu, dalam derajat. */
  const hourAngle = (zenith: number) => {
    const value = Math.cos(rad(zenith)) / (Math.cos(rad(lat)) * Math.cos(decl)) - Math.tan(rad(lat)) * Math.tan(decl);
    return deg(Math.acos(Math.min(1, Math.max(-1, value))));
  };
  const local = (angle: number, evening: boolean) => 720 - 4 * (lon + (evening ? -angle : angle)) - eqTime + utc * 60;
  return {
    sunrise: local(hourAngle(90.833), false),
    sunset: local(hourAngle(90.833), true),
    golden: local(hourAngle(84), true),
    dusk: local(hourAngle(96), true),
  };
}

/**
 * Susunan sore yang disarankan: janji diucapkan 35 menit sebelum matahari terbenam,
 * supaya foto pasangan jatuh tepat di cahaya keemasan.
 */
export function afternoonPlan(times: SunTimes): { guests: number; ceremony: number; vows: number; portraits: number; dinner: number } {
  const five = (value: number) => Math.round(value / 5) * 5;
  const vows = five(times.sunset - 35);
  return { guests: vows - 60, ceremony: vows - 25, vows, portraits: five(times.sunset - 15), dinner: five(times.dusk + 30) };
}
