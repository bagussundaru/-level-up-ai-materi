# Situs mockup Level Up AI

Situs statis untuk memamerkan mockup LMS **Level Up AI by Digiterra8** sebelum LearnHouse dipasang di VPS.
Semua isi peserta (nama, umur, XP, badge) adalah contoh fiktif. Pendaftaran belum dibuka.

| Berkas | Isi |
|---|---|
| `index.html` | Halaman depan (desktop, juga rapi di HP) |
| `app.html` | Aplikasi HP yang bisa diklik: beranda, peta level, modul 1.4, kuis 4 soal, profil dengan pilihan umur |
| `dc-lite.js` | Runtime kecil (tanpa library) yang menjalankan template mockup: `{{ ... }}`, `sc-if`, `sc-for`, tombol |
| `vercel.json` | URL bersih (`/app`) dan header `noindex` supaya belum muncul di mesin pencari |
| `favicon.svg` | Ikon tab |

Tidak ada langkah build dan tidak ada dependency. Font memakai Google Fonts.

## Coba di komputer sendiri

```bash
cd situs
npx serve .
```

Lalu buka `http://localhost:3000`.

## Pengaturan Vercel

- Root Directory: `situs`
- Framework Preset: Other (tanpa framework)
- Build Command dan Install Command: kosong
- Output Directory: `.` (folder `situs` itu sendiri)

## Mengubah isi

Isi tiap halaman ada di dalam `<template id="dc-template">` (tampilan) dan `<script id="dc-logic">` (data dan logika).
Hapus baris `noindex` di `index.html`, `app.html`, dan `vercel.json` saat situs sudah siap dicari orang.
