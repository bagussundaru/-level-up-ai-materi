// Build situs LMS Level Up AI dari Markdown di folder materi/.
// Tanpa dependency: cukup Node 18 ke atas. Jalankan dari folder situs/:
//   node build.mjs            -> menulis situs/dist
//   node build.mjs --strict   -> gagal kalau ada modul yang kuisnya tidak terbaca
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const MATERI = join(HERE, '..', 'materi');
const SRC = join(HERE, 'src');
const OUT = join(HERE, 'dist');
const STRICT = process.argv.includes('--strict');
const warnings = [];
const warn = (m) => { warnings.push(m); console.warn('PERINGATAN: ' + m); };

// ---------- Markdown kecil (cukup untuk format modul di repo ini) ----------
export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function safeUrl(u) {
  const t = u.trim();
  if (/^(https?:|mailto:)/i.test(t) || /^[#/.]/.test(t)) return t;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return '#'; // tolak javascript: dll.
  return t;
}
export function inline(src) {
  const codes = [];
  let s = src.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
  s = esc(s);
  const links = [];
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => {
    const href = safeUrl(url.replace(/&amp;/g, '&'));
    const ext = /^https?:/i.test(href);
    links.push({ href, ext });
    return `\u0001${links.length - 1}\u0001${text}\u0002`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/\u0001(\d+)\u0001([^\u0002]*)\u0002/g, (_, i, text) => {
    const l = links[+i];
    return `<a href="${esc(l.href)}"${l.ext ? ' rel="noopener"' : ''}>${text}</a>${l.ext ? '<span class="sr-only"> (situs luar)</span>' : ''}`;
  });
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
  return s;
}

export function markdown(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const isBlockStart = (l) => /^(#{1,6}\s|```|>|\s*([-*]|\d+\.)\s|\||!\[)/.test(l) || /^-{3,}\s*$/.test(l);
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if (line.startsWith('```')) {
      const buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      const lv = m[1].length;
      out.push(`<h${lv} id="${slug(m[2])}">${inline(m[2])}</h${lv}>`);
      i++; continue;
    }
    if (/^-{3,}\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    if ((m = line.match(/^!\[([^\]]*)\]\((\.\/[\w./-]+\.(?:jpe?g|png|webp|svg))\)\s*$/i))) {
      // Gambar lokal saja (folder situs/src/gambar), supaya cocok dengan CSP img-src 'self'.
      out.push(`<figure class="gambar"><img src="${esc(m[2])}" alt="${esc(m[1])}" loading="lazy" decoding="async"></figure>`);
      i++; continue;
    }
    if (line.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${markdown(buf.join('\n'))}</blockquote>`);
      continue;
    }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(rows[1] && /^\|?\s*:?-{3,}/.test(rows[1]) ? 2 : 1).map(cells);
      out.push('<div class="tabel"><table><thead><tr>' + head.map((c) => `<th scope="col">${inline(c)}</th>`).join('') +
        '</tr></thead><tbody>' + body.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>');
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const block = [];
      while (i < lines.length && lines[i].trim() && (/^\s*([-*]|\d+\.)\s/.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) block.push(lines[i++]);
      out.push(list(block));
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) buf.push(lines[i++].trim());
    if (!buf.length) { buf.push(lines[i++].trim()); }
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}
function list(block) {
  const indent = (l) => l.match(/^\s*/)[0].length;
  const base = indent(block[0]);
  const ordered = /^\s*\d+\./.test(block[0]);
  const items = [];
  for (const l of block) {
    const m = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (m && m[1].length <= base) items.push({ text: [m[3]], sub: [] });
    else if (items.length) {
      const it = items[items.length - 1];
      if (m || it.sub.length) it.sub.push(l); else it.text.push(l.trim());
    }
  }
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>` + items.map((it) => `<li>${inline(it.text.join(' '))}${it.sub.length ? list(it.sub) : ''}</li>`).join('') + `</${tag}>`;
}
export function slug(s) {
  return String(s).toLowerCase().replace(/\*|`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bagian';
}

// ---------- Frontmatter, bagian, dan kuis ----------
export function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: text };
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$|^'.*'$/.test(v)) v = v.slice(1, -1);
    data[kv[1]] = /^\d+$/.test(v) ? Number(v) : v;
  }
  return { data, body: text.slice(m[0].length) };
}
export function sections(body) {
  // Pisahkan pada heading level 2. Bagian pertama = judul + hook.
  const parts = [];
  let cur = { title: null, lines: [] };
  for (const line of body.split('\n')) {
    const m = line.match(/^##\s+(.*)$/);
    if (m) { parts.push(cur); cur = { title: m[1].trim(), lines: [] }; } else cur.lines.push(line);
  }
  parts.push(cur);
  return parts.map((p) => ({ title: p.title, md: p.lines.join('\n') }));
}
export function parseQuiz(md) {
  const qs = [];
  let cur = null;
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    let m;
    if ((m = line.match(/^\d+\.\s+(.*)$/))) { cur = { q: m[1].trim(), rest: [] }; qs.push(cur); continue; }
    if (cur) cur.rest.push(line.trim());
  }
  const parsed = [];
  for (const q of qs) {
    const keyIdx = q.rest.findIndex((l) => /^\*\*Kunci:/i.test(l));
    if (keyIdx < 0) return null;
    const km = q.rest[keyIdx].match(/^\*\*Kunci:\s*([a-z])\.?\*\*\s*(.*)$/i);
    if (!km) return null;
    const optText = q.rest.slice(0, keyIdx).join(' ');
    const opts = [];
    const re = /(?:^|\s)([a-f])\)\s+/g;
    let mm; const marks = [];
    while ((mm = re.exec(optText))) marks.push({ k: mm[1], start: mm.index + mm[0].length, at: mm.index });
    for (let j = 0; j < marks.length; j++) {
      opts.push({ k: marks[j].k, t: optText.slice(marks[j].start, j + 1 < marks.length ? marks[j + 1].at : undefined).trim() });
    }
    const jawab = opts.findIndex((o) => o.k === km[1].toLowerCase());
    if (opts.length < 2 || jawab < 0) return null;
    parsed.push({ q: q.q, opsi: opts.map((o) => o.t), jawab, alasan: km[2].trim() });
  }
  return parsed.length ? parsed : null;
}
function readmeTitles(levelDir) {
  const f = join(levelDir, 'README.md');
  if (!existsSync(f)) return { nama: '', untuk: '', ringkas: '', daftar: [] };
  const t = readFileSync(f, 'utf8');
  const h = t.match(/^#\s+Level\s+\d+\s*·\s*(.+)$/m);
  const untuk = t.match(/\*\*Untuk:\*\*\s*(.+?)\s*$/m);
  const ringkas = t.split('\n').find((l) => l.trim() && !/^#|^\*\*|^\|/.test(l));
  const daftar = [];
  for (const l of t.split('\n')) {
    const m = l.match(/^\|\s*(\d+\.\d+)\s*\|\s*([^|]+?)\s*\|/);
    if (m) daftar.push({ no: m[1], judul: m[2] });
  }
  return { nama: h ? h[1].trim() : '', untuk: untuk ? untuk[1].trim() : '', ringkas: ringkas ? ringkas.trim() : '', daftar };
}

// ---------- Baca materi ----------
function loadCourse() {
  const levels = readdirSync(MATERI).filter((d) => /^level-\d+$/.test(d))
    .sort((a, b) => +a.split('-')[1] - +b.split('-')[1]);
  return levels.map((d) => {
    const no = +d.split('-')[1];
    const dir = join(MATERI, d);
    const info = readmeTitles(dir);
    const files = readdirSync(dir).filter((f) => /^\d+\.\d+-.+\.md$/.test(f))
      .sort((a, b) => parseFloat(a.split('-')[0].split('.')[1]) - parseFloat(b.split('-')[0].split('.')[1]));
    const modul = files.map((f) => {
      const nomor = f.split('-')[0];
      const { data, body } = frontmatter(readFileSync(join(dir, f), 'utf8'));
      const secs = sections(body);
      const kuisSec = secs.find((s) => s.title && /^kuis/i.test(s.title));
      const kuis = kuisSec ? parseQuiz(kuisSec.md) : null;
      if (!data.judul) warn(`${d}/${f}: frontmatter tanpa judul`);
      if (!kuis) warn(`${d}/${f}: kuis tidak terbaca, ditampilkan sebagai teks biasa`);
      return {
        nomor, id: nomor.replace('.', '-'), file: `${d}/${f}`,
        judul: data.judul || f, durasi: data.durasi_menit || null, target: data.target || 'umum',
        diverifikasi: data.diverifikasi || null, misi: /^misi/i.test(String(data.judul || '')), secs, kuis,
      };
    });
    return { no, nama: info.nama || `Level ${no}`, untuk: info.untuk, ringkas: info.ringkas, daftar: info.daftar, modul };
  });
}

// ---------- Halaman ----------
const SITE = 'Level Up AI';
function page({ title, desc, body, aset, depth = 0, aktif = '', data = null, kelas = '' }) {
  const pre = depth ? '../'.repeat(depth) : './';
  const nav = [['', 'Beranda', 'beranda', '🏠'], ['peta', 'Peta', 'peta', '🗺️'], ['profil', 'Profil', 'profil', '🏆']]
    .map(([href, label, key, ik]) => `<a href="${pre}${href}"${aktif === key ? ' aria-current="page"' : ''}><span class="ikon" aria-hidden="true">${ik}</span><span>${label}</span></a>`).join('');
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0B1020">
<link rel="icon" href="${pre}favicon.svg" type="image/svg+xml">
<link rel="manifest" href="${pre}manifest.webmanifest">
<link rel="stylesheet" href="${pre}${aset.css}">
<script src="${pre}${aset.js}" defer></script>
</head>
<body data-root="${pre}" class="${kelas}">
<a class="lewati" href="#isi">Lewati ke isi</a>
<header class="kepala">
<div class="pita" role="note">Versi uji coba · Progresmu disimpan di HP ini saja, tanpa akun</div>
<div class="atas">
<a class="merek" href="${pre}"><span class="logo" aria-hidden="true">L</span>Level Up <span class="aksen">AI</span></a>
<a class="xp-pil" href="${pre}profil" aria-label="XP kamu, buka profil"><span aria-hidden="true">⚡</span> <span data-xp>0</span> XP</a>
<nav class="menu" aria-label="Menu utama">${nav}</nav>
</div>
</header>
<main id="isi" tabindex="-1">
${body}
</main>
<footer class="bawah"><p>Level Up AI by Digiterra8 · Materi CC BY-SA 4.0 · Tanpa iklan, tanpa pelacak.</p></footer>
${data ? `<script type="application/json" id="data-halaman">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
</body>
</html>
`;
}

function courseIndex(course) {
  return course.map((l) => ({
    no: l.no, nama: l.nama,
    modul: l.modul.map((m) => ({ nomor: m.nomor, id: m.id, judul: m.judul, misi: m.misi, soal: m.kuis ? m.kuis.length : 0 })),
  }));
}

const LEVEL_IKON = ['', '🌱', '💬', '⚙️', '🤖', '🧠', '🚀'];
function levelCards(course, pre) {
  return course.map((l) => {
    const ada = l.modul.length > 0;
    const daftar = ada
      ? l.modul.map((m, i) => `<li class="node pos-${i % 4}" data-modul="${m.nomor}"><a href="${pre}modul/${m.id}"><span class="bulat" aria-hidden="true"><span class="isi-bulat">${m.misi ? '⭐' : m.nomor}</span></span><span class="teks-node"><span class="judul">${m.misi && !/^misi/i.test(m.judul) ? '<span class="tag-misi">MISI</span> ' : ''}<span class="sr-only">Modul ${m.nomor}: </span>${esc(m.judul)}</span><span class="menit">${m.durasi ? `${m.durasi} menit` : ''}<span class="status-teks"></span></span></span></a></li>`).join('')
      : l.daftar.map((d, i) => `<li class="node nanti pos-${i % 4}"><span class="bulat" aria-hidden="true"><span class="isi-bulat">🔒</span></span><span class="teks-node"><span class="judul"><span class="sr-only">Modul ${d.no}: </span>${esc(d.judul)}</span></span></li>`).join('');
    return `<section class="level muncul${ada ? '' : ' segera'}" id="level-${l.no}" data-level="${l.no}" aria-labelledby="judul-level-${l.no}">
<div class="level-kepala">
<span class="level-ikon" aria-hidden="true">${LEVEL_IKON[l.no] || '✨'}</span>
<div>
<p class="label">Level ${l.no}</p>
<h2 id="judul-level-${l.no}">${esc(l.nama)}</h2>
</div>
</div>
${l.untuk ? `<p class="untuk">Untuk: ${esc(l.untuk)}</p>` : ''}
${l.ringkas ? `<p class="ringkas">${inline(l.ringkas)}</p>` : ''}
${ada ? `<div class="kemajuan"><div class="bar" aria-hidden="true"><span class="isi-bar"></span></div><span class="angka">0/${l.modul.length} selesai</span></div>` : '<p class="chip-segera">🔒 Segera hadir</p>'}
<ol class="jalur-modul">${daftar}</ol>
</section>`;
  }).join('\n');
}

function homePage(course, aset, khusus = []) {
  const khususKartu = khusus.map((k) => `<section class="kartu khusus-kartu muncul" aria-labelledby="judul-k-${k.id}"><p class="label">${esc(k.label)}</p><h2 id="judul-k-${k.id}">${esc(k.judul)} 🌺</h2><p>${esc(k.ringkas)}</p><p><a class="tombol" href="./${k.id}">Coba sekarang <span aria-hidden="true">→</span></a></p></section>`).join('\n');
  const tersedia = course.reduce((n, l) => n + l.modul.length, 0);
  const pertama = course[0] && course[0].modul[0] ? course[0].modul[0].id : '';
  const strip = course.map((l) => `<li><a class="chip-level${l.modul.length ? '' : ' kunci'}" href="./peta#level-${l.no}"><span aria-hidden="true">${LEVEL_IKON[l.no] || '✨'}</span> <span>Lv ${l.no} · ${esc(l.nama)}</span></a></li>`).join('');
  const body = `
<section class="pahlawan">
<div class="gumpal g1" aria-hidden="true"></div><div class="gumpal g2" aria-hidden="true"></div><div class="gumpal g3" aria-hidden="true"></div>
<span class="stiker s1" aria-hidden="true">🤖</span><span class="stiker s2" aria-hidden="true">✨</span><span class="stiker s3" aria-hidden="true">🧠</span>
<p class="chip-atas"><span aria-hidden="true">⚡</span> Gratis · Tanpa akun · Ringan di HP</p>
<h1 class="judul-besar">Level up skill <span class="nowrap"><span class="gradasi">AI</span>-mu</span>, langsung dari HP.</h1>
<p class="putar"><span class="sr-only">Belajar Gemini, Claude, dan Antigravity</span><span aria-hidden="true">Belajar</span> <span class="kata-putar" aria-hidden="true"><span>Gemini</span><span>Claude</span><span>Antigravity</span><span>Gemini</span></span></p>
<p class="lead">Modul 8 sampai 10 menit, kuis seru, XP, dan badge. Mulai dari nol sampai bisa bikin agent sendiri.</p>
<div class="aksi" id="aksi-awal">
<a class="tombol besar" href="./modul/${pertama}">Gas mulai belajar <span aria-hidden="true">→</span></a>
<a class="tombol garis" href="./peta">Lihat peta level</a>
</div>
<div class="kartu lanjut muncul" id="kartu-lanjut" hidden>
<div class="lanjut-atas"><p class="label">Lanjut misi</p><p class="api" aria-label="Streak"><span aria-hidden="true">🔥</span> <span data-streak>0</span> hari</p></div>
<p class="judul-lanjut" id="judul-lanjut"></p>
<div class="xp-blok"><div class="xp-baris"><span>Level pemain <strong data-lvl>1</strong></span><span><span data-xp-sisa>0</span> XP lagi ke level berikutnya</span></div><div class="bar" aria-hidden="true"><span class="isi-bar" data-xp-bar></span></div></div>
<a class="tombol besar" id="tautan-lanjut" href="./peta">Buka modul</a>
</div>
</section>

<ul class="strip-level" aria-label="Level kursus">${strip}</ul>

<section class="bento" aria-label="Sekilas">
<div class="ubin ubin-besar muncul"><span class="angka-besar">${tersedia}</span><span>modul siap dipelajari</span><span class="ubin-ikon" aria-hidden="true">📚</span></div>
<div class="ubin ungu muncul"><span class="angka-besar">${course.length}</span><span>level, dari nol sampai pro</span></div>
<div class="ubin kuning muncul"><span class="angka-besar">13+</span><span>boleh ikut mulai 13 tahun</span></div>
<div class="ubin muncul"><span class="angka-besar">Rp0</span><span>gratis, tanpa iklan</span></div>
</section>

<section class="kartu muncul" id="pilih-jalur" aria-labelledby="judul-jalur">
<h2 id="judul-jalur">Pilih jalurmu dulu 👇</h2>
<p>Claude.ai cuma buat umur 18+. Umur 13 sampai 17 belajar lewat Gemini. Pilihan ini cuma disimpan di HP-mu.</p>
<div class="pilihan-jalur" data-jalur-pilih>
<button type="button" class="kartu-jalur" data-jalur="remaja"><span class="emoji" aria-hidden="true">🎒</span><span class="jj">Umurku 13 sampai 17</span><span class="js">Jalur Gemini</span></button>
<button type="button" class="kartu-jalur" data-jalur="dewasa"><span class="emoji" aria-hidden="true">💼</span><span class="jj">Umurku 18 ke atas</span><span class="js">Gemini dan Claude</span></button>
</div>
<p class="kecil">Di bawah 13 tahun? Kursus ini belum untukmu. Ajak guru atau orang tua belajar bareng, ya.</p>
<p class="kecil" data-jalur-status aria-live="polite"></p>
</section>

${khususKartu}
<section aria-labelledby="judul-cara">
<h2 id="judul-cara">Cara mainnya</h2>
<ol class="langkah">
<li class="muncul"><span class="nomor" aria-hidden="true">1</span><div><strong>Baca modul singkat.</strong> 8 sampai 10 menit, satu ide per bagian. Enak dibaca sambil rebahan.</div></li>
<li class="muncul"><span class="nomor" aria-hidden="true">2</span><div><strong>Praktik di akun gratismu.</strong> Gemini untuk semua umur, Claude.ai kalau kamu 18+.</div></li>
<li class="muncul"><span class="nomor" aria-hidden="true">3</span><div><strong>Taklukkan kuis, kumpulkan XP.</strong> Lulus kuis = modul selesai. Tamat satu level = badge baru.</div></li>
</ol>
</section>

<section class="kartu privasi muncul" aria-labelledby="judul-privasi">
<h2 id="judul-privasi">🔐 Datamu tetap di HP-mu</h2>
<p>Tidak ada akun, formulir, atau pelacak. XP dan progres disimpan di browser HP ini. Ganti HP? Pakai kode pindah di <a href="./profil">Profil</a>.</p>
</section>`;
  return page({ title: `${SITE} by Digiterra8: belajar AI gratis`, desc: 'Kursus AI gratis tentang Claude, Gemini, dan Antigravity. Ringan di HP, tanpa akun.', body, aset, aktif: 'beranda', data: { kursus: courseIndex(course) }, kelas: 'hal-beranda' });
}

function mapPage(course, aset) {
  const body = `<h1 class="judul-besar kecil-hp">Peta <span class="gradasi">petualangan</span></h1>
<p class="lead">Ikuti jalurnya dari Level 1. Modul yang lulus kuis berubah jadi centang hijau. 🟢</p>
${levelCards(course, './')}`;
  return page({ title: `Peta level · ${SITE}`, desc: 'Semua level dan modul Level Up AI.', body, aset, aktif: 'peta', data: { kursus: courseIndex(course) } });
}

function profilePage(course, aset) {
  const body = `<h1 class="judul-besar kecil-hp">Profil <span class="gradasi">kamu</span></h1>
<p class="lead">Semua angka di sini hanya ada di HP ini. Kami tidak menyimpan apa pun di server.</p>
<section class="kartu muncul pemain" aria-labelledby="judul-xp">
<h2 id="judul-xp">Statistik</h2>
<div class="cincin-wrap"><div class="cincin" data-cincin aria-hidden="true"><span class="cincin-isi"><span class="lvl-kecil">LEVEL</span><strong data-lvl>1</strong></span></div>
<div class="xp-blok"><p class="xp-baris"><span><strong id="xp-total">0</strong> XP</span><span><span data-xp-sisa>100</span> XP lagi</span></p><div class="bar" aria-hidden="true"><span class="isi-bar" data-xp-bar></span></div></div></div>
<dl class="statistik">
<div><dt>Modul selesai</dt><dd id="modul-selesai">0</dd></div>
<div><dt>Streak</dt><dd><span aria-hidden="true">🔥</span> <span id="streak">0 hari</span></dd></div>
</dl>
<p class="kecil">+10 XP per jawaban kuis yang benar (skor terbaikmu dihitung), +20 XP tiap modul selesai, +50 XP tiap misi selesai. Tiap 100 XP naik satu level pemain.</p>
</section>
<section class="kartu muncul" aria-labelledby="judul-badge">
<h2 id="judul-badge">Koleksi badge</h2>
<ul class="badge-daftar" id="badge-daftar"></ul>
</section>
<section class="kartu muncul" aria-labelledby="judul-jalur">
<h2 id="judul-jalur">Jalur umur</h2>
<p>Claude.ai hanya untuk 18 tahun ke atas. Umur 13 sampai 17 tahun memakai Gemini.</p>
<div class="pilihan-jalur" data-jalur-pilih>
<button type="button" class="kartu-jalur" data-jalur="remaja"><span class="emoji" aria-hidden="true">🎒</span><span class="jj">Umurku 13 sampai 17</span><span class="js">Jalur Gemini</span></button>
<button type="button" class="kartu-jalur" data-jalur="dewasa"><span class="emoji" aria-hidden="true">💼</span><span class="jj">Umurku 18 ke atas</span><span class="js">Gemini dan Claude</span></button>
</div>
<p class="kecil" data-jalur-status aria-live="polite"></p>
</section>
<section class="kartu muncul" aria-labelledby="judul-pindah">
<h2 id="judul-pindah">📲 Pindah HP</h2>
<p>Salin kode ini, simpan di catatan atau kirim ke dirimu sendiri, lalu tempel di HP baru. Kode hanya berisi progres kursus, tanpa nama atau data pribadi.</p>
<label for="kode-keluar">Kode progresmu</label>
<textarea id="kode-keluar" rows="3" readonly></textarea>
<button type="button" class="tombol garis" id="salin-kode">Salin kode</button>
<label for="kode-masuk">Tempel kode dari HP lama</label>
<textarea id="kode-masuk" rows="3"></textarea>
<button type="button" class="tombol garis" id="pakai-kode">Pakai kode ini</button>
<p class="kecil" id="pesan-kode" aria-live="polite"></p>
</section>
<section class="kartu muncul" aria-labelledby="judul-hapus">
<h2 id="judul-hapus">Mulai dari nol</h2>
<p>Menghapus semua XP, badge, dan progres di HP ini. Tidak bisa dibatalkan.</p>
<button type="button" class="tombol bahaya" id="hapus-progres">Hapus progres</button>
<p class="kecil" id="pesan-hapus" aria-live="polite"></p>
</section>`;
  return page({ title: `Profil · ${SITE}`, desc: 'XP, badge, dan jalur umurmu.', body, aset, aktif: 'profil', data: { kursus: courseIndex(course) } });
}

const SKIP = /^(perlu dicek ulang)/i;
function modulePage(course, lv, idx, aset) {
  const m = lv.modul[idx];
  const all = course.flatMap((l) => l.modul);
  const pos = all.indexOf(m);
  const prev = all[pos - 1], next = all[pos + 1];
  const parts = [];
  for (const s of m.secs) {
    if (s.title === null) {
      // judul (# ...) diganti header halaman; sisanya (hook) ditampilkan
      const rest = s.md.replace(/^\s*#\s+.*$/m, '').replace(/^(\s*)\*\*Hook\.?\*\*\s*/m, '$1');
      if (rest.trim()) parts.push(`<div class="hook muncul"><span class="stiker-label" aria-hidden="true">🎯 Hook</span>${markdown(rest)}</div>`);
      continue;
    }
    if (SKIP.test(s.title)) continue;
    if (/^kuis/i.test(s.title) && m.kuis) {
      parts.push(`<section class="kuis" aria-labelledby="judul-kuis"><h2 id="judul-kuis"><span aria-hidden="true">🎮</span> Kuis</h2>
<p>Jawab semua soal, lalu cek. Lulus kalau benar minimal ${Math.ceil(m.kuis.length * 0.6)} dari ${m.kuis.length}. Tiap jawaban benar +10 XP.</p>
<form id="form-kuis" novalidate>
${m.kuis.map((q, qi) => `<fieldset class="soal" data-soal="${qi}"><legend><span class="no">${qi + 1}.</span> ${inline(q.q)}</legend>
${q.opsi.map((o, oi) => `<label class="opsi"><input type="radio" name="s${qi}" value="${oi}"><span class="huruf" aria-hidden="true">${String.fromCharCode(65 + oi)}</span><span class="teks-opsi">${inline(o)}</span></label>`).join('\n')}
<p class="umpan" hidden></p></fieldset>`).join('\n')}
<button type="submit" class="tombol besar">Cek jawaban</button>
<p class="hasil" id="hasil-kuis" role="status" aria-live="polite"></p>
</form></section>`);
      continue;
    }
    parts.push(`<section class="bagian muncul" aria-labelledby="${slug(s.title)}"><h2 id="${slug(s.title)}">${inline(s.title)}</h2>
${markdown(s.md)}</section>`);
  }
  const body = `<div class="baca-progres" aria-hidden="true"><span></span></div>
<article class="modul" data-modul="${m.nomor}">
<p class="remah"><a href="../peta#level-${lv.no}">Level ${lv.no} · ${esc(lv.nama)}</a></p>
<p class="chip-modul"><span>Modul ${m.nomor}</span>${m.misi ? '<span class="tag-misi">MISI</span>' : ''}</p>
<h1 class="judul-modul">${esc(m.judul)}</h1>
<p class="meta"><span>⏱️ ${m.durasi ? `${m.durasi} menit` : 'singkat'}</span>${m.diverifikasi ? `<span>✅ Fakta dicek ${esc(m.diverifikasi)}</span>` : ''}<span class="selesai-tag" hidden>🏁 Selesai</span></p>
<div class="kartu jalur-info" data-jalur-info hidden></div>
${parts.join('\n')}
<nav class="pindah" aria-label="Modul sebelum dan sesudah">
${prev ? `<a class="tombol garis" href="./${prev.id}">← ${prev.nomor}</a>` : '<span></span>'}
${next ? `<a class="tombol" href="./${next.id}">Lanjut ${next.nomor} →</a>` : `<a class="tombol" href="../peta">Ke peta level</a>`}
</nav>
</article>`;
  const data = { kursus: courseIndex(course), modul: { nomor: m.nomor, misi: m.misi, kuis: m.kuis } };
  return page({ title: `${m.nomor} ${m.judul} · ${SITE}`, desc: `Modul ${m.nomor} Level Up AI: ${m.judul}`, body, aset, depth: 1, aktif: 'peta', data, kelas: 'hal-modul' });
}

// ---------- Halaman khusus (materi/khusus/*.md) ----------
// Bahan acara tatap muka, di luar level kursus. Tiap blok kode jadi prompt dengan tombol Salin.
const KHUSUS = join(MATERI, 'khusus');
function loadKhusus() {
  if (!existsSync(KHUSUS)) return [];
  return readdirSync(KHUSUS).filter((f) => /^[a-z0-9-]+\.md$/.test(f)).map((f) => {
    const { data, body } = frontmatter(readFileSync(join(KHUSUS, f), 'utf8'));
    if (!data.judul) warn(`khusus/${f}: frontmatter tanpa judul`);
    return { id: f.replace(/\.md$/, ''), judul: data.judul || f, ringkas: data.ringkas || '', label: data.label || 'Spesial', diverifikasi: data.diverifikasi || null, secs: sections(body) };
  });
}
export function withCopyButtons(html) {
  return html.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (_, code) =>
    `<div class="prompt-salin"><pre><code>${code}</code></pre><button type="button" class="tombol garis salin-prompt">📋 Salin prompt</button></div>`);
}
function khususPage(k, course, aset) {
  const secs = k.secs.filter((s) => s.title && !SKIP.test(s.title));
  const isi = secs.map((s) => `<li><a href="#${slug(s.title)}">${inline(s.title)}</a></li>`).join('');
  const parts = secs.map((s) => `<section class="bagian muncul" aria-labelledby="${slug(s.title)}"><h2 id="${slug(s.title)}">${inline(s.title)}</h2>
${withCopyButtons(markdown(s.md))}</section>`);
  const body = `<div class="baca-progres" aria-hidden="true"><span></span></div>
<article class="modul khusus">
<p class="chip-modul"><span>${esc(k.label)}</span></p>
<h1 class="judul-modul">${esc(k.judul)}</h1>
${k.ringkas ? `<p class="lead">${esc(k.ringkas)}</p>` : ''}
<p class="meta"><span>📱 Semua dari HP</span>${k.diverifikasi ? `<span>✅ Fakta dicek ${esc(k.diverifikasi)}</span>` : ''}</p>
<nav class="kartu daftar-isi" aria-label="Daftar isi"><h2>Mau loncat ke mana?</h2><ol>${isi}</ol></nav>
${parts.join('\n')}
<p class="kecil salin-status" role="status" aria-live="polite"></p>
</article>`;
  return page({ title: `${k.judul} · ${SITE}`, desc: k.ringkas || k.judul, body, aset, depth: 0, data: { kursus: courseIndex(course) }, kelas: 'hal-modul hal-khusus' });
}

function notFound(aset) {
  // 404 bisa tampil di alamat mana pun, jadi pakai alamat dari akar situs.
  const body = `<p class="angka-404" aria-hidden="true">404</p><h1 class="judul-besar kecil-hp">Waduh, halamannya <span class="gradasi">nyasar</span></h1><p class="lead">Mungkin alamatnya salah ketik atau modulnya belum terbit.</p><p><a class="tombol besar" href="/peta">Ke peta level</a></p>`;
  return page({ title: `Tidak ketemu · ${SITE}`, desc: 'Halaman tidak ditemukan.', body, aset, depth: 0 })
    .replace(/(href|src)="\.\/(?!\/)/g, '$1="/').replace('data-root="./"', 'data-root="/"');
}

// ---------- Tulis ----------
function hashName(file, ext) {
  const buf = readFileSync(join(SRC, file));
  const h = createHash('sha256').update(buf).digest('hex').slice(0, 10);
  const name = `aset/${file.replace(/\.\w+$/, '')}.${h}.${ext}`;
  mkdirSync(join(OUT, 'aset'), { recursive: true });
  writeFileSync(join(OUT, name), buf);
  return name;
}
export function build() {
  const course = loadCourse();
  if (STRICT && warnings.length) { console.error(`Gagal (--strict): ${warnings.length} peringatan.`); process.exit(1); }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'modul'), { recursive: true });
  const aset = { css: hashName('gaya.css', 'css'), js: hashName('app.js', 'js') };
  for (const f of ['favicon.svg', 'manifest.webmanifest']) copyFileSync(join(SRC, f), join(OUT, f));
  const khusus = loadKhusus();
  for (const dir of ['gambar', 'unduh']) {
    const from = join(SRC, dir);
    if (!existsSync(from)) continue;
    mkdirSync(join(OUT, dir), { recursive: true });
    for (const f of readdirSync(from)) copyFileSync(join(from, f), join(OUT, dir, basename(f)));
  }
  writeFileSync(join(OUT, 'index.html'), homePage(course, aset, khusus));
  for (const k of khusus) writeFileSync(join(OUT, `${k.id}.html`), khususPage(k, course, aset));
  writeFileSync(join(OUT, 'peta.html'), mapPage(course, aset));
  writeFileSync(join(OUT, 'profil.html'), profilePage(course, aset));
  writeFileSync(join(OUT, '404.html'), notFound(aset));
  let n = 0;
  for (const lv of course) lv.modul.forEach((_, i) => { writeFileSync(join(OUT, 'modul', `${lv.modul[i].id}.html`), modulePage(course, lv, i, aset)); n++; });
  console.log(`Selesai: ${n} modul, ${course.length} level, ${khusus.length} halaman khusus, ${warnings.length} peringatan -> ${OUT}`);
  return { course, warnings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) build();
