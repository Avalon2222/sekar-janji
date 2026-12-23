"""Mengolah foto sumber menjadi berkas WebP yang dipakai situs.

Pemakaian:
    python3 scripts/olah-foto.py <folder-sumber> [model-kedalaman.onnx]

Folder sumber berisi berkas `<id>.jpg` dari Unsplash, misalnya
`https://images.unsplash.com/photo-<id>?w=3200&q=85&fm=jpg`, ditambah dua foto
gedung studio (`studio-wide.png` dan `studio-tall.png`).

Hasil:
    public/film/<adegan>-<lebar|tegak>.webp     foto adegan scroll
    public/film/<adegan>-<lebar|tegak>-d.webp   peta kedalaman (terang = dekat)
    public/foto/<kunci>.webp                    foto untuk bagian halaman

Peta kedalaman hanya dibuat kalau model Depth Anything V2 (ONNX) diberikan.
"""

import os
import sys

from PIL import Image, ImageFilter

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILM = os.path.join(AKAR, "public", "film")
FOTO = os.path.join(AKAR, "public", "foto")

# adegan -> (sumber lebar, potongan lebar, sumber tegak, potongan tegak)
# Potongan ditulis sebagai pecahan foto: (kiri, atas, kanan, bawah).
ADEGAN = {
    "studio": ("studio-wide", (0, 0, 1, 1), "studio-tall", (0, 0, 1, 1)),
    "ruang": ("1760067538299-3f58e7a99fc5", (0, 0, 1, 1), "1760067537956-a206c6181f56", (0.2, 0, 0.729, 1)),
    "temu": ("1714647212104-996bbbb6adca", (0, 0, 1, 1), "1714647212104-996bbbb6adca", (0.04, 0, 0.84, 1)),
    "pilih": ("1714647212067-2fd0fa63ccf4", (0, 0, 1, 1), "1714647212067-2fd0fa63ccf4", (0.47, 0, 0.805, 1)),
    "tebing": ("1598751240191-fbe4a9a30e02", (0, 0, 1, 1), "1598751240191-fbe4a9a30e02", (0.57, 0, 0.9675, 1)),
    "altar": ("1575573334553-4d5633270377", (0, 0, 1, 1), "1575573334553-4d5633270377", (0.42, 0, 0.8175, 1)),
    "janji": ("1693576588167-2e7148490dc5", (0, 0, 1, 1), "1693576588167-2e7148490dc5", (0.2, 0, 0.5975, 1)),
    "jamuan": ("1795492340379-78a296cafdc1", (0, 0, 1, 1), "1795492340379-78a296cafdc1", (0.33, 0, 0.7275, 1)),
    "pesta": ("1769230375941-55a7f556d7f1", (0, 0, 1, 1), "1769230375941-55a7f556d7f1", (0.33, 0, 0.7275, 1)),
}

# kunci berkas -> (id foto Unsplash, lebar hasil)
BAGIAN = {
    # Venue
    "venue-uluwatu": ("1591624197700-6fc997314981", 1400),
    "venue-ubud": ("1584365280669-74efeef30305", 1400),
    "venue-jimbaran": ("1739193329587-45701bf51215", 1400),
    "venue-sanur": ("1654738763907-d51e38d5ebac", 1400),
    "venue-bedugul": ("1711609110590-5ad5c4599e56", 1400),
    "venue-borobudur": ("1620549146396-9024d914cd99", 1400),
    "venue-prambanan": ("1578469550956-0e16b69c6a3d", 1400),
    "venue-labuan-bajo": ("1736523076168-fdda4640f1d8", 1400),
    "venue-jakarta": ("1716486149462-f88d81ade29e", 1400),
    # Paket
    "paket-intim": ("1561834637-5ab8857d190d", 1400),
    "paket-klasik": ("1738225734899-30852be7e396", 1400),
    "paket-destinasi": ("1772127822552-ce9ef537bdcf", 1400),
    "paket-harih": ("1712560631952-cb35d4a3872a", 1400),
    # Cerita
    "cerita-taman": ("1541700513212-79f419c0221d", 1600),
    "cerita-bali": ("1525272149490-82288cb110a0", 1400),
    "cerita-sunda": ("1683965585041-5565a65f4c61", 1400),
    "cerita-doa": ("1671517477698-fafce6ec9c02", 1400),
    "cerita-karang": ("1693576587780-31fa6109191a", 1400),
    "cerita-lorong": ("1761959734157-8353b524a180", 1400),
    "cerita-cincin": ("1515934751635-c81c6bc9a2d8", 1400),
    "cerita-undangan": ("1758825178518-ca48833a6c57", 1400),
    "cerita-lampu": ("1574482211311-45a2169db57c", 1400),
    "cerita-kembang-api": ("1473652502225-6b6af0664e32", 1400),
    "cerita-sah": ("1552740264-d11f774415f0", 1400),
    "cerita-sawah": ("1649390018348-60c01e6f0687", 1400),
    "cerita-meja": ("1758810743394-61938624798b", 1400),
    # Studio
    "studio-lounge": ("1668277156357-3e174dff9f1a", 1400),
    "studio-temu": ("1680204438725-9a098e57f970", 1400),
}


def buka(folder, kunci):
    for nama in (f"{kunci}.png", f"{kunci}.jpg", f"{kunci}-3200.jpg", f"{kunci}-1800.jpg"):
        jalur = os.path.join(folder, nama)
        if os.path.exists(jalur):
            return Image.open(jalur).convert("RGB")
    raise FileNotFoundError(kunci)


def potong(gambar, kotak):
    lebar, tinggi = gambar.size
    return gambar.crop((round(kotak[0] * lebar), round(kotak[1] * tinggi), round(kotak[2] * lebar), round(kotak[3] * tinggi)))


def muat(gambar, lebar_maks, tinggi_maks):
    skala = min(1.0, lebar_maks / gambar.width, tinggi_maks / gambar.height)
    if skala < 1:
        gambar = gambar.resize((round(gambar.width * skala), round(gambar.height * skala)), Image.LANCZOS)
    return gambar


def kedalaman(sesi, gambar):
    import numpy as np

    sisi = 518
    skala = sisi / min(gambar.size)
    lebar = max(14, round(gambar.width * skala / 14) * 14)
    tinggi = max(14, round(gambar.height * skala / 14) * 14)
    kecil = np.asarray(gambar.resize((lebar, tinggi), Image.BICUBIC), dtype=np.float32) / 255.0
    kecil = (kecil - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
    hasil = sesi.run(None, {sesi.get_inputs()[0].name: kecil.transpose(2, 0, 1)[None].astype(np.float32)})[0]
    peta = np.squeeze(hasil)
    rendah, tinggi_p = np.percentile(peta, 1), np.percentile(peta, 99)
    peta = np.clip((peta - rendah) / max(1e-6, tinggi_p - rendah), 0, 1)
    citra = Image.fromarray((peta * 255 + 0.5).astype(np.uint8), "L")
    panjang = 640
    rasio = panjang / max(gambar.size)
    citra = citra.resize((round(gambar.width * rasio), round(gambar.height * rasio)), Image.BICUBIC)
    return citra.filter(ImageFilter.GaussianBlur(2.2))


def utama():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    folder = sys.argv[1]
    sesi = None
    if len(sys.argv) > 2:
        import onnxruntime

        sesi = onnxruntime.InferenceSession(sys.argv[2], providers=["CPUExecutionProvider"])
    os.makedirs(FILM, exist_ok=True)
    os.makedirs(FOTO, exist_ok=True)

    hanya = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
    for adegan, (sumber_lebar, kotak_lebar, sumber_tegak, kotak_tegak) in ADEGAN.items():
        if hanya and adegan not in hanya:
            continue
        for bentuk, sumber, kotak, batas in (("lebar", sumber_lebar, kotak_lebar, (2400, 1600)), ("tegak", sumber_tegak, kotak_tegak, (2200, 2256))):
            gambar = muat(potong(buka(folder, sumber), kotak), *batas)
            gambar.save(os.path.join(FILM, f"{adegan}-{bentuk}.webp"), "WEBP", quality=82, method=6)
            if sesi:
                kedalaman(sesi, gambar).save(os.path.join(FILM, f"{adegan}-{bentuk}-d.webp"), "WEBP", quality=80, method=6)
            print(adegan, bentuk, gambar.size)
        # Foto kecil untuk tampilan pertama dan mode tanpa gerak.
        diam = muat(potong(buka(folder, sumber_lebar), kotak_lebar), 1200, 1200)
        diam.save(os.path.join(FILM, f"{adegan}-kecil.webp"), "WEBP", quality=74, method=6)

    if hanya:
        return
    for kunci, (sumber, lebar) in BAGIAN.items():
        gambar = muat(buka(folder, sumber), lebar, lebar)
        gambar.save(os.path.join(FOTO, f"{kunci}.webp"), "WEBP", quality=78, method=6)
        print(kunci, gambar.size)


if __name__ == "__main__":
    utama()
