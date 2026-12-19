# Level Up AI by Digiterra8 · Materi kursus

Repo ini berisi materi kursus AI gratis **Level Up AI by Digiterra8** dari Digiterra8 Learning IT Academy, ditulis dalam Markdown. Materi ditulis dan ditinjau di sini, lalu otomatis dibangun jadi situs LMS statis di Vercel (folder `situs/`).

Peserta: masyarakat umum dan developer, mayoritas Gen Z, termasuk yang tinggal di desa dengan HP dan sinyal terbatas. Alat yang dipelajari: Claude, Gemini, dan Google Antigravity, semuanya dengan akun gratis.

## Isi repo

```
level-up-ai-materi/
├── README.md          ← file ini
├── LICENSE            ← CC BY-SA 4.0 untuk materi
├── FAKTA-PRODUK.md    ← fakta paket, kuota, dan batas umur, dengan tanggal cek
├── materi/
│   ├── level-1/ ... level-6/   ← 5 modul per level, 30 modul total
├── situs/             ← situs LMS statis (build dari materi/)
├── skills/            ← Agent Skills untuk menulis dan merawat materi
└── aset/              ← palet warna, gambar, dan desain Canva
```

## Peta level

| Level | Nama | Untuk siapa |
| --- | --- | --- |
| 1 | Fondasi | Semua orang, mulai 13 tahun |
| 2 | Pengguna Efektif | Pelajar, mahasiswa, UMKM, pekerja kantoran |
| 3 | Produktivitas & Otomasi | Profesional, mahasiswa tingkat akhir, admin UMKM |
| 4 | AI Coding Agent | Developer dan power user |
| 5 | Membangun Agent | Developer |
| 6 | Profesional & Produksi | Peserta lanjut |

Daftar modul tiap level ada di `materi/level-N/README.md`. Setiap modul punya satu issue berlabel `level-N`.

## Format modul

Satu modul = satu file `materi/level-N/N.M-judul-singkat.md`, ditulis dengan skill `skills/lms-modul-ai-genz`. Frontmatter wajib:

```
---
level: 1
judul: Judul modul
target: umum | developer | keduanya
durasi_menit: 8
diverifikasi: 2026-12-13
---
```

Struktur isi: Hook, Yang bakal kamu bisa, Konsep inti, Demo, Praktik langsung, Tantangan, Kuis, Ringkasan, Sumber, Perlu dicek ulang.

## Aturan menulis

- Bahasa Indonesia santai tapi jelas, sapa peserta dengan "kamu". Istilah Inggris umum boleh, dijelaskan sekali.
- Ringan di HP: kalimat pendek, satu ide per paragraf, tanpa video wajib, gambar opsional dengan teks alt. Satu modul dibaca kurang dari 10 menit.
- Semua praktik bisa dikerjakan dengan akun gratis. Fitur berbayar ditandai `[OPSIONAL - BERBAYAR]`.
- Fakta yang cepat berubah (paket, kuota, nama model, batas umur) diambil dari `FAKTA-PRODUK.md` dan diberi tanggal.
- Tulis ulang, jangan salin. Sumber MIT atau Apache-2.0 boleh diadaptasi dengan atribusi. `anthropics/courses` berlisensi non-komersial, jadi hanya ditautkan.
- Setiap modul yang memakai API key wajib mengingatkan peserta untuk tidak menempel key atau password ke chat atau repo publik.

## Kebijakan umur peserta

Akademi menerima peserta mulai 13 tahun (keputusan 13 Desember 2026).

| Umur | Jalur utama | Claude.ai |
| --- | --- | --- |
| 13 sampai 17 tahun | Gemini dengan akun Google pribadi | Tidak dipakai (Claude.ai hanya untuk 18+) |
| 18 tahun ke atas | Gemini dan Claude.ai Free | Boleh |

Setiap latihan yang memakai Claude wajib punya jalur pengganti dengan Gemini. Kuis tidak boleh menanyakan fitur yang hanya ada di Claude.

## Alur kerja

1. Setiap modul dikerjakan di branch sendiri dan masuk lewat pull request. Tidak ada commit langsung ke `main`.
2. Pull request ditinjau dan di-merge oleh pemilik repo.
3. Issue modul ditutup setelah pull request-nya di-merge.

## Lisensi

Materi di repo ini dilisensikan di bawah [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/). Teks lengkapnya ada di `LICENSE`.

Kamu boleh menyalin, membagikan, dan mengadaptasi materi ini, termasuk untuk sekolah dan komunitas, asalkan mencantumkan "Level Up AI by Digiterra8" sebagai sumber dan membagikan hasil adaptasinya dengan lisensi yang sama.

Sumber pihak ketiga yang ditautkan atau diadaptasi tetap mengikuti lisensinya masing-masing, seperti dicatat di bagian Sumber tiap modul.
