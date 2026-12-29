/* Level Up AI: progres, XP, badge, kuis. Semua disimpan di localStorage HP peserta.
   Tanpa server, tanpa akun, tanpa pelacak. */
(function () {
  'use strict';
  var KUNCI = 'levelupai:v1';
  var XP_BENAR = 10, XP_MODUL = 20, XP_MISI = 50;

  // ---------- Penyimpanan ----------
  var memori = null; // cadangan kalau localStorage diblokir (mode penyamaran tertentu)
  function kosong() { return { v: 1, jalur: null, modul: {}, hari: [] }; }
  function bersihkan(d) {
    // Hanya terima bentuk data yang kita kenal. Melindungi dari kode pindah yang rusak.
    var s = kosong();
    if (!d || typeof d !== 'object') return s;
    if (d.jalur === 'remaja' || d.jalur === 'dewasa') s.jalur = d.jalur;
    if (d.modul && typeof d.modul === 'object') {
      Object.keys(d.modul).forEach(function (k) {
        if (!/^\d{1,2}\.\d{1,2}$/.test(k)) return;
        var m = d.modul[k] || {};
        var b = Math.max(0, Math.min(20, parseInt(m.benar, 10) || 0));
        s.modul[k] = { benar: b, selesai: m.selesai === true };
      });
    }
    if (Array.isArray(d.hari)) s.hari = d.hari.filter(function (h) { return /^\d{4}-\d{2}-\d{2}$/.test(h); }).slice(-60);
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
      { id: 'streak3', ikon: '🔥', nama: 'Streak 3 Hari', cara: 'Belajar 3 hari berturut-turut', dapat: streak(s) >= 3 }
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
        q.textContent = 'Berapa umurmu? Claude.ai hanya untuk 18 tahun ke atas, umur 13 sampai 17 tahun belajar lewat Gemini.';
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
    var json = JSON.stringify({ v: 1, jalur: s.jalur, modul: s.modul, hari: s.hari });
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
    var warna = ['#3DFFA2', '#8B5CF6', '#FFC83D', '#A78BFA', '#FFFFFF'];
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
  }

  // ---------- Tombol salin prompt (halaman khusus) ----------
  function pasangSalinPrompt() {
    var status = $('.salin-status');
    $$('.salin-prompt').forEach(function (b) {
      b.addEventListener('click', function () {
        var kode = b.parentNode.querySelector('code');
        var isi = kode ? kode.textContent : '';
        var label = b.textContent;
        var berhasil = function () {
          b.textContent = '✓ Tersalin, tinggal tempel di Gemini';
          teks(status, 'Prompt disalin. Buka Gemini, tekan lama kotak ketik, lalu Tempel.');
          clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = label; }, 2500);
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

  var sudahMulai = false;
  function mulai() {
    if (sudahMulai) return; sudahMulai = true;
    var s = baca();
    if (data.modul) { catatHari(s); simpan(s); }
    pasangJalur(); pasangProfil(); pasangKuis(); pasangSalinPrompt(); perbaruiSemua();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
