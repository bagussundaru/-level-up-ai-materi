/* Interaksi beranda: pilihan tujuan, dek kartu prompt, tangga level, dan satu soal pemanasan.
   Progres hanya dibaca untuk menandai level. Tidak ada yang disimpan atau dikirim dari sini. */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var gerak = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- Tinggi pita uji coba, dipakai gaya supaya hanya baris logo yang menempel ----------
  var pita = $('.pita');
  function ukurPita() { document.documentElement.style.setProperty('--tinggi-pita', pita.offsetHeight + 'px'); }
  if (pita) { ukurPita(); window.addEventListener('resize', ukurPita, { passive: true }); }

  // ---------- Pilihan tujuan ----------
  var radio = $$('.rute input[type="radio"]'), kartu = $$('.prompt-kartu');
  function pilih(i, umumkan) {
    var r = radio[i]; if (!r) return;
    r.checked = true;
    var isi = $('[data-isian] > span');
    if (isi.textContent !== r.getAttribute('data-kata')) {
      isi.textContent = r.getAttribute('data-kata');
      isi.classList.remove('ganti'); void isi.offsetWidth; isi.classList.add('ganti');
    }
    $('[data-rute-cta]').setAttribute('href', r.getAttribute('data-href'));
    $('[data-rute-teks]').textContent = r.getAttribute('data-cta');
    $('[data-rute-ket]').textContent = r.getAttribute('data-ket');
    kartu.forEach(function (k, j) {
      var pos = (j - i + kartu.length) % kartu.length;
      k.setAttribute('data-pos', String(pos));
      if (pos) k.setAttribute('aria-hidden', 'true'); else k.removeAttribute('aria-hidden');
    });
    // Yang sudah pernah belajar melihat kartu "Lanjut misi", jadi tombol tujuan baru muncul setelah mereka memilih.
    if (umumkan) $('#aksi-awal').hidden = false;
    if (umumkan) $('[data-rute-status]').textContent = 'Tombol mulai sekarang: ' + r.getAttribute('data-cta') + '. Contoh prompt ikut berganti.';
  }
  radio.forEach(function (r, i) { r.addEventListener('change', function () { pilih(i, true); }); });
  function terpilih() { for (var i = 0; i < radio.length; i++) if (radio[i].checked) return i; return 0; }
  if (radio.length) pilih(terpilih(), false); // browser bisa mengingat pilihan lama saat halaman dimuat ulang

  // Geser kartu ke samping di layar sentuh untuk pindah tujuan.
  var dek = $('[data-dek]'), x0 = null, y0 = 0;
  if (dek && radio.length > 1) {
    dek.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    dek.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      pilih((terpilih() + (dx < 0 ? 1 : radio.length - 1)) % radio.length, true);
    }, { passive: true });
  }

  // ---------- Tangga: tanda posisi dan gerak naik ----------
  var data = {}, simpanan = {};
  try { data = JSON.parse($('#data-halaman').textContent); } catch (e) { data = {}; }
  try { simpanan = (JSON.parse(localStorage.getItem('levelupai:v1')) || {}).modul || {}; } catch (e) { simpanan = {}; }
  var siap = (data.kursus || []).filter(function (l) { return l.modul.length; });
  var kini = siap.filter(function (l) { return l.modul.some(function (m) { return !(simpanan[m.nomor] && simpanan[m.nomor].selesai); }); })[0];
  var anak = kini && $('[data-tangga="' + kini.no + '"]');
  if (anak) {
    var tanda = document.createElement('span');
    tanda.className = 'di-sini';
    tanda.textContent = Object.keys(simpanan).length ? 'Kamu di sini' : 'Mulai dari sini';
    anak.appendChild(tanda);
  }
  var tangga = $('[data-tangga-wadah]');
  if (tangga && gerak && 'IntersectionObserver' in window) {
    tangga.classList.add('siap-gerak');
    new IntersectionObserver(function (es, io) {
      if (es.some(function (e) { return e.isIntersecting; })) { tangga.classList.add('tampak'); io.disconnect(); }
    }, { threshold: 0.15 }).observe(tangga);
  }

  // ---------- Pemanasan satu soal ----------
  var soal = $('[data-pemanasan]');
  if (soal) {
    var jawab = +soal.getAttribute('data-jawab'), umpan = $('[data-umpan]', soal), alasan = $('[data-alasan]', soal);
    $$('[data-opsi]', soal).forEach(function (b) {
      b.addEventListener('click', function () {
        var benar = +b.getAttribute('data-opsi') === jawab;
        $$('[data-opsi]', soal).forEach(function (x) { x.removeAttribute('data-hasil'); });
        b.setAttribute('data-hasil', benar ? 'benar' : 'salah');
        umpan.textContent = benar ? 'Benar! ' : 'Belum tepat, coba pilihan lain.';
        alasan.hidden = !benar;
      });
    });
  }
})();
