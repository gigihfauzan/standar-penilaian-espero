/**
 * Router berbasis hash.
 * Rute didefinisikan sebagai: { '#/login': { render, publik, peran } }.
 * Setiap kali hash berubah, router memilih rute, memeriksa hak, lalu memanggil render.
 */
import { keadaanKosong } from './ui.js';

let ruteTerdaftar = {};
let penjaga = {
  sudahLogin: () => false,
  wajibGanti: () => false
};

export function daftarRute(rute) {
  ruteTerdaftar = rute;
}

export function setPenjaga(fn) {
  penjaga = fn;
}

export function menuju(hash) {
  if (location.hash === hash) navigasi();
  else location.hash = hash;
}

export function hashSekarang() {
  return location.hash || '#/';
}

export async function navigasi() {
  const hash = hashSekarang();
  const rute = ruteTerdaftar[hash];
  if (!rute) {
    document.getElementById('app').innerHTML =
      `<div class="isi-utama" style="max-width:520px;margin:40px auto">${keadaanKosong('Halaman tidak ditemukan', 'Periksa tautan atau kembali ke beranda.', 'x')}</div>`;
    return;
  }

  // Penjaga: belum login -> ke login. Wajib ganti password -> ke halaman itu.
  if (!rute.publik) {
    if (!penjaga.sudahLogin()) return menuju('#/login');
    if (penjaga.wajibGanti() && hash !== '#/ganti-password') return menuju('#/ganti-password');
    if (!penjaga.wajibGanti() && hash === '#/ganti-password') return menuju('#/');
  } else {
    if (penjaga.sudahLogin() && !penjaga.wajibGanti() && hash === '#/login') return menuju('#/');
  }

  // Hak peran (frontend saja untuk kosmetik; server tetap memutuskan).
  if (rute.peran && rute.peran.length > 0) {
    const p = penjaga.profil();
    let milik = new Set(p && p.peran ? p.peran : []);
    if (milik.has('standar_penilaian')) { milik.add('guru'); milik.add('kepsek'); }
    if (milik.has('admin')) { milik.add('standar_penilaian'); milik.add('guru'); milik.add('kepsek'); }
    const boleh = rute.peran.some((r) => milik.has(r));
    if (!boleh) {
      document.getElementById('app').innerHTML =
        `<div class="isi-utama" style="max-width:520px;margin:40px auto">${keadaanKosong('Akses ditolak', 'Peran akun Anda tidak mencakup halaman ini.', 'lock')}</div>`;
      return;
    }
  }

  try {
    await rute.render();
  } catch (e) {
    document.getElementById('app').innerHTML =
      `<div class="isi-utama" style="max-width:560px;margin:40px auto">
        ${keadaanKosong('Terjadi kesalahan', e.message || 'Coba muat ulang halaman.', 'x')}
      </div>`;
  }
}

export function mulaiRouter() {
  window.addEventListener('hashchange', navigasi);
  if (!location.hash) location.hash = '#/';
  else navigasi();
}
