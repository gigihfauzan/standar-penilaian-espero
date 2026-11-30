/**
 * js/router.js
 * Router berbasis hash (#login, #beranda, #pengaturan, #ganti-password, #tahap/:modul)
 * lengkap dengan penjagaan rute sesuai status login dan wajib ganti password.
 */

import { sudahMasuk, ambilPengguna } from './auth.js';

/**
 * Mengurai hash URL saat ini menjadi nama rute dan parameter.
 * @return {{rute: string, parameter: string}}
 */
export function bacaRuteDariHash() {
  const mentah = window.location.hash.replace(/^#\/?/, '').trim();
  if (!mentah) {
    return { rute: sudahMasuk() ? 'beranda' : 'login', parameter: '' };
  }
  const [bagianPertama, ...sisa] = mentah.split('/');
  return {
    rute: bagianPertama.toLowerCase(),
    parameter: sisa.join('/')
  };
}

/**
 * Mengarahkan aplikasi ke hash tertentu tanpa memuat ulang halaman.
 * @param {string} targetHash
 */
export function navigasiKe(targetHash) {
  const bersih = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
  if (window.location.hash === bersih) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = bersih;
}

/**
 * Memastikan pengguna berada pada rute yang sah sesuai status autentikasinya.
 * Mengembalikan rute tujuan final.
 * @return {{rute: string, parameter: string}}
 */
export function terapkanPenjagaRute() {
  const { rute, parameter } = bacaRuteDariHash();
  const masuk = sudahMasuk();
  const pengguna = ambilPengguna();

  if (!masuk) {
    if (rute !== 'login') {
      window.location.hash = '#login';
      return { rute: 'login', parameter: '' };
    }
    return { rute: 'login', parameter: '' };
  }

  if (pengguna && pengguna.wajib_ganti_password) {
    if (rute !== 'ganti-password') {
      window.location.hash = '#ganti-password';
      return { rute: 'ganti-password', parameter: '' };
    }
    return { rute: 'ganti-password', parameter: '' };
  }

  if (rute === 'login' || rute === '') {
    window.location.hash = '#beranda';
    return { rute: 'beranda', parameter: '' };
  }

  return { rute, parameter };
}
