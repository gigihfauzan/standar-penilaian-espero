/**
 * Titik masuk aplikasi. Rute data master (Tahap 2A) terdaftar di sini.
 * Peran pada rute hanya kosmetik; server tetap memutuskan.
 */
import { infoPublik } from './api.js';
import { cekSesi, profil, ambilToken } from './auth.js';
import { mulaiTema } from './tema.js';
import { daftarRute, setPenjaga, mulaiRouter, menuju } from './router.js';
import * as halamanLogin from './pages/login.js';
import * as halamanGanti from './pages/ganti-password.js';
import * as halamanBeranda from './pages/beranda.js';
import * as halamanPengaturan from './pages/pengaturan.js';
import * as dasborAdmin from './pages/dasbor-admin.js';
import * as tahunAjaran from './pages/tahun-ajaran.js';
import * as pengguna from './pages/pengguna.js';
import * as kelas from './pages/kelas.js';
import * as mapel from './pages/mapel.js';
import * as penugasan from './pages/penugasan.js';

let wajibGantiSaatIni = false;
export function setWajibGanti(v) { wajibGantiSaatIni = Boolean(v); }
export function ambilWajibGanti() { return wajibGantiSaatIni; }

async function jalankan() {
  const publik = await infoPublik();
  const temaBawaan = publik && publik.tema_bawaan ? publik.tema_bawaan : 'light-blue';
  mulaiTema(temaBawaan, false);

  let sudahLogin = false;
  if (ambilToken()) {
    const p = await cekSesi();
    sudahLogin = Boolean(p);
  }

  daftarRute({
    '#/':                   { render: halamanBeranda.render,   publik: false },
    '#/login':              { render: halamanLogin.render,     publik: true  },
    '#/ganti-password':     { render: halamanGanti.render,     publik: false },
    '#/pengaturan':         { render: halamanPengaturan.render,publik: false, peran: ['admin'] },
    '#/admin':              { render: dasborAdmin.render,      publik: false, peran: ['standar_penilaian'] },
    '#/admin/tahun-ajaran': { render: tahunAjaran.render,      publik: false, peran: ['standar_penilaian'] },
    '#/admin/pengguna':     { render: pengguna.render,         publik: false, peran: ['standar_penilaian'] },
    '#/admin/kelas':        { render: kelas.render,            publik: false, peran: ['standar_penilaian'] },
    '#/admin/mapel':        { render: mapel.render,            publik: false, peran: ['standar_penilaian'] },
    '#/admin/penugasan':    { render: penugasan.render,        publik: false, peran: ['standar_penilaian'] }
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

  if (window.__enilaiWatchdog) { clearTimeout(window.__enilaiWatchdog); window.__enilaiWatchdog = null; }

  if (!location.hash) menuju(sudahLogin ? '#/' : '#/login');
  mulaiRouter();
}

jalankan().catch((e) => {
  if (window.__enilaiWatchdog) { clearTimeout(window.__enilaiWatchdog); window.__enilaiWatchdog = null; }
  document.getElementById('app').innerHTML =
    '<div class="memuat-halaman">' +
      '<h2>Gagal memuat aplikasi</h2>' +
      '<p style="color:var(--teks-2);max-width:480px;text-align:center">' + (e.message || e) + '</p>' +
      '<button onclick="location.reload()" style="padding:10px 20px;font-family:inherit;border-radius:9px;border:1px solid var(--aksen);background:var(--aksen);color:#fff;cursor:pointer">Coba lagi</button>' +
    '</div>';
});
