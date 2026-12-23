/**
 * Lebar tiap foto galeri, dalam jumlah kolom, supaya setiap baris terisi penuh berapa pun jumlah fotonya.
 * `wide` untuk layar lebar (empat kolom), `narrow` untuk HP (dua kolom).
 */
export function gallerySpans(count: number): { wide: number[]; narrow: number[] } {
  const wide: number[] = [];
  const narrow: number[] = [];
  if (count <= 0) return { wide, narrow };

  // Layar lebar: tiap baris berisi tiga foto (satu lebar, dua biasa) dan foto lebarnya bergeser.
  // Sisa satu atau dua foto dijadikan baris berisi dua foto lebar.
  const rest = count % 3;
  const pairs = rest === 1 ? Math.min(4, count) : rest === 2 ? 2 : 0;
  const rows = (count - pairs) / 3;
  for (let row = 0; row < rows; row += 1) {
    for (let slot = 0; slot < 3; slot += 1) wide.push(slot === row % 3 ? 2 : 1);
  }
  for (let index = 0; index < pairs; index += 1) wide.push(count === 1 ? 4 : 2);

  // HP: satu foto lebar lalu dua foto berdampingan. Sisa dua foto di akhir tetap berdampingan.
  for (let index = 0; index < count; index += 1) narrow.push(index % 3 === 0 ? 2 : 1);
  if (rest === 2) narrow[count - 2] = 1;

  return { wide, narrow };
}
