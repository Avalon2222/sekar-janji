# Sekar Janji

**Kalian cukup bilang ya.** Situs wedding planner & organizer di Bali dengan cerita yang digerakkan gulir: dari gedung studio di Jimbaran, pintunya terbuka, kamera masuk ke ruang konsultasi, calon pengantin memilih paket, lalu tiba di hari pernikahan di tebing Uluwatu tepat saat matahari turun.

**Demo:** https://sekarjanji.adfastones.com

> **Proyek konsep** rancangan [ADFA STONES](https://adfastones.com/?ref=sekar-janji). Sekar Janji adalah nama contoh. Studio, harga, venue, ketersediaan tanggal, ulasan, dan kode pelacak di dalamnya adalah data contoh untuk memperlihatkan cara kerja situsnya.

![Gedung studio di awal cerita](docs/screenshots/adegan-studio.jpg)

## Cerita lewat gulir

Bagian pembuka bukan video. Sembilan foto digabung oleh satu shader WebGL, dan posisinya sepenuhnya ditentukan oleh posisi gulir, jadi ceritanya bisa dimaju-mundurkan sesuka hati.

| Babak | Yang terjadi |
| --- | --- |
| Studio | Gedung Rumah Sekar di Jimbaran. Gulir sedikit, daun pintunya terbuka dan kamera masuk |
| Konsultasi | Ruang tunggu, pertemuan pertama, lalu empat paket yang bisa langsung diketuk |
| Venue | Tebing Uluwatu 70 meter di atas laut, kemudian altar yang sudah berdiri sehari sebelumnya |
| Janji | Pengantin di tepi laut, 35 menit sebelum matahari terbenam |
| Pesta | Jamuan panjang di bawah lampu, dan tarian pertama dengan kembang api tangan |

| Pintu terbuka | Memilih paket |
| --- | --- |
| ![Pintu studio terbuka](docs/screenshots/adegan-pintu.jpg) | ![Memilih paket](docs/screenshots/adegan-pilih-paket.jpg) |

![Janji saat matahari terbenam](docs/screenshots/adegan-janji.jpg)

Hal teknis yang dijaga:

- Tiap foto punya peta kedalaman, jadi benda dekat bergerak lebih cepat daripada latar saat kamera maju atau kursor bergeser.
- Lima cara berpindah foto: larut, sapuan, masuk ke kedalaman, bukaan melingkar, dan pintu berengsel yang benar-benar terbuka.
- Jam di cerita tidak ditulis tangan. Jam janji dan makan malam dihitung dari matahari terbenam di Uluwatu pada tanggal ceritanya.
- Layar tegak memakai potongan foto dan gerak kamera tersendiri, jadi di ponsel tidak ada foto lanskap yang dipaksa.
- Foto kecil dimuat lebih dulu, versi tajam menyusul untuk adegan yang sedang dan akan dilihat.
- Tanpa WebGL, tanpa JavaScript, atau dengan pengaturan "kurangi gerakan", bagian ini tampil sebagai deretan foto dengan teks yang sama. Ada tautan "Lewati cerita" di pojok.

## Fitur

- **Empat paket** dengan biaya jasa, jumlah pertemuan, kru di hari-H, dan tabel perbandingan.
- **Sembilan venue** dari Bali sampai Labuan Bajo, bisa disaring menurut daerah dan jumlah tamu, lengkap dengan kapasitas, sewa, dan rencana hujannya.
- **Kalkulator budget.** Geser jumlah tamu, pilih paket, venue, gaya acara, dan tambahannya. Hasilnya rincian per pos, rentang wajar, biaya per tamu, dan termin pembayaran. Pilihan tersimpan di alamat halaman, jadi hitungannya bisa dibagikan.
- **Cek tanggal.** Kalender dua tahun ke depan dengan status tiap tanggal, musim di venue itu, cukup tidaknya waktu persiapan untuk tiap paket, dan tanggal kosong terdekat kalau penuh.
- **Jam matahari terbenam.** Untuk tanggal dan venue yang dipilih, situs menghitung matahari terbenam dari koordinatnya dan menyusun jadwal sore: tamu datang, prosesi, janji, foto berdua, dan jamuan.
- **Rencana persiapan.** Tiga belas langkah dihitung mundur dari hari-H. Langkah yang tanggal idealnya sudah lewat ditarik ke hari ini, daftar centangnya tersimpan di perangkat, dan semuanya bisa disimpan ke kalender sebagai berkas `.ics`.
- **Pratinjau undangan.** Tulis dua nama, pilih tanggal dan venue, dan kartu undangannya langsung berubah, termasuk jam janjinya.
- **Lacak persiapan.** Pasangan memasukkan kode untuk melihat pekerjaan yang selesai, sedang berjalan, agenda berikutnya, dan termin yang sudah lunas. Coba `SJ-2707-014`.
- **Galeri cerita** dengan saringan dan tampilan layar penuh, serta tanya jawab.
- **Formulir konsultasi.** Memilih tanggal dan jam yang tersedia, lalu menghasilkan kode konsultasi, pesan WhatsApp yang tersusun otomatis, dan berkas kalender.
- **Asisten "Sekar".** Tulis "berapa biaya untuk 150 tamu di Uluwatu" atau "17 Juli 2027 masih kosong?" dan jawabannya datang bersama kartu yang bisa langsung dibuka di kalkulator, cek tanggal, atau pelacak.
- **Dua bahasa**, Indonesia dan Inggris. Tanpa pelacak, tanpa cookie pihak ketiga, font di-host sendiri.

| Kalkulator budget | Cek tanggal |
| --- | --- |
| ![Kalkulator budget](docs/screenshots/kalkulator-budget.jpg) | ![Cek tanggal](docs/screenshots/cek-tanggal.jpg) |

| Paket | Venue |
| --- | --- |
| ![Paket](docs/screenshots/paket.jpg) | ![Venue](docs/screenshots/venue.jpg) |

![Tampilan ponsel](docs/screenshots/versi-hp.jpg)

## Asisten yang berhitung, bukan menebak

Semua angka di jawaban asisten dihitung mesin yang sama dengan yang dipakai halaman: kalkulator budget, kalender, dan hitungan matahari. Alurnya:

1. Mesin aturan (`src/lib/chat/engine.ts`) membaca pesan, mengingat pilihan dari obrolan sebelumnya, lalu menyusun jawaban lengkap dengan kartunya.
2. Kalau `GROQ_API_KEY` tersedia, model bahasa menulis kalimat pengantarnya supaya lebih luwes. Kartu dan hitungan tidak pernah datang dari model.
3. Balasan model diperiksa (`src/lib/chat/model.ts`). Balasan yang memuat nominal atau angka di luar data, jaminan seperti "pasti cerah", atau klaim soal ketersediaan tanggal ditolak, dan kalimat dari mesin yang dipakai. Permintaan di luar urusan pernikahan, misalnya puisi atau kode program, diarahkan kembali dengan sopan.

Tanpa kunci API asisten tetap bekerja penuh. Pertanyaan "ini wedding organizer sungguhan?" selalu dijawab jujur: proyek konsep. Situs ini juga tidak menerima pembayaran.

## Mode demo dan mode resmi

Satu sakelar di `src/data/site.ts` menentukan perilaku situs:

```ts
official: false,
```

| | `official: false` (sekarang) | `official: true` |
| --- | --- | --- |
| Keterangan "Proyek konsep" | Tampil di bagian atas dan footer | Hilang |
| Tombol WhatsApp | Membuka WhatsApp tanpa nomor tujuan | Langsung ke nomor studio |
| Mesin pencari | Diminta tidak mengindeks | Boleh mengindeks |

## Data

Semua isi halaman tinggal di `src/data/` dan mudah diganti:

| Berkas | Isi |
| --- | --- |
| `site.ts` | Nama, alamat, kontak, dan sakelar demo |
| `packages.ts` | Empat paket: biaya jasa, batas tamu, waktu persiapan, isi, dan tabel perbandingan |
| `venues.ts` | Sembilan venue: kapasitas, sewa, koordinat, zona waktu, dan bulan hujan |
| `story.ts` | Teks tiap adegan cerita |
| `content.ts` | Galeri, ulasan contoh, dan tanya jawab |

Hitungan ada di `src/lib/`: `budget.ts` (perkiraan biaya), `dates.ts` (kalender), `sun.ts` (matahari terbenam), `plan.ts` (langkah persiapan), dan `tracker.ts` (pelacak).

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Perintah lain:

```bash
npm test           # tes budget, kalender, matahari terbenam, rencana, pelacak, alur cerita, dan asisten
npm run typecheck
npm run build
```

Variabel lingkungan bersifat opsional. Untuk menyalakan model bahasa di asisten, salin `.env.example` menjadi `.env.local`, lalu isi `GROQ_API_KEY` dengan kunci dari [console.groq.com](https://console.groq.com/keys). Di Vercel, tambahkan variabel yang sama di pengaturan proyek lalu deploy ulang.

## Struktur

```
src/app          halaman dan rute /api/chat
src/components   komponen antarmuka
src/data         paket, venue, teks cerita, dan isi halaman
src/film         cerita gulir: alur waktu, daftar foto, shader
src/lib          budget, kalender, matahari, rencana, pelacak, asisten
scripts          pengolah foto
tests            tes dengan node:test
```

## Foto

Foto berasal dari [Unsplash](https://unsplash.com) dan dipakai sesuai [Lisensi Unsplash](https://unsplash.com/license). Daftar ID tiap foto ada di `scripts/olah-foto.py`, yang juga memotong dan mengecilkannya menjadi berkas WebP. Gambar gedung studio Rumah Sekar adalah render ilustrasi untuk proyek konsep ini. Semua foto dipakai sebagai ilustrasi dan tidak menggambarkan pasangan, studio, atau acara sungguhan.

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).

## 🇬🇧 In English

**All you have to say is yes.** A wedding planner & organizer site set in Bali, built around a scroll-driven story: from the studio house in Jimbaran, the door opens, the camera walks into the consultation room, the couple picks a package, and it ends on the wedding day on an Uluwatu cliff, right as the sun goes down.

**Demo:** https://sekarjanji.adfastones.com/?lang=en

> A **concept project** by [ADFA STONES](https://adfastones.com/?ref=sekar-janji). Sekar Janji is a sample name. The studio, prices, venues, date availability, reviews, and tracking codes are sample data that show how the site works.

What is inside:

- **Scroll-driven story.** Not a video: nine photos composed by one WebGL shader with depth maps, driven entirely by scroll position. A hinged door really opens between the studio front and the lounge. Phones get their own crops and camera moves. Falls back to a plain list of stills without WebGL, without JavaScript, or with reduced motion.
- **Four packages** with a comparison table, and **nine venues** from Bali to Labuan Bajo, filtered by region and guest count.
- **Budget calculator** with a line-by-line breakdown, a fair range, cost per guest, and the payment schedule. Choices live in the URL, so an estimate can be shared.
- **Date checker** with a two-year calendar, season, lead time per package, and the nearest open dates.
- **Sunset times** computed from the venue's coordinates for the chosen date, turned into an afternoon schedule with vows 35 minutes before sunset.
- **Planning timeline** of thirteen steps counted back from the day, with a saved checklist and an `.ics` export.
- **Invitation preview**, a **progress tracker** by code (try `SJ-2707-014`), a **stories gallery**, and a **consultation form** that produces a booking code, a ready-made WhatsApp message, and a calendar file.
- **"Sekar", an assistant that calculates.** A rule engine reads the message and builds the answer with cards. With a `GROQ_API_KEY`, a language model only writes the opening sentence, and any reply containing amounts or figures outside the data, guarantees, or claims about date availability is rejected. Requests that have nothing to do with weddings are politely turned back.
- **Bilingual** (Indonesian and English), no trackers, self-hosted fonts.

Run it with `npm install` and `npm run dev` (Node.js 22+). Tests: `npm test`.

Photos are from [Unsplash](https://unsplash.com) under the [Unsplash License](https://unsplash.com/license); the photo IDs are listed in `scripts/olah-foto.py`. The studio exterior is an illustration made for this concept. Code is released under the [MIT](LICENSE) license.
