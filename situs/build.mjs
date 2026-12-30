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
  if (!existsSync(f)) return { nama: '', untuk: '', ringkas: '', daftar: [], prasyarat: '', perangkat: '', faq: '', catatan: [] };
  const t = readFileSync(f, 'utf8');
  const ambil = (k) => { const m = t.match(new RegExp('\\*\\*' + k + ':\\*\\*\\s*(.+?)\\s*$', 'm')); return m ? m[1].trim() : ''; };
  const secs = sections(t).filter((s) => s.title);
  const faqSec = secs.find((s) => /^faq|^pertanyaan/i.test(s.title));
  const catatan = secs.filter((s) => s !== faqSec);
  const h = t.match(/^#\s+Level\s+\d+\s*·\s*(.+)$/m);
  const untuk = t.match(/\*\*Untuk:\*\*\s*(.+?)\s*$/m);
  const ringkas = t.split('\n').find((l) => l.trim() && !/^#|^\*\*|^\|/.test(l));
  const daftar = [];
  for (const l of t.split('\n')) {
    const m = l.match(/^\|\s*(\d+\.\d+)\s*\|\s*([^|]+?)\s*\|/);
    if (m) daftar.push({ no: m[1], judul: m[2] });
  }
  return { nama: h ? h[1].trim() : '', untuk: untuk ? untuk[1].trim() : '', ringkas: ringkas ? ringkas.trim() : '', daftar,
    prasyarat: ambil('Prasyarat'), perangkat: ambil('Perangkat'), faq: faqSec ? faqSec.md : '', catatan };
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
      const rubSec = secs.find((s) => s.title && /^rubrik/i.test(s.title));
      const rubrik = rubSec ? rubSec.md.split('\n').map((l) => l.match(/^\s*[-*]\s+\[[ xX]?\]\s+(.+)$/)).filter(Boolean).map((m) => m[1].trim()) : [];
      if (!data.judul) warn(`${d}/${f}: frontmatter tanpa judul`);
      if (!kuis) warn(`${d}/${f}: kuis tidak terbaca, ditampilkan sebagai teks biasa`);
      return {
        nomor, id: nomor.replace('.', '-'), file: `${d}/${f}`,
        judul: data.judul || f, durasi: data.durasi_menit || null, target: data.target || 'umum',
        diverifikasi: data.diverifikasi || null, misi: /^misi/i.test(String(data.judul || '')), secs, kuis, rubrik,
      };
    });
    return { no, nama: info.nama || `Level ${no}`, untuk: info.untuk, ringkas: info.ringkas, daftar: info.daftar,
      prasyarat: info.prasyarat, perangkat: info.perangkat, faq: info.faq, catatan: info.catatan, modul };
  });
}

// ---------- Halaman ----------
const SITE = 'Level Up AI';
function page({ title, desc, body, aset, depth = 0, aktif = '', data = null, kelas = '', indeks = true }) {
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
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="id_ID">
${indeks ? '' : '<meta name="robots" content="noindex">\n'}<meta name="theme-color" content="#F4ECDD">
<link rel="icon" href="${pre}favicon.svg" type="image/svg+xml">
<link rel="manifest" href="${pre}manifest.webmanifest">
<link rel="stylesheet" href="${pre}${aset.css}">
<script src="${pre}${aset.js}" defer></script>
<script src="/_vercel/insights/script.js" defer></script>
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
<footer class="bawah"><p>Level Up AI by Digiterra8 · Materi CC BY-SA 4.0 · Tanpa iklan · Statistik kunjungan anonim, tanpa data pribadi.</p></footer>
${data ? `<script type="application/json" id="data-halaman">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
</body>
</html>
`;
}

function courseIndex(course) {
  return course.map((l) => ({
    no: l.no, nama: l.nama,
    modul: l.modul.map((m) => ({ nomor: m.nomor, id: m.id, judul: m.judul, misi: m.misi, soal: m.kuis ? m.kuis.length : 0, durasi: m.durasi || 0, rubrik: m.rubrik.length })),
  }));
}

const LEVEL_IKON = ['', '🌱', '💬', '⚙️', '🤖', '🧠', '🚀'];
function levelCards(course, pre, opsi = {}) {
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
${opsi.detail === false ? '' : `<p class="ke-detail"><a href="${pre}level/${l.no}">Detail Level ${l.no}: prasyarat, waktu, FAQ <span aria-hidden="true">→</span></a></p>`}
<ol class="jalur-modul">${daftar}</ol>
</section>`;
  }).join('\n');
}

// Catatan biaya di kartu: yang gratis dan yang berbayar ditulis terang sejak awal.
function biayaHtml(k) {
  if (!k.gratis && !k.biaya) return '';
  return `<ul class="biaya-baris">${k.gratis ? `<li class="gratis"><span aria-hidden="true">✅</span> ${esc(k.gratis)}</li>` : ''}${k.biaya ? `<li class="bayar"><span aria-hidden="true">💳</span> ${esc(k.biaya)}</li>` : ''}</ul>`;
}

// ---------- Siapa di balik kelas ini (materi/pengajar.md) ----------
// Kolom kosong tidak ditampilkan, supaya tidak ada profil, foto, video, atau grup karangan.
const REPO_URL = 'https://github.com/bagussundaru/-level-up-ai-materi';
function loadPengajar() {
  const f = join(MATERI, 'pengajar.md');
  if (!existsSync(f)) return {};
  const { data } = frontmatter(readFileSync(f, 'utf8'));
  const p = {};
  for (const [k, v] of Object.entries(data)) if (String(v).trim()) p[k] = String(v).trim();
  const adaFile = (dir, nama) => /^[\w.-]+$/.test(nama) && existsSync(join(SRC, dir, nama));
  if (p.foto && !adaFile('gambar', p.foto)) { warn(`pengajar.md: foto "${p.foto}" tidak ada di situs/src/gambar/`); delete p.foto; }
  if (p.contoh_poster && !adaFile('gambar', p.contoh_poster)) { warn(`pengajar.md: poster "${p.contoh_poster}" tidak ada di situs/src/gambar/`); delete p.contoh_poster; }
  if (p.contoh_video && !(/\.mp4$/i.test(p.contoh_video) && adaFile('video', p.contoh_video))) { warn(`pengajar.md: video "${p.contoh_video}" harus file .mp4 di situs/src/video/`); delete p.contoh_video; }
  if (p.grup_wa && !/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(p.grup_wa)) { warn('pengajar.md: grup_wa harus link undangan https://chat.whatsapp.com/...'); delete p.grup_wa; }
  return p;
}
function kepercayaanHtml(p) {
  const profil = p.nama ? `<div class="pengajar">${p.foto ? `<img src="./gambar/${esc(p.foto)}" alt="Foto ${esc(p.nama)}" width="88" height="88" loading="lazy" decoding="async">` : ''}<div><p class="pengajar-nama"><strong>${esc(p.nama)}</strong>${p.peran ? `<span class="kecil">${esc(p.peran)}</span>` : ''}</p>${p.cerita ? `<p>${esc(p.cerita)}</p>` : ''}</div></div>` : '';
  const bukti = `<ul class="bukti">
<li><span aria-hidden="true">🏫</span><span>Dibuat oleh <strong>Digiterra8</strong>${p.nama ? '' : ' sebagai kelas gratis untuk siapa saja yang belajar dari HP'}.</span></li>
<li><span aria-hidden="true">📖</span><span>Semua modul bisa dibaca dulu tanpa daftar. Isinya juga terbuka di <a href="${REPO_URL}" rel="noopener">GitHub</a>, jadi siapa pun bisa memeriksanya.</span></li>
<li><span aria-hidden="true">✅</span><span>Fakta fitur dicek ke halaman resmi Google dan Anthropic. Tanggal ceknya tertulis di tiap modul.</span></li>
<li><span aria-hidden="true">🚫</span><span>Tanpa iklan, tanpa link afiliasi, dan tidak minta data pribadi.</span></li>
</ul>`;
  const contoh = p.contoh_video ? `<h3>Contoh hasil 🎬</h3>
<figure class="contoh-video"><video controls playsinline preload="none"${p.contoh_poster ? ` poster="./gambar/${esc(p.contoh_poster)}"` : ''}><source src="./video/${esc(p.contoh_video)}" type="video/mp4">Browser-mu belum bisa memutar video ini.</video>${p.contoh_keterangan ? `<figcaption class="kecil">${esc(p.contoh_keterangan)}</figcaption>` : ''}</figure>` : '';
  const grup = p.grup_wa ? `<p><a class="tombol" href="${esc(p.grup_wa)}" target="_blank" rel="noopener">💬 Gabung grup belajar (WhatsApp)</a></p>
<p class="kecil">Tempat tanya dan pamer hasil. Jangan kirim data pribadi atau nomor orang lain di grup.</p>` : '';
  return `<div class="kepercayaan">${profil}${bukti}${contoh}
<h3>Belajar bareng teman 🤝</h3>
${grup}<p class="kecil">Belajar berdua bikin lebih awet. Kirim halaman ini ke 1 teman, lalu kerjakan misinya bareng.</p>
<p><button type="button" class="tombol garis" data-bagikan hidden>📤 Kirim ke teman</button></p>
<p class="kecil" data-bagikan-status aria-live="polite"></p>
</div>`;
}

function homePage(course, aset, khusus = [], pengajar = {}) {
  const pancing = khusus.filter((k) => k.tata === 'pancingan');
  const pancingKartu = pancing.map((k) => `<section class="kartu pancing-kartu muncul" aria-labelledby="judul-p-${k.id}"><span class="pancing-ikon" aria-hidden="true">🎬</span><p class="label">Baru · ${esc(k.label)}</p><h2 id="judul-p-${k.id}">${esc(k.judul)}</h2><p>${esc(k.ringkas)}</p>${biayaHtml(k)}<p><a class="tombol" href="./${k.id}">Lihat caranya <span aria-hidden="true">→</span></a></p></section>`).join('\n');
  const tujuan = [
    ['🎬', 'Jualan dan konten', pancing[0] ? `./${pancing[0].id}` : './level/2', 'Video afiliasi, caption, foto produk'],
    ['🎒', 'Sekolah dan kuliah', './level/1', 'Paham AI, aman, dan anti hoaks'],
    ['💼', 'Kerja lebih cepat', './level/2', 'Prompt rapi, rangkum dokumen'],
    ['💻', 'Jadi developer', './level/4', 'Bikin aplikasi dibantu AI · level lanjut, pakai laptop'],
  ].map(([ik, j, href, ket]) => `<li><a class="ubin-tujuan" href="${href}"><span class="emoji" aria-hidden="true">${ik}</span><strong>${j}</strong><span class="kecil">${ket}</span></a></li>`).join('');
  const khususKartu = khusus.filter((k) => k.tata !== 'pancingan').map((k) => `<section class="kartu khusus-kartu muncul" aria-labelledby="judul-k-${k.id}"><p class="label">${esc(k.label)}</p><h2 id="judul-k-${k.id}">${esc(k.judul)} 🌺</h2><p>${esc(k.ringkas)}</p>${biayaHtml(k)}<p><a class="tombol" href="./${k.id}">Lihat isinya <span aria-hidden="true">→</span></a></p></section>`).join('\n');
  const tersedia = course.reduce((n, l) => n + l.modul.length, 0);
  const pertama = course[0] && course[0].modul[0] ? course[0].modul[0].id : '';
  const strip = course.map((l) => `<li><a class="chip-level${l.modul.length ? '' : ' kunci'}" href="./level/${l.no}"><span aria-hidden="true">${LEVEL_IKON[l.no] || '✨'}</span> <span>Lv ${l.no} · ${esc(l.nama)}</span></a></li>`).join('');
  const body = `
<section class="pahlawan">
<div class="gumpal g1" aria-hidden="true"></div><div class="gumpal g2" aria-hidden="true"></div><div class="gumpal g3" aria-hidden="true"></div>
<span class="stiker s1" aria-hidden="true">🤖</span><span class="stiker s2" aria-hidden="true">✨</span><span class="stiker s3" aria-hidden="true">🧠</span>
<p class="chip-atas"><span aria-hidden="true">⚡</span> Gratis · Tanpa akun · Ringan di HP</p>
<h1 class="judul-besar">Level up skill <span class="nowrap"><span class="gradasi">AI</span>-mu</span>, langsung dari HP.</h1>
<p class="putar"><span class="sr-only">Belajar bikin caption, cek fakta, dan rangkum materi</span><span aria-hidden="true">Belajar</span> <span class="kata-putar" aria-hidden="true"><span>bikin caption</span><span>cek fakta</span><span>rangkum materi</span><span>bikin caption</span></span></p>
<p class="lead">Pakai Gemini dan Claude versi gratis. Modul 8 sampai 10 menit, kuis seru, XP, dan badge. Mulai dari nol, nggak perlu jago teknologi.</p>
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
${pitaJalan(['Prompt jitu', 'Caption jualan', 'Cek fakta', 'Ide konten', 'Video dari HP', 'Asisten AI sendiri', 'Gratis'])}
<ul class="strip-level" aria-label="Level kursus">${strip}</ul>

${pancingKartu}

<section aria-labelledby="judul-tujuan" class="muncul">
<h2 id="judul-tujuan">Mulai dari tujuanmu 🎯</h2>
<ul class="tujuan">${tujuan}</ul>
</section>

<section class="bento" aria-label="Sekilas">
<div class="ubin ubin-besar muncul"><span class="angka-besar">${tersedia}</span><span>modul siap dipelajari</span><span class="ubin-ikon" aria-hidden="true">📚</span></div>
<div class="ubin ungu muncul"><span class="angka-besar">${course.length}</span><span>level, dari nol sampai pro</span></div>
<div class="ubin kuning muncul"><span class="angka-besar">13+</span><span>boleh ikut mulai 13 tahun</span></div>
<div class="ubin muncul"><span class="angka-besar">Rp0</span><span>gratis, tanpa iklan</span></div>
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

<section class="kartu muncul" aria-labelledby="judul-siapa">
<h2 id="judul-siapa">Siapa di balik kelas ini 👋</h2>
${kepercayaanHtml(pengajar)}
</section>

<section class="kartu muncul" id="pilih-jalur" aria-labelledby="judul-jalur">
<h2 id="judul-jalur">Umurmu berapa? 🎂</h2>
<p>Ini cuma buat menyesuaikan praktik: Claude.ai khusus 18+, umur 13 sampai 17 belajar lewat Gemini. Mau langsung coba prompt? Boleh dilewati, bisa diisi nanti di Profil. Pilihan ini cuma disimpan di HP-mu.</p>
<div class="pilihan-jalur" data-jalur-pilih>
<button type="button" class="kartu-jalur" data-jalur="remaja"><span class="emoji" aria-hidden="true">🎒</span><span class="jj">Umurku 13 sampai 17</span><span class="js">Jalur Gemini</span></button>
<button type="button" class="kartu-jalur" data-jalur="dewasa"><span class="emoji" aria-hidden="true">💼</span><span class="jj">Umurku 18 ke atas</span><span class="js">Gemini dan Claude</span></button>
</div>
<p class="kecil">Di bawah 13 tahun? Kursus ini belum untukmu. Ajak guru atau orang tua belajar bareng, ya.</p>
<p class="kecil" data-jalur-status aria-live="polite"></p>
</section>

<section class="kartu privasi muncul" aria-labelledby="judul-privasi">
<h2 id="judul-privasi">🔐 Datamu tetap di HP-mu</h2>
<p>Tidak ada akun atau formulir. XP dan progres disimpan di browser HP ini. Kami hanya menghitung kunjungan secara anonim untuk tahu halaman mana yang paling membantu, tanpa data pribadi. Ganti HP? Pakai kode pindah di <a href="./profil">Profil</a>.</p>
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
<section class="kartu muncul ruang" aria-labelledby="judul-ruang">
<h2 id="judul-ruang">📍 Ruang belajarmu</h2>
<div class="lanjut-ruang" id="ruang-lanjut">
<p class="label" id="ruang-label">Mulai di sini</p>
<p class="judul-lanjut" id="ruang-judul">Cara belajar di Level Up AI</p>
<a class="tombol besar" id="ruang-tautan" href="./modul/${course[0] && course[0].modul[0] ? course[0].modul[0].id : ''}">Lanjut belajar <span aria-hidden="true">→</span></a>
</div>
<h3>Progres per level</h3>
<ul class="progres-level">${course.filter((l) => l.modul.length).map((l) => `<li data-progres-level="${l.no}"><a href="./level/${l.no}"><span class="pl-nama"><span aria-hidden="true">${LEVEL_IKON[l.no] || '✨'}</span> Level ${l.no} · ${esc(l.nama)}</span><span class="pl-angka">0/${l.modul.length}</span></a><div class="bar" aria-hidden="true"><span class="isi-bar"></span></div></li>`).join('')}</ul>
<h3>Riwayat kuis</h3>
<ol class="riwayat" id="riwayat-kuis"></ol>
<p class="kecil" id="riwayat-kosong">Belum ada kuis yang dikerjakan. Kuis pertamamu ada di modul 1.0.</p>
</section>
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
  return page({ title: `Profil · ${SITE}`, desc: 'XP, badge, dan jalur umurmu.', body, aset, aktif: 'profil', data: { kursus: courseIndex(course) }, indeks: false });
}

const SKIP = /^(perlu dicek ulang)/i;
function modulePage(course, lv, idx, aset) {
  const m = lv.modul[idx];
  const all = course.flatMap((l) => l.modul);
  const pos = all.indexOf(m);
  const prev = all[pos - 1], next = all[pos + 1];
  const parts = [];
  const ringSec = m.kuis ? m.secs.find((s) => s.title && /^ringkasan/i.test(s.title)) : null;
  let sesudahKuis = '';
  for (const s of m.secs) {
    if (s === ringSec) continue;
    if (s.title && /^rubrik/i.test(s.title) && m.rubrik.length) {
      parts.push(`<section class="kartu rubrik muncul" data-rubrik="${m.nomor}" aria-labelledby="judul-rubrik"><h2 id="judul-rubrik"><span aria-hidden="true">✅</span> Rubrik misi</h2>
<p>Centang yang sudah kamu kerjakan dengan jujur. Tidak dikirim ke mana pun, hanya disimpan di HP-mu.</p>
<ul class="rubrik-daftar">${m.rubrik.map((r, ri) => `<li><label><input type="checkbox" value="${ri}"><span>${inline(r)}</span></label></li>`).join('')}</ul>
<p class="kecil rubrik-status" aria-live="polite">0 dari ${m.rubrik.length} beres</p></section>`);
      continue;
    }
    if (s.title === null) {
      // judul (# ...) diganti header halaman; sisanya (hook) ditampilkan
      const rest = s.md.replace(/^\s*#\s+.*$/m, '').replace(/^(\s*)\*\*Hook\.?\*\*\s*/m, '$1');
      if (rest.trim()) parts.push(`<div class="hook muncul"><span class="stiker-label" aria-hidden="true">🎯 Hook</span>${markdown(rest)}</div>`);
      continue;
    }
    if (SKIP.test(s.title)) continue;
    if (/^kuis/i.test(s.title) && m.kuis) {
      const ekor = ringSec ? ringSec.md.split('\n').filter((l) => /^(Lanjut|Selamat)\b/.test(l.trim())) : [];
      if (ringSec) parts.push(`<section class="kartu ringkas-kuis muncul" aria-labelledby="judul-ringkasan"><p class="label">Sebelum kuis</p><h2 id="judul-ringkasan"><span aria-hidden="true">📌</span> Ringkasan dulu</h2>
${markdown(ringSec.md.split('\n').filter((l) => !ekor.includes(l)).join('\n'))}</section>`);
      sesudahKuis = ekor.length ? `<div class="kartu sesudah-kuis">${markdown(ekor.join('\n\n'))}</div>` : '';
      parts.push(`<section class="kuis" aria-labelledby="judul-kuis"><h2 id="judul-kuis"><span aria-hidden="true">🎮</span> Kuis</h2>
<p>Jawab semua soal, lalu cek. Lulus kalau benar minimal ${Math.ceil(m.kuis.length * 0.6)} dari ${m.kuis.length}. Tiap jawaban benar +10 XP.</p>
<form id="form-kuis" novalidate>
${m.kuis.map((q, qi) => `<fieldset class="soal" data-soal="${qi}"><legend><span class="no">${qi + 1}.</span> ${inline(q.q)}</legend>
${q.opsi.map((o, oi) => `<label class="opsi"><input type="radio" name="s${qi}" value="${oi}"><span class="huruf" aria-hidden="true">${String.fromCharCode(65 + oi)}</span><span class="teks-opsi">${inline(o)}</span></label>`).join('\n')}
<p class="umpan" hidden></p></fieldset>`).join('\n')}
<button type="submit" class="tombol besar">Cek jawaban</button>
<p class="hasil" id="hasil-kuis" role="status" aria-live="polite"></p>
</form></section>`);
      if (sesudahKuis) parts.push(sesudahKuis);
      continue;
    }
    parts.push(`<section class="bagian muncul" aria-labelledby="${slug(s.title)}"><h2 id="${slug(s.title)}">${inline(s.title)}</h2>
${markdown(s.md)}</section>`);
  }
  const body = `<div class="baca-progres" aria-hidden="true"><span></span></div>
<article class="modul" data-modul="${m.nomor}">
<p class="remah"><a href="../level/${lv.no}">Level ${lv.no} · ${esc(lv.nama)}</a></p>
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

// ---------- FAQ: paragraf "**Pertanyaan?** jawaban" jadi daftar buka-tutup ----------
export function pitaJalan(kata) {
  const isi = kata.map((k) => `<span>${esc(k)}</span>`).join('<span class="titik">✦</span>');
  return `<div class="pita-jalan" aria-hidden="true"><div class="pj-isi">${isi}<span class="titik">✦</span>${isi}<span class="titik">✦</span></div></div>`;
}
function faqHtml(md) {
  const items = md.split(/\n\s*\n/).map((b) => b.trim().replace(/\s*\n\s*/g, ' ')).map((b) => b.match(/^\*\*(.+?)\*\*\s*(.*)$/)).filter(Boolean);
  if (!items.length) return markdown(md);
  return `<div class="faq">${items.map((m) => `<details><summary>${inline(m[1])}</summary><p>${inline(m[2])}</p></details>`).join('')}</div>`;
}

// ---------- Halaman detail level ----------
function levelPage(course, lv, aset) {
  const menit = lv.modul.reduce((n, m) => n + (m.durasi || 0), 0);
  const jumlah = lv.modul.length || lv.daftar.length;
  const ada = lv.modul.length > 0;
  const info = [
    ['👥', 'Untuk siapa', lv.untuk || 'Semua yang mau belajar'],
    ['🧩', 'Prasyarat', lv.prasyarat || 'Tidak ada'],
    ['📱', 'Perangkat minimal', lv.perangkat || 'HP dengan browser dan kuota'],
    ['⏱️', 'Total waktu', ada ? `Sekitar ${menit} menit · ${lv.modul.length} modul` : `${jumlah} modul, sedang disusun`],
  ].map(([ik, k, v]) => `<div><dt><span aria-hidden="true">${ik}</span> ${k}</dt><dd>${inline(v)}</dd></div>`).join('');
  const misi = lv.modul.find((m) => m.misi);
  const catatan = (lv.catatan || []).map((s) => `<section class="kartu muncul"><h2>${inline(s.title)}</h2>${markdown(s.md)}</section>`).join('');
  const prevLv = course.find((l) => l.no === lv.no - 1), nextLv = course.find((l) => l.no === lv.no + 1);
  const body = `<p class="remah"><a href="../peta">Peta</a> · Level ${lv.no}</p>
<div class="level-hero muncul">
<span class="level-ikon besar" aria-hidden="true">${LEVEL_IKON[lv.no] || '✨'}</span>
<p class="label">Level ${lv.no}</p>
<h1 class="judul-besar kecil-hp">${esc(lv.nama)}</h1>
${lv.ringkas ? `<p class="lead">${inline(lv.ringkas)}</p>` : ''}
</div>
<dl class="info-level kartu muncul">${info}</dl>
${ada ? `<p class="aksi"><a class="tombol besar" data-mulai-level="${lv.no}" href="../modul/${lv.modul[0].id}">Mulai Level ${lv.no} <span aria-hidden="true">→</span></a></p>` : '<p class="chip-segera">🔒 Segera hadir</p>'}
${misi ? `<p class="kecil">Level ini ditutup dengan <strong>${esc(misi.judul)}</strong>, dinilai sendiri dengan rubrik ceklis. Selesaikan semua modulnya untuk badge Lulus Level ${lv.no}.</p>` : ''}
<h2>Silabus</h2>
${levelCards([lv], '../', { detail: false })}
${lv.faq ? `<section class="muncul" aria-labelledby="faq-level"><h2 id="faq-level">FAQ</h2>${faqHtml(lv.faq)}</section>` : ''}
${catatan}
<nav class="pindah" aria-label="Level sebelum dan sesudah">
${prevLv ? `<a class="tombol garis" href="./${prevLv.no}">← Level ${prevLv.no}</a>` : '<span></span>'}
${nextLv ? `<a class="tombol garis" href="./${nextLv.no}">Level ${nextLv.no} →</a>` : '<a class="tombol garis" href="../peta">Ke peta</a>'}
</nav>`;
  return page({ title: `Level ${lv.no} ${lv.nama} · ${SITE}`, desc: `Level ${lv.no} Level Up AI: ${lv.ringkas || lv.nama}`, body, aset, depth: 1, aktif: 'peta', data: { kursus: courseIndex(course) }, kelas: 'hal-level' });
}

// ---------- Halaman pancingan (materi/khusus/*.md dengan tata: pancingan) ----------
function pancinganPage(k, course, khusus, aset, pengajar = {}) {
  const semua = course.flatMap((l) => l.modul);
  const langkah = String(k.jalur || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = semua.find((mm) => mm.nomor === x);
    if (m) return { href: `./modul/${m.id}`, judul: m.judul, ket: `Modul ${m.nomor}${m.durasi ? ` · ${m.durasi} menit` : ''}`, nomor: m.nomor };
    const h = khusus.find((kk) => kk.id === x);
    if (h) return { href: `./${h.id}`, judul: h.judul, ket: h.biaya ? `Opsional · ${h.biaya}` : 'Halaman praktik · prompt foto dan video', nomor: '' };
    warn(`khusus/${k.id}: langkah jalur "${x}" tidak ditemukan`);
    return null;
  }).filter(Boolean);
  const jalurHtml = `<ol class="jalur-belajar" data-jalur-belajar>${langkah.map((s, i) => `<li${s.nomor ? ` data-modul="${s.nomor}"` : ''}><a href="${s.href}"><span class="jb-no" aria-hidden="true">${i + 1}</span><span class="jb-teks"><strong>${esc(s.judul)}</strong><span class="kecil">${esc(s.ket)}<span class="status-teks"></span></span></span></a></li>`).join('')}</ol>
<p><a class="tombol besar" data-jalur-mulai href="${langkah[0] ? langkah[0].href : './peta'}">Mulai jalur ini <span aria-hidden="true">→</span></a></p>`;
  const secs = k.secs.filter((s) => s.title && !SKIP.test(s.title));
  const parts = secs.map((s) => {
    const faq = /^pertanyaan|^faq/i.test(s.title);
    const isi = faq ? faqHtml(s.md) : withCopyButtons(markdown(s.md)).replace('<p>[[jalur-belajar]]</p>', jalurHtml).replace('<p>[[kepercayaan]]</p>', kepercayaanHtml(pengajar));
    return `<section class="bagian muncul" aria-labelledby="${slug(s.title)}"><h2 id="${slug(s.title)}">${inline(s.title)}</h2>
${isi}</section>`;
  });
  const coba = secs.find((s) => /^coba/i.test(s.title));
  const body = `<section class="pancing-hero">
<div class="ph-teks">
<p class="chip-atas"><span aria-hidden="true">🎬</span> ${esc(k.label)}</p>
<h1 class="judul-besar">${esc(k.judul).replace(/dibantu AI/, 'dibantu <span class="gradasi">AI</span>')}</h1>
<p class="lead">${esc(k.ringkas)}</p>
${biayaHtml(k)}
<ul class="ph-chip"><li>⏱️ 15 menit</li><li>📱 Cukup HP</li><li>💸 Rp0 untuk belajar</li></ul>
<div class="aksi">
<a class="tombol besar" href="#${coba ? slug(coba.title) : 'isi'}">Coba prompt pertama <span aria-hidden="true">↓</span></a>
<a class="tombol garis" href="${langkah[0] ? langkah[0].href : './peta'}">Masuk kelasnya</a>
</div>
</div>
<div class="hp-mock" aria-hidden="true">
<div class="hp-layar">
<div class="hp-bar"><span></span></div>
<div class="hp-produk">🧴</div>
<p class="hp-cap c1">Aku pakai ini tiap hari ✨</p>
<p class="hp-cap c2">Praktis buat kulit kering</p>
<p class="hp-cap c3">Cek link-nya di bawah ya 👇</p>
<div class="hp-sisi"><span>♥</span><span>💬</span><span>↗</span></div>
</div>
</div>
</section>
${pitaJalan(['Ide produk', 'Naskah 20 detik', 'Caption jujur', 'Cek klaim', 'Hook 3 detik', 'Rp0 untuk belajar'])}
<article class="modul pancing">
${parts.join('\n')}
<p class="kecil salin-status" role="status" aria-live="polite"></p>
${k.diverifikasi ? `<p class="kecil">Fakta fitur dan aturan dicek ${esc(k.diverifikasi)}. Fitur aplikasi bisa berubah sewaktu-waktu.</p>` : ''}
</article>`;
  return page({ title: `${k.judul} · ${SITE}`, desc: k.ringkas || k.judul, body, aset, depth: 0, data: { kursus: courseIndex(course) }, kelas: 'hal-pancingan' });
}

// ---------- Halaman khusus (materi/khusus/*.md) ----------
// Bahan acara tatap muka, di luar level kursus. Tiap blok kode jadi prompt dengan tombol Salin.
const KHUSUS = join(MATERI, 'khusus');
function loadKhusus() {
  if (!existsSync(KHUSUS)) return [];
  return readdirSync(KHUSUS).filter((f) => /^[a-z0-9-]+\.md$/.test(f)).map((f) => {
    const { data, body } = frontmatter(readFileSync(join(KHUSUS, f), 'utf8'));
    if (!data.judul) warn(`khusus/${f}: frontmatter tanpa judul`);
    return { id: f.replace(/\.md$/, ''), judul: data.judul || f, ringkas: data.ringkas || '', label: data.label || 'Spesial', diverifikasi: data.diverifikasi || null, tata: data.tata || '', jalur: data.jalur || '', gratis: data.gratis || '', biaya: data.biaya || '', secs: sections(body) };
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
${biayaHtml(k)}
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
  return page({ title: `Tidak ketemu · ${SITE}`, desc: 'Halaman tidak ditemukan.', body, aset, depth: 0, indeks: false })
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
  const pengajar = loadPengajar();
  for (const dir of ['gambar', 'unduh', 'video']) {
    const from = join(SRC, dir);
    if (!existsSync(from)) continue;
    mkdirSync(join(OUT, dir), { recursive: true });
    for (const f of readdirSync(from)) copyFileSync(join(from, f), join(OUT, dir, basename(f)));
  }
  writeFileSync(join(OUT, 'index.html'), homePage(course, aset, khusus, pengajar));
  for (const k of khusus) writeFileSync(join(OUT, `${k.id}.html`), k.tata === 'pancingan' ? pancinganPage(k, course, khusus, aset, pengajar) : khususPage(k, course, aset));
  mkdirSync(join(OUT, 'level'), { recursive: true });
  for (const lv of course) writeFileSync(join(OUT, 'level', `${lv.no}.html`), levelPage(course, lv, aset));
  writeFileSync(join(OUT, 'peta.html'), mapPage(course, aset));
  writeFileSync(join(OUT, 'profil.html'), profilePage(course, aset));
  writeFileSync(join(OUT, '404.html'), notFound(aset));
  let n = 0;
  for (const lv of course) lv.modul.forEach((_, i) => { writeFileSync(join(OUT, 'modul', `${lv.modul[i].id}.html`), modulePage(course, lv, i, aset)); n++; });
  // Peta situs dan robots.txt supaya halaman belajar bisa ditemukan mesin pencari. Profil dan 404 tidak diindeks.
  const DOMAIN = 'https://level-up-ai-digiterra8.vercel.app';
  const jalur = ['/', '/peta', ...khusus.map((k) => `/${k.id}`), ...course.map((lv) => `/level/${lv.no}`)];
  for (const lv of course) for (const m of lv.modul) jalur.push(`/modul/${m.id}`);
  const urlset = jalur.map((u) => `  <url><loc>${DOMAIN}${u}</loc></url>`).join('\n');
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlset}\n</urlset>\n`);
  writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${DOMAIN}/sitemap.xml\n`);
  console.log(`Selesai: ${n} modul, ${course.length} level, ${khusus.length} halaman khusus, ${warnings.length} peringatan -> ${OUT}`);
  return { course, warnings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) build();
