# Fakta produk yang dipakai di materi

Paket, harga, kuota, nama model, dan batas umur layanan AI berubah cepat. Semua angka dan nama di materi harus diambil dari file ini, dan file ini harus dicek ulang sebelum setiap angkatan dibuka.

Status:
- **Terverifikasi:** dicek langsung di halaman resmi pada tanggal yang tertulis.
- **Dari riset:** berasal dari dokumen riset 13 Des 2026, belum dicek ulang di halaman resmi saat repo ini dibuat.
- **Belum diverifikasi:** perlu dicek sebelum dipakai di materi.

## Claude (Anthropic)

| Fakta | Status | Sumber |
| --- | --- | --- |
| Claude.ai hanya untuk pengguna di atas 18 tahun | Terverifikasi 13 Des 2026 | [Age assurance on Claude](https://support.claude.com/en/articles/15171100-age-assurance-on-claude) |
| Paket Free: chat di web, desktop, HP; cari di web; buat file dan jalankan kode; memori antar-percakapan; connector; Artifacts; maksimal 5 Projects; model Sonnet dan Haiku; batas pemakaian per 5 jam dan per minggu | Terverifikasi 13 Des 2026 | [claude.com/pricing](https://claude.com/pricing) |
| Claude Code **tidak** termasuk paket Free | Terverifikasi 13 Des 2026 | [claude.com/pricing](https://claude.com/pricing) |
| Paket Pro: US$20/bulan jika bayar bulanan, US$17/bulan jika bayar tahunan (US$200 di muka) | Terverifikasi 13 Des 2026 | [claude.com/pricing](https://claude.com/pricing) |
| Pengaturan Settings > Privacy > "Help improve our AI models" menentukan apakah percakapan baru dipakai untuk melatih model (paket Free, Pro, Max) | Terverifikasi 13 Des 2026 | [privacy.claude.com](https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings) |

## Gemini (Google)

| Fakta | Status | Sumber |
| --- | --- | --- |
| Aplikasi Gemini dengan akun Google pribadi: minimal 13 tahun (atau batas umur di negara masing-masing); akun yang dikelola Family Link tidak bisa membuka Gemini versi web | Terverifikasi 13 Des 2026 | [Gemini Apps Help](https://support.google.com/gemini/answer/13278668?hl=en) |
| Sebagian percakapan dibaca peninjau manusia; Google meminta pengguna tidak memasukkan informasi rahasia | Terverifikasi 13 Des 2026 | [Gemini Apps Privacy Hub](https://support.google.com/gemini/answer/13594961?hl=en-GB) |
| Riwayat Gemini (setelan "History") otomatis terhapus setelah 18 bulan; bisa diubah ke 3 bulan, 36 bulan, atau tidak dihapus | Terverifikasi 13 Des 2026 | [Gemini Apps Privacy Hub](https://support.google.com/gemini/answer/13594961?hl=en-GB) |
| Gemini API punya tier gratis; angka batas per model tidak tercantum di halaman dokumentasi, dilihat langsung di Google AI Studio | Terverifikasi 13 Des 2026 | [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) |
| Tier gratis Gemini API "sekitar 250 request/hari, model Flash saja" | Dari riset, **jangan dipakai** sebelum dicek di AI Studio | Dokumen riset |
| Batas umur Google AI Studio / Gemini API | Belum diverifikasi | Cek ketentuan Gemini API sebelum Level 4 |

## Google Antigravity

| Fakta | Status | Sumber |
| --- | --- | --- |
| Ada paket Free untuk individu (US$0): akses ke aplikasi, CLI, ekstensi IDE, dan Python SDK; agen latar paralel, subagent, browser use, tugas terjadwal | Terverifikasi (salinan halaman 4 Des 2026) | [antigravity.google/pricing](https://antigravity.google/pricing?hl=nl) |
| Paket Free hanya memakai model Gemini 4 Hydrogen, dengan kuota dasar yang diisi ulang tiap minggu | Terverifikasi (salinan halaman 4 Des 2026) | [antigravity.google/pricing](https://antigravity.google/pricing?hl=nl) |
| Paket berbayar: Google AI Pro, Google AI Ultra, dan paket bisnis lewat Google Cloud (mulai US$30 per kursi per bulan) | Terverifikasi (salinan halaman 4 Des 2026) | [antigravity.google/pricing](https://antigravity.google/pricing?hl=nl) |
| Gemini CLI untuk akun tanpa bayar digantikan Antigravity CLI sejak 18 Jun 2026 | Dari riset, belum diverifikasi | Dokumen riset |
| Batas umur Antigravity | Belum diverifikasi | Cek sebelum Level 3 |

## Lain-lain

| Fakta | Status | Sumber |
| --- | --- | --- |
| GitHub Codespaces gratis 120 core-hour dan 15 GB per bulan untuk akun GitHub Free | Dari riset, belum dicek ulang | docs.github.com |
| Google Colab gratis dengan batas dinamis | Dari riset, angka belum dicek | Dokumen riset |

## Cara memakai file ini di materi

Tulis di materi dengan tanggal, misalnya: "Per Desember 2026, paket Free Claude tidak termasuk Claude Code." Jangan tulis angka kuota yang belum terverifikasi. Lebih baik ajarkan peserta cara melihat batasnya sendiri di halaman resmi.
