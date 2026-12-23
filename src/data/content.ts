import type { Text } from "../lib/types.ts";

export const promises: { title: Text; body: Text }[] = [
  {
    title: { id: "Satu perencana, dari awal sampai akhir", en: "One planner, start to finish" },
    body: { id: "Orang yang kalian temui di pertemuan pertama adalah orang yang memegang susunan acara di hari-H.", en: "The person you meet at the first meeting is the one holding the run of show on the day." },
  },
  {
    title: { id: "Anggaran terbuka", en: "An open budget" },
    body: { id: "Setiap penawaran vendor kalian lihat sendiri. Kami tidak mengambil komisi dari vendor mana pun.", en: "You see every vendor quote yourself. We take no commission from any vendor." },
  },
  {
    title: { id: "Rencana hujan selalu ada", en: "There is always a rain plan" },
    body: { id: "Setiap acara luar ruang punya denah kedua yang sudah disetujui, lengkap dengan batas waktu memutuskannya.", en: "Every outdoor event has an approved second layout, with a deadline for making the call." },
  },
  {
    title: { id: "Bebas membawa vendor sendiri", en: "Bring your own vendors" },
    body: { id: "Punya perias atau fotografer langganan? Silakan. Kami menyatukan semuanya dalam satu jadwal.", en: "Have a favourite makeup artist or photographer? Go ahead. We put everyone on one schedule." },
  },
];

export type StoryKind = "adat" | "tepi-laut" | "detail";

export const galleryKinds: Record<StoryKind, Text> = {
  adat: { id: "Adat", en: "Traditional" },
  "tepi-laut": { id: "Tepi laut", en: "By the sea" },
  detail: { id: "Detail", en: "Details" },
};

/** Galeri. Fotonya foto ilustrasi dari Unsplash, bukan klien sungguhan. */
export const gallery: { photo: string; kind: StoryKind; title: Text; place: Text }[] = [
  { photo: "cerita-taman", kind: "adat", title: { id: "Beskap dan kebaya di taman tropis", en: "Beskap and kebaya in a tropical garden" }, place: { id: "Adat Jawa · Sanur", en: "Javanese rites · Sanur" } },
  { photo: "cerita-karang", kind: "tepi-laut", title: { id: "Sepuluh menit sebelum matahari turun", en: "Ten minutes before sundown" }, place: { id: "Uluwatu", en: "Uluwatu" } },
  { photo: "cerita-bali", kind: "adat", title: { id: "Payas agung di depan pura keluarga", en: "Payas agung at the family temple" }, place: { id: "Adat Bali · Ubud", en: "Balinese rites · Ubud" } },
  { photo: "cerita-undangan", kind: "detail", title: { id: "Undangan, dari kertas sampai tautan RSVP", en: "Invitations, from paper to RSVP link" }, place: { id: "Rumah Sekar", en: "Rumah Sekar" } },
  { photo: "cerita-lorong", kind: "tepi-laut", title: { id: "Lorong bunga, 300 tamu, satu senja", en: "A flower aisle, 300 guests, one dusk" }, place: { id: "Jimbaran", en: "Jimbaran" } },
  { photo: "cerita-sunda", kind: "adat", title: { id: "Siger dan senyum setelah akad", en: "A siger and a smile after the vows" }, place: { id: "Adat Sunda · Jakarta", en: "Sundanese rites · Jakarta" } },
  { photo: "cerita-meja", kind: "detail", title: { id: "Meja panjang, rotan, dan lemon", en: "A long table, rattan, and lemons" }, place: { id: "Lembah Ubud", en: "Ubud Valley" } },
  { photo: "cerita-sah", kind: "detail", title: { id: "Sah.", en: "Married." }, place: { id: "Yogyakarta", en: "Yogyakarta" } },
  { photo: "cerita-lampu", kind: "tepi-laut", title: { id: "Makan malam di bawah seribu lampu", en: "Dinner under a thousand lights" }, place: { id: "Sanur", en: "Sanur" } },
  { photo: "cerita-doa", kind: "adat", title: { id: "Doa sebelum prosesi", en: "A prayer before the rites" }, place: { id: "Adat Bali · Bedugul", en: "Balinese rites · Bedugul" } },
  { photo: "cerita-sawah", kind: "detail", title: { id: "Kerudung tiga meter di tengah sawah", en: "A three-metre veil in the rice field" }, place: { id: "Magelang", en: "Magelang" } },
  { photo: "cerita-kembang-api", kind: "tepi-laut", title: { id: "Kembang api tangan untuk penutup", en: "Sparklers to close the night" }, place: { id: "Uluwatu", en: "Uluwatu" } },
];

export const voices: { quote: Text; who: Text }[] = [
  {
    quote: { id: "Hujan turun jam tiga sore. Jam empat, altar sudah pindah ke pendopo dan tidak satu pun tamu sadar ada yang berubah.", en: "It rained at three in the afternoon. By four the altar had moved to the pavilion and not one guest noticed a change." },
    who: { id: "Contoh ulasan · pernikahan 120 tamu di Ubud", en: "Sample review · a 120-guest wedding in Ubud" },
  },
  {
    quote: { id: "Dua keluarga, dua adat, satu susunan acara. Ibu saya sampai minta nomor perencananya untuk adik saya.", en: "Two families, two traditions, one run of show. My mother asked for the planner's number for my sister." },
    who: { id: "Contoh ulasan · adat Jawa dan Bali di Sanur", en: "Sample review · Javanese and Balinese rites in Sanur" },
  },
  {
    quote: { id: "Kami tinggal di Jakarta dan cuma dua kali terbang ke Bali. Sisanya lewat panggilan video dan lembar anggaran yang selalu terbaru.", en: "We live in Jakarta and flew to Bali only twice. The rest was video calls and a budget sheet that was always current." },
    who: { id: "Contoh ulasan · pernikahan destinasi di Uluwatu", en: "Sample review · a destination wedding in Uluwatu" },
  },
];

export const faqs: { q: Text; a: Text }[] = [
  {
    q: { id: "Apa bedanya wedding planner dan wedding organizer?", en: "What is the difference between a wedding planner and an organizer?" },
    a: {
      id: "Planner bekerja sejak awal: konsep, anggaran, memilih vendor. Organizer memimpin lapangan di hari-H. Paket Intim, Klasik, dan Destinasi mencakup keduanya. Pendamping Hari-H hanya bagian organizer.",
      en: "A planner works from the start: concept, budget, choosing vendors. An organizer runs the field on the day. Intimate, Classic, and Destination cover both. Day-of Coordination is the organizer part only.",
    },
  },
  {
    q: { id: "Apakah harga paket sudah termasuk venue dan katering?", en: "Does the package price include venue and catering?" },
    a: {
      id: "Belum. Harga paket adalah biaya jasa perencanaan dan koordinasi. Venue, katering, dekorasi, dan vendor lain dibayar langsung ke vendornya. Kalkulator budget di halaman ini memperkirakan semuanya sekaligus.",
      en: "No. The package price is the planning and coordination fee. Venue, catering, decor, and other vendors are paid to them directly. The budget calculator on this page estimates all of it together.",
    },
  },
  {
    q: { id: "Seberapa jauh sebelumnya kami harus mulai?", en: "How far ahead should we start?" },
    a: {
      id: "Idealnya 240 hari untuk paket Klasik dan 300 hari untuk Destinasi. Kurang dari itu masih bisa lewat jalur cepat selama tanggal dan venuenya kosong. Cek tanggal kalian di bagian Cek tanggal.",
      en: "Ideally 240 days for Classic and 300 days for Destination. Less than that can still work on a fast track as long as the date and venue are free. Check yours in the date checker.",
    },
  },
  {
    q: { id: "Bagaimana kalau hujan?", en: "What if it rains?" },
    a: {
      id: "Setiap acara luar ruang punya denah kedua yang kalian setujui saat survei teknis. Keputusan pindah diambil paling lambat tiga jam sebelum acara, berdasarkan prakiraan cuaca dan kondisi lokasi.",
      en: "Every outdoor event has a second layout you approve at the technical visit. The call to move is made at least three hours before the event, based on the forecast and conditions on site.",
    },
  },
  {
    q: { id: "Bisakah memakai prosesi adat?", en: "Can we include traditional rites?" },
    a: {
      id: "Bisa. Kami terbiasa dengan adat Jawa, Sunda, Bali, Minang, dan Batak, termasuk pernikahan dua adat. Untuk prosesi lengkap, kami bekerja bersama pemangku adat dan keluarga.",
      en: "Yes. We regularly handle Javanese, Sundanese, Balinese, Minang, and Batak rites, including two-tradition weddings. For full rites we work with the customary elders and the family.",
    },
  },
  {
    q: { id: "Bolehkah membawa vendor sendiri?", en: "Can we bring our own vendors?" },
    a: {
      id: "Boleh, tanpa biaya tambahan. Vendor kalian ikut technical meeting dan memegang susunan acara yang sama dengan vendor lain.",
      en: "Yes, at no extra charge. Your vendors join the technical meeting and hold the same run of show as everyone else.",
    },
  },
  {
    q: { id: "Bagaimana pembayarannya?", en: "How does payment work?" },
    a: {
      id: "Biaya jasa dibayar tiga termin: 30% saat tanggal dikunci, 40% pada H-90, dan 30% pada H-14. Situs ini tidak menerima pembayaran. Semuanya lewat tagihan resmi setelah kalian bertemu perencana.",
      en: "The service fee is paid in three parts: 30% when the date is locked, 40% at 90 days out, and 30% at 14 days out. This site takes no payments. Everything goes through a formal invoice after you meet your planner.",
    },
  },
  {
    q: { id: "Kami tinggal di luar Bali. Bisakah semuanya dari jauh?", en: "We live outside Bali. Can it all be done remotely?" },
    a: {
      id: "Bisa. Pertemuan berjalan lewat panggilan video, dan kalian memantau persiapan dengan kode pelacak. Biasanya pasangan cukup datang dua kali: survei venue dan cicip menu.",
      en: "Yes. Meetings run over video calls, and you follow the preparation with a tracking code. Couples usually come twice: the venue visit and the tasting.",
    },
  },
  {
    q: { id: "Apakah Sekar Janji bisnis sungguhan?", en: "Is Sekar Janji a real business?" },
    a: {
      id: "Tidak. Sekar Janji adalah nama rekaan untuk proyek konsep buatan ADFA STONES. Harga, venue, ulasan, dan kode pelacak di halaman ini adalah data contoh, dan fotonya foto ilustrasi.",
      en: "No. Sekar Janji is a made-up name for a concept project by ADFA STONES. Prices, venues, reviews, and tracking codes on this page are sample data, and the photos are illustrations.",
    },
  },
];
