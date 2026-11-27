/**
 * Titik masuk aplikasi.
 * Alur:
 *   1. Muat info publik (nama sekolah, logo, tema bawaan).
 *   2. Siapkan tema.
 *   3. Cek sesi bila ada token tersimpan.
 *   4. Daftarkan rute dan mulai router.
 */
import { infoPublik } from './api.js';
import { cekSesi, profil, ambilToken } from './auth.js';
import { mulaiTema } from './tema.js';
import { daftarRute, setPenjaga, mulaiRouter, menuju } from './router.js';
import * as halamanLogin from './pages/login.js';
import * as halamanGanti from './pages/ganti-password.js';
import * as halamanBeranda from './pages/beranda.js';
import * as halamanPengaturan from './pages/pengaturan.js';

// Penanda wajib ganti password di memori; tidak disimpan agar tidak dipalsukan.
let wajibGantiSaatIni = false;

export function setWajibGanti(v) { wajibGantiSaatIni = Boolean(v); }
export function ambilWajibGanti() { return wajibGantiSaatIni; }

async function jalankan() {
  // 1. Info publik (tidak wajib; bila gagal, aplikasi tetap jalan dengan bawaan).
  const publik = await infoPublik();

  // 2. Tema awal.
  const temaBawaan = publik && publik.tema_bawaan ? publik.tema_bawaan : 'light-blue';
  mulaiTema(temaBawaan, false);

  // 3. Cek sesi bila ada token.
  let sudahLogin = false;
  if (ambilToken()) {
    const p = await cekSesi();
    sudahLogin = Boolean(p);
  }

  // 4. Daftar rute.
  daftarRute({
    '#/':                { render: halamanBeranda.render,      publik: false },
    '#/login':           { render: halamanLogin.render,        publik: true  },
    '#/ganti-password':  { render: halamanGanti.render,        publik: false },
    '#/pengaturan':      { render: halamanPengaturan.render,   publik: false, peran: ['admin'] }
  });

  setPenjaga({
    sudahLogin: () => sudahLogin,
    wajibGanti: () => wajibGantiSaatIni,
    profil: () => profil()
  });

  window.__enilai = {
    setLogin: (v) => { sudahLogin = Boolean(v); },
    setWajibGanti: setWajibGanti,
    infoPublik: publik || {}
  };

  // 5. Mulai router.
  if (!location.hash) menuju(sudahLogin ? '#/' : '#/login');
  mulaiRouter();
}

jalankan().catch((e) => {
  document.getElementById('app').innerHTML =
    `<div class="memuat-halaman"><h2>Gagal memuat aplikasi</h2><p>${e.message}</p></div>`;
});
