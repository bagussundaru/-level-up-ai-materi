# Situs LMS Level Up AI

Situs statis untuk kursus **Level Up AI by Digiterra8**, jalan di Vercel paket Hobby (Rp0). Halaman dibangun langsung dari file Markdown di `materi/`, jadi modul yang di-merge ke `main` otomatis ikut tayang setelah build.

## Cara kerja

- `build.mjs` membaca `materi/level-N/N.M-*.md`, lalu menulis HTML ke `situs/dist/`. Tanpa dependency, cukup Node 18 ke atas.
- Kuis diambil dari bagian `## Kuis` tiap modul (format `a) ... b) ...` dan `**Kunci: x.**`). Lulus kalau benar minimal 60% soal.
- Bagian `## Perlu dicek ulang` tidak ditampilkan ke peserta (catatan untuk penyusun).
- Progres, XP, badge, streak, dan pilihan jalur umur disimpan di `localStorage` HP peserta. Tidak ada login, server, database, atau cookie.
- Kunjungan dihitung anonim lewat Vercel Web Analytics (`/_vercel/insights/script.js`, satu baris di `page()` pada `build.mjs`). Kalau skrip ini dilepas atau diganti, perbarui juga teks privasi di footer, kartu privasi beranda, modul 1.0, dan halaman video afiliasi.
- Pindah HP: halaman Profil membuat kode `LUAI1.…` berisi progres saja (tanpa data pribadi). Kode dari HP lama ditempel di HP baru.
- File di `materi/khusus/*.md` jadi halaman sendiri di akar situs (tanpa kuis dan XP). Blok kode di sana tampil sebagai prompt dengan tombol Salin. Gambar memakai `![alt](./gambar/nama.jpg)` dari `situs/src/gambar/`, file unduhan dari `situs/src/unduh/`.
- Level tanpa modul (3 sampai 6) tampil sebagai "Segera hadir" dengan daftar judul dari `README.md` level itu.
- Halaman khusus boleh punya `gratis:` dan `biaya:` di frontmatter. Keduanya tampil sebagai catatan di kartu beranda dan di atas halaman, supaya bagian berbayar terlihat sejak awal.
- Bagian "Siapa di balik kelas ini" (beranda dan `/video-afiliasi`, lewat penanda `[[kepercayaan]]`) dibaca dari `materi/pengajar.md`. Kolom yang kosong tidak tampil. Cara mengisinya ada di bawah.

## Halaman

| Alamat | Isi |
|---|---|
| `/` | Beranda (landing page): pilihan tujuan yang mengganti judul, tombol, dan kartu prompt; tangga 6 level; satu soal pemanasan; halaman praktik; pilih jalur umur |
| `/peta` | Semua level dan modul, dengan tanda selesai |
| `/modul/1-4` | Satu modul + kuis interaktif |
| `/profil` | XP, streak, badge, jalur umur, kode pindah HP, hapus progres |
| `/level/1` | Detail level: untuk siapa, prasyarat, perangkat minimal, total menit, silabus, FAQ (dari `materi/level-N/README.md`: baris `**Prasyarat:**`, `**Perangkat:**`, dan bagian `## FAQ` berisi paragraf `**Pertanyaan?** jawaban`) |
| `/video-afiliasi` | Halaman pancingan dari `materi/khusus/video-afiliasi.md` (`tata: pancingan`): contoh prompt + jalur masuk ke modul (`jalur:` di frontmatter, berisi nomor modul atau id halaman khusus). Tanpa link afiliasi, produk, atau iklan, supaya tetap non-komersial (syarat Vercel Hobby) |
| `/bikin-konten-gemini` | Halaman khusus dari `materi/khusus/`: bikin konten pakai Gemini dari HP (tema warna sendiri), tiap prompt punya tombol Salin |

## Beranda

- Isinya dibuat di `beranda.mjs`, gayanya di `src/beranda.css`, interaksinya di `src/beranda.js`. Ketiganya hanya dipakai halaman depan, jadi mengubahnya tidak menyentuh halaman modul.
- Jumlah modul, menit, contoh prompt, dan soal pemanasan diambil dari `materi/` saat build. Kalau modul sumbernya berubah sampai tidak ketemu, build menulis peringatan.
- Jangan menambah testimoni, foto orang, atau jumlah peserta tanpa data asli.
- Gambar pratinjau saat link dibagikan (WhatsApp dan lainnya): `src/gambar/bagikan-beranda.jpg`, 1200x630 px. Buat ulang kalau judul beranda berubah.
- Huruf judul: Bricolage Grotesque (lisensi SIL OFL 1.1, teksnya di `src/huruf/OFL.txt`), dipotong ke huruf Latin dasar supaya sekitar 20 KB dan dilayani dari situs sendiri.

## Fitur belajar

- **Ringkasan sebelum kuis:** bagian `## Ringkasan` otomatis dipindah tepat sebelum kuis.
- **Rubrik misi:** bagian `## Rubrik misi` berisi `- [ ] ...` jadi ceklis yang disimpan di HP. Centang semua satu rubrik membuka badge Juri Jujur. Tidak perlu review manual.
- **Ruang belajar di Profil:** lanjut dari modul terakhir yang dibuka, progres per level, dan riwayat kuis (skor terakhir, terbaik, jumlah coba, tanggal). Semua ikut di kode pindah HP.
- **Modul 1.0:** pembuka singkat "cara belajar di sini".

## Aturan XP

- +10 XP per jawaban kuis yang benar (skor terbaik yang dihitung).
- +20 XP saat modul selesai (lulus kuis), +50 XP kalau modulnya misi level.

## Coba di komputer sendiri

```bash
cd situs
node build.mjs --strict   # --strict: gagal kalau ada kuis yang tidak terbaca
npx serve dist
```

## Pengaturan Vercel

Semua pengaturan build ada di `vercel.json` (perintah build `node build.mjs`, folder hasil `dist`, tanpa install). Root Directory proyek tetap `situs`. Situs sudah terbuka untuk mesin pencari (`robots.txt` dan `sitemap.xml` dibuat saat build); hanya Profil dan 404 yang `noindex`.

Paket Hobby hanya untuk penggunaan pribadi dan non-komersial menurut syarat Vercel. Kalau nanti ada penjualan atau sponsor, cek ulang paketnya.

## Mengisi profil pengajar, contoh hasil, dan grup

Buka `materi/pengajar.md`, isi kolom yang mau tampil, lalu merge seperti biasa:

1. **Foto:** simpan JPG persegi (sekitar 300x300 px, di bawah 80 KB) di `situs/src/gambar/`, tulis nama filenya di `foto:`.
2. **Nama, peran, cerita:** `nama:`, `peran:` (1 baris), `cerita:` (2 sampai 3 kalimat).
3. **Contoh hasil:** video tegak milik sendiri (MP4, di bawah 3 MB) di `situs/src/video/`, tulis di `contoh_video:`. Sampul opsional di `contoh_poster:`, keterangan 1 kalimat di `contoh_keterangan:`. Video baru diunduh saat diputar, jadi halaman tetap ringan.
4. **Grup belajar:** link undangan `https://chat.whatsapp.com/...` di `grup_wa:`. Link lain ditolak saat build (muncul peringatan, bagian grup tidak tampil).

Tanpa isian apa pun, bagian ini tetap tampil dengan fakta yang pasti benar: dibuat oleh Digiterra8, materi terbuka di GitHub, fakta dicek ke halaman resmi, tanpa iklan. Tombol "Kirim ke teman" selalu ada (memakai menu bagikan HP, atau menyalin link).

## Batasan

- Progres tidak pindah otomatis antar-HP atau antar-browser (pakai kode pindah).
- Kunci jawaban kuis ada di kode halaman, jadi kuis ini alat belajar mandiri, bukan ujian resmi.
- Pengelola belum bisa melihat siapa yang lulus. Kalau perlu, tambahkan login dan database gratis nanti.
