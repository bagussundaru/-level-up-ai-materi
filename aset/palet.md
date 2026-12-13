# Palet warna Level Up AI by Digiterra8

| Nama | Hex | Peran |
| --- | --- | --- |
| Malam | `#0B1020` | Latar utama (tema gelap) |
| Hijau Neon | `#3DFFA2` | Aksen utama, tombol, sorotan |
| Ungu | `#8B5CF6` | Aksen kedua, elemen dekoratif |
| Kuning | `#FFC83D` | Badge, peringatan, highlight |

## Pasangan warna untuk teks

Dihitung 13 Des 2026 dengan rumus rasio kontras WCAG 2.1. Batas AA: 4,5:1 untuk teks biasa, 3:1 untuk teks besar (minimal 24 px, atau 18,5 px tebal) dan grafis seperti ikon atau garis tombol.

| Teks | Latar | Rasio | Teks biasa | Teks besar/grafis |
| --- | --- | --- | --- | --- |
| Putih `#FFFFFF` | Malam | 18,93:1 | Lulus | Lulus |
| Hijau Neon | Malam | 14,45:1 | Lulus | Lulus |
| Kuning | Malam | 12,24:1 | Lulus | Lulus |
| Malam | Hijau Neon | 14,45:1 | Lulus | Lulus |
| Malam | Kuning | 12,24:1 | Lulus | Lulus |
| Ungu | Malam | 4,47:1 | Gagal (tipis) | Lulus |
| Putih | Ungu | 4,23:1 | Gagal | Lulus |
| Hijau Neon | Ungu | 3,23:1 | Gagal | Lulus |
| Ungu | Kuning | 2,74:1 | Gagal | Gagal |
| Putih | Hijau Neon | 1,31:1 | Gagal | Gagal |
| Putih | Kuning | 1,55:1 | Gagal | Gagal |
| Hijau Neon | Kuning | 1,18:1 | Gagal | Gagal |

Aturan pakai:
- Tombol hijau atau kuning: teks di atasnya warna Malam, jangan putih.
- Ungu `#8B5CF6` hanya untuk dekorasi, ikon besar, atau judul besar di atas Malam. Untuk teks kecil berwarna ungu di atas Malam, pakai ungu terang `#A78BFA` (6,96:1).
- Jangan menaruh hijau di atas kuning atau sebaliknya.
- Jangan hanya mengandalkan warna untuk arti (misalnya benar = hijau). Tambahkan kata atau ikon.

