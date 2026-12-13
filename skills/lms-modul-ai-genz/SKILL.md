---
name: "lms-modul-ai-genz"
description: "Menulis satu modul kursus LMS AI Gratis (Claude, Gemini, Antigravity) bergaya Gen Z, ringan di HP, siap tempel ke LearnHouse dalam Markdown."
---

# Menulis Modul LMS AI Gratis

Konteks proyek: LMS gratis untuk belajar AI (Claude, Gemini, Antigravity) dari Fondasi sampai Produksi (6 level). Peserta: umum + developer, mayoritas Gen Z, banyak dari pedesaan dengan HP dan koneksi lemah. Platform: LearnHouse, self-host di VPS. Materi disimpan sebagai Markdown di Git.

## Langkah
1. Pastikan level (1-6), judul modul, dan target peserta (umum / developer / keduanya). Kalau tidak disebut, ambil asumsi paling masuk akal dan tulis asumsinya di baris pertama.
2. Cek fitur yang dibahas masih berlaku: cari di dokumentasi resmi (docs.claude.com, support.claude.com, ai.google.dev, dokumentasi Antigravity). Jangan mengandalkan ingatan untuk nama menu, harga, kuota gratis, atau nama model.
3. Tulis modul dengan struktur:
   - **Hook** (1-2 kalimat, relatable, contoh dari kehidupan sehari-hari di Indonesia, termasuk desa: UMKM, pertanian, sekolah, konten).
   - **Yang bakal kamu bisa** (maks 3 poin).
   - **Konsep inti** (paragraf pendek, maks 5 per modul, satu ide per paragraf).
   - **Demo** (prompt contoh + contoh hasil, ditandai jelas sebagai contoh).
   - **Praktik langsung** hanya dengan alat gratis (Claude.ai gratis, Gemini/AI Studio, Antigravity, Codespaces, JupyterLite, LibreChat di VPS). Fitur berbayar ditandai `[OPSIONAL - BERBAYAR]`.
   - **Tantangan** (1 tugas mini yang hasilnya bisa dipamerkan/dibagikan).
   - **Kuis** 3-5 soal pilihan ganda + kunci + penjelasan singkat.
   - **Ringkasan** 3 poin + link lanjut.
4. Aturan gaya: Bahasa Indonesia santai tapi jelas, sapa "kamu", boleh istilah Inggris yang umum (prompt, tools, agent) dengan penjelasan sekali. Tanpa slang berlebihan, tanpa emoji berderet (maks 1 per bagian).
5. Aturan ringan di HP: tanpa video wajib; gambar opsional dan dijelaskan dengan teks alt; kalimat pendek; total modul idealnya dibaca < 10 menit.
6. Aturan lisensi: boleh mengadaptasi repo MIT/Apache (Claude cookbooks, anthropics/skills, Gemini cookbook, pm-claude-skills) dengan atribusi di akhir modul. JANGAN menyalin isi anthropics/courses (non-komersial). Tulis ulang dengan kata-kata sendiri.
7. Keamanan: ingatkan peserta jangan menempel API key/password ke chat atau repo publik setiap kali modul memakai API key.
8. Penutup: daftar `Sumber` (link resmi yang dipakai) dan catatan `Perlu dicek ulang` untuk hal yang belum terverifikasi.

## Output
Satu file Markdown dengan frontmatter:
```
---
level: <1-6>
judul: <judul>
target: <umum|developer|keduanya>
durasi_menit: <angka>
diverifikasi: <YYYY-MM-DD>
---
```