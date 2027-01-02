// Beranda (landing page) Level Up AI.
// Semua angka, prompt, dan soal diambil dari materi/ saat build. Jangan menulis testimoni, foto orang,
// atau jumlah peserta di sini kalau datanya belum ada.

const svg = (isi, kotak = '0 0 24 24') => `<svg viewBox="${kotak}" aria-hidden="true" focusable="false">${isi}</svg>`;
const garis = (d) => svg(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
const PANAH = `<span class="panah" aria-hidden="true">${garis('M7 17 17 7M9 7h8v8')}</span>`;
const IKON = {
  baca: garis('M4 5.5C6.5 4.5 9.5 4.6 12 6.5c2.5-1.9 5.5-2 8-1V18c-2.5-1-5.5-.9-8 1-2.5-1.9-5.5-2-8-1zM12 6.5V19'),
  coba: garis('M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5zM8.5 10h7'),
  kuis: garis('M13 3 5 13.5h6L10 21l8-10.5h-6z'),
  gambar: garis('M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM4 16l4.5-4.5 4 4L15 13l5 5M15.5 8.5h.01'),
};
// HP kecil di dalam judul, digambar sendiri.
const HP = svg('<rect x="2" y="2" width="36" height="60" rx="9" class="hp-badan"/><rect x="6.5" y="9" width="27" height="42" rx="4" class="hp-kaca"/><path d="M12 20h11M12 27h16" class="hp-teks"/><rect x="12" y="35" width="16" height="9" rx="4.5" class="hp-tombol"/><path d="M17 56.5h6" class="hp-teks"/>', '0 0 40 64');

// Ambil kutipan prompt ke-n dari sebuah modul, tanpa tanda Markdown.
function promptModul(course, nomor, ke = 0) {
  const m = course.flatMap((l) => l.modul).find((x) => x.nomor === nomor);
  if (!m) return null;
  const blok = m.secs.map((s) => s.md).join('\n\n').split(/\n(?!>)/).map((b) => b.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '')).join('\n').trim()).filter(Boolean);
  const isi = blok[ke];
  return isi ? { isi: isi.replace(/\*\*/g, ''), dari: `modul ${m.nomor}`, href: `./modul/${m.id}` } : null;
}
function promptKhusus(khusus, id, ke, dari) {
  const k = khusus.find((x) => x.id === id);
  if (!k) return null;
  const blok = k.secs.map((s) => s.md).join('\n').match(/```\n[\s\S]*?\n```/g) || [];
  return blok[ke] ? { isi: blok[ke].replace(/^```\n|\n```$/g, ''), dari, href: `./${k.id}` } : null;
}

export function berandaAtas({ course, khusus, warn, esc, inline, biayaHtml }) {
  const semua = course.flatMap((l) => l.modul);
  const pertama = semua[0];
  const pancing = khusus.find((k) => k.tata === 'pancingan');
  const lain = khusus.filter((k) => k !== pancing);
  const durasi = semua.map((m) => m.durasi).filter(Boolean);

  // ---------- Pilihan tujuan: mengganti judul, tombol, dan kartu prompt ----------
  const tujuan = [
    { id: 'nol', chip: 'Dari nol', kata: 'mulai dari nol', href: `./modul/${pertama.id}`, cta: `Mulai modul ${pertama.nomor}`, ket: `${pertama.durasi} menit, tanpa daftar`, kartu: promptModul(course, '1.1') },
    pancing && { id: 'konten', chip: 'Konten dan jualan', kata: 'buat ngonten', href: `./${pancing.id}`, cta: 'Lihat cara bikin videonya', ket: 'Khusus 18 tahun ke atas', kartu: promptKhusus(khusus, pancing.id, 2, 'kelas video afiliasi') },
    { id: 'sekolah', chip: 'Sekolah dan kuliah', kata: 'buat sekolah', href: './level/1', cta: 'Buka Level 1', ket: 'Mulai 13 tahun, pakai Gemini', kartu: promptModul(course, '2.1', 1) },
    { id: 'kerja', chip: 'Kerjaan', kata: 'buat kerjaan', href: './level/2', cta: 'Buka Level 2', ket: 'Prompt rapi dan rangkum dokumen', kartu: promptModul(course, '2.3') },
  ].filter((t) => {
    if (t && !t.kartu) warn(`beranda: prompt untuk tujuan "${t.id}" tidak ditemukan`);
    return t && t.kartu;
  });
  const awal = tujuan[0];

  const pilihan = tujuan.map((t, i) => `<label class="halte"><input type="radio" name="tujuan" value="${t.id}"${i ? '' : ' checked'} data-kata="${esc(t.kata)}" data-href="${esc(t.href)}" data-cta="${esc(t.cta)}" data-ket="${esc(t.ket)}"><span>${esc(t.chip)}</span></label>`).join('\n');
  const dek = tujuan.map((t, i) => `<article class="prompt-kartu warna-${i}" data-kartu="${t.id}" data-pos="${i}"${i ? ' aria-hidden="true"' : ''}>
<p class="pk-atas"><span>Prompt</span><span>${esc(t.chip)}</span></p>
<p class="pk-isi${t.kartu.isi.length < 120 ? ' pendek' : ''}"><code>${esc(t.kartu.isi)}</code></p>
<button type="button" class="tombol garis salin-prompt">Salin prompt</button>
<p class="pk-bawah">Dari <a href="${esc(t.kartu.href)}">${esc(t.kartu.dari)}</a></p>
</article>`).join('\n');

  // ---------- Tangga level ----------
  const tangga = course.map((l) => {
    const ada = l.modul.length > 0;
    const menit = l.modul.reduce((n, m) => n + (m.durasi || 0), 0);
    return `<li class="anak-tangga${ada ? ' siap' : ''}" data-tangga="${l.no}"><a href="./level/${l.no}"><span class="at-no" aria-hidden="true">${l.no}</span><span class="at-teks"><span class="sr-only">Level ${l.no}: </span><strong>${esc(l.nama)}</strong><span>${ada ? `${l.modul.length} modul, ${menit} menit` : `${l.daftar.length} modul, lagi disusun`}</span></span>${ada ? PANAH : ''}</a></li>`;
  }).join('\n');
  const siap = course.filter((l) => l.modul.length);

  // ---------- Satu soal asli dari kuis modul 1.1 ----------
  const mKuis = semua.find((m) => m.nomor === '1.1' && m.kuis && m.kuis[1]);
  if (!mKuis) warn('beranda: soal pemanasan (modul 1.1 nomor 2) tidak ditemukan');
  const soal = mKuis && mKuis.kuis[1];
  const fakta = [
    [String(semua.length), 'modul siap dibaca'],
    [`${Math.min(...durasi)}-${Math.max(...durasi)}`, 'menit per modul'],
    ['Rp0', 'biaya kelas'],
    ['13+', 'tahun, boleh ikut'],
  ].map(([a, k], i) => `<li class="fakta f${i}"><strong class="angka-besar">${a}</strong><span>${k}</span></li>`).join('');

  return `
<section class="panggung" aria-labelledby="judul-beranda">
<div class="kabut k1" aria-hidden="true"></div><div class="kabut k2" aria-hidden="true"></div><div class="kabut k3" aria-hidden="true"></div>
<div class="pg-teks">
<h1 id="judul-beranda"><span class="baris">Belajar AI</span> <span class="baris">dari HP${HP}</span> <span class="baris"><span class="isian" data-isian><span>${esc(awal.kata)}</span></span></span></h1>
<p class="pg-lead">Kelas gratis pakai Gemini dan Claude. Baca modul pendek, coba prompt-nya, lalu kerjakan kuisnya.</p>
<div class="kartu lanjut" id="kartu-lanjut" hidden>
<div class="lanjut-atas"><p class="label">Lanjut misi</p><p class="api" aria-label="Streak"><span aria-hidden="true">🔥</span> <span data-streak>0</span> hari</p></div>
<p class="judul-lanjut" id="judul-lanjut"></p>
<div class="xp-blok"><div class="xp-baris"><span>Level pemain <strong data-lvl>1</strong></span><span><span data-xp-sisa>0</span> XP lagi ke level berikutnya</span></div><div class="bar" aria-hidden="true"><span class="isi-bar" data-xp-bar></span></div></div>
<a class="tombol besar" id="tautan-lanjut" href="./peta">Buka modul</a>
</div>
<fieldset class="rute"><legend>Mau dipakai buat apa?</legend>
<div class="halte-baris">${pilihan}</div></fieldset>
<p class="sr-only" data-rute-status aria-live="polite"></p>
<div class="aksi" id="aksi-awal">
<a class="tombol besar" data-rute-cta href="${esc(awal.href)}"><span data-rute-teks>${esc(awal.cta)}</span>${PANAH}</a>
<span class="aksi-ket" data-rute-ket>${esc(awal.ket)}</span>
</div>
</div>
<div class="dek" data-dek>
${dek}
<p class="kecil salin-status" role="status" aria-live="polite"></p>
</div>
</section>

<section class="ruas" aria-labelledby="judul-tangga">
<div class="ruas-kepala"><h2 id="judul-tangga">Enam level, naiknya satu-satu</h2>
<p>Level ${siap.map((l) => l.no).join(' dan ')} sudah bisa dimainkan sekarang. Sisanya menyusul, judul modulnya sudah bisa kamu intip.</p></div>
<ol class="tangga" data-tangga-wadah>
${tangga}
</ol>
<p class="ruas-kaki"><a class="tombol garis" href="./peta">Lihat peta semua modul</a></p>
</section>

${soal ? `<section class="ruas pemanasan" aria-labelledby="judul-pemanasan">
<div class="ruas-kepala tengah"><h2 id="judul-pemanasan">Pemanasan satu soal</h2>
<p>Tebak dulu, baru belajar. Soal ini diambil dari kuis modul ${mKuis.nomor}.</p></div>
<div class="pm-arena">
<div class="pm-soal" data-pemanasan data-jawab="${soal.jawab}">
<p class="pm-tanya" id="pm-tanya">${inline(soal.q)}</p>
<div class="pm-opsi" role="group" aria-labelledby="pm-tanya">
${soal.opsi.map((o, i) => `<button type="button" data-opsi="${i}"><span class="huruf" aria-hidden="true">${String.fromCharCode(65 + i)}</span><span>${inline(o)}</span></button>`).join('\n')}
</div>
<p class="pm-umpan" data-umpan aria-live="polite"></p>
<p class="pm-alasan" data-alasan hidden>${inline(soal.alasan)}</p>
<p class="pm-lanjut"><a href="./modul/${mKuis.id}">Kerjakan kuis lengkapnya di modul ${mKuis.nomor}</a></p>
</div>
<ul class="fakta-daftar" aria-label="Sekilas kelas ini">${fakta}</ul>
</div>
</section>` : ''}

<section class="ruas" aria-labelledby="judul-isi">
<div class="ruas-kepala"><h2 id="judul-isi">Baca, coba, buktikan</h2></div>
<div class="petak">
<article class="petak-langkah l1 muncul"><span class="pl-ikon">${IKON.baca}</span><h3>Baca sebentar</h3><p>Satu ide per bagian, bahasanya santai. Selesai sebelum kopimu dingin.</p></article>
<article class="petak-langkah l2 muncul"><span class="pl-ikon">${IKON.coba}</span><h3>Coba di akunmu</h3><p>Praktiknya pakai Gemini gratis. Umur 18 ke atas boleh juga pakai Claude.ai.</p></article>
<article class="petak-langkah l3 muncul"><span class="pl-ikon">${IKON.kuis}</span><h3>Lulus kuis, naik level</h3><p>Tiap jawaban benar +10 XP, modul selesai +20 XP, misi tamat +50 XP.</p></article>
${pancing ? `<article class="petak-a pancing-kartu muncul">
<div class="pa-teks"><p class="label">${esc(pancing.label)}</p><h3>${esc(pancing.judul)}</h3><p>${esc(pancing.ringkas)}</p>${biayaHtml(pancing)}
<p><a class="tombol" href="./${pancing.id}">Lihat caranya${PANAH}</a></p></div>
<div class="pa-hp" aria-hidden="true"><div class="pa-layar"><span class="pa-produk"></span><span class="pa-cap c1">Aku pakai ini tiap hari</span><span class="pa-cap c2">Ini caraku pakainya</span><span class="pa-cap c3">Cek link-nya di bawah ya</span><span class="pa-bar"><i></i></span></div></div>
</article>` : ''}
${lain.map((k) => `<article class="petak-b muncul"><span class="pl-ikon">${IKON.gambar}</span><div><p class="label">${esc(k.label)}</p><h3>${esc(k.judul)}</h3><p>${esc(k.ringkas)}</p>${biayaHtml(k)}</div><p class="pb-aksi"><a class="tombol garis" href="./${k.id}">Lihat isinya</a></p></article>`).join('\n')}
</div>
</section>
`;
}

export function berandaBawah({ course, esc }) {
  const m = course.flatMap((l) => l.modul)[0];
  return `<section class="penutup muncul" aria-labelledby="judul-penutup">
<div class="matahari" aria-hidden="true"><i></i><i></i><i></i></div>
<h2 id="judul-penutup">Modul pertamamu cuma ${m.durasi} menit</h2>
<p>Isinya cara belajar di sini. Habis itu kamu tahu harus ke mana.</p>
<p><a class="tombol besar" href="./modul/${m.id}">Mulai modul ${m.nomor}${PANAH}</a></p>
</section>`;
}
