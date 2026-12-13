# Cek aksesibilitas: palet dan modul di layar HP kecil

Standar: WCAG 2.1 AA. Tanggal: 13 Des 2026. Dicek dengan skill design:accessibility-review.

## Ringkasan
Temuan: 6. Kritis: 1. Besar: 2. Kecil: 3.

## Kontras warna
Tabel lengkap ada di `aset/palet.md`. Hasil yang penting:

| # | Temuan | Kriteria | Tingkat | Perbaikan |
| --- | --- | --- | --- | --- |
| 1 | Teks putih di atas hijau (1,31:1) atau kuning (1,55:1) hampir tidak terbaca | 1.4.3 | Kritis | Teks di atas hijau dan kuning pakai Malam `#0B1020` |
| 2 | Ungu `#8B5CF6` di atas Malam 4,47:1, sedikit di bawah 4,5:1 | 1.4.3 | Besar | Ungu hanya untuk dekorasi/judul besar; teks kecil pakai `#A78BFA` |
| 3 | Putih di atas ungu 4,23:1 | 1.4.3 | Besar | Hanya untuk teks besar (minimal 24 px) |

## Modul di HP kecil (layar 320-360 px)
Dicek: 10 modul (1.1 sampai 2.5). Semua 500-790 kata, sekitar 3-4 menit baca. Tidak ada gambar, video wajib, atau emoji berderet. Urutan judul rapi.

| # | Temuan | Kriteria | Tingkat | Perbaikan |
| --- | --- | --- | --- | --- |
| 4 | Lembar juri di modul 1.5 berupa tabel 4 kolom, sel sampai 48 karakter. Di layar 360 px tabel harus digeser ke samping | 1.4.10 Reflow | Kecil | Sudah diubah jadi daftar per kriteria |
| 5 | Sumber ditulis sebagai alamat panjang. Di HP terpotong jelek, dan pembaca layar membacakan seluruh alamat | 2.4.4 Tujuan tautan | Kecil | Modul 1.4 sampai 2.5 sudah diberi teks tautan. Modul 1.1-1.3 belum saya ubah karena itu tulisan Anda |
| 6 | Modul 1.1 dan 1.2 mengarahkan ke Claude tanpa jalur Gemini yang jelas untuk umur 13-17 | Bukan WCAG, aturan kursus | Kecil | Tambahkan satu kalimat jalur Gemini |

## Belum bisa dicek
- Tampilan asli di LearnHouse (LMS belum jalan). Perlu dites di HP sungguhan: zoom 200%, ukuran huruf besar di pengaturan HP, mode gelap.
- Isi visual 3 desain Canva. Perlu cek manual: teks di atas hijau/kuning harus warna gelap.
