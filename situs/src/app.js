/* Level Up AI: progres, XP, badge, kuis. Semua disimpan di localStorage HP peserta.
   Tanpa server dan tanpa akun. Statistik kunjungan anonim lewat Vercel Web Analytics (skrip terpisah). */
(function () {
  'use strict';
  var KUNCI = 'levelupai:v1';
  var XP_BENAR = 10, XP_MODUL = 20, XP_MISI = 50;

  // ---------- Penyimpanan ----------
  var memori = null; // cadangan kalau localStorage diblokir (mode penyamaran tertentu)
  function kosong() { return { v: 1, jalur: null, modul: {}, hari: [], terakhir: null, rubrik: {} }; }
  var TGL = /^\d{4}-\d{2}-\d{2}$/, NOMOR = /^\d{1,2}\.\d{1,2}$/;
  function bersihkan(d) {
    // Hanya terima bentuk data yang kita kenal. Melindungi dari kode pindah yang rusak.
    var s = kosong();
    if (!d || typeof d !== 'object') return s;
    if (d.jalur === 'remaja' || d.jalur === 'dewasa') s.jalur = d.jalur;
    if (d.modul && typeof d.modul === 'object') {
      Object.keys(d.modul).forEach(function (k) {
        if (!NOMOR.test(k)) return;
        var m = d.modul[k] || {};
        var b = Math.max(0, Math.min(20, parseInt(m.benar, 10) || 0));
        var e = { benar: b, selesai: m.selesai === true };
        var coba = parseInt(m.coba, 10);
        if (coba > 0) e.coba = Math.min(999, coba);
        var akhir = parseInt(m.akhir, 10);
        if (akhir >= 0 && akhir <= 20) e.akhir = akhir;
        if (TGL.test(m.tgl)) e.tgl = m.tgl;
        s.modul[k] = e;
      });
    }
    if (Array.isArray(d.hari)) s.hari = d.hari.filter(function (h) { return TGL.test(h); }).slice(-60);
    if (typeof d.terakhir === 'string' && NOMOR.test(d.terakhir)) s.terakhir = d.terakhir;
    if (d.rubrik && typeof d.rubrik === 'object') {
      Object.keys(d.rubrik).forEach(function (k) {
        if (!NOMOR.test(k) || !Array.isArray(d.rubrik[k])) return;
        var r = d.rubrik[k].map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 0 && x < 30; });
        s.rubrik[k] = r.filter(function (x, i) { return r.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
      });
    }
    return s;
  }
  function baca() {
    try { var t = localStorage.getItem(KUNCI); return bersihkan(t ? JSON.parse(t) : null); }
    catch (e) { return memori || kosong(); }
  }
  function simpan(s) {
    try { localStorage.setItem(KUNCI, JSON.stringify(s)); return true; }
    catch (e) { memori = s; return false; }
  }
  function hariIni() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function catatHari(s) { var h = hariIni(); if (s.hari.indexOf(h) < 0) s.hari.push(h); s.hari = s.hari.slice(-60); }

  // ---------- Data halaman ----------
  var data = {};
  try { var el = document.getElementById('data-halaman'); if (el) data = JSON.parse(el.textContent); } catch (e) { data = {}; }
  var kursus = data.kursus || [];
  var semuaModul = [];
  kursus.forEach(function (l) { l.modul.forEach(function (m) { m.level = l.no; semuaModul.push(m); }); });

  // ---------- Hitungan ----------
  function hitungXP(s) {
    var xp = 0;
    semuaModul.forEach(function (m) {
      var p = s.modul[m.nomor]; if (!p) return;
      xp += Math.min(p.benar, m.soal || p.benar) * XP_BENAR;
      if (p.selesai) xp += m.misi ? XP_MISI : XP_MODUL;
    });
    return xp;
  }
  function jumlahSelesai(s) { return semuaModul.filter(function (m) { return s.modul[m.nomor] && s.modul[m.nomor].selesai; }).length; }
  function streak(s) {
    var set = {}; s.hari.forEach(function (h) { set[h] = 1; });
    var n = 0, d = new Date();
    if (!set[hariIni()]) d.setDate(d.getDate() - 1); // streak tetap hidup sampai akhir hari ini
    for (;;) {
      var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      if (!set[k]) break; n++; d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function daftarBadge(s) {
    var selesai = jumlahSelesai(s);
    var sempurna = semuaModul.some(function (m) { var p = s.modul[m.nomor]; return p && m.soal && p.benar >= m.soal; });
    var misi = semuaModul.some(function (m) { var p = s.modul[m.nomor]; return m.misi && p && p.selesai; });
    var b = [
      { id: 'mulai', ikon: '👣', nama: 'Langkah Pertama', cara: 'Selesaikan satu modul', dapat: selesai >= 1 },
      { id: 'sempurna', ikon: '💯', nama: 'Kuis Sempurna', cara: 'Jawab semua soal satu kuis dengan benar', dapat: sempurna },
      { id: 'misi', ikon: '⭐', nama: 'Misi Tuntas', cara: 'Selesaikan satu misi level', dapat: misi },
      { id: 'streak3', ikon: '🔥', nama: 'Streak 3 Hari', cara: 'Belajar 3 hari berturut-turut', dapat: streak(s) >= 3 },
      { id: 'rubrik', ikon: '📋', nama: 'Juri Jujur', cara: 'Centang semua rubrik satu misi', dapat: semuaModul.some(function (m) { return m.rubrik && s.rubrik[m.nomor] && s.rubrik[m.nomor].length >= m.rubrik; }) }
    ];
    kursus.forEach(function (l) {
      if (!l.modul.length) return;
      var tamat = l.modul.every(function (m) { return s.modul[m.nomor] && s.modul[m.nomor].selesai; });
      b.push({ id: 'lulus' + l.no, ikon: '🏆', nama: 'Lulus Level ' + l.no + ': ' + l.nama, cara: 'Selesaikan semua modul Level ' + l.no, dapat: tamat });
    });
    return b;
  }

  // ---------- Bantuan tampilan ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function teks(el, t) { if (el) el.textContent = t; }
  var root = document.body ? document.body.getAttribute('data-root') || './' : './';

  var toastEl = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg; toastEl.classList.add('tampil');
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.classList.remove('tampil'); }, 3500);
  }

  // ---------- Jalur umur ----------
  var JALUR_TEKS = {
    remaja: 'Jalur Gemini (13 sampai 17 tahun). Kerjakan semua praktik di gemini.google.com. Langkah yang memakai claude.ai khusus 18+, jadi lewati saja.',
    dewasa: 'Jalur 18+. Kamu boleh praktik di Gemini dan Claude.ai versi gratis.'
  };
  function pasangJalur() {
    var s = baca();
    $$('[data-jalur-pilih]').forEach(function (wadah) {
      $$('button[data-jalur]', wadah).forEach(function (b) {
        b.setAttribute('aria-pressed', String(s.jalur === b.getAttribute('data-jalur')));
        b.addEventListener('click', function () {
          var st = baca(); st.jalur = b.getAttribute('data-jalur'); simpan(st);
          perbaruiSemua();
          toast(st.jalur === 'remaja' ? 'Jalur Gemini dipilih' : 'Jalur 18+ dipilih');
        });
      });
    });
  }
  function tampilJalur(s) {
    $$('[data-jalur-pilih] button[data-jalur]').forEach(function (b) { b.setAttribute('aria-pressed', String(s.jalur === b.getAttribute('data-jalur'))); });
    $$('[data-jalur-status]').forEach(function (p) { teks(p, s.jalur ? 'Pilihanmu: ' + JALUR_TEKS[s.jalur] : 'Belum memilih jalur.'); });
    var pilih = $('#pilih-jalur'); if (pilih) pilih.classList.toggle('sudah', !!s.jalur);
    var info = $('[data-jalur-info]');
    if (info) {
      info.hidden = false;
      info.textContent = '';
      if (s.jalur) {
        var p = document.createElement('p'); p.textContent = JALUR_TEKS[s.jalur]; info.appendChild(p);
        var a = document.createElement('a'); a.href = root + 'profil'; a.textContent = 'Ganti jalur'; info.appendChild(a);
        info.classList.toggle('remaja', s.jalur === 'remaja');
      } else {
        var q = document.createElement('p');
        q.textContent = 'Berapa umurmu? Claude.ai hanya untuk 18 tahun ke atas, umur 13 sampai 17 tahun belajar lewat Gemini. Boleh dilewati, materinya tetap bisa dibaca.';
        info.appendChild(q);
        var w = document.createElement('div'); w.className = 'pilihan-jalur';
        [['remaja', 'Umurku 13 sampai 17'], ['dewasa', 'Umurku 18 ke atas']].forEach(function (o) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'tombol garis'; b.textContent = o[1];
          b.addEventListener('click', function () { var st = baca(); st.jalur = o[0]; simpan(st); perbaruiSemua(); toast('Jalur disimpan'); });
          w.appendChild(b);
        });
        info.appendChild(w);
      }
    }
  }

  // ---------- Peta & beranda ----------
  function modulBerikut(s) { return semuaModul.filter(function (m) { return !(s.modul[m.nomor] && s.modul[m.nomor].selesai); })[0]; }
  function tampilPeta(s) {
    var berikut = modulBerikut(s);
    $$('[data-level]').forEach(function (sec) {
      var no = +sec.getAttribute('data-level');
      var lv = kursus.filter(function (l) { return l.no === no; })[0]; if (!lv || !lv.modul.length) return;
      var n = 0;
      lv.modul.forEach(function (m) {
        var done = !!(s.modul[m.nomor] && s.modul[m.nomor].selesai); if (done) n++;
        var li = $('li[data-modul="' + m.nomor + '"]', sec); if (!li) return;
        li.classList.toggle('selesai', done);
        li.classList.toggle('berikut', !!berikut && berikut.nomor === m.nomor);
        var ib = $('.isi-bulat', li); if (ib) ib.textContent = done ? '✓' : (m.misi ? '⭐' : m.nomor);
        teks($('.status-teks', li), done ? ' · Selesai' : (berikut && berikut.nomor === m.nomor ? ' · Lanjut di sini' : ''));
      });
      var bar = $('.isi-bar', sec); if (bar) bar.style.width = Math.round(n / lv.modul.length * 100) + '%';
      teks($('.angka', sec), n + '/' + lv.modul.length + ' selesai');
    });
  }
  function tampilBeranda(s) {
    teks($('#xp-beranda'), String(hitungXP(s)));
    var kartu = $('#kartu-lanjut'); if (!kartu) return;
    var mulai = Object.keys(s.modul).length > 0;
    var berikut = semuaModul.filter(function (m) { return !(s.modul[m.nomor] && s.modul[m.nomor].selesai); })[0];
    if (mulai) {
      kartu.hidden = false;
      var aksi = $('#aksi-awal'); if (aksi) aksi.hidden = true;
      if (berikut) {
        teks($('#judul-lanjut'), berikut.nomor + ' ' + berikut.judul);
        var a = $('#tautan-lanjut'); a.href = root + 'modul/' + berikut.id; a.textContent = 'Buka modul ' + berikut.nomor;
      } else {
        teks($('#judul-lanjut'), 'Semua modul yang sudah terbit sudah kamu selesaikan. Modul baru menyusul.');
        var b = $('#tautan-lanjut'); b.href = root + 'profil'; b.textContent = 'Lihat badge-mu';
      }
    }
  }

  // ---------- Profil ----------
  function kodeDari(s) {
    var json = JSON.stringify({ v: 1, jalur: s.jalur, modul: s.modul, hari: s.hari, terakhir: s.terakhir, rubrik: s.rubrik });
    return 'LUAI1.' + btoa(unescape(encodeURIComponent(json)));
  }
  function dariKode(kode) {
    var t = String(kode || '').trim().replace(/\s+/g, '');
    if (t.indexOf('LUAI1.') !== 0) throw new Error('awalan');
    return bersihkan(JSON.parse(decodeURIComponent(escape(atob(t.slice(6))))));
  }
  function tampilProfil(s) {
    if (!$('#xp-total')) return;
    teks($('#xp-total'), String(hitungXP(s)));
    teks($('#modul-selesai'), jumlahSelesai(s) + '/' + semuaModul.length);
    teks($('#streak'), streak(s) + ' hari');
    var ul = $('#badge-daftar'); ul.textContent = '';
    daftarBadge(s).forEach(function (b) {
      var li = document.createElement('li'); li.className = b.dapat ? 'dapat' : 'belum';
      var ik = document.createElement('span'); ik.className = 'badge-ikon'; ik.setAttribute('aria-hidden', 'true'); ik.textContent = b.dapat ? b.ikon : '🔒';
      var n = document.createElement('strong'); n.textContent = b.nama;
      var c = document.createElement('span'); c.className = 'badge-ket'; c.textContent = b.dapat ? 'Sudah didapat' : 'Belum: ' + b.cara;
      li.appendChild(ik); li.appendChild(n); li.appendChild(c); ul.appendChild(li);
    });
    $('#kode-keluar').value = kodeDari(s);
  }
  function pasangProfil() {
    if (!$('#kode-keluar')) return;
    $('#salin-kode').addEventListener('click', function () {
      var ta = $('#kode-keluar'); ta.select();
      var ok = function () { teks($('#pesan-kode'), 'Kode disalin. Simpan baik-baik.'); };
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(ok, function () { teks($('#pesan-kode'), 'Tekan lama kotak kode lalu pilih Salin.'); });
      else { try { document.execCommand('copy'); ok(); } catch (e) { teks($('#pesan-kode'), 'Tekan lama kotak kode lalu pilih Salin.'); } }
    });
    $('#pakai-kode').addEventListener('click', function () {
      try {
        var baru = dariKode($('#kode-masuk').value);
        simpan(baru); $('#kode-masuk').value = '';
        teks($('#pesan-kode'), 'Berhasil. Progres dari HP lama sudah dipasang.');
        perbaruiSemua();
      } catch (e) { teks($('#pesan-kode'), 'Kodenya tidak bisa dibaca. Pastikan disalin utuh, diawali LUAI1.'); }
    });
    var hapus = $('#hapus-progres'), siap = false;
    hapus.addEventListener('click', function () {
      if (!siap) { siap = true; hapus.textContent = 'Tekan sekali lagi untuk menghapus'; teks($('#pesan-hapus'), 'Yakin? Semua progres di HP ini akan hilang.'); return; }
      try { localStorage.removeItem(KUNCI); } catch (e) { /* abaikan */ }
      memori = null; siap = false; hapus.textContent = 'Hapus progres';
      teks($('#pesan-hapus'), 'Progres dihapus. Selamat mulai lagi.');
      perbaruiSemua();
    });
  }

  // ---------- Efek ----------
  function gerakOK() {
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function konfeti() {
    if (!gerakOK()) return;
    var wadah = document.createElement('div'); wadah.className = 'konfeti'; wadah.setAttribute('aria-hidden', 'true');
    var warna = ['#0D6B6E', '#2E6B45', '#F0B44C', '#B5452A', '#10393C'];
    for (var i = 0; i < 28; i++) {
      var p = document.createElement('i');
      p.style.setProperty('--x', (Math.random() * 2 - 1) * 46 + 'vw');
      p.style.setProperty('--y', -(30 + Math.random() * 45) + 'vh');
      p.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
      p.style.setProperty('--d', (Math.random() * 0.25) + 's');
      p.style.background = warna[i % warna.length];
      wadah.appendChild(p);
    }
    document.body.appendChild(wadah);
    setTimeout(function () { if (wadah.parentNode) wadah.parentNode.removeChild(wadah); }, 1800);
  }

  // ---------- Kuis ----------
  function pasangKuis() {
    var form = $('#form-kuis'); var mod = data.modul;
    if (!form || !mod || !mod.kuis) return;
    var total = mod.kuis.length, lulus = Math.ceil(total * 0.6);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var kosongAda = false, benar = 0;
      mod.kuis.forEach(function (q, i) {
        var fs = $('fieldset[data-soal="' + i + '"]', form);
        var pilih = $('input[name="s' + i + '"]:checked', form);
        var umpan = $('.umpan', fs);
        fs.classList.remove('benar', 'salah');
        if (!pilih) { kosongAda = true; umpan.hidden = false; umpan.textContent = 'Belum dijawab.'; return; }
        var ok = +pilih.value === q.jawab;
        if (ok) benar++;
        fs.classList.add(ok ? 'benar' : 'salah');
        umpan.hidden = false;
        umpan.textContent = (ok ? '✓ Benar. ' : '✗ Belum tepat. Jawabannya: ' + String.fromCharCode(65 + q.jawab) + '. ' + q.opsi[q.jawab].replace(/<[^>]+>/g, '') + '. ') + q.alasan.replace(/\*\*/g, '');
      });
      var hasil = $('#hasil-kuis');
      if (kosongAda) { hasil.textContent = 'Masih ada soal yang belum dijawab.'; var f = $('fieldset .umpan:not([hidden])', form); if (f) f.parentNode.querySelector('input').focus(); return; }
      var s = baca(), xpAwal = hitungXP(s);
      var p = s.modul[mod.nomor] || { benar: 0, selesai: false };
      p.benar = Math.max(p.benar, benar);
      p.coba = (p.coba || 0) + 1; p.akhir = benar; p.tgl = hariIni();
      var baruSelesai = !p.selesai && benar >= lulus;
      if (benar >= lulus) p.selesai = true;
      s.modul[mod.nomor] = p; catatHari(s); simpan(s);
      var dapat = hitungXP(s) - xpAwal;
      hasil.textContent = 'Skor ' + benar + '/' + total + '. ' +
        (benar >= lulus ? (baruSelesai ? 'Lulus! Modul ini selesai.' : 'Lulus.') : 'Belum lulus, butuh ' + lulus + ' benar. Baca lagi bagian Konsep inti, lalu coba lagi.') +
        (dapat > 0 ? ' +' + dapat + ' XP.' : '');
      if (dapat > 0) {
        var lvlBaru = Math.floor(hitungXP(s) / 100) > Math.floor(xpAwal / 100);
        toast(lvlBaru ? '🎉 Naik ke level ' + (Math.floor(hitungXP(s) / 100) + 1) + '! +' + dapat + ' XP' : '⚡ +' + dapat + ' XP');
      }
      if (benar >= lulus) konfeti(); else form.classList.add('goyang');
      setTimeout(function () { form.classList.remove('goyang'); }, 600);
      perbaruiSemua();
    });
  }

  function tampilModul(s) {
    var art = $('article.modul'); if (!art) return;
    var p = s.modul[art.getAttribute('data-modul')];
    var tag = $('.selesai-tag', art); if (tag) tag.hidden = !(p && p.selesai);
  }

  function tampilPemain(s) {
    var xp = hitungXP(s), lvl = Math.floor(xp / 100) + 1, sisa = 100 - (xp % 100);
    $$('[data-xp]').forEach(function (e) { teks(e, String(xp)); });
    rayakanXP(xp);
    $$('[data-lvl]').forEach(function (e) { teks(e, String(lvl)); });
    $$('[data-xp-sisa]').forEach(function (e) { teks(e, String(sisa)); });
    $$('[data-xp-bar]').forEach(function (e) { e.style.width = (xp % 100) + '%'; });
    $$('[data-cincin]').forEach(function (e) { e.style.setProperty('--p', String((xp % 100) * 3.6) + 'deg'); });
    $$('[data-streak]').forEach(function (e) { teks(e, String(streak(s))); });
  }
  function perbaruiSemua() {
    var s = baca();
    tampilPemain(s);
    tampilJalur(s); tampilPeta(s); tampilBeranda(s); tampilProfil(s); tampilModul(s);
    tampilRuang(s); tampilJalurBelajar(s); tampilMulaiLevel(s); tampilRubrik(s);
  }

  // ---------- Tombol salin prompt (halaman khusus) ----------
  // ---------- Kirim ke teman (Web Share, cadangan: salin link) ----------
  function pasangBagikan() {
    $$('[data-bagikan]').forEach(function (b) {
      var wadah = b.closest('.kepercayaan') || document;
      var status = wadah.querySelector('[data-bagikan-status]');
      var url = location.origin + location.pathname;
      var pesan = 'Aku lagi belajar AI gratis dari HP di Level Up AI. Yuk belajar bareng:';
      b.hidden = false;
      b.addEventListener('click', function () {
        if (navigator.share) {
          navigator.share({ title: document.title, text: pesan, url: url }).catch(function () {});
          return;
        }
        var ok = function () { teks(status, 'Link disalin. Tempel di WhatsApp atau chat temanmu.'); };
        var gagal = function () { teks(status, 'Salin link ini: ' + url); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(pesan + ' ' + url).then(ok, gagal);
        else gagal();
      });
    });
  }
  function pasangSalinPrompt() {
    var status = $('.salin-status');
    $$('.salin-prompt').forEach(function (b) {
      b.addEventListener('click', function () {
        var kode = b.parentNode.querySelector('code');
        var isi = kode ? kode.textContent : '';
        var label = b.textContent;
        var berhasil = function () {
          b.textContent = '✓ Tersalin, tinggal tempel di Gemini'; b.classList.add('berhasil');
          teks(status, 'Prompt disalin. Buka Gemini, tekan lama kotak ketik, lalu Tempel.');
          clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = label; b.classList.remove('berhasil'); }, 2500);
        };
        var gagal = function () {
          var r = document.createRange(); r.selectNodeContents(kode);
          var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          teks(status, 'Teksnya sudah ditandai. Tekan lama lalu pilih Salin.');
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(isi).then(berhasil, gagal);
        else gagal();
      });
    });
  }

  // ---------- Ruang belajar (Profil), jalur belajar, detail level ----------
  function cari(nomor) { return semuaModul.filter(function (m) { return m.nomor === nomor; })[0]; }
  function selesai(s, nomor) { return !!(s.modul[nomor] && s.modul[nomor].selesai); }
  function tglTeks(t) {
    var b = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var p = String(t || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + b[+p[1] - 1] + ' ' + p[0] : '';
  }
  function tampilRuang(s) {
    var wadah = $('#ruang-lanjut'); if (!wadah) return;
    var terakhir = s.terakhir && cari(s.terakhir);
    var tujuan, label;
    if (terakhir && !selesai(s, terakhir.nomor)) { tujuan = terakhir; label = 'Lanjut dari modul terakhir'; }
    else { tujuan = modulBerikut(s); label = Object.keys(s.modul).length ? 'Modul berikutnya' : 'Mulai di sini'; }
    var a = $('#ruang-tautan');
    if (tujuan) {
      teks($('#ruang-label'), label);
      teks($('#ruang-judul'), tujuan.nomor + ' ' + tujuan.judul);
      a.href = root + 'modul/' + tujuan.id; a.textContent = 'Buka modul ' + tujuan.nomor + ' →';
    } else {
      teks($('#ruang-label'), 'Semua beres');
      teks($('#ruang-judul'), 'Semua modul yang sudah terbit sudah kamu selesaikan. Modul baru menyusul.');
      a.href = root + 'peta'; a.textContent = 'Lihat peta';
    }
    $$('[data-progres-level]').forEach(function (li) {
      var no = +li.getAttribute('data-progres-level');
      var lv = kursus.filter(function (l) { return l.no === no; })[0]; if (!lv) return;
      var n = lv.modul.filter(function (m) { return selesai(s, m.nomor); }).length;
      teks($('.pl-angka', li), n + '/' + lv.modul.length);
      var bar = $('.isi-bar', li); if (bar) bar.style.width = Math.round(n / lv.modul.length * 100) + '%';
      li.classList.toggle('tamat', n === lv.modul.length);
    });
    var ol = $('#riwayat-kuis'); if (!ol) return;
    ol.textContent = '';
    var daftar = semuaModul.filter(function (m) { var p = s.modul[m.nomor]; return p && (p.coba || p.benar || p.selesai); });
    daftar.sort(function (x, y) {
      var a1 = (s.modul[x.nomor].tgl || ''), b1 = (s.modul[y.nomor].tgl || '');
      return a1 < b1 ? 1 : a1 > b1 ? -1 : 0;
    });
    daftar.forEach(function (m) {
      var p = s.modul[m.nomor];
      var li = document.createElement('li'); li.className = p.selesai ? 'lulus' : 'belum';
      var a2 = document.createElement('a'); a2.href = root + 'modul/' + m.id;
      var j = document.createElement('strong'); j.textContent = m.nomor + ' ' + m.judul;
      var ket = document.createElement('span'); ket.className = 'kecil';
      var bagian = [];
      if (typeof p.akhir === 'number') bagian.push('Terakhir ' + p.akhir + '/' + m.soal);
      bagian.push('Terbaik ' + p.benar + '/' + m.soal);
      if (p.coba) bagian.push(p.coba + 'x coba');
      if (p.tgl) bagian.push(tglTeks(p.tgl));
      ket.textContent = (p.selesai ? '✓ Lulus · ' : '↻ Belum lulus · ') + bagian.join(' · ');
      a2.appendChild(j); a2.appendChild(ket); li.appendChild(a2); ol.appendChild(li);
    });
    var kosongEl = $('#riwayat-kosong'); if (kosongEl) kosongEl.hidden = daftar.length > 0;
  }
  function tampilJalurBelajar(s) {
    $$('[data-jalur-belajar]').forEach(function (ol) {
      var pertama = null;
      $$('li', ol).forEach(function (li) {
        var no = li.getAttribute('data-modul');
        var done = no ? selesai(s, no) : false;
        li.classList.toggle('selesai', done);
        teks($('.status-teks', li), done ? ' · Selesai ✓' : '');
        if (!done && !pertama && no) pertama = li;
      });
      var tombol = ol.parentNode.querySelector('[data-jalur-mulai]');
      var adaSelesai = $$('li.selesai', ol).length > 0;
      if (tombol && pertama) { tombol.href = $('a', pertama).getAttribute('href'); tombol.textContent = (adaSelesai ? 'Lanjut jalur: ' : 'Mulai jalur: ') + $('strong', pertama).textContent + ' →'; }
    });
  }
  function tampilMulaiLevel(s) {
    $$('[data-mulai-level]').forEach(function (a) {
      var no = +a.getAttribute('data-mulai-level');
      var lv = kursus.filter(function (l) { return l.no === no; })[0]; if (!lv) return;
      var b = lv.modul.filter(function (m) { return !selesai(s, m.nomor); })[0];
      var mulai2 = lv.modul.some(function (m) { return s.modul[m.nomor]; });
      if (!b) { a.href = root + 'profil'; a.textContent = '🏆 Level ' + no + ' tamat, lihat badge'; }
      else { a.href = root + 'modul/' + b.id; a.textContent = (mulai2 ? 'Lanjut modul ' + b.nomor : 'Mulai Level ' + no) + ' →'; }
    });
  }
  function tampilRubrik(s) {
    $$('[data-rubrik]').forEach(function (sec) {
      var k = sec.getAttribute('data-rubrik'), sudah = s.rubrik[k] || [];
      var kotak = $$('input[type="checkbox"]', sec);
      kotak.forEach(function (c) { c.checked = sudah.indexOf(+c.value) >= 0; });
      var n = kotak.filter(function (c) { return c.checked; }).length;
      teks($('.rubrik-status', sec), n === kotak.length ? '🎉 ' + n + ' dari ' + n + ' beres. Misimu lengkap, sekarang kerjakan kuisnya.' : n + ' dari ' + kotak.length + ' beres');
      sec.classList.toggle('lengkap', n === kotak.length);
    });
  }
  function pasangRubrik() {
    $$('[data-rubrik]').forEach(function (sec) {
      var k = sec.getAttribute('data-rubrik');
      $$('input[type="checkbox"]', sec).forEach(function (c) {
        c.addEventListener('change', function () {
          var st = baca();
          var sebelum = (st.rubrik[k] || []).length;
          st.rubrik[k] = $$('input[type="checkbox"]', sec).filter(function (x) { return x.checked; }).map(function (x) { return +x.value; });
          simpan(st);
          var total = $$('input[type="checkbox"]', sec).length;
          if (st.rubrik[k].length === total && sebelum < total) { toast('📋 Rubrik lengkap! Badge Juri Jujur terbuka'); konfeti(); }
          perbaruiSemua();
        });
      });
    });
  }

  // ---------- Gerak dan interaksi (ringan, menghormati pengaturan kurangi gerak) ----------
  function pasangGerak() {
    $$('.tujuan, .bento, .strip-level').forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c, i) {
        c.style.setProperty('--i', String(i));
        if (c.classList.contains('muncul')) c.style.setProperty('--tunda', (i * 80) + 'ms');
      });
    });
    var kepala = $('.kepala');
    if (kepala) {
      var antre = false;
      var cekGulir = function () { antre = false; kepala.classList.toggle('digulir', (window.scrollY || 0) > 8); };
      window.addEventListener('scroll', function () { if (!antre) { antre = true; requestAnimationFrame(cekGulir); } }, { passive: true });
      cekGulir();
    }
    if (!gerakOK()) return;
    var adaIO = 'IntersectionObserver' in window;
    var dukungTimeline = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    if (!dukungTimeline && adaIO) {
      document.documentElement.classList.add('js-muncul');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('tampak'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      $$('.muncul').forEach(function (el) { io.observe(el); });
    }
    if (adaIO) {
      var ioAngka = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          ioAngka.unobserve(e.target);
          // Angka asli sudah ada di HTML. Ini cuma efek pop kecil; angkanya tidak pernah diubah.
          e.target.classList.add('pop');
        });
      }, { threshold: 0.6 });
      $$('.angka-besar').forEach(function (el) { ioAngka.observe(el); });
    }
    document.addEventListener('pointerdown', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.tombol, .ubin-tujuan, .opsi, .chip-level, .menu a, .kartu-jalur') : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      t.classList.add('riak');
      var g = document.createElement('span'); g.className = 'gelombang'; g.setAttribute('aria-hidden', 'true');
      g.style.setProperty('--rx', (ev.clientX - r.left) + 'px');
      g.style.setProperty('--ry', (ev.clientY - r.top) + 'px');
      g.style.setProperty('--rs', String(Math.ceil(Math.sqrt(r.width * r.width + r.height * r.height) / 6) + 1));
      t.appendChild(g);
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 650);
    }, { passive: true });
    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      $$('.kartu, .ubin, .ubin-tujuan').forEach(function (el) { el.classList.add('sorot'); });
      var raf = 0, sasaran = null, px = 0, py = 0;
      document.addEventListener('pointermove', function (ev) {
        var el = ev.target && ev.target.closest ? ev.target.closest('.sorot') : null;
        if (!el) return;
        sasaran = el; px = ev.clientX; py = ev.clientY;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0; var r = sasaran.getBoundingClientRect();
          sasaran.style.setProperty('--mx', (px - r.left) + 'px');
          sasaran.style.setProperty('--my', (py - r.top) + 'px');
        });
      }, { passive: true });
    }
  }
  var xpLalu = null;
  function rayakanXP(xp) {
    if (xpLalu !== null && xp > xpLalu && gerakOK()) {
      var tambah = xp - xpLalu;
      $$('.xp-pil').forEach(function (pil) {
        pil.classList.remove('naik'); void pil.offsetWidth; pil.classList.add('naik');
        var r = pil.getBoundingClientRect();
        var f = document.createElement('span'); f.className = 'xp-terbang'; f.setAttribute('aria-hidden', 'true');
        f.textContent = '+' + tambah + ' XP';
        f.style.left = Math.max(8, r.left - 8) + 'px'; f.style.top = (r.bottom + 4) + 'px';
        document.body.appendChild(f);
        setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1100);
      });
    }
    xpLalu = xp;
  }

  var sudahMulai = false;
  function mulai() {
    if (sudahMulai) return; sudahMulai = true;
    var s = baca();
    if (data.modul) { catatHari(s); s.terakhir = data.modul.nomor; simpan(s); }
    pasangJalur(); pasangProfil(); pasangKuis(); pasangSalinPrompt(); pasangBagikan(); pasangRubrik(); pasangGerak(); perbaruiSemua();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
